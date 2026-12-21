/**
 * Who pays next on a trip of families, when two or more are even with each other (Batch 232r PART TWO, the lead's
 * ruling). The server names the family on the trip today that has paid furthest below its share (paid − share, its
 * "balance"); between families within a dollar of each other, which the server itself counts as even (familyLedger
 * CLOSE_CENTS), that comes down to the order the families are listed in, or to a leftover cent that order handed out:
 * nothing a person can see. So the phone names every family on the trip today within a dollar of the one the server
 * names, in the families' order ("A or B", "A, B or C"), and one line under them says what was measured and that
 * either can pay next.
 */
import type { FamilyLedger } from "./expenses";
import { money } from "./rates";

/** Within this many cents of each other, families count as even (the server's CLOSE_CENTS) */
const EVEN_WITHIN_CENTS = 100;
const cents = (n: number | undefined) => Math.round((n ?? 0) * 100);

/** The families that pay next, in the families' order: the one the server names and any on the trip today even with it */
export function payNextFamilies(f: Pick<FamilyLedger, "next" | "parties" | "here" | "balance">): string[] {
  if (!f.next) return [];
  const low = cents(f.balance[f.next]);
  const even = f.parties.filter((p) => f.here.includes(p) && Math.abs(cents(f.balance[p]) - low) < EVEN_WITHIN_CENTS);
  return even.includes(f.next) ? even : [f.next];
}

/** "A", "A or B", "A, B or C" */
export function orWords(names: string[]): string {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} or ${names[names.length - 1]}`;
}

/** The line under two or more families named to pay next: what each has paid against its share (to the cent when they
 *  match; "about", in whole dollars, when a few cents part them), and that either, or any of them, can pay next. No
 *  count word and no "even" (reader 19, clause 1n: "The two families are even: …" sat right above "To be even now, …",
 *  "even" twice in two meanings; the lead's words) */
export function evenFamiliesLine(f: Pick<FamilyLedger, "balance">, names: string[]): string | null {
  if (names.length < 2) return null;
  const all = names.map((p) => cents(f.balance[p]));
  const same = all.every((c) => c === all[0]);
  const c = all[0];
  const amount = same ? money(Math.abs(c) / 100, "USD") : `about $${Math.round(Math.abs(c) / 100).toLocaleString("en-US")}`;
  const against = same && c === 0 ? "exactly its share"
    : !same && Math.round(Math.abs(c) / 100) === 0 ? "close to its share"
    : `${amount} ${c < 0 ? "less" : "more"} than its share`;
  return `Each has paid ${against}, so ${names.length === 2 ? "either" : "any of them"} can pay next.`;
}

/** In a tie, the one family that each of those named together would pay exactly what it is behind (the server's
 *  scoutFamilyMoney tiedEvenTo, the same rule): their "To be even now" sentences would say again the amount the line
 *  above has said, so they become one sentence without it. Null when that isn't so. Batch 239 (reader C: $34.54 three
 *  times in three sentences). */
export function tiedEvenTo(f: Pick<FamilyLedger, "balance" | "even">, names: string[]): string | null {
  if (names.length < 2) return null;
  const theirs = names.map((p) => f.even.filter((e) => e.from === p));
  if (theirs.some((t) => t.length !== 1)) return null;
  const to = theirs[0][0].to;
  return theirs.every((t, i) => t[0].to === to && cents(t[0].usd) === -cents(f.balance[names[i]]) && cents(t[0].usd) === cents(theirs[0][0].usd)) ? to : null;
}
