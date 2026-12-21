/**
 * Batch 232r PART TWO, Q7: her family codes said as people. Her sheet writes a family by its people's first letters
 * ("(Join ABC?)", "(ABC & DEXE)", "(with DEXEN)"); no reader knew them. A code is read through the trip's own data, never
 * a list in code: the parties the plan already names on flights, check-ins and check-outs (lib/guideDisplay partiesOf),
 * matched by their people's first letters. One letter her sheet does not explain may be left over ("DEXEN": the four of
 * "DEXE" and an N); two codes that could each be more than one family are not read at all. Her cell's words stay as
 * they are in the data and in "From Larisa's sheet"; only the line on the screen changes.
 */

/** "Ken, Larisa & Kit" → ["Ken", "Larisa", "Kit"] */
export function namesIn(who: string | null | undefined): string[] {
  return (who || "").split(/\s*(?:,|&|\band\b)\s*/).map((n) => n.trim()).filter(Boolean);
}

const lettersOf = (names: string[]) => names.map((n) => n[0]!.toUpperCase()).sort().join("");
/** Whether every letter of `part` is among `whole`'s, counted (both sorted) */
function within(part: string, whole: string): boolean {
  let k = 0;
  for (const c of whole) if (k < part.length && part[k] === c) k++;
  return k === part.length;
}

/** The people a code stands for, from the trip's parties (each a list of names); null when it cannot be told */
export function codePeople(code: string, parties: string[][]): string[] | null {
  const want = code.toUpperCase().split("").sort().join("");
  const found: { names: string[]; left: number }[] = [];
  const n = Math.min(parties.length, 10);
  for (let mask = 1; mask < 1 << n; mask++) {
    const names = parties.filter((_, k) => mask & (1 << k)).flat();
    const got = lettersOf(names);
    if (!within(got, want)) continue;
    const left = want.length - got.length;
    if (left <= 1) found.push({ names, left });
  }
  const best = Math.min(...found.map((f) => f.left));
  const at = found.filter((f) => f.left === best);
  // (the same people found twice, as two parties or as one, are one reading)
  const readings = new Set(at.map((f) => [...new Set(f.names)].sort().join("|")));
  return readings.size === 1 ? [...new Set(at[0].names)] : null;
}

const join = (names: string[], and: string) => (names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`);
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
/** The reader's own name among `names` as "you", first; the others in their order (reader 19, clause 1n: "Ken and
 *  Larisa may join" on Ken's own phone spoke of him in the third person) */
const youFirst = (names: string[], reader: string | null | undefined) => {
  const own = (reader || "").trim().split(/\s+/)[0];
  const at = own ? names.findIndex((n) => same(n, own)) : -1;
  return at < 0 ? names : ["you", ...names.filter((_, k) => k !== at)];
};
const capital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/**
 * A line of a plan line's words, read for her codes. A line that is only a bracket of codes:
 * - "(Join ABC?)" on a line whose people include the code's: the others on the line "may join" ("Ken and Larisa may
 *   join"); nobody else on it: nothing.
 * - "(ABC & DEXE)", "(with DEXEN)": nothing when the line's own people already include everyone the codes name (its
 *   "Yours ·" row says them); otherwise the names in the code's place.
 * `reader`: the signed-in person's name (none for someone following from home). Their own name is "you", first in the
 * list: "You and Larisa may join", "You may join", "(with you, Eve, Xu & Eli)". Everyone else reads the names.
 * Any other words, or a code the trip's parties cannot tell: the line as it is. Null: the line is not said.
 */
export function familyCodeWords(line: string, forWhom: string | null | undefined, parties: string[][], reader?: string | null): string | null {
  const m = line.trim().match(/^\((.*)\)$/);
  if (!m) return line;
  const inner = m[1].trim();
  const codes = inner.match(/\b[A-Z]{3,6}\b/g);
  if (!codes) return line;
  const rest = inner.replace(/\b[A-Z]{3,6}\b/g, "").replace(/\b(join|with)\b/gi, "").replace(/[&?,\s]/g, "");
  if (rest) return line;
  const people = codes.map((c) => codePeople(c, parties));
  if (people.some((p) => !p)) return line;
  const named = [...new Set((people as string[][]).flat())];
  const onLine = namesIn(forWhom);
  const allOn = onLine.length > 0 && named.every((n) => onLine.some((o) => same(o, n)));
  const joins = /^join\b/i.test(inner);
  if (allOn) {
    if (!joins) return null;
    const others = onLine.filter((o) => !named.some((n) => same(o, n)));
    return others.length ? `${capital(join(youFirst(others, reader), "and"))} may join` : null;
  }
  // (the codes' people as one list, after her own "join" or "with": "(with Dee, Eve, Xu & Eli)")
  const lead = inner.match(/^(join|with)\b/i)?.[1];
  const list = join(youFirst(named, reader), "&");
  return `(${lead ? `${lead} ${list}` : capital(list)}${joins ? "?" : ""})`;
}

/** "Yours ·" with every person on the trip that day says "Everyone" (finding 23); `dayPeople` from lib/guideDisplay
 *  peopleOn. Two or more people on the trip that day, all of them on the line: "Everyone"; else the line's own words. */
export function everyoneWho(forWhom: string | null | undefined, dayPeople: string[]): string | null {
  if (!forWhom) return forWhom ?? null;
  const onLine = namesIn(forWhom);
  if (dayPeople.length < 2 || /^everyone$/i.test(forWhom)) return forWhom;
  return dayPeople.every((p) => onLine.some((o) => same(o, p))) ? "Everyone" : forWhom;
}
