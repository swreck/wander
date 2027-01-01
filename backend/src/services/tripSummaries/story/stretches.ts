/**
 * Which days Scout's story tells, and in what stretches (Batch 264, plan section 2.2 points 3 and 4).
 *  - A finished day is a day of the person's own time on the trip that is over on its own clock (day.ts / dayCountry.ts
 *    dayZone): today is never told.
 *  - The finished days not yet told, in order, are cut into runs of the same city (the plan's city as the person lived
 *    it) and packed in order into stretches of at most FOUR days; a stay longer than four days is cut every four. A
 *    gap in the days ends a stretch. A stretch with no note and no photo of the person's gets no model call and no place
 *    in the story. Stretches are told one after another, each handed the one before it.
 */
import prisma from "../../db.js";
import { dayZone } from "../../dayCountry.js";
import { tripPlaces } from "../../cityFor.js";
import { rowFor } from "../../abroad.js";
import { personFirstDay } from "../day.js";
import { datesFrom, nextDay } from "./words.js";

export const STRETCH_DAYS = 4;
export type DayCity = { date: string; city: string | null };
export type Planned = { key: string; from: string; to: string; days: string[]; cities: string[] };

const prevDay = (d: string) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
const sameCity = (a: string | null, b: string | null) => (a || "") === (b || "");

/** The stretches for these days (pure): runs of one city, a run over four cut every four, runs packed in order while
 *  the stretch stays at four days or under and its days follow one another */
export function packStretches(days: DayCity[]): Planned[] {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const runs: DayCity[][] = [];
  for (const d of sorted) {
    const run = runs[runs.length - 1];
    const last = run?.[run.length - 1];
    if (run && last && nextDay(last.date) === d.date && sameCity(last.city, d.city) && run.length < STRETCH_DAYS) run.push(d);
    else runs.push([d]);
  }
  const packs: DayCity[][] = [];
  for (const r of runs) {
    const p = packs[packs.length - 1];
    if (p && p.length + r.length <= STRETCH_DAYS && nextDay(p[p.length - 1].date) === r[0].date) p.push(...r);
    else packs.push([...r]);
  }
  return packs.map((p) => ({ key: `s:${p[0].date}`, from: p[0].date, to: p[p.length - 1].date, days: p.map((d) => d.date),
    cities: [...new Set(p.map((d) => d.city).filter((c): c is string => !!c))] }));
}

/** "2026-12-31" on a zone's clock now */
const todayIn = (zone: string, now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** Is this day over, on its own clock? Far from today the trip's clock answers; the days next to it ask their own. */
export async function isFinished(tripId: string, tripZone: string, d: string, now = new Date()): Promise<boolean> {
  const t = todayIn(tripZone, now);
  if (d < prevDay(t)) return true;
  if (d > nextDay(t)) return false;
  const zone = await dayZone(tripId, d).catch(() => tripZone);
  return d < todayIn(zone, now);
}

/** The person's days on the trip: their own first and last day when the trip has them, else the trip's; a trip with no
 *  dates, the days of their own notes and photos (`known`) */
export async function personDays(tripId: string, person: string, known: string[]): Promise<{ days: string[]; zone: string; last: string | null }> {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { startDate: true, endDate: true, timeZone: true } });
  const zone = trip?.timeZone || "Asia/Tokyo";
  const first = (await personFirstDay(tripId, person)) || (trip?.startDate ? trip.startDate.toISOString().slice(0, 10) : null);
  const places = await tripPlaces(tripId).catch(() => null);
  const row = places && person ? rowFor(person, places.people) : null;
  const last = row?.to || (trip?.endDate ? trip.endDate.toISOString().slice(0, 10) : null);
  if (!first || !last || last < first) return { days: [...known].sort(), zone, last };
  return { days: datesFrom(first, last), zone, last };
}

/** The person's finished days, in order, and whether their last day on the trip is over */
export async function finishedDays(tripId: string, person: string, known: string[], now = new Date()): Promise<{ days: string[]; over: boolean; zone: string }> {
  const p = await personDays(tripId, person, known);
  const out: string[] = [];
  for (const d of p.days) if (await isFinished(tripId, p.zone, d, now)) out.push(d);
  const over = !!p.last && out.includes(p.last);
  return { days: out, over, zone: p.zone };
}
