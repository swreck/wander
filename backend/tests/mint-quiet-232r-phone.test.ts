/**
 * Batch 232r, Q10: a WanderMint never rises over what a person is reading. Met (a fresh reader, a test phone): a
 * WanderMint slid up over a day's page while he checked a time; and on the new Home the mint covered the papers card
 * and the day's first lines. Ken (Dec 19 2026): a WanderMint is "a quick Easter egg you can enjoy and ignore. actually
 * taking a permanent screen real estate is insane."
 * Fixed means: none rises on a day page, in a screen's first 60 seconds (Batch 255: six seconds; the minute reached no
 * one, production's record Dec 21 to 28), while Scout is open, or while the person is
 * scrolling or typing. Its choices are three separate buttons, in Ken's words. Untouched, it leaves by
 * itself when its time to read is up (8 seconds or more by its length, as since Batch 165, never over 30), and waits for
 * another open: not lost, not done for the day.
 * The phone's own rules from lib/eggs, read straight from frontend/src (B232Q_SRC points at the commit before, to see
 * them fail); the card's wiring read from components/EggCard.tsx.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const E: any = await import(`${SRC}/lib/eggs.ts`);
const card = fs.readFileSync(`${SRC}/components/EggCard.tsx`, "utf-8");
const help = fs.readFileSync(`${SRC}/lib/helpSections.ts`, "utf-8");

const T = Date.parse("2026-12-21T00:00:00Z"); // 7:00 AM in Hanoi
const quiet = (o: Record<string, unknown> = {}) => ({ path: "/", screenSince: T, lastScroll: 0, lastKey: 0, typing: false, ...o });

describe("when a WanderMint may rise", () => {
  it("on Home, not in the screen's first 6 seconds; at 6 seconds, yes (Batch 255)", () => {
    expect(E.QUIET_SCREEN_MS).toBe(6_000);
    expect(E.mintMayRise(quiet(), T + 1_000)).toBe(false);
    expect(E.mintMayRise(quiet(), T + 5_999)).toBe(false);
    expect(E.mintMayRise(quiet(), T + 6_000)).toBe(true);
  });
  it("never on a day page, however long the person has been on it", () => {
    expect(E.mintMayRise(quiet({ path: "/day/2026-12-21" }), T + 10 * 60_000)).toBe(false);
    expect(E.mintMayRise(quiet({ path: "/day/2026-12-23" }), T + 10 * 60_000)).toBe(false);
    // (other screens: no, however long. Batch 232r PART TWO, the lead's ruling: Home only, both Homes)
    for (const p of ["/people", "/notes", "/settings", "/whole-trip", "/weather"]) expect(E.mintMayRise(quiet({ path: p }), T + 10 * 60_000), p).toBe(false);
  });
  it("never while the person is typing, or within 2 seconds of a scroll or a key", () => {
    expect(E.mintMayRise(quiet({ typing: true }), T + 5 * 60_000)).toBe(false);
    expect(E.mintMayRise(quiet({ lastScroll: T + 5 * 60_000 - 500 }), T + 5 * 60_000)).toBe(false);
    expect(E.mintMayRise(quiet({ lastKey: T + 5 * 60_000 - 1_999 }), T + 5 * 60_000)).toBe(false);
    expect(E.mintMayRise(quiet({ lastScroll: T + 5 * 60_000 - 2_000, lastKey: T + 5 * 60_000 - 2_000 }), T + 5 * 60_000)).toBe(true);
  });
  it("the card asks it before it rises: its screen's six seconds start again on a new screen, when Wander comes back to the front, and while Scout or another card covers it", () => {
    expect(card).toMatch(/return !risen\.current && !mintMayRise\(/);
    expect(card).toMatch(/useEffect\(\(\) => \{ quiet\.current\.since = Date\.now\(\); \}, \[location\.pathname\]\);/);
    expect(card).toMatch(/if \(covered\(\)\) \{ coveredAt\.current = Date\.now\(\); quiet\.current\.since = Date\.now\(\); return true; \}/);
    expect(card).toMatch(/if \(document\.visibilityState === "visible"\) quiet\.current\.since = Date\.now\(\);/);
    // (a scroll anywhere on the page, inner lists included, and a key: heard while a mint waits to rise)
    expect(card).toMatch(/document\.addEventListener\("scroll", scrolled, \{ capture: true, passive: true \}\);/);
    expect(card).toMatch(/document\.addEventListener\("keydown", keyed, true\);/);
  });
});

describe("untouched, it leaves by itself and waits for another open", () => {
  it("its time to read stays as it was since Batch 165 (8 seconds or more by its length) and is never over 30 seconds", () => {
    expect(E.fadeAfterMs("one two three", false)).toBe(8000);
    expect(E.fadeAfterMs(Array(40).fill("w").join(" "), false)).toBe(19000);
    expect(E.FADE_AT_MOST_MS).toBe(30_000);
    expect(E.fadeAfterMs(Array(200).fill("w").join(" "), true)).toBe(30_000);
  });
  it("faded untouched: not done for the day, so the next open brings it again; touched first: done, as before", () => {
    const s = { opened: T, shown: T + 61_000 };
    const after = E.afterFade(s, false);
    expect(after.done).toBeFalsy();
    expect(E.dueNow(after, T + 5 * 60_000)).toBe(true);
    expect(E.afterFade(s, true).done).toBe(true);
    expect(E.dueNow(E.afterFade(s, true), T + 5 * 60_000)).toBe(false);
  });
  it("the card: a finger on it counts as touched; faded untouched it rests until Wander leaves the front or opens again", () => {
    expect(card).toMatch(/touched\.current = true;/);
    expect(card).toMatch(/const untouched = kind === "faded" && !touched\.current;/);
    expect(card).toMatch(/if \(untouched\) rested\.current = true;/);
    expect(card).toMatch(/if \(rested\.current\) return;/);
    expect(card).toMatch(/else rested\.current = false;/);
  });
});

describe("three separate buttons, in Ken's words of Dec 5 2026", () => {
  it("\"Later\", \"More?\" (opens the page outside Wander) and \"Want these to stop?\", each a bordered button with space between", () => {
    expect(card).toMatch(/<button onClick=\{\(\) => close\("later"\)\} data-egg-later className="[^"]*border[^"]*">Later<\/button>/);
    expect(card).toMatch(/onClick=\{\(\) => close\("more"\)\} data-egg-more\s+className="[^"]*border[^"]*">More\?<\/a>/);
    expect(card).toMatch(/<button onClick=\{\(\) => close\("stopped"\)\} data-egg-stop className="[^"]*border[^"]*">Want these to stop\?<\/button>/);
    expect(card).toMatch(/data-egg-choices className="[^"]*flex[^"]*gap-2/);
    expect(card).not.toMatch(/>Read more|>Stop these</);
  });
  it("the help says when one comes, and names \"More?\"", () => {
    expect(help).not.toMatch(/the first time you open Wander each day/);
    expect(help).toMatch(/\*\*More\?\*\* opens a web page about it\./);
  });
});
