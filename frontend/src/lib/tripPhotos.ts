/**
 * Your own photos, on the day you took them (backend routes/tripPhotos.ts; Oct 15 2026). Each photo is shrunk here on the
 * phone (a sharp copy ~1800 px and a small one for strips) and filed under the day its own clock says it was taken — the
 * day you're looking at when it carries none. Yours alone until you share it with the trip.
 */
import { useEffect, useState } from "react";
import { api } from "./api";
import { whoIs } from "./offlineStore";
import type { Reaction, PhotoWords } from "./photoNews";
import type { Frac } from "./cropBox";
import { countsAsGone } from "./photosPage";

export interface TripPhoto {
  id: string; dayDate: string; takenAt: string | null; caption: string | null; shared: boolean; authorName: string; mine: boolean;
  width: number | null; height: number | null; url: string; thumbUrl: string; createdAt: string;
  // (Batch 222: when it was shared, and what people said about it, already filtered for this person by the server)
  sharedAt?: string | null; reactions?: Reaction[]; words?: PhotoWords[];
  // (Batch 219, to its taker only, on a photo they have cropped: the first picture's address, and the box on it now; null
  // when the whole photo shows again)
  original?: { url: string; box: Frac | null };
}
export const PHOTOS_CHANGED = "wander:photos-changed";

// Open photo screens ask again when the trip changed (the others' share, unshare or delete arrive as a quiet change) and
// when Wander comes back to the front — a phone asleep in a pocket misses the news (tourist77, Oct 15 2026: a day left
// open kept showing a photo its taker had made private)
if (typeof window !== "undefined") {
  let last = 0;
  const again = () => { last = Date.now(); window.dispatchEvent(new Event(PHOTOS_CHANGED)); };
  window.addEventListener("wander:data-changed", again);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && Date.now() - last > 15_000) again(); });
}

// Each person's own copy, named from the sign-in itself and fixed before asking: on a shared phone Julie never sees
// Andy's list — not even his slow answer landing after she signed in (tourist75, tourist76; Oct 15 2026)
const PREFIX = "wander:photos:";
const token = () => { try { return localStorage.getItem("wander_token"); } catch { return null; } };
const key = (who: string, tripId: string, date: string | null) => `${PREFIX}${who}:${tripId}:${date || "all"}`;
export function savedPhotos(tripId: string, date: string | null): TripPhoto[] | undefined {
  const who = whoIs(token());
  if (!who) return undefined;
  try { const raw = localStorage.getItem(key(who, tripId, date)); return raw ? JSON.parse(raw) : undefined; } catch { return undefined; }
}
export type Seen = { photos: string | null; news: string | null };
const SEEN = (who: string) => `wander:photos-seen:${who}`;
/** When this person last opened Photos and last read what is new on their own (Batch 222), as Wander last said */
export function savedSeen(): Seen {
  const who = whoIs(token());
  try { const s = who ? JSON.parse(localStorage.getItem(SEEN(who)) || "null") : null; return s && typeof s === "object" ? { photos: s.photos ?? null, news: s.news ?? null } : { photos: null, news: null }; } catch { return { photos: null, news: null }; }
}
export async function photosOf(tripId: string, date: string | null): Promise<{ photos: TripPhoto[]; shareDefault: boolean; seen?: Seen } | null> {
  const asked = token(), who = whoIs(asked);
  if (!who) return null;
  try {
    const r = await api.get<{ photos: TripPhoto[]; shareDefault: boolean; seen?: Seen }>(`/trip-photos/trip/${tripId}${date ? `?date=${date}` : ""}`);
    if (token() !== asked) return null;                       // someone else is signed in now: not theirs to see or keep
    // (a day's list, and the whole trip's: the Photos page and Home's Photos row read it back for their first paint,
    // Batch 221. It is replaced on every answer, so a photo taken back leaves it with the next one — tourist77 was a
    // whole-trip list kept but never read back or replaced)
    try { localStorage.setItem(key(who, tripId, date), JSON.stringify(r.photos)); } catch { /* full */ }
    // (the later of Wander's answer and what this phone just marked: an answer to a request sent before "seen" landed
    // must not bring back news already read. Both are Wander's times)
    if (r.seen) {
      const had = savedSeen(), later = (a: string | null, b: string | null) => (a && b ? (a > b ? a : b) : a || b);
      r.seen = { photos: later(r.seen.photos, had.photos), news: later(r.seen.news, had.news) };
      try { localStorage.setItem(SEEN(who), JSON.stringify(r.seen)); } catch { /* full */ }
    }
    forgetGone(who);
    return r;
  } catch {
    // (no answer — a weak signal gave up: ask again soon, so a list holding a photo taken back since doesn't stay;
    // tourist78)
    if (!retrying) { retrying = true; setTimeout(() => { retrying = false; window.dispatchEvent(new Event(PHOTOS_CHANGED)); }, 15_000); }
    return null;
  }
}
let retrying = false;

/** Someone else's photos only once their picture has come — never a name, time or caption for a photo the server no
 *  longer gives this person (tourist78: on a weak signal Play showed "Ken's photo · 9:00 PM" and its caption over black,
 *  from the phone's old list, after Ken had made it private). Your own show at once. */
const cameIn = new Set<string>();
/** A picture's address without its version (Batch 219): a photo its taker crops keeps showing on the others' screens while
 *  the new picture comes. It dropped out of their list, and an open viewer with one photo closed, until it had. */
export const showKey = (url: string) => url.replace(/&v=\d+$/, "");
export function useShowable(photos: TripPhoto[]): TripPhoto[] {
  const [, redraw] = useState(0);
  const key = photos.map((p) => (p.mine ? "" : p.thumbUrl)).join("|");
  useEffect(() => {
    let live = true;
    for (const p of photos) {
      if (p.mine || cameIn.has(showKey(p.thumbUrl))) continue;
      const im = new Image();
      im.onload = () => { cameIn.add(showKey(p.thumbUrl)); if (live) redraw((n) => n + 1); };
      im.src = p.thumbUrl;
    }
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return photos.filter((p) => p.mine || cameIn.has(showKey(p.thumbUrl)));
}
/** The phone's copies of photos no longer in any of this person's lists (made private again, deleted, or someone
 *  else's) go — so with no signal later, a photo its taker took back doesn't open from the phone. Batch 219: and a
 *  picture no list asks for any more, such as the one a crop replaced, so what was cropped away doesn't stay on phones */
function forgetGone(who: string) {
  if (typeof caches === "undefined") return;
  const keep = new Set<string>();
  const at = (u: string) => { try { const x = new URL(u, location.origin); return x.pathname + x.search; } catch { return u; } };
  try {
    for (const k of Object.keys(localStorage)) if (k.startsWith(`${PREFIX}${who}:`)) {
      for (const p of JSON.parse(localStorage.getItem(k) || "[]") as TripPhoto[]) for (const u of [p.url, p.thumbUrl, p.original?.url]) if (u) keep.add(at(u));
    }
  } catch { return; }
  caches.open("wander-photos-v1").then(async (c) => {
    for (const req of await c.keys()) if (!keep.has(at(req.url))) await c.delete(req);
  }).catch(() => { /* nothing kept */ });
}

/** The photo's own "taken" clock, from its EXIF (DateTimeOriginal) — "2026-10-15T19:42", or null */
async function takenAtOf(file: File): Promise<string | null> {
  try {
    const buf = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (buf.getUint16(0) !== 0xffd8) return null;
    let off = 2;
    while (off + 4 < buf.byteLength) {
      const marker = buf.getUint16(off), size = buf.getUint16(off + 2);
      if (marker === 0xffe1 && buf.getUint32(off + 4) === 0x45786966) {
        const tiff = off + 10, little = buf.getUint16(tiff) === 0x4949;
        const u16 = (o: number) => buf.getUint16(tiff + o, little), u32 = (o: number) => buf.getUint32(tiff + o, little);
        const tagIn = (ifd: number, tag: number) => { const n = u16(ifd); for (let i = 0; i < n; i++) { const e = ifd + 2 + i * 12; if (u16(e) === tag) return e; } return -1; };
        const exifPtr = tagIn(u32(4), 0x8769);
        if (exifPtr < 0) return null;
        const dt = tagIn(u32(exifPtr + 8), 0x9003);
        if (dt < 0) return null;
        const at = u32(dt + 8);
        let s = ""; for (let i = 0; i < 19; i++) s += String.fromCharCode(buf.getUint8(tiff + at + i));
        const m = s.match(/^(\d{4}):(\d{2}):(\d{2}) (\d{2}):(\d{2})/);
        return m ? `${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}` : null;
      }
      if ((marker & 0xff00) !== 0xff00) return null;
      off += 2 + size;
    }
  } catch { /* no date in it */ }
  return null;
}

/** A sharp copy and a small one, drawn upright (the phone's own orientation) */
async function shrink(file: File): Promise<{ image: string; thumb: string; width: number; height: number } | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
    const draw = (max: number, q: number) => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext("2d"); if (!g) return null;
      g.drawImage(img, 0, 0, c.width, c.height);
      return { data: c.toDataURL("image/jpeg", q).split(",")[1], w: c.width, h: c.height };
    };
    const full = draw(1800, 0.82), small = draw(480, 0.75);
    return full && small ? { image: full.data, thumb: small.data, width: full.w, height: full.h } : null;
  } catch { return null; } finally { URL.revokeObjectURL(url); }
}

/** Keep photos, one at a time (`onEach` after each). The day each goes under: its own clock's day if it's on the trip,
 *  else `day`. Returns how many were kept, their ids (Batch 247: the viewer opens on a collage just kept), and the first
 *  problem, if any. */
export async function keepPhotos(tripId: string, files: File[], day: string, shared: boolean, trip: { first: string; last: string },
  onEach?: (done: number, total: number) => void): Promise<{ kept: number; ids: string[]; days: string[]; elsewhereCount: number; error: string | null }> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return { kept: 0, ids: [], days: [], elsewhereCount: 0, error: "No signal right now. Add them again when there's signal." };
  let kept = 0, elsewhereCount = 0, error: string | null = null;
  const days = new Set<string>(), ids: string[] = [];
  for (const f of files) {
    const [taken, small] = await Promise.all([takenAtOf(f), shrink(f)]);
    if (!small) { error ??= `“${f.name || "That photo"}” couldn't be read on this phone.`; continue; }
    const own = taken?.slice(0, 10);
    const dayDate = own && own >= trip.first && own <= trip.last ? own : day;
    try {
      const r = await api.post<{ id?: string }>(`/trip-photos/trip/${tripId}`, { ...small, dayDate, takenAt: taken, shared });
      if (r?.id) ids.push(r.id);
      kept++; days.add(dayDate); if (dayDate !== day) elsewhereCount++;
    } catch (e: any) { error ??= e?.message && !/^Request failed|Failed to fetch|Load failed/i.test(e.message) ? e.message : "A photo didn't upload — the signal may be weak. Try that one again."; }
    onEach?.(kept, files.length);
  }
  if (kept) window.dispatchEvent(new Event(PHOTOS_CHANGED));
  return { kept, ids, days: [...days], elsewhereCount, error };
}

export async function sharePhoto(id: string, shared: boolean): Promise<boolean> {
  try { await api.patch(`/trip-photos/${id}`, { shared }); window.dispatchEvent(new Event(PHOTOS_CHANGED)); return true; } catch { return false; }
}
/** Share many of your own photos with the trip, or keep them just for you (Batch 221). How many changed, or null when
 *  it didn't go through (no signal): then nothing on the phone changes. */
export async function shareMany(tripId: string, ids: string[], shared: boolean): Promise<{ changed: number; ids: string[] } | null> {
  if (!ids.length) return { changed: 0, ids: [] };
  if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
  try {
    const r = await api.patch<{ changed: number; ids: string[] }>(`/trip-photos/trip/${tripId}/share`, { ids, shared });
    if (!r || typeof r.changed !== "number") return null;
    // (the phone's own lists, at once, so a list read before the next answer says the same: then everyone asks again)
    const who = whoIs(token());
    const now = new Set(r.ids);
    if (who) try {
      for (const k of Object.keys(localStorage)) {
        if (!k.startsWith(`${PREFIX}${who}:${tripId}:`)) continue;
        const list = JSON.parse(localStorage.getItem(k) || "[]") as TripPhoto[];
        localStorage.setItem(k, JSON.stringify(list.map((p) => (now.has(p.id) ? { ...p, shared } : p))));
      }
    } catch { /* full or unreadable: the next answer replaces it */ }
    window.dispatchEvent(new Event(PHOTOS_CHANGED));
    return r;
  } catch { return null; }
}

/**
 * A photo as a file, for the iPhone's own share sheet, where "Save Image" puts it in the photo library (Batch 221; Ken,
 * Dec 19 2026: "I might want to download other people's photos that are made visible to me into my own photo
 * library"). null when it can't be fetched (taken back since, or no signal).
 */
export async function photoFile(p: TripPhoto): Promise<File | null> {
  try {
    const r = await fetch(p.url);
    if (!r.ok) return null;
    const blob = await r.blob();
    const who = (p.authorName.trim().split(/\s+/)[0] || "Wander").replace(/[^A-Za-z0-9-]/g, "");
    return new File([blob], `${who}-${p.dayDate}-${p.id.slice(-5)}.jpg`, { type: blob.type || "image/jpeg" });
  } catch { return null; }
}
/** Will this phone's share sheet take these files? Asked at the moment of the tap */
export function sheetTakes(files: File[]): boolean {
  try { return typeof navigator !== "undefined" && typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files }); } catch { return false; }
}
/** Hand files to the share sheet: "shared", "cancelled" (the person closed it: not an error, nothing is said),
 *  "blocked" (the phone wants a fresh tap) or "failed" */
export async function toShareSheet(files: File[]): Promise<"shared" | "cancelled" | "blocked" | "failed"> {
  try { await navigator.share({ files }); return "shared"; } catch (e: any) {
    if (e?.name === "AbortError") return "cancelled";
    if (e?.name === "NotAllowedError") return "blocked";
    return "failed";
  }
}

/**
 * Batch 222: reacting, words, and "seen". Each tells the open photo screens to ask again; the server's answer is what
 * shows. A reaction: `emoji` puts mine (a new one replaces it), null takes it off.
 */
export async function reactPhoto(id: string, emoji: string | null): Promise<boolean> {
  try {
    if (emoji) await api.put(`/trip-photos/${id}/reaction`, { emoji }); else await api.delete(`/trip-photos/${id}/reaction`);
    window.dispatchEvent(new Event(PHOTOS_CHANGED));
    return true;
  } catch { return false; }
}
export async function writeWords(id: string, words: string): Promise<boolean> {
  try { await api.post(`/trip-photos/${id}/words`, { words }); window.dispatchEvent(new Event(PHOTOS_CHANGED)); return true; } catch { return false; }
}
export async function removeWords(wordsId: string): Promise<boolean> {
  try { await api.delete(`/trip-photos/words/${wordsId}`); window.dispatchEvent(new Event(PHOTOS_CHANGED)); return true; } catch { return false; }
}
/** This person has opened Photos ("photos"), or read what is new on their own ("news"). Wander stamps it by its own
 *  clock; until its next answer the phone counts as seen everything its own lists already hold, so Home doesn't call
 *  something new that was just looked at, whatever this phone's clock says. */
export async function markSeen(tripId: string, what: "photos" | "news"): Promise<void> {
  const who = whoIs(token());
  if (!who) return;
  // (only Wander's own times: a phone clock that runs ahead would otherwise hide what comes next)
  let latest = savedSeen()[what] || "";
  for (const p of savedPhotos(tripId, null) || []) {
    for (const t of [p.sharedAt, p.createdAt, ...(p.reactions || []).map((r) => r.at), ...(p.words || []).map((w) => w.at)]) if (t && t > latest) latest = t;
  }
  if (latest) try { localStorage.setItem(SEEN(who), JSON.stringify({ ...savedSeen(), [what]: latest })); } catch { /* full */ }
  try { await api.post("/trip-photos/seen", { what }); } catch { /* no signal: the next open says it again */ }
}

export async function captionPhoto(id: string, caption: string): Promise<boolean> {
  try { await api.patch(`/trip-photos/${id}`, { caption }); window.dispatchEvent(new Event(PHOTOS_CHANGED)); return true; } catch { return false; }
}
/** Batch 219: the taker's crop (the new picture, its small copy, its size and the box on the first picture), and "Back to
 *  the whole photo". Each tells the open photo screens to ask again; false when it didn't go through. */
export async function cropPhoto(id: string, crop: { image: string; thumb: string; width: number; height: number; box: Frac }): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  try { await api.put(`/trip-photos/${id}/crop`, crop); window.dispatchEvent(new Event(PHOTOS_CHANGED)); return true; } catch { return false; }
}
export async function wholePhotoAgain(id: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
  try { await api.delete(`/trip-photos/${id}/crop`); window.dispatchEvent(new Event(PHOTOS_CHANGED)); return true; } catch { return false; }
}
export async function deletePhoto(id: string): Promise<boolean> {
  try { await api.delete(`/trip-photos/${id}`); window.dispatchEvent(new Event(PHOTOS_CHANGED)); return true; } catch { return false; }
}
/** Batch 248: several of one's own photos at once, from the Photos select bar: the same route as deletePhoto, one call
 *  each, side by side, and the list asked for again once at the end. One already gone (404) counts as deleted. */
export async function deletePhotos(ids: string[]): Promise<{ gone: string[]; failed: string[] }> {
  const answers = await Promise.all(ids.map(async (id) => {
    try { await api.delete(`/trip-photos/${id}`); return countsAsGone(true); } catch (e) { return countsAsGone(false, (e as { status?: number })?.status); }
  }));
  const gone = ids.filter((_, i) => answers[i]);
  if (gone.length) window.dispatchEvent(new Event(PHOTOS_CHANGED));
  return { gone, failed: ids.filter((_, i) => !answers[i]) };
}
