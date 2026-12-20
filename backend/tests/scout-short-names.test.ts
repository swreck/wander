// Batch 234b (Dec 20 2026): her short names for families, written as the people in the lines Scout reads on a trip
// built from a plan. On the exam's rerun Scout, told never to say them, still answered "how do we get to the cooking
// class" with "with" and her letters, repeating the line's note. The three lines here have the shapes of the plan's
// three that carry one (a question about joining a family, a class "with" a family whose letters add one nobody's, a
// tour for two families); the people are made up (the repo is public). The plan's own three are printed from the
// walk copy in the batch's notes.
import { describe, it, expect } from "vitest";
import { shortNamesAsPeople, peopleOfShortName } from "../src/services/planTrip.js";

// (the plan's list by family, in its order: two people with one letter in families 1 and 3)
const FAMILIES = [["Ken", "Larisa", "Kim"], ["Quinn", "Robin", "Pat"], ["Sam", "Tess", "Uma", "Toby"]];

describe("S1 the three lines' shapes", () => {
  it("a question about joining a family names the family, in her letters' order", () => {
    expect(shortNamesAsPeople("(join PQR?)", FAMILIES)).toBe("(join Pat, Quinn & Robin?)");
    expect(shortNamesAsPeople("(Join PQR?)", FAMILIES)).toBe("(Join Pat, Quinn & Robin?)");
  });
  it("a family's letters with one more that is nobody's on the trip are that family", () => {
    expect(shortNamesAsPeople("(with STUTN)", FAMILIES)).toBe("(with Sam, Tess, Uma & Toby)");
  });
  it("two families joined by & are written one after the other", () => {
    expect(shortNamesAsPeople("(PQR & STUT)", FAMILIES)).toBe("(Pat, Quinn & Robin; Sam, Tess, Uma & Toby)");
  });
  it("two people with one letter: the one listed first, then the next", () => {
    expect(peopleOfShortName("KKL", FAMILIES)).toEqual(["Ken", "Kim", "Larisa"]);
    expect(peopleOfShortName("STUT", FAMILIES)).toEqual(["Sam", "Tess", "Uma", "Toby"]);
  });
});

describe("S2 any other word of capitals stays as it is", () => {
  it.each([
    "Land at Hanoi Noi Bai (HAN) · XX 733",
    "NH 897 from Tokyo",
    "(PQ?)",       // a family not whole
    "(PQRS)",      // a letter that is another family's person's
    "(PQRNV)",     // two letters nobody's
    "(PPQR)",      // a letter twice where the family has it once
    "Food tour and train station",
  ])("%s", (text) => {
    expect(shortNamesAsPeople(text, FAMILIES)).toBe(text);
  });
  it("with no list of people, nothing changes", () => {
    expect(shortNamesAsPeople("(join PQR?)", [])).toBe("(join PQR?)");
  });
  it("a family of one has no short name", () => {
    expect(shortNamesAsPeople("(with WW)", [["Will"], ["Quinn", "Robin", "Pat"]])).toBe("(with WW)");
  });
});

describe("S3 the one place: DAY BY DAY's line, title and note (a source check)", () => {
  it("scoutContext prints a line's title and note through it, on a plan trip only", async () => {
    const fs = await import("node:fs");
    const src = fs.readFileSync(new URL("../src/services/guide/scoutContext.ts", import.meta.url), "utf8");
    expect(src).toContain("const asPeople = (s: string) => (plan ? shortNamesAsPeople(s, families) : s);");
    expect(src).toContain("`${i.kind}: ${asPeople(i.title)}`,");
    expect(src).toContain("i.detail ? `— ${asPeople(i.detail)}` : null,");
    expect(src.match(/shortNamesAsPeople\(/g)?.length).toBe(1);
  });
});
