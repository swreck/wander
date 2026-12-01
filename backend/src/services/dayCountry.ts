/**
 * Where a day is lived: its country and its clock. One rule (Dec 1 2026): the day's own (Day.country, Day.timeZone),
 * else its city's, else the trip's, else Japan's (the one Wander was built for). December's trip runs through Vietnam,
 * Cambodia and Japan, and its first day is spent in California and in the air, though its city is the trip's first
 * town: so the day carries its own place when that is not its city's. A Guide trip's days carry neither, and read as
 * they always did. A day with no country anywhere says nothing (null) and is treated as the trip's own place.
 */
import prisma from "./db.js";

/** A day as far as its place goes */
export type DayPlace = { timeZone?: string | null; country?: string | null; city?: { timeZone?: string | null; country?: string | null } | null };

const said = (s?: string | null) => (typeof s === "string" && s.trim() ? s.trim() : null);

/** The day's country: its own, else its city's */
export const countryOfDayRow = (d?: DayPlace | null): string | null => said(d?.country) || d?.city?.country || null;

/** The day's own clock, before the trip's: its own, else its city's */
export const zoneOfDayRow = (d?: DayPlace | null): string | null => said(d?.timeZone) || d?.city?.timeZone || null;

/** A day that says it is lived somewhere other than its city's country (a flight day that starts at home). Nothing of
 *  the city's is that day's: not its forecast, not its money. */
export const dayIsElsewhere = (d?: DayPlace | null): boolean => {
  const own = said(d?.country), citys = said(d?.city?.country);
  return !!own && !!citys && own.toLowerCase() !== citys.toLowerCase();
};

/** The country left on a day that crosses a border (A6): in visit order, the town reached that day, the town just before
 *  it left that same day, and their countries differ. Null on every other day, a night in the air between two days
 *  included, and wherever a town has no country or no dates: never a guess. Same rule as the phone's crossingFrom. */
export function morningCountry(
  rows: { country?: string | null; arrivalDate?: Date | null; departureDate?: Date | null; sequenceOrder?: number | null }[],
  ymd: string,
): string | null {
  const day = (d?: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
  const ordered = [...rows].sort((a, b) => (day(a.arrivalDate) || "9999").localeCompare(day(b.arrivalDate) || "9999") || (a.sequenceOrder ?? 0) - (b.sequenceOrder ?? 0));
  for (let i = 1; i < ordered.length; i++) {
    const to = ordered[i], from = ordered[i - 1];
    if (day(to.arrivalDate) !== ymd || day(from.departureDate) !== ymd) continue;
    const a = said(from.country), b = said(to.country);
    if (a && b && a.toLowerCase() !== b.toLowerCase()) return a;
  }
  return null;
}

const PLACE = { timeZone: true, country: true, city: { select: { timeZone: true, country: true } } } as const;

export async function dayCountry(tripId: string, ymd: string): Promise<string | null> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const day = await prisma.day.findFirst({ where: { tripId, date: new Date(`${ymd}T00:00:00Z`) }, select: PLACE }).catch(() => null);
  return countryOfDayRow(day);
}

/** The one rule for a day's clock once the day's own is known: that zone, else the trip's, else Japan's */
export const zoneFor = (cityZone: string | null | undefined, tripZone: string | null | undefined): string => cityZone || tripZone || "Asia/Tokyo";

/** The clock a day is lived on: its own time zone, else its city's, else the trip's, else Japan's.
 *  Japan's trip has no zone on its days or cities, so every day of it falls to the trip's, as before. */
export async function dayZone(tripId: string, ymd: string): Promise<string> {
  const day = /^\d{4}-\d{2}-\d{2}$/.test(ymd)
    ? await prisma.day.findFirst({ where: { tripId, date: new Date(`${ymd}T00:00:00Z`) }, select: PLACE }).catch(() => null)
    : null;
  const own = zoneOfDayRow(day);
  if (own) return own;
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { timeZone: true } }).catch(() => null);
  return zoneFor(null, trip?.timeZone);
}

/** Today for a trip that crosses countries: the date on the clock of the day the people are living, found as the first
 *  day whose own clock reads its own date right now (Dec 14 is lived on California's clock: at 9:30 AM there it is
 *  still Dec 14, though Hanoi's date is already Dec 15). When no day's clock reads its own date: before the trip, the
 *  date on the first day's clock; after it, on the last day's; between two days, on the trip's. A Japan trip keeps asking
 *  Japan's clock where it always did; this is for a trip built from a plan. */
export async function tripToday(tripId: string, now: Date = new Date()): Promise<string> {
  const [trip, days] = await Promise.all([
    prisma.trip.findUnique({ where: { id: tripId }, select: { timeZone: true } }).catch(() => null),
    prisma.day.findMany({ where: { tripId }, select: { date: true, ...PLACE }, orderBy: { date: "asc" } }).catch(() => []),
  ]);
  return livedDay(days, trip?.timeZone, now).date;
}

/** The day being lived at a moment, and its clock, from the trip's days in date order (tripToday's rule, with no
 *  database: the evening nudge keeps the days and asks this every few minutes). */
export function livedDay(days: (DayPlace & { date: Date })[], tripZone: string | null | undefined, now: Date = new Date()): { date: string; zone: string } {
  const own = (zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  const clockOf = (d: DayPlace) => zoneFor(zoneOfDayRow(d), tripZone);
  const at = (zone: string) => ({ date: own(zone), zone });
  const here = days.find((d) => own(clockOf(d)) === d.date.toISOString().slice(0, 10));
  if (here) return at(clockOf(here));
  const trips = zoneFor(null, tripZone);
  if (!days.length) return at(trips);
  const first = days[0], last = days[days.length - 1];
  if (own(clockOf(first)) < first.date.toISOString().slice(0, 10)) return at(clockOf(first));
  if (own(clockOf(last)) > last.date.toISOString().slice(0, 10)) return at(clockOf(last));
  return at(trips);
}

/** Does the trip go to Japan at all? Yes when a city of it is in Japan, or when no city says where it is (an older trip:
 *  nothing to rule it out). A trip whose cities all say another country has no Japan weather to watch. */
export async function tripIsInJapan(tripId: string): Promise<boolean> {
  const cities = await prisma.city.findMany({ where: { tripId, hidden: false }, select: { country: true } }).catch(() => []);
  const known = cities.filter((c) => c.country);
  return !known.length || known.some((c) => /^japan$/i.test(c.country!));
}

/** True unless the day is known to be outside Japan */
export async function japanOrUnknown(tripId: string, ymd: string): Promise<boolean> {
  const c = await dayCountry(tripId, ymd);
  return !c || /^japan$/i.test(c);
}
