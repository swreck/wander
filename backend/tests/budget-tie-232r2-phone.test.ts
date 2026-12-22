/**
 * Batch 232r PART TWO, the lead's ruling on Q9 (finding 26). Met: when two families had paid the same amount below
 * their share, Budget named one of them to pay next: the server's rule (services/familyLedger familyMath) takes the
 * family listed first on a tie, an order that means nothing to a person (and hands a leftover cent out by that order).
 * Fixed means: "Who pays next" names every family on the trip today within a dollar of the one the server names (the
 * server's own measure of even, CLOSE_CENTS), in the families' order ("A or B", "A, B or C"); one
 * line under them says they are even and what each has paid against its share (paid − share, what the code measures);
 * the bar's button names no one family of them; Home's line names them all too.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { familyMath } from "../src/services/familyLedger.js";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const P: any = await import(`${SRC}/lib/payNext.ts`).catch(() => ({}));
const X: any = await import(`${SRC}/lib/expenses.ts`);
const page = fs.readFileSync(`${SRC}/pages/FamilyBudget.tsx`, "utf-8");
const home = fs.readFileSync(`${SRC}/components/WhoPaysNextLine.tsx`, "utf-8");

const LABEL = ["Ken & Larisa", "Andy & Julie", "the Oak family", "the Elm family"];
const person = (name: string, family: number) => ({ name, family, abroadFrom: "2026-12-20", abroadTo: "2027-01-02" });

/** The server's sum, then the ledger the phone is sent (labels for numbers, dollars for cents) */
function ledger(families: number[], paidBy: number, cents: number) {
  const people = families.flatMap((f) => [person(`One${f}`, f), person(`Two${f}`, f)]);
  const m = familyMath({ families, people, today: "2026-12-22", payments: [{ id: "p1", family: paidBy, cents, dayDate: "2026-12-22", forPeople: null }] });
  const byLabel = (r: Record<number, number>) => Object.fromEntries(families.map((f) => [LABEL[f], (r[f] || 0) / 100]));
  return {
    parties: families.map((f) => LABEL[f]), here: families.map((f) => LABEL[f]),
    balance: byLabel(m.balance), next: m.next === null ? null : LABEL[m.next],
  };
}

describe("two or more families even with each other", () => {
  it("the server names the first listed; the phone names both, in the families' order", () => {
    const f = ledger([0, 1, 2], 2, 60_000);
    expect(f.next).toBe("Ken & Larisa");
    expect(f.balance["Andy & Julie"]).toBe(f.balance["Ken & Larisa"]);
    expect(P.payNextFamilies(f)).toEqual(["Ken & Larisa", "Andy & Julie"]);
    expect(P.orWords(P.payNextFamilies(f))).toBe("Ken & Larisa or Andy & Julie");
    expect(P.evenFamiliesLine(f, P.payNextFamilies(f))).toBe("Each has paid $200.00 less than its share, so either can pay next.");
  });
  it("three even of four: all three, the same way", () => {
    const f = ledger([0, 1, 2, 3], 3, 80_000);
    expect(P.payNextFamilies(f)).toEqual(["Ken & Larisa", "Andy & Julie", "the Oak family"]);
    expect(P.orWords(P.payNextFamilies(f))).toBe("Ken & Larisa, Andy & Julie or the Oak family");
    expect(P.evenFamiliesLine(f, P.payNextFamilies(f))).toBe("Each has paid $200.00 less than its share, so any of them can pay next.");
  });
  it("a leftover cent handed out by the families' order: still even, said in whole dollars", () => {
    // ($96.37 for three families of two: $32.12 each and a cent left over, which goes to the first listed)
    const f = ledger([0, 1, 2], 2, 9_637);
    expect(f.next).toBe("Ken & Larisa");
    // (Batch 241 C1: families that owe the same are shown the same, each rounded on its own; no cent handed out by order)
    expect(f.balance["Andy & Julie"]).toBe(f.balance["Ken & Larisa"]);
    expect(P.payNextFamilies(f)).toEqual(["Ken & Larisa", "Andy & Julie"]);
    // (equal to the cent now, so no "about"; Budget no longer draws this sentence at all: Batch 241 C2)
    expect(P.evenFamiliesLine(f, P.payNextFamilies(f))).toBe("Each has paid $32.12 less than its share, so either can pay next.");
  });
  it("a dollar apart is not even (the server's own measure): one family, and no line", () => {
    const f = { ...ledger([0, 1, 2], 2, 60_000) };
    f.balance = { ...f.balance, "Andy & Julie": f.balance["Andy & Julie"] + 1 };
    expect(P.payNextFamilies(f)).toEqual(["Ken & Larisa"]);
    expect(P.evenFamiliesLine(f, ["Ken & Larisa"])).toBeNull();
  });
  it("even close to nothing: no $0", () => {
    expect(P.evenFamiliesLine({ balance: { A: -0.4, B: 0.3 } }, ["A", "B"])).toBe("Each has paid close to its share, so either can pay next.");
  });
  it("a family not on the trip today is not named, even when even", () => {
    const f = { ...ledger([0, 1, 2], 2, 60_000), here: ["Ken & Larisa", "the Oak family"] };
    expect(P.payNextFamilies(f)).toEqual(["Ken & Larisa"]);
  });
  it("the bar's button names no one family of them; with one, that one", () => {
    const tie = ledger([0, 1, 2], 2, 60_000);
    expect(X.payNextOf({ parties: [], totals: {}, next: null, owes: null, items: [], family: tie })).toBeNull();
    const one = { ...tie, balance: { ...tie.balance, "Andy & Julie": tie.balance["Andy & Julie"] + 5 } };
    expect(X.payNextOf({ parties: [], totals: {}, next: null, owes: null, items: [], family: one })).toEqual({ party: "Ken & Larisa", index: 0 });
  });
  it("Budget's heading and Home's line name each, with the line under the heading", () => {
    expect(page).toContain("const nextOnes = payNextFamilies(f);");
    // (Batch 241 C2: the tie is said once, by the heading; the line on what each has paid against its share is gone)
    expect(page).not.toContain("data-even-families");
    expect(home).toContain("const nextOnes = payNextFamilies(f);");
    expect(home).toContain('{i === nextOnes.length - 1 ? " or " : ", "}');
  });
});
