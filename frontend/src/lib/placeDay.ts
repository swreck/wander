/**
 * A real place on a day, on the phone (Batch 254, Dec 26 2026): the day's form finds a place ("Find this place"), and a
 * plan added with one is drawn as a place line. The hours and the warnings are said in the server's very words
 * (backend services/dayPlace.ts; tests/b254-place-form-phone.test.ts holds the two equal), so what Scout reads back
 * matches the line.
 */
import type { Hours } from "./placeHours";

// ── Hours, in words (the server's services/dayPlace.ts says them the same way) ──
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const mins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(2, 4));
function clockWords(m: number, minutes = false): string {
  const h = Math.floor(m / 60) % 24, mm = m % 60;
  return `${h % 12 || 12}${mm || minutes ? `:${String(mm).padStart(2, "0")}` : ""} ${h < 12 ? "AM" : "PM"}`;
}
const weekday = (date: string) => DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()];
const dayBefore = (date: string) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); };
const alwaysOpen = (h: Hours) => h.weekly.length === 1 && !h.weekly[0].close && h.weekly[0].open.time === "0000";
function ownSpans(h: Hours, date: string): [number, number][] | null {
  const dates = h.dated.map((d) => d.open.date).sort();
  if (dates.length && dates[0] <= date && date <= dates[dates.length - 1]) {
    return h.dated.filter((d) => d.open.date === date).map((d) => [mins(d.open.time), d.close ? mins(d.close.time) + (d.close.date > date ? 1440 : 0) : 1440] as [number, number]);
  }
  if (!h.weekly.length) return null;
  const day = new Date(`${date}T12:00:00Z`).getUTCDay();
  return h.weekly.filter((p) => p.open.day === day).map((p) => [mins(p.open.time), p.close ? mins(p.close.time) + (p.close.day !== day ? 1440 : 0) : 1440] as [number, number]);
}
const spill = (h: Hours, date: string): [number, number][] =>
  (ownSpans(h, dayBefore(date)) || []).filter(([, c]) => c > 1440).map(([, c]) => [0, c - 1440] as [number, number]);
const statusWords = (h: Hours) => h.status === "CLOSED_PERMANENTLY" ? "Google lists it as permanently closed."
  : h.status === "CLOSED_TEMPORARILY" ? "Google lists it as temporarily closed." : null;

/** "Open 7 AM to 10 PM on Sunday", "Closed on Sunday", "Open 24 hours"; null when Google gives no hours */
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

/** "Not open at 3:00 PM on Sunday." when the time falls outside the hours; null when open then or nothing is known */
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

/** "The plan has “Cooking class” at 2:30 PM.": the day's timed line nearest the time, within an hour, its words quoted */
export function planNearWords(lines: { time: string | null; title: string }[], time: string | null | undefined): string | null {
  if (!time || !/^\d{2}:\d{2}$/.test(time)) return null;
  const t = Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
  const near = lines.filter((l) => !!l.time && /^\d{2}:\d{2}/.test(l.time) && !!l.title.trim())
    .map((l) => ({ l, m: Number(l.time!.slice(0, 2)) * 60 + Number(l.time!.slice(3, 5)) }))
    .filter((x) => Math.abs(x.m - t) <= 60)
    .sort((a, b) => Math.abs(a.m - t) - Math.abs(b.m - t))[0];
  return near ? `The plan has “${near.l.title.trim()}” at ${clockWords(near.m, true)}.` : null;
}

/** Said under the form when the same place at the same time is already on the day: "That's already on this day at
 *  3:00 PM." */
const ALREADY = "That's already on this day";
export const alreadyWords = (time: string | null | undefined): string =>
  `${ALREADY}${time && /^\d{2}:\d{2}/.test(time) ? ` at ${clockWords(Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)), true)}` : ""}.`;
/** The day's notice once the person takes a new step in the form (new words, a new search, a pick or a drop): "That's
 *  already on this day" goes, as it is about the last add; any other notice stays (round three) */
export const afterFormStep = (notice: string | null): string | null => (notice && notice.startsWith(ALREADY) ? null : notice);

// ── The form ──
/** One place the finder offers (GET /api/day-choices/:tripId/find) */
export interface FoundMatch { placeId: string; name: string; address: string; hoursWords: string | null; hours: Hours | null; howFar: string | null }
export interface FindAnswer { city: string | null; link?: boolean; linkFailed?: boolean; matches: FoundMatch[] }

/** The link under "What's the plan?" */
export const FIND_WORDS = "Find this place";
/** It shows once three letters are typed */
export const findShows = (draft: string) => draft.replace(/\s+/g, "").length >= 3;

export const NO_SIGNAL = "Finding a place needs a signal. Your words will still be added.";
export const MAPS_DOWN = "Maps didn't answer just now. Your words will still be added.";
export const LINK_FAILED = "Wander couldn't open that link. Type the place's name instead.";
/** What a search came to: its matches, or the one sentence said in their place */
export function findOutcome(r: { ok: true; body: FindAnswer } | { ok: false; signal: boolean }): { kind: "found"; matches: FoundMatch[] } | { kind: "none"; words: string } {
  if (!r.ok) return { kind: "none", words: r.signal ? MAPS_DOWN : NO_SIGNAL };
  if (r.body.linkFailed) return { kind: "none", words: LINK_FAILED };
  if (r.body.matches.length) return { kind: "found", matches: r.body.matches };
  return { kind: "none", words: `Maps found no place by that name${r.body.city ? ` near ${r.body.city}` : ""}. You can still add it in your own words.` };
}

/** What "Add to this day" sends: the words (the place's name when none were typed), the time, and the place by Google's
 *  id alone. Its name and address are never sent as the place's: the server takes them from Google by the id. */
export function addBody(a: { date: string; draft: string; time: string; picked: { placeId: string; name: string } | null }): { date: string; text: string; time: string | null; placeId?: string } {
  const text = a.draft.trim() || a.picked?.name || "";
  return { date: a.date, text, time: a.time || null, ...(a.picked ? { placeId: a.picked.placeId } : {}) };
}

/** Said under the time, never in the way: closed then, and the plan's own line near that time */
export function formWarnings(a: { picked: { hours?: Hours | null } | null; date: string; time: string; lines: { time: string | null; title: string }[] }): string[] {
  return [closedWords(a.picked?.hours ?? null, a.date, a.time || null), planNearWords(a.lines, a.time || null)].filter((w): w is string => !!w);
}

/** Maps at that exact place: Google's search link with its id (Walk and Taxi keep the id: lib/directions) */
export const placeMapsHref = (p: { placeId: string; name: string | null }) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.name || "place")}&query_place_id=${encodeURIComponent(p.placeId)}`;
