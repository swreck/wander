/**
 * A person's city on a day: ONE rule, used by every screen (Batch 155, Dec 7 2026; Fable's plan A1). Batch 142 made Ho Chi
 * Minh City the city of Dec 19–21 for the whole trip and corrected only the night card, so the eight who never go there were
 * told they do: Home's headline, the day's title and forecast, the calendar, the map. The server's twin is
 * backend/src/services/eggs.ts `cityFor` (the WanderMints); the two say the same.
 *
 * In this order: (1) the city of an open night (no hotel chosen yet) that names them and covers that night; (2) the city of
 * a stay that names them and covers that night (one naming them beats one for everyone); (3) on their last day, the night
 * before, by 1 then 2; (4) inside their dates with no night of their own (in the air): (4a) the night before, by 1 then 2,
 * when it is inside their dates (they woke there); (4b) only otherwise, their next night's city by 1 then 2 (arriving);
 * (5) the day's city. Outside their dates: the day's city, as before.
 *
 * Only a trip built from a plan: her Guide's trip (Japan) gets null, and every caller keeps its old answer.
 */
import type { TripGuideData } from "./guideData";
import { isFor, ymd } from "./guideDisplay";
import { isPlanTrip, openNightsOf } from "./planTrip";
import { countryOfZone } from "./borders";

export interface CityFacts {
  /** the day's own city, by date (YYYY-MM-DD) */
  dayCity: (date: string) => string | null;
  /** each stay's city and nights: in on `from`, out the morning of `to` */
  stays: { city: string | null; forWhom?: string | null; from: string; to: string }[];
  /** nights the plan has people in a city with no hotel chosen yet */
  open: { city: string; who: string; from: string; to: string }[];
  /** the person's own first and last day (the server's `status.mine`) */
  mine?: { from?: string | null; to?: string | null } | null;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const plus = (d: string, n: number) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };

/** Where the plan has this person sleeping on a night, as a city name, or null */
function sleepsIn(me: string, night: string, f: CityFacts): string | null {
  const open = f.open.find((o) => o.from <= night && night < o.to && isFor({ forWhom: o.who }, me));
  if (open) return open.city;
  const on = f.stays.filter((s) => s.city && s.from <= night && night < s.to && isFor(s, me));
  const own = on.find((s) => s.forWhom && !/^everyone$/i.test(s.forWhom.trim()));
  return (own || on[0])?.city ?? null;
}

export function cityFor(me: string | null | undefined, date: string, f: CityFacts): string | null {
  const dayCity = f.dayCity(date);
  const from = f.mine?.from, to = f.mine?.to;
  if (!me || !from || !to || !DAY.test(from) || !DAY.test(to) || date < from || date > to) return dayCity;
  const tonight = sleepsIn(me, date, f);
  if (tonight) return tonight;
  if (date === to) return sleepsIn(me, plus(date, -1), f) || dayCity;
  // STEP4 (4a: the night before, inside their dates; 4b: their next night)
  const woke = plus(date, -1) >= from ? sleepsIn(me, plus(date, -1), f) : null;
  if (woke) return woke;
  for (let n = plus(date, 1); n < to; n = plus(n, 1)) { const c = sleepsIn(me, n, f); if (c) return c; }
  return dayCity;
}

/** The facts `cityFor` reads, from the trip's data on this phone */
export function cityFactsOf(data: TripGuideData): CityFacts {
  const byDate = new Map(data.days.map((d) => [ymd(d.date), d.city?.name ?? null] as const));
  const nameOf = (id?: string | null) => (id ? data.trip.cities.find((c) => c.id === id)?.name ?? null : null);
  return {
    dayCity: (date) => byDate.get(date) ?? null,
    stays: data.stays.filter((s) => s.checkInDate && s.checkOutDate).map((s) => ({ city: nameOf(s.cityId), forWhom: s.forWhom, from: ymd(s.checkInDate), to: ymd(s.checkOutDate) })),
    open: openNightsOf(data.trip.id),
    mine: data.status?.mine ?? null,
  };
}

/** This person's own days on a trip built from a plan, each with their own city's id (by `cityRowFor`, else the day's),
 *  in date order; null on her Guide's trip (Japan) or when their days aren't known, and the caller keeps its old answer.
 *  Home's map draws its stops from these and Home's calendar names a square outside their days only for one of these
 *  cities: one copy of the rule (Batch 155) */
export function ownCityDays(data: TripGuideData | null | undefined, me: string | null | undefined, days: { date: string; cityId?: string | null }[]): { date: string; cityId: string }[] | null {
  const own = data?.status?.mine;
  if (!data || !isPlanTrip(data.trip.id) || !own?.from || !own?.to) return null;
  const list: { date: string; cityId: string }[] = [];
  for (const d of days) {
    const date = d.date.slice(0, 10);
    if (date < own.from || date > own.to) continue;
    const c = cityRowFor(data, me, date)?.id || d.cityId;
    if (c) list.push({ date, cityId: c });
  }
  return list.length ? list.sort((a, b) => a.date.localeCompare(b.date)) : null;
}

/** The ids of the cities that are this person's on at least one of their own days (`ownCityDays`); null as there */
export function ownCityIds(data: TripGuideData | null | undefined, me: string | null | undefined, days: { date: string; cityId?: string | null }[]): Set<string> | null {
  const list = ownCityDays(data, me, days);
  return list ? new Set(list.map((x) => x.cityId)) : null;
}

/** Before the plan is on the phone (Batch 232r; reader-16, for a person whose plan had not reached the phone: Convert offered "Japan" and Phrases
 *  "Japanese", the whole trip's, to a person who skips Japan): only the trip's cities in the country the phone is in now,
 *  by its clock's zone. Nothing is said of a country the person may not visit; a phone in none of them gets none, and
 *  the tool waits for the plan. Money and words where you stand need no plan. */
export function citiesWherePhoneIs<C extends { country?: string | null }>(cities: C[], zone: string = Intl.DateTimeFormat().resolvedOptions().timeZone): C[] {
  const here = countryOfZone(zone);
  return here ? cities.filter((c) => (c.country || "").trim().toLowerCase() === here.toLowerCase()) : [];
}

/** A list of the trip's cities narrowed to this person's own (Batch 157, Dec 8 2026: Convert offered "Japan", the phrase
 *  card "Japanese" and Maybes a Ho Chi Minh City list to people who never go there). A city is matched by its id when the
 *  list carries one, else by its name. The list comes back whole on her Guide's trip (Japan), when this phone holds no
 *  copy of the trip yet, when the person's days aren't known, and when nothing would be left. */
export function ownCitiesOf<C extends { id?: string | null; name: string }>(data: TripGuideData | null | undefined, me: string | null | undefined, cities: C[]): C[] {
  const ids = data ? ownCityIds(data, me, data.days.map((d) => ({ date: ymd(d.date), cityId: d.cityId }))) : null;
  if (!data || !ids) return cities;
  const names = new Set(data.trip.cities.filter((c) => ids.has(c.id)).map((c) => c.name));
  const kept = cities.filter((c) => (c.id ? ids.has(c.id) : names.has(c.name)));
  return kept.length ? kept : cities;
}

/** Whether Japan is one of this person's countries; true whenever `ownCitiesOf` can't say (the help page keeps its words) */
export function goesToJapan(data: TripGuideData | null | undefined, me: string | null | undefined): boolean {
  if (!data) return true;
  return ownCitiesOf(data, me, data.trip.cities).some((c) => /japan/i.test(c.country || ""));
}

/**
 * This person's own trip, for the headings that named the whole trip (Batch 162, Dec 9 2026; Ken, Dec 8: "only countries
 * the person visits", carried from the invitation to Home, People, the story and Budget's money choices).
 * `countries`: theirs, in the order they reach them, only when the trip has a country they never reach; else null, and
 * the heading keeps the trip's name (Ken and Larisa read all three).
 * `dates`: their own first and last day, only when they differ from the trip's (the rule Home's calendar uses).
 * Null on her Guide's trip (Japan), when this phone holds no copy of the trip, and when their days aren't known: the
 * caller keeps the trip's name and dates.
 */
export function ownTrip(data: TripGuideData | null | undefined, me: string | null | undefined): { countries: string[] | null; dates: { from: string; to: string } | null } | null {
  const own = data?.status?.mine;
  const days = data ? data.days.map((d) => ({ date: ymd(d.date), cityId: d.cityId })).sort((a, b) => a.date.localeCompare(b.date)) : [];
  const list = data ? ownCityDays(data, me, days) : null;
  if (!data || !list || !own?.from || !own?.to || !days.length) return null;
  const countryOf = new Map(data.trip.cities.map((c) => [c.id, (c.country || "").trim()] as const));
  const inOrder = (ids: (string | null | undefined)[]) => {
    const out: string[] = [];
    for (const id of ids) { const c = id ? countryOf.get(id) : ""; if (c && !out.includes(c)) out.push(c); }
    return out;
  };
  const mine = inOrder(list.map((x) => x.cityId));
  const all = inOrder(days.map((d) => d.cityId));
  const first = days[0].date, last = days[days.length - 1].date;
  const from = own.from >= first && own.from <= last ? own.from : first;
  const to = own.to >= from && own.to <= last ? own.to : last;
  return {
    countries: mine.length > 0 && all.some((c) => !mine.includes(c)) ? mine : null,
    dates: from !== first || to !== last ? { from, to } : null,
  };
}

/** This person's city on a date, as the trip's city row; null on her Guide's trip (Japan) or when nothing is known, and
 *  the caller keeps its old answer */
export function cityRowFor(data: TripGuideData | null | undefined, me: string | null | undefined, date: string): TripGuideData["trip"]["cities"][number] | null {
  if (!data || !isPlanTrip(data.trip.id)) return null;
  const name = cityFor(me, date, cityFactsOf(data));
  return name ? data.trip.cities.find((c) => c.name === name) ?? null : null;
}
