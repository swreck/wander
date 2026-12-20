/**
 * Home's first screen (Batch 232, behind lib/startSimple; trip-data's batch-232 plan). Ken (Dec 19 2026): "they've never
 * seen the app before. They tapped on it for the first time, and their thought is, how can it help me?" A traveler's first
 * screen is a greeting, today's card with what is next for them and where they sleep, and Scout with three questions they
 * can tap. One offer a visit sits under Scout's card, none on a first visit, and a WanderMint waits for the third.
 * These are the screen's pure rules; components/HomeFirst.tsx draws them, components/TripGlance.tsx hands them the day,
 * and backend/tests/start-simple-232-phone.test.ts checks them.
 */
import { NEXT_LINES } from "./homeSimple";
import { othersDayWords } from "./firstSteps";

// ── the greeting ──

/** "Good morning" 5:00 to 11:59 AM, "Good afternoon" noon to 4:59 PM, "Good evening" 5:00 PM to 4:59 AM, by the phone's
 *  own clock (hour 0 to 23) */
export function greetingWord(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}
export function greetingWords(name: string | null | undefined, hour: number): string {
  const n = (name || "").trim();
  return n ? `${greetingWord(hour)}, ${n}.` : `${greetingWord(hour)}.`;
}
/** The line under the greeting on a person's first two visits to this trip's Home */
export const HOME_INTRO = "This is your trip, day by day. Ask Scout anything about it.";
export const introShows = (visit: number) => visit >= 1 && visit <= 2;

// ── visits to Home ──

/** A visit is Home seen again after 20 minutes away, as lib/visitAsks counts one */
export const HOME_VISIT_MS = 20 * 60_000;
export type VisitRecord = { n: number; last: number };
/** The record after Home is seen at `now`: the same visit within 20 minutes of the last sight, else the next one */
export function nextVisit(rec: VisitRecord | null, now: number): VisitRecord {
  if (rec && rec.n > 0 && now - rec.last < HOME_VISIT_MS && now >= rec.last) return { n: rec.n, last: now };
  return { n: (rec?.n || 0) + 1, last: now };
}
/** Nothing is offered on a person's first visit: the first screen is the greeting, the card and Scout */
export const offersMayShow = (visit: number) => visit >= 2;
/** A WanderMint never shows on a person's first two visits to Home */
export const mintMayShow = (visit: number) => visit >= 3;

const visitKey = (tripId: string, who: string) => `wander:home-visits:${tripId}:${who}`;
/** Fired when Home counts a visit (the day's WanderMint looks again) */
export const HOME_VISIT = "wander:home-visit";
/** Home is on the screen now: this person's visit number on this trip, kept on this phone. Called as often as Home draws;
 *  the count moves only after 20 minutes away. 1 when the phone can keep nothing (a private window). */
export function homeVisitNow(tripId: string | null | undefined, who: string | null | undefined, now = Date.now()): number {
  if (!tripId || !who) return 1;
  try {
    const key = visitKey(tripId, who);
    const was = JSON.parse(localStorage.getItem(key) || "null") as VisitRecord | null;
    const rec = nextVisit(was && typeof was.n === "number" && typeof was.last === "number" ? was : null, now);
    localStorage.setItem(key, JSON.stringify(rec));
    if (!was || was.n !== rec.n) { try { window.dispatchEvent(new Event(HOME_VISIT)); } catch { /* no window */ } }
    return rec.n;
  } catch { return 1; }
}
/** The visits to this trip's Home this phone has counted for this person (0 when none), read only */
export function homeVisitsSeen(tripId: string | null | undefined, who: string | null | undefined): number {
  if (!tripId || !who) return 0;
  try { const r = JSON.parse(localStorage.getItem(visitKey(tripId, who)) || "null") as VisitRecord | null; return r && typeof r.n === "number" ? r.n : 0; } catch { return 0; }
}

// ── today's weather, in the card ──

export interface CardForecast { lo: number; hi: number; rain: number | null; inches?: number | null }
/** "49–62°F · no rain forecast" at a 0% chance, "71–75°F · rain 60%, 0.3 in" otherwise; the range alone when the forecast
 *  gives no chance; null with no forecast (then no line) */
export function weatherWords(f: CardForecast | null | undefined): string | null {
  if (!f || !Number.isFinite(f.lo) || !Number.isFinite(f.hi)) return null;
  const range = `${Math.round(f.lo)}–${Math.round(f.hi)}°F`;
  if (f.rain === null || f.rain === undefined || !Number.isFinite(f.rain)) return range;
  if (f.rain <= 0) return `${range} · no rain forecast`;
  const amount = typeof f.inches === "number" && Number.isFinite(f.inches) ? Number(f.inches.toFixed(2)) : 0;
  return `${range} · rain ${Math.round(f.rain)}%${amount > 0 ? `, ${amount} in` : ""}`;
}

// ── what is next for this person ──

/** A line of today's card: its time as the day's page says it (or none), its name, its place, and whether it is this
 *  person's own (a line only for other people is never drawn in the card) */
export interface FirstLine { key: string; time: string | null; title: string; place: string | null; mine: boolean }
export const NOTHING_TODAY = "Nothing on the plan for you today.";
export const NOTHING_MORE = "Nothing more on the plan for you today.";
export interface NextForYou {
  /** up to NEXT_LINES of the person's own lines still ahead, in the day's order */
  lines: FirstLine[];
  /** when there are none: NOTHING_TODAY (no line of their own today) or NOTHING_MORE (all of them past) */
  empty: string | null;
}
/**
 * @param ahead today's lines still ahead by the clock, in the order Home lists them (TripGlance's own rule), anyone's
 * @param ownToday how many of today's lines are this person's own, past ones included
 */
export function nextForYou(ahead: FirstLine[], ownToday: number, n = NEXT_LINES): NextForYou {
  const lines = ahead.filter((l) => l.mine).slice(0, Math.max(0, n));
  if (lines.length) return { lines, empty: null };
  return { lines, empty: ownToday > 0 || ahead.some((l) => l.mine) ? NOTHING_MORE : NOTHING_TODAY };
}

/** The first later day of the person's own that holds a line of theirs, and that line (the first in the day's order) */
export function firstLaterDay(days: { date: string; lines: FirstLine[] }[], today: string, lastOwn: string): { date: string; line: FirstLine } | null {
  for (const d of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    if (d.date <= today || d.date > lastOwn) continue;
    const line = d.lines.find((l) => l.mine);
    if (line) return { date: d.date, line };
  }
  return null;
}
/** "Thu, Dec 24" */
export function shortDay(date: string): string {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}
/** "Next for you: Thu, Dec 24 · 6:00 PM · Welcome dinner ›" (no time when the line has none) */
export function laterWords(date: string, line: FirstLine): string {
  return `Next for you: ${[shortDay(date), line.time, line.title].filter(Boolean).join(" · ")} ›`;
}

/** The one row that says other people have lines today, in the day page's own words and count; null with none */
export function othersRowWords(n: number): string | null {
  return n > 0 ? `${othersDayWords("today", n)} ›` : null;
}

/** Where a tapped line opens: its day, at the line when the day still holds it (a line taken out of the plan since
 *  opens its day at the top) */
export function lineHref(date: string, id: string | null | undefined, ids: Iterable<string>): string {
  const known = !!id && new Set(ids).has(id);
  return `/day/${date}${known ? `#item-${id}` : ""}`;
}

// ── Scout's card ──

export const ASK_SCOUT = "Ask Scout";
export const ASK_SCOUT_LINE = "Anything about the trip. Type it or say it.";
const DAY_QUESTIONS = ["What should I wear today?", "What's for dinner tonight?", "What are we doing tomorrow?"];
const EVENING_QUESTIONS = ["What are we doing tomorrow?", "What time do we start tomorrow?", "What should I wear tomorrow?"];
/** From 5:00 PM on the trip's clock, the evening's questions */
export const EVENING_FROM = 17 * 60;
/**
 * The three questions Scout's card offers, by the trip's clock (minutes since its midnight). On the person's last day
 * abroad the questions about tomorrow are left out.
 */
export function scoutQuestions(minutesOnTripClock: number, lastDay: boolean): string[] {
  const set = minutesOnTripClock >= EVENING_FROM ? EVENING_QUESTIONS : DAY_QUESTIONS;
  return lastDay ? set.filter((q) => !/\btomorrow\b/i.test(q)) : [...set];
}

// ── tonight's hotel ──

export const DRIVER_BUTTON = "Show a driver the address";
