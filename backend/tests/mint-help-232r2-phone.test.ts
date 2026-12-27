/**
 * Batch 232r PART TWO, the help's words about WanderMints. Met (helpSections.ts): "One comes up each day, once you have
 * been on a screen for a minute." A Mint never comes over a day page or Scout, and left alone it may come once more that
 * day. Fixed means the help says what a Mint does (lib/eggs mintMayRise, afterFade). Then the lead's ruling: a Mint rises
 * on Home only (both Homes), never on Notes, Budget or any other screen, and the help says that.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const help = fs.readFileSync(`${SRC}/lib/helpSections.ts`, "utf-8");
const eggs: any = await import(`${SRC}/lib/eggs.ts`);

describe("the help says what a WanderMint does", () => {
  it("the words", () => {
    // (Batch 255: a few seconds; the minute reached no one, production's record Dec 21 to 28)
    expect(help).toContain("One may come up on Home each day, once you have been there a few seconds and are not scrolling or typing. Left alone, it leaves by itself and may come once more that day.");
    expect(help).not.toContain("once you have been there a minute");
    expect(help).not.toContain("on one screen");
    expect(help).not.toContain("once you have been on a screen for a minute");
  });
  it("and what it does: a few still seconds on Home, no other screen, twice untouched at most", () => {
    const now = 1_000_000_000;
    const still = { screenSince: now - 6_001, lastScroll: 0, lastKey: 0, typing: false, wordsWaiting: false };
    expect(eggs.mintMayRise({ ...still, path: "/" }, now)).toBe(true);
    expect(eggs.mintMayRise({ ...still, path: "/", screenSince: now - 3_000 }, now)).toBe(false);
    expect(eggs.mintMayRise({ ...still, path: "/day/2026-12-21" }, now)).toBe(false);
    for (const path of ["/notes", "/money", "/todos", "/settings", "/weather", "/people", "/mints"])
      expect(eggs.mintMayRise({ ...still, path }, now), path).toBe(false);
    expect(eggs.mintMayRise({ ...still, path: "/", lastScroll: now - 1_000 }, now)).toBe(false);
    expect(eggs.UNTOUCHED_FADES_A_DAY).toBe(2);
  });
});
