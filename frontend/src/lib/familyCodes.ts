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
/** The reader's first name ("Ken Rosen" → "Ken"); "" for nobody (someone following from home) */
const ownName = (reader: string | null | undefined) => (reader || "").trim().split(/\s+/)[0];
/** The reader's own name among `names` as "you", first; the others in their order (reader 19, clause 1n: "Ken and
 *  Larisa may join" on Ken's own phone spoke of him in the third person) */
const youFirst = (names: string[], reader: string | null | undefined) => {
  const own = ownName(reader);
  const at = own ? names.findIndex((n) => same(n, own)) : -1;
  return at < 0 ? names : ["you", ...names.filter((_, k) => k !== at)];
};
const capital = (s: string) => s.replace(/^./, (c) => c.toUpperCase());

/** A line that is only a bracket of her codes, read: its words inside, the people its codes stand for, and whether it is
 *  a "join"; null when it is not such a line or a code cannot be told */
function bracketOf(line: string, parties: string[][]): { inner: string; named: string[]; joins: boolean } | null {
  const m = line.trim().match(/^\((.*)\)$/);
  if (!m) return null;
  const inner = m[1].trim();
  const codes = inner.match(/\b[A-Z]{3,6}\b/g);
  if (!codes) return null;
  const rest = inner.replace(/\b[A-Z]{3,6}\b/g, "").replace(/\b(join|with)\b/gi, "").replace(/[&?,\s]/g, "");
  if (rest) return null;
  const people = codes.map((c) => codePeople(c, parties));
  if (people.some((p) => !p)) return null;
  return { inner, named: [...new Set((people as string[][]).flat())], joins: /^join\b/i.test(inner) };
}

export type JoinSplit = { firm: string[]; mayJoin: string[] };
/** Who a line is firmly for and who may join it (Batch 232r PART TWO, after reader 20: at 6:30 PM the day page read "You
 *  and Larisa may join" over "Yours · Ken, Larisa, …"; Ken was "You" on one line and "Ken" on the next, and "Yours" said
 *  booked while "may join" said optional). A line whose words hold a "(Join CODE?)" bracket is firmly the code's people's;
 *  the rest of the line's own people may join. Both in the line's own order. Null: no such bracket, a code the trip's
 *  parties cannot tell, or nobody on the line but the code's people. */
export function joinSplit(detail: string | null | undefined, forWhom: string | null | undefined, parties: string[][]): JoinSplit | null {
  const onLine = namesIn(forWhom);
  if (!onLine.length) return null;
  for (const line of (detail || "").split("\n")) {
    const b = bracketOf(line, parties);
    if (!b || !b.joins || !b.named.every((n) => onLine.some((o) => same(o, n)))) continue;
    const firm = onLine.filter((o) => b.named.some((n) => same(o, n)));
    const mayJoin = onLine.filter((o) => !b.named.some((n) => same(o, n)));
    if (mayJoin.length) return { firm, mayJoin };
  }
  return null;
}

/** The whose row of such a line, said once: names only the firm people. To one of them "Yours · Bo, Cy & Al" (the line
 *  of her words under it says who may join, familyCodeWords). To a reader who only may join, the one row in place of the
 *  two: "Bo, Cy & Al · you and Larisa may join". To someone following from home (`reader` null), the names. */
export function joinWhose(s: JoinSplit, reader: string | null | undefined): string {
  const firm = join(s.firm, "&");
  const own = ownName(reader);
  if (!own) return firm;
  if (s.firm.some((n) => same(n, own))) return `Yours · ${firm}`;
  if (s.mayJoin.some((n) => same(n, own))) return `${firm} · ${join(youFirst(s.mayJoin, reader), "and")} may join`;
  return `For ${firm}`;
}

/**
 * A line of a plan line's words, read for her codes. A line that is only a bracket of codes:
 * - "(Join ABC?)" on a line whose people include the code's: the others on the line "may join" ("Ken and Larisa may
 *   join"); nobody else on it: nothing.
 * - "(ABC & DEXE)", "(with DEXEN)": nothing when the line's own people already include everyone the codes name (its
 *   "Yours ·" row says them); otherwise the names in the code's place.
 * `reader`: the signed-in person's name (none for someone following from home). Their own name is "you", first in the
 * list: "(with you, Eve, Xu & Eli)". Everyone else reads the names.
 * A reader who may join: nothing, since the line's whose row says it once ("Bo, Cy & Al · you and Larisa may join",
 * joinWhose; reader 20).
 * Any other words, or a code the trip's parties cannot tell: the line as it is. Null: the line is not said.
 */
export function familyCodeWords(line: string, forWhom: string | null | undefined, parties: string[][], reader?: string | null): string | null {
  const b = bracketOf(line, parties);
  if (!b) return line;
  const { inner, named, joins } = b;
  const onLine = namesIn(forWhom);
  const allOn = onLine.length > 0 && named.every((n) => onLine.some((o) => same(o, n)));
  if (allOn) {
    if (!joins) return null;
    const others = onLine.filter((o) => !named.some((n) => same(o, n)));
    const own = ownName(reader);
    if (own && others.some((o) => same(o, own))) return null;
    return others.length ? `${capital(join(others, "and"))} may join` : null;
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
