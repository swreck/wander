/**
 * Batch 232r PART TWO, Q7 (findings 14 and 23). Met: "(join ABC?)", "(ABC & DEXE)", "(with DEXEN)" on lines; no reader
 * knew the codes. Fixed means: where a line's words hold one of her family codes as a whole word in brackets, the screen
 * says the people, read through the trip's own parties (never a list in code); nothing when the line's own people
 * already name them; "(join ABC?)" on a line that is that family's: the others on it "may join". Her cell's words stay in
 * the data. Also: "Yours ·" with every person on the trip that day reads "Everyone"; "0% chance of rain (0")" loses its
 * bracket. Made-up families: Ken & Larisa; "Bo, Cy & Al" (ABC); "Dee, Eve, Xu & Eli" (DEXE); "Kit".
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const C: any = await import(`${SRC}/lib/familyCodes.ts`).catch(() => ({}));
const F: any = await import(`${SRC}/lib/forecastWords.ts`);
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const NB = " ";

const parties = [["Ken", "Larisa"], ["Bo", "Cy", "Al"], ["Dee", "Eve", "Xu", "Eli"], ["Kit"], ["Ken", "Larisa", "Kit"]];
const ABC_LINE = "Ken, Larisa, Bo, Cy & Al";

describe("her family codes, read through the trip's parties", () => {
  it("a code is the party whose people's first letters it is; one letter her sheet does not explain may be left", () => {
    expect(C.codePeople("ABC", parties)).toEqual(["Bo", "Cy", "Al"]);
    expect(C.codePeople("DEXE", parties)).toEqual(["Dee", "Eve", "Xu", "Eli"]);
    expect(C.codePeople("DEXEN", parties)).toEqual(["Dee", "Eve", "Xu", "Eli"]);
    expect(new Set(C.codePeople("KKL", parties))).toEqual(new Set(["Ken", "Larisa", "Kit"]));
  });
  it("a code the parties cannot tell is not read", () => {
    expect(C.codePeople("ZQ", parties)).toBe(null);
    expect(C.familyCodeWords("(with ZQW)", ABC_LINE, parties)).toBe("(with ZQW)");
  });
  it("\"(join ABC?)\" on a line that is that family's: the others on it may join", () => {
    expect(C.familyCodeWords("(join ABC?)", ABC_LINE, parties)).toBe("Ken and Larisa may join");
    expect(C.familyCodeWords("(Join ABC?)", ABC_LINE, parties)).toBe("Ken and Larisa may join");
  });
  it("\"(ABC & DEXE)\" and \"(with DEXEN)\" on lines that name those people already: nothing", () => {
    expect(C.familyCodeWords("(ABC & DEXE)", "Ken, Larisa, Bo, Cy, Al, Dee, Eve, Xu & Eli", parties)).toBe(null);
    expect(C.familyCodeWords("(with DEXEN)", "Ken, Larisa, Dee, Eve, Xu & Eli", parties)).toBe(null);
  });
  it("on a line that does not name them: the names in the code's place", () => {
    expect(C.familyCodeWords("(with DEXEN)", "Ken & Larisa", parties)).toBe("(with Dee, Eve, Xu & Eli)");
    expect(C.familyCodeWords("(ABC & DEXE)", "Ken & Larisa", parties)).toBe("(Bo, Cy, Al, Dee, Eve, Xu & Eli)");
    expect(C.familyCodeWords("(join ABC?)", "Ken & Larisa", parties)).toBe("(join Bo, Cy & Al?)");
  });
  it("other words are left as they are, her words included", () => {
    expect(C.familyCodeWords("Arrive in walking clothes (with a daypack)", ABC_LINE, parties)).toBe("Arrive in walking clothes (with a daypack)");
    expect(C.familyCodeWords("(ABC's first day in Hanoi)", ABC_LINE, parties)).toBe("(ABC's first day in Hanoi)");
  });
  it("the day page reads every line of a plan line's words through it; her cell's own words are not changed", () => {
    const day = read("pages/DayPage.tsx");
    // (the reader too, after reader 19: family-codes-you-232r2b-phone)
    expect(day).toMatch(/\.map\(\(l\) => \(v\.plan \? familyCodeWords\(l, i\.forWhom, partyNames, fromHome \? null : me\) : l\)\)\.filter\(\(l\): l is string => l !== null\);/);
    expect(day).toMatch(/const partyNames = all \? partiesOf\(all\)\.map\(namesIn\) : \[\];/);
  });
});

describe("\"Yours ·\" with every person on the trip that day: \"Everyone\"", () => {
  it("all of them: Everyone; fewer: the names", () => {
    const day = ["Ken", "Larisa", "Bo", "Cy", "Al"];
    expect(C.everyoneWho("Ken, Larisa, Bo, Cy & Al", day)).toBe("Everyone");
    expect(C.everyoneWho("Ken & Larisa", day)).toBe("Ken & Larisa");
    expect(C.everyoneWho("Ken & Larisa", [])).toBe("Ken & Larisa");
  });
  it("who is on the trip that day comes from the plan's parties and their days", () => {
    expect(typeof G.peopleOn).toBe("function");
    const day = read("pages/DayPage.tsx");
    expect(day).toMatch(/const whoShown = fromHome \? i\.forWhom : everyoneWho\(i\.forWhom, all \? peopleOn\(date, all\) : \[\]\);/);
    expect(day).toMatch(/closedWhose\(whoShown, isFor\(i, me\), fromHome\)/);
  });
});

describe("no rain amount when there is none to say", () => {
  it("a zero amount: no bracket under a 20% chance; \"under .01\" from 20% as before", () => {
    expect(F.rainInches(0, 0)).toBe("");
    expect(F.rainInches(0, 10)).toBe("");
    expect(F.rainInches(0, 20)).toBe(`${NB}(under .01")`);
    expect(F.rainInches(0.15, 73)).toBe(`${NB}(.15")`);
    expect(F.rainInches(1.91, 47)).toBe(`${NB}(1.91")`);
    expect(F.rainInches(null, 40)).toBe("");
  });
});
