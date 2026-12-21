/**
 * Batch 232r PART TWO, after reader 20 (finding A). Met: on the day page at 6:30 PM a line read "You and Larisa may
 * join" and under it "Yours · Ken, Larisa, …": the same person was "You" on one line and "Ken" on the next, and "Yours"
 * said booked while "may join" said optional. Fixed means (the lead's ruling), for the open line and the closed line:
 * - a line with a "(Join CODE?)" bracket is firmly for the code's people; the rest of the line's people may join;
 * - the whose row names only the firm people, "Yours ·" first only when the reader is one of them;
 * - a reader who only may join sees one row in place of the two: the firm people, then "you … may join";
 * - a firm reader sees "Yours · …" and "… may join" as before; someone following from home sees names, never "you";
 * - the line stays in the may-join reader's day; lines with no "(Join …?)" bracket are untouched, "Everyone" included.
 * Made-up families as in family-codes-232r2-phone: Ken & Larisa; "Bo, Cy & Al" (ABC); "Dee, Eve, Xu & Eli" (DEXE).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const C: any = await import(`${SRC}/lib/familyCodes.ts`);
const D: any = await import(`${SRC}/lib/daySimple.ts`);
const day = fs.readFileSync(`${SRC}/pages/DayPage.tsx`, "utf-8");

const parties = [["Ken", "Larisa"], ["Bo", "Cy", "Al"], ["Dee", "Eve", "Xu", "Eli"], ["Ken", "Larisa", "Kit"]];
const LINE = "Ken, Larisa, Bo, Cy & Al";
const DETAIL = "Meet at the shop\n(Join ABC?)";
const split = () => C.joinSplit?.(DETAIL, LINE, parties);
const row = (reader: string | null) => (C.joinWhose ? C.joinWhose(split(), reader) : undefined);

describe("a \"(Join CODE?)\" line says who it is for once", () => {
  it("the code's people are firm; the rest of the line's people may join", () => {
    expect(split()).toEqual({ firm: ["Bo", "Cy", "Al"], mayJoin: ["Ken", "Larisa"] });
  });
  it("a reader who only may join sees one row: the firm people, then \"you … may join\"", () => {
    expect(row("Ken")).toBe("Bo, Cy & Al · you and Larisa may join");
    expect(row("Larisa")).toBe("Bo, Cy & Al · you and Ken may join");
    expect(row("Ken Rosen")).toBe("Bo, Cy & Al · you and Larisa may join");
    // (and the line of her words is not said a second time)
    expect(C.familyCodeWords("(Join ABC?)", LINE, parties, "Ken")).toBe(null);
    expect(C.familyCodeWords("(Join ABC?)", LINE, parties, "Larisa")).toBe(null);
    // (alone)
    expect(C.joinWhose?.(C.joinSplit?.("(Join ABC?)", "Ken, Bo, Cy & Al", parties), "Ken")).toBe("Bo, Cy & Al · you may join");
    expect(C.familyCodeWords("(Join ABC?)", "Ken, Bo, Cy & Al", parties, "Ken")).toBe(null);
  });
  it("a firm reader sees \"Yours ·\" with the firm people only, and the others \"may join\" as before", () => {
    expect(row("Bo")).toBe("Yours · Bo, Cy & Al");
    expect(row("cy")).toBe("Yours · Bo, Cy & Al");
    expect(C.familyCodeWords("(Join ABC?)", LINE, parties, "Bo")).toBe("Ken and Larisa may join");
  });
  it("someone following from home sees names only, never \"you\"", () => {
    expect(row(null)).toBe("Bo, Cy & Al");
    expect(C.familyCodeWords("(Join ABC?)", LINE, parties, null)).toBe("Ken and Larisa may join");
  });
  it("a line with no \"(Join …?)\" bracket is untouched, \"Everyone\" included", () => {
    expect(C.joinSplit?.(null, LINE, parties)).toBe(null);
    expect(C.joinSplit?.("Meet at the shop", LINE, parties)).toBe(null);
    expect(C.joinSplit?.("(ABC & DEXE)", "Ken, Larisa, Bo, Cy, Al, Dee, Eve, Xu & Eli", parties)).toBe(null);
    expect(C.joinSplit?.("(with DEXEN)", "Ken & Larisa", parties)).toBe(null);
    expect(C.joinSplit?.("Arrive in walking clothes (with a daypack)", LINE, parties)).toBe(null);
    expect(D.closedWhose("Ken & Larisa", true, false)).toBe("Yours · Ken & Larisa");
    expect(D.closedWhose("Everyone", true, false)).toBe(null);
    expect(C.everyoneWho("Ken, Larisa, Bo, Cy & Al", ["Ken", "Larisa", "Bo", "Cy", "Al"])).toBe("Everyone");
  });
  it("a bracket that names nobody else on the line, or a code the trip cannot tell, splits nothing", () => {
    expect(C.joinSplit?.("(Join ABC?)", "Bo, Cy & Al", parties)).toBe(null);
    expect(C.joinSplit?.("(Join ZQW?)", LINE, parties)).toBe(null);
    expect(C.joinSplit?.("(Join ABC?)", "Ken & Larisa", parties)).toBe(null);
  });
  it("whether the closed lines say whose is decided from the words they show", () => {
    // (every line the same people's, one of them a may-join line: the may-join reader's row differs, so rows show)
    const lines = [
      { forWhom: LINE, mine: true },
      { forWhom: LINE, mine: true, words: "Bo, Cy & Al · you and Larisa may join" },
    ];
    expect(D.closedWhoseShows(lines, false)).toBe(true);
    expect(D.closedWhoseShows([{ forWhom: LINE, mine: true }, { forWhom: LINE, mine: true }], false)).toBe(false);
  });
  it("the day page draws both rows, open and closed, from these words; the line stays in the reader's day", () => {
    expect(day).toMatch(/const joinRow = joinAt \? joinWhose\(joinAt, fromHome \? null : me\) : null;/);
    expect(day).toContain("joinRow ?? closedWhose(whoShown, isFor(i, me), fromHome)");
    expect(day).toMatch(/\{i\.forWhom && !theirs && <span className="text-\[#514636\]">\{joinRow \?\? \(/);
    expect(day).toMatch(/words: joinWordsOf\(o\)/);
    // (filters as before: theirs is still worked out from the line's own people)
    expect(day).toContain("const theirs = (named && !!me && !isFor(i, me)) || othersOnHomeDate;");
  });
});
