/**
 * Home's first screen (Batch 232, behind lib/startSimple; trip-data's batch-232 plan). Ken (Dec 19 2026): "they've never
 * seen the app before. They tapped on it for the first time, and their thought is, how can it help me?" A traveler's first
 * screen is a greeting, Scout's one card with the questions they can tap (Batch 236 B), and today's card with what is next
 * for them and where they sleep. One offer a visit sits under today's card, none on a first visit, and a WanderMint waits
 * for the third.
 * These are the screen's pure rules; components/HomeFirst.tsx draws them, components/TripGlance.tsx hands them the day,
 * and backend/tests/start-simple-232-phone.test.ts checks them.
 */
import { othersDayWords } from "./firstSteps";
import { isFor, isLanding, zonedMoment, travelerToday, partyOf, scheduledLanding, scheduledLandingAt, landsLine, ymd, doneThrough } from "./guideDisplay";
export { LAST_LINE_HELD_MIN } from "./guideDisplay";
import { rainInches, type ModelRain } from "./forecastWords";
import { ownFirstLine } from "./leavingSoon";
import { myDays } from "./planScreens";
import { zoneOfDay } from "./dayZone";
import type { GuideItem, TripGuideData } from "./guideData";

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
/** The same line where the "Ask Scout anything about the trip" row is on the same Home (Batch 232l, the lead: the two
 *  said Scout twice, one above the other): the first sentence alone */
export const HOME_INTRO_WITH_ASK_ROW = "This is your trip, day by day.";
export const homeIntro = (askRow: boolean): string => (askRow ? HOME_INTRO_WITH_ASK_ROW : HOME_INTRO);
/** The line shows on a new person's first two visits. Never to a person who opened Wander before the new Home (Batch
 *  232m-3, the lead: she "never gets "This is your trip, day by day." on her first open of it. She gets what her next
 *  visit would show"): `knewOld` is knewOldHome(), and she gets the greeting alone, as a later visit shows it. */
export const introShows = (visit: number, knewOld = false) => !knewOld && visit >= 1 && visit <= 2;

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

const VISITS = "wander:home-visits:";
const visitKey = (tripId: string, who: string) => `${VISITS}${tripId}:${who}`;
/** Fired when Home counts a visit (the day's WanderMint looks again) */
export const HOME_VISIT = "wander:home-visit";
/** Home is on the screen now: this person's visit number on this trip, kept on this phone. Called as often as Home draws;
 *  the count moves only after 20 minutes away. 1 when the phone can keep nothing (a private window). */
export function homeVisitNow(tripId: string | null | undefined, who: string | null | undefined, now = Date.now()): number {
  if (!tripId || !who) return 1;
  // (before the new Home counts its first visit on this phone: whether this is that first open, Batch 232m)
  newHomeFirstOpen();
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

// ── the note for a person who knew the old Home (Batch 232m) ──

/** Its words, the lead's (Dec 20 2026), after Ken's: "a lightweight "what changed" panel for her on the biggest changes
 *  that might confuse her. First use. Easy to understand. Easy to dismiss." Never titled "What changed": that is History's
 *  new name. No fourth change (the travel papers at the page's end: nobody has used them). */
export const NEW_HOME_NOTE = {
  title: "Home has a new look",
  lines: [
    "Your own plans for today come first. What the others are doing is right under them.",
    "Ask Scout anything from the row near the top.",
    "History is now called What changed.",
    "The plan itself is the same.",
  ],
  button: "Got it",
} as const;
/** The visit's one ask while the note is up (lib/visitAsks): the day's mint, Scout's nightly ask, a tip and Face ID wait
 *  for the next open */
export const NEW_HOME_ASK = "new-home";
const NOTE_SEEN = "wander:new-home-note-seen";
/** Kept once this phone's first open of the new Home is found (Batch 232m-3): the next page load still knows */
const KNEW_OLD = "wander:knew-old-home";
let firstNewHome: boolean | null = null;
/** This page load draws the new Home for the first time on this phone, and Home was drawn here before it. Production's Home
 *  keeps a copy of the person's to-dos ("wander:actions-copy:<trip>", written only by Home's to-dos row and the to-dos
 *  screen, after Home has been on the screen); the new Home counts its visits ("wander:home-visits:…"). Decided once a page
 *  load, before the new Home counts its first visit (homeVisitNow asks first). A new person's first open has neither: an
 *  invitation signs them in and opens Home before anything of Home is kept. */
export function newHomeFirstOpen(): boolean {
  if (firstNewHome === null) {
    try {
      const keys: string[] = [];
      for (let k = 0; k < localStorage.length; k++) keys.push(localStorage.key(k) || "");
      firstNewHome = firstOpenOfNewHome(keys);
      if (firstNewHome) localStorage.setItem(KNEW_OLD, "1");
    } catch { firstNewHome = false; }
  }
  return firstNewHome;
}
/** This phone opened Wander before the new Home: the note's own test (newHomeFirstOpen) on this page load, or kept on the
 *  phone when it was true on an earlier one (Batch 232m-3). False where the phone can keep nothing. */
export function knewOldHome(): boolean {
  if (newHomeFirstOpen()) return true;
  try { return localStorage.getItem(KNEW_OLD) === "1"; } catch { return false; }
}
/** The rule, from what the phone keeps: Home's to-dos copy for some trip, and no visit of the new Home's for any */
export function firstOpenOfNewHome(keys: string[]): boolean {
  return keys.some((k) => k.startsWith("wander:actions-copy:")) && !keys.some((k) => k.startsWith(VISITS));
}
/** The note shows now: the first open of the new Home for someone who knew the old one, and not closed yet */
export function newHomeNoteDue(): boolean {
  if (!newHomeFirstOpen()) return false;
  try { return localStorage.getItem(NOTE_SEEN) !== "1"; } catch { return false; }
}
/** Closed ("Got it" or a tap outside it): never again on this phone */
export function newHomeNoteClosed() {
  try { localStorage.setItem(NOTE_SEEN, "1"); } catch { /* private window: the next open is not a first open */ }
}

// ── today's weather, in the card ──

export interface CardForecast { lo: number; hi: number; rain: number | null; inches?: number | null; models?: ModelRain }
/** "49–62°F · no rain forecast" at a 0% chance; "54–63°F · rain 20%" with no amount; with one, "71–78°F · rain 0.22 in,
 *  65% chance": the amount with its leading zero and its unit word (Batch 236 round four, the lead: '.22"' had neither),
 *  and under a hundredth of an inch beside a chance of 20% or more "rain under 0.01 in" (production's own rule, lib/forecast
 *  rainInches: never "0 in" beside a real chance; with a smaller chance, no amount). Ken, Oct 13: "Why hide rain if a
 *  legitimate forecast has it?" The range alone when the forecast gives no chance; null with no forecast (then no line).
 *  No forecast note on the band (round four: "The forecasts differ." read as comparing two cities); the weather page,
 *  "Weather, day by day", keeps the other forecasts' word. */
export function weatherWords(f: CardForecast | null | undefined): string | null {
  if (!f || !Number.isFinite(f.lo) || !Number.isFinite(f.hi)) return null;
  const range = `${Math.round(f.lo)}–${Math.round(f.hi)}°F`;
  if (f.rain === null || f.rain === undefined || !Number.isFinite(f.rain)) return range;
  if (f.rain <= 0) return `${range} · no rain forecast`;
  const chance = Math.round(f.rain);
  const amount = typeof f.inches === "number" && Number.isFinite(f.inches) ? rainAmount(f.inches, chance) : "";
  return amount ? `${range} · rain ${amount}, ${chance}% chance` : `${range} · rain ${chance}%`;
}
/** A rain amount in inches, as words: "0.22 in", "1.20 in", "under 0.01 in" (a no-break space before the unit); "" when
 *  production's rule says none (lib/forecast rainInches) */
export function rainAmount(inches: number, chance: number): string {
  if (!rainInches(inches, chance)) return "";
  return inches === 0 || inches.toFixed(2) === "0.00" ? "under 0.01\u00a0in" : `${inches.toFixed(2)}\u00a0in`;
}

/** A forecast with the day's second place, as lib/forecast keeps it: `town` where the person sleeps tonight; `also` the
 *  morning's town on a day that moves ("morning") or a day trip's place ("day") */
export interface BandForecast extends CardForecast { town?: string; place?: string; also?: (CardForecast & { place: string; when: "day" | "morning" }) | null }
/**
 * The weather lines of the card's band (Batch 232f). One city: its numbers alone. A day with two (Ken, Dec 20, Saigon to
 * Hanoi): each city's name beside its numbers, the city the person is in now first. On a day that moves, the morning's
 * town until the person's own flight or train today has left (`left`), then tonight's alone (Batch 232p); with no travel of their own today
 * (`left` null), production's rule: the morning's town until noon. A day trip's place first, as production has it.
 */
export function bandWeather(f: BandForecast | null | undefined, now: { left: boolean | null; noonPassed: boolean }): string[] {
  const one = weatherWords(f);
  if (!f || !one) return [];
  const other = f.also ? weatherWords(f.also) : null;
  if (!f.also || !other) return [one];
  const night = `${f.town || f.place || ""}: ${one}`;
  const away = `${f.also.place}: ${other}`;
  // (once that flight or train has left, only where they are going: Batch 232p; the lead, Dec 20 2026, on Ken's card at
  // 9:53 PM, two hours after VN 258 left Ho Chi Minh City, still giving that city's weather. "Next goes by the clock, and so
  // does this." With no time for leaving, both stay; a day trip's place is unchanged)
  if (f.also.when === "morning" && now.left === true) return [night];
  const nightFirst = f.also.when === "morning" && (now.left ?? now.noonPassed);
  return nightFirst ? [night, away] : [away, night];
}

// ── a person's own flight, both ends (Batch 232f) ──

/** A flight of the plan's with its take-off and its landing: when each is, the landing's time on its own clock ("9:10 PM"),
 *  its airport and terminal, the flight's number, and the plan's own landing words as production shows them. `sameClock`:
 *  it lands today, on a clock that reads the same as the trip's today (Saigon to Hanoi), so its landing can stand in the
 *  card's time column. */
export interface FlightEnds { departs: Date; lands: Date; clock: string; airport: string; number: string; sameClock: boolean; words: string }
export function flightEnds(f: { kind: string; title: string; date: string | null; time: string | null; timeZone?: string | null; detail?: string | null },
  tripZone: string, today: string): FlightEnds | null {
  if (f.kind !== "flight" || isLanding(f as GuideItem) || !f.time || !f.date) return null;
  const said = (f.detail || "").match(/Lands at [^\n|]+/)?.[0]?.trim();
  const left = ymd(f.date);
  const l = said ? scheduledLandingAt(said, left.slice(0, 4), left) : null;
  if (!said || !l) return null;
  const airport = said.match(/^Lands at (.+?) (?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*, /)?.[1];
  if (!airport) return null;
  const departs = zonedMoment(left, Number(f.time.slice(0, 2)) * 60 + Number(f.time.slice(3, 5)), f.timeZone || tripZone);
  const read = (zone: string) => l.at.toLocaleString("en-US", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "numeric", minute: "2-digit" });
  // ("9:10 PM" with a plain space, as the card's other times are written)
  const hm = new Intl.DateTimeFormat("en-US", { timeZone: l.zone, hour: "numeric", minute: "2-digit", hourCycle: "h23" }).formatToParts(l.at);
  const h = Number(hm.find((p) => p.type === "hour")?.value) % 24, m = hm.find((p) => p.type === "minute")?.value || "00";
  const clock = `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
  const landsToday = l.at.toLocaleDateString("en-CA", { timeZone: l.zone }) === today;
  return { departs, lands: l.at, clock, airport, number: f.title.split(" · ")[0].trim(), sameClock: landsToday && read(l.zone) === read(tripZone), words: landsLine(said) };
}
/**
 * A person's own flight line on the card, by the clock (Batch 232f; the third reader at 9:00 PM: "An airline app shows
 * 'landing 9:10 PM'; this shows '7:00 PM' and the departure"). Before it leaves: the line as it is, and under it "Lands 9:10
 * PM · <airport, terminal>", or "Lands 9:10 PM" alone when the line already names that airport and terminal (Batch 232i,
 * the fourth reader: the landing airport and terminal twice in five lines). From take-off to the day's end: the landing by
 * the clock, "9:10 PM  You land at <airport, terminal> · <number>", the form a landing line already has, passed once it has
 * landed (Batch 232i: at 9:40 PM the row reads as it did in the air, never "Landed"). A flight landing on another day or
 * another clock keeps its line until it lands, with the plan's own landing words under it, and then the line alone.
 */
export function withFlightEnds<L extends FirstLine>(line: L, ends: FlightEnds | null, now: Date = new Date()): L | FirstLine {
  if (!ends) return line;
  const t = now.getTime();
  const named = [line.title, line.place].some((s) => !!s && s.includes(ends.airport));
  // (on another clock or another day, its day and clock; the airport only when the line does not name it already: round
  // four, Jan 1's JL034 said "Tokyo Haneda (HND), Terminal 3" on its title and again on its landing line)
  const words = named ? ends.words.replace(`Lands at ${ends.airport} · `, "Lands ") : ends.words;
  if (t < ends.departs.getTime()) {
    return { ...line, lands: !ends.sameClock ? words : named ? `Lands ${ends.clock}` : `Lands ${ends.clock} · ${ends.airport}` };
  }
  if (!ends.sameClock) return t >= ends.lands.getTime() ? line : { ...line, lands: words };
  // (after its scheduled landing, the flight's number leads: Batch 232l)
  if (t >= ends.lands.getTime()) return { key: line.key, time: ends.clock, title: dueToLand(ends.number, ends.airport), place: null, mine: true, passed: true };
  return { key: line.key, time: ends.clock, title: `You land at ${ends.airport} · ${ends.number}`, place: null, mine: true, passed: false };
}
/**
 * A person's own flight after its scheduled landing (Batch 232l, the lead): "VN 258 was due to land · Hanoi Noi Bai (HAN),
 * Terminal 1", never "You land at" and never "landed" (Wander does not know that it did). The number leads because it is
 * how a person finds the belt on the board. Ken (Dec 17 2026), at Saigon's belts: "If you had simply put the flight
 * number instead of the phrase your flight, I would know where to find my luggage by looking at the board."
 */
export const dueToLand = (number: string, airport: string): string => `${number} was due to land · ${airport}`;

/** The trip's dates at the left of the row of controls, on a traveler's Home (Batch 232l-2, the lead: one row less above
 *  the day; a planner's Home keeps production's two rows, "What changed" does not fit beside the dates at 402 pt).
 *  "Dec 14 – Jan 8", "Dec 20–24"; the years only when the trip ends twelve months or more after it starts. */
export function rowDates(from: string, to: string): string {
  const s = new Date(from), e = new Date(to);
  const mon = (d: Date) => d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
  const later = new Date(Date.UTC(s.getUTCFullYear() + 1, s.getUTCMonth(), s.getUTCDate()));
  if (e.getTime() >= later.getTime()) return `${mon(s)} ${s.getUTCDate()}, ${s.getUTCFullYear()} – ${mon(e)} ${e.getUTCDate()}, ${e.getUTCFullYear()}`;
  return mon(s) === mon(e) && s.getUTCFullYear() === e.getUTCFullYear()
    ? `${mon(s)} ${s.getUTCDate()}–${e.getUTCDate()}`
    : `${mon(s)} ${s.getUTCDate()} – ${mon(e)} ${e.getUTCDate()}`;
}

// ── what is next for this person ──

/** A line of today's card: its time as the day's page says it (or none), its name, its place, and whether it is this
 *  person's own (a line only for other people is never drawn in the card) */
export interface FirstLine { key: string; time: string | null; title: string; place: string | null; mine: boolean; passed?: boolean; note?: string | null;
  /** the time the plan gave this line before it moved, said for a day under its time (lib/guideData movedFrom, Batch 232q) */
  was?: string | null;
  /** under a person's own flight before it lands: when and where it lands (Batch 232f) */
  lands?: string | null;
  /** its start has passed and it has no end: "Started" over its time (Batch 232r, startedLine) */
  started?: boolean;
  /** begun, and the plan holds its place: directions there from where the phone is (Batch 236 D, startedDirections) */
  directions?: string | null;
  /** a plan someone added in Wander: the day page's own "Added by …" (lib/addedBy; Batch 241 round three) */
  added?: string | null;
  /** its note is drawn three lines at most (the one line left of a day, Batch 243 C, round two) */
  noteThreeLines?: boolean }

/** Over the card's lines (Batch 232c, the lead's ruling): "Next for you" while the first line is still ahead; "For you
 *  today" once it has passed (a landed flight, which stays in the card all day). Batch 232m-7 (the eighth reader, Larisa
 *  at 6:00 PM on Dec 30 under "Next for you" over the morning's biking): "Next" goes by the clock, so it is said only
 *  when every listed line has a clock time; when any has none ("Morning", "After landing", or no time at all, as on a
 *  Backroads day), Wander cannot know whether it is over, and the heading is "Your day, in order". */
export const NEXT_FOR_YOU = "Next for you";
export const FOR_YOU_TODAY = "For you today";
export const YOUR_DAY_IN_ORDER = "Your day, in order";
/** a line's time is a clock time: it has the clock's digits ("9:00 AM", "by 12:00 PM"), never words alone */
export const hasClockTime = (l: { time?: string | null }): boolean => !!l.time && /\d/.test(l.time);
/** `outOfOrder`: the person's own flight or train was lifted to the first row above an earlier or untimed line (travelFirst),
 *  so the rows are no longer "in order": "For you today" (Batch 236 round four-B, the lead: Jan 1 at 1 PM read "Your day, in
 *  order" over the 7:25 PM and 10:05 PM flights above the morning's untimed lines) */
/** Batch 243 round three (the reader: "YOUR DAY, IN ORDER" over one row on Dec 26 and Dec 29): one row with no clock
 *  time is not a day in order, and Wander cannot say it is next: "For you today" (the lead's ruling). */
export const cardHeading = (lines: { passed?: boolean; time?: string | null }[], outOfOrder = false): string =>
  (outOfOrder ? FOR_YOU_TODAY
    : lines.length === 1 && !hasClockTime(lines[0]) ? FOR_YOU_TODAY
    : lines.some((l) => !hasClockTime(l)) ? YOUR_DAY_IN_ORDER : lines[0]?.passed ? FOR_YOU_TODAY : NEXT_FOR_YOU);
/** A timed line of the day has passed: its time (minutes on the trip's clock) has come. A check-in's hour
 *  opens a window and a to-do's closes one: neither is a line that has passed.
 *  At its own minute a line has begun (Batch 244 round two, the fresh reader: at 5:00 PM exactly Home listed a 5:00 PM
 *  plan under "Next for you" while the day page, whose rule is "Started" from its minute, lit it "Started"). */
export function timedLinePassed(kind: string, at: number | null, nowMin: number): boolean {
  return at !== null && kind !== "checkin" && kind !== "deadline" && at <= nowMin;
}
/**
 * Home's own lines in the order lived (Batch 244 round two, the fresh reader: at 4:45 PM a traveler's card drew the 5:00
 * PM plan, which takes Home's Next box, above the drinks that had begun at 4:30): every line begun (`passed`) comes before
 * the lines still ahead, the begun ones by their start (`at`, minutes on the trip's clock), the rest in the order given.
 * The first `pinned` lines keep their place (the check-outs, and a check-in the plan puts before a line, which Home draws
 * above its Next line).
 */
export function begunFirst<T extends { passed?: boolean }>(lines: T[], at: (l: T) => number | null, pinned = 0): T[] {
  const top = lines.slice(0, pinned), rest = lines.slice(pinned);
  const begun = rest.filter((l) => !!l.passed).map((l, k) => ({ l, k, at: at(l) }))
    .sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity) || a.k - b.k).map((x) => x.l);
  return [...top, ...begun, ...rest.filter((l) => !l.passed)];
}

/** A line of today's day, in the day page's order, anyone's: its kind, its minutes on the trip's clock (null with no
 *  time), and whether it belongs to the evening (lib/guideDisplay isPlanEveningLine) */
export interface DayLine { key: string; kind: string; at: number | null; evening: boolean }
/**
 * The untimed lines behind the person now (Batch 232c, the lead: "the way the day's page orders it"): a check-out from
 * noon; any untimed line that sits before a timed line that has passed; and on the person's last day from 5:00 PM
 * (`lastEvening`), every untimed line but the evening's ("On a last evening nothing of the morning shows as next"). A
 * to-do is never behind. Returns the lines' keys.
 */
export function untimedBehind(day: DayLine[], nowMin: number, lastEvening: boolean): Set<string> {
  let lastPassed = -1;
  day.forEach((l, n) => { if (timedLinePassed(l.kind, l.at, nowMin)) lastPassed = n; });
  const out = new Set<string>();
  day.forEach((l, n) => {
    if (l.at !== null || l.kind === "deadline") return;
    if ((l.kind === "checkout" && nowMin >= 12 * 60) || n < lastPassed || (lastEvening && !l.evening)) out.add(l.key);
  });
  return out;
}

/** A person's own travel that stays in the card all day (Batch 232b): a flight or a train, and a line of the plan's own
 *  that names a flight ("Flight to Siem Reap, 2 hours (the time can change)", kind "travel"; Batch 232c, the border day) */
export const ownTravelLine = (i: { kind: string; title: string }) =>
  i.kind === "flight" || i.kind === "train" || (i.kind === "travel" && /\bflights?\b/i.test(i.title));
/** Of those, the ones Home's card keeps all day, passed or not: a flight or a train with a clock time (Batch 242 E). A
 *  plan line that names a flight and gives no time goes by untimedBehind like any untimed line: on Dec 26 the plan's
 *  "Flight to Danang" opened the card at 2:00 PM, after the 9:30 AM landing and the 12:00 PM ride written under it. */
export const travelAllDay = (i: { kind: string; title: string; time?: string | null }) => ownTravelLine(i) && !!i.time;

/** A flight the plan gives no time (Batch 232d; Dec 30's "Flight to Siem Reap, 2 hours (the time can change)", which
 *  Backroads books): the plan's first field for it, whole, to show under it on the card. The plan writes such a flight's
 *  fields one a line, its carrier first ("<airline> (Backroads books it)"), then its note; the note says again what
 *  the line and the morning's other lines say ("1 hour", the 45-minute shuttle, the time change), so it waits on the day
 *  page (Batch 232i: each fact once). Null for a timed line, a numbered flight (its number says it), a line that is not a
 *  flight, or one with no words under it. */
export function untimedFlightNote(i: { kind: string; title: string; time?: string | null; detail?: string | null }): string | null {
  if (i.kind !== "travel" || !ownTravelLine(i) || i.time) return null;
  const field = (i.detail || "").split("\n").map((s) => s.trim()).find(Boolean);
  return field || null;
}

/** The plan's note for a day's card when it holds one line of the person's own still ahead (Batch 243 C, the reader of
 *  Batch 242: on Dec 26 from 2:00 PM the card showed "Dinner at your leisure at Azerai La Résidence's restaurant" alone,
 *  and the plan's note under it, "Sign "Backroads" on the bill: dinner is on Backroads tonight.", only on the day page).
 *  A line of the plan's own day, or one of its "can't miss" lines, with words under it: the first paragraph of those
 *  words, which the card draws in its small quiet type, three lines at most. Null for a hotel's check-in or check-out, a
 *  flight or a train (their notes have their own rules), a to-do, any other row, and a line with nothing under it. */
export function onlyLineNote(i: { kind: string; detail?: string | null; sourceRef?: string | null }): string | null {
  if (["checkin", "checkout", "flight", "train", "deadline"].includes(i.kind)) return null;
  if (!/^plan:day:[\d-]+:(line|need):\d+$/.test(i.sourceRef || "")) return null;
  // (a paragraph wholly in brackets is the words her line ended with, "(ABC & DEXE)": her short names for families, never
  // said to a person; the day page turns them into people. Never on Home)
  const first = (i.detail || "").split("\n").map((s) => s.trim()).find((s) => !!s && !/^\(.*\)$/.test(s));
  return first || null;
}

/** A person's last day with no flight of theirs leaving in the plan (Batch 232d): the words Home and the day page already
 *  use (Batch 165) */
export const NO_FLIGHT_HOME = "Your flight home isn't in Wander.";

/** Tonight's two links on one row when their widths and the gap between fit the box's inner width (Batch 232d); else two
 *  close rows */
export const linksFit = (widths: number[], gap: number, inner: number): boolean =>
  widths.reduce((a, b) => a + b, 0) + gap * Math.max(0, widths.length - 1) <= inner + 0.5;

/** Tonight's check-in at this hotel: the row for tonight says the hotel once (Batch 232c on a landing day; Batch 232d on
 *  any day) */
export const checkinAt = (i: { kind: string; title: string }, hotel: string) =>
  i.kind === "checkin" && !!hotel && i.title.toLowerCase().includes(hotel.toLowerCase());

/* (The address under the "Tonight" row, on the first day of a stay only, Batch 232e, is on every night since Batch
   232m-4: one box that looks the same each night. components/HomeFirst draws it with the driver's button.) */

/** The person's own landing on the card reads as it did before its time passed (Batch 232e; the second reader at the
 *  belts read "You were due to land at …" as doubt): "You land at …", its time and the flight number the plan holds
 *  beside it. Another person's landing, everyone's and every other line are returned as they are. */
export const ownLandingAsPlanned = (title: string): string => title.replace(/^You were due to land at /, "You land at ");
/** The person's own landing line once its time has passed and the plan gives its flight's number (Batch 232l): the number
 *  first, as the flight's own line reads then ("ANA NH 897 was due to land · Hanoi Noi Bai (HAN)"). A landing the plan
 *  gives no number reads "Landing at <the plan's airport words>" beside its time (Batch 232l-2, the lead's words); before
 *  its time both read "You land at …" as before. Every other line is returned as it is. */
export const ownLandingLine = (title: string): string => {
  const m = /^You were due to land at (.+?) · (.+)$/.exec(title);
  if (m) return dueToLand(m[2].trim(), m[1].trim());
  const bare = /^You were due to land at (.+)$/.exec(title);
  return bare ? `Landing at ${bare[1].trim()}` : title;
};
/**
 * A line of today's card that has begun (Batch 232r, Q4c; a fresh reader at 6:30 PM read "For you today · 6:00 PM · Food
 * tour" as still ahead): its time has passed and the plan gives it no end, so the card says "Started" over its time. It
 * stays on the card by the day page's own rule for the line under way (lib/guideDisplay doneThrough: an hour from its
 * start, or to its end), except the person's last timed line of the day, which stays three hours (LAST_LINE_HELD_MIN,
 * the same on the day page). Never a flight, a train or a landing (they stay
 * all day with their own words, Batch 232b) or a check-out (an hour to be out by, not a thing that starts).
 */
/** How long a begun line leads the new Home's card (Batch 240; Ken: "Next goes by the clock"): with no end in the plan, two
 *  hours from its start; with an end, until it. After that the next line leads, or "Nothing more on the plan for you
 *  today." A fresh reader at 9 PM read "Started 3:00 PM · Coffee at Cafe Dinh" first on the card, six hours on. */
export const STARTED_LEADS_MIN = 120;
export const leadsUntil = (startMin: number, endMin: number | null): number => endMin ?? startMin + STARTED_LEADS_MIN;
/**
 * A plan added in Wander is under way (Batch 244, the second reader of Batch 243: at 4:00 PM Larisa's Home said "Started
 * 3:00 PM" over her own 3:00 PM coffee, and her day page drew the coffee with no mark). An added plan has no end, so it is
 * under way from its time until it has led Home's card for its two hours (leadsUntil), when Home lets it go. One rule:
 * Home's card says "Started" by it and the day page marks the same line by it. Minutes on the trip's clock.
 */
export function addedPlanUnderWay(atMin: number | null, nowMin: number): boolean {
  return atMin !== null && timedLinePassed("plan", atMin, nowMin) && nowMin < leadsUntil(atMin, null);
}
/**
 * Where a plan added in Wander goes among a plan trip's lines of the day, as the day page places it (Nov 30 2026, Home's
 * own rows; Batch 244, the others' rows too: a traveler's "The others today" put an untimed shopping night above
 * a 3:00 PM coffee): before the first line timed later than it, else before the evening (`tail`: the day's first untimed
 * evening line, lib/guideDisplay planTailIndex), else at the end. `at`: its minutes on the trip's clock, null with no time.
 */
export function addedPlanSlot(lines: { at: number | null; tail?: boolean }[], at: number | null): number {
  const later = at === null ? -1 : lines.findIndex((l) => l.at !== null && l.at > at);
  if (later >= 0) return later;
  const tail = lines.findIndex((l) => !!l.tail);
  return tail >= 0 ? tail : lines.length;
}
/**
 * The others' lines today that are over (Batch 241 E1, the lead: at 8:00 PM Home still listed their 4:00 PM cooking class,
 * and it pushed tomorrow's changed time under the bar). The same clock rule as the person's own lines: a timed line is over
 * once it no longer leads (two hours after its start when the plan gives no end, else its end); an untimed line once a
 * later timed line of the same people has begun. Minutes on the trip's own clock; `who` is the line's people as written.
 */
export function othersOver(lines: { key: string; at: number | null; end: number | null; who: string }[], nowMin: number): Set<string> {
  const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
  const out = new Set<string>();
  lines.forEach((l, n) => {
    if (l.at !== null ? nowMin >= leadsUntil(l.at, l.end) : lines.some((x, k) => k > n && x.at !== null && same(x.who, l.who) && nowMin >= x.at)) out.add(l.key);
  });
  return out;
}
/**
 * The others' lines today that their own people's card holds behind now (Batch 242 F): lib/guideDisplay doneThrough for
 * the line's first person, the rule Home's "Started" mark already follows. "The others today" leaves them out, so a line
 * of theirs leaves it when it leaves their card. Two the lead's table found: one traveler's card kept "Ken & Larisa ·
 * Aquarium" after the 5:00 PM tour of all nine had begun (othersOver matches the people's words exactly), and at 2:00 PM
 * seven others read a 1:00 PM lunch as ahead, with an untimed line of its people written after it.
 */
export function othersBehind(todays: GuideItem[], theirs: GuideItem[], nowMin: number, zone: string): Set<string> {
  const byPerson = new Map<string, Set<string>>();
  const out = new Set<string>();
  for (const i of theirs) {
    const who = (i.forWhom || "").split(/\s*(?:&|\band\b|,)\s*/i).filter(Boolean)[0];
    if (!who) continue;
    if (!byPerson.has(who)) byPerson.set(who, doneThrough(todays, who, nowMin, { tripZone: zone }));
    if (byPerson.get(who)!.has(i.id)) out.add(i.id);
  }
  return out;
}
export function startedLine(l: { passed?: boolean; endTime?: string | null; kind: string; title: string }): boolean {
  return !!l.passed && !l.endTime && !ownTravelLine(l) && l.kind !== "checkout";
}
/**
 * Directions to a line that is under way, the slept-in moment (Batch 236 D, the lead: a traveler wakes late and opens
 * Home): when the line has begun ("Started") and the plan holds its place, Google Maps' directions there from where the
 * phone is, by the place's own words, as the day page finds it. Wander never knows where anyone is; the plan knows what is
 * under way and where. No place in the plan, or not under way: null, nothing invented.
 */
export function startedDirections(l: { started?: boolean }, place: string | null | undefined): string | null {
  const p = (place || "").trim();
  return l.started && p ? hotelDirectionsHref(p) : null;
}
/**
 * Directions to the person's next timed line before it begins (Batch 236 round three, the lead: on the move day at 9:00 AM
 * the 10:30 meeting showed its street address and no way there; directions came only once a line had begun, after the
 * moment they are needed). The first line with a time that has not passed; when the plan holds its place, Google Maps'
 * directions there from where the phone is, by the place's own words. Never a flight, a train, a landing, a check-out or a
 * check-in (their own rows and Tonight's box give the way), never a line that is not next, and nothing invented when the
 * plan holds no place. `lineOf`: the plan's line for a row's key.
 */
export function nextDirections<T extends { key: string; time?: string | null; passed?: boolean; directions?: string | null }>(
  lines: T[], lineOf: (key: string) => { kind: string; title: string; place?: string | null } | null | undefined): T[] {
  const next = lines.find((l) => !!l.time && !l.passed);
  if (!next || next.directions) return lines;
  const g = lineOf(next.key);
  const p = (g?.place || "").trim();
  if (!g || !p || ownTravelLine(g) || g.kind === "checkout" || g.kind === "checkin" || g.kind === "flight") return lines;
  return lines.map((l) => (l === next ? { ...l, directions: hotelDirectionsHref(p) } : l));
}
/**
 * Row 2 of the new Home's top, fitted to its width (Batch 236 round four, the lead: "The trip's name is never cut to make
 * room for "N to review ›". When name, dates and pill do not fit, the dates leave whole (never cut); the name stays
 * whole. If the name alone cannot fit beside the pill, it ends "…" with no space before the dots."). `room`: the row's
 * width less the review chip and the name's chevron; `measure`: a text's width in the row's type. Returns whether the
 * dates show and the name's words as drawn.
 */
export function fitTripRow(room: number, dates: string | null, name: string, measure: (s: string) => number): { dates: boolean; name: string } {
  if (measure(name) > room) return { dates: false, name: cutName(name, room, measure) };
  if (!dates || measure(`${dates} · ${name}`) <= room) return { dates: !!dates, name };
  return { dates: false, name };
}
/** A name cut to a width: its longest start that fits with "…", no space, comma or dot before the dots */
export function cutName(name: string, room: number, measure: (s: string) => number): string {
  for (let n = name.length - 1; n > 0; n--) {
    const head = name.slice(0, n).replace(/[\s,.;:·–-]+$/u, "");
    if (head && measure(`${head}…`) <= room) return `${head}…`;
  }
  return "…";
}
/**
 * A line the plan names for a part of the day, past that part (Batch 236 round four, the lead: at 2:00 PM "Morning: Hang
 * Gai…" stood untimed at the top of Larisa's card): "Morning:" after 12:00 PM, "Afternoon:" after 5:00 PM on its own day.
 * Batch 256 (a production look as Ken: Dec 29 at 3:30 PM the first row was "Morning ride: Cam Kim to Aroi"; Dec 30 at
 * 4:30 PM, "Lunch: a hands-on cooking class…"; Dec 31 at 5:00 PM, "Lunch: a Khmer meal…" over "Afternoon ride: …"):
 * "Lunch:" after 3:00 PM too, and one word may stand before the colon ("Morning ride:", "Afternoon ride:"); two words
 * never ("Morning market walk in town: …"). The limit: it goes by the title alone, never the line's time. The plan holds
 * no timed line that starts "Lunch:" (Dec 28 2026); one that did would leave Home at 3:00 PM whatever its time.
 * Home's rows only; the day's page keeps every line. `nowMin`: minutes into the day on the trip's clock.
 */
export function partOfDayOver(title: string, nowMin: number): boolean {
  return (/^\s*morning(\s+[a-z]+)?\s*:/i.test(title) && nowMin >= 12 * 60)
    || (/^\s*lunch\s*:/i.test(title) && nowMin >= 15 * 60)
    || (/^\s*afternoon(\s+[a-z]+)?\s*:/i.test(title) && nowMin >= 17 * 60);
}
/**
 * The person's own flights and trains still ahead today stand first on the day's card, in the order they leave, and are
 * not said again below (Batch 236 round four, the lead: on Jan 1 at 1:00 PM the 7:25 PM flight was the fifth row, under
 * the morning's lines). The other lines keep their order. `ahead`: whether a line is one of those.
 * The way there goes with it (round five, the lead: on Jan 1 "Shuttle to Siem Reap airport" stood sixth, after the
 * flights it leads to): the line directly before a lifted one in the plan's order, when its words say airport, station
 * or transfer (`way`, waysToTravel), stands directly above it. Nothing is added to it: no time the plan lacks.
 */
export function travelFirst<T>(lines: T[], ahead: (l: T) => boolean, way: (l: T) => boolean = () => false): T[] {
  const lifted = liftedTravel(lines, ahead, way);
  return [...lifted, ...lines.filter((l) => !lifted.includes(l))];
}
/** travelFirst's lifted lines, in order: each flight or train still ahead, its way just before it */
function liftedTravel<T>(lines: T[], ahead: (l: T) => boolean, way: (l: T) => boolean): T[] {
  const lifted: T[] = [];
  lines.forEach((l, k) => {
    if (!ahead(l)) return;
    const before = k > 0 ? lines[k - 1] : null;
    if (before && !ahead(before) && way(before) && !lifted.includes(before)) lifted.push(before);
    lifted.push(l);
  });
  return lifted;
}
/** A line's words say it is the way to a flight or a train: airport, station or transfer (round five) */
export const waysToTravel = (title: string): boolean => /\b(airports?|stations?|transfers?)\b/i.test(title);
/**
 * The lines a lifted flight or train jumped (round six, the lead: on Jan 1 at 1 PM "Early shuttle to Angkor Wat", the
 * biking and the brunch stood under the 10:05 PM flight and read as still ahead): travelFirst's order, in two parts.
 * `first`: the lifted flights and trains with their ways, then the plan's lines after the last of them; `before`: the
 * plan's lines before it, which stand under "Before your flight" (or train), `travel` naming the first flight or train
 * they come before. Nothing jumped: `before` is empty and no label stands.
 */
export function travelSections<T>(lines: T[], ahead: (l: T) => boolean, way: (l: T) => boolean = () => false): { first: T[]; before: T[]; travel: T | null } {
  const lifted = liftedTravel(lines, ahead, way);
  const liftedSet = new Set(lifted);
  const last = Math.max(-1, ...lifted.map((l) => lines.indexOf(l)));
  const before = lines.filter((l, k) => !liftedSet.has(l) && k < last);
  const after = lines.filter((l, k) => !liftedSet.has(l) && k > last);
  const travel = before.length ? lines.find((l, k) => ahead(l) && k > lines.indexOf(before[0])) ?? null : null;
  return { first: [...lifted, ...after], before, travel };
}
export const BEFORE_YOUR_FLIGHT = "Before your flight";
export const BEFORE_YOUR_TRAIN = "Before your train";
/**
 * Tonight on a plane, as the new Home's box says it (Batch 236 round four, the lead: "Take off Fri 10:05 PM Thailand time —
 * lands at Haneda 5:45 AM Sat Japan time" said the landing a second time, with a dash mid-sentence and a capital after
 * it): the flight and where it lands, no times; the landing's time is on the flight's own row. "on the plane, JL034 to
 * Tokyo Haneda"; a flight with no number or no "→" in its line, "on the plane overnight".
 */
export function planeTonightWords(flightTitle: string): string {
  const to = flightTitle.split("→")[1];
  const number = flightTitle.match(/^\s*([A-Z0-9]{2}\s?\d{2,4})\b/)?.[1] ?? flightTitle.match(/·\s*([A-Z0-9]{2}\s?\d{2,4})\s*$/)?.[1];
  if (!to) return "on the plane overnight";
  const where = to.replace(/\s*\([A-Z]{3}\)/g, "").replace(/,\s*Terminal\s*\w+/gi, "").replace(/\s*·.*$/, "").trim();
  return number ? `on the plane, ${number} to ${where}` : `on the plane to ${where}`;
}
export const NOTHING_TODAY = "Nothing on the plan for you today.";
/** Tomorrow with nothing of the person's in the plan: the city, then Wander's own words for it (Batch 240: "TOMORROW ·
 *  TUESDAY, DEC 22" over the word "Hanoi" alone read as an empty row) */
export const NOTHING_TOMORROW = "Nothing on the plan for you tomorrow.";
export const tomorrowCityWords = (city: string): string => `${city} · ${NOTHING_TOMORROW}`;
/** The row that ends today's own list, and under NOTHING_TODAY its words for the same day page (round three) */
// (Batch 241 H3: one word for the place, the bar's "Today" tab)
export const SEE_ALL_TODAY = "See all of Today ›";
export const SEE_EVERYONES_DAY = "See everyone's day ›";
export const NOTHING_MORE = "Nothing more on the plan for you today.";
export interface NextForYou {
  /** up to FIRST_CARD_LINES of the person's own lines still ahead, in the day's order */
  lines: FirstLine[];
  /** when there are none: NOTHING_TODAY (no line of their own today) or NOTHING_MORE (all of them past) */
  empty: string | null;
  /** a flight or train of theirs was lifted to the first row above an earlier or untimed line (cardHeading) */
  outOfOrder?: boolean;
  /** the first of the lines that lifted flight or train jumped, and the label over them (round six: travelSections) */
  before?: { key: string; label: string } | null;
}
/** The card's own lines (Batch 232g, the lead: Ken's one timed line on Dec 21, the 6:00 PM food tour, was off the card
 *  under two untimed ones): three. Home's switch-off list keeps lib/homeSimple's NEXT_LINES. */
export const FIRST_CARD_LINES = 3;
/**
 * The person's next own lines, in the order lived. The next timed one today is always among them (Batch 232g): when none
 * of the first `n` has a time and a later own line today has one, that line takes the last place.
 * @param ahead today's lines still ahead by the clock, in the order Home lists them (TripGlance's own rule), anyone's
 * @param ownToday how many of today's lines are this person's own, past ones included
 */
export function nextForYou(ahead: FirstLine[], ownToday: number, n = FIRST_CARD_LINES): NextForYou {
  const mine = ahead.filter((l) => l.mine);
  const lines = mine.slice(0, Math.max(0, n));
  if (lines.length === n && n > 0 && !lines.some((l) => l.time)) {
    const timed = mine.slice(n).find((l) => l.time);
    if (timed) lines[n - 1] = timed;
  }
  if (lines.length) return { lines, empty: null };
  return { lines, empty: ownToday > 0 || ahead.some((l) => l.mine) ? NOTHING_MORE : NOTHING_TODAY };
}

/** The card lists every own line left today up to this many (Batch 232i, the fourth reader: Dec 26's bike fitting and
 *  29-mile ride, the day's main event, were off Home); with more, this many and one row, "and N more today ›" (232m-5) */
export const OWN_LINES_ALL = 5;
export const OWN_LINES_SHOWN = 5;
export interface OwnLinesToday extends NextForYou {
  /** more own lines left today than listed (Batch 232m-5): how many are not listed, and the first of them in the order
   *  lived, where "and N more today ›" opens the day page */
  rest: { first: FirstLine; n: number } | null;
}
/**
 * The person's own lines left today on the card (Batch 232i). Five or fewer: all of them, in the order lived. More: the
 * first OWN_LINES_SHOWN by 232g's rule (nextForYou: the next timed one always among them), and `rest`, every own line
 * left today that is not listed: one row under them, "and N more today ›" (moreTodayWords). Batch 232m-5 (the lead: two
 * readers found "Later today · … ›" over a list that is all today, and three ways to the day page in three styles): it
 * replaces 232i's "Later today" row and 232m-4's "and N more ›" under it.
 */
export function ownLinesToday(ahead: FirstLine[], ownToday: number): OwnLinesToday {
  const mine = ahead.filter((l) => l.mine);
  if (mine.length <= OWN_LINES_ALL) return { ...nextForYou(ahead, ownToday, OWN_LINES_ALL), rest: null };
  const r = nextForYou(ahead, ownToday, OWN_LINES_SHOWN);
  const hidden = mine.filter((l) => !r.lines.includes(l));
  return { ...r, rest: hidden.length ? { first: hidden[0], n: hidden.length } : null };
}
/** "and 2 more today ›": the row under today's lines when some are not listed (Batch 232m-5), in the rows' colour and
 *  size, 44 pt to tap */
export function moreTodayWords(n: number): string {
  return `and ${n} more today ›`;
}

/**
 * A person's own flights and trains today stay among the card's lines until the day ends, passed or not (Batch 232b). Ken
 * (Dec 17 2026), at Saigon's baggage belts: "If you had simply put the flight number instead of the phrase your flight, I
 * would know where to find my luggage by looking at the board." Each is put in its place in the day: before the first line
 * that comes after it in the day's order (`pos`, -1 when the line has none), else by the trip's clock (`at`, minutes,
 * null when it has no time); with neither, after the rest. `lines` is in the day's order already.
 */
export interface DayPlace { pos: number; at: number | null }
export function withOwnTravel<T extends { key: string }>(lines: T[], travel: T[], place: (l: T) => DayPlace): T[] {
  const out = [...lines];
  for (const t of travel) {
    if (out.some((l) => l.key === t.key)) continue;
    const o = place(t);
    const k = out.findIndex((l) => {
      const p = place(l);
      return p.pos >= 0 && o.pos >= 0 ? p.pos > o.pos : p.at !== null && o.at !== null ? p.at > o.at : false;
    });
    out.splice(k < 0 ? out.length : k, 0, t);
  }
  return out;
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

// ── tomorrow on an evening card (Batch 232h) ──

/** "Tuesday, Dec 22": the form the card's "Today · Monday, Dec 21" label uses (TripGlance dayLabel) */
export function longDay(date: string): string {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
}
/** Over tomorrow's lines, in the "Next for you" heading's style: "Tomorrow · Tuesday, Dec 22" */
export const tomorrowLabel = (date: string): string => `Tomorrow · ${longDay(date)}`;
/** Under tomorrow's lines, only when more of them remain than the card shows */
export const SEE_ALL_TOMORROW = "See all of tomorrow ›";
export interface TomorrowGroup { date: string; label: string; lines: FirstLine[]; more: boolean }
/**
 * Tomorrow said once on the card (Batch 232h, the lead: at 9:00 PM on Dec 21 Ken's card named tomorrow twice, "Next for
 * you: Tue, Dec 22 · City exploration …" near the top and "Tomorrow · 4:00 PM · Cooking class and 1 more" at its foot). When
 * the person's next own line after today is tomorrow (`later`, firstLaterDay's answer over the days after today),
 * tomorrow's own lines by 232g's rule (nextForYou: up to three in the order lived, the first timed one always among them)
 * under one label; `more` when lines remain beyond them. Null otherwise: a later day keeps the "Next for you: <day> · … ›"
 * row on an empty card, and the bottom Tomorrow row says where they will be.
 * The same lines whether or not the person has a line today (Batch 244, the first reader of Batch 243: on Dec 24 the
 * people with nothing on today saw tomorrow's Solis check-out, and the people with a plan today saw only the check-in and
 * the 10:30 AM meeting under the bottom row's "first appointment" rule). Tomorrow's first thing is never the row cut.
 * Which rows (Batch 244 round two, the lead, after the fresh reader: on Dec 31 at 7:00 AM Ken's preview had lost
 * tomorrow's 7:25 PM flight out of Cambodia to the check-out, the sentence "Backroads ends at 11 am…" and the 5:00 AM
 * meeting): never fewer than what a person cannot get wrong tomorrow, then the day's next lines.
 *  - Always: a check-out (a day the person changes hotels), the first timed line, and `keep`, the row the card's bottom
 *    Tomorrow row would show (the flight the night before it, else a train or the plan's first line when it comes first,
 *    else the first appointment, and a check-in the plan puts before it: TripGlance tomorrowKeep).
 *  - Then the day's other lines in its order, up to three rows. A sentence with no time that is neither a check-out nor a
 *    check-in, and a line marked optional ("Optional: …"), take a row only when no other line is left for it
 *    (tomorrowFiller).
 *  - The rows chosen are drawn in the order the day's own page draws them (`tomorrowLines` is in that order).
 * @param tomorrowLines tomorrow's lines in the order lived, anyone's (only the person's own are drawn); `kind` is the plan's
 */
export function tomorrowPreview(later: { date: string } | null, today: string, tomorrowLines: (FirstLine & { kind?: string })[], keep: string[] = []): TomorrowGroup | null {
  const next = new Date(Date.parse(`${today}T12:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  if (!later || later.date !== next) return null;
  const mine = tomorrowLines.filter((l) => l.mine);
  const optional = (l: { title: string }) => OPTIONAL_LINE.test(l.title);
  const firstTimed = mine.find((l) => hasClockTime(l) && !optional(l)) ?? mine.find(hasClockTime);
  const chosen = new Set(mine.filter((l) => l.kind === "checkout" || l === firstTimed || keep.includes(l.key)));
  for (const l of [...mine.filter((x) => !tomorrowFiller(x)), ...mine.filter(tomorrowFiller)]) {
    if (chosen.size >= FIRST_CARD_LINES) break;
    chosen.add(l);
  }
  const lines = mine.filter((l) => chosen.has(l));
  if (!lines.length) return null;
  return { date: next, label: tomorrowLabel(next), lines, more: mine.length > lines.length };
}
/** A line the plan marks optional: its words begin "Optional" ("Optional: guided walk of the Royal Citadel, 1 hour") */
export const OPTIONAL_LINE = /^\s*optional\b/i;
/** A line of tomorrow's that takes a preview row only when no other line is left for it (Batch 244 round two, the lead):
 *  a sentence with no time that is neither a check-out nor a check-in ("Backroads ends at 11 am…", "Dinner at your
 *  leisure…"), and a line marked optional */
export const tomorrowFiller = (l: { time: string | null; title: string; kind?: string }): boolean =>
  OPTIONAL_LINE.test(l.title) || (!l.time && l.kind !== "checkout" && l.kind !== "checkin");
/**
 * Wander's leave time for tomorrow's flight, which the bottom Tomorrow row carried (Batch 232h: that row is not drawn with
 * tomorrow's lines, and its fact stays on the card): the row's own words ("Leave about 7:45 AM (Wander's estimate)", or the
 * plan's ride to the airport and its time) to go under the flight's row. Null with none, or when the ride is one of the
 * lines shown already (each fact once).
 */
export function tomorrowLeaveNote(words: string, shown: FirstLine[]): string | null {
  const note = words.replace(/^\.\s*/, "").trim();
  if (!note) return null;
  return shown.some((l) => note.startsWith(`${l.title} at `)) ? null : note;
}

/** The others' lines on the card (Batch 232f): one or two of them are drawn themselves where the count row was ("10:25 PM
 *  Andy & Julie land at …"); three or more, the row with its count */
export const OTHERS_LINES_MAX = 2;
export const othersAsLines = (n: number): boolean => n > 0 && n <= OTHERS_LINES_MAX;
/** Over the others' one or two lines (Batch 232g), in the "Next for you" heading's style */
export const THE_OTHERS_TODAY = "The others today";
/**
 * Another person's line on the card (Batch 232g): one row laid out as an own line, the names first, the plan's own words
 * for the rest, no address and no "For …" under it. A line that starts with the names already stays as it is ("Andy &
 * Julie land at …"); Wander's own "Check in · <hotel>" and "Check out · <hotel>" read "Andy & Julie check in · <hotel>";
 * any other line, "Andy & Julie · <the plan's words>". A line of theirs under way (Batch 236 D, the slept-in moment) says
 * "Started" over its time, as the person's own does, and keeps its place and its directions there when the plan holds
 * them: it is where they are meant to be now.
 */
export function othersRow(l: FirstLine, names: string | null | undefined): FirstLine {
  // (Batch 243 B, the reader of Batch 242: "<one person> check in · <hotel>" under "The others today" read like an
  // instruction. One person "checks in", two or more "check in": a statement about them)
  const many = !!names && /\s*(?:&|,|\band\b)\s*/.test(names);
  const title = !names || l.title.startsWith(names) ? l.title
    : /^Check (in|out)\b/.test(l.title) ? `${names} ${many ? "check" : "checks"}${l.title.slice(5)}`
    : `${names} · ${l.title}`;
  return { key: l.key, time: l.time, title, place: l.started ? l.place : null, mine: false, passed: l.passed,
    ...(l.started ? { started: true, directions: l.directions ?? null } : {}), added: l.added ?? null };
}

/**
 * The slept-in moment, Home's answer (Batch 236, the lead's ruling after reader 236-A): with no line of the person's own
 * left today, the others' lines under way now stand directly under "Nothing on the plan for you today.", in the order
 * they began, and are not said again under "The others today". Lines of theirs not yet begun stay where they are. With
 * a line of the person's own left, nothing moves. `rows`: the others' lines in the day's order, each with its start in
 * minutes on the trip's clock.
 */
export function begunOthersFirst(ownLeft: number, rows: { line: FirstLine; at: number | null }[]): { begun: FirstLine[]; rest: FirstLine[] } {
  const begun = ownLeft === 0 ? rows.filter((r) => !!r.line.started).sort((a, b) => (a.at ?? 0) - (b.at ?? 0)) : [];
  return { begun: begun.map((r) => r.line), rest: rows.filter((r) => !begun.includes(r)).map((r) => r.line) };
}

/**
 * The card's spacing, the rule in force (Batch 236, after reader 236-A; Ken, Dec 21 2026: "A lot of extra space"). Rows
 * of a list are parted by a hairline: about 11 pt above and below a row's words (ROW_PAD), each row at least 44 pt to tap
 * (ROW_MIN), so a one-line row has ONE_LINE_PAD above and below its words. Parts (own lines, Tonight, the others, tomorrow)
 * are parted by PART_GAP and their own heading, box or rule: 22 pt, from the last words or edge of one to the first of the
 * next, so no band of 24 pt or more with nothing in it stands between them (24 read as empty to the fresh reader). Batch
 * 232g's "one larger gap between parts" rule (32, then 24) gave way to it: the hairline now tells rows apart.
 */
export const ROW_PAD = 11;
export const ROW_MIN = 44;
/** The space above and below one line of a row's words (19.25 pt) in its 44 pt */
export const ONE_LINE_PAD = (ROW_MIN - 19.25) / 2;
export const PART_GAP = 22;
/** The margin above a part: the part gap, less the empty space the part before leaves under its last words (`below`) and
 *  the empty space this part has above its first (`above`); never below nothing (then the two parts' own space is already
 *  the gap or more) */
export const partMargin = (below: number, above: number): number => Math.max(0, PART_GAP - below - above);
/**
 * ONE section step inside the day's card on the new Home (Batch 236 round five, the lead after reader 236-d: the steps above
 * Tonight's box, "TOMORROW", "THE OTHERS TODAY" and the deadlines measured 22.5, 24, 24.5, 25 and 28; one step, 18 to 20 pt,
 * the same everywhere): from the last thing drawn above a section to the first thing drawn of it, 19 pt. A list a section
 * follows ends with its own hairline (a line's last letters, with or without a tail, would move the step by 3 pt), so the
 * last thing drawn above is always an edge: that hairline, or Tonight's box's own foot. sectionMargin(firstDrawn): the
 * margin over a section whose first drawn pixel sits `firstDrawn` pt below its box's top.
 */
export const SECTION_STEP = 19;
/** a section's first drawn pixel below its box's top, measured in the walks: Tonight's box, its own fill (it measured
 *  half a point nearer the hairline above than its margin: -0.5); a small capitals heading, its letters' tops (2.5), the
 *  deadlines' heading among them (round six: their lists' own top rule is not drawn on the new Home, so the hairline that
 *  ends the list above is their one line; two stood 19 pt apart with nothing between); the others' count row under no
 *  heading, its words' tops in its 44 pt (16) */
export const SECTION_TOP = { box: -0.5, heading: 2.5, countRow: 16 } as const;
export const sectionMargin = (firstDrawn: number): number => Math.max(0, SECTION_STEP - firstDrawn);
/**
 * Tonight's box, padded evenly (round six, the lead after reader 236-e: 12.5 pt above its first words, 12 at each side, 8
 * under its last buttons; a one-line box 16.5 above its words and 10 under them; on a move day the divider 4.5 pt under the
 * first buttons and 8.5 above "Tonight"): BOX_PAD on every side, from the box's edge to its first words' tops, its side
 * edges and its last buttons' edge; a box that ends in words, BOX_PAD under their lowest letters, so one line stands
 * centred. A line of the box's words (14 pt type on a 20 pt line) draws its first pixel WORDS_TOP under the line's top and
 * its last WORDS_FOOT above the line's foot, measured in the walks. The move day's divider: BOX_PAD under the first buttons
 * and BOX_PAD above Tonight's words. "Ask Scout the ways to go ›", a box's last row on a landing day, is 44 pt to tap with
 * its words centred: the box keeps no padding under it ("ask").
 */
export const BOX_PAD = 12;
export const WORDS_TOP = 4.5;
export const WORDS_FOOT = 2;
export const boxTop = BOX_PAD - WORDS_TOP;
export const boxFoot = (end: "buttons" | "words" | "ask"): number => (end === "buttons" ? BOX_PAD : end === "words" ? BOX_PAD - WORDS_FOOT : 0);
/** The day card's padding under its last row (round six, the lead: the foot measured 15.5 to 24.5 pt under the last
 *  words; one size, 16 to 20), by what ends the card, as measured in the walks: a row of the day's whose last words have
 *  a letter with a tail (g, j, p, q, y, a comma or a bracket), 12 pt above its foot, 4 more makes 16; with none, 16.5,
 *  3.5 more makes 20; a deadline's row (its second line 7.5 above its foot: 10 more makes 17.5); Tonight's box, when
 *  nothing follows it (its own edge: 16) */
export const CARD_FOOT = { rows: 4, rowsNoTail: 3.5, deadlines: 10, box: 16 } as const;
/** A line of words draws below its baseline (round six: the card's foot is measured to its lowest letter) */
export const hasTail = (words: string): boolean => /[gjpqy,;()[\]{}Q]/.test(words);

/** The one row that says other people have lines today, in the day page's own words and count; null with none */
export function othersRowWords(n: number): string | null {
  return n > 0 ? `${othersDayWords("today", n)} ›` : null;
}

/**
 * The grey place under a line's words, with nothing the words already say (Batch 232r PART TWO, reader-18 on Dec 25:
 * "Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi" and under it "Bamboo Bar, Sofitel Legend
 * Metropole Ha…", the plan's place for the line being "Bamboo Bar, Sofitel Legend Metropole Hanoi, 15 Ngo Quyen Street").
 * The place's leading parts, split at its commas, are dropped while the words hold them; what is left is said ("15 Ngo
 * Quyen Street"), and nothing when the words hold it all. Letters' case and accents do not matter.
 */
export function placeBeyondTitle(title: string, place: string | null | undefined): string | null {
  if (!place || !place.trim()) return null;
  const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/\s+/g, " ").trim();
  const words = fold(title);
  const parts = place.split(/\s*,\s*/).filter(Boolean);
  let k = 0;
  while (k < parts.length && words.includes(fold(parts.slice(0, k + 1).join(", ")))) k++;
  if (k === parts.length) return null;
  return parts.slice(k).join(", ");
}

/** Above "Tonight" on a day the person changes hotels, the hotel they woke in (Batch 232r PART TWO, the lead's ruling:
 *  Larisa on Dec 30 at 9:00 AM, still in Hoi An, tapped "Show a driver the address" and got the Siem Reap hotel) */
export const UNTIL_YOU_LEAVE = "Until you leave";
/** With nothing in the person's own day that takes them away, the morning's hotel is said until noon */
export const MORNING_HOTEL_UNTIL = 12 * 60;
/** A line of the day that says it leaves ("Leave the Metropole for Hanoi airport", Dec 26's 5:45 AM) */
const LEAVE_LINE = /^leave\b/i;
/** One of the person's own lines of today, as the rule for the hotel they woke in reads it: its kind, its words, its start
 *  in minutes on the trip's clock (null with no time), whether it is a landing, and whether tonight's check-in is put
 *  before it (lib/guideDisplay checkinBefore: Dec 25's 10:30 meeting, held at tonight's hotel) */
export interface WokeLine { kind: string; title: string; at: number | null; landing?: boolean; toTonight?: boolean }
/**
 * The minute (on the trip's clock) from which Home no longer names the hotel the person woke in (Batch 245 A; reader 2
 * of Batch 244: on Dec 26 at 9:30 AM, everyone landed in Danang, Home still said "Until you leave · Sofitel Legend
 * Metropole Hanoi"). The plan has them gone:
 *  - a check-out with its own hour: once that hour has passed, and never earlier (a morning outing before it does not
 *    count; Jan 7's 11:00 AM check-out);
 *  - otherwise the first of: a flight or a train begun (it starts at the airport or the station: gone at its minute); the
 *    line tonight's check-in is put before, begun (they are at tonight's hotel: gone at its minute); a transfer, or a line
 *    that says it leaves, begun (it starts at the hotel: in its own minute the person is in the lobby, gone the minute
 *    after);
 *  - with none of those, noon (Batch 232r PART TWO). A landing never counts.
 */
export function wokeHotelGoneAt(lines: WokeLine[]): number {
  const out = lines.filter((l) => l.kind === "checkout" && l.at !== null).map((l) => l.at! + 1);
  if (out.length) return Math.min(...out);
  const from = lines.flatMap((l) => l.at === null || l.landing || l.kind === "checkout" || l.kind === "checkin" ? []
    : l.kind === "flight" || l.kind === "train" || l.toTonight ? [l.at]
    : l.kind === "travel" || LEAVE_LINE.test(l.title.trim()) ? [l.at + 1] : []);
  return from.length ? Math.min(...from) : MORNING_HOTEL_UNTIL;
}

/** One of the person's own rides of today, in the day's order (a flight, a landing, a train, a transfer): the moment it
 *  ends, in ms (a flight's landing; a ride's own end, or two hours after its start with none), null when the plan gives
 *  no time or no landing; and whether it ends with a flight landing */
export interface DayRide { end: number | null; flight: boolean }
/** A flight landing as the day's last ride keeps the day's rides on Home this long after it lands: the belt and the
 *  bags (Ken, Dec 17 2026, at Saigon's belts: the flight's number is how a person finds the belt on the board) */
export const LANDED_FLIGHT_HELD_MIN = 60;
/**
 * The moment the person's rides of today have all ended (Batch 245 C; the third fresh reader of Batch 244: on Jan 7 at
 * 9:00 PM Japan time Home still listed the 7:05 PM Kagayaki 514, which arrived at 8:23 PM, and on Jan 2 from 3:00 PM it
 * led with the 5:45 AM landing and the 8:33 AM train while they stood in the hotel). A person's own flights and trains
 * stay in Home's card all day on purpose (Batch 232b, 242 E: on a travel day the day is the travel); from this moment
 * they leave it. Null while it cannot be known: no ride, or the last ride in the day's order has no time or no landing
 * (Dec 30's "Flight to Siem Reap", which Backroads books). An untimed ride before a timed one (Jan 2's "Haneda → Tokyo
 * Station" before the 8:33 AM train) has ended by the time the later one has.
 */
export function ridesDoneAt(rides: DayRide[]): number | null {
  if (!rides.length || rides[rides.length - 1].end === null) return null;
  const known = rides.filter((r) => r.end !== null);
  const last = known.reduce((a, b) => (b.end! >= a.end! ? b : a));
  return last.end! + (last.flight ? LANDED_FLIGHT_HELD_MIN * 60_000 : 0);
}

/** Where a tapped line opens: its day, at the line when the day still holds it (a line taken out of the plan since
 *  opens its day at the top) */
export function lineHref(date: string, id: string | null | undefined, ids: Iterable<string>): string {
  const known = !!id && new Set(ids).has(id);
  return `/day/${date}${known ? `#item-${id}` : ""}`;
}

// ── Scout's card ──

/** Line 1 of Scout's one card on Home (Batch 232j's row under the greeting; Batch 236 B: the card's first line, its
 *  questions under it): Scout one tap from the first screen, the map above */
export const ASK_SCOUT_ROW = "Ask Scout anything about the trip";
/** By day, four (Batch 236 B, the lead's order): "Where should everyone be now?" for the person who slept in; Scout answers
 *  from the plan, never from where anyone's phone is (Batch 240: it read "Where is everyone right now?", and a fresh
 *  reader found the question itself promised what Wander cannot see: where people are) */
const DAY_QUESTIONS = ["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?", "What are we doing tomorrow?"];
/** From 6:00 PM to 11:00 PM on the trip's clock, the row's first question (Batch 240: at 9 PM after dinner nothing on Home
 *  said Wander keeps who pays next, and a fresh reader had to guess "More") */
export const WHO_PAYS_NEXT = "Who pays next?";
export const PAYS_FROM = 18 * 60;
export const PAYS_UNTIL = 23 * 60;
const EVENING_QUESTIONS = ["What are we doing tomorrow?", "What time do we start tomorrow?", "What should I wear tomorrow?"];
/** From 5:00 PM on the trip's clock, the evening's questions */
export const EVENING_FROM = 17 * 60;
/** A person's last evening abroad with a flight of theirs still ahead in the plan (Batch 232b, the lead's ruling) */
export const FLIGHT_HOME_QUESTIONS = ["When is my flight home?", "How do I get to the airport?"];
/**
 * The questions Scout's card offers, by the trip's clock (minutes since its midnight): four by day, three in the evening
 * (Batch 236 B). On the person's last day
 * abroad no question names tomorrow: by day the two about today; from 5:00 PM the flight home's two while a flight of
 * theirs is still ahead (`flightAhead`), and none when no flight is (Scout's card keeps "Ask Scout" and its line). After
 * the trip (`afterTrip`: "Welcome home" shows), none (Batch 232c, the lead's ruling).
 */
export function scoutQuestions(minutesOnTripClock: number, lastDay: boolean, flightAhead = false, afterTrip = false): string[] {
  if (afterTrip) return [];
  const evening = minutesOnTripClock >= EVENING_FROM;
  // (after dinner: who pays next first, Batch 240)
  const pays = minutesOnTripClock >= PAYS_FROM && minutesOnTripClock < PAYS_UNTIL ? [WHO_PAYS_NEXT] : [];
  if (lastDay && evening) return [...pays, ...(flightAhead ? FLIGHT_HOME_QUESTIONS : [])];
  const set = evening ? EVENING_QUESTIONS : DAY_QUESTIONS;
  return [...pays, ...(lastDay ? set.filter((q) => !/\btomorrow\b/i.test(q)) : set)];
}
/** Scout's nightly ask stands in Scout's card on the new Home only from 5:00 PM on the phone's clock, never above a
 *  person's day in the morning or afternoon (Batch 240: a fresh reader met it at noon, before his day) */
export const NIGHTLY_ASK_FROM_HOUR = 17;
export const nightlyAskHourCome = (hour: number): boolean => hour >= NIGHTLY_ASK_FROM_HOUR;
/** A flight of this person's that has not taken off yet, by its own clock (a landing line is not a flight to take) */
export function flightStillAhead(items: GuideItem[], me: string | null | undefined, tripZone: string, now: Date = new Date()): boolean {
  return items.some((i) => i.kind === "flight" && !isLanding(i) && !!i.time && isFor(i, me)
    && zonedMoment(String(i.date).slice(0, 10), Number(i.time.slice(0, 2)) * 60 + Number(i.time.slice(3, 5)), i.timeZone || tripZone).getTime() > now.getTime());
}

// ── after the trip ──

/**
 * Whether Home's card says "Welcome home, Ken." now: components/TripGlance's own rule, read the same way (the person's
 * own last day is over, or it is that day and the flight home has landed by its schedule; while it is still in the air
 * the card says so instead). The greeting is not drawn above "Welcome home" (Batch 232b, the lead's ruling).
 */
export function welcomeHomeShows(data: TripGuideData, me: string | null | undefined, now: Date = new Date()): boolean {
  const tripWide = data.trip.timeZone || "Asia/Tokyo";
  const phoneDay = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const today = travelerToday(data.items, me, tripWide, phoneDay, now);
  const own = myDays(data.status?.mine, ymd(data.trip.startDate), ymd(data.trip.endDate), ownFirstLine(data.items, partyOf(data.items, me)));
  const last = own.last;
  if (today < last) return false;
  const tz = zoneOfDay(data.days, today, tripWide);
  const home = data.items.find((i) => i.kind === "flight" && !isLanding(i) && !!i.time && ymd(i.date) === last && isFor(i, me));
  const departs = home ? zonedMoment(last, Number(home.time!.slice(0, 2)) * 60 + Number(home.time!.slice(3, 5)), home.timeZone || tz) : null;
  const landsAt = scheduledLanding(home?.detail, last.slice(0, 4));
  const stillFlying = !!departs && now.getTime() < (landsAt ? landsAt.getTime() + 30 * 60_000 : departs.getTime() + 11 * 3600_000);
  const landedHome = !!departs && !stillFlying && now.getTime() > departs.getTime();
  return (today > last || (today === last && landedHome)) && !stillFlying;
}

// ── tonight's hotel ──

export const DRIVER_BUTTON = "Show a driver the address";
/** Directions on Home, one name wherever it stands (Batch 236, after reader 236-A: tonight's box, the hotel the person
 *  woke in, a line under way): Google Maps' own word, on a small bordered button beside or under what it goes to. A screen
 *  reader hears the whole phrase, "Directions to … in Maps". ("Directions in Maps ↗" beside the driver's button needs 344
 *  pt; the box holds 312 at 402 pt.) */
export const DIRECTIONS_WORDS = "Directions ↗";
/** "Directions in Maps ↗" to tonight's hotel from where the phone is (Batch 232f): Google Maps directions with no start, the
 *  hotel found by the same words the Maps link finds it by (lib/directions directionsHref's form, written here so the
 *  switch-off build's modules keep their order) */
export const hotelDirectionsHref = (query: string): string =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;

/** The band over the city a person flies to, before their first day (Batch 241 round three, the lead: "YOU LEAVE TOMORROW"
 *  over "Hanoi" read as leaving Hanoi, for someone flying in). Over the city's band: "You leave tomorrow for". */
export const leaveHeading = (n: number, they: boolean, forCity: boolean): string =>
  `${they ? "They" : "You"} leave ${n === 1 ? "tomorrow" : `in ${n} days`}${forCity ? " for" : ""}`;
