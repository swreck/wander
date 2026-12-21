/**
 * Batch 232r PART TWO, the day page's "Earlier today" row. Met (Ken's Dec 21 day page at 7:05 PM): with two lines folded
 * it named both in full and ran four lines. Fixed means (the lead's ruling): folded, it names the first line and
 * "and 1 more", as it already did with three ("… and 2 more"). One line folded is named alone.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail). Made-up lines.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const D: any = await import(`${SRC}/lib/daySimple.ts`);

describe("Earlier today names the first line and how many more", () => {
  it("two lines: the first and \"and 1 more\"", () => {
    expect(D.earlierTodayWords(["Bike and ceramics tour", "Morning: the market and the silk street"])).toBe("Bike and ceramics tour and 1 more");
  });
  it("three lines: the first and \"and 2 more\", as before", () => {
    expect(D.earlierTodayWords(["A", "B", "C"])).toBe("A and 2 more");
  });
  it("one line: its name alone", () => {
    expect(D.earlierTodayWords(["Check out · the riverside hotel"])).toBe("Check out · the riverside hotel");
  });
  it("both folds of the day page use it, and neither joins every name", () => {
    const day = read("pages/DayPage.tsx");
    expect(day.match(/foldRow\(earlierTodayWords\(names\)/g)?.length).toBe(2);
    expect(day).not.toMatch(/foldRow\(names\.join/);
  });
});
