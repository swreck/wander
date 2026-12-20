/**
 * Batch 232q, P1: the Home Screen icon opens the person's own Wander.
 * A reader walking as a traveler (Dec 20 2026) opened the invitation in Safari, tapped "Let's go", and added the icon.
 * That evening the icon opened on "Sign in with Face ID" over a photo of Mount Fuji; Face ID refused him; the words sent
 * him to "the link or code you were sent" (he was sent nothing: it was shown on Ken's phone).
 * Why: the sign-in lives in page storage (wander_token), and an iPhone gives a Home Screen web app its own storage. What
 * WebKit does copy into the new web app when "Add to Home Screen" is tapped is the site's cookies ("WebKit Features in
 * Safari 17.2": "the cookies are copied over, including the information about login state … No other kind of local
 * storage is copied over"). So while signed in, Wander keeps the same sign-in in a cookie of its own; the icon's first
 * open takes it (lib/iconKey). A token already on the phone always wins; signing out clears it.
 * Here: the phone's own AuthContext and LoginPage, read straight from frontend/src, with page storage, a cookie jar,
 * window and fetch as stand-ins. "Opening the icon" is a fresh load of the modules over an empty page storage and a copy
 * of Safari's cookie jar, as WebKit makes it. B232Q_SRC points at 01ab646's copy, to see it fail.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "node:fs";
import { createElement } from "../../frontend/node_modules/react/index.js";
import { renderToStaticMarkup } from "../../frontend/node_modules/react-dom/server.js";
import { MemoryRouter } from "../../frontend/node_modules/react-router-dom/dist/index.js";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;

// ── the phone's stand-ins ──
const mapStore = () => {
  const m = new Map<string, string>();
  return { m, api: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, String(v)); }, removeItem: (k: string) => { m.delete(k); }, clear: () => m.clear(), key: (i: number) => [...m.keys()][i] ?? null, get length() { return m.size; } } };
};
let local = mapStore();
let session = mapStore();
/** A cookie jar as a page sees it: what a page writes, with its attributes kept to look at */
type Cookie = { value: string; attrs: string };
let jar = new Map<string, Cookie>();
/** How often the page looked at its cookies */
let cookieReads = 0;
const doc = Object.assign(new EventTarget(), { visibilityState: "visible" });
Object.defineProperty(doc, "cookie", {
  get() { cookieReads++; return [...jar].map(([k, c]) => `${k}=${c.value}`).join("; "); },
  set(line: string) {
    const [pair, ...attrs] = line.split(";").map((x) => x.trim());
    const eq = pair.indexOf("=");
    const name = pair.slice(0, eq), value = pair.slice(eq + 1);
    const maxAge = attrs.find((a) => /^max-age=/i.test(a));
    if (maxAge && Number(maxAge.split("=")[1]) <= 0) jar.delete(name);
    else jar.set(name, { value, attrs: attrs.join("; ") });
  },
});
const win = Object.assign(new EventTarget(), { location: { protocol: "https:", href: "https://wander.example/", pathname: "/", search: "", hash: "", replace: vi.fn() } });
Object.defineProperty(globalThis, "localStorage", { get: () => local.api, configurable: true });
Object.defineProperty(globalThis, "sessionStorage", { get: () => session.api, configurable: true });
(globalThis as any).window = win;
(globalThis as any).document = doc;
(globalThis as any).location = win.location;
let standalone = false;
vi.stubGlobal("navigator", { onLine: true, get standalone() { return standalone; }, userAgent: "iPhone" });

/** A sign-in as the server makes one: three base64url parts, the middle one naming the person */
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
const signIn = (name: string, id: string) => `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ code: name, displayName: name, travelerId: id })}.c2lnbmF0dXJl`;
const ANDY = signIn("Andy", "t-andy-0001");
const KEN = signIn("Ken", "t-ken-0001");

/** The server refusing every sign-in (its key changed): every request answers 401 */
let status401 = false;
/** The travelers Wander has now, by id, with their names as Wander has them. A sign-in for an id not here is still taken:
 *  middleware/auth.ts verifies the token alone (jwt.verify: its key and its time) and, when the traveler is not found,
 *  keeps the token's own name; it never refuses for that. /auth/me answers 200 with the token's code, name and id. */
const travelers = new Map<string, string>([["t-andy-0001", "Andy"], ["t-ken-0001", "Ken"]]);
/** Trip members: a person removed from the trip is still a traveler, on no trip */
const onTrip = new Set<string>(["t-andy-0001", "t-ken-0001"]);
const OUR_KEY = "c2lnbmF0dXJl";
/** What jwt.verify does with our stand-in tokens: three parts, a header and a payload that are JSON, our key's signature,
 *  and an exp (if any) still ahead. null = 401 "Invalid or expired token" */
function verified(token: string): { code?: string; displayName?: string; travelerId?: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3 || parts[2] !== OUR_KEY) return null;
  try {
    JSON.parse(Buffer.from(parts[0], "base64url").toString("utf-8"));
    const body = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf-8"));
    if (typeof body.exp === "number" && body.exp * 1000 <= Date.now()) return null;
    return body;
  } catch { return null; }
}
const asked: string[] = [];
/** Everything the page sent: bodies, and every header but the sign-in's own */
const sent: string[] = [];
(globalThis as any).fetch = vi.fn(async (u: any, init?: any) => {
  const url = String(u);
  asked.push(`${init?.method || "GET"} ${url}`);
  const { Authorization: _a, authorization: _b, ...otherHeaders } = { ...(init?.headers || {}) };
  sent.push(url, JSON.stringify(otherHeaders), typeof init?.body === "string" ? init.body : "");
  const bearer = String(init?.headers?.Authorization || init?.headers?.authorization || "").replace(/^Bearer /, "");
  const me = bearer ? verified(bearer) : null;
  if (status401 || (bearer && !me)) return new Response(JSON.stringify({ error: "Invalid or expired token" }), { status: 401, headers: { "content-type": "application/json" } });
  if (url.endsWith("/auth/me") && me) {
    // (the name as Wander has it now, or the token's own when the traveler is gone: middleware/auth.ts)
    const name = (me.travelerId && travelers.get(me.travelerId)) || me.displayName;
    return new Response(JSON.stringify({ code: me.code, displayName: name, travelerId: me.travelerId }), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (/\/trips$/.test(url) && me) {
    const trips = me.travelerId && onTrip.has(me.travelerId) ? [{ id: "trip-dec", name: "The trip" }] : [];
    return new Response(JSON.stringify(trips), { status: 200, headers: { "content-type": "application/json" } });
  }
  if (url.includes("login-methods")) return new Response(JSON.stringify({ nameLogin: false }), { status: 200, headers: { "content-type": "application/json" } });
  return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
});

/** Wander loads: every module fresh (a new page), as main.tsx loads it. Returns the sign-in the screens read first. */
async function load() {
  vi.resetModules();
  const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
  let ctx: any = null;
  const Probe = () => { ctx = A.useAuth(); return createElement("i", null, ctx.user ? `in:${ctx.user.displayName}` : ctx.loading ? "checking" : "out"); };
  const html = renderToStaticMarkup(createElement(A.AuthProvider, null, createElement(Probe)));
  return { A, ctx, shown: html.replace(/<\/?i>/g, "") };
}
/** "Add to Home Screen": a new web app, its page storage empty, its cookie jar a copy of Safari's */
function addToHomeScreen() {
  const copied = new Map(jar);
  local = mapStore(); session = mapStore(); jar = copied; standalone = true;
}
const keyCookie = () => jar.get("wander_key");

const expiredEvents: Event[] = [];
win.addEventListener("wander:session-expired", (e) => expiredEvents.push(e));

beforeEach(() => {
  local = mapStore(); session = mapStore(); jar = new Map(); standalone = false; status401 = false; asked.length = 0; sent.length = 0;
  cookieReads = 0; expiredEvents.length = 0;
  travelers.clear(); travelers.set("t-andy-0001", "Andy"); travelers.set("t-ken-0001", "Ken");
  onTrip.clear(); onTrip.add("t-andy-0001"); onTrip.add("t-ken-0001");
});

describe("Safari: signing in keeps the sign-in where an iPhone copies it to a new icon", () => {
  it("\"Let's go\" (a sign-in from the invitation): the cookie holds this sign-in, first-party, Secure, SameSite=Strict, for the whole site", async () => {
    const { ctx } = await load();
    ctx.loginWithToken(ANDY, "Andy");
    expect(local.m.get("wander_token")).toBe(ANDY);
    const c = keyCookie();
    expect(c?.value && decodeURIComponent(c.value)).toBe(ANDY);
    expect(c!.attrs).toMatch(/Path=\//);
    expect(c!.attrs).toMatch(/SameSite=Strict/);
    expect(c!.attrs).toMatch(/Secure/);
  });

  it("Face ID sign-in on the sign-in screen: as before (the token, the name), and the cookie too", async () => {
    vi.resetModules();
    vi.doMock(`${SRC}/lib/passkeys.ts`, async () => ({
      ...(await vi.importActual<any>(`${SRC}/lib/passkeys.ts`)),
      signInWithPasskey: async () => ({ token: KEN, displayName: "Ken", travelerId: "t-ken-0001", role: "planner" }),
    }));
    const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
    let ctx: any = null;
    const Probe = () => { ctx = A.useAuth(); return null; };
    renderToStaticMarkup(createElement(A.AuthProvider, null, createElement(Probe)));
    await ctx.loginWithPasskey();
    vi.doUnmock(`${SRC}/lib/passkeys.ts`);
    expect(local.m.get("wander_token")).toBe(KEN);
    expect(local.m.get("wander_user")).toBe("Ken");
    expect(decodeURIComponent(keyCookie()?.value || "")).toBe(KEN);
  });
});

describe("the icon's first open: its own Home, with no Face ID, no code and no message to find", () => {
  it("signed in in Safari, then Add to Home Screen: the icon opens signed in as that person, with their name", async () => {
    (await load()).ctx.loginWithToken(ANDY, "Andy");
    addToHomeScreen();
    const { shown } = await load();
    expect(shown).not.toBe("out");
    expect(local.m.get("wander_token")).toBe(ANDY);
    expect(local.m.get("wander_user")).toBe("Andy");
  });

  // (it also says so as every sign-in does, a POST to /auth/login-event, from an effect a page drawn here never runs:
  // the walk in a browser checks it)
});

describe("nobody already using Wander changes", () => {
  it("an icon that already holds a sign-in (every later open): it stays, and a cookie naming someone else never switches it", async () => {
    local.m.set("wander_token", KEN);
    local.m.set("wander_user", "Ken");
    local.m.set("wander_me", JSON.stringify({ code: "Ken", displayName: "Ken", travelerId: "t-ken-0001" }));
    jar.set("wander_key", { value: encodeURIComponent(ANDY), attrs: "Path=/" });
    const { shown } = await load();
    expect(shown).toBe("in:Ken");
    expect(local.m.get("wander_token")).toBe(KEN);
    expect(local.m.get("wander_user")).toBe("Ken");
  });

  it("an existing wander_token with no cookie at all opens as before: at once, from the copy of who was here", async () => {
    local.m.set("wander_token", KEN);
    local.m.set("wander_me", JSON.stringify({ code: "Ken", displayName: "Ken", travelerId: "t-ken-0001" }));
    const { shown } = await load();
    expect(shown).toBe("in:Ken");
  });

  it("no sign-in anywhere: the sign-in screen, as before", async () => {
    const { shown } = await load();
    expect(shown).toBe("out");
  });
});

describe("signing out is the person's word", () => {
  it("sign-out clears the cookie: an icon added after it, or this page opened again, opens signed out", async () => {
    const first = await load();
    first.ctx.loginWithToken(ANDY, "Andy");
    expect(keyCookie()).toBeTruthy();
    first.ctx.logout();
    expect(keyCookie()).toBeUndefined();
    expect((await load()).shown).toBe("out");
    addToHomeScreen();
    expect((await load()).shown).toBe("out");
  });

  it("a sign-in the server turns away clears the cookie with it", async () => {
    (await load()).ctx.loginWithToken(ANDY, "Andy");
    expect(keyCookie()).toBeTruthy();
    status401 = true;
    const api: any = await import(`${SRC}/lib/api.ts`);
    await api.api.get("/trips").catch(() => null);
    expect(local.m.get("wander_token")).toBeUndefined();
    expect(keyCookie()).toBeUndefined();
  });

  it("a cookie that does not hold a sign-in is never taken", async () => {
    jar.set("wander_key", { value: "not-a-sign-in", attrs: "Path=/" });
    standalone = true;
    expect((await load()).shown).toBe("out");
    expect(local.m.get("wander_token")).toBeUndefined();
  });
});

// ── the lead's five conditions on P1 (Dec 21 2026) ──
const DONE = { displayName: "Andy" };
/** A sign-in that ran out: its time passed */
const EXPIRED = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ code: "Andy", displayName: "Andy", travelerId: "t-andy-0001", exp: 1_600_000_000 })}.c2lnbmF0dXJl`;
/** One the server will not take for any other reason (made with another key: forged, or from another copy of Wander) */
const OTHER_KEY = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(DONE)}.b3RoZXIta2V5`;
/** Malformed: a sign-in's shape and a name the page can read, but its header is not what a sign-in's header is */
const MALFORMED = `${Buffer.from("not a header").toString("base64url")}.${b64(DONE)}.${OUR_KEY}`;

describe("1. a sign-in already in page storage always wins, and the cookie is then never read", () => {
  it("a kept sign-in opens as today: the person it holds, and Wander never looks at the cookie", async () => {
    local.m.set("wander_token", KEN);
    local.m.set("wander_user", "Ken");
    local.m.set("wander_me", JSON.stringify({ code: "Ken", displayName: "Ken", travelerId: "t-ken-0001" }));
    jar.set("wander_key", { value: encodeURIComponent(ANDY), attrs: "Path=/" });
    standalone = true;
    const { shown } = await load();
    expect(shown).toBe("in:Ken");
    expect(cookieReads).toBe(0);
    expect([...local.m.keys()].sort()).toEqual(["wander_me", "wander_token", "wander_user"]);
  });

  it("Face ID while a cookie names someone else: Face ID's person, in page storage and in the cookie", async () => {
    jar.set("wander_key", { value: encodeURIComponent(ANDY), attrs: "Path=/" });
    local.m.set("wander_token", ANDY);
    vi.resetModules();
    vi.doMock(`${SRC}/lib/passkeys.ts`, async () => ({
      ...(await vi.importActual<any>(`${SRC}/lib/passkeys.ts`)),
      signInWithPasskey: async () => ({ token: KEN, displayName: "Ken", travelerId: "t-ken-0001", role: "planner" }),
    }));
    const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
    let ctx: any = null;
    const Probe = () => { ctx = A.useAuth(); return null; };
    renderToStaticMarkup(createElement(A.AuthProvider, null, createElement(Probe)));
    await ctx.loginWithPasskey();
    vi.doUnmock(`${SRC}/lib/passkeys.ts`);
    expect(local.m.get("wander_token")).toBe(KEN);
    expect(local.m.get("wander_user")).toBe("Ken");
    expect(decodeURIComponent(keyCookie()?.value || "")).toBe(KEN);
  });

  it("a join link opened while someone else is signed in: the link's person, as today, and the cookie follows", async () => {
    local.m.set("wander_token", KEN);
    local.m.set("wander_user", "Ken");
    local.m.set("wander_me", JSON.stringify({ code: "Ken", displayName: "Ken", travelerId: "t-ken-0001" }));
    jar.set("wander_key", { value: encodeURIComponent(KEN), attrs: "Path=/" });
    const { ctx } = await load();
    ctx.loginWithToken(ANDY, "Andy");
    expect(local.m.get("wander_token")).toBe(ANDY);
    expect(local.m.get("wander_user")).toBe("Andy");
    expect(local.m.has("wander_me")).toBe(false);
    // (the last person's own copies go too, as today: forgetPhoneCopies walks Object.keys(localStorage), which this
    // stand-in cannot list; the walk in a browser shows it)
    expect(decodeURIComponent(keyCookie()?.value || "")).toBe(ANDY);
  });
});

describe("2. the page deletes the cookie on any 401 from the server: the sign-in screen, one ask, no loop, no blank screen", () => {
  // (the server answers 401 only when the token itself fails: its time ran out, another key made it, or it is malformed.
  //  middleware/auth.ts; the stand-in server above answers as it does)
  for (const [what, token] of [["ran out (expired)", EXPIRED], ["was made with another key", OTHER_KEY], ["is malformed", MALFORMED]] as const) {
    it(`a cookie whose sign-in ${what}: 401, deleted at once, one ask`, async () => {
      expect(verified(token)).toBeNull();
      jar.set("wander_key", { value: encodeURIComponent(token), attrs: "Path=/" });
      standalone = true;
      // the icon's first open takes it and asks the server who it is: "Finding your trip...", never a Home
      const first = await load();
      expect(first.shown).toBe("checking");
      const api: any = await import(`${SRC}/lib/api.ts`);
      const answer = await api.api.get("/auth/me").then(() => "taken", (e: Error) => e.message);
      expect(answer).toBe("Unauthorized");
      expect(asked.filter((a) => a.includes("/auth/me"))).toHaveLength(1);
      // gone at once, both copies; no "Please sign in again" (the person never was signed in here)
      expect(local.m.get("wander_token")).toBeUndefined();
      expect(keyCookie()).toBeUndefined();
      expect(expiredEvents).toHaveLength(0);
      // the next open: the sign-in screen, with no second try at the server
      asked.length = 0;
      expect((await load()).shown).toBe("out");
      expect(asked.filter((a) => a.includes("/auth/"))).toEqual([]);
      expect((await signInScreen())).toContain("To open Wander here, go to Safari, where Wander is open for you.");
    });
  }

  it("a cookie that is not a sign-in at all: deleted as Wander loads, the sign-in screen, nothing asked", async () => {
    jar.set("wander_key", { value: "not-a-sign-in", attrs: "Path=/" });
    standalone = true;
    expect((await load()).shown).toBe("out");
    expect(keyCookie()).toBeUndefined();
    expect(asked).toEqual([]);
  });

  it("a sign-in the server refuses after the person was signed in here still says \"sign in again\", as today", async () => {
    local.m.set("wander_token", ANDY);
    local.m.set("wander_me", JSON.stringify({ code: "Andy", displayName: "Andy", travelerId: "t-andy-0001" }));
    await load();
    status401 = true;
    const api: any = await import(`${SRC}/lib/api.ts`);
    await api.api.get("/trips").catch(() => null);
    expect(expiredEvents).toHaveLength(1);
  });
});

describe("2b. what the real server does for a person Wander has no traveler row for, or who was removed from the trip", () => {
  // The server takes these sign-ins (middleware/auth.ts verifies the token alone; a traveler not found keeps the token's
  // own name; a removed member is still a traveler). So the icon opens as that person, exactly as that person's Safari
  // does today with the sign-in it kept: the cookie adds nothing a kept sign-in did not already do.
  async function icon(token: string) {
    jar.set("wander_key", { value: encodeURIComponent(token), attrs: "Path=/" });
    standalone = true;
    const shown = (await load()).shown;
    const api: any = await import(`${SRC}/lib/api.ts`);
    const me = await api.api.get("/auth/me").then((r: any) => r.displayName, (e: Error) => `refused: ${e.message}`);
    const trips = await api.api.get("/trips").then((r: any) => r.length, (e: Error) => `refused: ${e.message}`);
    return { shown, me, trips, token: local.m.get("wander_token") === token, cookie: decodeURIComponent(keyCookie()?.value || "") === token, expired: expiredEvents.length };
  }
  async function safari(token: string) {
    local = mapStore(); session = mapStore(); jar = new Map(); standalone = false; expiredEvents.length = 0;
    local.m.set("wander_token", token);
    local.m.set("wander_user", "Andy");
    const shown = (await load()).shown;
    const api: any = await import(`${SRC}/lib/api.ts`);
    const me = await api.api.get("/auth/me").then((r: any) => r.displayName, (e: Error) => `refused: ${e.message}`);
    const trips = await api.api.get("/trips").then((r: any) => r.length, (e: Error) => `refused: ${e.message}`);
    return { shown, me, trips, token: local.m.get("wander_token") === token, cookie: decodeURIComponent(keyCookie()?.value || "") === token, expired: expiredEvents.length };
  }
  it("a person whose traveler row is gone: the server answers 200 with the token's own name, so the icon opens as them, as their Safari's kept sign-in does; the cookie adds nothing", async () => {
    const GONE = signIn("Andy", "t-gone-0001");
    const i = await icon(GONE);
    expect(i).toEqual({ shown: "checking", me: "Andy", trips: 0, token: true, cookie: true, expired: 0 });
    const s = await safari(GONE);
    expect({ me: s.me, trips: s.trips, token: s.token, expired: s.expired }).toEqual({ me: i.me, trips: i.trips, token: i.token, expired: i.expired });
  });
  it("a person removed from the trip: still a traveler, the server answers 200 and lists no trip, so the icon opens as them with no trip, as their Safari's kept sign-in does; the cookie adds nothing", async () => {
    onTrip.delete("t-andy-0001");
    const i = await icon(ANDY);
    expect(i).toEqual({ shown: "checking", me: "Andy", trips: 0, token: true, cookie: true, expired: 0 });
    const s = await safari(ANDY);
    expect({ me: s.me, trips: s.trips, token: s.token, expired: s.expired }).toEqual({ me: i.me, trips: i.trips, token: i.token, expired: i.expired });
  });
});

describe("3. every path that clears the sign-in clears the cookie in the same step", () => {
  // (wander_token is removed in three places: AuthContext's logout, and api.ts's 401 for a request and for an upload.
  // There is no "not you?" in this build: the sign-in screen offers Face ID, and a join link signs in its own person.)
  it("an upload the server refuses", async () => {
    (await load()).ctx.loginWithToken(ANDY, "Andy");
    expect(keyCookie()).toBeTruthy();
    status401 = true;
    const api: any = await import(`${SRC}/lib/api.ts`);
    await api.api.upload("/photos", new FormData()).catch(() => null);
    expect(local.m.get("wander_token")).toBeUndefined();
    expect(keyCookie()).toBeUndefined();
  });
});

describe("4. the cookie is written only where the sign-in is, and its value goes nowhere else", () => {
  it("a sign-in-shaped value in the address is never written to the cookie", async () => {
    win.location.href = `https://wander.example/join/${ANDY}?token=${ANDY}`;
    win.location.pathname = `/join/${ANDY}`;
    win.location.search = `?token=${ANDY}`;
    try {
      await load();
      expect(keyCookie()).toBeUndefined();
      expect(local.m.get("wander_token")).toBeUndefined();
    } finally {
      win.location.href = "https://wander.example/"; win.location.pathname = "/"; win.location.search = "";
    }
  });

  it("no log, error, page text or request carries it: an icon's open, a refusal, a sign-out", async () => {
    const said: string[] = [];
    const spies = (["log", "info", "warn", "error", "debug"] as const).map((k) => vi.spyOn(console, k).mockImplementation((...a: unknown[]) => { said.push(a.map(String).join(" ")); }));
    try {
      jar.set("wander_key", { value: encodeURIComponent(ANDY), attrs: "Path=/" });
      standalone = true;
      const first = await load();
      const api: any = await import(`${SRC}/lib/api.ts`);
      await api.api.post("/eggs/event", { kind: "held" }).catch(() => null);
      status401 = true;
      const err = await api.api.get("/auth/me").then(() => null, (e: Error) => `${e.message} ${(e as any).body ? JSON.stringify((e as any).body) : ""}`);
      first.ctx.logout();
      const words = await signInHtml();
      for (const where of [said.join("\n"), String(err), words, sent.join("\n")]) {
        expect(where).not.toContain(ANDY);
        expect(where).not.toContain(encodeURIComponent(ANDY));
        expect(where).not.toContain(ANDY.split(".")[2]);
      }
    } finally { spies.forEach((s) => s.mockRestore()); }
  });
});

// ── the sign-in screen, for a person the icon could not sign in ──
async function signInScreen() {
  vi.resetModules();
  const L: any = await import(`${SRC}/pages/LoginPage.tsx`);
  const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
  const html = renderToStaticMarkup(createElement(MemoryRouter, null, createElement(A.AuthProvider, null, createElement(L.default))));
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&quot;/g, '"').trim();
}
async function signInHtml() {
  vi.resetModules();
  const L: any = await import(`${SRC}/pages/LoginPage.tsx`);
  const A: any = await import(`${SRC}/contexts/AuthContext.tsx`);
  return renderToStaticMarkup(createElement(MemoryRouter, null, createElement(A.AuthProvider, null, createElement(L.default))));
}

describe("the sign-in screen's words start from where the person is", () => {
  it("in the icon: Safari, where Wander is open for them; the gear on Home; the button's own words; or ask Ken", async () => {
    standalone = true;
    const words = await signInScreen();
    expect(words).toContain("To open Wander here, go to Safari, where Wander is open for you.");
    expect(words).toContain("Tap the gear at the top of Home, then Set up Face ID on this phone .");
    expect(words).toContain("Ask Ken to show you your invitation again.");
    expect(words).not.toMatch(/link or code you were sent/i);
    expect(words).not.toMatch(/personal (Wander )?link/i);
  });

  it("in Safari: ask Ken to show the invitation again, then Let's go; never a link or code the person was not sent", async () => {
    const words = await signInScreen();
    expect(words).toContain("First time on this phone? Ask Ken to show you your Wander invitation again, then tap Let's go.");
    expect(words).not.toMatch(/link or code you were sent/i);
    expect(words).not.toMatch(/personal (Wander )?link/i);
  });
});

describe("Face ID and sign-out words name the invitation Ken shows, never a link the person was never sent (232q-2)", () => {
  const src = (f: string) => readFileSync(`${SRC}/${f}`, "utf-8");
  it("Settings' Face ID card, its failure, the sign-out warning and the sign-in-again notice", () => {
    expect(src("components/FaceIdSetup.tsx")).toContain('"Sign in to Wander with a glance."');
    expect(src("components/FaceIdSetup.tsx")).toContain('"Face ID isn\'t working on this phone right now. Your invitation still gets you in, and you can try Face ID again later."');
    expect(src("pages/SettingsPage.tsx")).toContain(': faceIdHere ? "After signing out, Face ID gets you back in." : "After signing out, you\'ll need Ken to show you your invitation again to get back in."');
    expect(src("App.tsx")).toContain('"Please sign in again. Face ID or your invitation brings you back."');
    for (const [f, old] of [["components/FaceIdSetup.tsx", "instead of your personal link"], ["components/FaceIdSetup.tsx", "Your link always gets you in"], ["pages/SettingsPage.tsx", "your link from Ken or Larisa"], ["App.tsx", "your link brings you back"]]) expect(src(f)).not.toContain(old);
  });
});

describe("the photo behind the sign-in screen", () => {
  it("a phone that holds nothing (an icon's first open): a plain warm ground, no photo of Japan", async () => {
    standalone = true;
    const html = await signInHtml();
    expect(html).not.toMatch(/unsplash/);
    expect(html).not.toMatch(/background-image/);
  });

  it("a phone that holds the trip's first city's photo: that photo", async () => {
    local.m.set("wander:first-city", "city-hanoi");
    local.m.set("wander:city-photo-info:city-hanoi", JSON.stringify({ image: "/api/city-photo/city-hanoi/image?v=abc", place: "A lake", credit: "Photo: someone" }));
    const html = await signInHtml();
    expect(html).not.toMatch(/unsplash/);
    expect(html).toContain("/api/city-photo/city-hanoi/image?v=abc");
  });
});
