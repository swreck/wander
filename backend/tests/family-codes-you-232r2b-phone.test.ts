/**
 * Batch 232r PART TWO, after reader 19 (clause 1n). Met: "Ken and Larisa may join" on Ken's own phone and on Larisa's,
 * the reader spoken of in the third person (rules/tone.md). Fixed means (the lead's ruling): the signed-in person's own
 * name in a family code's words becomes "You", first in the list ("You and Larisa may join"; alone: "You may join");
 * the named-people form does the same ("(with you, Eve, Xu & Eli)"); everyone else reads the names as before; someone
 * following from home is never "you". Made-up families as in family-codes-232r2-phone: Ken & Larisa; "Bo, Cy & Al"
 * (ABC); "Dee, Eve, Xu & Eli" (DEXE); "Kit".
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const C: any = await import(`${SRC}/lib/familyCodes.ts`);
const day = fs.readFileSync(`${SRC}/pages/DayPage.tsx`, "utf-8");

const parties = [["Ken", "Larisa"], ["Bo", "Cy", "Al"], ["Dee", "Eve", "Xu", "Eli"], ["Kit"], ["Ken", "Larisa", "Kit"]];
const ABC_LINE = "Ken, Larisa, Bo, Cy & Al";

describe("a family code's words speak to the reader", () => {
  it("\"may join\": the reader is \"You\", first", () => {
    expect(C.familyCodeWords("(Join ABC?)", ABC_LINE, parties, "Ken")).toBe("You and Larisa may join");
    expect(C.familyCodeWords("(Join ABC?)", ABC_LINE, parties, "Larisa")).toBe("You and Ken may join");
    expect(C.familyCodeWords("(join ABC?)", "Ken, Larisa, Kit, Bo, Cy & Al", parties, "Larisa")).toBe("You, Ken and Kit may join");
  });
  it("\"may join\" with the reader alone: \"You may join\"", () => {
    expect(C.familyCodeWords("(Join ABC?)", "Ken, Bo, Cy & Al", parties, "Ken")).toBe("You may join");
    expect(C.familyCodeWords("(Join ABC?)", "Ken, Bo, Cy & Al", parties, "ken")).toBe("You may join");
  });
  it("a reader who is not among those who may join reads the names, as before", () => {
    expect(C.familyCodeWords("(Join ABC?)", ABC_LINE, parties, "Bo")).toBe("Ken and Larisa may join");
    expect(C.familyCodeWords("(Join ABC?)", ABC_LINE, parties, "Andy")).toBe("Ken and Larisa may join");
    expect(C.familyCodeWords("(Join ABC?)", ABC_LINE, parties, null)).toBe("Ken and Larisa may join");
    expect(C.familyCodeWords("(Join ABC?)", ABC_LINE, parties)).toBe("Ken and Larisa may join");
  });
  it("the named-people form: \"you\" first, after her own \"with\" or \"join\"; \"You\" when it opens the bracket", () => {
    expect(C.familyCodeWords("(with DEXEN)", "Ken & Larisa", parties, "Eve")).toBe("(with you, Dee, Xu & Eli)");
    expect(C.familyCodeWords("(join ABC?)", "Ken & Larisa", parties, "Cy")).toBe("(join you, Bo & Al?)");
    expect(C.familyCodeWords("(ABC & DEXE)", "Ken & Larisa", parties, "Al")).toBe("(You, Bo, Cy, Dee, Eve, Xu & Eli)");
    expect(C.familyCodeWords("(with DEXEN)", "Ken & Larisa", parties, "Ken")).toBe("(with Dee, Eve, Xu & Eli)");
  });
  it("what says nothing still says nothing, and other words are untouched", () => {
    expect(C.familyCodeWords("(ABC & DEXE)", "Ken, Larisa, Bo, Cy, Al, Dee, Eve, Xu & Eli", parties, "Ken")).toBe(null);
    expect(C.familyCodeWords("(Join ABC?)", "Bo, Cy & Al", parties, "Bo")).toBe(null);
    expect(C.familyCodeWords("Arrive in walking clothes (with a daypack)", ABC_LINE, parties, "Ken")).toBe("Arrive in walking clothes (with a daypack)");
  });
  it("the day page hands it the reader, and no one when the reader follows from home", () => {
    expect(day).toMatch(/familyCodeWords\(l, i\.forWhom, partyNames, fromHome \? null : me\)/);
  });
});
