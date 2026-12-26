/**
 * How a day from Larisa's Guide reads on screen — shared by Home's Today card and the Day screen,
 * so the two never disagree.
 */

import type { GuideItem, Stay } from "./guideData";
import { ZONE_WORDS, zoneWords, ZONE_NAMES_PATTERN, zoneFromWords, dateIn, momentOn } from "./dayZone";
import { isPlanTrip, planSourcesOf, openNightsOf, type OpenNight } from "./planTrip";
import { followingNow } from "./following";
// (the table of clocks' words lives in dayZone.ts: one table, the same on the server)
export { ZONE_WORDS, zoneWords };

export const ymd = (iso: string | null | undefined) => (iso ? iso.slice(0, 10) : "");

/** "08:30" → "8:30 AM" */
export function clock(t: string | null) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
}

const mins = (t: string | null | undefined) => {
  const m = (t || "").match(/^(\d{1,2}):(\d{2})$/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

/** A landing ("Land at Narita (NRT) · United") — the moment a party arrives that day. */
export const isLanding = (i: GuideItem) => i.kind === "flight" && /^Land at/i.test(i.title);

/**
 * The day in the order a traveler lives it: check-outs first (you leave the hotel before the day's
 * plans, whatever the hotel's latest time), then everything with a time, then the rest.
 * A check-in time is only when the room opens ("from 2:00 PM"): it comes after the same people land.
 */
export function sortDay(list: GuideItem[], tripZone: string = "Asia/Tokyo", plan: boolean = isPlanTrip(), wayInOf: string | null = null): GuideItem[] {
  if (plan) return sortPlanDay(list, tripZone, wayInOf);
  const checkouts = list.filter((i) => i.kind === "checkout");
  const rest = list.filter((i) => i.kind !== "checkout");
  const at = (i: GuideItem) => {
    const own = tripClockMinutes(i, tripZone);
    if (i.kind !== "checkin") return own;
    const landed = rest.filter((l) => isLanding(l) && l.time && (!l.forWhom || !i.forWhom || l.forWhom === i.forWhom || l.forWhom === "Everyone"));
    const arrival = Math.max(-1, ...landed.map((l) => mins(l.time) ?? -1));
    return arrival >= own ? arrival + 0.5 : own;
  };
  // Lines with no time are usually the day's own plan ("day 4 - Shibuya…", "Nagoya to Tokyo",
  // "Rikuro Cheesecake") and come before the timed evening; a dinner or a deadline with no time
  // belongs at the end. (Oct 13 used to list the 2:00 PM check-in above the train to Tokyo.)
  const untimed = rest.filter((i) => !i.time);
  return [
    ...checkouts,
    ...untimed.filter((i) => !isEveningLine(i)),
    ...rest.filter((i) => i.time).sort((a, b) => at(a) - at(b)),
    ...untimed.filter(isEveningLine),
  ];
}

/** A line that belongs at the end of a day: a deadline, a dinner, a meal that isn't breakfast, brunch or lunch */
const isEveningLine = (i: GuideItem) => i.kind === "deadline" || /\bdinner\b/i.test(i.title)
  || (i.kind === "meal" && !/\b(lunch|brunch|breakfast)\b/i.test(i.title));

/** On a plan trip, also a line she named for the night ("1pm Tam Vi, Christmas Shopping Night": with no hour of its own
 *  it was folded under "Earlier today" at 6:00 PM with the lunch it follows; Batch 165's fresh walk). Never a hotel line. */
export const isPlanEveningLine = (i: GuideItem) => isEveningLine(i)
  || (i.kind !== "checkin" && i.kind !== "checkout" && /\b(night|evening)\b/i.test(i.title));

/** Do two lines' people overlap? Nobody named, or "Everyone", overlaps anyone; otherwise they share a first name. */
const peopleOverlap = (a: string | null | undefined, b: string | null | undefined): boolean => {
  if (!a || !b || /^everyone$/i.test(a) || /^everyone$/i.test(b)) return true;
  return a.split(/\s*(?:&|,|\band\b)\s*/).some((n) => !!n.trim() && hasName(b, n.trim()));
};
const isRide = (i: GuideItem) => !!i.time && ["flight", "train", "travel"].includes(i.kind);

/**
 * The timed line of its day that the plan puts a check-in with no hour before (Batch 243 A, the reader of Batch 242: Dec
 * 25's plan says "Check in at the Metropole and drop your luggage before this" under the 10:30 AM meeting, and Wander drew
 * the check-in after it, so someone could carry their bags to the meeting). The fact is the plan file's (a stay's
 * `checkInBefore`); the plan tool writes it as the check-in's place in the day's order, its sortOrder just under that
 * line's. Every other check-in with no hour the plan tool numbers after all of its day's timed lines, so this is null for
 * them, as it is for a check-in with an hour, a row that is no check-in, a row not from the plan, or one with no order.
 */
export function checkinBefore(i: GuideItem, day: GuideItem[]): GuideItem | null {
  if (i.kind !== "checkin" || i.time || typeof i.sortOrder !== "number" || !/^plan:stay:/.test(i.sourceRef || "")) return null;
  const at = i.sortOrder;
  const later = day.filter((t) => t !== i && !!t.time && !["checkin", "checkout", "deadline"].includes(t.kind)
    && typeof t.sortOrder === "number" && t.sortOrder > at && ymd(t.date) === ymd(i.date));
  return later.sort((a, b) => a.sortOrder! - b.sortOrder!)[0] ?? null;
}

/**
 * A plan trip's day in the order it is lived (Nov 29 2026). A tour's lines have an order and no clock, so the day part
 * keeps its own order and follows the line that starts the day: the 10:30 meeting, or the landing. The evening (from the
 * first dinner on) is last, and a check-in comes after the last ride of the same people that day, never between two flights.
 */
function sortPlanDay(list: GuideItem[], tripZone: string, wayInOf: string | null = null): GuideItem[] {
  const checkouts = list.filter((i) => i.kind === "checkout");
  const rest = list.filter((i) => i.kind !== "checkout");
  // (a to-do's last day with no time is no part of the day's order: it goes last, and never starts the evening)
  const untimed = rest.filter((i) => !i.time && i.kind !== "deadline");
  const lastDays = rest.filter((i) => !i.time && i.kind === "deadline");
  const tailAt = untimed.findIndex(isPlanEveningLine);
  // (Dec 22 2026, Backroads' app days) An arrival's check-in with no hour is lived before the evening: in the tail it
  // comes first, so Dec 26 reads the 12:00 tour, the check-in, then dinner at your leisure.
  const tailWritten = tailAt < 0 ? [] : untimed.slice(tailAt);
  const tail = [...tailWritten.filter((i) => i.kind === "checkin"), ...tailWritten.filter((i) => i.kind !== "checkin")];
  const dayPart = tailAt < 0 ? untimed : untimed.slice(0, tailAt);
  const clockOf = (i: GuideItem) => tripClockMinutes(i, tripZone);
  const timed = rest.filter((i) => i.time).sort((a, b) => clockOf(a) - clockOf(b));
  // (Dec 22 2026) A to-do that ends with its day (a free cancellation until 11:59 PM: any hour from 11 PM on its own
  // clock, which may be Tokyo's) and after the day's last timed line is no part of the evening either: it follows the
  // evening's lines, before the to-dos with no hour. An earlier hour keeps its place (a 9:00 AM last day still sits
  // before an untimed dinner).
  const lastLineAt = timed.filter((i) => i.kind !== "deadline").reduce((m, i) => Math.max(m, clockOf(i)), -1);
  const lateDeadlines = timed.filter((i) => i.kind === "deadline" && (mins(i.time) ?? 0) >= 23 * 60 && clockOf(i) > lastLineAt);
  const opener = timed.find((i) => i.kind !== "checkin" && i.kind !== "deadline");
  let follow: GuideItem[] = [];
  if (opener && opener.kind === "meeting") follow = dayPart.filter((i) => i.source === opener.source);
  else if (opener && isLanding(opener)) follow = dayPart.filter((i) => peopleOverlap(i.forWhom, opener.forWhom));
  // A check-in goes after the last ride of the same people, when that ride is later than its own hour (or it has no hour)
  // (Batch 243 A) A check-in the plan puts before a timed line is drawn directly above that line, wherever it is drawn
  const before = new Map<GuideItem, GuideItem[]>();
  for (const c of rest.filter((i) => i.kind === "checkin")) {
    const t = checkinBefore(c, list);
    if (t && timed.includes(t)) before.set(t, [...(before.get(t) || []), c]);
  }
  const placedBefore = new Set([...before.values()].flat());
  const after = new Map<GuideItem, GuideItem[]>();
  for (const c of rest.filter((i) => i.kind === "checkin" && !placedBefore.has(i))) {
    const rides = timed.filter((r) => isRide(r) && peopleOverlap(r.forWhom, c.forWhom));
    if (!rides.length) continue;
    const last = rides.reduce((a, b) => (clockOf(b) >= clockOf(a) ? b : a));
    if (c.time && clockOf(last) <= clockOf(c)) continue;
    after.set(last, [...(after.get(last) || []), c]);
  }
  // (Dec 4 2026) A day written by hand gives its lines in order and some of them a time ("1pm Tam Vi, Christmas Shopping
  // Night"). A line with no time follows the timed line written before it; one written before every timed line still
  // opens the day. A tour's lines have no time, so none of them moves.
  const lineOf = (i: GuideItem) => { const m = /^(plan:day:[\d-]+:line:)(\d+)$/.exec(i.sourceRef || ""); return m ? { day: m[1], n: Number(m[2]) } : null; };
  // (Dec 22 2026) An evening line written after the day's last timed line stays in the evening, after the check-in.
  const afterLine = new Map<GuideItem, GuideItem[]>();
  const afterRide = new Set([...after.values()].flat());
  for (const u of untimed) {
    const mine = lineOf(u);
    // (a check-in that follows a ride stays there: it is never also drawn after a line)
    if (!mine || afterRide.has(u)) continue;
    let anchor: GuideItem | null = null, at = 0, later = false;
    for (const t of timed) { const l = lineOf(t); if (l && l.day === mine.day && l.n < mine.n && l.n > at) { anchor = t; at = l.n; } if (l && l.day === mine.day && l.n > mine.n) later = true; }
    if (anchor && !later && isPlanEveningLine(u)) continue;
    if (anchor) afterLine.set(anchor, [...(afterLine.get(anchor) || []), u]);
  }
  const moved = new Set([...[...after.values(), ...afterLine.values()].flat(), ...placedBefore]);
  const placed = (i: GuideItem) => !moved.has(i);
  const followHere = follow.filter(placed);
  // (Batch 169) On a person's OWN first day (`wayInOf`, given only then), the lines that open the day with no hour are
  // lived after the flight that brings them. One person's Dec 23: the aquarium, written first with no hour, sat above
  // the 9:10 AM flight from Seoul, and once the flight's hour came it was folded under "Earlier today", half an hour
  // after landing, with the whole afternoon still ahead. Those who woke in the trip keep the day as written: on the
  // last day the morning's lines are lived before the evening flight. Never a check-in (it follows the last ride).
  const wayIn = wayInOf ? timed.filter((i) => i.kind === "flight" && isFor(i, wayInOf)).slice(-1)[0] : undefined;
  const afterWayIn = wayIn ? dayPart.filter((i) => placed(i) && !follow.includes(i) && i.kind !== "checkin" && isFor(i, wayInOf)) : [];
  const out: GuideItem[] = [...checkouts, ...dayPart.filter((i) => placed(i) && !follow.includes(i) && !afterWayIn.includes(i))];
  // A timed line always brings the lines written after it, wherever it is drawn (after a ride, or at the evening's end):
  // every row the day is given is drawn exactly once. (And the check-in the plan puts before it comes first: Batch 243 A.)
  const emit = (t: GuideItem) => out.push(...(before.get(t) || []), t, ...(afterLine.get(t) || []));
  for (const t of timed.filter((i) => placed(i) && !lateDeadlines.includes(i))) {
    emit(t);
    if (t === opener) out.push(...followHere);
    if (t === wayIn) out.push(...afterWayIn);
    // (a ride that opened the day keeps the lines that follow it directly; its check-ins come after those)
    for (const [ride, cs] of after) if (ride === t) cs.forEach(emit);
  }
  out.push(...tail.filter(placed));
  lateDeadlines.forEach(emit);
  out.push(...lastDays);
  return out;
}

/** "Backroads sets the times." belongs only on a guided day with no timed line (Dec 22 2026: the app's clock times are in
 *  the plan for Dec 25 to Jan 1, and the caption sat above lists that carry them). Some row has no time (not a hotel or a
 *  deadline) and no line of the plan's day has a time; a timed check-in or a row added in Wander is no line. */
export const backroadsSetsTimes = (items: GuideItem[]): boolean =>
  items.some((i) => !i.time && !["checkin", "checkout", "deadline"].includes(i.kind))
  && !items.some((i) => !!i.time && /^plan:day:[\d-]+:line:\d+$/.test(i.sourceRef || ""));

/** Where the evening starts in a plan trip's sorted day (its first dinner with no time), or the day's length with none */
export const planTailIndex = (sorted: GuideItem[]): number => {
  const k = sorted.findIndex((i) => !i.time && i.kind !== "checkout" && isPlanEveningLine(i));
  return k < 0 ? sorted.length : k;
};

/**
 * A line's time as minutes into its date on the trip's clock, for putting a day in order. A time on another clock
 * is converted (round 11: Julie's "12:00 PM California time" take-off — 4:00 AM Wednesday in Japan — was listed
 * above Tuesday's 2:00 PM check-in and 8:00 PM dinner on Japan's Oct 13).
 */
export function tripClockMinutes(i: GuideItem, tripZone: string = "Asia/Tokyo"): number {
  const own = mins(i.time) ?? 0;
  if (!i.timeZone || i.timeZone === tripZone || !i.date) return own;
  const date = ymd(i.date);
  return Math.round((zonedMoment(date, own, i.timeZone).getTime() - zonedMoment(date, 0, tripZone).getTime()) / 60000);
}

/** An appointment that makes a day start (not a hotel's own check-in/out time or a deadline) */
const isAppointment = (i: GuideItem) => !!i.time && !["checkout", "checkin", "deadline"].includes(i.kind);

/**
 * A check-out listed first on a morning with an earlier appointment (Oct 18: check out, then meet
 * Backroads at 8:30). "by 12:00 PM" above "8:30 AM" read as out of order — and as time to spare —
 * so its time column says "Morning" and the card gives the hotel's check-out time.
 */
export function checkoutBeforeFirst(i: GuideItem, day?: GuideItem[]): boolean {
  if (i.kind !== "checkout" || !i.time || !day) return false;
  const own = mins(i.time) ?? 0;
  return day.some((d) => d !== i && isAppointment(d) && (mins(d.time) ?? 0) < own);
}

/**
 * The line you leave by, before the hotel's own check-out time: a train, a flight, a transfer, or meeting Backroads
 * (Oct 18: "check-out due by 12:00 PM" on the morning everyone meets Backroads at 8:30 and leaves Tokyo — day review,
 * Oct 4). Only a leaving line: a morning walk before noon isn't when you must be out.
 */
export function leaveBeforeCheckout(i: GuideItem, day?: GuideItem[]): GuideItem | null {
  if (i.kind !== "checkout" || !i.time || !day) return null;
  const own = mins(i.time) ?? 0;
  return day.filter((d) => d !== i && isAppointment(d) && (mins(d.time) ?? 0) < own
    && (["train", "flight", "travel"].includes(d.kind) || /\bmeet\b[^.]*\bbackroads\b|\bbackroads\b[^.]*\bmeet/i.test(d.title)))
    .sort((a, b) => (mins(a.time) ?? 0) - (mins(b.time) ?? 0))[0] || null;
}

/**
 * A check-in listed after its party's landing (Oct 14: land 3:00 PM, room from 2:00 PM). "from
 * 2:00 PM" under "3:00 PM" read as out of order, so its time column says "After landing".
 */
export function checkinAfterLanding(i: GuideItem, day?: GuideItem[]): boolean {
  if (i.kind !== "checkin" || !i.time || !day) return false;
  const own = mins(i.time) ?? 0;
  return day.some((l) => isLanding(l) && l.time && (mins(l.time) ?? -1) >= own
    && (!l.forWhom || !i.forWhom || l.forWhom === i.forWhom || /^everyone$/i.test(l.forWhom)));
}

/**
 * On a plan trip, a check-in listed after a later ride of the same people (sortPlanDay puts it there): the kind of that
 * ride. Dec 4 2026: Jan 7's Marunouchi check-in read "from 3:00 PM" under the 7:05 PM Kagayaki, as if out of order
 * (fresh look 3, Batch 143). Japan's Guide days keep their own rule (checkinAfterLanding).
 */
export function checkinAfterRide(i: GuideItem, day?: GuideItem[]): "flight" | "train" | "travel" | null {
  if (i.kind !== "checkin" || !i.time || !day || !isPlanTrip()) return null;
  const own = mins(i.time) ?? 0;
  const ride = day.filter((r) => r !== i && isRide(r) && (mins(r.time) ?? -1) > own && peopleOverlap(r.forWhom, i.forWhom))
    .sort((a, b) => (mins(b.time) ?? 0) - (mins(a.time) ?? 0))[0];
  return ride ? (ride.kind as "flight" | "train" | "travel") : null;
}

/** The line to lead with for a day (Home's "Tomorrow", Now's "tomorrow first"): its first
 *  appointment, rather than a check-out listed ahead of it */
export function leadItem(sorted: GuideItem[]): GuideItem | undefined {
  return sorted.find((i) => i.kind !== "checkout" && i.kind !== "deadline" && i.time) || sorted[0];
}

/**
 * The time column: a check-out time is the hotel's deadline ("by 12:00 PM"); a check-in time is
 * when the room opens ("from 2:00 PM"). Neither is an appointment.
 */
/**
 * Lines of her day plan that nobody can be said to own: unlabeled lines while the group is split.
 * Oct 28: "For Larisa & Julie" 10:15–10:35, "For Ken & Andy" MIHO 10:15–12:35 — Maruni Toryo at 10:35 has
 * no name on it, so it is never "next" for anyone (it could be either group's). Nothing is guessed.
 */
export function ownerlessInSplit(items: GuideItem[]): Set<string> {
  const mins = (t: string | null | undefined) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : NaN);
  const out = new Set<string>();
  const byDate = new Map<string, GuideItem[]>();
  for (const b of items) if (b.kind === "block" && b.date) byDate.set(b.date.slice(0, 10), [...(byDate.get(b.date.slice(0, 10)) || []), b]);
  for (const blocks of byDate.values()) {
    const labeled = blocks.filter((b) => b.time && b.forWhom && !/^everyone$/i.test(b.forWhom));
    if (!labeled.length) continue;
    const from = Math.min(...labeled.map((b) => mins(b.time)));
    const to = Math.max(...labeled.map((b) => Math.max(mins(b.time), mins(b.endTime) || 0)));
    for (const b of blocks) {
      if (b.forWhom || !b.time) continue;
      const t = mins(b.time);
      if (t >= from && t < to) out.add(b.id);
    }
  }
  return out;
}

export function timeLabel(i: GuideItem, day?: GuideItem[]) {
  if (!i.time) return "";
  if (i.kind === "checkout") return checkoutBeforeFirst(i, day) ? "Morning" : `by ${clock(i.time)}`;
  if (i.kind === "checkin") {
    if (checkinAfterLanding(i, day)) return "After landing";
    const ride = checkinAfterRide(i, day);
    return ride === "flight" ? "After landing" : ride ? "On arrival" : `from ${clock(i.time)}`;
  }
  // A line of her day plan: her own words for the time when they're short ("~12:30–1:00", "9:15–10:30") —
  // Home cut her ranges to a start time, and the Haruka's range is the very thing her tabs disagree on
  if (i.kind === "block") {
    const t = (i.timeText || "").trim();
    if (t && t.length <= 12 && !/^\d{2}:\d{2}(:00)?$/.test(t)) return t;
    if (/^~/.test(t) || (i.detail || "").includes("Times are Larisa's estimate.")) return `~${clock(i.time)}`;
  }
  return clock(i.time);
}

// ── Who is where ────────────────────────────────────────────────

/** The travelling parties the Guide names on flights and bookings ("Ken & Larisa", "Julie & Andy"). */
export function partiesOf(items: GuideItem[]): string[] {
  const set = new Set<string>();
  for (const i of items) {
    if (!["flight", "checkin", "checkout", "deadline"].includes(i.kind) || !i.forWhom) continue;
    if (/^everyone$/i.test(i.forWhom)) continue;
    set.add(i.forWhom);
  }
  return Array.from(set);
}

// A person's first name, as her Guide writes people ("Julie & Andy") — accounts can carry an initial ("Julie D.", "Andy B")
export const firstNameOf = (name: string) => name.trim().split(/\s+/)[0].toLowerCase();
/** Is this the same person — "Andy" and "Andy B" are (Oct 10: the real accounts have initials; her Guide doesn't) */
export const samePerson = (a: string | null | undefined, b: string | null | undefined) =>
  !!a && !!b && (a.trim().toLowerCase() === b.trim().toLowerCase() || firstNameOf(a) === firstNameOf(b));

const hasName = (party: string | null | undefined, name: string | null | undefined) => {
  if (!party || !name) return false;
  const p = party.toLowerCase();
  const said = (n: string) => new RegExp(`(^|[^a-z])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(p);
  const full = name.trim().toLowerCase();
  // (the whole name, or else the first name: "Julie D." is the Julie of "Julie & Andy" — Oct 10, her and Andy's own
  // lines read as someone else's: "For Julie & Andy", no "You leave in 3 days" card, their to-dos not theirs)
  const first = firstNameOf(full);
  return said(full) || (first !== full && first.length >= 2 && said(first));
};

/** The party this person travels with ("Julie" → "Julie & Andy"), when the Guide says. */
export function partyOf(items: GuideItem[], name: string | null | undefined): string | null {
  return partiesOf(items).find((p) => hasName(p, name)) || null;
}

/** Is this line about this person (or everyone, or nobody in particular)? */
export function isFor(i: { forWhom?: string | null }, name: string | null | undefined): boolean {
  if (!i.forWhom || /^everyone$/i.test(i.forWhom) || !name) return true;
  return hasName(i.forWhom, name);
}

/** The first and last day a party is on the trip: its first flight or check-in, and its flight home. */
function partySpan(items: GuideItem[], party: string) {
  const departures = items.filter((i) => i.kind === "flight" && !isLanding(i) && i.date && (i.forWhom === party || /^everyone$/i.test(i.forWhom || "") || hasName(i.forWhom, party.split(/\s*&\s*/)[0])));
  const own = items.filter((i) => i.date && i.forWhom === party && ["flight", "checkin"].includes(i.kind));
  const dates = [...own, ...departures.filter((d) => d.forWhom === party)].map((i) => ymd(i.date)).sort();
  const allDepartures = departures.map((i) => ymd(i.date)).sort();
  return { start: dates[0] || null, end: allDepartures.length >= 2 ? allDepartures[allDepartures.length - 1] : null };
}

/** The people on the trip on a day, by the plan's own parties and their spans (partySpan): every name of a party whose
 *  first day has come and whose last has not passed (Batch 232r PART TWO: "Yours ·" with all of them reads "Everyone") */
export function peopleOn(date: string, items: GuideItem[]): string[] {
  const names = partiesOf(items).filter((p) => { const s = partySpan(items, p); return (!s.start || s.start <= date) && (!s.end || date <= s.end); })
    .flatMap((p) => p.split(/\s*(?:,|&|\band\b)\s*/).map((n) => n.trim()).filter(Boolean));
  return [...new Set(names)];
}

export interface NightStay { stay: Stay; who: string | null }
/** `open`: not a flight. The plan has these people in a city that night with no hotel chosen yet (Dec 4 2026). */
export interface NightAway { who: string; text: string; open?: boolean }
export interface Night { stays: NightStay[]; away: NightAway[] }

const AIRPORTS: Record<string, string> = { NRT: "Narita", KIX: "Kansai", HND: "Haneda", SFO: "San Francisco", ITM: "Itami", LAX: "Los Angeles",
  ICN: "Seoul Incheon", HAN: "Hanoi", BKK: "Bangkok", SAI: "Siem Reap", HUI: "Hué", DAD: "Da Nang" };
function landingWords(l: GuideItem, tripZone: string): string {
  const code = (l.title.match(/\b([A-Z]{3})\b/) || [])[1];
  const where = code ? AIRPORTS[code] || code : "the airport";
  const day = new Date(`${ymd(l.date)}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
  // After its time, by the schedule (round 11)
  const past = !!l.date && !!l.time && Date.now() >= zonedMoment(ymd(l.date), mins(l.time) ?? 0, l.timeZone || tripZone).getTime();
  return `${past ? "was due at" : "lands at"} ${where}${l.time ? ` ${clock(l.time)}` : ""} ${day}`;
}

/**
 * Where everyone sleeps on a date, by the Guide: each stay labelled with the people actually there
 * that night (a booking for "Everyone" starts only when each couple's own booking does), and
 * anyone on an overnight flight ("Julie & Andy: on the flight — lands at Narita 3:00 PM Wed").
 */
/** phoneClock: the date is the phone's own (Home's "Tonight"), not a Japan date (a day screen). */
/** The service a flight's title names ("JL034 · Bangkok (BKK) → Tokyo (HND)" → "JL034"), or "" */
export const flightService = (title: string) => (title.includes(" · ") ? title.split(" · ")[0].trim() : "");
/** The service a landing's title ends with ("Land at Tokyo Haneda (HND), Terminal 3 · JL034" → "JL034"), or "" */
export const landingService = (title: string) => (title.includes(" · ") ? title.split(" · ").pop()!.trim() : "");

/**
 * The landing that belongs to a flight leaving on `date`, for a plan trip (S3 fix 2): a flight is in the air overnight only
 * when its OWN landing line is dated tomorrow, paired by service. A landing title with no service is paired only when
 * exactly one flight for that party leaves that date (never a guess). Null when the flight has no landing of its own.
 */
export function overnightLanding(f: GuideItem, items: GuideItem[], date: string, tomorrow: string): GuideItem | null {
  const lands = items.filter((l) => isLanding(l) && ymd(l.date) === tomorrow && (l.forWhom || "") === (f.forWhom || ""));
  const svc = flightService(f.title);
  if (svc) { const own = lands.find((l) => landingService(l.title) === svc); if (own) return own; }
  const bare = lands.filter((l) => !landingService(l.title));
  const leaving = items.filter((x) => x.kind === "flight" && !isLanding(x) && ymd(x.date) === date && (x.forWhom || "") === (f.forWhom || ""));
  return bare.length && leaving.length === 1 ? bare[0] : null;
}

export function nightOf(date: string, stays: Stay[], items: GuideItem[], tripZone: string = "Asia/Tokyo", phoneClock = false, plan: boolean = isPlanTrip(), open: OpenNight[] = plan ? openNightsOf() : []): Night {
  const parties = partiesOf(items);
  const spans = new Map(parties.map((p) => [p, partySpan(items, p)]));
  const onTrip = (p: string) => {
    const s = spans.get(p)!;
    return (!s.start || s.start <= date) && (!s.end || date < s.end);
  };
  const next = new Date(`${date}T00:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const tomorrow = next.toISOString().slice(0, 10);

  // Parties in the air tonight: a departure today and their landing tomorrow
  const away: NightAway[] = [];
  const flying = new Set<string>();
  for (const f of items) {
    if (f.kind !== "flight" || isLanding(f) || ymd(f.date) !== date) continue;
    const land = plan ? overnightLanding(f, items, date, tomorrow) : items.find((l) => isLanding(l) && ymd(l.date) === tomorrow && (l.forWhom || "") === (f.forWhom || ""));
    if (!land) continue;
    const who = f.forWhom && !/^everyone$/i.test(f.forWhom) ? f.forWhom : "Everyone";
    flying.add(who);
    // Taking off from another zone: when, in the trip's time (round 9: "Flying overnight" on Japan's Oct 13
    // blurred that they leave home at 4:00 AM Japan time); otherwise "Flying overnight"
    // A phone still where the flight leaves from already shows the take-off on its own clock: tonight is the
    // plane, and the landing in both clocks (round 11: Julie's Home on the morning she flew said "Next · 12:00 PM
    // California time" and then "Tonight · Take off Wed 4:00 AM Japan time" — two take-off times, one flight)
    // (Home only: on a day screen the date is Japan's, and its night is still one at home — round 11)
    const atOrigin = phoneClock && !!f.timeZone && f.timeZone !== tripZone && phoneZone() === f.timeZone;
    if (atOrigin && land.time) {
      const lands = zonedMoment(ymd(land.date), mins(land.time) ?? 0, land.timeZone || tripZone);
      const yours = lands.toLocaleString("en-US", { timeZone: f.timeZone!, weekday: "short", hour: "numeric", minute: "2-digit" }).replace(",", "");
      away.push({ who, text: `On the plane — ${landingWords(land, tripZone)} ${zoneWords(land.timeZone || tripZone)} (${yours} your time)` });
      continue;
    }
    // On a day screen, a phone on the flight's own clock already has the take-off on the flight's line: tonight is the
    // plane and the landing (re-audit 2: Julie's Oct 13 said "12:00 PM California time" and "Take off Wed 4:00 AM Japan time")
    if (!phoneClock && !!f.timeZone && f.timeZone !== tripZone && phoneZone() === f.timeZone) {
      away.push({ who, text: `On the plane overnight — ${landingWords(land, tripZone)}${land.time ? ` ${zoneWords(land.timeZone || tripZone)}` : ""}` });
      continue;
    }
    // (after that time, by the schedule — round 11: still "Take off …" below a card saying "Take-off was due …")
    // The landing's time is on the LANDING's clock: its zone words follow it when that isn't the trip's. When neither the
    // take-off's clock nor the landing's is the trip's, the take-off is said on its own clock, not converted.
    const landZone = land.timeZone || tripZone;
    const neither = !!f.time && !!f.timeZone && f.timeZone !== tripZone && landZone !== tripZone;
    const dueWord = f.time && f.timeZone && Date.now() >= zonedMoment(ymd(f.date), mins(f.time) ?? 0, f.timeZone).getTime() ? "Take-off was due" : "Take off";
    const takeOff = neither
      ? `${dueWord} ${new Date(`${ymd(f.date)}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })} ${clock(f.time!)} ${zoneWords(f.timeZone!)}`
      : f.time && f.timeZone && f.timeZone !== tripZone
        ? `${dueWord} ${zonedMoment(ymd(f.date), mins(f.time) ?? 0, f.timeZone).toLocaleString("en-US", { timeZone: tripZone, weekday: "short", hour: "numeric", minute: "2-digit" })} ${zoneWords(tripZone)}`
        : "Flying overnight";
    away.push({ who, text: `${takeOff} — ${landingWords(land, tripZone)}${land.time && landZone !== tripZone ? ` ${zoneWords(landZone)}` : ""}` });
  }
  // (Dec 4 2026: a night the plan has people in a city with no hotel chosen yet. Said for them beside the bookings, which
  // stay as booked: no stay is made up, so nothing looks for a photo or a map of a hotel that does not exist.)
  if (plan) for (const o of open) if (o.from <= date && date < o.to) away.push({ who: o.who, text: `${o.city}, hotel not chosen yet`, open: true });

  const base = stays.filter((s) => s.checkInDate && s.checkOutDate && ymd(s.checkInDate) <= date && date < ymd(s.checkOutDate));
  const nightStays: NightStay[] = [];
  for (const s of base) {
    // Nov 29 2026: on a plan trip the plan says who sleeps where, "Everyone" included; Japan keeps the narrowing below
    if (s.forWhom && (plan || !/^everyone$/i.test(s.forWhom))) { nightStays.push({ stay: s, who: s.forWhom }); continue; }
    if (parties.length === 0) { nightStays.push({ stay: s, who: s.forWhom || null }); continue; }
    // Who is here tonight: on the trip, not in the air, and — where they have their own booking at this
    // hotel — past their own check-in date
    const here = parties.filter((p) => {
      if (!onTrip(p) || flying.has(p)) return false;
      const ownIn = items.find((i) => i.kind === "checkin" && i.forWhom === p && ymd(i.date) >= ymd(s.checkInDate) && ymd(i.date) < ymd(s.checkOutDate) && sharesWord(i.title, s.name));
      return !ownIn || ymd(ownIn.date) <= date;
    });
    if (here.length === 0) continue;
    nightStays.push({ stay: s, who: here.length === parties.length ? (s.forWhom || null) : here.join(" and ") });
  }
  return { stays: nightStays, away };
}

function sharesWord(a: string, b: string) {
  const words = (s: string) => s.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !["hotel", "check"].includes(w));
  const bw = new Set(words(b));
  return words(a).some((w) => bw.has(w));
}

/** Does a night hold two places for the same people? Two bookings for the same people, as before; or (Dec 4 2026) a city
 *  with no hotel chosen yet beside a booking that still covers that night for one of its people. Two rooms for two
 *  families, or a night on the plane beside a booking, are not. With a name, the open night must be that person's: the
 *  four, who land in Hanoi that day, are not told their night is still being worked out because two others are away. */
export function moreThanOnePlace(night: Night, me?: string | null): boolean {
  if (night.stays.length > 1 && new Set(night.stays.map((s) => s.who || "all")).size < night.stays.length) return true;
  const everyone = (w: string | null) => !w || /^everyone$/i.test(w.trim());
  return night.away.some((a) => a.open && (me === undefined || isFor({ forWhom: a.who }, me)) && night.stays.some((s) => everyone(s.who) || everyone(a.who) || a.who.split(/\s*(?:&|,|\band\b)\s*/i).some((n) => hasName(s.who, n))));
}

/** Around a night with no hotel chosen, where a person's day starts (Dec 4 2026). The day screen's "Hanoi → Hoi An" comes
 *  from the hotel checked out of that day; a city with no hotel has no check-out, and a booking kept in the city they
 *  left would put the arrow on the wrong day. So when tonight or last night is theirs and open, the day before's city
 *  decides: its name when it differs (the arrow), null when it is the same city (no arrow). Undefined: neither night is
 *  open for them, and the check-out rule decides as before. */
export function openNightFrom(mineTonight: Night, mineLastNight: Night, cityBefore: string | null, cityToday: string): string | null | undefined {
  const open = (n: Night) => n.away.some((a) => a.open);
  if (!open(mineTonight) && !open(mineLastNight)) return undefined;
  return cityBefore && cityToday && cityBefore !== cityToday ? cityBefore : null;
}

/** One person's day in towns: "Ho Chi Minh City → Hanoi" on a day they leave one and reach another, else the city's
 *  name. One rule for Home's band and the day's (Batch 165: Dec 20 read "Hanoi" in large letters over a morning in
 *  Saigon, on both). The town left is the one whose hotel they check out of that day (on Wander's own plan, the one they
 *  slept in); around a night with no hotel chosen, the day before's town (openNightFrom). */
export function routeOfDay(date: string, me: string | null | undefined, cityName: string, stays: Stay[], items: GuideItem[],
  days: { date: string; cityId?: string | null; city?: { name: string } | null }[], cities: { id: string; name: string }[], tripZone: string, plan: boolean): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  const dayBefore = d.toISOString().slice(0, 10);
  const mineLastNight = myNight(nightOf(dayBefore, stays, items, tripZone), me);
  const before = days.find((x) => ymd(x.date) === dayBefore);
  const cityBefore = before?.city?.name ?? cities.find((c) => c.id === before?.cityId)?.name ?? null;
  const movedFrom = plan ? openNightFrom(myNight(nightOf(date, stays, items, tripZone), me), mineLastNight, cityBefore, cityName) : undefined;
  if (movedFrom !== undefined) return movedFrom ? `${movedFrom} → ${cityName}` : cityName;
  const leaving = stays.filter((s) => ymd(s.checkOutDate) === date);
  const left = plan ? leaving.filter((s) => mineLastNight.stays.some((x) => x.stay.id === s.id)) : leaving;
  const fromCity = left[0] ? cities.find((c) => c.id === left[0].cityId)?.name : null;
  return fromCity && cityName && fromCity !== cityName ? `${fromCity} → ${cityName}` : cityName;
}

/** Do they sleep in a bed tonight (so an evening's untimed lines are behind them)? A stay, or a city with no hotel chosen
 *  yet; never a night in the air. With no open night this is the rule as it was: a stay and no one away. */
export function sleepsSomewhere(night: Night): boolean {
  return (night.stays.length > 0 || night.away.some((a) => a.open)) && !night.away.some((a) => !a.open);
}

/** Tonight for one person: their own stay(s) and whether they're in the air. */
export function myNight(night: Night, name: string | null | undefined): Night {
  return {
    stays: night.stays.filter((s) => isFor({ forWhom: s.who }, name)),
    away: night.away.filter((a) => isFor({ forWhom: a.who }, name)),
  };
}

// ── Deadlines, in the trip's own time ──────────────────────────────

/** Minutes between UTC and a time zone at a moment (Tokyo: +540). */
function zoneOffsetMinutes(zone: string, at: Date) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"));
  return Math.round((asUtc - at.getTime()) / 60000);
}

/** The moment a local date and time in a zone happens ("2026-10-12", 23:59, Tokyo → a Date). */
export function zonedMoment(date: string, minutes: number, zone: string): Date {
  const guess = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)), 0, minutes));
  return new Date(guess.getTime() - zoneOffsetMinutes(zone, guess) * 60000);
}

/**
 * "Today" for this person: the phone's own date at home, and from their scheduled landing abroad until their flight
 * home takes off, the date on the clock of where the plan has them: the zone of their latest landing (Oct 10 audit: at
 * 3:30 PM in Japan on Oct 14, half an hour after Julie's landing, a phone still on California time said "Your flight
 * should be in the air … You should be on your way" — its date was still Oct 13). On a trip through several zones each
 * landing moves them (Seoul, then Hanoi): at 6 PM Korea time on Dec 15, after the Seoul landing, it is Dec 15; at 12:30 AM
 * Jan 3 Japan time, after the Tokyo landing, it is Jan 3, though Vietnam's date is still Jan 2. By the schedule only;
 * unknown landing → the phone's date. A landing with no zone of its own is on the trip's zone, as before.
 */
export function travelerToday(items: GuideItem[], me: string | null | undefined, tripZone: string, phoneDay: string, now = new Date()): string {
  const party = partyOf(items, me);
  if (!party) return phoneDay;
  const mine = items.filter((i) => i.kind === "flight" && i.date && i.time && (i.forWhom === party || isFor(i, me)));
  type Arrival = { at: Date; zone: string };
  const arrivals: Arrival[] = [
    ...mine.filter((i) => isLanding(i)).map((i) => { const zone = i.timeZone || tripZone; return { at: zonedMoment(ymd(i.date), hm(i.time!), zone), zone }; }),
    // (a flight's own "Lands at Narita (NRT) Wed, Oct 14, 3:00 PM Japan time" — landings away from home only, not the one home)
    ...mine.filter((i) => !isLanding(i)).map((i): Arrival | null => {
      const l = scheduledLandingAt(i.detail, ymd(i.date).slice(0, 4), ymd(i.date));
      return l && l.zone !== "America/Los_Angeles" ? l : null;
    }).filter((a): a is Arrival => !!a),
  ].filter((a) => !isNaN(a.at.getTime())).sort((a, b) => a.at.getTime() - b.at.getTime());
  const departures = mine.filter((i) => !isLanding(i)).map((i) => zonedMoment(ymd(i.date), hm(i.time!), i.timeZone || tripZone)).sort((a, b) => a.getTime() - b.getTime());
  const landed = arrivals[0];
  // (the flight home: their last departure, after landing)
  const home = departures.filter((d) => !landed || d.getTime() > landed.at.getTime()).pop();
  if (!landed || now.getTime() < landed.at.getTime() || (home && now.getTime() >= home.getTime())) return phoneDay;
  // (where the plan has them now: the zone of their latest landing)
  const here = arrivals.filter((a) => a.at.getTime() <= now.getTime()).pop()!;
  return dateIn(here.zone, now);
}

/** When a flight lands by its schedule, and on whose clock, from its "Lands at San Francisco (SFO) Thu, Oct 29, 12:30 PM
 *  California time" line (or Korea, Vietnam, Cambodia, Thailand, Japan time); null when it doesn't say. `leftOn` is the
 *  date it took off: a landing in an earlier month than that is next year's. */
export function scheduledLandingAt(detail: string | null | undefined, year: string, leftOn?: string): { at: Date; zone: string } | null {
  const m = (detail || "").match(new RegExp(`Lands at [^\\n|]*?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\\w* (\\d{1,2}), (\\d{1,2}):(\\d{2}) ?([AP]M) (${ZONE_NAMES_PATTERN}) time`, "i"));
  if (!m) return null;
  const zone = zoneFromWords(m[6]);
  if (!zone) return null;
  const month = "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(m[1].slice(0, 3)) / 3 + 1;
  const h = (Number(m[3]) % 12) + (/p/i.test(m[5]) ? 12 : 0);
  const y = leftOn && month < Number(leftOn.slice(5, 7)) ? String(Number(year) + 1) : year;
  return { at: zonedMoment(`${y}-${String(month).padStart(2, "0")}-${m[2].padStart(2, "0")}`, h * 60 + Number(m[4]), zone), zone };
}

/** When a flight lands by its schedule (see scheduledLandingAt); one rule for Home and Now — they disagreed after landing
 *  (testers t4, k1) */
export function scheduledLanding(detail: string | null | undefined, year: string): Date | null {
  return scheduledLandingAt(detail, year)?.at ?? null;
}

/** A flight's "Lands at …" words as they are shown: the airport, a dot, then the day and time ("…Terminal 3 Fri, Dec 18,
 *  12:45 PM" ran together; Batch 204). The stored words, which every reader above parses, are never changed. */
export function landsLine(words: string): string {
  return words.replace(/^(Lands at .+?) ((?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)[a-z]*, )/, "$1 · $2");
}

/** A flight's title where there is one line for it (the Now button, Home's Tomorrow): its number and towns, without the
 *  airport codes and terminals its own card gives (Batch 204: the button cut "…→ Ho Chi Minh City…" with an ellipsis) */
export function briefFlight(title: string): string {
  return /→/.test(title) ? title.replace(/\s*\([A-Z]{3}\)/g, "").replace(/,\s*Terminal\s*\w+/gi, "") : title;
}

/** Words the plan wrote about the planner's own sheet or notes, said to the planner as "your sheet" (Batch 204: "as
 *  Larisa's sheet still shows" on Larisa's phone). Only these two nouns; never the second of two names. */
export function ownSheetWords(text: string, me: string | null | undefined): string {
  const name = (me || "").trim();
  if (!name) return text;
  const safe = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return text.replace(new RegExp(`(?<!(?:and|&) )\\b${safe}'s (sheet|notes|notebook)\\b`, "g"),
    (_m, what: string, at: number, whole: string) => `${at === 0 || /[.!?]\s+$/.test(whole.slice(0, at)) ? "Your" : "your"} ${what}`);
}

/**
 * Right now, as minutes into `date` on `zone`'s clock — the same scale as her Guide's times for that date.
 * Below 0 before the date starts there, past 1440 once it's over. On a phone in that zone on that date it is
 * simply the phone's clock (round 11: Julie's phone at 1:00 AM in California read Japan's 3:00 PM landing as
 * "Next · in 14 hr" — it had been due two hours earlier).
 */
export function nowMinutesOn(date: string, zone: string, at: Date = new Date()): number {
  return Math.floor((at.getTime() - zonedMoment(date, 0, zone).getTime()) / 60000);
}

/**
 * Where a landing's flight stands right now, by its schedule only — Wander can't see the real flight (round 8:
 * at 9 AM Ken had to work out from "Takes off … Tue, Oct 13, 12:00 PM California time" that Julie & Andy were
 * in the air, and at 6 PM Home had dropped the landing altogether). Null when there's nothing to add.
 */
export function landingStatus(landing: GuideItem, items: GuideItem[], tripZone: string, at: Date = new Date()): string | null {
  if (!isLanding(landing) || !landing.date || !landing.time) return null;
  const airport = landing.title.replace(/^Land at /i, "").split(" · ")[0];
  const flight = items.find((f) => f.kind === "flight" && !isLanding(f) && f.date && f.time && f.forWhom === landing.forWhom
    && (f.detail || "").includes(`Lands at ${airport}`));
  const lands = zonedMoment(ymd(landing.date), mins(landing.time) ?? 0, landing.timeZone || tripZone);
  const departs = flight ? zonedMoment(ymd(flight.date), mins(flight.time) ?? 0, flight.timeZone || tripZone) : null;
  const zoneWord = zoneWords(tripZone);
  // (the landing's own time is on the landing's own clock: a Seoul landing on a Vietnam trip reads "Korea time")
  const landsZoneWord = zoneWords(landing.timeZone || tripZone);
  const here = (d: Date) => d.toLocaleString("en-US", { timeZone: tripZone, weekday: "short", hour: "numeric", minute: "2-digit" });
  // One line says the take-off (round 8: the card said "Takes off …" twice, in two zones, and read as two flights)
  const origin = flight ? (flight.title.split(" · ").slice(1).join(" · ").split(" → ")[0] || "").trim() : "";
  const from = origin ? ` from ${origin}` : "";
  // The landing time on a phone still on home time names its clock, and adds the phone's (round 11: at 1:00 AM in
  // California, "Was due to land at 3:00 PM" could be read as 3:00 PM California time, still ahead)
  // (not when the phone is on the landing's own clock, a clock that isn't the trip's: Seoul's landing, read in Seoul)
  const sameClock = !!landing.timeZone && landing.timeZone !== tripZone && phoneOnClock(landing.timeZone, lands);
  const landsAt = phoneIsElsewhere(tripZone)
    ? `${clock(landing.time)} ${landsZoneWord}${sameClock ? "" : ` (${lands.toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" }).replace(",", "")} your time)`}`
    : clock(landing.time);
  // (the row above says the landing's time already: the line under it never says that time again, only a different one,
  // the phone's own clock; Batch 241 round three, the lead: "11:05 PM · You land at …" over "Due to land at 11:05 PM")
  const sameTime = landsAt === clock(landing.time);
  if (departs && at < departs) {
    // Taking off in another zone: its own time, and the trip's ("Tue, Oct 13" reads as yesterday on a Wednesday phone)
    if (!flight!.timeZone || flight!.timeZone === tripZone) return null;
    const theirs = departs.toLocaleString("en-US", { timeZone: flight!.timeZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
    return `Takes off${from} ${theirs} ${zoneWords(flight!.timeZone)} — that's ${here(departs)} ${zoneWord}`.replace(/\s+—/, " —");
  }
  if (at < lands) {
    // In the air, what matters is the landing — the take-off is on its flight's own line (Oct 10 re-audit: Julie's Next
    // read "Take-off was due at 12:00 PM California time" and below it "take-off … was Wed 4:00 AM Japan time", one
    // take-off said two ways; round 8: "due to take off … 4:00 AM" at 9 AM read as if take-off were still ahead)
    return departs
      ? (sameTime ? "Should be in the air now, by the schedule" : `Should be in the air now, by the schedule — due to land at ${landsAt}`)
      : (sameTime ? null : `Due to land at ${landsAt}`);
  }
  if (at.getTime() < lands.getTime() + 12 * 3600_000) return sameTime ? "A delay wouldn't show here" : `Was due to land at ${landsAt}; a delay wouldn't show here`;
  return null;
}

/** A landing, said as who lands ("Julie & Andy land at Narita (NRT) · United", "You land at …") — the stored
 * "Land at …" read as an instruction to whoever was looking (round 8). Other lines are returned as they are. */
export function landingTitle(i: GuideItem, me: string | null | undefined, title: string = i.title, tripZone: string = "Asia/Tokyo"): string {
  if (!isLanding(i)) return title;
  const rest = title.replace(/^Land at /i, "");
  // Past its time, by the schedule (round 11: "You land at Narita" two hours after the landing was due)
  const past = !!i.date && !!i.time && Date.now() >= zonedMoment(ymd(i.date), mins(i.time) ?? 0, i.timeZone || tripZone).getTime();
  if (!i.forWhom || /^everyone$/i.test(i.forWhom)) return `${past ? "Landing was due" : "Landing"} at ${rest}`;
  // (someone following from home reads the screens of the person they follow: the names, never "You")
  const you = !!me && hasName(i.forWhom, me) && !followingNow();
  const who = you ? "You" : i.forWhom;
  return `${who} ${landVerb(who, past)} at ${rest}`;
}

/** The verb after whoever lands: one named person "lands" and "was due to land"; several, "You" and "They" "land" and
 * "were due to land" (Batch 215c, Dec 19 2026: a traveler's own landing row read "<name> land at …" on everyone else's
 * phones; Batch 215d: the landing card a follower reads, by the same rule) */
export function landVerb(who: string, past = false): string {
  const one = !/^(you|they)$/i.test(who.trim()) && who.split(/\s*(?:&|,|\band\b)\s*/i).filter((n) => !!n.trim()).length === 1;
  return past ? (one ? "was due to land" : "were due to land") : one ? "lands" : "land";
}

const withoutTerminal = (a: string) => a.replace(/,\s*Terminal\s*\w+\s*$/i, "").trim().toLowerCase();
/** Where a landing line lands ("Land at Seoul Incheon (ICN) · DL 7861" → "Seoul Incheon (ICN)") */
export const landedAt = (land: GuideItem): string => land.title.replace(/^Land at /i, "").split(" · ")[0];
/** A flight line's from and to ("DL 7807 · Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)"); null when it doesn't name both */
export function flightRoute(f: GuideItem): { from: string; to: string } | null {
  const [from, to] = f.title.split(" · ").slice(1).join(" · ").split(" → ").map((s) => s.trim());
  return from && to ? { from, to } : null;
}
/**
 * A landing row's take-off row is among these flights (Batch 215c; shared with firstFlightFromAfar in Batch 215d). The
 * plan holds a leg with a landing time and no take-off time as one row at its landing: that row, with no take-off row,
 * is the whole flight. Its take-off row: the same flight number, or the same airport by its route or its "Lands at …"
 * words; leaving that day or up to two days before. `takeOffs`: the person's own take-off rows.
 */
export function landingHasTakeOff(land: GuideItem, takeOffs: GuideItem[]): boolean {
  const code = (airport: string) => (airport.match(/\(([A-Z]{3})\)/) || [])[1] || withoutTerminal(airport);
  const at = landedAt(land), svc = landingService(land.title), day = ymd(land.date);
  return takeOffs.some((f) => {
    const d = ymd(f.date);
    if (d && (d > day || Date.parse(day) - Date.parse(d) > 2 * 24 * 3600_000)) return false;
    // (a line with no flight number before its route: "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)")
    const bare = f.title.split(" → ");
    const to = flightRoute(f)?.to ?? (bare.length === 2 ? bare[1].trim() : undefined);
    return (!!svc && flightService(f.title) === svc) || (!!to && code(to) === code(at)) || (f.detail || "").includes(`Lands at ${at}`);
  });
}
/**
 * A change of planes (S3 fix 1): the flights for this person that leave the airport they just landed at, later the same
 * date by the clock (each line carries its own zone). The first, then the next from where it goes, and so on. Empty when
 * there is none. Terminal tails ("Tokyo Haneda (HND), Terminal 3") and case are ignored.
 */
export function connectionsAfter(land: GuideItem, items: GuideItem[], me: string | null | undefined, tripZone: string): GuideItem[] {
  const out: GuideItem[] = [];
  const date = ymd(land.date);
  const moment = (i: GuideItem) => zonedMoment(date, mins(i.time) ?? 0, i.timeZone || tripZone).getTime();
  let at = land.time ? moment(land) : NaN;
  let here = withoutTerminal(landedAt(land));
  for (let k = 0; k < 5; k++) {
    const next = items
      .filter((f) => f.kind === "flight" && !isLanding(f) && ymd(f.date) === date && !!f.time && isFor(f, me) && !out.includes(f) && flightRoute(f) && withoutTerminal(flightRoute(f)!.from) === here && moment(f) > at)
      .sort((a, b) => moment(a) - moment(b))[0];
    if (!next) break;
    out.push(next);
    at = moment(next);
    here = withoutTerminal(flightRoute(next)!.to);
  }
  return out;
}
/** Does this flight land the day it leaves? False when a landing line for its service sits on a later date */
export const landsSameDay = (f: GuideItem, items: GuideItem[]): boolean => {
  const svc = flightService(f.title);
  return !svc || !items.some((l) => isLanding(l) && landingService(l.title) === svc && ymd(l.date) > ymd(f.date));
};

/**
 * A landing day with a change of planes (a plan trip's Dec 15: land at Seoul 5:40 PM Korea time, on to Hanoi at 6:45 PM,
 * there at 9:45 PM Vietnam time). The last flight of the change: where it goes, whether it has left by its schedule, and
 * when it lands, from its own "Lands at …" words (null when it doesn't say, or lands on a later date, where that day has
 * its own landing line). Null with no change of planes. Dec 1 2026: at 8 PM Vietnam time, in the air to Hanoi, Home
 * said "Getting from Seoul Incheon to" the Hanoi hotel, and Next's way to the hotel was cut off three hours after Seoul.
 */
export function finalArrival(land: GuideItem, items: GuideItem[], me: string | null | undefined, tripZone: string, now: Date = new Date()):
  { chain: GuideItem[]; last: GuideItem; airport: string; sameDay: boolean; left: boolean; lands: { at: Date; zone: string } | null } | null {
  const chain = connectionsAfter(land, items, me, tripZone);
  const last = chain[chain.length - 1];
  if (!last) return null;
  const date = ymd(last.date);
  const sameDay = landsSameDay(last, items);
  return {
    chain, last, sameDay,
    airport: flightRoute(last)!.to.replace(/,\s*Terminal\s*\w+\s*$/i, ""),
    left: now.getTime() >= zonedMoment(date, mins(last.time) ?? 0, last.timeZone || tripZone).getTime(),
    lands: sameDay ? scheduledLandingAt(last.detail, date.slice(0, 4), date) : null,
  };
}

/**
 * Who flies a flight sold under another airline's number, from its line's words ("DL 7807, operated by Korean Air as
 * KE 447"; her sheet's "(operated by Korean Air)"), and the number they fly it under when the line gives one: the
 * number on the airport's boards, the boarding pass and an arrival declaration. Null when the line names no one
 * (Batch 199, Dec 14 2026: Ken's Vietnam declaration said KE0447 and Wander's card for the officer said only DL 7807).
 */
export function operatedBy(detail: string | null | undefined): { by: string; number: string | null } | null {
  const m = /\boperated by ([^\n|,·()/]+?)(?:\s+as\s+([A-Z][A-Z0-9])\s?(\d{1,4}))?\s*(?=$|[\n|,·()/.])/im.exec(detail || "");
  const by = m?.[1]?.trim();
  if (!by) return null;
  return { by, number: m![2] && m![3] ? `${m![2].toUpperCase()} ${m![3]}` : null };
}

/**
 * The flight a person has just come off, as the airport's boards name it: its number ("VN 247"), with the operating
 * airline's own number when the plan gives one ("AA 8400 (Japan Airlines JL 34)"). "" when the plan gives no number
 * ("United"). `last`: the last flight of a change of planes, when there was one.
 * Ken (Dec 18 2026), at the baggage belts in Ho Chi Minh City, on "Your flight was due to land at …": "If you had simply
 * put the flight number instead of the phrase your flight, I would know where to find my luggage by looking at the board."
 */
export function landedFlightNumber(land: GuideItem, last?: GuideItem | null): string {
  const service = (last ? flightService(last.title) : landingService(land.title)).trim();
  // (a number as airlines write one, at the end: "VN 247", "JL034", "ZIPAIR ZG026"; never "United" or "Flight 12")
  if (!/(?:^|\s)(?:[A-Z][A-Z0-9]|[0-9][A-Z])\s?\d{1,4}$/.test(service)) return "";
  const op = operatedBy((last || land).detail);
  const sameNumber = !!op?.number && service.replace(/\s/g, "").endsWith(op.number.replace(/\s/g, ""));
  return `${service}${op?.number && !sameNumber ? ` (${op.by} ${op.number})` : ""}`;
}

/**
 * My landing today from a plan trip's flight that lands the day it leaves, said as a landing line ("Land at Ho Chi Minh
 * City (SGN) · VN 247", on the landing's own clock). The plan writes such a flight as ONE line, and a "Land at" line only
 * for a flight that lands on a later date, so the cards that wait for a landing never saw it (Batch 169: Larisa's Dec 15
 * landing offered the way from the airport to the hotel; Ken's Dec 18 landing in Ho Chi Minh City offered nothing). For
 * those cards only: the day's own list keeps the one line. The earliest when there are two; null on a sheet trip, for a
 * flight that is everyone's or names no route, or whose "Lands at …" words are missing or give another date.
 */
export function sameDayLanding(items: GuideItem[], me: string | null | undefined, date: string, plan: boolean = isPlanTrip()): GuideItem | null {
  if (!plan) return null;
  const found = items
    .filter((f) => f.kind === "flight" && !isLanding(f) && ymd(f.date) === date && !!f.time && !!f.forWhom && !/^everyone$/i.test(f.forWhom) && isFor(f, me) && !!flightRoute(f))
    .map((f) => {
      const l = scheduledLandingAt(f.detail, date.slice(0, 4), date);
      const m = l ? nowMinutesOn(date, l.zone, l.at) : -1;
      if (!l || m < 0 || m >= 24 * 60) return null;
      const to = flightRoute(f)!.to.replace(/,\s*Terminal\s*\w+\s*$/i, "");
      const item: GuideItem = { ...f, id: `${f.id}:land`, title: `Land at ${to} · ${f.title.split(" · ")[0]}`, time: `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`,
        endTime: null, timeZone: l.zone, sourceRef: f.sourceRef ? `${f.sourceRef}:land` : f.sourceRef };
      return { at: l.at.getTime(), item };
    })
    .filter((x): x is { at: number; item: GuideItem } => !!x)
    .sort((a, b) => a.at - b.at);
  return found[0]?.item ?? null;
}

/** A take-off on another clock, said in the trip's: "That's Wed 4:00 AM Japan time" (round 8: on Japan's Oct 13
 * page, "12:00 PM California time" sat among the day's Japan times as if it were noon there). */
export function departureInTripZone(i: GuideItem, tripZone: string, plan: boolean = isPlanTrip()): string | null {
  if (i.kind !== "flight" || isLanding(i) || !i.date || !i.time || !i.timeZone || i.timeZone === tripZone) return null;
  // (not on a phone already on the flight's own clock — there it's the same take-off said twice; re-audit 2: Julie's
  // Oct 13 read "12:00 PM California time" and "Take-off was due Wed, Oct 14, 4:00 AM Japan time")
  try { if (Intl.DateTimeFormat().resolvedOptions().timeZone === i.timeZone) return null; } catch { /* say it */ }
  const departs = zonedMoment(ymd(i.date), mins(i.time) ?? 0, i.timeZone);
  // The same number of hours from UTC at take-off: the day's clock already says it (S3 fix 3: Bangkok on a Cambodia day)
  // (a plan trip only: a sheet trip's words stay as they were, a Korea-clock flight on Japan's trip included)
  if (plan && zoneOffsetMinutes(i.timeZone, departs) === zoneOffsetMinutes(tripZone, departs)) return null;
  // (a plan trip, read on a phone whose clock is neither the flight's nor the day's: a third clock helps nobody. A
  // person still in California read their Seoul take-off again "Vietnam time"; Dec 14 2026)
  try { if (plan && zoneOffsetMinutes(Intl.DateTimeFormat().resolvedOptions().timeZone, departs) !== zoneOffsetMinutes(tripZone, departs)) return null; } catch { /* say it */ }
  // Its own words, with the date (round 9: "That's Wed 4:00 AM" under "Lands at … 3:00 PM" read as the landing);
  // after that time, by the schedule (round 11: still "Takes off" hours after)
  return `${Date.now() >= departs.getTime() ? "Take-off was due" : "Takes off"} ${departs.toLocaleString("en-US", { timeZone: tripZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ${zoneWords(tripZone)}`;
}

/** A line that names this person among its people: never a line for everyone, never one with no names (Batch 232o) */
export const lineNamesMe = (i: { forWhom?: string | null }, me: string | null | undefined): boolean =>
  !!i.forWhom && !/^everyone$/i.test(i.forWhom) && hasName(i.forWhom, me);

/**
 * This person's flight out from home, when they are still at home on this Japan date — every Guide date is a
 * Japan date, and before their flight takes off (in Japan's time) nothing on it is theirs but that flight
 * (round 8: Julie's "first day", Japan's Oct 13, showed an 8 PM Tokyo dinner as if it might be hers).
 */
export function homeOnJapanDate(items: GuideItem[], me: string | null | undefined, date: string, tripZone: string, plan: boolean = isPlanTrip()): GuideItem | null {
  const party = partyOf(items, me);
  if (!party) return null;
  const flight = items
    // (a plan trip: their first flight is the one out from home, whatever clock the day asked about is on. Dec 1 2026: Dec 14
    // is lived on California's clock, the SFO flight's own, and skipping it made the Dec 15 Seoul flight "the flight from home")
    .filter((f) => f.kind === "flight" && !isLanding(f) && f.date && f.time && f.forWhom === party && f.timeZone && (plan || f.timeZone !== tripZone))
    .sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)))[0];
  if (!flight) return null;
  // (Batch 253, Dec 26 2026: a flight is not the one out from home once a landing or a check-in names this person on a
  // date before it. A traveler whose arrival is a landing-only line, and whose other flights are shared, had their flight
  // HOME as their first flight of their own with a take-off time, and read "you're still at home" on every day before it)
  // Narrower than earlierIsOthers' onTrip on purpose: a note or a to-do naming them before it never counts.
  const arrivedBefore = items.some((i) => (isLanding(i) || i.kind === "checkin") && i.date && ymd(i.date) < ymd(flight.date)
    && lineNamesMe(i, me));
  if (arrivedBefore) return null;
  const departs = zonedMoment(ymd(flight.date), mins(flight.time) ?? 0, flight.timeZone!);
  // (a plan trip: still at home only on a date BEFORE the flight's own date, the date the flight line carries; S3 fix 4)
  const departJapanDay = plan ? ymd(flight.date) : new Intl.DateTimeFormat("en-CA", { timeZone: tripZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(departs);
  return date < departJapanDay ? flight : null;
}

// ── whose the day's other lines are (Batch 232o; lineNamesMe sits above homeOnJapanDate, which uses it) ──

/**
 * The day page's landing card says "Anything earlier on this day is the others' plan." only when it is true for the person
 * reading (Batch 232o; the lead, Dec 20 2026: on Ken's Dec 20 it sat under his own check-out, his Saigon morning and his
 * 7:00 PM flight, and the only other family's line that day, their 10:25 PM landing, came later). True when at least one
 * line timed before the landing is someone else's, and none timed before it is the person's own apart from the journey that
 * lands: their flights that day (the departure, a change of planes) and their way to an airport ("GrabCar to airport").
 * Earlier is on one clock, each line at its own time in its own zone. Someone else's line counts only with a time before
 * the landing. A line for everyone, or with no names, is the person's own once they are on the trip (a landing, a check-in
 * or any other line naming them on an earlier date; never their flight out from home or a deadline); on the day they
 * arrive it is the others'.
 * Said only when it is certainly true (Batch 232p; reader-13, Batch 232o's 3c: a check-out and a morning of the reader's
 * own with no time were dropped, the GrabCar and the flight counted as the journey, another family's 2:00 PM tour seen,
 * and the card said it over the reader's own check-out):
 * - a line of the person's own on that date with NO time is never known to come after the landing: it is not said. The
 *   journey's own lines aside, and tonight's check-in, which is reached from the landing (her plan gives check-ins no time;
 *   on the day a family lands with the others already there, theirs is exactly this).
 * - a change of planes (`until`: the moment the last flight lands, Infinity when it lands on a later date or the plan
 *   gives no time): every line of the person's own up to that landing is weighed, so a meal of theirs at the connecting
 *   airport means it is not said. Someone else's line still counts only before the landing the card names.
 */
export function earlierIsOthers(dayItems: GuideItem[], land: GuideItem, me: string | null | undefined, date: string, tripZone: string, items: GuideItem[], until?: number): boolean {
  if (!land.time) return false;
  const at = (i: GuideItem) => zonedMoment(date, mins(i.time) ?? 0, i.timeZone || tripZone).getTime();
  const lands = at(land);
  const end = until ?? lands;
  const rest = dayItems.filter((i) => i !== land && i.id !== land.id);
  const onTrip = items.some((i) => ymd(i.date) < date && lineNamesMe(i, me) && (i.kind !== "flight" || isLanding(i)) && i.kind !== "deadline");
  const own = (i: GuideItem) => lineNamesMe(i, me) || (onTrip && isFor(i, me));
  const journey = (i: GuideItem) => i.kind === "flight" || (i.kind === "travel" && /\bairport\b/i.test(i.title));
  const othersBefore = rest.some((i) => !!i.time && at(i) < lands && !own(i));
  const ownBefore = rest.some((i) => own(i) && !journey(i) && (i.time ? at(i) < end : i.kind !== "checkin"));
  return othersBefore && !ownBefore;
}

/**
 * On a day that moves from one town to another: the moment the journey that leaves the morning's town leaves, by the plan's
 * own time for it (the person's first flight out, train, or ride to another town that day), or null when the plan gives it
 * no time (Batch 232p; the lead, Dec 20 2026: at 9:53 PM, two hours after Ken's flight left Ho Chi Minh City, Home still
 * gave that city's weather above Hanoi's. "Next goes by the clock, and so does this").
 * A ride to the airport or a station is still in the morning's town ("GrabCar to airport" at 4:00 PM; the flight at 7:00
 * PM is what leaves). When any such journey of theirs that day has no time, which one leaves first is unknown: null.
 */
export function leavesMorningTownAt(items: GuideItem[], me: string | null | undefined, date: string, tripZone: string): number | null {
  const local = (i: GuideItem) => /\bto\b[^→]*\b(airport|station)\b/i.test(i.title);
  const journeys = items.filter((i) => ymd(i.date) === date && isFor(i, me) && !isLanding(i)
    && (i.kind === "flight" || i.kind === "train" || (i.kind === "travel" && !local(i))));
  if (!journeys.length || journeys.some((i) => !i.time)) return null;
  return Math.min(...journeys.map((i) => zonedMoment(date, mins(i.time) ?? 0, i.timeZone || tripZone).getTime()));
}

const plusDay = (date: string, n: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
/**
 * Where Next starts for this person: their own first date (their party's first flight or check-in), and from it their first
 * date ON THE TRIP — a sheet trip skips the dates they are still at home on in Japan's calendar; a plan trip's first day is
 * the date on the first flight (S3 fix 4: Dec 14 for Ken, not Dec 15). `first` is the trip's own first day unless theirs is later.
 */
export function myFirstDay(items: GuideItem[], me: string | null | undefined, tripFirst: string, tripZone: string, plan: boolean = isPlanTrip()): { myStart: string | undefined; myTripStart: string | undefined; first: string } {
  const party = partyOf(items, me);
  const myStart = party
    ? items.filter((i) => i.date && i.forWhom === party && ["flight", "checkin"].includes(i.kind) && !isLanding(i)).map((i) => ymd(i.date)).sort()[0]
    : undefined;
  let myTripStart = myStart;
  for (let k = 0; myTripStart && k < 3 && homeOnJapanDate(items, me, myTripStart, tripZone, plan); k++) myTripStart = plusDay(myTripStart, 1);
  return { myStart, myTripStart, first: myTripStart && myTripStart > tripFirst ? myTripStart : tripFirst };
}

/** You haven't landed in Japan yet, by the schedule — at home or in the air (verify 5: from 8 AM California time the
 *  morning Julie flies, Japan's date is already her landing date, so "still at home on this Japan date" no longer said so,
 *  and Home's map marked Tokyo as her "today's stop") */
export function notLandedYet(items: GuideItem[], me: string | null | undefined, tripZone: string, now = new Date()): boolean {
  const party = partyOf(items, me);
  if (!party) return false;
  const land = items.filter((l) => isLanding(l) && l.forWhom === party && l.date && l.time).sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)))[0];
  if (!land) return false;
  return now.getTime() < zonedMoment(ymd(land.date), mins(land.time) ?? 0, land.timeZone || tripZone).getTime();
}

/** Her line names you in its own words ("Julie & Andy depart SFO, Ken & Larisa arrive in Tokyo") — never "the others'"
 *  to you (Sweep A: Julie's Oct 13 read "The others · Julie & Andy depart SFO…") */
export function namesMe(text: string, me: string | null | undefined): boolean {
  const first = (me || "").trim().split(/\s+/)[0];
  return !!first && /^[A-Za-z]+$/.test(first) && new RegExp(`\\b${first}\\b`, "i").test(text);
}

/** The phone's own time zone ("America/Los_Angeles"), or null if the browser won't say. */
function phoneZone(): string | null {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; }
}

/** The phone's own zone differs from the trip's (at home before the trip, or on the way). */
export function phoneIsElsewhere(tripZone: string) {
  try { return Intl.DateTimeFormat().resolvedOptions().timeZone !== tripZone && zoneOffsetMinutes(Intl.DateTimeFormat().resolvedOptions().timeZone, new Date()) !== zoneOffsetMinutes(tripZone, new Date()); }
  catch { return false; }
}

/** Is the phone on this zone's clock at that moment? Then "(… your time)" after a time said on that clock is the same
 *  time twice (Dec 1 2026: at Incheon, "5:40 PM Korea time (Tue 5:40 PM your time)"). */
export function phoneOnClock(zone: string, at: Date = new Date()): boolean {
  const mine = phoneZone();
  try { return !!mine && (mine === zone || zoneOffsetMinutes(mine, at) === zoneOffsetMinutes(zone, at)); } catch { return false; }
}

/** The words after a line's own time ("Vietnam time"), or null: one rule for Home and the day page (Batch 243 round
 *  three, fix 2). On Dec 29 Home said "7:00 AM Cambodia time" over tomorrow's breakfast at the Nam Hai, in Hoi An: the
 *  line's zone was not the day's by its NAME, though both clocks read the same. On a plan trip a time is said on its
 *  line's own clock (its zone, else the day's), and labelled only when the phone's clock reads differently at that
 *  moment; the words are that clock's, and the plan gives each line the clock of the place it happens (the plan tool:
 *  Dec 30's morning in Hoi An is on Vietnam's clock), so they name the country the line is in. Japan's trip keeps its own
 *  rule, as it was: another zone's words always, the trip's when the phone is elsewhere. */
export function lineClockWords(i: { date?: string | null; time?: string | null; timeZone?: string | null }, dayZone: string,
  plan: boolean = isPlanTrip(), phone: string | null = phoneZone()): string | null {
  if (!i.time) return null;
  if (!plan) return i.timeZone && i.timeZone !== dayZone ? zoneWords(i.timeZone) : phoneIsElsewhere(dayZone) ? zoneWords(dayZone) : null;
  const zone = i.timeZone || dayZone;
  const hm = /^(\d{1,2}):(\d{2})/.exec(i.time);
  let at = new Date();
  try { if (i.date && hm) { const m = momentOn(ymd(i.date), `${hm[1].padStart(2, "0")}:${hm[2]}`, zone); if (!isNaN(m.getTime())) at = m; } } catch { /* now */ }
  try { return phone && (phone === zone || zoneOffsetMinutes(phone, at) === zoneOffsetMinutes(zone, at)) ? null : zoneWords(zone); } catch { return null; }
}
/**
 * A country's clock words go only with a clock time (Batch 244, the second reader of Batch 243: on Jan 7 the Tokyo hotel's
 * check-in read "On arrival" over "Japan time"). `label`: the line's time as drawn. Words that are not a clock time ("On
 * arrival", "After landing", "Morning": no digit in them) get none; a clock time gets lineClockWords', unchanged.
 */
export function clockWordsBeside(label: string | null | undefined, i: { date?: string | null; time?: string | null; timeZone?: string | null },
  dayZone: string, plan: boolean = isPlanTrip(), phone: string | null = phoneZone()): string | null {
  return label && /\d/.test(label) ? lineClockWords(i, dayZone, plan, phone) : null;
}

/**
 * A person's first flight in Wander leaves from somewhere far from where their phone is now (Batch 165, Dec 10 2026: one
 * person's first line is Seoul → Hanoi, and at home in California Home read "You leave in 2 days" with Korea's time).
 * The flight that takes them there isn't in Wander, so that flight's day is not the day they leave home. Far: the phone's
 * clock and the flight's own clock are more than 3 hours apart at take-off. Once they are there, it is the day they leave,
 * and this answers null. `from`: where it leaves from, as its title says before "→", the airport code dropped; `lands`:
 * the day it lands on the clock it lands on ("Wed, Dec 23"), from its "Lands at" line. Either may be null.
 * A first flight held as its landing row alone, with no take-off row (Batch 215d, Dec 19 2026: one traveler's only row
 * is his landing in Hanoi from Tokyo Narita on Dec 23; at home on Dec 21 his Home read "You leave in 2 days", a day
 * after the day he leaves home): the same answer from that row. Far: the two clocks at the landing; `from`: its
 * "From …" line, the airport code dropped; `lands`: its own date on its own clock. A take-off row that day comes first.
 */
export function firstFlightFromAfar(items: GuideItem[], me: string | null | undefined, firstDay: string, phone: string | null = phoneZone()): { from: string | null; lands: string | null } | null {
  const own = (i: GuideItem) => i.kind === "flight" && !!i.time && !!i.timeZone && ymd(i.date) === firstDay && !!i.forWhom && !/^everyone$/i.test(i.forWhom) && isFor(i, me);
  const out = items.filter((i) => own(i) && !isLanding(i))
    .sort((a, b) => hm(a.time!) - hm(b.time!))[0];
  if (!phone) return null;
  if (!out) {
    const takeOffs = items.filter((i) => i.kind === "flight" && !isLanding(i) && isFor(i, me));
    const land = items.filter((i) => own(i) && isLanding(i) && /^\d{1,2}:\d{2}$/.test(i.time!) && !landingHasTakeOff(i, takeOffs))
      .sort((a, b) => hm(a.time!) - hm(b.time!))[0];
    if (!land) return null;
    try {
      const at = zonedMoment(firstDay, hm(land.time!), land.timeZone!);
      if (Math.abs(zoneOffsetMinutes(phone, at) - zoneOffsetMinutes(land.timeZone!, at)) <= 180) return null;
      const from = ((land.detail || "").match(/^From (.+)$/m)?.[1] || "").replace(/\s*\([A-Z]{3}\)\s*$/, "").trim() || null;
      const lands = new Intl.DateTimeFormat("en-US", { timeZone: land.timeZone!, weekday: "short", month: "short", day: "numeric" }).format(at);
      return { from, lands };
    } catch { return null; }
  }
  try {
    const leaves = zonedMoment(firstDay, hm(out.time!), out.timeZone!);
    if (Math.abs(zoneOffsetMinutes(phone, leaves) - zoneOffsetMinutes(out.timeZone!, leaves)) <= 180) return null;
    const from = out.title.includes("→") ? out.title.split("→")[0].split(" · ").pop()!.replace(/\s*\([A-Z]{3}\)\s*$/, "").trim() || null : null;
    const landing = scheduledLandingAt(out.detail, firstDay.slice(0, 4), firstDay);
    const lands = landing ? new Intl.DateTimeFormat("en-US", { timeZone: landing.zone, weekday: "short", month: "short", day: "numeric" }).format(landing.at) : null;
    return { from, lands };
  } catch { return null; }
}

/** "Your flight to Seoul Incheon isn't in Wander." The words beside firstFlightFromAfar, one form on every screen. */
export const flightBeforeWords = (from: string | null) => (from ? `Your flight to ${from} isn't in Wander.` : "The flight before it isn't in Wander.");

/** A person's last day has no flight of theirs leaving on it or after it: Wander doesn't hold their flight home (Batch
 *  165: one person's last day said nothing about it; the families whose flights aren't in Wander read the same, truly). */
export function flightHomeMissing(items: GuideItem[], me: string | null | undefined, lastDay: string): boolean {
  return !!lastDay && !items.some((i) => i.kind === "flight" && !isLanding(i) && ymd(i.date) >= lastDay && isFor(i, me));
}

/** "11:59 PM Japan time (7:59 AM Mon your time)" — the phone's time added when it's somewhere else. */
export function deadlineTimeWords(i: GuideItem, tripZone: string, now = new Date()): string | null {
  if (!i.date) return null;
  // (E1: a row that names its own clock is on it: a hotel's free cancellation ends on the hotel's clock, wherever the day falls)
  const zone = i.timeZone || tripZone;
  // An opening: the moment it opens, own clock first (a person acts then); nothing once it is open
  if (isOpening(i)) {
    const openAt = openingAt(i, tripZone)!;
    if (now.getTime() >= openAt.getTime()) return null;
    const own = `${minutesToClock(openingMinutes(i)!)} ${zoneWords(zone)}`;
    if (!phoneIsElsewhere(zone)) return own;
    const day = openAt.toLocaleDateString("en-US", { weekday: "short", timeZone: zone });
    return `${openAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} your time (${day} ${own})`;
  }
  tripZone = zone;
  const at = deadlineMinutes(i);
  const zoneWord = zoneWords(tripZone);
  if (at === null) {
    // No time in the Guide: the day ends in Japan hours before it ends at home — say when, in your time
    if (!phoneIsElsewhere(tripZone)) return null;
    const end = zonedMoment(ymd(i.date), 23 * 60 + 59, tripZone);
    return `by the end of the day in ${zoneWord.replace(/ time$/, "")} (${end.toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })} your time)`;
  }
  // Already said in the title or the Guide's words ("…ends 3:00 PM Kyoto time", "Until 11:59 PM Japan time")
  const said = `${i.title} ${i.detail || ""}`.includes(minutesToClock(at));
  const own = said ? null : `${minutesToClock(at)} ${zoneWord}`;
  if (!phoneIsElsewhere(tripZone)) return own;
  const moment = zonedMoment(ymd(i.date), at, tripZone);
  const mine = moment.toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });
  return own ? `${own} (${mine} your time)` : `${mine} your time`;
}

/** Deadline gone by within the last day — still shown ("Just passed") so nobody wonders where it went */
export function deadlineJustPassed(i: GuideItem, tripZone: string, now = new Date()) {
  if (i.kind !== "deadline" || !i.date || !deadlineOver(i, tripZone, now)) return false;
  const at = deadlineMinutes(i) ?? 24 * 60 - 1;
  return now.getTime() - zonedMoment(ymd(i.date), at, i.timeZone || tripZone).getTime() < 24 * 3600 * 1000;
}


/** A deadline whose own words say charges START that day ("cancellation charges start", "60% charge from this date") */
export const CHARGES_FROM = /\bcharges? (?:start|begin)s?\b|\bcharges? from this date\b|% (?:charge )?from this date\b/i;

/** True once a deadline has gone by — its stated time in the trip's zone, or the end of its day. */
export function deadlineOver(i: GuideItem, tripZone: string, now = new Date()) {
  if (i.kind !== "deadline" || !i.date) return false;
  tripZone = i.timeZone || tripZone;   // (E1: the row's own clock first)
  // (a date when charges start is past as that day begins — the free window ended the day before)
  if (CHARGES_FROM.test(i.title) && deadlineMinutes(i) === null) return now.getTime() >= zonedMoment(ymd(i.date), 0, tripZone).getTime();
  const at = deadlineMinutes(i) ?? 24 * 60 - 1;
  // "Ends 3:00 PM" holds through 3:00 itself — over from 3:01 (it read "Passed" at 3:00:00)
  return now.getTime() >= zonedMoment(ymd(i.date), at, tripZone).getTime() + 60_000;
}

/** An OPENING (E1): a deadline row with a clock time on its first day (windowStartTime, "HH:MM" on the row's own clock). It opens at
 *  that moment; its date is the day of the thing itself (the train's), never a last day. */
export const isOpening = (i: GuideItem): boolean => i.kind === "deadline" && !!i.windowStart && !!i.windowStartTime && /^\d{1,2}:\d{2}$/.test(i.windowStartTime);
/** Where a tap on a deadline row goes (E1): an opening ("plan:leg:x:opens") goes to the train's own row ("plan:leg:x") on its own day;
 *  with no such row, or any other row, the row itself. */
export const rowToOpen = (i: GuideItem, items: GuideItem[]): GuideItem => {
  if (!isOpening(i) || !i.sourceRef || !i.sourceRef.endsWith(":opens")) return i;
  const own = i.sourceRef.slice(0, -":opens".length);
  return items.find((x) => x.sourceRef === own) || i;
};
/** Minutes after midnight of an opening's clock time, or null when the row is no opening */
export const openingMinutes = (i: GuideItem): number | null => isOpening(i) ? Number(i.windowStartTime!.split(":")[0]) * 60 + Number(i.windowStartTime!.split(":")[1]) : null;
/** The moment an opening opens, or null when the row is no opening */
export const openingAt = (i: GuideItem, tripZone: string): Date | null => isOpening(i) ? zonedMoment(i.windowStart!, openingMinutes(i)!, i.timeZone || tripZone) : null;

/** Another family's deadline (E1, plan rows only): a plan deadline for people none of my own travelling groups names. The day page leaves
 *  it out. A person who shares a "Ken, Larisa & X" line with the row's people still sees it. */
export function deadlineNotMyParty(i: GuideItem, items: GuideItem[], me: string | null | undefined): boolean {
  if (i.kind !== "deadline" || !me || !i.sourceRef?.startsWith("plan:")) return false;
  const who = (i.forWhom || "").trim();
  if (!who || /^everyone$/i.test(who) || isFor(i, me)) return false;
  const people = who.split(/\s*(?:&|,|\band\b)\s*/i).map((p) => p.trim()).filter(Boolean);
  const mine = partiesOf(items).filter((g) => hasName(g, me));
  return !mine.some((g) => people.some((p) => hasName(g, p)));
}

/** A plan deadline with no time, on another clock than the day's (E1): the moment its date ends on its own clock, said on the day's
 *  ("Tue 10:00 PM Vietnam time"). Null when there is nothing to convert. */
export function quietDeadlineTime(i: GuideItem, dayZone: string): string | null {
  if (i.kind !== "deadline" || !i.sourceRef?.startsWith("plan:") || isOpening(i) || i.time || !i.timeZone || !i.date) return null;
  // (the same minute deadlineOver uses for a row with no time: over from the minute after 23:59)
  const end = new Date(zonedMoment(ymd(i.date), 24 * 60 - 1, i.timeZone).getTime() + 60_000);
  if (zoneOffsetMinutes(i.timeZone, end) === zoneOffsetMinutes(dayZone, end)) return null;
  return `${end.toLocaleString("en-US", { timeZone: dayZone, weekday: "short", hour: "numeric", minute: "2-digit" })} ${zoneWords(dayZone)}`;
}

/** The train's own row while its booking has not opened or is open and not marked done (E1): "Not booked yet". */
export function notBookedYet(i: GuideItem, items: GuideItem[], isDone: (o: GuideItem) => boolean, zone: string, now = new Date()): boolean {
  if (!i.sourceRef || i.sourceRef.endsWith(":opens")) return false;
  const key = `${i.sourceRef}:opens`;
  return items.some((o) => isOpening(o) && o.sourceRef === key && !deadlineOver(o, zone, now) && !isDone(o));
}

/** The same row once its booking is open (E1): not done, not over, and its moment has come. The opened card says so. */
export function reservationsOpenNow(i: GuideItem, items: GuideItem[], isDone: (o: GuideItem) => boolean, zone: string, now = new Date()): boolean {
  if (!i.sourceRef || i.sourceRef.endsWith(":opens")) return false;
  const key = `${i.sourceRef}:opens`;
  return items.some((o) => isOpening(o) && o.sourceRef === key && !deadlineOver(o, zone, now) && !isDone(o) && now.getTime() >= openingAt(o, zone)!.getTime());
}

/** A deadline worth showing on this date: its day, or any day of its window ("any day Oct 10–14"). */
export function deadlineOnDate(i: GuideItem, date: string) {
  if (i.kind !== "deadline") return false;
  const last = ymd(i.date);
  const first = i.windowStart || last;
  return first <= date && date <= last;
}

/** "Any day now through Wed, Oct 14" / "By Wed, Oct 14" — how a window deadline reads on a given day. */
export function deadlineWhen(i: GuideItem, today: string, now = new Date(), tripZone?: string) {
  const last = ymd(i.date);
  const day = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  // (E1: an opening is told by the moment it opens, on the phone's own calendar: nobody is told a "last day" for it)
  if (isOpening(i)) {
    const openAt = openingAt(i, i.timeZone || tripZone || phoneZone() || "UTC")!;
    const mine = phoneZone() || i.timeZone || tripZone || "UTC";
    // (once open, the day it opened: "Open now" sat under Home's new "Now" box, two meanings of now; Batch 171's walk)
    if (now.getTime() >= openAt.getTime()) {
      return openAt.toLocaleDateString("en-CA", { timeZone: mine }) === today ? "Opened today"
        : `Opened ${openAt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: mine })}`;
    }
    if (openAt.toLocaleDateString("en-CA", { timeZone: mine }) === today) return "Opens today";
    return `Opens ${openAt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: mine })}`;
  }
  // (a date when charges START is no "last day" — Oct 4 copy: "La Table … (Oct 17): free cancellation ends — 60% charge
  // from this date" on Sat, Oct 10 read "Today is the last day", as if cancelling free were still possible that day)
  if (today === last) return CHARGES_FROM.test(i.title) ? "From today" : deadlineMinutes(i) !== null ? "Today" : "Today is the last day";
  if (i.windowStart && i.windowStart <= today && today < last) return `Any day through ${day(last)}`;
  if (i.windowStart && today < i.windowStart) return `${day(i.windowStart)} – ${day(last)}`;
  return day(last);
}

// ── Getting to the airport (Wander's own estimate) ──────────────

/** Door-to-door by train or car, with time to get to the station. Only routes we know well. */
const TO_AIRPORT: Record<string, Record<string, number>> = {
  kyoto: { KIX: 105, ITM: 75 },
  osaka: { KIX: 60, ITM: 45 },
  tokyo: { NRT: 90, HND: 50 },
  nara: { KIX: 90 },
  kobe: { KIX: 75, ITM: 45 },
};
const AT_AIRPORT_INTERNATIONAL = 150; // arrive 2½ hours before an international departure
const AT_AIRPORT_DOMESTIC = 120; // and 2 hours before a flight within one country
/**
 * An airport whose city the flight's own line names ("Hanoi Noi Bai (HAN)"). A plan trip's day is named for where you
 * sleep (Dec 18 is "Ho Chi Minh City" on the morning you leave Hanoi), so the day's city can't say where you leave
 * from. By car. `closes`: minutes before a flight within the country that check-in closes (Vietnam Airlines: 40).
 * (Dec 17 2026: a fresh look found that the evening before VN 247 no screen said when to leave; only Japan was here.)
 */
const FROM_AIRPORT: Record<string, { city: string; airport: string; travel: number; country: string; closes: number }> = {
  HAN: { city: "Hanoi", airport: "Noi Bai", travel: 45, country: "Vietnam", closes: 40 },
  SGN: { city: "Ho Chi Minh City", airport: "Tan Son Nhat", travel: 45, country: "Vietnam", closes: 40 },
};
/** Where a flight from one of those lands, to tell a flight within the country from one that leaves it */
const AIRPORT_COUNTRY: Record<string, string> = { HAN: "Vietnam", SGN: "Vietnam", DAD: "Vietnam", HUI: "Vietnam", CXR: "Vietnam", PQC: "Vietnam", DLI: "Vietnam" };

export interface LeaveBy { minutes: number; /** minutes from the city to the airport */ travel: number; airport: string; text: string; why: string;
  /** a flight within one country: the country, and how long before it check-in closes */ within?: { country: string; closes: number } }

/**
 * "Leave for Kansai airport by about 2:20 PM" for a flight leaving Japan, from the city you're in.
 * Always labelled as Wander's estimate — the Guide doesn't say how you're getting there. Null when
 * we don't know the route well enough to say.
 */
export function leaveForAirport(flight: GuideItem, fromCity: string | null | undefined): LeaveBy | null {
  if (flight.kind !== "flight" || isLanding(flight) || !flight.time) return null;
  const code = (flight.title.match(/\b([A-Z]{3})\b/) || [])[1];
  if (!code) return null;
  // (the flight's own line names the city for Hanoi and Ho Chi Minh City; in Japan, the day's city)
  const named = FROM_AIRPORT[code];
  const city = fromCity ? Object.keys(TO_AIRPORT).find((c) => fromCity.toLowerCase().includes(c)) : undefined;
  const travel = named ? named.travel : city ? TO_AIRPORT[city][code] : undefined;
  const dep = mins(flight.time);
  if (travel === undefined || dep === null) return null;
  const toCode = ((flight.title.split("→")[1] || "").match(/\b([A-Z]{3})\b/) || [])[1];
  const within = named && toCode && AIRPORT_COUNTRY[toCode] === named.country ? { country: named.country, closes: named.closes } : undefined;
  const atAirport = within ? AT_AIRPORT_DOMESTIC : AT_AIRPORT_INTERNATIONAL;
  const raw = dep - atAirport - travel;
  const leave = Math.floor(raw / 5) * 5;
  const airport = named ? named.airport : AIRPORTS[code] || code;
  const hrs = (m: number) => (m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hours`).replace(/^0 hr /, "");
  return {
    minutes: leave,
    travel,
    airport,
    text: `Leave for ${airport} airport by about ${minutesToClock(leave)}`,
    why: `Wander's estimate: about ${hrs(travel)} from ${named ? named.city : fromCity} to ${airport}, and ${hrs(atAirport)} at the airport before ${within ? `a flight within ${within.country}` : "an international flight"}. ${isPlanTrip() ? "The plan" : "The Guide"} doesn't say how you're getting there.`,
    ...(within ? { within } : {}),
  };
}

/**
 * A plan trip's own line for getting to the airport on a date, for this person ("GrabCar to airport", 4:00 PM): it
 * replaces Wander's estimate wherever the estimate would be said.
 */
export function planAirportRide(items: GuideItem[], me: string | null | undefined, date: string, plan: boolean = isPlanTrip()): GuideItem | null {
  if (!plan) return null;
  return items.find((i) => i.kind === "travel" && ymd(i.date) === date && isFor(i, me) && /airport/i.test(i.title)) || null;
}

/**
 * The night before a flight, after the flight's own words: the plan's ride to the airport when it has one with a time
 * (". GrabCar to airport at 4:00 PM"), nothing when it has one with no time, else Wander's estimate. One home for Home's
 * Tomorrow line and Today's two. (Dec 17 2026: once Vietnam had an estimate, the evening of Dec 19 said "Leave about
 * 4:15 PM (Wander's estimate)" beside a plan whose car is at 4:00.) `guideHasOwn`: her Guide's own plan, on a sheet trip.
 */
export function tomorrowLeaveWords(flight: GuideItem, items: GuideItem[], me: string | null | undefined, date: string, fromCity: string | null | undefined, guideHasOwn = false, plan: boolean = isPlanTrip()): string {
  if (flight.kind !== "flight" || isLanding(flight) || guideHasOwn) return "";
  const ride = planAirportRide(items, me, date, plan);
  if (ride) { const at = mins(ride.time); return at === null ? "" : `. ${ride.title} at ${minutesToClock(at)}`; }
  const l = leaveForAirport(flight, fromCity);
  return l ? `. Leave about ${minutesToClock(l.minutes)} (Wander's estimate)` : "";
}

/**
 * Why to check out early, on a day you leave: "The flight to Ho Chi Minh City is at 10:30 AM, so check out before then".
 * For a flight whose airport Wander can say when to leave for, that time instead: a fresh look, Dec 17 2026, found
 * "check out before 10:30" under "Leave for Noi Bai airport by about 7:45 AM". No full stop at its end.
 */
export function checkOutBeforeWords(by: GuideItem, stays: Stay[], date: string, day?: GuideItem[]): string {
  // (never beside the plan's own way to the airport: that line is the time to leave)
  const planHasRide = !!day?.some((d) => d.kind === "travel" && /airport/i.test(d.title));
  const l = by.kind === "flight" && !planHasRide ? leaveForAirport(by, null) : null;
  if (l) return `${l.text} (Wander's estimate), so check out before then`;
  return `${leaveByName(by, stays, date)} is at ${day ? timeLabel(by, day) : clock(by.time)}, so check out before then`;
}

/** An airline by its two letters, where a plan's flight line starts with them ("VN 247 · …") */
const AIRLINE_NAMES: Record<string, string> = { VN: "Vietnam Airlines", DL: "Delta", KE: "Korean Air", PG: "Bangkok Airways", JL: "Japan Airlines", NH: "ANA", UA: "United", ZG: "ZIPAIR" };

/**
 * Past the time to leave. While the estimate still gets you there before check-in usually closes
 * (an hour before an international flight): go now. After that, saying "go now" again would hide the
 * real problem — so it says plainly that check-in may be missed and to call the airline.
 */
export function lateLeaveWords(leave: LeaveBy, flight: GuideItem, now: number): string {
  const dep = mins(flight.time) ?? 0;
  // ("United UA838 · …" names it; "VN 247 · …" gives two letters, never said as they are: "call VN now")
  const letters = (flight.title.match(/^([A-Z]{2})\s?\d{2,4}\b/) || [])[1];
  const airline = letters ? AIRLINE_NAMES[letters] : (flight.title.match(/^([A-Z][A-Za-z]+(?: [A-Z][a-z]+)?)\s+[A-Z0-9]{2}\d/) || [])[1];
  if (now + leave.travel > dep - (leave.within ? leave.within.closes : 60)) {
    return `At this point you may miss check-in at ${leave.airport} (it usually closes ${leave.within ? `${leave.within.closes} minutes before a flight within ${leave.within.country}` : "an hour before an international flight"}, about ${minutesToClock(dep - (leave.within ? leave.within.closes : 60))}) — call ${airline || "the airline"} now`;
  }
  return `Past the time to leave for ${leave.airport} — if you're not on the way, go now`;
}

// ── Words in details ────────────────────────────────────────────

/**
 * The number to dial for a run of digits, when it has a phone number's shape — else null. Japanese numbers as
 * written in Japan ("075-585-2420" → +81 75 585 2420), with the country code ("81-75-561-1459", "+81 75 354
 * 0250"), any "+" number, and a US 3-3-4 number. Round 11 found four false or broken ones in her tabs: a hotel
 * confirmation ("4375060342"), a postal code and street number ("104-0061 4-10-3"), a Kyoto number without its
 * "+" (it dialed 81… as a local call), and a restaurant's number run into its street address.
 */
function telFor(written: string): string | null {
  const digits = written.replace(/\D/g, "");
  if (/^\d{3}-\d{4}\b/.test(written) || /^\d{4}-\d{2}-\d{2}$/.test(written)) return null; // postal code, date
  if (written.startsWith("+")) return digits.length >= 10 && digits.length <= 15 ? `+${digits}` : null;
  if (digits.startsWith("0")) return digits.length === 10 || digits.length === 11 ? `+81${digits.slice(1)}` : null;
  if (digits.startsWith("81") && /[\s-]/.test(written)) return digits.length === 11 || digits.length === 12 ? `+${digits}` : null;
  if (/^(1[\s-])?\d{3}[\s-]\d{3}[\s-]\d{4}$/.test(written)) return `+${digits.length === 10 ? "1" : ""}${digits}`;
  return null;
}

/** Split a detail into text and phone numbers, so numbers can be tapped to call. */
export function withPhoneLinks(text: string): { text: string; tel?: string }[] {
  const out: { text: string; tel?: string }[] = [];
  const re = /(\+?\d[\d\s-]{7,}\d)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    // A run can carry on past the number into what follows ("075-585-2420 321-2 Kiyomizu"): the longest
    // leading part, whole groups only, that has a phone number's shape
    const ends = [...m[1].matchAll(/\s+/g)].map((g) => g.index!).concat(m[1].length).reverse();
    let written = "";
    let tel: string | null = null;
    for (const end of ends) {
      written = m[1].slice(0, end);
      if ((tel = telFor(written))) break;
    }
    // A fax, or a number labelled as a booking's ("[# 4375060342]", "Confirmation: …"), is never to be dialed
    const before = text.slice(Math.max(0, m.index - 24), m.index);
    if (!tel || /fax\W*$|(#|confirmation|conf\.)\s*(no\.?|number|#)?\s*:?\s*$|(booking|reservation)\s*(no\.?|number|#)\s*:?\s*$/i.test(before)) continue;
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    out.push({ text: written, tel });
    last = m.index + written.length;
    re.lastIndex = last;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}

/** Larisa's own planning bookkeeping (budgets, placeholders) — shown apart from the day's plan. */
export function isPlanningNote(i: GuideItem) {
  return i.kind === "note" && /\b(budget|placeholder|amount|cost|price|paid|deposit|lose 1 day|nites)\b/i.test(`${i.title} ${i.detail || ""}`);
}

/** The hotel's phone for a night's card, as the plan wrote it once on that stay's own check-in line ("Phone: +84…").
 *  Null for a stay the plan did not write, or whose check-in line has none: never another stay's (Dec 3 2026). */
export function stayPhone(stay: Stay, items: GuideItem[]): string | null {
  if (!stay.planKey) return null;
  const row = items.find((i) => i.sourceRef === `plan:stay:${stay.planKey}:in`);
  const raw = row?.detail?.match(/^Phone: (.+)$/m)?.[1].trim() || null;
  return raw ? phoneShown(raw) : null;
}

/** A Vietnamese number written as one run of digits, spaced the way it is said, with its "+" (Batch 171: the Hanoi
 *  hotels read "+84983888556", and "842462708888" had no "+", so it was not a tap to call). Anything else as written. */
export function phoneShown(raw: string): string {
  if (/\s|-/.test(raw.trim())) return raw;
  const d = raw.replace(/\D/g, "");
  if (!d.startsWith("84") || !(raw.trim().startsWith("+") || d.length === 11 || d.length === 12)) return raw;
  const n = d.slice(2);
  // (a landline: a two-digit area code, 24 Hanoi or 28 Ho Chi Minh City, then 4 and 4; a mobile: 3, 3, 3)
  if (n.length === 10 && n.startsWith("2")) return `+84 ${n.slice(0, 2)} ${n.slice(2, 6)} ${n.slice(6)}`;
  if (n.length === 9) return `+84 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  return `+${d}`;
}

/** An airport as people say it: "Hanoi Noi Bai" and "Narita" as they are; a bare city gets "airport" (Batch 171: "Getting
 *  from Ho Chi Minh City to Hôtel des Arts Saigon" read as going across town). The code in brackets is dropped. */
export function airportWords(name: string): string {
  const bare = name.replace(/\s*\([A-Z]{3}\)$/, "").trim();
  return /airport|international|noi bai|tan son nhat|incheon|narita|haneda|kansai|itami|changi|suvarnabhumi|techo|\bsfo\b|\blax\b/i.test(bare) ? bare : `${bare} airport`;
}

/** Hotels whose last night was the night before this date: one for each hotel. Two parties leaving the same hotel are
 *  one place, never "both" (Dec 3 2026: a second stay at one hotel read "Check out · X or X (the plan lists both)"). */
export function leavingOn(stays: Stay[], date: string) {
  const seen = new Set<string>();
  return stays.filter((s) => {
    const name = s.name.trim().toLowerCase();
    if (ymd(s.checkOutDate) !== date || seen.has(name)) return false;
    seen.add(name);
    return true;
  });
}

/** A check-in or check-out of a stay the plan holds as tentative (Ken, Dec 3 2026: "put tentative next to the name"). */
export function tentativeRow(i: GuideItem, stays: Stay[]) {
  const key = (i.sourceRef || "").match(/^plan:stay:(.+):(?:in|out)$/)?.[1];
  return !!key && stays.some((s) => s.planKey === key && !!s.tentative);
}

/** Several bookings at one hotel that check in, or out, on the same day are ONE row of that day: the reader's own when
 *  one is theirs, else the first, with a line naming the other bookings; "(tentative)" stays beside the booking it
 *  belongs to. Each fact once (Ken, Oct 8 2026). Batch 213, Dec 17 2026: one morning read the same hotel's
 *  check-out three times, once for each of its three bookings. `list` is one day's lines; every row of the group names its
 *  people. The line it adds ("Also checking out: …") is drawn on the closed row by DayPage's ItemRow (alsoLine). */
export function oneRowEachHotel(list: GuideItem[], stays: Stay[], me: string | null | undefined): GuideItem[] {
  const named = (i: GuideItem) => !!i.forWhom && !/^everyone$/i.test(i.forWhom);
  const keyOf = (i: GuideItem) => ((i.kind === "checkin" || i.kind === "checkout") && i.date && named(i) ? `${i.kind}|${ymd(i.date)}|${i.title.trim().toLowerCase()}` : null);
  const groups = new Map<string, GuideItem[]>();
  for (const i of list) { const k = keyOf(i); if (k) groups.set(k, [...(groups.get(k) || []), i]); }
  if (![...groups.values()].some((g) => g.length > 1)) return list;
  return list.flatMap((i) => {
    const k = keyOf(i);
    const g = (k && groups.get(k)) || [i];
    if (g.length < 2) return [i];
    const keep = g.find((x) => isFor(x, me)) || g[0];
    if (i !== keep) return [];
    const others = g.filter((x) => x !== keep).map((x) => `${x.forWhom}${tentativeRow(x, stays) ? " (tentative)" : ""}`);
    return [{ ...keep, detail: [keep.detail, `Also checking ${keep.kind === "checkin" ? "in" : "out"}: ${others.join("; ")}`].filter(Boolean).join("\n") }];
  });
}

/**
 * A check-out the Guide doesn't label gets the party who slept there the night before — so Julie's
 * first morning doesn't open with Ken & Larisa's "Check out · Nagoya Marriott" as if it were hers.
 */
export function withCheckoutWho(list: GuideItem[], date: string, stays: Stay[], items: GuideItem[]): GuideItem[] {
  if (!list.some((i) => i.kind === "checkout" && !i.forWhom)) return list;
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  const lastNight = nightOf(d.toISOString().slice(0, 10), stays, items);
  return list.map((i) => {
    if (i.kind !== "checkout" || i.forWhom) return i;
    const hotel = i.title.replace(/^Check out · /, "").toLowerCase();
    const who = Array.from(new Set(lastNight.stays
      .filter((s) => hotel.includes(s.stay.name.toLowerCase().split(" ")[0]))
      .map((s) => s.who || "Everyone")));
    return who.length === 1 && !/^everyone$/i.test(who[0]) ? { ...i, forWhom: who[0] } : i;
  });
}

/**
 * Larisa's words, readable as a line on a phone — never reworded:
 * a typed arrow ("Hakata - > Nagoya") reads as one; the time already in the time column isn't
 * repeated ("8:30 AM · Meet Backroads 8:30a Courtyard…" → "Meet Backroads, Courtyard…");
 * "see above - " (a pointer to her sheet's row above) is dropped; a bracket she left open is closed.
 */
export function tidyTitle(i: GuideItem): string {
  let t = i.title.replace(/\s*-\s*>\s*/g, " → ");
  // Only a meeting line repeats its own time ("Meet Backroads 8:30a Courtyard…"). Anywhere else a time
  // inside the words carries meaning ("Concludes: 11:30a hotel/12p Kyoto station") and stays.
  if (i.time && i.kind === "meeting") {
    const [h, m] = i.time.split(":").map(Number);
    const h12 = ((h + 11) % 12) + 1;
    const ap = h >= 12 ? "p" : "a";
    const mm = m ? `:${String(m).padStart(2, "0")}` : "(?::00)?";
    t = t.replace(new RegExp(`\\s*~?\\b${h12}${mm}\\s*${ap}\\.?m?\\.?(?![a-z])`, "i"), ", ").replace(/\s*,\s*,?\s*/g, ", ").replace(/,\s*$/, "").trim();
  }
  const pointer = /^see above\s*[-–:]\s*/i;
  if (pointer.test(t)) {
    t = t.replace(pointer, "");
    t = t ? t[0].toUpperCase() + t.slice(1) : t;
  }
  if ((t.match(/\(/g) || []).length > (t.match(/\)/g) || []).length) t = `${t})`;
  return t || i.title;
}

/** A cell that means nothing on its own away from the sheet ("1 day") */
/** Whose name a deadline's booking is under, as people say names ("Booked under Sato, Hana" → "Hana Sato") */
export function bookedByName(i: GuideItem): string | null {
  const m = (i.detail || "").match(/^Booked under ([^\n]+)/m)?.[1]?.trim();
  if (!m) return null;
  const parts = m.split(/\s*,\s*/);
  return parts.length === 2 ? `${parts[1]} ${parts[0]}` : m;
}

/**
 * Whose to-do a booking's deadline is, said to the person looking: "Larisa's to do (booked under Hana Sato)" to Julie,
 * "Booked under your name" to Larisa (round 12: Julie read "Reconfirm the Robuchon dinner … Today is the last day" as
 * hers). Null when the Guide names no one.
 */
export function bookedWords(i: GuideItem, me: string | null | undefined): string | null {
  const name = bookedByName(i);
  if (!name) return null;
  const first = name.split(/\s+/)[0];
  if (samePerson(first, me)) return "Booked under your name";
  // (a free-cancellation window asks nothing of anyone — "Ken's to do" above "Nothing to do unless plans change" said both;
  // user-larisa2, Oct 16)
  if (isFreeCancel(i)) return `Booked under ${name}`;
  return `${first}'s to do (booked under ${name})`;
}

/** A question her Guide asks of the person looking ("1 day to Mashiko-Julie interested?", "X, if Julie isn't interested") */
export function askedOf(i: GuideItem, me: string | null | undefined, today?: string, items?: GuideItem[], tripZone = "Asia/Tokyo"): boolean {
  if (!me) return false;
  // Only while it's still ahead — on or after its day the question is moot (delight audit: "1 day to Shigaraki - Julie
  // interested?" 30 minutes before the van left)
  if (today && i.date && ymd(i.date) <= today) return false;
  // …and only on a day they can be there: never on a Japan date they're still at home (Ken, Oct 10: "is Julie even in
  // Japan when the event happens?" — Mashiko on Oct 13 "X, if Julie isn't interested", while she flies that day)
  if (items && i.date && homeOnJapanDate(items, me, ymd(i.date), tripZone)) return false;
  // Not on a line for someone else, and never from Wander's own notes quoting her (round 12: Ken & Larisa's Mashiko card
  // said "A question for you" to Julie because its "Still open in the Guide: … if Julie isn't interested" quoted her)
  if (i.forWhom && !/^everyone$/i.test(i.forWhom) && !isFor(i, me)) return false;
  return !!askedLine(i, me);
}

/** A deadline that starts something rather than ending it ("cancellation charges start — 60%"): once its day has come
 *  it's in effect, not "Ended" (Oct 10 audit: "Robuchon (Oct 17): cancellation charges start … Ended" read as the dinner
 *  being over) */
export const startsSomething = (i: { title: string }) => /\bcharges?\b[^.]{0,30}\b(start|begin|appl)/i.test(i.title);

/** A to-do under someone else's name who isn't in your party (Larisa's "Reconfirm Robuchon", seen by Julie) — theirs, not
 *  yours to see among your own lines (Oct 10 audit: it led Julie's Home deadlines and sat on her Oct 13 and 14) */
export function othersPartysJob(i: GuideItem, items: GuideItem[], me: string | null | undefined): boolean {
  if (i.kind !== "deadline" || !me) return false;
  const actor = bookedByName(i)?.split(/\s+/)[0];
  if (!actor || samePerson(actor, me)) return false;
  return !(partyOf(items, me) || "").toLowerCase().split(/\s*(?:&|,|\band\b)\s*/).some((n) => samePerson(n, actor));
}
/** A deadline that's yours: it names you, or no one and isn't another party's to-do */
export function deadlineIsMine(i: GuideItem, items: GuideItem[], me: string | null | undefined): boolean {
  if (i.forWhom && !/^everyone$/i.test(i.forWhom)) return isFor(i, me);
  return !othersPartysJob(i, items, me);
}

/** Her own words that ask this person something ("X, if Julie isn't interested") — shown with "A question for you", which
 *  said nothing of what was asked (Oct 10 audit: Julie's Mashiko card showed only the rail sheet's "Ken + Larisa only") */
export function askedLine(i: GuideItem, me: string | null | undefined): string | null {
  if (!me) return null;
  // (her lists say first names: "Julie", not "Julie D.")
  const who = firstNameOf(me).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const own = (i.detail || "").split("\n").filter((l) => !/^(Still open in the Guide|Tabs differ:|For [^:]+: her |Wander matched|Worked out from:)/.test(l)).join("\n");
  const asks = new RegExp(`\\b${who}\\b[^.\\n]{0,20}\\binterested\\?|\\bif ${who} (isn't|is not|wants?)\\b`, "i");
  const line = `${i.title}\n${own}`.split("\n").find((l) => asks.test(l));
  return line ? line.trim().replace(/^[-•·]\s*/, "").slice(0, 160) : null;
}

/** You've reached tonight's place today: tonight's check-in time (yours) has come, or it's evening (Ken, Oct 10: "given
 *  the time of day … you would know that I was already in Hakata at the hotel"). `nowMin`: minutes into today, trip time. */
export function arrivedForTonight(dayLines: GuideItem[], me: string | null | undefined, nowMin: number, lastTrainArrives: number | null = null): boolean {
  // (never while you're still flying in, or within 90 minutes of landing — Julie's check-in is 2:00 PM, her landing 3:00 PM;
  // nor while a booked train of yours today hasn't arrived)
  const landing = dayLines.find((i) => isLanding(i) && !!i.time && isFor(i, me));
  if (landing && nowMin < (mins(landing.time) ?? 0) + 90) return false;
  if (lastTrainArrives !== null && nowMin < lastTrainArrives) return false;
  if (nowMin >= 18 * 60) return true;
  return dayLines.some((i) => i.kind === "checkin" && !!i.time && isFor(i, me) && nowMin >= (mins(i.time) ?? Infinity));
}
/**
 * The lines behind me on a day (Nov 29 2026): everything up to and including my last "anchor", something known to be over.
 * An anchor is a timed line whose time has come; tonight's check-in once it's evening and nothing (a ride still running,
 * a flight, an evening line) says I'm not there yet; or, with no check-in today, the last of the day's lines before dinner.
 * Nothing else is guessed from the hour. `nowMin`: minutes into this day on the trip's clock. Returns line ids.
 */
/** A countdown in words, one for Home and the day page alike (Batch 232r PART TWO, the lead's ruling: "IN 7 HR 59 MIN" at
 *  10:00 AM for a 6:00 PM line). It never says more time than there is (after reader 19: "LEAVE IN 3 HR" with 2 hr 31
 *  min left). More than two hours ahead it says whole hours, rounded down ("in 7 hr" at 7 hr 59 min); two hours or less
 *  it keeps the minutes, a part of a minute not counted ("in 1 hr 40 min", "in 24 min" at 24 min 36 s; under one minute,
 *  "in 1 min"). `minutesWithin`: how far ahead the minutes are kept; leaving for the airport and the flight itself keep
 *  them under six hours (LEAVE_MINUTES_WITHIN: "Leave in 2 hr 31 min"). Nothing ahead: "now". */
export const COUNTDOWN_MINUTES_WITHIN = 120;
export const LEAVE_MINUTES_WITHIN = 360;
export function countdownWords(mins: number, minutesWithin = COUNTDOWN_MINUTES_WITHIN): string {
  if (mins <= 0) return "now";
  const n = Math.max(1, Math.floor(mins));
  if (n > minutesWithin) return `in ${Math.floor(n / 60)} hr`;
  if (n < 60) return `in ${n} min`;
  const h = Math.floor(n / 60);
  const m = n % 60;
  return m ? `in ${h} hr ${m} min` : `in ${h} hr`;
}

/** How long the person's last timed line of the day stays under way from its start, on Home and on the day page alike,
 *  by the one rule below (Batch 232r round two, the lead's ruling: at 7:05 PM Ken was on the 6:00 PM food tour; Home read
 *  "Nothing more on the plan for you today." and the day page had folded it into "Earlier today"). Every other begun
 *  line keeps its hour. */
export const LAST_LINE_HELD_MIN = 180;
/** How long a timed line stays under way when lines with no time follow it before the person's next timed line (Batch
 *  250: Backroads' riding days. "8am Meet outside by the bikes", then the ride, the lunch and the afternoon as lines with
 *  no time). Those lines are lived after it, so it does not keep its whole hour; but it was behind at its own minute,
 *  and a person five minutes late read where to meet under "Earlier today". */
export const FOLLOWED_HELD_MIN = 30;
export function doneThrough(sorted: GuideItem[], me: string | null | undefined, nowMin: number, opts: { tripZone?: string; staysTonight?: boolean; arrivalUnknown?: boolean } = {}): Set<string> {
  const zone = opts.tripZone || "Asia/Tokyo";
  // (a to-do's last day is never behind you: a passed hour must not fold it away)
  const mine = sorted.filter((i) => isFor(i, me) && i.kind !== "deadline");
  const clockOf = (i: GuideItem) => tripClockMinutes(i, zone);
  const endOf = (i: GuideItem) => (i.endTime ? clockOf({ ...i, time: i.endTime }) : clockOf(i));
  const evening = nowMin >= 18 * 60 && !!opts.staysTonight;
  const untimed = mine.filter((i) => !i.time);
  const tailAt = untimed.findIndex(isPlanEveningLine);
  const dayPartLast = (tailAt < 0 ? untimed : untimed.slice(0, tailAt)).slice(-1)[0];
  const hasCheckin = mine.some((i) => i.kind === "checkin");
  let last = -1;
  mine.forEach((i, n) => {
    let anchor = false;
    if (i.time && i.kind !== "checkin" && i.kind !== "deadline") anchor = nowMin >= clockOf(i);
    // (not while the hour I arrive isn't known: arrivalHourUnknown)
    else if (i.kind === "checkin" && evening && !opts.arrivalUnknown && (!i.time || nowMin >= clockOf(i))) {
      const before = mine.slice(0, n);
      anchor = before.every((b) => !isRide(b) || nowMin >= endOf(b))
        && !before.some((b) => b.kind === "flight" && !!b.time)
        && !before.some((b) => !b.time && /\b(evening|night|late)\b/i.test(`${b.title} ${b.detail || ""}`));
    } else if (!hasCheckin && evening && i === dayPartLast) anchor = true;
    if (anchor) last = n;
  });
  // A check-out sits first in the day, so breakfast's hour alone put it behind me (Batch 165: Dec 20 at 8:30 AM folded
  // it under "Earlier today" with the 8:00 breakfast). It is behind me once the day has moved on: a line of mine that
  // is not a meal has begun (Dec 25: the meeting across town), tonight's check-in is behind me, or its own hour has
  // come (with no hour: noon, when hotels want the room back).
  // The line I'm on stays current for an hour after it begins, unless it has its own end or a later line of mine has
  // begun (Batch 171: a traveler at 5:30 PM read his 5:00 PM food tour under "Earlier today", and Home showed nothing for his
  // evening; a person running late looks for the meeting place in that hour). The lines before it are behind me. A
  // flight is behind me once it leaves; a check-in or a to-do is never "under way". A line the day's untimed lines
  // follow before my next timed one keeps FOLLOWED_HELD_MIN, not its hour: those lines are lived after it (Dec 25: the
  // 10:30 meeting, then the tour's orientation and walk; at 11:00 people are in those, not the meeting).
  const lastLine = last >= 0 ? mine[last] : undefined;
  const aside = (i: GuideItem) => ["checkin", "checkout", "deadline"].includes(i.kind);
  const after = mine.slice(last + 1);
  const nextTimedAt = after.findIndex((i) => !!i.time && !aside(i));
  // (the person's last timed line of the day stays LAST_LINE_HELD_MIN from its start, on every Home and day page)
  const followed = (nextTimedAt < 0 ? after : after.slice(0, nextTimedAt)).some((i) => !i.time && !aside(i));
  const keepUntil = (i: GuideItem) => (followed ? clockOf(i) + FOLLOWED_HELD_MIN : i.endTime ? endOf(i) : clockOf(i) + (nextTimedAt < 0 ? LAST_LINE_HELD_MIN : 60));
  const onNow = !!lastLine && !!lastLine.time && !["flight", "checkin", "checkout", "deadline"].includes(lastLine.kind) && nowMin < keepUntil(lastLine);
  const behind = mine.slice(0, onNow ? last : last + 1);
  const movedOn = behind.some((i) => i.kind === "checkin" || (!!i.time && i.kind !== "meal" && i.kind !== "checkout" && nowMin >= clockOf(i)))
    || (onNow && lastLine!.kind !== "meal" && lastLine!.kind !== "checkout");
  const outBy = (i: GuideItem) => (i.time ? clockOf(i) : 12 * 60);
  return new Set(behind.filter((i) => i.kind !== "checkout" || movedOn || nowMin >= outBy(i)).map((i) => i.id));
}

/** My first night in the trip, or a day before it, and Wander holds no flight of mine that gets me there: the hour I
 *  arrive isn't known, so nothing may assume I have (Batch 169: a family landing late read "Anything worth remembering
 *  from today?" and saw their check-in under "Earlier today"). */
export function arrivalHourUnknown(items: GuideItem[], me: string | null | undefined, date: string): boolean {
  const firstNight = items.filter((i) => i.kind === "checkin" && !!i.date && isFor(i, me)).map((i) => ymd(i.date)).sort()[0];
  return !!firstNight && date <= firstNight && !items.some((i) => i.kind === "flight" && !!i.date && ymd(i.date) <= firstNight && isFor(i, me));
}

/** What "Next" lists on a day: my lines not behind me, up to the next one with a time. A hotel line alone is no list. */
export function todayInOrder(sorted: GuideItem[], me: string | null | undefined, nowMin: number, opts: { tripZone?: string; staysTonight?: boolean; arrivalUnknown?: boolean } = {}): { lines: GuideItem[]; nextTimed: GuideItem | null } {
  const done = doneThrough(sorted, me, nowMin, opts);
  const remaining = sorted.filter((i) => isFor(i, me) && !done.has(i.id) && i.kind !== "deadline");
  const nextTimed = remaining.find((i) => !!i.time && i.kind !== "checkin" && i.kind !== "checkout") || null;
  const head = nextTimed ? remaining.slice(0, remaining.indexOf(nextTimed)) : remaining;
  return { lines: head.some((i) => i.kind !== "checkin" && i.kind !== "checkout") ? head : [], nextTimed };
}

/** A line with no time that only gets you to tonight's city ("Karatsu to Hakata 1.5 hrs", "Karatsu → Hakata · Local
 *  train") — behind you once you've arrived */
export function getsYouTo(title: string, city: string): boolean {
  if (!city) return false;
  // (her sheet's own arrows too: "Hakata - > Nagoya")
  const m = title.match(/(?:→|-\s*>|\bto\b)\s*([^·(,\n]+)/i);
  const dest = (m?.[1] || "").trim();
  // Nov 29 2026: accent-safe and short names too ("Flight to Hué" never matched: "Hué" is 3 letters and \b fails at "é")
  const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  const cityPlain = plain(city).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return !!dest && (sameThing(dest, city) || (!!cityPlain && new RegExp(`(^|[^\\p{L}\\p{N}])${cityPlain}([^\\p{L}\\p{N}]|$)`, "u").test(plain(dest))));
}

/** A line in her own voice ("AI estimates our arrival … and your arrival") shown to someone else is quoted and said to be
 *  hers — read bare, "our arrival" was Andy's (journeys check, Oct 10). To her, or a line already saying whose, as it is. */
export function inHerVoice(line: string, me: string | null | undefined, owner: string | null | undefined): string {
  return speaksAsHer(line, me, owner) ? `${owner || "Larisa"}'s note: “${line.trim()}”` : line;
}
/** Her line speaks in her own voice ("our", "your", "we") and the person looking isn't her */
export function speaksAsHer(line: string, me: string | null | undefined, owner: string | null | undefined, plan: boolean = isPlanTrip()): boolean {
  // Nov 29 2026: a plan trip has no guide owner, so its lines are plain words, never "Larisa's words"
  if (plan && !owner) return false;
  if (me && samePerson(owner || "Larisa", me)) return false;
  if (!/\b(our|we|we're|we'll|us|your|you|you're|you'll)\b/i.test(line)) return false;
  return !/^(Larisa|her|Ken|Andy|Julie|Still open|Tabs differ|For |“)/i.test(line.trim());
}

/** That question in parts, for saying it plainly (Oct 10 re-audit): what she asks about (the line's own name, without
 *  "Maybe:" or the asking words), the cell that asks — null when the name itself asks ("1 day to Shigaraki - Julie
 *  interested?") — and the row's other cells as she wrote them ("Ceramics town day trip", "Interested: Larisa") */
export function askedParts(i: GuideItem, me: string | null | undefined): { subject: string; cell: string | null; rest: string[] } | null {
  const line = askedLine(i, me);
  if (!line || !me) return null;
  const who = firstNameOf(me).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const asks = new RegExp(`\\b${who}\\b[^.\\n]{0,20}\\binterested\\?|\\bif ${who} (isn't|is not|wants?)\\b`, "i");
  const inName = asks.test(i.title);
  const subject = (inName ? i.title.replace(new RegExp(`\\s*[-–—:,]?\\s*${who}\\b[^.\\n]{0,20}\\binterested\\?\\s*$`, "i"), "") : i.title)
    .replace(/^maybe:\s*/i, "").trim() || i.title;
  if (inName) return { subject, cell: null, rest: [] };
  const cells = line.split(/\s+·\s+/);
  const cell = cells.find((c) => asks.test(c)) || line;
  return { subject, cell, rest: cells.filter((c) => c !== cell) };
}

/** A title that says nothing on its own: "2 nights", "1/2 day", "see above - 1/2 day" (round 10: a bare
 * "1/2 day" on Home meant nothing). Home never shows one; a day screen keeps it when her note hangs on it. */
export function isFragmentTitle(i: GuideItem) {
  return ["plan", "note"].includes(i.kind) && /^\s*(see above\s*[-–]?\s*)?[\d/½]+\s*(day|days|nite|nites|night|nights)\s*$/i.test(i.title);
}
export function isFragment(i: GuideItem) {
  return isFragmentTitle(i) && !(i.detail || "").trim();
}

/**
 * A check-out line. When the Guide lists more than one place for the night before, don't pick one:
 * "Check out · Shiraume or Four Seasons Hotel Kyoto (the Guide lists both)".
 */
export function itemTitle(i: GuideItem, stays: Stay[], date: string) {
  // (the word sits beside the hotel's name; the name itself is never changed)
  const mark = tentativeRow(i, stays) ? " (tentative)" : "";
  // A check-in on a night the Guide lists more than one place stays an open question
  if (i.kind === "checkin") {
    const tonight = stays.filter((s) => s.checkInDate && s.checkOutDate && ymd(s.checkInDate) <= date && date < ymd(s.checkOutDate));
    const others = tonight.filter((s) => !i.title.toLowerCase().includes(s.name.toLowerCase().split(" ")[0]));
    if (tonight.length > 1 && others.length) return `${i.title}${mark} (the ${isPlanTrip() ? "plan" : "Guide"} also lists ${others.map((s) => s.name).join(" and ")} for tonight)`;
  }
  if (i.kind !== "checkout") return `${tidyTitle(i)}${mark}`;
  const leaving = leavingOn(stays, date);
  if (leaving.length > 1) return `Check out · ${leaving.map((s) => s.name).join(" or ")} (the ${isPlanTrip() ? "plan" : "Guide"} lists both)`;
  return `${i.title}${mark}`;
}

/** What a check-out waits on, as a sentence's subject: a flight is "The flight to Ho Chi Minh City" (Batch 171's walk:
 *  the line quoted "“VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → …” is at 10:00 AM"); anything else, its title in quotes. */
export function leaveByName(by: GuideItem, stays: Stay[], date: string): string {
  const route = by.kind === "flight" && !isLanding(by) ? flightRoute(by) : null;
  const to = route?.to.replace(/\s*\([A-Z]{3}\).*$/, "").replace(/,\s*Terminal\s*\w+\s*$/i, "").trim();
  return to ? `The flight to ${to}` : `“${itemTitle(by, stays, date)}”`;
}

/**
 * Where a line came from, in words a traveler uses:
 * "Itinerary · Description (row 45) + Itinerary · Notes (row 47)" → "Larisa's Guide, Itinerary tab".
 */
/**
 * Her tab's name as people can read it. The saved copy of her sheet cuts every tab name at 31 letters (the file
 * format's limit, not hers): "Tokyo Day 2 Kappabashi & Akihab". A cut name ends at its last whole word, with "…", so
 * it reads as shortened rather than broken (delight audit: Larisa read her own clipped names as Wander's mistake).
 */
export function tabLabel(name: string): string {
  const n = name.trim();
  if (n.length < 31) return n;
  const whole = n.replace(/\s*\S*$/, "").replace(/[\s&,\-–(+]+$/, "");
  return whole.length >= 10 ? `${whole}…` : n;
}

/** A plan trip's source names as they are said to this person: as stored ("Larisa's notes", "Backroads' itinerary"), and
 *  "your notes" to the person whose name starts one (S2d). A " + " joined source counts as its parts. */
export function planSourceNames(sources: string[], me?: string | null, capital = false): string[] {
  const own = me && me.trim() ? new RegExp(`^${me.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}'s `, "i") : null;
  const parts = sources.flatMap((s) => s.split(" + ")).map((p) => p.trim()).filter(Boolean);
  return Array.from(new Set(parts)).map((p, k) => (own && own.test(p) ? p.replace(own, capital && k === 0 ? "Your " : "your ") : p));
}

export function friendlySource(source: string, me?: string | null, plan: boolean = isPlanTrip()) {
  // A plan trip names the source as stored; no tab, no Guide (S2d)
  if (plan) {
    const names = planSourceNames([source], me);
    return names.length ? `From ${names.join(" and ")}` : "From the plan";
  }
  const parts = source.split(" + ").map((p) => {
    const shot = p.match(/^Screenshot in (.+)$/i);
    if (shot) return `a screenshot in the ${tabLabel(shot[1])} tab`;
    // Text read from a tab (often a pasted email, but not always): name the tab, claim nothing more
    const pasted = p.match(/^(.+?) \(pasted text\)$/i);
    if (pasted) return `the ${tabLabel(pasted[1])} tab`;
    const tab = p.replace(/\s*\(row \d+\)/gi, "").split(" · ")[0].trim();
    return `the ${tabLabel(tab)} tab`;
  });
  return `From ${voiceFor(me).guide} — ${Array.from(new Set(parts)).join(" and ")}`;
}

/**
 * Something to search in Maps when the Guide names a place but gives no address:
 * a meeting point or a tour start, in Larisa's words minus the time.
 */
export function mapsQueryFor(i: GuideItem): string | null {
  if (i.place) return i.place;
  // A booked meal: its name with the street part of her address column ("Address: Hassun · 京都府… · (5 min walk…)")
  if (i.kind === "meal") {
    const addr = (i.detail || "").match(/^Address: ([^\n]+)/m)?.[1];
    if (!addr) return null;
    // A phone number is never the street (round 9: "<restaurant> · 075-000-0000 · 1-2 Some-cho…"
    // searched Maps for the phone number)
    // Nor is the name said again (round 11: "TAPAS MOLECULAR BAR [タパス モラキュラーバー · Mandarin Oriental" searched
    // the name twice, with half a bracket, and left out the hotel it's in)
    const name = i.title.split("\n")[0];
    const segs = addr.split(" · ").map((s) => s.replace(/\s*[[(（【][^\])）】]*$/, "").trim())
      .filter((s) => s && !/^\(/.test(s) && !/^(?:tel\.?\s*)?[+\d][\d\s\-().]{6,}$/i.test(s) && !s.toLowerCase().startsWith(name.toLowerCase()));
    const street = segs.find((s) => /\d/.test(s)) || segs[0];
    return street ? `${name}, ${street}` : null;
  }
  if (i.kind !== "meeting" && i.kind !== "tour") return null;
  // The place in her words: "Meet Backroads 8:30a Courtyard by Marriott Tokyo Station" → "Courtyard by Marriott Tokyo Station"
  let text = i.title.replace(/~?\b\d{1,2}(:\d{2})?\s*-?\s*\d{0,2}(:\d{2})?\s*[ap]m?\b/gi, " ").replace(/\bmeet(ing)?\b/gi, " ").replace(/\s{2,}/g, " ").trim();
  const at = text.match(/\b(?:at|@)\s+(.+)$/i);
  if (at) text = at[1];
  // A tour line only names a place with "at …"; otherwise it's the tour's name, not somewhere to go
  else if (i.kind === "tour") return null;
  text = text.replace(/^backroads\s+/i, "").trim();
  // ("Collect luggage at hotel": the word alone names no place, and Maps would search for any hotel. Batch 165)
  if (/^(?:the |our |your )?(?:hotel|ryokan|airport|station)$/i.test(text)) return null;
  return text.length > 3 ? text : null;
}

// Google Maps (Ken, Oct 15: "Apple Maps sent us to the wrong place for dinner tonight. Putting address into Google Maps
// went to right place. Please have the map link go to Google Maps if you can." Wander's link held the booking's own
// address — "Yakiniku Yazawa Tokyo, Toin Yaesu Building 1F, 5-10 Yaesu 1-chome…" — and Apple Maps read it as somewhere
// else). Opens the Google Maps app when it's on the phone, else Google Maps in the browser.
export const mapsLink = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
/** Her own Apple Maps links in her cells, as the same search or route in Google Maps; any other link as it is. (Her
 *  Apple Maps guides — maps she made in Apple Maps — aren't searches and stay Apple's.) */
export function toGoogleMaps(url: string): string {
  try {
    const u = new URL(url);
    if (!/(^|\.)maps\.apple\.com$/.test(u.hostname) || /^\/guides\//.test(u.pathname)) return url;
    const to = u.searchParams.get("daddr");
    if (to) {
      const how = ({ w: "walking", r: "transit", d: "driving" } as Record<string, string>)[u.searchParams.get("dirflg") || ""];
      const from = u.searchParams.get("saddr");
      return `https://www.google.com/maps/dir/?api=1${from ? `&origin=${encodeURIComponent(from)}` : ""}&destination=${encodeURIComponent(to)}${how ? `&travelmode=${how}` : ""}`;
    }
    const q = u.searchParams.get("q") || u.searchParams.get("address") || u.searchParams.get("ll");
    return q ? mapsLink(q) : url;
  } catch { return url; }
}

/** What a link opens, in words ("Link ↗" said nothing): "Michelin page", "Booking page", "Map", "Website" */
export function linkLabel(url: string): string {
  if (/michelin/i.test(url)) return "Michelin page";
  if (/tablecheck|pocket-concierge|omakase|opentable|resy|booking|reserv/i.test(url)) return "Booking page";
  if (/maps\.(apple|google)|google\.[a-z.]+\/maps|goo\.gl\/maps|maps\.app/i.test(url)) return "Map";
  if (/tabelog/i.test(url)) return "Tabelog page";
  if (/(^|\/\/|\.)google\.[a-z.]+\/search/i.test(url)) return "Google search";
  // (a maybe's pasted link — Maybes, Oct 2 2026)
  if (/instagram\.com/i.test(url)) return "Instagram post";
  if (/tiktok\.com/i.test(url)) return "TikTok";
  if (/youtube\.com|youtu\.be/i.test(url)) return "Video";
  return "Website";
}

// Words that don't pick out one place ("lunch", "taxi") — two lines sharing only these aren't the same thing
const PLAN_WORDS = new Set(["hotel", "the", "ryokan", "residence", "tokyo", "kyoto", "resort", "inn", "and", "lunch", "dinner",
  "breakfast", "brunch", "light", "reservation", "visit", "stop", "return", "leave", "taxi", "board", "reserved", "arrive",
  "depart", "check", "collect", "luggage", "complimentary", "transfer", "station", "market", "street", "walk", "with", "from",
  "into", "back", "toward", "towards", "optional", "easy", "focused", "additional", "traditional", "private", "shower",
  "change", "rest", "split", "groups", "tour", "day", "trip", "then", "after", "before", "early", "late", "time", "flight",
  "train", "gallery", "cafe", "museum", "shop", "michelin", "star", "stars", "japanese", "style"]);
/** "Café ENSOU lunch" → ["ensou"] (the same rule the Guide reader uses to see two tabs name one thing) */
export function distinctWords(s: string): string[] {
  return Array.from(new Set(s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !PLAN_WORDS.has(w) && !/^\d+$/.test(w))));
}
/** Two lines about the same thing: they share a word that names it ("Hassun" and "Hassun — Michelin 1★…") */
// (and a name written as two words in one tab and one in another: "Team Lab Kyoto" / "TeamLab Biovortex Kyoto" — round 13:
// Oct 27's Home listed both at 11:00 AM)
const joinedPairs = (s: string) => {
  const t = s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
  return t.slice(1).map((x, i) => t[i] + x).filter((w) => w.length > 5 && !PLAN_WORDS.has(w));
};
export const sameThing = (a: string, b: string) => {
  const wa = distinctWords(a), wb = distinctWords(b);
  return wa.some((x) => wb.includes(x)) || joinedPairs(a).some((x) => wb.includes(x)) || joinedPairs(b).some((x) => wa.includes(x));
};

/**
 * A line of her plan said again at the same time as another Guide line: it names the same thing
 * ("Hassun — Michelin…" beside Hassun) or is only a general word ("Flight" beside UA34 at 6:35 PM).
 */
export const saidAgain = (block: GuideItem, other: GuideItem) =>
  !!block.time && block.time === other.time && (sameThing(other.title, block.title)
    // only a one- or two-word general line ("Flight") — "Complimentary Residence transfer to Kyoto Station"
    // also has no distinctive word, and was taken for the noon check-out said again
    || (distinctWords(block.title).length === 0 && block.title.trim().split(/\s+/).length <= 2));

const hm = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** When a line of her plan ends: its own end, else when her next timed line starts, else half an hour on */
export function planLineEnd(b: GuideItem, blocks: GuideItem[]): number {
  return planLineEndSaid(b, blocks) ?? hm(b.time!) + 30;
}
/**
 * The end her plan itself gives a line — its own, or her next timed line's start — or null. Only this is ever said
 * on screen: the half hour above is Wander's guess for what's "now", and "until about 6:30 PM" after her "~6:00 PM
 * Hana Soufflé … stroll" read as her plan (round 15).
 */
export function planLineEndSaid(b: GuideItem, blocks: GuideItem[]): number | null {
  if (b.endTime) return hm(b.endTime);
  const start = hm(b.time!);
  return blocks.filter((x) => x.time && hm(x.time) > start).map((x) => hm(x.time!)).sort((a, c) => a - c)[0] ?? null;
}
/**
 * The line her plan has you on right now: your name on it, or nobody's outside a split — never a line
 * whose group isn't named. One rule for Home, Now and the day screen ("~11:30 Collect luggage" has no end
 * time; it runs until her next line).
 */
export function currentPlanLine(blocks: GuideItem[], nowMin: number, me: string | null | undefined): GuideItem | undefined {
  const noOwner = ownerlessInSplit(blocks);
  return blocks.filter((b) => b.time && hm(b.time) <= nowMin && nowMin < planLineEnd(b, blocks) && isFor(b, me) && !noOwner.has(b.id))
    .sort((a, c) => hm(a.time!) - hm(c.time!)).pop();
}

/**
 * A line another of her tabs puts at another time, while a line at this very time agrees across her tabs — it's never
 * "Next" or "Now"; it stays in the day with its difference said (Sweep A, Oct 28 at 8 PM: Next read "NOW — 8:00 PM ·
 * Cafe Ensou", the Shigaraki lunch café her Dining Resos tab also lists at 8 PM, under "Now · Enyuan Kobayashi")
 */
export function outvoted(i: GuideItem, items: GuideItem[]): boolean {
  // (the other tab's time, when it's another time — "has “Café ENSOU lunch” at 1:00–2:30 PM")
  const at = (i.detail || "").match(/(?:^|\n)Tabs differ: .+ has .+ at (\d{1,2}):(\d{2})(?:\s*[–-]\s*\d{1,2}:\d{2})?\s*([AP]M)/);
  if (!i.time || !at) return false;
  if ((Number(at[1]) % 12 + (at[3] === "PM" ? 12 : 0)) * 60 + Number(at[2]) === hm(i.time)) return false;
  return items.some((o) => o !== i && o.time === i.time && ["meal", "block", "reservation", "tour"].includes(o.kind)
    && !/(^|\n)Tabs differ: /.test(o.detail || "") && !sameThing(o.title, i.title));
}

/**
 * Your booked meal, under way: from its booked time for two hours, until a later timed line of yours starts. It leads
 * "Now" over her plan line at the same hour — the booking is what you hold (Sweep B, Oct 17: at 5:45 Larisa's Next was
 * "LeTable de Joel Robuchon - 1F · Confirmation DDTGKE"; at 6:05 her plan's "Gastronomy “Joël Robuchon” (Ebisu)" took
 * over with no confirmation, and at 6:30 the dinner was gone from Home).
 */
/** The words after the meal under way's name. A line of the plan's day with no confirmation carries a time someone
 *  suggested, so it is the time alone; any other meal is a booking (Batch 165: "Leisurely breakfast at Hôtel des Arts,
 *  booked for 8:00 AM" on a time she only suggests). */
export function mealTimeWords(i: GuideItem): string {
  const suggested = /^plan:day:/.test(i.sourceRef || "") && !(i.confirmation || "").trim();
  return suggested ? `, ${clock(i.time!)}` : `, booked for ${clock(i.time!)}`;
}

export function mealUnderWay(items: GuideItem[], nowMin: number, me: string | null | undefined): GuideItem | undefined {
  const mine = items.filter((i) => !!i.time && isFor(i, me));
  const meal = mine.filter((i) => i.kind === "meal" && hm(i.time!) <= nowMin && nowMin < hm(i.time!) + 120 && !outvoted(i, items))
    .sort((a, b) => hm(b.time!) - hm(a.time!))[0];
  if (!meal) return undefined;
  const laterStarted = mine.some((i) => i !== meal && !["meal", "deadline"].includes(i.kind) && hm(i.time!) > hm(meal.time!) && hm(i.time!) <= nowMin);
  return laterStarted ? undefined : meal;
}

/**
 * The line under way right now that names no one while the group is split (Maruni Toryo 10:35–11:35 on
 * Oct 28) — said as "now", with its group left unsaid. Round 7: at 10:40 Home and Now said nothing at all.
 */
export function currentUnownedLine(blocks: GuideItem[], nowMin: number): GuideItem | undefined {
  const noOwner = ownerlessInSplit(blocks);
  return blocks.filter((b) => b.time && noOwner.has(b.id) && hm(b.time) <= nowMin && nowMin < planLineEnd(b, blocks))
    .sort((a, c) => hm(a.time!) - hm(c.time!)).pop();
}

/** Her pasted map links can be a Google search of a Maps address — the Maps address is what she meant */
export function unwrapSearchLink(url: string): string {
  try {
    const u = new URL(url);
    if (/(^|\.)google\.[a-z.]+$/i.test(u.hostname) && u.pathname === "/search") {
      const q = u.searchParams.get("q") || "";
      // Encoded twice in her cell (Gemini's links: "maps.apple.com/%253Fq%253DOchanomizu…"), one decode
      // leaves "/%3Fq%3D…", which Maps can't read (round 9: "Find in Maps" was a dead link)
      if (/^https?:\/\//i.test(q)) return /%3[fd]/i.test(q) ? safeDecode(q) : q;
    }
  } catch { /* not a URL */ }
  return url;
}
const safeDecode = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };

/**
 * How Wander speaks of the Guide and its owner to the person looking: to Larisa herself it's "your Guide", "Your tabs
 * differ"; to everyone else "Larisa's Guide", "Her tabs differ" (delight audit: on Larisa's own phone Wander said
 * "Larisa's notes ›", "worth checking with Larisa" — "Wander doesn't know who I am").
 */
export function voiceFor(me: string | null | undefined, owner: string | null | undefined = "Larisa", plan: boolean = isPlanTrip()) {
  const name = owner || "Larisa";
  const mine = !!me && me.trim().toLowerCase() === name.toLowerCase();
  // (S2d: whole phrases, so no site glues "Guide" or "plan" onto a token. A sheet trip's values are exactly what
  // the glued words made; a plan trip says "the plan" for all of them.)
  const whose = mine ? "your" : `${name}'s`;
  const Whose = mine ? "Your" : `${name}'s`;
  const herW = mine ? "your" : "her";
  const HerW = mine ? "Your" : "Her";
  return {
    mine,
    /** True on a trip built from a plan: its words never say Guide, sheet or tab */
    plan,
    /** "Larisa's Guide" / "your Guide" (a plan trip: "the plan") */
    guide: plan ? "the plan" : mine ? "your Guide" : `${name}'s Guide`,
    /** The same at the start of a sentence: "Larisa's Guide" / "Your Guide" / "The plan" */
    Guide: plan ? "The plan" : mine ? "Your Guide" : `${name}'s Guide`,
    /** "her Guide" / "your Guide" / "the plan", and capitalised */
    herGuide: plan ? "the plan" : `${herW} Guide`,
    HerGuide: plan ? "The plan" : `${HerW} Guide`,
    /** "Larisa's plan" / "your plan" / "the plan", and capitalised */
    ownersPlan: plan ? "the plan" : `${whose} plan`,
    OwnersPlan: plan ? "The plan" : `${Whose} plan`,
    /** "her plan" / "your plan" / "the plan", and capitalised */
    herPlan: plan ? "the plan" : `${herW} plan`,
    HerPlan: plan ? "The plan" : `${HerW} plan`,
    /** "her" / "your" (her plan, her tabs) */
    her: mine ? "your" : "her",
    Her: mine ? "Your" : "Her",
    /** "Larisa's" / "your" (Larisa's plan, Larisa's note) */
    owners: mine ? "your" : `${name}'s`,
    Owners: mine ? "Your" : `${name}'s`,
    /** "worth checking with Larisa" / "worth a second look" */
    checkWith: mine ? "worth a second look" : `worth checking with ${name}`,
    /** Words Wander wrote about her Guide ("the stop her tab lists", "her Itinerary tab agrees", "Larisa's Guide"),
     *  said to her as "your …" — her own cell text is never touched, only these phrasings */
    say: (text: string) => !mine ? text : capitalPut(text
      .replace(/worth checking with [A-Z][a-z]+/g, "worth a second look")
      // (not the second of two names — "Ken and Larisa's flight" became "Ken and your flight"; verify 5)
      .replace(new RegExp(`(?<!(?:and|&) )\\b${name}'s\\b`, "g"), `${PUT}your`)
      .replace(new RegExp(`\\b${name} (${Object.keys(BASE_VERB).join("|")})\\b`, "g"), (_m, verb) => `${PUT}you ${BASE_VERB[verb]}`)
      .replace(new RegExp(`\\b(for|with|to|by|from|of) ${name}\\b`, "g"), "$1 you")
      .replace(/\b([Hh])er (Guide|tab's|tabs?|Itinerary|Activities tab|Dining Resos|Rail|Backroads|day tab|plan|estimate|other tabs|lines?|notes?|travel line|hotel notes|forecast|pictures?|maps?|words|“)/g, (_m, h, what) => `${h === "H" ? "Your" : "your"} ${what}`)
      .replace(/\b([Ss])he (added|wrote|put|made|lists|marks|notes|names|gives|says|calls|has|is|was)\b/g, (_m, s, verb) => `${s === "S" ? "You" : "you"} ${BASE_VERB[verb] || verb}`)),
  };
}

/** A verb after "Larisa" / "she", as it reads after "you" ("Larisa notes is likely kaiseki" → "you note …") */
const BASE_VERB: Record<string, string> = {
  notes: "note", marks: "mark", lists: "list", names: "name", gives: "give", says: "say", calls: "call", adds: "add",
  writes: "write", wants: "want", plans: "plan", has: "have", is: "are", was: "were",
};

/** A "you"/"your" Wander put in place of a name gets a capital where it opens a sentence ("Larisa's line marks…" →
 *  "Your line marks…"); every other word, hers included, is left exactly as it was */
const PUT = "\u0001";
const capitalPut = (t: string) => t
  .replace(new RegExp(`(^|[.!?]\\s+|—\\s+|:\\s+|“)${PUT}y`, "g"), "$1Y")
  .split(PUT).join("");

/** A "tabs differ" note in words: "Her tabs differ — …", or "Her tab says two things — …" when both are in one tab
 *  (round 13: Oct 25's stop list and booking picture are both in her Kyoto Sun tab) */
export function differWordsFor(d: string, v: ReturnType<typeof voiceFor>, addressAt?: string): string {
  const within = /^within this tab — /.test(d);
  let rest = d.replace(/^within this tab — /, "").replace(/^her /, "").replace(/\bher\b/g, v.her);
  // Where no address shows beside it, "this address is her Dining Resos tab's" points at nothing (Oct 15 review, Julie's
  // Home): say where the booking's address is
  if (addressAt) rest = rest.replace(/this address is (\w+) (.+?) tab's\.?$/, (_m, who, tab) => `${who} ${tab} tab gives another address — ${addressAt}.`);
  return within ? `${v.Her} tab says two things — ${rest}` : `${v.Her} tabs differ — ${rest}`;
}

/** A free-cancellation window (not a reconfirmation): it asks nothing of anyone unless plans change (round 13: Julie read
 *  "Free cancellation ends · Imperial Hotel · Yours" and wondered what she had to do) */
export const isFreeCancel = (i: { title: string }) => /free cancel|cancel(lation)? free|last day to cancel/i.test(i.title) && !/reconfirm/i.test(i.title);
export const FREE_CANCEL_WORDS = "Nothing to do unless plans change.";

/** A confirmation that leads with whose it is reads as one name ("Ken & Larisa AbcXyz12" → "Larisa Abc…"):
 *  "Ken & Larisa: AbcXyz12" (round 13; invented code) */
export const confirmationWords = (c: string) => c.replace(/(^|[;·,]\s*)([A-Z][a-z]+ (?:&|and) [A-Z][a-z]+)\s+(?=[A-Za-z0-9-]{5,})/g, "$1$2: ");

/** The group a picture in her tab lists a line under, when her table names no one ("You & Julie (morning)") — the
 *  reader quotes it in the line's detail (round 13) */
export const PICTURE_GROUP = /^A picture in her tab lists this under “([^”]+)”.*$/m;
export const pictureGroupOf = (i: { detail?: string | null }) => (i.detail || "").match(PICTURE_GROUP)?.[1] || null;
/** Her picture's "You" isn't the reader (round 15: on Andy's phone "lists it under “You & Julie”" read as Andy). Who it
 *  is stays unnamed, as Scout is told (round 13) — said only that it isn't you. */
/** Sweep A (Oct 10): "that “you” is her map's, not you" asked Julie to untangle three "you"s, and never said her own name
 *  was there — now: when your name is in its heading, it says so; otherwise the heading is marked as her picture's words. */
export const pictureYou = (g: string, v: ReturnType<typeof voiceFor>, me?: string | null) =>
  (namesMe(g, me) ? " — your name is in it" : !v.mine && /\byou\b/i.test(g) ? ` (${v.her} picture's words)` : "");

/** "Her Guide doesn't name the group for this line" — or, when a picture in her tab does, the picture's own words
 *  (round 13: Wander said her Guide didn't name it; her Kyoto map lists "You & Julie") */
export function noGroupWords(i: { detail?: string | null }, v: ReturnType<typeof voiceFor>, me?: string | null): string {
  const g = pictureGroupOf(i);
  return g ? `${v.HerPlan} names no group here; a picture in ${v.her} tab puts it under “${g}”${pictureYou(g, v, me)}`
    : `${v.HerGuide} doesn't name the group for this line`;
}

/** Her Itinerary note on a hotel's row — about that stay, not the day's line (round 12: Oct 27 was quoted as the Four
 *  Seasons room type). Listed with the day, never quoted as "In her Itinerary for today". */
export const besideHotel = (i: GuideItem) => /^Beside .+ in her Itinerary$/m.test(i.detail || "");

/** Every address in her link cell, each ready to open — a cell can hold two on separate lines (round 12: Oct 27's
 *  "Michelin page" joined a Michelin address and a Google search into one dead link) */
export function linksIn(link: string | null | undefined): string[] {
  const urls = (link || "").split(/\s+/).filter((u) => /^https?:\/\/\S+$/i.test(u)).map(unwrapSearchLink).map(toGoogleMaps);
  return [...new Set(urls)];
}

/**
 * Web addresses in her words, as short links named for their site ("michelin.com ↗") — a raw address ran to
 * 395 characters, a dozen lines at large text, and couldn't be tapped (round 10). Her Google-wrapped map links
 * are unwrapped to the place itself.
 */
export function withWebLinks(text: string): { text: string; url?: string }[] {
  const parts: { text: string; url?: string }[] = [];
  let at = 0;
  // "www.robuchon.jp" in a pasted email signature is an address too (round 11: shown as plain text three times)
  for (const m of text.matchAll(/https?:\/\/[^\s<>"']+|(?<![\w@./-])www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+[^\s<>"']*/gi)) {
    const raw = m[0].replace(/[.,;:)\]]+$/, "");
    const start = m.index ?? 0;
    if (start > at) parts.push({ text: text.slice(at, start) });
    const url = unwrapSearchLink(/^www\./i.test(raw) ? `https://${raw}` : raw);
    let site = "link";
    try { site = new URL(url).hostname.replace(/^www\./, ""); } catch { /* keep "link" */ }
    // A Google map or search says what opens (round 11: "google.com ↗" for her Ippudo map and her day's route)
    if (/^google\.[a-z.]+$/.test(site)) {
      site = /\/maps\/dir\//.test(url) ? "Google Maps route" : /\/maps\b|[?&]q=.*maps/.test(url) ? "Google Maps" : /\/search\b/.test(url) ? "Google search" : site;
    }
    parts.push({ text: `${site} ↗`, url });
    at = start + raw.length;
  }
  if (at < text.length) parts.push({ text: text.slice(at) });
  return parts;
}

/** Her words that differ between tabs, on the line itself ("Tabs differ: her Itinerary tab says …") — not when the other
 *  tab's words are a to-do she marked done (tourist66, Oct 29 after the HARUKA left: "Itinerary tab says 'Book 1:30p
 *  Haruka from Kyoto to KIX - DONE'" on the list and in Play). Ken (Oct 14): "if it is done or out of date, you don't
 *  show it". (The same mark as an open question's, below.) */
const MARKED_DONE = /(?:^|[—–:(\[,]\s*|\s-\s*)(?:done|completed?|resolved|sorted)\b|\b(?:done|completed?|resolved|sorted)\s*(?:[)\].!]|$)|[✓✔☑✅]/i;
/** Her words without a part she marked done — her note for the Tokyo stay ended "- ASK KENJI TO INTEGRATE THE 2 TOURS AND
 *  FINISH 3:45-4p AT TRAIN — DONE" (fresh check, Oct 17). Parts are her " - " pieces and lines; nothing else changes. */
export const withoutDone = (text: string) => text.split("\n").map((l) => l.split(/\s+-\s+/).filter((part) => !MARKED_DONE.test(part)).join(" - ")).filter((l) => l.trim()).join("\n");
export const tabsDiffer = (i: GuideItem) => (i.detail || "").split("\n").filter((l) => l.startsWith("Tabs differ: ")).map((l) => l.slice(13))
  .filter((d) => !(d.match(/"([^"]+)"|“([^”]+)”/g) || []).some((q) => MARKED_DONE.test(q.slice(1, -1))));

/** A hotel is found by its name and city ("Imperial Hotel, Tokyo, Japan"). A bare district address
 *  ("Chiyoda City") put the pin on the Imperial Palace grounds, over a kilometre away. */
export function stayMapsQuery(stay: { name: string; address?: string | null }, city?: string | null, country?: string | null, plan: boolean = isPlanTrip()): string {
  const name = stay.name.trim();
  const hasCity = city && name.toLowerCase().includes(city.toLowerCase());
  // (S3 fix 5: the stay's city's own country; none stated is Japan on a sheet trip and nothing on a plan trip)
  return [name, hasCity ? null : city, country || (plan ? null : "Japan")].filter(Boolean).join(", ");
}

/** The country of a city by id, for a hotel's search ("Hanoi" → "Vietnam"); null when the city has none */
export const countryOfCity = (cities: { id: string; country?: string | null }[] | undefined, id?: string | null): string | null =>
  (id ? cities?.find((c) => c.id === id)?.country : null) || null;

/** Does this country get a Train button beside Walk and Taxi? Japan does; no country (a sheet trip) does (S3 fix 6) */
export const countryHasTrain = (country?: string | null): boolean => !country || /^japan$/i.test(country.trim());

/**
 * The time of day a deadline falls, when its words say ("by 15:00", "11:59 PM", "3pm"), in minutes
 * after midnight local time. Null when no time is stated (then it lasts the whole day).
 */
export function deadlineMinutes(i: GuideItem): number | null {
  // (E1: the row's own time first; the words are read only when it has none)
  const own = i.time ? /^(\d{1,2}):(\d{2})/.exec(i.time) : null;
  if (own && Number(own[1]) <= 23 && Number(own[2]) <= 59) return Number(own[1]) * 60 + Number(own[2]);
  const text = `${i.title} ${i.detail || ""}`;
  const m = text.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)?\b/i) || text.match(/\b(\d{1,2})\s*(am|pm)\b/i);
  if (!m) return null;
  const hasMinutes = m.length === 4;
  let h = Number(m[1]);
  const min = hasMinutes ? Number(m[2]) : 0;
  const ap = (hasMinutes ? m[3] : m[2])?.toLowerCase();
  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

/** True when this deadline falls today and its stated time has already gone by. */
export function deadlinePassed(i: GuideItem, date: string, today: string, now = new Date()) {
  if (i.kind !== "deadline" || date !== today) return false;
  const at = deadlineMinutes(i);
  return at !== null && now.getHours() * 60 + now.getMinutes() > at;
}

export function minutesToClock(mins: number) {
  const h = Math.floor(mins / 60);
  return clock(`${String(h).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`);
}

/** "Larisa's Guide, as Wander read it Sep 29" — flagged when it's more than a week old. */
/** The same words on every phone: the date in the trip's zone, said as Japan's when the phone is elsewhere
 *  (Julie's phone in California said "Sep 29" while Ken's in Tokyo said "Sep 30" — one read, two dates) */
export function freshness(importedAt: string | undefined | null, now = new Date(), tripZone = "Asia/Tokyo", opts: { me?: string | null; plan?: boolean; sources?: string[] } = {}) {
  if (!importedAt) return null;
  const read = new Date(importedAt);
  const days = Math.floor((now.getTime() - read.getTime()) / 86400000);
  // A trip built from a plan (S2d): the date in the phone's own zone with no zone words, and — once it is more than a
  // week old, and only when Larisa's notes are among its sources — that her notes may have changed since (said to
  // everyone but Larisa). `line` is the whole line for a plan trip; a sheet trip's callers build theirs from `text`.
  if (opts.plan ?? isPlanTrip()) {
    const sources = opts.sources ?? planSourcesOf();
    const when = read.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const more = days > 7 && !voiceFor(opts.me, "Larisa", true).mine && sources.some((s) => s.toLowerCase() === "larisa's notes") ? " Larisa's notes may have changed since." : "";
    return { text: `The plan was last updated ${when}`, old: days > 7, days, line: `The plan was last updated ${when}.${more}` };
  }
  const when = read.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: tripZone });
  // (", Japan time" — Sweep A: "(Japan's date)" read as a puzzle)
  const zone = phoneIsElsewhere(tripZone) ? `, ${zoneWords(tripZone)}` : "";
  return { text: `Larisa's Guide, as Wander last read it on ${when}${zone}`, old: days > 7, days, line: "" };
}

/** Her open questions in a note: a phrase she wrote in capitals ("WHERE IS BIZEN TOUR STARTING", "ASK KENJI TO …") or a
 *  part ending in "?" — each in her own words */
export function openQuestionsIn(text: string): string[] {
  const out = new Set<string>();
  // A question her own line marks done isn't open: "ASK KENJI TO INTEGRATE THE 2 TOURS AND FINISH 3:45-4p AT TRAIN —
  // DONE" showed as "Still open in her Guide" on Home and the day, on the train home from Mashiko. Ken (Oct 14): "if it
  // is done or out of date, you don't show it"
  const lineOf = (at: number) => text.slice(text.lastIndexOf("\n", at) + 1, (text.indexOf("\n", at) + 1 || text.length + 1) - 1);
  // (a mark, not any "done": "— DONE", "DONE — …", "(done)", "… done." at the line's end, or a tick — "Is the laundry
  // done by 5?" is still a question)
  const DONE = /(?:^|[—–:(\[,]\s*|\s-\s*)(?:done|completed?|resolved|sorted)\b|\b(?:done|completed?|resolved|sorted)\s*(?:[)\].!]|$)|[✓✔☑✅]/i;
  // (words on one line only, a time like "3:45-4p" kept whole — round 12: "…STARTING L" took the next line's "L",
  // and "FINISH 3:45-4p AT TRAIN" stopped at "3:45-4")
  for (const m of text.matchAll(/\b[A-Z][A-Z0-9']+(?:[ \t]+[A-Z0-9][A-Z0-9'&:-]*(?:[ap](?![a-z]))?)+(?![A-Za-z])/g)) {
    if (m[0].split(/[ \t]+/).length >= 3 && /\b(WHERE|WHEN|WHO|WHAT|ASK|CONFIRM|CHECK|TBD|HOW)\b/.test(m[0]) && !DONE.test(lineOf(m.index ?? 0))) out.add(m[0].trim());
  }
  for (const line of text.split("\n")) {
    if (DONE.test(line)) continue;
    for (const part of line.split(/ — | - |; /)) if (/\?\s*$/.test(part.trim()) && part.trim().length > 3) out.add(part.trim());
  }
  return [...out];
}


/**
 * Her open questions for a stay on a date, only where that day's lines that are yours mention what it's about
 * ("WHERE IS BIZEN TOUR STARTING" on Oct 7 — not Ken & Larisa's Kenji question on Julie's landing day)
 */
export function openQuestionsOn(items: GuideItem[], date: string, me: string | null | undefined): string[] {
  const stops = items.filter((i) => i.kind === "stop" && (i.windowStart || ymd(i.date)) <= date && date <= ymd(i.date));
  const mine = distinctWords(items.filter((x) => ymd(x.date) === date && x.kind !== "stop" && isFor(x, me)).map((x) => `${x.title} ${x.detail || ""}`).join(" "));
  return [...new Set(stops.flatMap((s) => openQuestionsIn(`${s.title}\n${s.detail || ""}`)).filter((q) => distinctWords(q).some((w) => mine.includes(w))))];
}

/** A flight's two ends from a plan title, "DL 7861 · San Francisco (SFO) → Seoul Incheon (ICN)": the airport code
 *  when the name carries one, else the name */
function flightEnds(title: string): { from: string; to: string } | null {
  const m = title.match(/·\s*(.+?)\s*→\s*(.+)$/);
  if (!m) return null;
  const end = (s: string) => (s.match(/\(([A-Z]{3})\)/)?.[1] ?? s.trim().toLowerCase());
  return { from: end(m[1]), to: end(m[2]) };
}

/** The same people's next flight out of the airport this one lands at, leaving within a day of the landing (Ken, Dec 12
 *  2026, on Dec 14's SFO → Seoul card: "this does not show me the flight number of the continuing flight? Ironically, I
 *  need that for my pre-arrival submission to Vietnam." It was on Dec 15's page only). Null when there is none. */
export function connectingFlight(i: GuideItem, all: GuideItem[]): { item: GuideItem; words: string } | null {
  if (i.kind !== "flight" || isLanding(i) || !i.date) return null;
  const ends = flightEnds(i.title);
  const landed = ends && scheduledLandingAt(i.detail, i.date.slice(0, 4), ymd(i.date));
  if (!ends || !landed) return null;
  const DAY = 24 * 3600 * 1000;
  const next = all
    .filter((o) => o !== i && o.kind === "flight" && !isLanding(o) && o.date && o.time && o.timeZone && (o.forWhom || "") === (i.forWhom || ""))
    .map((o) => ({ o, ends: flightEnds(o.title), at: zonedMoment(ymd(o.date), Number(o.time!.slice(0, 2)) * 60 + Number(o.time!.slice(3, 5)), o.timeZone!) }))
    .filter((x) => x.ends && x.ends.from === ends.to && x.at > landed.at && x.at.getTime() - landed.at.getTime() <= DAY)
    .sort((a, b) => a.at.getTime() - b.at.getTime())[0];
  if (!next) return null;
  const head = next.o.title.split("·")[0].trim();
  const to = next.o.title.match(/→\s*(.+)$/)?.[1].trim() || "";
  const sameDay = ymd(next.o.date) === dateIn(landed.zone, landed.at);
  const when = `${sameDay ? "" : `${next.at.toLocaleString("en-US", { timeZone: next.o.timeZone!, weekday: "short" })} `}${clock(next.o.time)}${ZONE_WORDS[next.o.timeZone!] ? ` ${ZONE_WORDS[next.o.timeZone!]}` : ""}`;
  return { item: next.o, words: `Then ${head} to ${to}, ${when}` };
}
