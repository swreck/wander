// Small pure choices the screens make on a trip built from a plan (S3 fix, Nov 17 2026). Each takes what it needs, so a
// test can call it without a browser, and a sheet trip keeps its old answer.

/** A day with no lines: "The plan has nothing set for this day." Where the day has a real summary and the trip is a plan,
 *  the summary already says what the day is, so the plan has "no times set" (S3 fix 7). A sample summary isn't one. */
export function emptyDayLine(guideWord: string, opts: { plan: boolean; hasRealSummary: boolean }): string {
  return `${guideWord} ${opts.plan && opts.hasRealSummary ? "has no times set for this day." : "has nothing set for this day."}`;
}

/** Before the trip, Next's line: "The trip starts in 27 days" when the day shown is the trip's first, else "You leave tomorrow" (the day you leave).
 *  For someone whose first day is only the day the list of people says they join (`joins`), "You join the trip tomorrow":
 *  Wander doesn't know the day they leave home. */
export function startWords(first: string, tripFirst: string, leaveDay: string, today: string, joins = false): string {
  const n = Math.round((new Date(`${leaveDay}T00:00:00Z`).getTime() - new Date(`${today}T00:00:00Z`).getTime()) / 86400000);
  const when = n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days`;
  if (joins) return `You join the trip ${when}`;
  return `${first === tripFirst ? "The trip starts" : "You leave"} ${when}`;
}

/** The first and last day that are this person's. `mine` is what the server says their days are (the membership's, else
 *  the trip's list of people); an end counts only if it is a date inside the trip. A flight or check-in of their own
 *  (`lineFirst`) still decides the first day, as it always has: it is the day they leave home. With none, the first day is
 *  the day the list says they join (`joins`). Nothing known: the trip's own days.
 *  The list's day wins when it is EARLIER than that first line (Batch 156, Dec 7 2026): the person is away from home
 *  before anything of theirs in Wander begins, so the line is not the day they leave. (One family flies the day before its
 *  first line, a hotel check-in, and Home told them they leave on the check-in's day.) `noFlight`: Wander holds no flight for
 *  the day they start, whether they join or leave. */
export function myDays(
  mine: { from?: string | null; to?: string | null } | null | undefined,
  tripFirst: string,
  tripLast: string,
  lineFirst?: string,
): { first: string; last: string; joins: boolean; noFlight: boolean } {
  const counted = (d: string | null | undefined) => (d && /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= tripFirst && d <= tripLast ? d : null);
  const from = counted(mine?.from);
  const to = counted(mine?.to);
  const listFirst = !!from && from > tripFirst && !!lineFirst && from < lineFirst;
  const first = listFirst ? (from as string) : lineFirst ? (lineFirst > tripFirst ? lineFirst : tripFirst) : from || tripFirst;
  const last = to && to >= first ? to : tripLast;
  const joins = !lineFirst && !!from && from > tripFirst;
  return { first, last, joins, noFlight: joins || listFirst };
}

export interface CityForMaybes { id: string; name: string; hidden?: boolean | null }
export interface DayForMaybes { date: string; cityId?: string | null }

/**
 * Which cities get a tab on Maybes on a plan trip (S3 fix 12): every city that isn't hidden and has a day today or later,
 * in trip order, with or without maybes. A city today is in it. After the trip's last day: none (the caller keeps today's
 * behaviour then). `cities` are in trip order; `days` carry their city.
 */
export function planMaybeCities<C extends CityForMaybes>(cities: C[], days: DayForMaybes[], today: string): C[] {
  const ahead = new Set(days.filter((d) => d.date.slice(0, 10) >= today && d.cityId).map((d) => d.cityId as string));
  return cities.filter((c) => !c.hidden && ahead.has(c.id));
}
