/**
 * The bar grows (Batch 224, start-simple-plan.md). Ken's order stands (Nov 25, Dec 4 2026): Home, Today, Notes, Scout,
 * Budget, Convert, Phrases. A person's bar shows the ones they have, in that order:
 *   Home, Today, Scout: always.
 *   Convert, Phrases: from the day before the person's own first day until the trip ends, or once used. The bar drawn
 *   asks barOnFirstDay: from their first day abroad (Batch 230: the second judge's new person had both on her bar in
 *   California; the lead, Dec 19: "on the person's first day abroad, not before").
 *   Notes: once the person has written a note (on any trip), or used Notes.
 *   Budget: a planner, anyone who has added a payment (on any trip), or anyone who has opened Budget.
 * While any of Notes, Budget, Convert or Phrases is not on the bar, the bar ends with More, which lists the rest. Someone
 * following from home keeps the bar Batch 220 gave them: Home, Today, and Scout once it answers them; no More.
 * Pure: BottomNav calls it; backend/tests/start-simple-224-phone.test.ts checks it.
 */

export type BarKey = "home" | "today" | "notes" | "scout" | "budget" | "convert" | "phrases";
export type MoreKey = "notes" | "budget" | "convert" | "phrases";
/** Ken's order */
export const BAR_ORDER: BarKey[] = ["home", "today", "notes", "scout", "budget", "convert", "phrases"];
export const MORE_ORDER: MoreKey[] = ["notes", "budget", "convert", "phrases"];

/** What a person has used, kept on Wander (preferences.used) and on the phone: a date for each thing first used; `told`,
 *  the bar's lines said once; `tip`, Scout's tips shown once (each a date) */
export type Used = {
  notes?: string; budget?: string; convert?: string; phrases?: string; scout?: string;
  told?: Partial<Record<string, string>>;
  tip?: Partial<Record<string, string>>;
};

export interface BarPerson {
  planner: boolean;
  /** following from home (Batch 220); `scout` once Scout answers them */
  following: { scout: boolean } | null;
  /** a note of theirs is known on this phone */
  hasNote: boolean;
}

/** Whether the trip offers each now at all: Convert while its money is foreign and the trip not over, Phrases while the
 *  card has phrases for the country (the components' own rules) */
export type Offered = { convert: boolean; phrases: boolean };

/** YYYY-MM-DD, one day earlier */
export function dayBefore(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/**
 * The buttons on this person's bar, in Ken's order (More is not among them: `moreFor` says whether it shows).
 * @param today the phone's date, YYYY-MM-DD (the date Home's card counts the days by)
 * @param tripDays the person's own first day and the trip's last day; null when this phone doesn't know them yet
 */
export function barFor(person: BarPerson, used: Used, today: string, tripDays: { first: string | null; last: string | null }, offered: Offered = { convert: true, phrases: true }): BarKey[] {
  if (person.following) return person.following.scout ? ["home", "today", "scout"] : ["home", "today"];
  const traveling = !!tripDays.first && today >= dayBefore(tripDays.first) && (!tripDays.last || today <= tripDays.last);
  const has: Record<BarKey, boolean> = {
    home: true,
    today: true,
    scout: true,
    notes: person.hasNote || !!used.notes,
    budget: person.planner || !!used.budget,
    convert: offered.convert && (traveling || !!used.convert),
    phrases: offered.phrases && (traveling || !!used.phrases),
  };
  return BAR_ORDER.filter((k) => has[k]);
}

/** YYYY-MM-DD, one day later */
export function dayAfter(ymd: string): string {
  const d = new Date(`${ymd}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
/** The bar as barFor draws it, with Convert and Phrases joining on the person's own first day abroad rather than the day
 *  before (Batch 230; SimpleBar asks this one: barFor itself is in the switch-off build, which stays as it was) */
export function barOnFirstDay(person: BarPerson, used: Used, today: string, tripDays: { first: string | null; last: string | null }, offered: Offered = { convert: true, phrases: true }): BarKey[] {
  return barFor(person, used, today, { first: tripDays.first ? dayAfter(tripDays.first) : null, last: tripDays.last }, offered);
}

/** What More lists: each of Notes, Budget, Convert and Phrases the trip offers that is not on the bar. Empty means no
 *  More. Never for someone following from home. */
export function moreFor(person: BarPerson, bar: BarKey[], offered: Offered = { convert: true, phrases: true }): MoreKey[] {
  if (person.following) return [];
  return MORE_ORDER.filter((k) => !bar.includes(k) && (k === "convert" ? offered.convert : k === "phrases" ? offered.phrases : true));
}

/** More's rows, name and one line (the plan's words, final) */
export const MORE_ROWS: Record<MoreKey, { name: string; line: string }> = {
  notes: { name: "Notes", line: "A line about your day, written or spoken" },
  budget: { name: "Budget", line: "Who pays next" },
  convert: { name: "Convert", line: "Turn a price into dollars" },
  phrases: { name: "Phrases", line: "Everyday lines to show someone" },
};

/**
 * The one line said above the bar when buttons join it (once ever each, kept in used.told). `added`: the keys on the
 * bar now (any not yet in `told` joined since the phone's first drawing, which marks what it holds as said); `told`:
 * what has been said before. Null when there is nothing
 * new to say. The plan's words: "Convert and Phrases are on the bar now, for {country}." "Your notes are on the bar
 * now." "Budget is on the bar now." (One of Convert or Phrases alone: start-simple-plan.md, Q4.)
 */
export function arrivalLine(added: BarKey[], told: Used["told"], country: string | null): { keys: BarKey[]; words: string } | null {
  const fresh = added.filter((k) => (k === "convert" || k === "phrases" || k === "notes" || k === "budget") && !told?.[k]);
  if (!fresh.length) return null;
  const pair = fresh.includes("convert") && fresh.includes("phrases");
  const forCountry = country ? `, for ${country}` : "";
  if (pair) return { keys: ["convert", "phrases"], words: `Convert and Phrases are on the bar now${forCountry}.` };
  if (fresh.includes("convert")) return { keys: ["convert"], words: `Convert is on the bar now${forCountry}.` };
  if (fresh.includes("phrases")) return { keys: ["phrases"], words: `Phrases is on the bar now${forCountry}.` };
  if (fresh.includes("notes")) return { keys: ["notes"], words: "Your notes are on the bar now." };
  return { keys: ["budget"], words: "Budget is on the bar now." };
}

/** A list from one trip, as Wander gives it: that trip's notes (each says whether it is the reader's), and its Budget
 *  (a couples' trip keeps its payments in `items`, a families' trip in `family.items`); either missing when not read */
export type TripLists = {
  notes?: ({ mine?: boolean } | null)[] | null;
  ledger?: { items?: ({ addedByName?: string | null } | null)[] | null; family?: { items?: ({ addedByName?: string | null } | null)[] | null } | null } | null;
};

/**
 * What a person already has in Wander counts as used (start-simple-plan.md Q1, Fable, Dec 19): Notes for anyone with a
 * note of their own on any trip, Budget for anyone who has added a payment on any trip. The same rule on every open
 * until it finds one (then the find is kept in `used`), so it is never a one-time step at the switch's flip.
 * A payment is theirs when Wander stamped it with their name (the server writes addedByName from the name they sign
 * in with). Pure: SimpleBar asks it; the 224 test checks it.
 */
export function heldInWander(trips: (TripLists | null | undefined)[], me: string | null | undefined): { notes: boolean; budget: boolean } {
  const name = (me || "").trim().toLowerCase();
  const paidBy = (l: TripLists["ledger"]) => [...(l?.items || []), ...(l?.family?.items || [])];
  return {
    notes: trips.some((t) => Array.isArray(t?.notes) && t!.notes!.some((n) => !!n?.mine)),
    budget: !!name && trips.some((t) => paidBy(t?.ledger).some((p) => (p?.addedByName || "").trim().toLowerCase() === name)),
  };
}

/** The tour's last step while More is on the bar (Fable, Dec 19, Q3): it names what is under More for this person, in
 *  Ken's bar order. Null when More holds nothing. */
export function moreStepWords(more: MoreKey[]): string | null {
  const names = MORE_ORDER.filter((k) => more.includes(k)).map((k) => MORE_ROWS[k].name);
  if (!names.length) return null;
  // (Notes alone are the person's own, as the arrival line says them: Fable, Dec 19)
  if (names.length === 1 && more.includes("notes")) return "Your notes are under More. Open them and they stay on the bar.";
  if (names.length === 1) return `${names[0]} is under More. Open it and it stays on the bar.`;
  const list = `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return names.length === 2
    ? `${list} are under More. Open either and it stays on the bar.`
    : `${list} are under More. Open any of them and it stays on the bar.`;
}

/** Two copies of `used` together (the phone's and Wander's): the earliest date of each, and every line and tip said */
export function mergeUsed(a: Used | null | undefined, b: Used | null | undefined): Used {
  const out: Used = {};
  const early = (x?: string, y?: string) => (x && y ? (x < y ? x : y) : x || y);
  for (const k of ["notes", "budget", "convert", "phrases", "scout"] as const) {
    const v = early(a?.[k], b?.[k]);
    if (v) out[k] = v;
  }
  const told = { ...(b?.told || {}), ...(a?.told || {}) };
  if (Object.keys(told).length) out.told = told;
  const tip = { ...(b?.tip || {}), ...(a?.tip || {}) };
  if (Object.keys(tip).length) out.tip = tip;
  return out;
}

/** Whether `a` holds something `b` lacks (then Wander's copy needs it) */
export function usedAhead(a: Used, b: Used | null | undefined): boolean {
  const m = mergeUsed(a, b);
  return JSON.stringify(m) !== JSON.stringify(mergeUsed(b, b));
}
