/**
 * Batch 236 E, with it, small. Met: Budget names every family tied to pay next ("A or B", with a line saying they are
 * even: Batch 232r PART TWO), and Scout still named one: money_so_far gave the server's own pick, the family listed
 * first on a tie. Fixed means: money_so_far (and every money tool's "who pays next now") carries the same names Budget
 * shows, in the same order, and the same line, so Scout says what the screen says. Rule 61's words are unchanged
 * (Japan's prompt is byte for byte; scout-japan-unchanged). The phone's own rule (frontend/src/lib/payNext.ts) is the
 * measure: each ledger below is read by both, and the words must match.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const M: any = await import("../src/services/scoutFamilyMoney.js");
const P: any = await import("../../frontend/src/lib/payNext.ts");
const src = fs.readFileSync(new URL("../src/services/scoutFamilyMoney.ts", import.meta.url).pathname, "utf-8");

const A = "Ken & Larisa", B = "Andy & Julie", C = "the Oak family";
/** A ledger as familyLedger returns it, with what the standing reads */
const ledger = (balance: Record<string, number>, next: string | null, here = [A, B, C]) => ({
  parties: [A, B, C], here, balance, next,
  settled: Object.values(balance).every((b) => Math.abs(b) < 1),
  even: [{ from: next ?? A, to: C, usd: 30 }],
});
const standing = (l: ReturnType<typeof ledger>) => (typeof M.moneyStanding === "function" ? M.moneyStanding(l) : {});
/** What Budget's screen shows for the same ledger */
const screen = (l: ReturnType<typeof ledger>) => {
  const names: string[] = P.payNextFamilies(l);
  return { heading: P.orWords(names), line: P.evenFamiliesLine(l, names) };
};

describe("Scout names the families Budget names to pay next", () => {
  it("two families even to the cent: both, in the families' order, and Budget's line", () => {
    const l = ledger({ [A]: -30, [B]: -30, [C]: 60 }, A);
    expect(standing(l).whoPaysNext).toBe(`${A} or ${B}`);
    expect(standing(l).tiedSentence).toBe("Each has paid $30.00 less than its share, so either can pay next.");
    expect(standing(l).whoPaysNext).toBe(screen(l).heading);
    expect(standing(l).tiedSentence).toBe(screen(l).line);
  });
  it("within a dollar (the server's measure of even): both, \"about\"", () => {
    const l = ledger({ [A]: -30.4, [B]: -29.6, [C]: 60 }, A);
    expect(standing(l).whoPaysNext).toBe(`${A} or ${B}`);
    expect(standing(l).tiedSentence).toBe("Each has paid about $30 less than its share, so either can pay next.");
    expect(standing(l).tiedSentence).toBe(screen(l).line);
  });
  it("the one the server names listed second: still the families' order, as Budget", () => {
    const l = ledger({ [A]: 10, [B]: -5.2, [C]: -4.8 }, B);
    expect(standing(l).whoPaysNext).toBe(`${B} or ${C}`);
    expect(standing(l).whoPaysNext).toBe(screen(l).heading);
  });
  it("Scout is told to say them all, never one", () => {
    const l = ledger({ [A]: -30, [B]: -30, [C]: 60 }, A);
    expect(standing(l).sayWhoPaysNext).toBe("Budget names these families together: say them all, as whoPaysNext gives them, with its sentence. Never one of them alone.");
  });
});

describe("one family: as before, and nothing more", () => {
  it("no tie: the one family, no even line, no extra words", () => {
    const l = ledger({ [A]: -40, [B]: -20, [C]: 60 }, A);
    expect(standing(l).whoPaysNext).toBe(A);
    expect(standing(l)).not.toHaveProperty("tiedSentence");
    expect(standing(l)).not.toHaveProperty("sayWhoPaysNext");
    expect(standing(l).whoPaysNext).toBe(screen(l).heading);
  });
  it("a family even with it but not on the trip today is not named", () => {
    const l = ledger({ [A]: -30, [B]: -30, [C]: 60 }, A, [A, C]);
    expect(standing(l).whoPaysNext).toBe(A);
    expect(standing(l).whoPaysNext).toBe(screen(l).heading);
  });
  it("no one to pay next: the words as before", () => {
    expect(standing(ledger({ [A]: 0.2, [B]: -0.1, [C]: -0.1 }, null)).whoPaysNext).toBe("no one: the families are within a dollar of even");
  });
});

describe("where it is used", () => {
  it("money_so_far and the other money tools read the one standing", () => {
    expect(src).toContain("export const moneyStanding");
    expect(src.match(/\.\.\.moneyStanding\(/g)?.length).toBeGreaterThanOrEqual(5);
    expect(src).not.toMatch(/\.\.\.standing\(/);
  });
});
