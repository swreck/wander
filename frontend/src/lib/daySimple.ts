/**
 * Batch 225, the day page, each thing once (trip-data/december-plan/start-simple-plan.md; behind the start-simple switch,
 * lib/startSimple). Ken (Dec 18 2026): "start simple, see value, then see more." The page's order does not change; these
 * are its rules, pure and tested (backend/tests/start-simple-225-day.test.ts):
 * - a closed timed line shows its time, its title and whose it is (whose only when the day's lines differ: 225b); Walk,
 *   Taxi, Maps, Share and the source wait for the tap;
 * - today the line under way or next opens itself; on every other day all lines start closed;
 * - "Notes and photos from the day" is drawn once the day has a note or a photo this person may see; until then the two
 *   links under the summary are the way in;
 * - the floating "Next · in …" strip shows only when the next thing is within two hours or under way.
 */
import { createContext } from "react";
import { whoseWords } from "../contexts/AuthContext";
import { startedLine, leadsUntil, timedLinePassed } from "./homeFirst";

/** Whether the day has a note this person may see, for DayPhotos inside "Notes and photos from the day"
 *  (components/DayNotesPhotos). Anywhere else DayPhotos is drawn as before: the default says yes. */
export const DayHasNotes = /* @__PURE__ */ createContext<boolean>(true);

/** The folded "Earlier today" row's words: one line by its name; two or more, the first and how many more (Batch 232r
 *  PART TWO: at 7:05 PM two folded lines were named in full and the row ran four lines on a phone) */
export function earlierTodayWords(names: string[]): string {
  return names.length > 1 ? `${names[0]} and ${names.length - 1} more` : names[0] || "";
}
/** The row's words as [what may wrap, what stays with the row's mark] (after reader 19: "more ›" sat alone on the row's
 *  second line at 402 pt): "and 1 more" kept whole; one line's name, its last word */
export function earlierTodayTail(words: string): [string, string] {
  const m = words.match(/^(.*?)\s+(and \d+ more)$/) || words.match(/^(.*?)\s*(\S+)$/);
  return m ? [m[1], m[2]] : ["", words];
}

/** The day page's lines under way (Batch 232r PART TWO, after reader 19: at 6:30 PM Home said "Started" over the 6:00 PM
 *  food tour and the day page's line said nothing): a timed line whose time has come that doneThrough has not put behind
 *  the person (`done`), by Home's own rule for "Started" (homeFirst startedLine: no end the plan gives, never a flight, a
 *  train, a landing or a check-out). `startOf`: its start in minutes on the day's clock.
 *  Batch 244, the lead: and only while Home's card still says it, two hours from its start (homeFirst leadsUntil; such a
 *  line has no end). doneThrough keeps the person's last timed line three hours; from its second hour to its third Home
 *  has let it go, so the day page no longer marks it "Started" either.
 *  Its time has come by Home's own rule (homeFirst timedLinePassed), so never a to-do or a check-in: a to-do's hour closes
 *  a window, a check-in's opens one, and Home never calls either started. Batch 244 round two, the fresh reader of
 *  3283499: at 10:15 PM the day page lit "Started" over "Passed · Free cancellation ends …" while Home said "Ended".
 *  Round three, the second reader of b239f52: on Jan 7 the day page put "Started" over the city hotel's "On arrival"
 *  check-in, drawn below a 4:10 PM bus and a 7:05 PM train still ahead, and so read "Then" over the bus, while Home said
 *  "Next for you"; on Jan 2 the mountain hotel's check-in stayed lit "Started" from 3:00 PM into the night. */
export function underWayOnDay<T extends { id: string; time?: string | null; endTime?: string | null; kind: string; title: string }>(
  lines: T[], done: Set<string>, startOf: (l: T) => number, nowMin: number): T[] {
  return lines.filter((l) => !!l.time && !done.has(l.id) && timedLinePassed(l.kind, startOf(l), nowMin)
    && startedLine({ passed: true, endTime: l.endTime, kind: l.kind, title: l.title })
    && nowMin < leadsUntil(startOf(l), null));
}
/** The small "Started" over a line's time on the day page: a line under way that is not the lit one. The lit card says
 *  "Started" once, beside its title (round three, the second reader of b239f52: at a line's own minute, Dec 27 at 8:00 AM,
 *  the lit card carried both). `lit`: the line lit "Started", or the day's next line, lit at its own minute. */
export function smallStarted({ underWay, lit }: { underWay: boolean; lit: boolean }): boolean {
  return underWay && !lit;
}
/** The line under way the day page lights "Started", where "Now" used to be: the latest begun, when nothing ahead is lit
 *  (`aheadLit`); while a line ahead is lit, none, and the line under way says "Started" over its time, as Home does */
export function startedLitOf<T>(underWay: T[], startOf: (l: T) => number, aheadLit: boolean): T | null {
  if (aheadLit || !underWay.length) return null;
  return [...underWay].sort((a, b) => startOf(a) - startOf(b))[underWay.length - 1];
}
/**
 * The word over the day page's next line (Batch 244, the second reader of Batch 243: on Dec 24 at 2:00 PM a 4:30 PM plan
 * read "THEN · IN 2 HR" with nothing above it under way; the untimed shopping night that made it "Then" was drawn below
 * it). "Then" only when the list draws above it a line of the person's under way ("Started"), or a line of theirs with no
 * time still ahead of them (Batch 165: the morning's untimed tour above "Then · in 10 hr" on the evening's); else "Next".
 */
export function nextWord(above: { underWay: boolean; untimedAhead: boolean }): "Then" | "Next" {
  return above.underWay || above.untimedAhead ? "Then" : "Next";
}

/** The strip's window: the next thing starts within two hours, or is under way */
export const STRIP_WITHIN_MIN = 120;

/** Minutes until the line the day page lights, read from its own words (DayPage's nowWords: "Started", "Next · in 25 min",
 *  "Then · in 1 hr 30 min"); null for words that are not a time (the strip then never promises one). */
export function stripMinutes(label: string | null | undefined): number | null {
  const w = (label || "").trim();
  if (/^(Now|Started)\b/.test(w)) return 0;
  const m = w.match(/·\s*in\s+(?:(\d+)\s*hr)?\s*(?:(\d+)\s*min)?\s*$/);
  if (!m || (m[1] === undefined && m[2] === undefined)) return null;
  return Number(m[1] || 0) * 60 + Number(m[2] || 0);
}

/** Whether the strip may show for this line at all (the line also has to be off the screen: NowButton). `minutes`: the
 *  minutes its words were made from (the lit row's data-now-in), which decide when given (Batch 232r PART TWO, after
 *  reader 20: countdowns round down past two hours, so the words "in 2 hr" stood for any line 2 hr to 2 hr 59 min away
 *  and the strip showed for all of them). Without them, the words as before. */
export function stripShows(label: string | null | undefined, minutes?: number | null): boolean {
  // (a part of a minute is not counted, as countdownWords counts it)
  if (typeof minutes === "number" && Number.isFinite(minutes)) return Math.floor(Math.max(0, minutes)) <= STRIP_WITHIN_MIN;
  const n = stripMinutes(label);
  return n !== null && n <= STRIP_WITHIN_MIN;
}

/** Today, the line under way or next opens itself; on every other day all lines start closed */
export function opensItself({ isToday, isNowLine }: { isToday: boolean; isNowLine: boolean }): boolean {
  return isToday && isNowLine;
}
/** A line under way that is not the lit one opens too when the plan gives it words of its own (Batch 249, the day at its
 *  moments: at 9:40 AM on Dec 26, in Danang's airport, "Started 9:30 AM · Arrive in Danang" stood closed over "Change
 *  into your biking clothes at the airport. Then a 1½-hour shuttle…", and the open card was noon's safety talk). The
 *  line someone is living is read without a tap. With no words of its own it stays closed: opening it shows nothing new. */
export function underWayOpens({ underWay, words }: { underWay: boolean; words: string | null | undefined }): boolean {
  return underWay && !!(words || "").trim();
}

/** "Yours · Ken & Larisa" on a closed line when it is a few people's (the open line's own words); null otherwise */
export function closedWhose(forWhom: string | null | undefined, mine: boolean, fromHome: boolean): string | null {
  const names = (forWhom || "").trim();
  if (!names || /^everyone$/i.test(names)) return null;
  return whoseWords(mine, names, fromHome);
}

/** Batch 225b (Fable, Dec 19 2026: "A fact on every line tells nobody anything"): whose it is shows on the closed lines
 *  only when the day's lines are not all the same people's. Worked out once per day page from the lines it draws for
 *  this person: two or more different words from closedWhose (an everyone's line counts as its own, saying nothing)
 *  and each closed line says its own; all the same, or one line only, and none does. The open line always says whose.
 *  `words`: a line's own whose row when it is not closedWhose's (a "(Join CODE?)" line, lib/familyCodes joinWhose). */
type WhoseLine = { forWhom?: string | null; mine: boolean; words?: string | null };
export function closedWhoseShows(lines: ReadonlyArray<WhoseLine>, fromHome: boolean): boolean {
  return new Set(lines.map((l) => (l.words != null ? l.words : closedWhose(l.forWhom, l.mine, fromHome)))).size > 1;
}

/** The same, when other people's lines fold under one row after the person's own (Batch 230): decided from the person's
 *  own lines, since the folded ones sit under a row that already says they are the others' */
export function closedWhoseShowsMine(lines: ReadonlyArray<WhoseLine>, fromHome: boolean, folds: boolean): boolean {
  return closedWhoseShows(folds && lines.some((l) => !l.mine) ? lines.filter((l) => l.mine) : lines, fromHome);
}

/** A plan trip's day with no line of this person's own and no plan they added (Batch 232r, Q4; both Homes). A fresh
 *  reader, a joining traveler on a Tuesday that was all the others', met "The day's plan" over a big button that played
 *  the day, with no plan of his under it, and the others' lines opening under that heading as if they were his. On such a
 *  day the page says so where the list starts, offers no way to play it, and the others' lines sit under their own
 *  heading. Never for someone following from home (every line is "the others'" to them), a day with no lines, or a day
 *  of Larisa's Japan Guide, whose lines are the group's. */
export function noneMineThisDay({ plan, following, lines, addedByMe }: { plan: boolean; following: boolean; lines: ReadonlyArray<{ mine: boolean }>; addedByMe: number }): boolean {
  return plan && !following && lines.length > 0 && addedByMe === 0 && !lines.some((l) => l.mine);
}
/** The sentence where the list would be ("Nothing on the plan for you this day."), Home's own words for today */
export const nothingForYouWords = (when: "today" | "this day") => `Nothing on the plan for you ${when}.`;
/** The others' heading on such a day when no row folds them (the switch off): the row's words without its count */
export const othersDayHeading = (when: "today" | "this day") => `What the others do ${when}`;

/** That answer, from DayPage to each closed line in its list. Anywhere else a line says whose it is, as Batch 225 built. */
export const DayWhoseShows = /* @__PURE__ */ createContext<boolean>(true);

/** What a closed line leaves for the open one: the way there (Walk, Train or Taxi), a bare Maps link, Share, the source */
export const ON_OPEN_ONLY: ReadonlySet<"walk-taxi" | "maps" | "share" | "source"> = new Set(["walk-taxi", "maps", "share", "source"]);

/** "Notes and photos from the day" is drawn when the day has a note or a photo this person may see (or Ken's sample),
 *  and while photos are being added (they land there) */
export function notesSectionShows({ notes, photos, sample, adding }: { notes: number; photos: number; sample: boolean; adding: boolean }): boolean {
  return notes > 0 || photos > 0 || sample || adding;
}

/** "✎ Add a note" and "+ Add photos" under the summary: on today's page as before, and on a day that has come whose
 *  section is not drawn (they are then its only way in). Never on a day ahead, to a follower, or on the old Now page. */
export function addLinksShow({ date, today, now, fromHome, sectionShows }: { date: string; today: string; now: boolean; fromHome: boolean; sectionShows: boolean }): boolean {
  if (now || fromHome || date > today) return false;
  return date === today || !sectionShows;
}
