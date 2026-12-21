/**
 * Batch 232r PART TWO, after reader 20 (finding B). Met: countdowns round down past two hours, so the bottom "Next ·"
 * strip read "in 2 hr" back from the words as 120 minutes and showed for a line up to 2 hr 59 min ahead. Fixed means
 * (the lead's ruling): the strip decides from the real minutes the label was made from: at 120 minutes yes, at 121 no;
 * "Started" still counts as 0. Each lit row on the day page carries its minutes (data-now-in) beside its words
 * (data-now); the Now button reads them and hands them to stripShows.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const D: any = await import(`${SRC}/lib/daySimple.ts`);
const label = (m: number) => (m <= 0 ? "Started" : `Next · ${G.countdownWords(m)}`);

describe("the bottom strip decides from the real minutes", () => {
  it("119 and 120 minutes ahead: shown; 121 and 179: not, though the words say \"in 2 hr\"", () => {
    expect(label(121)).toBe("Next · in 2 hr");
    expect(label(179)).toBe("Next · in 2 hr");
    expect(D.stripShows(label(119), 119)).toBe(true);
    expect(D.stripShows(label(120), 120)).toBe(true);
    expect(D.stripShows(label(121), 121)).toBe(false);
    expect(D.stripShows(label(179), 179)).toBe(false);
  });
  it("\"Started\" counts as 0", () => {
    expect(D.stripShows("Started", 0)).toBe(true);
    expect(D.stripShows("Then · in 25 min", 25)).toBe(true);
  });
  it("every lit row on the day page carries the minutes its words were made from", () => {
    const day = read("pages/DayPage.tsx");
    const sites = day.match(/data-now=\{/g) || [];
    const withMinutes = day.match(/data-now=\{[^}]*\} data-now-in=\{/g) || [];
    expect(sites.length).toBe(3);
    expect(withMinutes.length).toBe(sites.length);
  });
  it("the Now button reads them and hands them to the strip's rule", () => {
    const hook = read("hooks/useNowLine.ts");
    expect(hook).toMatch(/minutes: el\.dataset\.nowIn !== undefined && el\.dataset\.nowIn !== "" \? Number\(el\.dataset\.nowIn\) : null/);
    expect(hook).toContain('"data-now-in"');
    expect(read("components/NowButton.tsx")).toContain("stripShows(line.label, line.minutes)");
  });
});
