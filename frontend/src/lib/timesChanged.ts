/**
 * Times the plan moved, for Home's "What changed" row and the top of the What changed page (Batch 241 E3, the lead's
 * ruling, Dec 22 2026). A moved time is read from the lines themselves (movedFrom: what this phone saw, or the plan
 * reader's `timeWas`); nothing is written and nothing new is kept. A moved time has no "when", so none is made up:
 *   1. A moved line still to come for this person (its day not over, and they are on it) names Home's row ahead of any
 *      log entry; among several, the soonest.
 *   2. With none, the log's newest entry names the row, as before.
 *   3. A moved line that is over (the own lines' clock rule: its end, or two hours after its start) never names the row.
 *   4. The page opens with every moved line, soonest first, under "Times that changed"; one the person is not on says
 *      whose it is, and never names their row.
 *   5. The mark goes when movedFrom says it goes (the line's day over on its own clock): row, page and line together.
 */
import { movedFrom, type GuideItem } from "./guideData";
import { isFor } from "./guideDisplay";
import { leadsUntil } from "./homeFirst";

export const TIMES_CHANGED_HEADING = "Times that changed";

export interface TimeChanged {
  key: string;
  date: string;
  /** "Foodie tour, Wed Dec 23, moved from 5:00 PM to 5:30 PM" */
  words: string;
  /** the line's people, as the plan names them, for a line this person is not on */
  whose: string | null;
  mine: boolean;
  over: boolean;
}

const toMin = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return h * 60 + (m || 0); };
const clock = (hhmm: string) => { const m = toMin(hhmm); const h = Math.floor(m / 60) % 24; return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const dayWords = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).replace(",", "");
/** The date and the minute of the day now, on a line's own clock */
function nowOn(zone: string | null | undefined, now: number): { date: string; min: number } {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: zone || undefined, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date(now));
    const get = (t: string) => parts.find((p) => p.type === t)?.value || "00";
    return { date: `${get("year")}-${get("month")}-${get("day")}`, min: Number(get("hour")) * 60 + Number(get("minute")) };
  } catch {
    const d = new Date(now);
    return { date: d.toISOString().slice(0, 10), min: d.getUTCHours() * 60 + d.getUTCMinutes() };
  }
}

/** Every line whose time the plan moved and whose mark still shows, soonest first */
export function timesChanged(tripId: string, items: GuideItem[], me: string | null | undefined, now = Date.now()): TimeChanged[] {
  const out: (TimeChanged & { at: string })[] = [];
  for (const i of items) {
    const date = (i.date || "").slice(0, 10);
    if (!i.time || !date) continue;
    const from = movedFrom(tripId, i, now);
    if (!from || from === i.time) continue;
    const here = nowOn(i.timeZone, now);
    const over = date < here.date || (date === here.date && here.min >= leadsUntil(toMin(i.time), i.endTime ? toMin(i.endTime) : null));
    const mine = !!me && isFor(i, me);
    out.push({
      key: i.id, date, at: `${date} ${i.time}`,
      words: `${i.title}, ${dayWords(date)}, moved from ${clock(from)} to ${clock(i.time)}`,
      whose: mine ? null : (i.forWhom || "").trim() || null,
      mine, over,
    });
  }
  return out.sort((a, b) => a.at.localeCompare(b.at)).map(({ at: _at, ...c }) => c);
}

/** The moved line that names Home's row for this person, or null (then the log's newest entry does) */
export function rowTimeChange(list: TimeChanged[]): TimeChanged | null {
  return list.find((c) => c.mine && !c.over) ?? null;
}
