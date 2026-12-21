/**
 * Batch 232r PART TWO, reader-18's two stops on Ken's Dec 25 Home.
 * (a) "Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi" with "Bamboo Bar, Sofitel Legend
 *     Metropole Ha…" in grey under it: the plan's place for the line is the bar and hotel with the street, and the row
 *     only checked whether the words held the whole place. A place said once in a row: only what the words lack.
 * (b) "TOMORROW · Check out · Sofitel Legend Metropole Hanoi": "Metropole Hanoi" wrapped under the label. The label keeps
 *     its own column; the words wrap under their own first word. Both copies of the row stay word for word the same.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail). Made-up places beside the real
 * hotel's public name.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const H: any = await import(`${SRC}/lib/homeFirst.ts`);

describe("(a) a place said once in a row", () => {
  it("the Dec 25 meeting: only the street is left to say", () => {
    expect(H.placeBeyondTitle("Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi", "Bamboo Bar, Sofitel Legend Metropole Hanoi, 15 Ngo Quyen Street")).toBe("15 Ngo Quyen Street");
  });
  it("words that hold the whole place: nothing under them", () => {
    expect(H.placeBeyondTitle("Lunch · The River Kitchen, Old Quarter", "The River Kitchen, Old Quarter")).toBe(null);
    expect(H.placeBeyondTitle("Lunch at the river kitchen", "The River Kitchen")).toBe(null);
  });
  it("words that hold none of it: the whole place, as before", () => {
    expect(H.placeBeyondTitle("Cooking class", "The Lantern School, 12 Silk Street")).toBe("The Lantern School, 12 Silk Street");
    expect(H.placeBeyondTitle("Cooking class", null)).toBe(null);
  });
  it("accents and case do not make it twice", () => {
    expect(H.placeBeyondTitle("Coffee · Cà Phê Giảng", "Ca Phe Giang, 39 Nguyen Huu Huan")).toBe("39 Nguyen Huu Huan");
  });
  it("Home's rows use it", () => {
    expect(read("components/TripGlance.tsx")).toMatch(/const place = placeBeyondTitle\(title, r\.guide\.place\);/);
  });
});

describe("(b) the Tomorrow row's label keeps its own column", () => {
  const glance = read("components/TripGlance.tsx");
  it("the switch-off card's row: the label does not shrink, the words are a column of their own", () => {
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: the new Home's Tomorrow has one form, its label above rows drawn as the day's rows, and no label column
    // anywhere on it; the switch-off card's row, the one copy left, keeps its column)
    const rows = glance.split('<button onClick={() => openDay(tomorrow)} className="w-full text-left pt-3 border-t border-[#efe9df] min-h-[44px] flex items-baseline gap-1">').length - 1;
    expect(rows).toBe(1);
    expect(glance.split('<span className="shrink-0 text-xs uppercase tracking-wide text-[#6b5d4a]">Tomorrow ·</span>').length - 1).toBe(1);
    // (the column at the row's own size, so its wrapped line sits as close as the card's other lines)
    expect(glance.split('<span className="flex-1 min-w-0 text-sm">\n').length - 1).toBe(1);
    expect(glance).toContain("tomorrow={tomorrowAhead ? null : tomorrowFirst}");
  });
});
