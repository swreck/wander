/**
 * Batch 232r PART TWO, a line that has begun. Met: the same begun line read "Started" on the new Home and "Now" on the
 * older. The lead's ruling: "Started" on both ("Now" claims a tour is still running; "Started" is always true). The day
 * page said "Now" over a begun line's time, so it says "Started" too. The strip that leads back to the line still knows
 * it is under way. Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const D: any = await import(`${SRC}/lib/daySimple.ts`);

describe("a begun line reads \"Started\" on both Homes and the day page", () => {
  it("the older Home's label over the line under way", () => {
    const home = read("components/TripGlance.tsx");
    expect(home).toMatch(/next === underWay \? "Started" : "Next"/);
    expect(home).not.toMatch(/\? "Now" :/);
  });
  it("the new Home already says it", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: "Started 4:00 PM" on one small line above the words)
    expect(read("components/HomeFirst.tsx")).toMatch(/<span data-started>Started <\/span>\}\{l\.time\}/);
  });
  it("the day page's words over a begun line's time", () => {
    const day = read("pages/DayPage.tsx");
    expect(day).toMatch(/const nowWords = \(startsIn: number\) => \(startsIn <= 0 \? "Started" :/);
  });
  it("the strip still reads a begun line as under way", () => {
    expect(D.stripMinutes("Started")).toBe(0);
    expect(D.stripShows("Started")).toBe(true);
  });
});
