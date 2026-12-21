/**
 * Batch 232r PART TWO, the countdown. Met: "IN 7 HR 59 MIN" at 10:00 AM for a 6:00 PM line, and the day page's
 * "THEN · IN 10 HR 11 MIN". Fixed means (the lead's ruling): more than two hours ahead it reads whole hours, rounded to
 * the nearest ("in 8 hr"); two hours or less it keeps the minutes as before. One function, used by Home and the day page.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const D: any = await import(`${SRC}/lib/daySimple.ts`);

describe("the countdown, one for Home and the day page", () => {
  it("more than two hours ahead: whole hours, rounded to the nearest", () => {
    expect(G.countdownWords(479)).toBe("in 8 hr"); // 10:00:30 AM for a 6:00 PM line
    expect(G.countdownWords(611)).toBe("in 10 hr"); // "THEN · IN 10 HR 11 MIN"
    expect(G.countdownWords(121)).toBe("in 2 hr");
    expect(G.countdownWords(149)).toBe("in 2 hr");
    expect(G.countdownWords(150)).toBe("in 3 hr");
    expect(G.countdownWords(14 * 60)).toBe("in 14 hr");
  });
  it("two hours or less keeps the minutes, as before", () => {
    expect(G.countdownWords(120)).toBe("in 2 hr");
    expect(G.countdownWords(119)).toBe("in 1 hr 59 min");
    expect(G.countdownWords(100)).toBe("in 1 hr 40 min");
    expect(G.countdownWords(60)).toBe("in 1 hr");
    expect(G.countdownWords(25)).toBe("in 25 min");
    expect(G.countdownWords(0)).toBe("now");
    expect(G.countdownWords(-5)).toBe("now");
  });
  it("a part of a minute counts as a whole one, as the day page's label did", () => {
    expect(G.countdownWords(0.3)).toBe("in 1 min");
    expect(G.countdownWords(24.6)).toBe("in 25 min");
    expect(G.countdownWords(479.5)).toBe("in 8 hr");
  });
  it("the day page's strip still reads its own words: a rounded countdown is past its two hours", () => {
    expect(D.stripMinutes(`Then · ${G.countdownWords(611)}`)).toBe(600);
    expect(D.stripShows(`Then · ${G.countdownWords(611)}`)).toBe(false);
    expect(D.stripShows(`Next · ${G.countdownWords(100)}`)).toBe(true);
  });
  it("Home and the day page both call it, and neither keeps a countdown of its own", () => {
    const day = read("pages/DayPage.tsx"), home = read("components/TripGlance.tsx");
    expect(day).toMatch(/const inWords = countdownWords;/);
    expect(home).toMatch(/const flightIn = countdownWords;/);
    // the day page's own "Next · in …" / "Then · in …" over a line's time (where "THEN · IN 10 HR 11 MIN" was met)
    expect(day).toMatch(/const nowWords = \(startsIn: number\) => \(startsIn <= 0 \? "[A-Za-z]+" : `Next · \$\{countdownWords\(startsIn\)\}`\);/);
    expect(day).not.toMatch(/function inWords\(/);
    expect(home).not.toMatch(/function flightIn\(/);
  });
});
