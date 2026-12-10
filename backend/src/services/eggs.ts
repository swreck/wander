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
// cutover: the first day the new pick is used (below, `eggTable`); none: the old pick on every day
// own: the first day each person's story is their own (below, `ownPick`); none: the pick before it on every day
export interface EggPlace { start: string; before: EggPool; stays: EggStay[]; openNights: EggOpenNight[]; dayCity: Record<string, string>; previewStart?: string; cutover?: string; own?: string }

/** The first day of the new pick (Batch 155, Dec 7 2026): the day after the deploy, by Vietnam's date. Days before it keep
 *  the old pick exactly, so nobody's WanderMints already shown change. Moved at deploy time if the deploy moves. */
export const NEW_PICK_FROM = "2026-12-09";

/** The first day each person's story is their own (Ken, Dec 7 2026: "I don't really want overlaps between people … mine
 *  can be copies … Think of it like each person getting their own fortune cookie after the meal"). The day after the
 *  deploy, by Vietnam's date; days before it keep their pick exactly. Moved at deploy time if the deploy moves. */
export const OWN_FROM = "2026-12-11";
/** The one whose stories may be copies: the person who tried them first (lane "preview") */
export const mayCopy = (p: EggPerson) => p.lane === "preview";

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

/**
 * A person's city on a day: ONE rule (Batch 155, Dec 7 2026; Fable's plan A1, the frontend's twin is lib/cityFor.ts).
 * In this order: (1) an open night that names them; (2) a stay that names them (theirs over everyone's); (3) on their last
 * day, the night before, by 1 then 2; (4) inside their dates with no night of their own (in the air): (4a) the night before,
 * by 1 then 2, when it is inside their dates (they woke there); (4b) only otherwise, their next night's city (they are
 * arriving); (5) the day's city. So Jan 1 at Angkor Wat reads Siem Reap, the night before. Outside their dates: the day's city. Batch 142 made Ho Chi Minh City the city of Dec 19–21 for
 * the whole trip; this keeps it Ken and Larisa's, and Hanoi for the four who land there.
 */
export function cityFor(p: EggPerson, day: string, place: EggPlace): string | null {
  const dayCity = place.dayCity[day] || null;
  if (!p.from || !p.to || day < p.from || day > p.to) return dayCity;
  const tonight = sleepsIn(p, day, place);
  if (tonight) return tonight;
  if (day === p.to) return sleepsIn(p, prevDay(day), place) || dayCity;
  // STEP4 (4a: the night before, inside their dates; 4b: their next night)
  const woke = prevDay(day) >= p.from ? sleepsIn(p, prevDay(day), place) : null;
  if (woke) return woke;
  for (let n = nextDay(day); n < p.to; n = nextDay(n)) { const c = sleepsIn(p, n, place); if (c) return c; }
  return dayCity;
}

/** Which story pool a person's day draws from: before they leave, the country's; on their days, their city (`cityFor`);
 *  after their last day, or before the stories start, none. */
export function poolOn(p: EggPerson, day: string, place: EggPlace): EggPool | null {
  if (day < place.start || day > p.to) return null;
  if (day < p.from) return place.before;
  return poolOfCity(cityFor(p, day, place));
}

/** Is a story's pool a city where this person sleeps (by a stay or open night naming them, or everyone) that night, the
 *  night before, or (only when the night before has none of theirs) their next night? Written apart from `poolOn` and `cityFor`, so a test can catch either one wrong. */
export function placeCheck(p: EggPerson, day: string, pool: EggPool, place: EggPlace): boolean {
  if (day < p.from) return pool === place.before || pool === "hanoipre";
  const me = p.name.trim().split(/\s+/)[0].toLowerCase();
  const mine = (who: string | null) => !who || /^everyone$/i.test(who.trim()) || who.toLowerCase().split(/[^\p{L}]+/u).includes(me);
  const cities = (night: string) => [
    ...place.openNights.filter((o) => o.from <= night && night < o.to && mine(o.who)).map((o) => o.city),
    ...place.stays.filter((s) => s.from <= night && night < s.to && mine(s.forWhom)).map((s) => s.city),
  ];
  // (their next night, only when the night before has no bed for them: the first night after this one with one, up to
  //  their last day)
  const woke = cities(prevDay(day));
  let later: string[] = [];
  for (let n = nextDay(day); !woke.length && n <= p.to && !later.length; n = nextDay(n)) later = cities(n);
  return [...cities(day), ...woke, ...later].some((c) => poolOfCity(c) === pool);
}

/** The kind a person's nth story is: their lane's, and the other kind every third one */
export function kindFor(lane: string | null, n: number): Egg["kind"] {
  const main: Egg["kind"] = lane === "now" ? "now" : "then";
  return n % 3 === 2 ? (main === "now" ? "then" : "now") : main;
}

/** Every person's story id for every day: name → day → egg id. Days in order, people in the list's order; each takes the
 *  first story of their pool and kind that they haven't had and nobody else has that day; their kind run dry, the other
 *  kind; the pool run dry, none (never a repeat). From `place.cutover` on, the new pick (`newPick`, below). */
export function eggTable(people: EggPerson[], place: EggPlace, eggs: Egg[] = EGGS): Record<string, Record<string, string>> {
  const out: Record<string, Record<string, string>> = {};
  const seen = new Map<string, Set<string>>(people.map((p) => [p.name, new Set()]));
  const count = new Map<string, number>(people.map((p) => [p.name, 0]));
  // (how many people each story has been shown to so far, every day counted: the new pick's measure)
  const shown = new Map<string, number>();
  const last = people.reduce((m, p) => (p.to > m ? p.to : m), place.start);
  for (let day = place.start; day <= last; day = nextDay(day)) {
    const taken = new Set<string>();
    if (place.own && day >= place.own) { ownPick(day); continue; }
    if (place.cutover && day >= place.cutover) { newPick(day); continue; }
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
      shown.set(egg.id, (shown.get(egg.id) ?? 0) + 1);
      (out[p.name] ||= {})[day] = egg.id;
    }
  }
  /** The new pick (Batch 155, Fable's plan A3b): the same four or five went round one family while nine of Hanoi's twenty
   *  were shown to nobody. A story dated for this day (`on`) goes first, to the first person in its pool who wants its
   *  kind, else the first in its pool; then each person, in the list's order, takes the story of their pool and kind
   *  (the other kind if theirs is dry) shown to the fewest people so far, not had by them and not taken today, ties by
   *  the file's order. A dated story is never given on another day; nobody has one twice. */
  function newPick(day: string) {
    const taken = new Set<string>();
    const served = new Set<string>();
    const pools = new Map(people.map((p) => [p.name, poolOn(p, day, place)]));
    const give = (p: EggPerson, e: Egg) => {
      taken.add(e.id); served.add(p.name); seen.get(p.name)!.add(e.id);
      count.set(p.name, count.get(p.name)! + 1);
      shown.set(e.id, (shown.get(e.id) ?? 0) + 1);
      (out[p.name] ||= {})[day] = e.id;
    };
    for (const e of eggs.filter((x) => x.on === day)) {
      const pool = people.filter((p) => pools.get(p.name) === e.pool && !served.has(p.name) && !seen.get(p.name)!.has(e.id));
      const who = pool.find((p) => kindFor(p.lane, count.get(p.name)!) === e.kind) || pool[0];
      if (who) give(who, e);
    }
    for (const p of people) {
      const pool = pools.get(p.name);
      if (!pool || served.has(p.name)) continue;
      const want = kindFor(p.lane, count.get(p.name)!);
      const least = (k: Egg["kind"]) => {
        let best: Egg | null = null;
        for (const e of eggs) {
          if (e.pool !== pool || e.kind !== k || e.on || seen.get(p.name)!.has(e.id) || taken.has(e.id)) continue;
          if (!best || (shown.get(e.id) ?? 0) < (shown.get(best.id) ?? 0)) best = e;
        }
        return best;
      };
      const egg = least(want) || least(want === "now" ? "then" : "now");
      if (egg) give(p, egg);
    }
  }
  /** Each person their own (Part C, Dec 9 2026; Ken's words at OWN_FROM). The new pick handed the first person in the
   *  list, the one who may copy, a fresh story every day, so the others ran out and shared. Here everyone else picks
   *  first, exactly as in the new pick, and a story counts as shown only when one of them has had it. The one who may
   *  copy picks last and uses nothing up: from the END of the file (the stories the others reach last), not had by
   *  them, and not one handed out today while another is left. A dated story goes to the first of the others in its
   *  pool who wants its kind, else the first of them in its pool, and to the one who may copy as well: it is about
   *  the place the plan takes them all that day. */
  function ownPick(day: string) {
    const taken = new Set<string>();
    const served = new Set<string>();
    const pools = new Map(people.map((p) => [p.name, poolOn(p, day, place)]));
    const give = (p: EggPerson, e: Egg) => {
      served.add(p.name); seen.get(p.name)!.add(e.id);
      count.set(p.name, count.get(p.name)! + 1);
      if (!mayCopy(p)) { taken.add(e.id); shown.set(e.id, (shown.get(e.id) ?? 0) + 1); }
      (out[p.name] ||= {})[day] = e.id;
    };
    const others = people.filter((p) => !mayCopy(p)), copiers = people.filter(mayCopy);
    for (const e of eggs.filter((x) => x.on === day)) {
      const inPool = (ps: EggPerson[]) => ps.filter((p) => pools.get(p.name) === e.pool && !served.has(p.name) && !seen.get(p.name)!.has(e.id));
      const pool = inPool(others);
      const who = pool.find((p) => kindFor(p.lane, count.get(p.name)!) === e.kind) || pool[0];
      if (who) give(who, e);
      for (const c of inPool(copiers)) give(c, e);
    }
    for (const p of others) {
      const pool = pools.get(p.name);
      if (!pool || served.has(p.name)) continue;
      const want = kindFor(p.lane, count.get(p.name)!);
      const least = (k: Egg["kind"]) => {
        let best: Egg | null = null;
        for (const e of eggs) {
          if (e.pool !== pool || e.kind !== k || e.on || seen.get(p.name)!.has(e.id) || taken.has(e.id)) continue;
          if (!best || (shown.get(e.id) ?? 0) < (shown.get(best.id) ?? 0)) best = e;
        }
        return best;
      };
      const egg = least(want) || least(want === "now" ? "then" : "now");
      if (egg) give(p, egg);
    }
    const fromEnd = [...eggs].reverse();
    for (const p of copiers) {
      const pool = pools.get(p.name);
      if (!pool || served.has(p.name)) continue;
      const want = kindFor(p.lane, count.get(p.name)!), other: Egg["kind"] = want === "now" ? "then" : "now";
      const last = (k: Egg["kind"], untaken: boolean) => fromEnd.find((e) => e.pool === pool && e.kind === k && !e.on && !seen.get(p.name)!.has(e.id) && (!untaken || !taken.has(e.id)));
      const egg = last(want, true) || last(other, true) || last(want, false) || last(other, false);
      if (egg) give(p, egg);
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
