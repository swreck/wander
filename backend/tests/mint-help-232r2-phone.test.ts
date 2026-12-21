/**
 * Batch 232r PART TWO, the help's words about WanderMints. Met (helpSections.ts): "One comes up each day, once you have
 * been on a screen for a minute." A Mint never comes over a day page or Scout, and left alone it may come once more that
 * day. Fixed means the help says what a Mint does (lib/eggs mintMayRise, afterFade).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const help = fs.readFileSync(`${SRC}/lib/helpSections.ts`, "utf-8");
const eggs: any = await import(`${SRC}/lib/eggs.ts`);

describe("the help says what a WanderMint does", () => {
  it("the words", () => {
    expect(help).toContain("One comes up each day after a minute on one screen, never over a day's plan or Scout. Left alone, it leaves by itself and may come once more that day.");
    expect(help).not.toContain("once you have been on a screen for a minute");
  });
  it("and what it does: a minute on the screen, never a day page, twice untouched at most", () => {
    const now = 1_000_000_000;
    const still = { screenSince: now - 61_000, lastScroll: 0, lastKey: 0, typing: false, wordsWaiting: false };
    expect(eggs.mintMayRise({ ...still, path: "/" }, now)).toBe(true);
    expect(eggs.mintMayRise({ ...still, path: "/", screenSince: now - 30_000 }, now)).toBe(false);
    expect(eggs.mintMayRise({ ...still, path: "/day/2026-12-21" }, now)).toBe(false);
    expect(eggs.UNTOUCHED_FADES_A_DAY).toBe(2);
  });
});
