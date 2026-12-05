/**
 * The short stories a person sees on their first open of the day (Ken, Dec 5 2026). Each is true: every fact in it was
 * read on the two pages beside it, opened by Claude before it went in. Public facts only: no traveler's name, no plan.
 *
 * The rules each one keeps (Ken's words, Dec 5): "short, fun, interesting, unexpected"; "You cannot lie to these
 * people"; "never self-referential". 25 words at most (the card fades after 8 seconds). It never says what the reader
 * likes, never says "here" or "tonight" (a person may be on the way there), and never names a hotel as theirs.
 * "now": where people go now, with proof a reader could check (a Michelin listing, a count of reviews, a famous visit),
 * never "viral" without a number. "then": history and oddities.
 * `photo`: the city whose checked photos the card shows.
 */
export type EggPool = "vietnam" | "hanoi" | "hcmc" | "hue" | "hoian" | "siemreap" | "shigakogen" | "tokyo";
export interface Egg { id: string; pool: EggPool; kind: "now" | "then"; text: string; photo: string; sources: [string, string] }

export const EGGS: Egg[] = [
];
