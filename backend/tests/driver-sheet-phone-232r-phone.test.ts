/**
 * Batch 232r: the new Home's card and its driver sheet.
 * The driver sheet: the hotel's name one size larger, and the hotel's phone number under the address when the plan holds
 * one, as a number to tap (a driver who can't find the door can call).
 * The card's rows stay where they lie (the lead's ruling, Mon Dec 21 2026): a row may pass under the bottom bar's glass, as
 * in any iPhone app, and nothing on the card is measured or moved to clear it. A first build moved the first row the bar
 * would cover down to start below the screen; once the page scrolled, that left an empty band inside the hotel's box,
 * between its name and its address. It is withdrawn whole.
 * Rules from frontend/src (B232Q_SRC points at another commit's copy, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");

describe("the driver sheet", () => {
  it("the hotel's name one size larger; the hotel's phone under the address as a number to tap, when the plan holds one", () => {
    const h = read("components/HomeFirst.tsx");
    expect(h).toMatch(/<h3 className="text-base font-medium text-\[#3a3128\]">\{name\}<\/h3>/);
    expect(h).toMatch(/\{phone && <a href=\{`tel:\$\{phone\.replace\(\/\[\^\\d\+\]\/g, ""\)\}`\} data-driver-phone[^>]*>\{phone\}<\/a>\}/);
    expect(h).toMatch(/driver: \{ name: string; address: string; phone: string \| null;/);
    expect(read("components/TripGlance.tsx")).toMatch(/driver=\{one && one\.address \? \{ name: one\.name, address: one\.address, phone: stayPhone\(one, data\.items\),/);
  });
});

describe("the new Home's card: rows stay where they lie", () => {
  it("nothing measures the card against the bar or moves a row", () => {
    const h = read("components/HomeFirst.tsx");
    // (Batch 236 round four, the lead's ruling after reader 236-c 2 and 4: row 2 measures its own width to fit the trip's name, and the fade before the bar follows the bar's height; neither measures the card or moves a row)
    expect(h).not.toMatch(/cardRef|foldShift|data-fold-shift|data-bar-glass/);
    expect(h.match(/new ResizeObserver\(/g)?.length).toBe(2);
    expect(h).toContain("const seen = new ResizeObserver(measureRow);");
    expect(h).toContain("const seen = new ResizeObserver(size);");
    // (Batch 236 round six, the lead after reader 236-e: the card's foot one size, CARD_FOOT under its last row, 16 to 20 pt under its last words)
    expect(h).toMatch(/<section className="mb-3 rounded-xl bg-white border border-\[#e0d8cc\] px-4 pt-4" style=\{\{ paddingBottom: cardFoot \}\} data-home-first>/);
    expect(read("lib/homeFirst.ts")).not.toMatch(/foldShift|FOLD_EDGE|HEADING_GAP/);
  });
});
