/**
 * A person's city on a day, read from the database (Batch 155, Dec 7 2026; Fable's plan A1). The rule itself is pure, in
 * services/eggs.ts `cityFor`, and the phone has its twin (frontend lib/cityFor.ts). Batch 142 made Ho Chi Minh City the
 * city of Dec 19–21 for the whole trip; the forecast, the calendar's weather and the packing weather read the day's city
 * where a person had no night of their own, and so told the four who land in Hanoi on Dec 21 about Ho Chi Minh City.
 *
 * A trip with no list of people (her Guide's trip, Japan) has no rule here: null, and every caller keeps its old answer.
 */
import prisma from "./db.js";
import { planOpenNightsOf } from "./planTrip.js";
import { rowFor } from "./abroad.js";
import { cityFor, type EggPerson, type EggStay, type EggOpenNight } from "./eggs.js";

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const ymd = (d: Date) => d.toISOString().slice(0, 10);

export interface TripPlaces { people: EggPerson[]; stays: EggStay[]; openNights: EggOpenNight[]; dayCity: Record<string, string>; firstCountry: string }

/** The trip's list of people (all of them, joined or not), its stays, its open nights and each day's city; null when the
 *  trip has no list of people or no days */
export async function tripPlaces(tripId: string): Promise<TripPlaces | null> {
  const [roster, days, stays, cfg] = await Promise.all([
    prisma.tripPerson.findMany({ where: { tripId }, orderBy: [{ family: "asc" }, { sortOrder: "asc" }], select: { name: true, abroadFrom: true, abroadTo: true, eggLane: true } }),
    prisma.day.findMany({ where: { tripId }, select: { date: true, city: { select: { name: true, country: true } } }, orderBy: { date: "asc" } }),
    prisma.accommodation.findMany({ where: { tripId }, select: { forWhom: true, checkInDate: true, checkOutDate: true, city: { select: { name: true } } } }),
    prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null),
  ]);
  if (!roster.length || !days.length) return null;
  const dayCity: Record<string, string> = {};
  for (const d of days) if (d.city?.name) dayCity[ymd(d.date)] = d.city.name;
  return {
    people: roster.filter((r) => YMD.test(r.abroadFrom) && YMD.test(r.abroadTo)).map((r) => ({ name: r.name, from: r.abroadFrom, to: r.abroadTo, lane: r.eggLane })),
    stays: stays.filter((s) => s.checkInDate && s.checkOutDate && s.city?.name).map((s) => ({ city: s.city.name, forWhom: s.forWhom, from: ymd(s.checkInDate!), to: ymd(s.checkOutDate!) })),
    openNights: planOpenNightsOf(cfg?.tabMappings).map((o) => ({ city: o.city, who: o.who, from: o.from, to: o.to })),
    dayCity,
    firstCountry: days.find((d) => d.city?.country)?.city?.country || "",
  };
}

/** This person's city on each of the dates asked, by name; an empty map when the trip has no rule or the person is not on
 *  its list (the caller keeps its old answer) */
export async function personCities(tripId: string, person: string, dates: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const t = await tripPlaces(tripId).catch(() => null);
  const p = t ? rowFor(person, t.people) : null;
  if (!t || !p) return out;
  const place = { start: "", before: "vietnam" as const, stays: t.stays, openNights: t.openNights, dayCity: t.dayCity };
  for (const d of dates) { const c = cityFor(p, d, place); if (c) out.set(d, c); }
  return out;
}

/** The countries of this person's own days, in the order they reach them: "Vietnam", "Cambodia" for someone who flies home
 *  before Japan (Batch 157, Dec 8 2026: the invitation counted every city of the trip). Empty when the trip has no rule,
 *  the person is not on its list, or no city of theirs names a country (the caller keeps its old line). */
export async function personCountries(tripId: string, person: string): Promise<string[]> {
  const t = await tripPlaces(tripId).catch(() => null);
  const p = t ? rowFor(person, t.people) : null;
  if (!t || !p) return [];
  const place = { start: "", before: "vietnam" as const, stays: t.stays, openNights: t.openNights, dayCity: t.dayCity };
  const cities = await prisma.city.findMany({ where: { tripId }, select: { name: true, country: true } });
  const countryOf = new Map(cities.map((c) => [c.name, (c.country || "").trim()]));
  const out: string[] = [];
  const end = Date.parse(`${p.to}T00:00:00Z`);
  for (let at = Date.parse(`${p.from}T00:00:00Z`); at <= end; at += 86400000) {
    const city = cityFor(p, new Date(at).toISOString().slice(0, 10), place);
    const country = city ? countryOf.get(city) : "";
    if (country && !out.includes(country)) out.push(country);
  }
  return out;
}

/** The dates asked whose day's city is a city other people have an open night in that night, and this person doesn't:
 *  Dec 19–21's Ho Chi Minh City for anyone but Ken and Larisa. Empty when the trip has no rule or no such night. */
export async function othersNightDays(tripId: string, person: string, dates: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  const t = await tripPlaces(tripId).catch(() => null);
  const p = t ? rowFor(person, t.people) : null;
  if (!t || !p) return out;
  const me = p.name.trim().split(/\s+/)[0].toLowerCase();
  const named = (who: string) => /^everyone$/i.test(who.trim()) || who.toLowerCase().split(/[^\p{L}]+/u).includes(me);
  for (const d of dates) if (t.openNights.some((o) => o.from <= d && d < o.to && o.city === t.dayCity[d] && !named(o.who))) out.add(d);
  return out;
}
