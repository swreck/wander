/**
 * Batch 232r, Q6: the hotel card for a person who has just arrived (new Home only). Met (fresh readers, test phones): on
 * the first screen "Show a driver the address" sat half under the bottom bar, for a joining traveler just landed and for
 * Ken. Walked at 402 by 874 before this part, with the map's height: a joining traveler at 11:20 PM on his landing day and Ken Dec 23 10:00 AM, the
 * driver's button cut; Larisa Dec 30 9:00 AM, a line of her day cut. Any row can fall on the bar's edge, so:
 * Fixed means: the new Home's card is measured where the bar's glass begins, and the one row or button its edge would cut
 * moves down to start at that edge, so the first screen ends with whole rows (measured again whenever the page's size
 * changes: the map, a photo, the plan arriving). The driver sheet: the hotel's name one size larger, and the hotel's phone
 * number under the address when the plan holds one, as a number to tap.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const H: any = await import(`${SRC}/lib/homeFirst.ts`);

describe("the first screen ends with whole rows", () => {
  // (the four moments' rows near the bar, as walked before this part: the bar's glass begins at 794)
  const FOLD = 794;
  it("a joining traveler, 11:20 PM on his landing day: the driver's button at 784 to 828 moves down 10 pt to start at the edge", () => {
    expect(H.foldShift([{ top: 662, bottom: 706 }, { top: 740, bottom: 760 }, { top: 784, bottom: 828 }, { top: 828, bottom: 872 }], FOLD)).toEqual({ index: 2, px: 10 });
  });
  it("Larisa, Dec 30 9:00 AM: the shuttle's row at 790 to 834 moves down 4 pt", () => {
    expect(H.foldShift([{ top: 746, bottom: 790 }, { top: 790, bottom: 834 }], FOLD)).toEqual({ index: 1, px: 4 });
  });
  it("a row that ends at the edge, or starts at it, or within 2 pt of it, is whole: nothing moves", () => {
    expect(H.foldShift([{ top: 750, bottom: 794 }, { top: 794, bottom: 838 }], FOLD)).toBeNull();
    expect(H.foldShift([{ top: 750, bottom: 796 }, { top: 796, bottom: 840 }], FOLD)).toBeNull();
    expect(H.foldShift([{ top: 792, bottom: 836 }], FOLD)).toBeNull();
    expect(H.foldShift([], FOLD)).toBeNull();
  });
  it("only the first row the edge cuts moves (the rows after it move with it)", () => {
    expect(H.foldShift([{ top: 700, bottom: 900 }, { top: 780, bottom: 820 }], FOLD)).toEqual({ index: 0, px: 94 });
  });
  it("the card measures itself against the bar's glass, again on every change of the page's size, and marks the row it moved", () => {
    const h = read("components/HomeFirst.tsx");
    expect(h).toMatch(/<section ref=\{cardRef\} className="mb-3 rounded-xl bg-white border border-\[#e0d8cc\] px-4 pt-4 pb-2" data-home-first>/);
    expect(h).toMatch(/document\.querySelector\("\[data-bar-glass\]"\)/);
    expect(h).toMatch(/const shift = foldShift\(/);
    expect(h).toMatch(/new ResizeObserver\(fit\)/);
    expect(h).toMatch(/setAttribute\("data-fold-shift", String\(moved\.px\)\)/);
    // (measured with nothing moved; and moved on while a folding margin leaves the row short of the edge)
    expect(h).toMatch(/if \(window\.scrollY > 4\) return;\n\s+\/\/[^\n]*\n\s+put\(null\);/);
    expect(h).toMatch(/const short = edge - \(el\.getBoundingClientRect\(\)\.top \+ window\.scrollY\);/);
  });
});

describe("the driver sheet", () => {
  it("the hotel's name one size larger; the hotel's phone under the address as a number to tap, when the plan holds one", () => {
    const h = read("components/HomeFirst.tsx");
    expect(h).toMatch(/<h3 className="text-base font-medium text-\[#3a3128\]">\{name\}<\/h3>/);
    expect(h).toMatch(/\{phone && <a href=\{`tel:\$\{phone\.replace\(\/\[\^\\d\+\]\/g, ""\)\}`\} data-driver-phone[^>]*>\{phone\}<\/a>\}/);
    expect(h).toMatch(/driver: \{ name: string; address: string; phone: string \| null;/);
    expect(read("components/TripGlance.tsx")).toMatch(/driver=\{one && one\.address \? \{ name: one\.name, address: one\.address, phone: stayPhone\(one, data\.items\),/);
  });
});
