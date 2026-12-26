/**
 * Batch 232r, Q8: a plan someone added. Met (a fresh reader, a traveler who added "2:30 PM Egg coffee at Cafe Giang" on
 * a test phone): his row had no "Share ›", no way to a map, and said "Added by you · not in the plan".
 * Fixed means: the row says "Added by you" to the person who added it and "Added by <their name>" to everyone else; it has
 * "Share ›" as the plan's rows do, sending that one plan (what it is, its day and time); and when its words name a place
 * ("… at Cafe Giang"), the way there the plan's rows have, by the plan's own rule for a line's place (guideDisplay
 * mapsQueryFor, a tour line's "at …"); when they name none, nothing.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const S: any = await import(`${SRC}/components/SendOut.tsx`);
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);

describe("a plan someone added", () => {
  it("\"Share ›\" sends that one plan: its words, then its day and time", () => {
    const t = S.addedPlanText({ text: "Egg coffee at Cafe Giang", time: "14:30", addedBy: "Pat" }, "2026-12-22");
    const lines = t.split("\n");
    expect(lines[0]).toBe("Egg coffee at Cafe Giang");
    expect(lines[1]).toBe("Tuesday, December 22, 2:30 PM");
    expect(lines[1]).toMatch(/2:30 PM$/);
    expect(lines).toHaveLength(2);
    expect(S.addedPlanText({ text: "Coffee with the kids", time: null }, "2026-12-22").split("\n")).toHaveLength(2);
  });
  it("its place, by the plan's own rule for a line's \"at …\": a place when the words name one, none when they don't", () => {
    expect(S.addedPlanPlace("Egg coffee at Cafe Giang")).toBe("Cafe Giang");
    expect(S.addedPlanPlace("Dinner at Quan An Ngon")).toBe("Quan An Ngon");
    expect(S.addedPlanPlace("Coffee with the kids")).toBeNull();
    expect(S.addedPlanPlace("Meet back at the hotel")).toBeNull();
    // (the same answer as a plan line of the same words)
    expect(S.addedPlanPlace("Egg coffee at Cafe Giang")).toBe(G.mapsQueryFor({ kind: "tour", title: "Egg coffee at Cafe Giang", detail: null, place: null }));
  });
  it("the row: \"Added by you\" or the adder's name, nothing more; \"Share ›\"; the way there when its words name a place", () => {
    const p = read("pages/DayPage.tsx");
    // (241 round three: the words live in lib/addedBy, shared with Home's row; the same words)
    expect(p).toContain('{addedByWords(c, me, owner || "Larisa")}');
    const a = fs.readFileSync(`${SRC}/lib/addedBy.ts`, "utf-8");
    // (Batch 254, the plan's part D: to everyone else, "Added by <their name> · come along if you like" unless its words
    // name the reader; tests/b254-place-form-phone.test.ts holds the words)
    expect(a).toMatch(/if \(me && c\.addedBy === me\) return "Added by you";/);
    expect(a).toContain("`Added by ${c.addedBy} · come along if you like` : `Added by ${c.addedBy}`");
    expect(p).not.toMatch(/Added by \$\{[^`]*\} · not in /);
    expect(p).toMatch(/\{!fromHome && !c\._pending && <SendOut label="Share ›" title=\{c\.text\} text=\{\(\) => addedPlanText\(c, date\)\} \/>\}/);
    // (Batch 254: a plan with a real place has that place, never a search for its words)
    expect(p).toMatch(/const placeQ = c\.place \? null : addedPlanPlace\(c\.text\);/);
    // (Batch 241 G1: and the caption that Maps will search for its words)
    expect(p).toMatch(/\{placeQ && \(date >= today \? <GetThere href=\{mapsLink\(placeQ\)\} name=\{c\.text\} search=\{placeQ\} \/>/);
  });
});
