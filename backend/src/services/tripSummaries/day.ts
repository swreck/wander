/**
 * The day as its person lived it, for a trip summary (Batch 259, plan section 3.2): the plan's lines that were for them
 * that day, the city they were in, and the clock the day was lived on. Any trip: one built from a plan, a Guide trip, or
 * one with no plan at all (no lines, the city from the notes).
 *
 * Lines: the loader of planAskerTodayLine (planUnderWay.ts): her plan's rows through withDaySwaps, without stops,
 * weather, her tab's blocks or deadlines (a to-do's date is not something planned for the day), and only those for this
 * person (isFor). GuideItem.date is a UTC midnight; notes and photos carry YYYY-MM-DD: converted once, here.
 * City: personCities when the trip has that rule, else the Day row's city, else the day's notes' city, else none.
 * cameFrom: the same for the day before, when it is known and differs (a travel day; fix E, Dec 30 2026: a Dec 20 of
 * notes about the city left that morning was headed with only the city slept in). Which city a day belongs to does
 * not change.
 */
import prisma from "../db.js";
import { withDaySwaps } from "../guide/daySwaps.js";
import { isFor, type PlanLine } from "../planUnderWay.js";
import { personCities, tripPlaces } from "../cityFor.js";
import { rowFor } from "../abroad.js";
import { dayZone } from "../dayCountry.js";

/** `before`: the day is before the person's first day on the trip (fix G, Dec 30 2026: a note about ordering airline
 *  meals, written days before he flew, opened his summary) */
export type PlanDay = { date: string; city: string | null; cameFrom?: string | null; before?: true; zone: string; lines: PlanLine[] };

/** The person's first day on the trip: their own row's first day abroad when the trip has one, else the trip's first day */
export async function personFirstDay(tripId: string, person: string): Promise<string | null> {
  const t = await tripPlaces(tripId).catch(() => null);
  const row = t && person ? rowFor(person, t.people) : null;
  if (row?.from && YMD.test(row.from)) return row.from;
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { startDate: true } }).catch(() => null);
  return trip?.startDate ? trip.startDate.toISOString().slice(0, 10) : null;
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const DROPPED = ["stop", "weather", "block", "deadline"];

/** Each date asked, as `person` lived it. `noteCity`: the city the person's own notes of a date name, the last fallback */
export async function planDaysFor(tripId: string, person: string, dates: string[], noteCity: Record<string, string | null> = {}): Promise<Map<string, PlanDay>> {
  const want = [...new Set(dates.filter((d) => YMD.test(d)))].sort();
  const out = new Map<string, PlanDay>();
  if (!want.length) return out;
  const withBefore = [...new Set([...want, ...want.map(dayBefore)])].sort();
  const [rows, days, cities, firstDay] = await Promise.all([
    prisma.guideItem.findMany({ where: { tripId, date: { in: want.map((d) => new Date(`${d}T00:00:00Z`)) } }, orderBy: [{ date: "asc" }, { sortOrder: "asc" }, { time: "asc" }] }),
    prisma.day.findMany({ where: { tripId, date: { in: withBefore.map((d) => new Date(`${d}T00:00:00Z`)) } }, select: { date: true, city: { select: { name: true } } } }),
    personCities(tripId, person, withBefore).catch(() => new Map<string, string>()),
    personFirstDay(tripId, person),
  ]);
  const swapped = await withDaySwaps(tripId, rows as any[]);
  const lines: PlanLine[] = swapped.map((i: any) => ({
    id: i.id, date: i.date ? new Date(i.date).toISOString() : null, time: i.time ?? null, endTime: i.endTime ?? null, timeZone: i.timeZone ?? null,
    kind: i.kind, title: i.title, detail: i.detail ?? null, forWhom: i.forWhom ?? null, place: i.place ?? null, source: i.source, sourceRef: i.sourceRef ?? null,
    sortOrder: typeof i.sortOrder === "number" ? i.sortOrder : undefined,
  })).filter((l) => !DROPPED.includes(l.kind) && isFor(l, person));
  const dayCity = new Map(days.map((d) => [d.date.toISOString().slice(0, 10), d.city?.name || null]));
  const cityOn = (d: string) => cities.get(d) || dayCity.get(d) || noteCity[d] || null;
  for (const d of want) {
    const mine = lines.filter((l) => (l.date || "").slice(0, 10) === d)
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || (a.time || "99").localeCompare(b.time || "99"));
    const city = cityOn(d), before = cityOn(dayBefore(d));
    out.set(d, { date: d, city, cameFrom: city && before && before !== city ? before : null, ...(firstDay && d < firstDay ? { before: true as const } : {}), zone: await dayZone(tripId, d), lines: mine });
  }
  return out;
}

export async function planDayFor(tripId: string, person: string, date: string, noteCity: string | null = null): Promise<PlanDay> {
  return (await planDaysFor(tripId, person, [date], { [date]: noteCity })).get(date) || { date, city: noteCity, zone: await dayZone(tripId, date), lines: [] };
}

/** "3:00 PM" from "15:00" */
export function clock12(hhmm: string | null | undefined): string | null {
  const m = (hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** The plan's lines as one quiet line: "Arrive in Hanoi · 3:00 PM Check in at the hotel · 7:00 PM Dinner in the Old Quarter" */
export function plannedWords(lines: PlanLine[]): string | null {
  const parts = lines.map((l) => {
    const title = String(l.title || "").split("\n")[0].trim();
    const at = clock12(l.time);
    return title ? (at ? `${at} ${title}` : title) : "";
  }).filter(Boolean);
  return parts.length ? [...new Set(parts)].join(" · ") : null;
}

/** "2026-12-19" from "2026-12-20" */
export function dayBefore(date: string): string {
  const t = new Date(`${date}T12:00:00Z`);
  t.setUTCDate(t.getUTCDate() - 1);
  return t.toISOString().slice(0, 10);
}

/** "Wed, Dec 16 · Hanoi", "Sun, Dec 20 · Ho Chi Minh City to Hanoi" on a travel day, or the date alone */
export function dayHeading(date: string, city: string | null, cameFrom: string | null = null): string {
  const d = new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  return city ? `${d} · ${cameFrom && cameFrom !== city ? `${cameFrom} to ` : ""}${city}` : d;
}

/** A day's heading from its plan */
export const headingOf = (date: string, p: PlanDay | undefined) => dayHeading(date, p?.city || null, p?.cameFrom || null);

/** A moment on a zone's clock: "2026-12-16T21:40" */
export function wallClock(at: Date, zone: string): string {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: zone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(at).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
