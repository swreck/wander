/**
 * A real place on a day (Batch 254, Dec 26 2026). The moment: lunch in Hué, someone read about the salt coffee there and
 * says "let's go at 3". Ken has Wander; in under a minute the café is on today at 3:00 PM for everyone as a real place:
 * its name, its address, its hours that Sunday, how far it is from the hotel, a photo, directions to that exact place.
 * What Maybes taught: no list of its own, no vote, no alert. The place sits in the day at its time.
 *
 * Everything said of the place is Google's for that one place id. A phone sends only the id it picked; the name, address
 * and point kept with the plan are fetched here by that id, never taken from the phone. Its photos, hours and "About this
 * place" come through the same place_photos row her plan's places use, made from the id the person chose (no check that
 * it is "her line's" place: the person chose it).
 *
 * The words for hours and warnings are said the same way on the phone (frontend lib/placeDay.ts, held equal by
 * tests/b254-place-form-phone.test.ts), so Scout's read-back matches the line.
 */
import prisma from "./db.js";
import { allow } from "./usage.js";
import { hoursOf, knownHits, type Hours, type PlaceHit } from "./placePhotos.js";
import { hotelToMeasureFrom, hotelPointOf } from "./planHotelNear.js";

export type Point = { lat: number; lng: number };
/** A place as Google gives it for one id */
export interface FoundPlace { placeId: string; name: string; address: string; lat: number | null; lng: number | null; hours: Hours | null }
/** One match the finder offers: what the phone's card shows (and `hours`, so the phone can warn for the time chosen) */
export interface Match { placeId: string; name: string; address: string; hoursWords: string | null; hours: Hours | null; howFar: string | null }

const BASE = "https://maps.googleapis.com/maps/api/place";
const DETAIL_FIELDS = "place_id,name,formatted_address,geometry,opening_hours,current_opening_hours,business_status";
// (a Google place id: letters, digits, "-" and "_")
const PLACE_ID = /^[A-Za-z0-9_-]{10,300}$/;
export const isPlaceId = (s: unknown): s is string => typeof s === "string" && PLACE_ID.test(s);
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const at0 = (d: string) => new Date(`${d}T00:00:00.000Z`);

// ── Hours, in words (the phone's lib/placeDay.ts says them the same way) ──
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const mins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(2, 4));
/** 420 → "7 AM", 1350 → "10:30 PM"; `minutes` true: "3:00 PM" (a time someone chose) */
export function clockWords(m: number, minutes = false): string {
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return `${h % 12 || 12}${mm || minutes ? `:${String(mm).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}
const weekday = (date: string) => DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
const dayBefore = (date: string) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const alwaysOpen = (h: Hours) => h.weekly.length === 1 && !h.weekly[0].close && h.weekly[0].open.time === "0000";

/** The spans a place opens on a date, in minutes from that midnight (a close after midnight runs past 1440); [] when it
 *  is closed that day; null when Google gives nothing for it. Google's own hours for the date come first. */
function ownSpans(h: Hours, date: string): [number, number][] | null {
  const dates = h.dated.map((d) => d.open.date).sort();
  if (dates.length && dates[0] <= date && date <= dates[dates.length - 1]) {
    return h.dated.filter((d) => d.open.date === date).map((d) => [mins(d.open.time), d.close ? mins(d.close.time) + (d.close.date > date ? 1440 : 0) : 1440] as [number, number]);
  }
  if (!h.weekly.length) return null;
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return h.weekly.filter((p) => p.open.day === day).map((p) => [mins(p.open.time), p.close ? mins(p.close.time) + (p.close.day !== day ? 1440 : 0) : 1440] as [number, number]);
}
/** The night before's hours that run past midnight into this date: [0, close] */
function spill(h: Hours, date: string): [number, number][] {
  return (ownSpans(h, dayBefore(date)) || []).filter(([, c]) => c > 1440).map(([, c]) => [0, c - 1440] as [number, number]);
}
const statusWords = (h: Hours) => h.status === "CLOSED_PERMANENTLY" ? "Google lists it as permanently closed."
  : h.status === "CLOSED_TEMPORARILY" ? "Google lists it as temporarily closed." : null;

/** A place's hours on that date, said with its weekday: "Open 7 AM to 10 PM on Sunday", "Closed on Sunday", "Open 24
 *  hours". Null when Google gives no hours: then nothing is said about hours, never "open". */
export function dayHoursWords(h: Hours | null | undefined, date: string): string | null {
  if (!h || !DATE.test(date)) return null;
  const st = statusWords(h);
  if (st) return st;
  if (alwaysOpen(h)) return "Open 24 hours";
  const own = ownSpans(h, date);
  if (!own) return null;
  if (!own.length) return `Closed on ${weekday(date)}`;
  return `Open ${[...own].sort((a, b) => a[0] - b[0]).map(([o, c]) => `${clockWords(o)} to ${clockWords(c)}`).join(" and ")} on ${weekday(date)}`;
}

/** Said when the time chosen falls outside the hours: "Not open at 3:00 PM on Sunday." (round three: "Closed at 11:30 PM"
 *  read as a closing time). Null when it is open then, or when
 *  nothing is known. A warning, never a block. */
export function closedWords(h: Hours | null | undefined, date: string, time: string | null | undefined): string | null {
  if (!h || !time || !/^\d{2}:\d{2}$/.test(time) || !DATE.test(date)) return null;
  const st = statusWords(h);
  if (st) return st;
  if (alwaysOpen(h)) return null;
  const own = ownSpans(h, date);
  if (!own) return null;
  const t = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const late = spill(h, date);
  if ([...own, ...late].some(([o, c]) => o <= t && t < c)) return null;
  if (!own.length && !late.length) return `Closed all day on ${weekday(date)}.`;
  return `Not open at ${clockWords(t, true)} on ${weekday(date)}.`;
}

/** A timed line of that day within an hour of the time: "The plan has “Cooking class” at 2:30 PM." (the nearest; its
 *  words in curly quotes, so they read as the plan's own: round three) */
export function planNearWords(lines: { time: string | null; title: string }[], time: string | null | undefined): string | null {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return null;
  const t = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const near = lines.filter((l) => !!l.time && /^\d{2}:\d{2}/.test(l.time) && !!l.title.trim())
    .map((l) => ({ l, m: Number(l.time!.slice(0, 2)) * 60 + Number(l.time!.slice(3, 5)) }))
    .filter((x) => Math.abs(x.m - t) <= 60)
    .sort((a, b) => Math.abs(a.m - t) - Math.abs(b.m - t))[0];
  return near ? `The plan has “${near.l.title.trim()}” at ${clockWords(near.m, true)}.` : null;
}

// ── How far ──
export function metresBetween(a: Point, b: Point): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const x = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(x));
}
/** "About 1.1 km from Hue Stay Hotel (0.7 miles)": a straight line, rounded, from a named point */
export function howFarWords(m: number, from: string): string {
  if (m < 150) return `Under 150 m from ${from}`;
  if (m < 1000) return `About ${Math.round(m / 50) * 50} m from ${from}`;
  const km = m / 1000, mi = m / 1609.34;
  return `About ${km < 10 ? km.toFixed(1) : Math.round(km)} km from ${from} (${mi < 10 ? mi.toFixed(1) : Math.round(mi)} miles)`;
}

// ── Google, by id and by words ──
const toFound = (r: any, placeId: string): FoundPlace | null => {
  if (!r?.name) return null;
  const g = r.geometry?.location;
  return { placeId: r.place_id || placeId, name: String(r.name), address: String(r.formatted_address || ""),
    lat: typeof g?.lat === "number" ? g.lat : null, lng: typeof g?.lng === "number" ? g.lng : null, hours: hoursOf(r) };
};
const byIdKept = new Map<string, { at: number; found: FoundPlace }>();
/** Google's listing of one place by its id: the place, null when Google has no such place, "down" when it couldn't be
 *  asked (no answer, a refusal, today's ceiling). Kept half an hour. */
export async function placeById(placeId: string): Promise<FoundPlace | null | "down"> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key || !isPlaceId(placeId)) return key ? null : "down";
  const kept = byIdKept.get(placeId);
  if (kept && Date.now() - kept.at < 30 * 60_000) return kept.found;
  if (!(await allow("google.details"))) return "down";
  try {
    const d: any = await (await fetch(`${BASE}/details/json?place_id=${encodeURIComponent(placeId)}&fields=${DETAIL_FIELDS}&language=en&key=${key}`)).json();
    if (["NOT_FOUND", "INVALID_REQUEST", "ZERO_RESULTS"].includes(d?.status)) return null;
    if (d?.status !== "OK") return "down";
    const found = toFound(d.result, placeId);
    if (found) byIdKept.set(placeId, { at: Date.now(), found });
    return found;
  } catch { return "down"; }
}
/** Google's text search near a point: its results, or "down" */
async function search(words: string, near: Point | null, radius: number): Promise<any[] | "down"> {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return "down";
  if (!(await allow("google.search"))) return "down";
  const where = near ? `&location=${near.lat},${near.lng}&radius=${radius}` : "";
  try {
    const s: any = await (await fetch(`${BASE}/textsearch/json?query=${encodeURIComponent(words.slice(0, 200))}${where}&language=en&key=${key}`)).json();
    if (s?.status === "ZERO_RESULTS") return [];
    if (s?.status !== "OK") return "down";
    return Array.isArray(s.results) ? s.results : [];
  } catch { return "down"; }
}
const pointOf = (r: any): Point | null => (typeof r?.geometry?.location?.lat === "number" ? { lat: r.geometry.location.lat, lng: r.geometry.location.lng } : null);
const open = (r: any) => !!r?.place_id && r.business_status !== "CLOSED_PERMANENTLY";

// ── A Google Maps link in the words (read first; only Google Maps' own hosts are ever opened) ──
const LINK = /https?:\/\/[^\s<>"']+/i;
export const linkIn = (words: string): string | null => words.match(LINK)?.[0]?.replace(/[).,;!?]+$/, "") ?? null;
const isShare = (u: URL) => u.protocol === "https:" && u.hostname === "maps.app.goo.gl";
const isGoogleMaps = (u: URL) => (u.protocol === "https:" || u.protocol === "http:") && (u.hostname === "google.com" || u.hostname === "www.google.com") && u.pathname.startsWith("/maps");
/** A share link followed hop by hop, never to another host: the google.com/maps address it leads to, or null */
async function followed(link: string): Promise<URL | null> {
  let u: URL;
  try { u = new URL(link); } catch { return null; }
  for (let hop = 0; hop < 4; hop++) {
    if (isGoogleMaps(u)) return u;
    if (!isShare(u)) return null;
    try {
      const r = await fetch(u.toString(), { redirect: "manual", signal: AbortSignal.timeout(6000) });
      const to = r.headers.get("location");
      if (r.status < 300 || r.status >= 400 || !to) return null;
      u = new URL(to, u);
    } catch { return null; }
  }
  return null;
}
/** What a google.com/maps address says: the place's id, its name, its point */
function readMaps(u: URL): { placeId: string | null; name: string | null; point: Point | null } {
  const q = u.searchParams.get("q") || "";
  const placeId = [u.searchParams.get("query_place_id"), u.searchParams.get("place_id"), q.match(/^place_id:(\S+)$/)?.[1] ?? null].find((x) => isPlaceId(x)) ?? null;
  const raw = u.pathname.match(/\/maps\/place\/([^/]+)/)?.[1];
  let name: string | null = null;
  try { name = raw ? decodeURIComponent(raw.replace(/\+/g, " ")) : null; } catch { name = null; }
  name ??= (u.searchParams.get("query") || (q && !q.startsWith("place_id:") ? q : "")) || null;
  const full = u.toString();
  const d = full.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) || full.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  return { placeId, name: name?.trim() || null, point: d ? { lat: Number(d[1]), lng: Number(d[2]) } : null };
}

// ── The finder ──
export type FindResult =
  | { ok: true; city: string | null; link: boolean; linkFailed?: boolean; matches: Match[] }
  | { ok: false; status: number; error: string };

/** Where "how far" is measured from: the phone's point when given (Scout's question carries it), else that night's hotel
 *  for the person, by the plan (its own point, or Google's for its name); none when neither is known */
async function measureFrom(tripId: string, person: string, date: string, here: Point | null): Promise<{ at: Point; from: string } | null> {
  if (here) return { at: here, from: "where you are" };
  const h = await hotelToMeasureFrom(tripId, { person, own: { from: null, to: null }, today: date }).catch(() => null);
  if (!h || "error" in h) return null;
  const at = await hotelPointOf(h.stay).catch(() => null);
  return at ? { at, from: h.stay.name } : null;
}
const matchOf = (f: FoundPlace, date: string, from: { at: Point; from: string } | null): Match => ({
  placeId: f.placeId, name: f.name, address: f.address, hoursWords: dayHoursWords(f.hours, date), hours: f.hours,
  howFar: from && f.lat != null && f.lng != null ? howFarWords(metresBetween(from.at, { lat: f.lat, lng: f.lng }), from.from) : null,
});

/** Up to three places for someone's words on a day of the trip, searched near that day's city (a Google Maps link in
 *  the words is read first). Each with its name, address, that day's hours in words and how far it is. */
export async function findPlaces(input: { tripId: string; person: string; date: string; words: string; here?: Point | null; most?: number }): Promise<FindResult> {
  const words = String(input.words || "").trim().slice(0, 400);
  const date = String(input.date || "").slice(0, 10);
  if (!DATE.test(date)) return { ok: false, status: 400, error: "Which day is this for?" };
  const day = await prisma.day.findFirst({ where: { tripId: input.tripId, date: at0(date) }, select: { city: { select: { name: true, latitude: true, longitude: true } } } });
  if (!day) return { ok: false, status: 400, error: "That day isn't part of this trip." };
  if (words.replace(/\s+/g, "").length < 3) return { ok: false, status: 400, error: "Type at least three letters of its name." };
  if (!process.env.GOOGLE_MAPS_API_KEY) return { ok: false, status: 503, error: "Maps didn't answer just now." };
  const city = day.city?.name ?? null;
  const cityAt = day.city?.latitude != null && day.city?.longitude != null ? { lat: day.city.latitude, lng: day.city.longitude } : null;
  const from = await measureFrom(input.tripId, input.person, date, input.here ?? null);
  const link = linkIn(words);
  if (link) {
    const u = await followed(link);
    if (!u) return { ok: true, city, link: true, linkFailed: true, matches: [] };
    const said = readMaps(u);
    if (said.placeId) {
      const f = await placeById(said.placeId);
      if (f === "down") return { ok: false, status: 502, error: "Maps didn't answer just now." };
      return { ok: true, city, link: true, matches: f ? [matchOf(f, date, from)] : [] };
    }
    if (!said.name) return { ok: true, city, link: true, linkFailed: true, matches: [] };
    const near = said.point ?? cityAt;
    const found = await search(said.name, near, said.point ? 300 : 20000);
    if (found === "down") return { ok: false, status: 502, error: "Maps didn't answer just now." };
    const best = found.filter(open).map((r) => ({ r, m: said.point && pointOf(r) ? metresBetween(said.point, pointOf(r)!) : 0 }))
      .filter((x) => !said.point || x.m <= 300).sort((a, b) => a.m - b.m)[0];
    if (!best) return { ok: true, city, link: true, matches: [] };
    const f = await placeById(best.r.place_id);
    const place = f && f !== "down" ? f : toFound(best.r, best.r.place_id);
    return { ok: true, city, link: true, matches: place ? [matchOf(place, date, from)] : [] };
  }
  const found = await search(cityAt ? words : [words, city].filter(Boolean).join(" "), cityAt, 20000);
  if (found === "down") return { ok: false, status: 502, error: "Maps didn't answer just now." };
  // (near that day's city: a café of the same name in another town is not offered)
  const here = found.filter(open).filter((r) => !cityAt || !pointOf(r) || metresBetween(cityAt, pointOf(r)!) <= 30_000).slice(0, input.most ?? 3);
  const places = await Promise.all(here.map(async (r) => {
    const f = await placeById(r.place_id);
    return f && f !== "down" ? f : toFound(r, r.place_id);
  }));
  return { ok: true, city, link: false, matches: places.filter((p): p is FoundPlace => !!p).map((p) => matchOf(p, date, from)) };
}

// ── The place's own row of photos, hours and "About this place" ──
export const placeRowKey = (placeId: string) => `place:${placeId}`;
/** The place_photos row for a place a traveler chose: one already checked "yes" for that very Google place (her plan's,
 *  its photos already checked), else one of its own, made now from Google's listing by the id. Its photos are looked at
 *  by the photo check when a phone first asks for one (services/placePhotoChecks.ts), as every place's are. */
export async function placeRowFor(p: { placeId: string; name: string; address: string; hours: Hours | null }): Promise<{ id: string; checkedAt: Date }> {
  const query = placeRowKey(p.placeId);
  const own = await prisma.placePhoto.findUnique({ where: { query }, select: { id: true, checkedAt: true } });
  if (own) return own;
  const hers = await prisma.placePhoto.findFirst({ where: { placeId: p.placeId, verdict: "yes" }, orderBy: { checkedAt: "desc" }, select: { id: true, checkedAt: true } });
  if (hers) return hers;
  // (why starts "[2] ": the place photos' current rules, so the background re-check never searches for it by its key)
  return prisma.placePhoto.upsert({
    where: { query },
    create: { query, line: p.name, placeId: p.placeId, name: p.name, address: p.address || null, photos: [], verdict: "yes", why: "[2] chosen by a traveler for a plan on a day",
      hours: (p.hours ?? { weekly: [], dated: [], status: null, at: Date.now() }) as any, checkedAt: new Date() },
    update: {},
    select: { id: true, checkedAt: true },
  });
}

/** What a day's line needs to draw a place: its photo row, that day's hours, a warning for its time, and how far it is
 *  from that night's hotel for the person looking, in the finder's own words (round three: Larisa at 2:40 PM chooses
 *  Walk or Taxi by it). No point for that hotel, or none for the place: no distance. */
export interface PlaceDrawn { rowId: string | null; hit: PlaceHit | null; hoursWords: string | null; closedWords: string | null; howFar: string | null }
export async function drawnPlaces(choices: { id: string; date: string; time: string | null; place: { placeId: string; lat?: number | null; lng?: number | null } | null }[],
  viewer?: { tripId: string; person: string }): Promise<Map<string, PlaceDrawn>> {
  const withPlace = choices.filter((c) => c.place);
  const out = new Map<string, PlaceDrawn>();
  if (!withPlace.length) return out;
  // (that night's hotel, once a date: the hotel's own point, or Google's for its name, kept while the server runs)
  const fromOn = new Map<string, Promise<{ at: Point; from: string } | null>>();
  const farOf = async (c: (typeof withPlace)[number]): Promise<string | null> => {
    const p = c.place!;
    if (!viewer || p.lat == null || p.lng == null) return null;
    const date = String(c.date).slice(0, 10);
    if (!fromOn.has(date)) fromOn.set(date, measureFrom(viewer.tripId, viewer.person, date, null).catch(() => null));
    const from = await fromOn.get(date)!;
    return from ? howFarWords(metresBetween(from.at, { lat: p.lat, lng: p.lng }), from.from) : null;
  };
  const far = new Map(await Promise.all(withPlace.map(async (c) => [c.id, await farOf(c)] as const)));
  const ids = [...new Set(withPlace.map((c) => c.place!.placeId))];
  const rows = await prisma.placePhoto.findMany({ where: { OR: [{ query: { in: ids.map(placeRowKey) } }, { placeId: { in: ids }, verdict: "yes" }] },
    select: { id: true, query: true, placeId: true, name: true, verdict: true, checkedAt: true, hours: true }, orderBy: { checkedAt: "desc" } });
  const rowOf = (pid: string) => rows.find((r) => r.query === placeRowKey(pid)) ?? rows.find((r) => r.placeId === pid && r.verdict === "yes") ?? null;
  const hits = await knownHits(rows.filter((r) => ids.some((pid) => rowOf(pid)?.id === r.id)));
  for (const c of withPlace) {
    const row = rowOf(c.place!.placeId);
    const hours = (row?.hours as Hours | null) ?? null;
    out.set(c.id, { rowId: row?.id ?? null, hit: row ? hits.get(row.id) ?? null : null, hoursWords: dayHoursWords(hours, c.date), closedWords: closedWords(hours, c.date, c.time), howFar: far.get(c.id) ?? null });
  }
  return out;
}

/** The timed lines of a day in the plan as it stands (the current copy), for "The plan has … at …" */
export async function planLinesOn(tripId: string, date: string): Promise<{ time: string | null; title: string }[]> {
  if (!DATE.test(date)) return [];
  const items = await prisma.guideItem.findMany({ where: { tripId, date: at0(date), time: { not: null }, kind: { not: "deadline" }, snapshot: { status: "current" } }, select: { time: true, title: true } });
  return items;
}

// ── A plan's words with its time said again (Batch 254 round two: Scout saved "Cà phê Muối, the salt coffee place in
// Huế, at 3:00 PM" at 15:00, and the day showed the time twice) ──
const SAID_TIME = /(?:,\s*(?:at\s+)?|\s+at\s+)(\d{1,2})(?::(\d{2}))?\s*([ap])?\.?\s*(?:m\.?)?\s*\.?\s*$/i;
/** The words without a time at their end that is the plan's own time ("…, at 3:00 PM", "at 3 PM", "at 15:00", ", 3pm").
 *  A time with no AM or PM counts only with its minutes ("15:00", "3:00" for 3:00 AM or PM is not guessed). Another time
 *  is the person's own words and stays, as do words that are only a time. */
export function dropSaidTime(text: string, time: string | null | undefined): string {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return text;
  const m = text.match(SAID_TIME);
  if (!m || m.index === undefined) return text;
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  const half = m[3]?.toLowerCase();
  if (!half && !m[2]) return text;
  if (half) { if (h < 1 || h > 12) return text; h = (h % 12) + (half === "p" ? 12 : 0); }
  else if (h > 23 || (h <= 12 && h !== Number(time.slice(0, 2)))) return text;
  if (h * 60 + min !== Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5))) return text;
  const rest = text.slice(0, m.index).replace(/[\s,;–—-]+$/, "");
  return rest.trim() ? rest : text;
}

// ── Places that share a name (Batch 254 round two: the form showed three "Cà Phê Muối" in Huế; Scout took Google's
// first, not the one the person meant) ──
/** Words every café or eatery's name may hold, left aside when names are compared */
const COMMON = new Set(["ca", "phe", "cafe", "caphe", "coffee", "quan", "nha", "hang", "the", "a", "an", "and", "restaurant", "bar", "shop", "house", "tiem", "va"]);
const nameWords = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
/** Two names a person could mean by the same words: equal, or every word of the shorter (coffee's words aside) in the other */
export function alikeNames(a: string, b: string): boolean {
  const [wa, wb] = [nameWords(a), nameWords(b)];
  if (wa.join(" ") === wb.join(" ")) return true;
  const [ka, kb] = [wa.filter((w) => !COMMON.has(w)), wb.filter((w) => !COMMON.has(w))];
  const [short, long] = ka.length <= kb.length ? [ka, kb] : [kb, ka];
  return short.length > 0 && short.every((w) => long.includes(w));
}
/** The street of an address, as a person says it: its first part ("10 Nguyễn Lương Bằng") */
export const streetOf = (address: string) => (address.split(",")[0] || "").trim();

// ── Scout's lookup on a trip built from a plan ──
/** lookup_place on a plan trip: the finder's first match, in the finder's own words, with the day's hours, a warning for
 *  the time, the plan's line near it, and how far (from the phone when Scout's question carries where it is). Its photo
 *  comes by Wander's place-photos route: no key ever reaches a phone. */
export async function scoutLookup(input: { tripId: string; person: string; query: string; date?: string | null; time?: string | null; here?: Point | null }): Promise<{ result: Record<string, unknown>; placeCards?: Record<string, unknown>[] }> {
  const { tripToday } = await import("./dayCountry.js");
  const date = input.date && DATE.test(String(input.date)) ? String(input.date) : await tripToday(input.tripId);
  const time = input.time && /^\d{2}:\d{2}$/.test(String(input.time)) ? String(input.time) : null;
  const r = await findPlaces({ tripId: input.tripId, person: input.person, date, words: String(input.query || ""), here: input.here ?? null, most: 3 });
  if (!r.ok) return { result: { found: false, error: r.error, say: r.status === 400 ? r.error : "Say Maps didn't answer just now, and offer to try again." } };
  if (r.linkFailed) return { result: { found: false, say: "Say you couldn't open that link, and ask for the place's name." } };
  const m = r.matches[0];
  if (!m) return { result: { found: false, say: `Google found no place by that name${r.city ? ` near ${r.city}` : ""}. Say so, and ask for another spelling or a Google Maps link.` } };
  // (the finder's matches that share the first one's name: the person says which, never Google's order; round two)
  const alike = r.matches.filter((x) => alikeNames(m.name, x.name));
  if (alike.length > 1) {
    const matches = alike.map((x) => ({ placeId: x.placeId, name: x.name, street: streetOf(x.address), address: x.address, hoursWords: x.hoursWords, closedWords: closedWords(x.hours, date, time), howFar: x.howFar }));
    return {
      result: { found: true, choose: true, date, matches,
        say: `${matches.length} places share this name. Name each in one short line by its street, how far it is, and its hours that day (hoursWords) when given; when closedWords is given, say it in place of the hours. For one with no hoursWords, say nothing about its hours, and never say it is open. Ask which one they mean, and add nothing until they choose. Their choice of one, in answer to that, is their yes: then add_same_day_plan with that one's placeId. If their answer fits none or more than one, ask again.` },
      placeCards: matches.map((x) => ({ found: true, name: x.name, address: x.address, photoUrl: null })),
    };
  }
  const f = await placeById(m.placeId);
  const row = await placeRowFor(f && f !== "down" ? f : { placeId: m.placeId, name: m.name, address: m.address, hours: m.hours }).catch(() => null);
  const planNear = time ? planNearWords(await planLinesOn(input.tripId, date), time) : null;
  const result = {
    found: true, placeId: m.placeId, name: m.name, address: m.address, date, hoursWords: m.hoursWords, closedWords: closedWords(m.hours, date, time), howFar: m.howFar, planNear,
    say: `To put it on a day: read back its name, its address, hoursWords and howFar in one or two sentences, with closedWords and planNear when they are given, and ask. On their yes: add_same_day_plan with this placeId. ${m.hoursWords ? "" : "Google gives no hours for it: say nothing about its hours, and never say it is open."}`.trim(),
  };
  return { result, placeCards: [{ found: true, name: m.name, address: m.address, photoUrl: row ? `/api/place-photos/${row.id}/0?v=${row.checkedAt.getTime()}&size=small` : null }] };
}
