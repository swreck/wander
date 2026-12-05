/**
 * A short, true story about where a person is, on their first open of the day (Ken, Dec 5 2026: "an Easter egg pops up
 * for a few seconds and is quick to dismiss when a person opens up the app for the first time each day"). Who gets which
 * is worked out here from the trip's list of people (all of them, joined or not), so someone joining never changes
 * anyone else's stories. Pure: no database. The route (routes/eggs.ts) reads the trip and calls `eggTable`.
 *
 * Japan's surprises were never seen (their screen was taken out before the trip); these are drawn app-wide and every
 * showing is recorded (EggEvent), so Ken can see whether each person saw theirs.
 */
import { EGGS, type Egg, type EggPool } from "../data/eggs.js";

export interface EggPerson { name: string; from: string; to: string; lane: string | null }
export interface EggStay { city: string; forWhom: string | null; from: string; to: string } // to = the morning they leave
export interface EggOpenNight { city: string; who: string; from: string; to: string }
// previewStart: the first day a person with the lane "preview" gets the early stories (Ken, Dec 5 2026)
export interface EggPlace { start: string; before: EggPool; stays: EggStay[]; openNights: EggOpenNight[]; dayCity: Record<string, string>; previewStart?: string }

/** "Hué" → "hue", "Ho Chi Minh City" → "hochiminhcity" */
const squash = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z]/g, "");
const POOL_OF: Record<string, EggPool> = {
  hanoi: "hanoi", hochiminhcity: "hcmc", hochiminh: "hcmc", saigon: "hcmc", hue: "hue", hoian: "hoian",
  siemreap: "siemreap", shigakogen: "shigakogen", tokyo: "tokyo",
};
export const poolOfCity = (city: string | null | undefined): EggPool | null => (city ? POOL_OF[squash(city)] ?? null : null);

/** A whole first name in a list of people ("Ken" is not in "Kenji"); "Everyone" is everyone */
const names = (who: string | null, me: string) =>
  !who || /^everyone$/i.test(who.trim()) || who.toLowerCase().split(/[^\p{L}]+/u).includes(me);

const nextDay = (d: string) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + 1); return t.toISOString().slice(0, 10); };
const prevDay = (d: string) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };

/** Where the plan has this person sleeping on a night, as a city name, or null */
function sleepsIn(p: EggPerson, night: string, place: EggPlace): string | null {
  const me = p.name.trim().split(/\s+/)[0].toLowerCase();
  const open = place.openNights.find((o) => o.from <= night && night < o.to && names(o.who, me));
  if (open) return open.city;
  // (a stay naming them beats one for everyone: the four's own hotel over the group's)
  const on = place.stays.filter((s) => s.from <= night && night < s.to && names(s.forWhom, me));
  const own = on.find((s) => s.forWhom && !/^everyone$/i.test(s.forWhom.trim()));
  return (own || on[0])?.city ?? null;
}

/** Which story pool a person's day draws from: before they leave, the country's; on their days, where they sleep that
 *  night (their last day: the night before); after their last day, or before the stories start, none. */
export function poolOn(p: EggPerson, day: string, place: EggPlace): EggPool | null {
  if (day < place.start || day > p.to) return null;
  if (day < p.from) return place.before;
  const city = sleepsIn(p, day, place) || (day === p.to ? sleepsIn(p, prevDay(day), place) : null) || place.dayCity[day] || null;
  return poolOfCity(city);
}

/** The kind a person's nth story is: their lane's, and the other kind every third one */
export function kindFor(lane: string | null, n: number): Egg["kind"] {
  const main: Egg["kind"] = lane === "now" ? "now" : "then";
  return n % 3 === 2 ? (main === "now" ? "then" : "now") : main;
}

/** Every person's story id for every day: name → day → egg id. Days in order, people in the list's order; each takes the
 *  first story of their pool and kind that they haven't had and nobody else has that day; their kind run dry, the other
 *  kind; the pool run dry, none (never a repeat). */
export function eggTable(people: EggPerson[], place: EggPlace, eggs: Egg[] = EGGS): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  const seen = new Map<string, Set<string>>(people.map((p) => [p.name, new Set()]));
  const count = new Map<string, number>(people.map((p) => [p.name, 0]));
  const last = people.reduce((m, p) => (p.to > m ? p.to : m), place.start);
  for (let day = place.start; day <= last; day = nextDay(day)) {
    const taken = new Set<string>();
    for (const p of people) {
      const pool = poolOn(p, day, place);
      if (!pool) continue;
      const want = kindFor(p.lane, count.get(p.name)!);
      const free = (k: Egg["kind"]) => eggs.find((e) => e.pool === pool && e.kind === k && !seen.get(p.name)!.has(e.id) && !taken.has(e.id));
      const egg = free(want) || free(want === "now" ? "then" : "now");
      if (!egg) continue;
      taken.add(egg.id);
      seen.get(p.name)!.add(egg.id);
      count.set(p.name, count.get(p.name)! + 1);
      (out[p.name] ||= {})[day] = egg.id;
    }
  }
  // A person trying the stories early (lane "preview"; Ken, Dec 5 2026: "give me the kind of Easter eggs that would show
  // up in Hanoi that are not copies of what I will get"): from previewStart until their own first day, the extra Hanoi
  // stories in order, none repeated. Laid over the table after it's made, so everyone else's stories are exactly what
  // they would be without it (Ken had already been sent three people's samples).
  const extra = eggs.filter((e) => e.pool === "hanoipre");
  for (const p of people.filter((x) => x.lane === "preview")) {
    let i = 0;
    for (let day = place.previewStart || place.start; day < p.from && i < extra.length; day = nextDay(day)) (out[p.name] ||= {})[day] = extra[i++].id;
  }
  return out;
}

export const eggById = (id: string, eggs: Egg[] = EGGS) => eggs.find((e) => e.id === id) ?? null;

/** My WanderMints (Ken, Dec 5 2026): one person's days from their table, through today, newest first; and the day of
 *  the next one. Never a later day's story. */
export function mintsThrough(mine: Record<string, string>, today: string): { days: string[]; next: string | null } {
  const all = Object.keys(mine).sort();
  return { days: all.filter((d) => d <= today).reverse(), next: all.find((d) => d > today) || null };
}
