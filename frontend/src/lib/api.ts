import { queueRequest, getQueueCount } from "./offlineStore";
import { refusedAtHome, FOLLOWER_REFUSAL } from "./following";
import { adoptedIconKey, clearIconKey } from "./iconKey";

let askedWhoAgain = false;
const API_BASE = "/api";

// Paths where offline queueing makes sense (user-initiated mutations)
const QUEUEABLE_PATHS = [
  "/experiences", "/reservations", "/accommodations",
  "/days", "/cities", "/route-segments", "/captures",
  // Notes and same-day plans typed with no signal are kept on the phone and sent later
  "/experience-notes", "/day-choices",
  // Trip notes (Oct 1 2026): every word, kept on the phone until the server says it has them
  "/trip-notes",
  // Maybes (Oct 2 2026): a maybe or "I'm in" typed on the subway goes out when there's signal
  "/maybes",
];

/** The sign-in this phone holds now (a key for what is kept only in memory per person; lib/samples) */
export const signedInToken = (): string | null => { try { return localStorage.getItem("wander_token"); } catch { return null; } };

// A sample is never acted on (S2c, Nov 17 2026; the server refuses the same, index.ts). A save naming one by its id — a path
// segment, or a string under `id` or a key ending Id / Ids in the body, to depth 4 — never leaves the phone and is never
// queued. A note whose TEXT begins "sample: " is not an id: only those keys are read.
const namesSampleIn = (v: unknown, key: string, depth: number): boolean => {
  if (typeof v === "string") return (key === "id" || /Ids?$/.test(key)) && /^sample:/.test(v);
  if (!v || typeof v !== "object") return false;
  if (Array.isArray(v)) return v.some((x) => namesSampleIn(x, key, depth));
  return depth < 4 && Object.entries(v).some(([k, x]) => namesSampleIn(x, k, depth + 1));
};
export function namesASample(path: string, body?: unknown): boolean {
  const segments = path.split("?")[0].split("/").map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  if (segments.some((s) => /^sample:/.test(s))) return true;
  let parsed: unknown = body;
  // (a sample's id in JSON always reads `"sample:`; a body without it, a photo or a paper for Scout among them, is never parsed twice)
  if (typeof body === "string") { if (!body.includes('"sample:')) return false; try { parsed = JSON.parse(body); } catch { return false; } }
  return namesSampleIn(parsed, "", 0);
}
const A_SAMPLE = "A sample. Nothing is planned here yet.";

function isQueueable(path: string, method: string): boolean {
  if (method === "GET") return false;
  return QUEUEABLE_PATHS.some((p) => path.startsWith(p));
}

function isNetworkError(err: unknown): boolean {
  return err instanceof TypeError && (
    (err as TypeError).message.includes("fetch") ||
    (err as TypeError).message.includes("network") ||
    (err as TypeError).message.includes("Failed to fetch") ||
    (err as TypeError).message.includes("Load failed")
  );
}

/**
 * `keepAfterMs`: for a save that's safe to send twice (a pick — the same pick again is the same pick). If
 * the server hasn't answered by then, the save is kept on the phone like one made with no signal, and sent
 * on the next open. Round 7: on a weak signal "Saving…" showed alone for 37 seconds, and closing Wander in
 * that time lost the change without a word.
 */
async function request<T>(path: string, options: RequestInit = {}, keepAfterMs?: number): Promise<T> {
  const token = localStorage.getItem("wander_token");
  const method = options.method || "GET";
  if (method !== "GET" && namesASample(path, options.body)) throw Object.assign(new Error(A_SAMPLE), { status: 404, body: { error: A_SAMPLE } });
  // (someone following from home: what the server never sends them, or takes from them, isn't asked for; lib/following.ts)
  if (refusedAtHome(method, path)) throw Object.assign(new Error(FOLLOWER_REFUSAL), { status: 403, body: { error: FOLLOWER_REFUSAL, following: true } });
  // (a save forgets the reads shared a moment ago — before it goes and again once it's answered, so a read that crossed
  // it isn't kept either; sharedGet below)
  if (method !== "GET") forgetShared();
  try { return await requestOnce<T>(path, options, method, token, keepAfterMs); }
  finally { if (method !== "GET") forgetShared(); }
}

async function requestOnce<T>(path: string, options: RequestInit, method: string, token: string | null, keepAfterMs?: number): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // A read that hangs (bars showing, nothing answering) gives up after 12 seconds, so screens can
  // fall back to what the phone saved instead of waiting forever. Saves are never cut short.
  const patient = method !== "GET" && !!keepAfterMs && isQueueable(path, method);
  const controller = (method === "GET" || patient) && !options.signal ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), patient ? keepAfterMs! : 12_000) : null;

  try {
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers, ...(controller ? { signal: controller.signal } : {}) });
    if (timer) clearTimeout(timer);

    // The offline helper answered from the phone's saved copy (weak or no signal)
    const saved = res.headers.get("x-wander-saved-copy");
    if (saved) window.dispatchEvent(new CustomEvent("wander:saved-copy", { detail: { savedAt: saved === "yes" ? null : saved } }));

    if (res.status === 401) {
      localStorage.removeItem("wander_token");
      localStorage.removeItem("wander_user");
      clearIconKey();
      // Only a sign-in that was actually turned away is news. (After signing out on purpose, a request
      // still on its way comes back refused — that's not an "expired session". Nor is a sign-in a Home Screen icon's
      // cookie carried in that the server turned away before it ever said who it was: the person was never signed in
      // here, and the sign-in screen's own words say what to do; lib/iconKey, Batch 232q.)
      if (token && token !== adoptedIconKey()) window.dispatchEvent(new CustomEvent("wander:session-expired"));
      throw new Error("Unauthorized");
    }

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      // Refused because this person follows the trip from home, on a phone whose saved sign-in doesn't say so yet (their
      // link was opened in Safari; this is the Home Screen app): who they are is asked again, once per opening.
      if (body.following === true && !askedWhoAgain) {
        askedWhoAgain = true;
        try { if (!JSON.parse(localStorage.getItem("wander_me") || "{}").follows) window.dispatchEvent(new Event("wander:who-again")); } catch { /* as it was */ }
      }
      // The status and the whole answer ride along, for screens that act on them (People: "same name?")
      throw Object.assign(new Error(body.error || `Request failed: ${res.status}`), { status: res.status, body });
    }

    return res.json();
  } catch (err) {
    if (timer) clearTimeout(timer);
    const gaveUp = !!controller?.signal.aborted;
    if (gaveUp && !patient) throw new TypeError("Failed to fetch: no answer (weak signal)");
    // Queue mutations when offline (or, for a save that's safe to repeat, when the signal is too weak to answer)
    if ((gaveUp || isNetworkError(err)) && isQueueable(path, method)) {
      await queueRequest({
        url: `${API_BASE}${path}`,
        method,
        headers,
        body: options.body as string | null,
        timestamp: Date.now(),
      });

      const count = await getQueueCount();
      window.dispatchEvent(new CustomEvent("wander:offline-queued", { detail: { count, path } }));

      // Return a synthetic response so the UI doesn't crash
      return { _queued: true } as T;
    }
    throw err;
  }
}

async function uploadRequest<T>(path: string, formData: FormData): Promise<T> {
  if (namesASample(path)) throw Object.assign(new Error(A_SAMPLE), { status: 404, body: { error: A_SAMPLE } });
  const token = localStorage.getItem("wander_token");
  const headers: Record<string, string> = {};
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  // Do NOT set Content-Type — browser sets it with boundary for multipart

  let res: Response;
  forgetShared();
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: "POST",
      headers,
      body: formData,
    });
    forgetShared();
  } catch {
    throw new Error("You're offline — photos need a connection to upload. Try again when you're back online.");
  }

  if (res.status === 401) {
    localStorage.removeItem("wander_token");
    localStorage.removeItem("wander_user");
    clearIconKey();
    window.location.href = "/login";
    throw new Error("Unauthorized");
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed: ${res.status}`);
  }

  return res.json();
}

/**
 * The same read asked for by several parts of a screen at once is one request, and its answer serves them all for a
 * few seconds (Oct 16: opening Home asked for the trip 10 times and the day 10 more — 124 requests in 30 s, over the
 * server's limit for four phones on one hotel Wi-Fi). Each asker gets its own copy, so one screen changing what it got
 * never changes another's. Any save forgets them all, and so does a change pushed from the server (wander:data-changed),
 * so nothing shown is older than the change that made it. Only the person signed in now: a new sign-in starts empty.
 */
const SHARE_MS = 3000;
const shared = new Map<string, { at: number; answer: Promise<unknown> }>();
const forgetShared = () => shared.clear();
if (typeof window !== "undefined") window.addEventListener("wander:data-changed", forgetShared, true);
function sharedGet<T>(path: string): Promise<T> {
  const key = `${localStorage.getItem("wander_token") || ""} ${path}`;
  const now = Date.now();
  const kept = shared.get(key);
  if (!kept || now - kept.at > SHARE_MS) {
    const answer = request<unknown>(path);
    shared.set(key, { at: now, answer });
    // (a failed read isn't kept: the next asker tries again)
    answer.catch(() => { if (shared.get(key)?.answer === answer) shared.delete(key); });
  }
  return shared.get(key)!.answer.then((a) => (a && typeof a === "object" ? structuredClone(a) : a) as T);
}

export const api = {
  get: <T>(path: string, extraHeaders?: Record<string, string>) =>
    (extraHeaders ? request<T>(path, { headers: extraHeaders }) : sharedGet<T>(path)),
  post: <T>(path: string, body: unknown, extraHeaders?: Record<string, string>) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body), headers: extraHeaders }),
  /** A save that's safe to send twice: kept on the phone if the signal can't carry it within `ms` */
  postRepeatable: <T>(path: string, body: unknown, ms = 6000) =>
    request<T>(path, { method: "POST", body: JSON.stringify(body) }, ms),
  patch: <T>(path: string, body: unknown, extraHeaders?: Record<string, string>) =>
    request<T>(path, { method: "PATCH", body: JSON.stringify(body), headers: extraHeaders }),
  // (Batch 222: a reaction to a photo, one a person, put in place)
  put: <T>(path: string, body: unknown) => request<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
  upload: <T>(path: string, formData: FormData) => uploadRequest<T>(path, formData),
};
