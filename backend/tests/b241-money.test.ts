/**
 * BATCH 241, C and D1 on the server (the lead's brief, Dec 22 2026). Written before the code, and run failing on 97c4c07.
 *
 * C1. Families that owe the same are shown the same amount: each rounded on its own ($34.51 and $34.51), never a cent
 *     apart to make a sum come out. The walk's tie: 3,000,000 dong ($115.02) for all ten on Dec 24, paid by the family of
 *     four; Budget and Scout said $34.51 and $34.50 for the two families of three.
 * C3. Scout says the tie once: who (either of two), then one amount, then the way to Budget. No "Each has paid … less
 *     than its share" sentence.
 * D1. An empty Budget: "No payments have been added yet", never "kept".
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { splitCents, toBeEven, familyMath, type RosterPerson } from "../src/services/familyLedger.js";
import * as M from "../src/services/scoutFamilyMoney.js";

const roster = (n: number, family: number, from = "2026-12-20", to = "2026-12-31"): RosterPerson[] =>
  Array.from({ length: n }, (_, i) => ({ name: `P${family}${i}`, family, abroadFrom: from, abroadTo: to }));

describe("C1. families that owe the same are shown the same amount", () => {
  it("$115.02 for ten: each family of three owes $34.51, the family of four $46.01", () => {
    expect(splitCents(11502, [3, 3, 4])).toEqual([3451, 3451, 4601]);
  });
  it("each family behind pays its own whole amount back, the same for both", () => {
    expect(toBeEven([1, 2, 3], { 1: -3451, 2: -3451, 3: 6901 })).toEqual([{ from: 1, to: 3, cents: 3451 }, { from: 2, to: 3, cents: 3451 }]);
  });
  it("the whole sum, as Budget reads it: the same amount for each", () => {
    const m = familyMath({ families: [1, 2, 3], people: [...roster(3, 1), ...roster(3, 2), ...roster(4, 3)], today: "2026-12-24",
      payments: [{ id: "dinner", family: 3, cents: 11502, dayDate: "2026-12-24", forPeople: null }] });
    expect(m.balance).toEqual({ 1: -3451, 2: -3451, 3: 6901 });
    expect(m.even).toEqual([{ from: 1, to: 3, cents: 3451 }, { from: 2, to: 3, cents: 3451 }]);
  });
  it("parts of equal weight are always equal, and every part is within a cent of its exact share", () => {
    for (const weights of [[3, 3, 4], [1, 1, 1], [2, 2, 0], [3, 3, 3], [1, 3, 3], [2, 1, 2]]) {
      const total = weights.reduce((a, w) => a + w, 0);
      for (let cents = 1; cents <= 3000; cents++) {
        const parts = splitCents(cents, weights);
        parts.forEach((p, i) => {
          expect(Math.abs(p - (cents * weights[i]) / total)).toBeLessThan(1);
          weights.forEach((w, j) => { if (w === weights[i]) expect(parts[j]).toBe(p); });
        });
      }
    }
  });
});

describe("C3. Scout says the tie once, with one amount", () => {
  const tie = { next: "A & B", parties: ["A & B", "C & D", "E & F"], here: ["A & B", "C & D", "E & F"], settled: false,
    balance: { "A & B": -34.51, "C & D": -34.51, "E & F": 69.01 },
    even: [{ from: "A & B", to: "E & F", usd: 34.51 }, { from: "C & D", to: "E & F", usd: 34.51 }] };
  it("who, then the one amount; no sentence about each family's share", () => {
    const s: any = M.moneyStanding(tie);
    expect(s.whoPaysNext).toBe("A & B or C & D");
    expect(s.tiedSentence).toBeUndefined();
    expect(s.toBeEven).toEqual(["Each would pay E & F $34.51 to be even."]);
    expect(JSON.stringify(s).match(/\$34\.51/g)).toHaveLength(1);
    expect(s.sayWhoPaysNext).toContain("then the one amount, once");
    expect(JSON.stringify(s)).not.toMatch(/less than its share/);
  });
  it("two who would pay different families: one sentence each, as before", () => {
    const s: any = M.moneyStanding({ ...tie, even: [{ from: "A & B", to: "E & F", usd: 34.51 }, { from: "C & D", to: "A & B", usd: 34.51 }] });
    expect(s.toBeEven).toEqual(["A & B would pay E & F $34.51.", "C & D would pay A & B $34.51."]);
    expect(JSON.stringify(s)).not.toMatch(/less than its share/);
  });
});

describe("D2. Scout names Budget's link as the page does", () => {
  it("December's rule says \"See every change\"; Japan's rule 61 is as it was", () => {
    const src = fs.readFileSync(new URL("../src/services/scoutFamilyMoney.ts", import.meta.url), "utf-8");
    expect(src).toContain("\"See every change\" at the foot lists who added, changed, removed or put back what, when");
    expect(src).not.toContain("\"Log\" at the foot");
    const chat = fs.readFileSync(new URL("../src/routes/chat.ts", import.meta.url), "utf-8");
    expect(chat).toContain("\"Log\" at the foot lists who added, changed, removed or put back what, when");
  });
});

describe("D1. an empty Budget, in Scout's words", () => {
  it("no payments: the tool hands Scout the words, never \"kept\"", () => {
    expect((M as any).NO_PAYMENTS_YET).toBe("No payments have been added yet.");
    const src = fs.readFileSync(new URL("../src/services/scoutFamilyMoney.ts", import.meta.url), "utf-8");
    expect(src).toContain("...(l.items.length === 0 ? { noPayments: NO_PAYMENTS_YET, sayNoPayments: NO_PAYMENTS_SAY } : {})");
  });
});
