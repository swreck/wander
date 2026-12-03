/**
 * "About this place" (Ken, Oct 27: a quick button on each line, "a summary description of the place, either reviews of
 * its a restaurant or background if it's a historical site… about 3 to 5 paragraphs"). Backend: services/placeAbout.ts.
 * Kept on the phone once read, so it opens at once again — and with no signal.
 */
export type About = { name: string; kind: "reviews" | "stay" | "background"; gist: string; paragraphs: string[]; rating: number | null; ratingCount: number | null; sources: { title: string; url: string }[]; writtenAt: string };

const KEY = (id: string) => `wander:place-about:${id}`;
export const keptAbout = (id: string): About | null => { try { return JSON.parse(localStorage.getItem(KEY(id)) || "null"); } catch { return null; } };

/** A line of her plan with no Google place (Wednesday's studios) has its own piece, written ahead by Wander: the same
 *  key the server keeps it under */
export const lineKey = (title: string) => `line:${title.split("\n")[0].trim().toLowerCase().replace(/\s+/g, " ")}`;
let lines: Promise<Set<string>> | null = null;
/** Which lines have a piece of their own — asked once per opening of Wander, kept on the phone for no signal */
export function aboutLines(): Promise<Set<string>> {
  lines ??= (async () => {
    try {
      const token = localStorage.getItem("wander_token");
      const r = await fetch("/api/place-photos/about-lines", { headers: token ? { Authorization: `Bearer ${token}` } : {} });
      const body = r.ok ? await r.json() : null;
      if (Array.isArray(body?.lines)) { try { localStorage.setItem("wander:about-lines", JSON.stringify(body.lines)); } catch { /* full */ } return new Set<string>(body.lines); }
    } catch { /* no signal: the phone's copy */ }
    try { return new Set<string>(JSON.parse(localStorage.getItem("wander:about-lines") || "[]")); } catch { return new Set<string>(); }
  })();
  return lines;
}

const pause = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** The piece for a checked place (`id`) or for a line of her plan (`line:` key). A place's is written on the first ask
 *  anywhere, which takes about a minute, longer than a phone keeps one request alive: Ken (Dec 2 2026) was told to try
 *  again while the server was still writing (his phone let go after 46 seconds; a phone drops its connections when the
 *  screen locks, another app comes forward or the network changes). So this asks, is told "writing" within 20 seconds,
 *  and asks again until the piece is there; an ask the phone dropped is simply asked again, and every ask joins the one
 *  writing at the server (services/sharedJob.ts). `again` = the person's own "Try again" after a failure. */
export async function aboutOf(id: string, again = false): Promise<About | { error: string }> {
  const token = localStorage.getItem("wander_token");
  const path = id.startsWith("line:") ? `/api/place-photos/about-line?title=${encodeURIComponent(id.slice(5))}` : `/api/place-photos/about/${encodeURIComponent(id)}?soon=1`;
  let dropped = 0, fresh = again; // (fresh until one ask is answered: a dropped "Try again" is still a "Try again")
  for (let asks = 0; asks < 15; asks++) {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 45_000);
    const asked = Date.now();
    try {
      const res = await fetch(path + (fresh ? "&fresh=1" : ""), { headers: token ? { Authorization: `Bearer ${token}` } : {}, signal: ctl.signal });
      const body = await res.json().catch(() => null);
      fresh = false;
      if (res.ok && body?.writing === true) {
        // (still being written: ask again. The server holds each ask up to 20 seconds, so this is no tight loop;
        // the pause covers an answer that came back at once)
        if (Date.now() - asked < 2000) await pause(2000);
        continue;
      }
      if (!res.ok || !body || body.error) return { error: body?.error || "Scout couldn't write this just now. Try again in a minute." };
      try { localStorage.setItem(KEY(id), JSON.stringify(body)); } catch { /* full */ }
      return body as About;
    } catch {
      // (the phone let go of this ask: the writing goes on at the server, so ask again, a few times)
      asks--;
      if (++dropped > 5) break;
      await pause(2000);
      if (navigator.onLine === false) return { error: "No signal right now. It opens once there's signal." };
    } finally { clearTimeout(t); }
  }
  return { error: "That took too long. Try again in a moment." };
}
