/**
 * Batch 232r PART TWO, after reader 19 (clause 1n). Met: "The two families are even: each has paid $30.00 less than
 * its share." sat right above "To be even now, …": "even" twice, in two meanings, so a traveler read that they were
 * even and then that they were not. Fixed means (the lead's ruling): the line under the families named together says
 * what each has paid against its share and that either can pay next, with no count word and no "even":
 * "Each has paid $30.00 less than its share, so either can pay next."; three or more: "…, so any of them can pay next."
 * Its other forms keep their own words ("exactly its share", "close to its share", "about $30 less than its share").
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const P: any = await import(`${SRC}/lib/payNext.ts`);
const home = fs.readFileSync(`${SRC}/components/WhoPaysNextLine.tsx`, "utf-8");

describe("the line under families named together to pay next", () => {
  it("two families, to the cent: what each has paid against its share, and that either can pay next", () => {
    expect(P.evenFamiliesLine({ balance: { A: -30, B: -30 } }, ["A", "B"])).toBe("Each has paid $30.00 less than its share, so either can pay next.");
    expect(P.evenFamiliesLine({ balance: { A: 12.5, B: 12.5 } }, ["A", "B"])).toBe("Each has paid $12.50 more than its share, so either can pay next.");
  });
  it("three or more: any of them", () => {
    expect(P.evenFamiliesLine({ balance: { A: -30, B: -30, C: -30 } }, ["A", "B", "C"])).toBe("Each has paid $30.00 less than its share, so any of them can pay next.");
  });
  it("its other forms keep their own words", () => {
    expect(P.evenFamiliesLine({ balance: { A: 0, B: 0 } }, ["A", "B"])).toBe("Each has paid exactly its share, so either can pay next.");
    expect(P.evenFamiliesLine({ balance: { A: -0.4, B: 0.3 } }, ["A", "B"])).toBe("Each has paid close to its share, so either can pay next.");
    expect(P.evenFamiliesLine({ balance: { A: -30.2, B: -29.6 } }, ["A", "B"])).toBe("Each has paid about $30 less than its share, so either can pay next.");
    expect(P.evenFamiliesLine({ balance: { A: -30 } }, ["A"])).toBeNull();
  });
  it("no count word and no \"even\" in any form", () => {
    for (const b of [-30, 0, 12.5]) for (const n of [2, 3, 4, 7]) {
      const names = "ABCDEFG".slice(0, n).split("");
      const line: string = P.evenFamiliesLine({ balance: Object.fromEntries(names.map((x) => [x, b])) }, names);
      expect(line).not.toMatch(/\beven\b|\b(two|three|four|five|six|seven)\b/i);
    }
  });
  it("Home's who-pays-next line says no sentence of its own on a tie: the names alone", () => {
    expect(home).not.toMatch(/families are even|evenFamiliesLine/);
  });
});
