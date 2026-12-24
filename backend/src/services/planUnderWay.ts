/**
 * Where the others are by the plan, worked out by Wander and sent with RIGHT NOW (Batch 236 E2, the lead's ruling, Dec 21
 * 2026: Scout was left to work out which line was under way, and Scout must never say a line is under way that Home does
 * not mark "Started" at the same minute, nor the reverse). For each of the others: the line under way, by Home's own rule
 * for "Started"; with none, the line that began last; then their next line with its time. People on the same lines are
 * said together.
 *
 * The rule is the phone's, copied word for word below, and must change with it: the plan day's order (frontend/src/lib/
 * guideDisplay.ts sortPlanDay), what is behind a person (guideDisplay doneThrough, LAST_LINE_HELD_MIN), Home's "passed"
 * and "Started" (lib/homeFirst.ts timedLinePassed, startedLine, ownTravelLine), over the lines Home lists (TripGlance's
 * `on`: no to-dos, stops, weather, her tab's blocks, planning notes or bare fragments). One difference, said: a line the
 * plan gives an end is under way until that end, as doneThrough keeps it; Home draws that line by its hours and never
 * writes "Started" over it. backend/tests/plan-under-way-236e.test.ts holds the server and the phone to the same answer.
 */
import prisma from "./db.js";
import { withDaySwaps } from "./guide/daySwaps.js";
import { planNightsOf, planOpenNightsOf, openNightFor } from "./planTrip.js";
import { dayZone } from "./dayCountry.js";

/** A line of the day as the phone is given it (routes/guide.ts /items: its date an ISO string) */
export interface PlanLine {
  id: string;
  date: string | null;
  time: string | null;
  endTime: string | null;
  timeZone: string | null;
  kind: string;
  title: string;
  detail: string | null;
  forWhom: string | null;
  place: string | null;
  source: string;
  sourceRef?: string | null;
  /** the plan's order (Batch 243 A: a check-in the plan puts before a timed line is numbered just under it) */
  sortOrder?: number;
}

// ── Copied from frontend/src/lib/guideDisplay.ts ──
const ymd = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");
const mins = (t: string | null | undefined) => {
  const m = (t || "").match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const isLanding = (i: PlanLine) => i.kind === "flight" && /^Land at/i.test(i.title);
const isEveningLine = (i: PlanLine) => i.kind === "deadline" || /\bdinner\b/i.test(i.title)
  || (i.kind === "meal" && !/\b(lunch|brunch|breakfast)\b/i.test(i.title));
const isPlanEveningLine = (i: PlanLine) => isEveningLine(i)
  || (i.kind !== "checkin" && i.kind !== "checkout" && /\b(night|evening)\b/i.test(i.title));
const firstNameOf = (name: string) => name.trim().split(/\s+/)[0].toLowerCase();
const hasName = (party: string | null | undefined, name: string | null | undefined) => {
  if (!party || !name) return false;
  const p = party.toLowerCase();
  const said = (n: string) => new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(p);
  const full = name.trim().toLowerCase();
  const first = firstNameOf(full);
  return said(full) || (first !== full && first.length >= 2 && said(first));
};
export function isFor(i: { forWhom?: string | null }, name: string | null | undefined): boolean {
  if (!i.forWhom || /^everyone$/i.test(i.forWhom) || !name) return true;
  return hasName(i.forWhom, name);
}
const peopleOverlap = (a: string | null | undefined, b: string | null | undefined): boolean => {
  if (!a || !b || /^everyone$/i.test(a) || /^everyone$/i.test(b)) return true;
  return a.split(/\s*(?:&|,|\band\b)\s*/).some((n) => !!n.trim() && hasName(b, n.trim()));
};
const isRide = (i: PlanLine) => !!i.time && ["flight", "train", "travel"].includes(i.kind);
function checkinBefore(i: PlanLine, day: PlanLine[]): PlanLine | null {
  if (i.kind !== "checkin" || i.time || typeof i.sortOrder !== "number" || !/^plan:stay:/.test(i.sourceRef || "")) return null;
  const at = i.sortOrder;
  const later = day.filter((t) => t !== i && !!t.time && !["checkin", "checkout", "deadline"].includes(t.kind)
    && typeof t.sortOrder === "number" && t.sortOrder > at && ymd(t.date) === ymd(i.date));
  return later.sort((a, b) => a.sortOrder! - b.sortOrder!)[0] ?? null;
}
function zoneOffsetMinutes(zone: string, at: Date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"));
  return Math.round((asUtc - at.getTime()) / 60000);
}
function zonedMoment(date: string, minutes: number, zone: string): Date {
  const guess = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), 0, minutes));
  return new Date(guess.getTime() - zoneOffsetMinutes(zone, guess) * 60000);
}
export function nowMinutesOn(date: string, zone: string, at: Date = new Date()): number {
  return Math.floor((at.getTime() - zonedMoment(date, 0, zone).getTime()) / 60000);
}
function tripClockMinutes(i: PlanLine, tripZone: string = "Asia/Tokyo"): number {
  const own = mins(i.time) ?? 0;
  if (!i.timeZone || i.timeZone === tripZone || !i.date) return own;
  const date = ymd(i.date);
  return Math.round((zonedMoment(date, own, i.timeZone).getTime() - zonedMoment(date, 0, tripZone).getTime()) / 60000);
}
function sortPlanDay(list: PlanLine[], tripZone: string, wayInOf: string | null = null): PlanLine[] {
  const checkouts = list.filter((i) => i.kind === "checkout");
  const rest = list.filter((i) => i.kind !== "checkout");
  const untimed = rest.filter((i) => !i.time && i.kind !== "deadline");
  const lastDays = rest.filter((i) => !i.time && i.kind === "deadline");
  const tailAt = untimed.findIndex(isPlanEveningLine);
  const tail = tailAt < 0 ? [] : untimed.slice(tailAt);
  const dayPart = tailAt < 0 ? untimed : untimed.slice(0, tailAt);
  const clockOf = (i: PlanLine) => tripClockMinutes(i, tripZone);
  const timed = rest.filter((i) => i.time).sort((a, b) => clockOf(a) - clockOf(b));
  const opener = timed.find((i) => i.kind !== "checkin" && i.kind !== "deadline");
  let follow: PlanLine[] = [];
  if (opener && opener.kind === "meeting") follow = dayPart.filter((i) => i.source === opener.source);
  else if (opener && isLanding(opener)) follow = dayPart.filter((i) => peopleOverlap(i.forWhom, opener.forWhom));
  const before = new Map<PlanLine, PlanLine[]>();
  for (const c of rest.filter((i) => i.kind === "checkin")) {
    const t = checkinBefore(c, list);
    if (t && timed.includes(t)) before.set(t, [...(before.get(t) || []), c]);
  }
  const placedBefore = new Set([...before.values()].flat());
  const after = new Map<PlanLine, PlanLine[]>();
  for (const c of rest.filter((i) => i.kind === "checkin" && !placedBefore.has(i))) {
    const rides = timed.filter((r) => isRide(r) && peopleOverlap(r.forWhom, c.forWhom));
    if (!rides.length) continue;
    const last = rides.reduce((a, b) => (clockOf(b) >= clockOf(a) ? b : a));
    if (c.time && clockOf(last) <= clockOf(c)) continue;
    after.set(last, [...(after.get(last) || []), c]);
  }
  const lineOf = (i: PlanLine) => { const m = /^(plan:day:[\d-]+:line:)(\d+)$/.exec(i.sourceRef || ""); return m ? { day: m[1], n: Number(m[2]) } : null; };
  const afterLine = new Map<PlanLine, PlanLine[]>();
  for (const u of untimed) {
    const mine = lineOf(u);
    if (!mine) continue;
    let anchor: PlanLine | null = null, at = 0;
    for (const t of timed) { const l = lineOf(t); if (l && l.day === mine.day && l.n < mine.n && l.n > at) { anchor = t; at = l.n; } }
    if (anchor) afterLine.set(anchor, [...(afterLine.get(anchor) || []), u]);
  }
  const moved = new Set([...[...after.values(), ...afterLine.values()].flat(), ...placedBefore]);
  const placed = (i: PlanLine) => !moved.has(i);
  const followHere = follow.filter(placed);
  const wayIn = wayInOf ? timed.filter((i) => i.kind === "flight" && isFor(i, wayInOf)).slice(-1)[0] : undefined;
  const afterWayIn = wayIn ? dayPart.filter((i) => placed(i) && !follow.includes(i) && i.kind !== "checkin" && isFor(i, wayInOf)) : [];
  const out: PlanLine[] = [...checkouts, ...dayPart.filter((i) => placed(i) && !follow.includes(i) && !afterWayIn.includes(i))];
  for (const t of timed.filter(placed)) {
    out.push(...(before.get(t) || []), t, ...(afterLine.get(t) || []));
    if (t === opener) out.push(...followHere);
    if (t === wayIn) out.push(...afterWayIn);
    for (const [ride, cs] of after) if (ride === t) out.push(...cs);
  }
  out.push(...tail.filter(placed), ...lastDays);
  return out;
}
export const LAST_LINE_HELD_MIN = 180;
/** (the phone's FOLLOWED_HELD_MIN, Batch 250: a timed line that lines with no time follow stays under way this long) */
export const FOLLOWED_HELD_MIN = 30;
type DoneOpts = { tripZone?: string; staysTonight?: boolean; arrivalUnknown?: boolean };
function doneThrough(sorted: PlanLine[], me: string | null | undefined, nowMin: number, opts: DoneOpts = {}): Set<string> {
  const zone = opts.tripZone || "Asia/Tokyo";
  const mine = sorted.filter((i) => isFor(i, me) && i.kind !== "deadline");
  const clockOf = (i: PlanLine) => tripClockMinutes(i, zone);
  const endOf = (i: PlanLine) => (i.endTime ? clockOf({ ...i, time: i.endTime }) : clockOf(i));
  const evening = nowMin >= 18 * 60 && !!opts.staysTonight;
  const untimed = mine.filter((i) => !i.time);
  const tailAt = untimed.findIndex(isPlanEveningLine);
  const dayPartLast = (tailAt < 0 ? untimed : untimed.slice(0, tailAt)).slice(-1)[0];
  const hasCheckin = mine.some((i) => i.kind === "checkin");
  let last = -1;
  mine.forEach((i, n) => {
    let anchor = false;
    if (i.time && i.kind !== "checkin" && i.kind !== "deadline") anchor = nowMin >= clockOf(i);
    else if (i.kind === "checkin" && evening && !opts.arrivalUnknown && (!i.time || nowMin >= clockOf(i))) {
      const before = mine.slice(0, n);
      anchor = before.every((b) => !isRide(b) || nowMin >= endOf(b))
        && !before.some((b) => b.kind === "flight" && !!b.time)
        && !before.some((b) => !b.time && /\b(evening|night|late)\b/i.test(`${b.title} ${b.detail || ""}`));
    } else if (!hasCheckin && evening && i === dayPartLast) anchor = true;
    if (anchor) last = n;
  });
  const lastLine = last >= 0 ? mine[last] : undefined;
  const aside = (i: PlanLine) => ["checkin", "checkout", "deadline"].includes(i.kind);
  const after = mine.slice(last + 1);
  const nextTimedAt = after.findIndex((i) => !!i.time && !aside(i));
  const followed = (nextTimedAt < 0 ? after : after.slice(0, nextTimedAt)).some((i) => !i.time && !aside(i));
  const keepUntil = (i: PlanLine) => (followed ? clockOf(i) + FOLLOWED_HELD_MIN : i.endTime ? endOf(i) : clockOf(i) + (nextTimedAt < 0 ? LAST_LINE_HELD_MIN : 60));
  const onNow = !!lastLine && !!lastLine.time && !["flight", "checkin", "checkout", "deadline"].includes(lastLine.kind) && nowMin < keepUntil(lastLine);
  const behind = mine.slice(0, onNow ? last : last + 1);
  const movedOn = behind.some((i) => i.kind === "checkin" || (!!i.time && i.kind !== "meal" && i.kind !== "checkout" && nowMin >= clockOf(i)))
    || (onNow && lastLine!.kind !== "meal" && lastLine!.kind !== "checkout");
  const outBy = (i: PlanLine) => (i.time ? clockOf(i) : 12 * 60);
  return new Set(behind.filter((i) => i.kind !== "checkout" || movedOn || nowMin >= outBy(i)).map((i) => i.id));
}
export function arrivalHourUnknown(items: PlanLine[], me: string | null | undefined, date: string): boolean {
  const firstNight = items.filter((i) => i.kind === "checkin" && !!i.date && isFor(i, me)).map((i) => ymd(i.date)).sort()[0];
  return !!firstNight && date <= firstNight && !items.some((i) => i.kind === "flight" && !!i.date && ymd(i.date) <= firstNight && isFor(i, me));
}
const isPlanningNote = (i: PlanLine) => i.kind === "note" && /\b(budget|placeholder|amount|cost|price|paid|deposit|lose 1 day|nites)\b/i.test(`${i.title} ${i.detail || ""}`);
const isFragmentTitle = (i: PlanLine) => ["plan", "note"].includes(i.kind) && /^\s*(see above\s*[-–]?\s*)?[\d/½]+\s*(day|days|nite|nites|night|nights)\s*$/i.test(i.title);
// ── Copied from frontend/src/lib/homeFirst.ts ──
// (a line has begun from its own minute, as Home says since Batch 244 round two. This copy stayed a minute behind until Batch 249)
const timedLinePassed = (kind: string, at: number | null, nowMin: number): boolean => at !== null && kind !== "checkin" && kind !== "deadline" && at <= nowMin;
const ownTravelLine = (i: { kind: string; title: string }) =>
  i.kind === "flight" || i.kind === "train" || (i.kind === "travel" && /\bflights?\b/i.test(i.title));
// ── End of the copies ──

/** Today's lines as Home lists them (TripGlance's `on`), in the plan's order for this person: on their own first day
 *  (`firstDay`), the lines with no hour follow the flight that brings them */
export function homeDay(items: PlanLine[], date: string, zone: string, me: string, firstDay: string | null): PlanLine[] {
  const day = items.filter((i) => ymd(i.date) === date && !["deadline", "stop", "weather", "block"].includes(i.kind) && !isPlanningNote(i) && !isFragmentTitle(i));
  return sortPlanDay(day, zone, date === firstDay ? me : null);
}

export interface WhereByPlan {
  /** the line Home marks "Started" for them (or, with an end the plan gives, the line until that end); null with none */
  underWay: PlanLine | null;
  /** with nothing under way: their line that began last today */
  lastBegun: PlanLine | null;
  /** their lines with no time, not behind them, before the next timed one */
  noTime: PlanLine[];
  /** their next timed line (never a check-in or a check-out) */
  next: PlanLine | null;
  /** they have no line at all today */
  nothingToday: boolean;
}

/** Where the plan has one person at a minute: `sorted`, homeDay's lines; `nowMin`, minutes into today on the day's clock */
export function whereByPlan(sorted: PlanLine[], me: string, nowMin: number, opts: DoneOpts): WhereByPlan {
  const zone = opts.tripZone || "Asia/Tokyo";
  const done = doneThrough(sorted, me, nowMin, opts);
  const mine = sorted.filter((i) => isFor(i, me) && i.kind !== "deadline");
  const at = (i: PlanLine) => tripClockMinutes(i, zone);
  const passed = (i: PlanLine) => timedLinePassed(i.kind, i.time ? at(i) : null, nowMin);
  // (Home's rows are the lines not behind them; "Started" is a passed one that is not travel or a check-out)
  const underWay = mine.find((i) => !done.has(i.id) && passed(i) && i.kind !== "checkout" && !ownTravelLine(i)) || null;
  const begun = mine.filter((i) => passed(i) && i.kind !== "checkout");
  const lastBegun = underWay ? null : begun.sort((a, b) => at(a) - at(b)).slice(-1)[0] || null;
  const next = mine.find((i) => !done.has(i.id) && !!i.time && !["checkin", "checkout"].includes(i.kind) && at(i) > nowMin) || null; // (a line at this very minute has begun: it is never also "next")
  const from = underWay || lastBegun;
  const fromAt = from ? mine.indexOf(from) : -1;
  const toAt = next ? mine.indexOf(next) : mine.length;
  const noTime = mine.filter((i, n) => n > fromAt && n < toAt && !i.time && !done.has(i.id) && !["checkin", "checkout"].includes(i.kind));
  return { underWay, lastBegun, noTime, next, nothingToday: !mine.some((i) => !["checkin", "checkout"].includes(i.kind)) };
}

const clock = (t: string | null) => {
  const m = mins(t);
  if (m === null) return "";
  const h = Math.floor(m / 60), mm = m % 60;
  return `${((h + 11) % 12) + 1}:${String(mm).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};
const and = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

/** A place a line's own words name, when the plan gives it no place of its own: the capitalised name after "on" or "at"
 *  ("City exploration, coffee on Train Street" → "Train Street"; "Aquarium and shopping at Lotte Mall West Lake" →
 *  "Lotte Mall West Lake"). Null when the words name none ("Lantern walk", "City exploration"). Batch 239 (the lead's
 *  ruling, Dec 21 2026): Scout told a traveler the plan "gives no place" for the Train Street line, because this file said so
 *  of every line with an empty place, whatever its words. */
export function placeInWords(title: string): string | null {
  const t = (title || "").normalize("NFC");
  for (const m of t.matchAll(/(?<![\p{L}\p{M}])(?:on|at)\s+/gu)) {
    // (round two, the lead: "booked on Viator" names where it was booked, never where the group is; the next one is tried)
    if (/\b(?:booked|reserved|paid|bought)[\s,]*$/i.test(t.slice(0, m.index))) continue;
    const name = nameAt(t.slice(m.index! + m[0].length));
    if (name) return name;
  }
  return null;
}
// (a name: capitalised words and numbers, through a joining word when a capitalised word follows it)
const JOINING = new Set(["de", "des", "du", "la", "le", "of", "the", "and", "&"]);
const WHEN_WORDS = new Set(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "mon", "tue", "tues", "wed", "thu", "thur", "thurs", "fri", "sat", "sun",
  "january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december", "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec"]);
const GENERIC = new Set(["hotel", "hôtel", "home", "airport", "station"]);
const capital = (w: string) => /^\p{Lu}/u.test(w);
function nameAt(rest: string): string | null {
  const words = rest.split(/\s+/).filter(Boolean);
  let i = words[0] === "the" ? 1 : 0;
  const name: string[] = [];
  for (; i < words.length; i++) {
    const raw = words[i], w = raw.replace(/[.,;:!?)]+$/, ""), ends = w !== raw && !/^(?:St|Mt|Dr)$/.test(w);
    if (capital(w) || (name.length && /^\d+$/.test(w))) { name.push(w); if (ends) break; continue; }
    if (name.length && !ends && JOINING.has(w)) {
      // ("Maison de la Mer": joining words run on only when a capitalised word comes after them)
      let j = i + 1;
      while (j < words.length && JOINING.has(words[j])) j++;
      if (j < words.length && capital(words[j]) && words.slice(i, j).every((x) => !/[.,;:!?)]$/.test(x))) { name.push(...words.slice(i, j)); i = j - 1; continue; }
    }
    break;
  }
  if (!name.length || WHEN_WORDS.has(name[0].replace(/\.$/, "").toLowerCase())) return null;
  if (name.length === 1 && GENERIC.has(name[0].toLowerCase())) return null;
  return name.join(" ");
}
// (the plan's own place for it, as its own sentence; a flight, a train or a ride names its own places in its words)
const placeSaid = (i: PlanLine) => (i.place?.trim() ? ` It is at ${i.place.trim()}.` : "");
const wantsNote = (i: PlanLine) => !i.place?.trim() && !["flight", "train", "travel"].includes(i.kind);
// (a place its own words name, as Scout's reasoning needs it: the buttons under the answer carry the Maps caution)
const namedSaid = (named: string) => ` Its own words name the place: ${named}. The plan holds no address for it, so directions to ${named} are a Maps search for those words.`;
/** What the plan holds of its place, in sentences a guide says. Round two's guards stand: "no address", never "no
 *  place" (it reads false beside "Ninh Binh private tour"), and a place its own words name is said in those words, with
 *  directions as a Maps search for them (Dec 21's landing: never "no place" for a flight, a train or a ride). Round
 *  four's second ask (the lead, Dec 22 2026): "no address" once, joined to how they get there, never hung on a dash. */
const placeNote = (i: PlanLine) => {
  if (!wantsNote(i)) return placeSaid(i);
  const named = placeInWords(i.title);
  return named ? namedSaid(named) : " The plan holds no address for it.";
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** One group's words, as a guide says them aloud (Batch 241 round four, the lead, Dec 22 2026: told to say these "as
 *  given", Scout said "on lines the plan gives no time" and "have no line today", and a newcomer reads "lines" as a
 *  spreadsheet's rows. Nothing on the plan is called a line, a row, an entry or an item here: it is named, or it is
 *  "the plan"). Who, then what is under way (or what began last), what has no time, what is next. Something with no
 *  time is never said to be on or not on: they may be on it now (Batch 239: "nothing's under way yet this morning" was
 *  said of a day whose first plan has no time). `count`: how many people `names` holds when it comes as one string. */
export function whereWords(names: string[] | string, w: WhereByPlan, count?: number): string {
  const who = typeof names === "string" ? names : and(names);
  const many = typeof names === "string" ? (count ?? 2) > 1 : names.length > 1;
  // (as the sentence's subject, "the rest of your family (…), with Ken and Larisa" closes its aside with a comma)
  const subject = cap(/, with /.test(who) ? `${who},` : who);
  if (w.nothingToday) return `The plan has nothing today for ${who}.`;
  const said: string[] = [];
  // (round four's second ask: each fact its own sentence, and a plan's name with no quotation marks, so Scout says it
  // in the flow of its own sentence; the name ends its sentence, so a comma inside it never splits one)
  const begun = (i: PlanLine) => `${i.title}. It began at ${clock(i.time)}.${placeNote(i)}`;
  if (w.underWay) said.push(`${subject} ${many ? "are" : "is"} on ${w.underWay.title}. It began at ${clock(w.underWay.time)}${w.underWay.endTime ? ` and runs until ${clock(w.underWay.endTime)}` : ""}.${placeNote(w.underWay)}`);
  else if (w.lastBegun && w.noTime.length) said.push(`For ${who}, the last plan with a time to begin was ${begun(w.lastBegun)}`);
  else if (w.lastBegun) said.push(`Nothing on the plan is under way for ${who}. The last to begin was ${begun(w.lastBegun)}`);
  else if (!w.noTime.length) said.push(`Nothing on today's plan has begun yet for ${who}.`);
  if (w.noTime.length) {
    const they = said.length ? "They" : subject;
    if (w.noTime.length === 1) said.push(`${they} may be out now on ${w.noTime[0].title}. The plan sets no time for it.${placeNote(w.noTime[0])}`);
    else {
      const shown = w.noTime.slice(0, 3), more = w.noTime.length - shown.length;
      const each = shown.map((i, k) => {
        const named = wantsNote(i) ? placeInWords(i.title) : null;
        return ` ${k ? "Another" : "One"} is ${i.title}.${placeSaid(i)}${named ? ` Its own words name the place: ${named}.` : ""}`;
      }).join("");
      // ("no address" once for all of them, then the Maps search for any whose own words name a place)
      const bare = shown.filter(wantsNote);
      const noAddress = !bare.length ? ""
        : bare.length === shown.length && !more ? ` The plan holds no address for ${shown.length === 2 ? "either" : "any"} of them.`
        : bare.length === shown.length ? " The plan holds no address for these."
        : ` The plan holds no address for ${and(bare.map((i) => i.title))}.`;
      const searched = bare.map((i) => placeInWords(i.title)).filter((n): n is string => !!n)
        .map((n) => ` Directions to ${n} are a Maps search for those words.`).join("");
      said.push(`${they} may be out now on one of ${COUNT[w.noTime.length] ?? w.noTime.length} plans. The plan sets no time for them.${each}${more ? ` There ${more === 1 ? "is" : "are"} ${COUNT[more] ?? more} more.` : ""}${noAddress}${searched}`);
    }
  }
  said.push(w.next ? `Next for them is ${w.next.title}. It is set for ${clock(w.next.time)}.${placeNote(w.next)}` : "Nothing else on their plan today has a time.");
  return said.join(" ");
}

/** A group's people as a guide says them aloud (Batch 239): family by family in the trip's order; the asker's own family
 *  as "the rest of your family (…)" when the group holds all of them that are on the trip today, else by name */
export function peopleSaid(names: string[], people: { name: string; family?: number | null }[], asker: string | null, onToday: string[]): string {
  const fam = (n: string) => people.find((p) => firstNameOf(p.name) === firstNameOf(n))?.family ?? null;
  const mine = asker ? fam(asker) : null;
  const order: (number | null)[] = [];
  for (const n of names) { const f = fam(n); if (!order.includes(f)) order.push(f); }
  if (mine !== null && order.includes(mine)) { order.splice(order.indexOf(mine), 1); order.unshift(mine); }
  const said = order.map((f) => {
    const in_ = names.filter((n) => fam(n) === f);
    if (f === null || f !== mine) return and(in_);
    const all = onToday.filter((n) => fam(n) === mine && firstNameOf(n) !== firstNameOf(asker!));
    return all.length && all.every((n) => in_.some((x) => firstNameOf(x) === firstNameOf(n))) ? `the rest of your family (${and(in_)})` : and(in_);
  });
  // (one list of names after "with", never "A, B and C and D and E": three families read as one run of names)
  const named = (fs: (number | null)[]) => fs.flatMap((f) => names.filter((n) => fam(n) === f));
  if (mine !== null && order[0] === mine) return said.length > 1 ? `${said[0]}, with ${and(named(order.slice(1)))}` : said[0];
  return said.length > 1 ? and(named(order)) : said[0] ?? "";
}

export const OTHERS_NOW_HEAD = "Where the others are by the plan right now, worked out by Wander";
export const OTHERS_NOW_TAIL = "Asked where anyone is, give these facts as they are, the people as it names them and a plan's name in the flow of your own sentence. Never work out for yourself what is under way. When directions are a Maps search, the buttons under your answer say so themselves: never say it.";

/** The line for RIGHT NOW: each of the others (everyone on the trip today but the asker; following from home, everyone),
 *  grouped by the lines the plan has them on */
export function othersNowWords(items: PlanLine[], people: { name: string; from: string; to: string; staysTonight: boolean; family?: number | null }[], asker: string | null, today: string, zone: string, nowMin: number): string {
  const groups = new Map<string, { names: string[]; w: WhereByPlan }>();
  const onToday = people.filter((p) => today >= p.from && today <= p.to).map((p) => p.name.trim());
  for (const p of people) {
    if (today < p.from || today > p.to) continue;
    if (asker && firstNameOf(p.name) === firstNameOf(asker)) continue;
    const sorted = homeDay(items, today, zone, p.name, p.from);
    const w = whereByPlan(sorted, p.name, nowMin, { tripZone: zone, staysTonight: p.staysTonight, arrivalUnknown: arrivalHourUnknown(items, p.name, today) });
    const key = w.nothingToday ? "none" : [w.underWay?.id, w.lastBegun?.id, w.next?.id, ...w.noTime.map((i) => i.id)].join("|");
    const g = groups.get(key);
    if (g) g.names.push(p.name.trim());
    else groups.set(key, { names: [p.name.trim()], w });
  }
  if (!groups.size) return "";
  const now = Math.max(0, Math.min(nowMin, 24 * 60 - 1));
  const day = new Date(`${today}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const said = (names: string[]) => (people.some((p) => p.family != null) ? peopleSaid(names, people, asker, onToday) : names);
  return `${OTHERS_NOW_HEAD}, at ${clock(`${Math.floor(now / 60)}:${String(now % 60).padStart(2, "0")}`)} on ${day}: ${[...groups.values()].map((g) => whereWords(said(g.names), g.w, g.names.length)).join(" ")} ${OTHERS_NOW_TAIL}`;
}

/** The same, read from the trip: `asker` null for someone following from home (everyone is said) */
export async function planOthersNowLine(tripId: string, asker: string | null, today: string | null, at: Date): Promise<string> {
  if (!today || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return "";
  const [rows, people, stays, cfg, zone] = await Promise.all([
    prisma.guideItem.findMany({ where: { tripId }, orderBy: [{ date: "asc" }, { time: "asc" }, { sortOrder: "asc" }] }),
    prisma.tripPerson.findMany({ where: { tripId }, select: { name: true, family: true, abroadFrom: true, abroadTo: true }, orderBy: [{ family: "asc" }, { sortOrder: "asc" }] }).catch(() => []),
    prisma.accommodation.findMany({ where: { tripId }, select: { forWhom: true, checkInDate: true, checkOutDate: true } }),
    prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null),
    dayZone(tripId, today),
  ]);
  const items: PlanLine[] = (await withDaySwaps(tripId, rows)).map((i: any) => ({
    id: i.id, date: i.date ? new Date(i.date).toISOString() : null, time: i.time ?? null, endTime: i.endTime ?? null, timeZone: i.timeZone ?? null,
    kind: i.kind, title: i.title, detail: i.detail ?? null, forWhom: i.forWhom ?? null, place: i.place ?? null, source: i.source, sourceRef: i.sourceRef ?? null, sortOrder: typeof i.sortOrder === "number" ? i.sortOrder : undefined,
  }));
  const open = planOpenNightsOf(cfg?.tabMappings);
  // (whether they sleep somewhere tonight, as the asker's own line reads it: a stay for them, or a city with no hotel chosen)
  const sleeps = (name: string, from: string, to: string) => {
    const me = firstNameOf(name);
    return planNightsOf(stays, me, (k) => k >= from && k <= to).has(today) || !!openNightFor(open, me, today);
  };
  return othersNowWords(items, people.map((p) => ({ name: p.name, family: p.family, from: p.abroadFrom, to: p.abroadTo, staysTonight: sleeps(p.name, p.abroadFrom, p.abroadTo) })), asker, today, zone, nowMinutesOn(today, zone, at));
}

/**
 * For the person asking, when the plan has nothing for them today (Batch 243 I, the reader of Batch 242's finding 8:
 * a traveler at 9:00 AM on Dec 24 was told "The plan doesn't say whether your family is on them; Larisa would know" of two
 * lines the plan gives to three people by name, and never heard that her next plan line is the next morning at 10:30).
 * Worked out by Wander, as Home's own card reads it ("Nothing on the plan for you today."): that the plan has nothing for
 * them today, whose today's lines are, and their next plan line on a later day of their own, the first one lived that is
 * not a hotel's check-in or check-out or a to-do, with its day, time, place and the plan's note under it. "" when the plan
 * has a line for them today. `own`: their days on the trip.
 */
export function askerTodayWords(items: PlanLine[], asker: string, today: string, zone: string, own: { from: string | null; to: string | null }): string {
  const day = homeDay(items, today, zone, asker, own.from);
  const w = whereByPlan(day, asker, 0, { tripZone: zone });
  if (!w.nothingToday) return "";
  const words = (k: string) => new Date(`${k}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const aside = (i: PlanLine) => ["checkin", "checkout", "deadline"].includes(i.kind);
  // (who today's lines are for, as the plan names them: a fact of the plan, never something to ask Larisa)
  const theirs = [...new Set(day.filter((i) => !aside(i) && !isFor(i, asker) && i.forWhom).map((i) => i.forWhom!.trim()))];
  // (a check-out or check-in of theirs today is said as the only thing, never hidden under "nothing")
  const hotel = day.filter((i) => isFor(i, asker) && (i.kind === "checkin" || i.kind === "checkout")).map((i) => i.title);
  const out: string[] = [`What the plan has for ${asker} today (${words(today)}), worked out by Wander: ${hotel.length ? `nothing but ${and(hotel)}` : "nothing"}.${theirs.length ? ` Today's plans are for other people, as the plan names them: ${theirs.join("; ")}.` : ""}`];
  const later = [...new Set(items.filter((i) => i.date && ymd(i.date) > today).map((i) => ymd(i.date)))].sort();
  let next: PlanLine | null = null;
  for (const d of later) {
    if (own.to && d > own.to) break;
    next = homeDay(items, d, zone, asker, own.from).find((i) => isFor(i, asker) && !aside(i)) ?? null;
    if (next) break;
  }
  if (next) {
    const note = (next.detail || "").trim();
    out.push(`${asker}'s next plan: ${words(ymd(next.date))}, ${next.time ? clock(next.time) : "no time given"}, ${next.title}${next.place?.trim() ? `, at ${next.place.trim()}` : ""}.${note ? ` The plan's note under it: ${note}` : ""}`);
  } else out.push(`The plan has nothing later for ${asker} on their own days.`);
  out.push("Asked what they are doing today, say this plainly, then that next plan with its day, time and place. Never call it a line.");
  return out.join(" ");
}

/** The same, read from the trip, for the person asking (never someone following from home) */
export async function planAskerTodayLine(tripId: string, asker: string, today: string | null, own: { from: string | null; to: string | null }): Promise<string> {
  if (!today || !/^\d{4}-\d{2}-\d{2}$/.test(today) || !asker.trim()) return "";
  if ((own.from && today < own.from) || (own.to && today > own.to)) return "";
  const [rows, zone] = await Promise.all([
    prisma.guideItem.findMany({ where: { tripId }, orderBy: [{ date: "asc" }, { time: "asc" }, { sortOrder: "asc" }] }),
    dayZone(tripId, today),
  ]);
  const items: PlanLine[] = (await withDaySwaps(tripId, rows)).map((i: any) => ({
    id: i.id, date: i.date ? new Date(i.date).toISOString() : null, time: i.time ?? null, endTime: i.endTime ?? null, timeZone: i.timeZone ?? null,
    kind: i.kind, title: i.title, detail: i.detail ?? null, forWhom: i.forWhom ?? null, place: i.place ?? null, source: i.source, sourceRef: i.sourceRef ?? null, sortOrder: typeof i.sortOrder === "number" ? i.sortOrder : undefined,
  }));
  return askerTodayWords(items.filter((i) => !["stop", "weather", "block"].includes(i.kind)), asker.trim(), today, zone, own);
}
