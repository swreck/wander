/**
 * Batch 232r round two, the fresh reader's three stops at the WanderMint (the lead's rulings):
 *  (4) its three buttons were 40 points tall: each is at least 44, the least Apple asks of a thing a thumb taps;
 *  (5) left untouched it came back on every open: it may come once more that day, and after two untouched fades it is
 *      done for the day (the fades are counted in the day's state);
 *  (6) it rose 2 seconds after Ken stopped typing a note he had not saved: it does not rise while a box on the screen
 *      holds words not yet saved or sent (beside the rule for a box with the keyboard, which stays as it was).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const E: any = await import(`${SRC}/lib/eggs.ts`);
const card = fs.readFileSync(`${SRC}/components/EggCard.tsx`, "utf-8");
const T = Date.parse("2026-12-21T00:00:00Z");
const quiet = (o: Record<string, unknown> = {}) => ({ path: "/", screenSince: T, lastScroll: 0, lastKey: 0, typing: false, ...o });

describe("(4) the three buttons", () => {
  it("each is at least 44 points tall, and \"Undo\" on the stopped word too", () => {
    for (const k of ["data-egg-later", "data-egg-more", "data-egg-stop", "data-egg-undo"]) {
      const cls = (card.match(new RegExp(`${k}\\s+className="([^"]*)"`)) || [])[1] ?? "";
      const h = Number((cls.match(/min-h-\[(\d+)px\]/) || [])[1] ?? 0);
      expect(h, k).toBeGreaterThanOrEqual(44);
    }
  });
});

describe("(5) left untouched twice, it is done for the day", () => {
  it("the first untouched fade: it may come once more; the second: done for the day", () => {
    const s0 = { opened: T, shown: T + 61_000 };
    const one = E.afterFade(s0, false);
    expect(one.fades).toBe(1);
    expect(E.dueNow(one, T + 5 * 60_000)).toBe(true);
    const two = E.afterFade({ ...one, shown: T + 3 * 60_000 }, false);
    expect(two.fades).toBe(2);
    expect(two.done).toBe(true);
    expect(E.dueNow(two, T + 10 * 60_000)).toBe(false);
    expect(E.UNTOUCHED_FADES_A_DAY).toBe(2);
  });
  it("a finger on it first: done at once, as before", () => {
    expect(E.afterFade({ opened: T, shown: T + 61_000 }, true).done).toBe(true);
  });
});

describe("(6) never over words not yet saved or sent", () => {
  it("a box holding words keeps it down, however long the screen has been quiet", () => {
    expect(E.mintMayRise(quiet({ wordsWaiting: true }), T + 10 * 60_000)).toBe(false);
    expect(E.mintMayRise(quiet({ wordsWaiting: false }), T + 10 * 60_000)).toBe(true);
  });
  it("the card asks the screen for any visible box with words, beside the keyboard's own rule", () => {
    expect(card).toMatch(/typing: typingNow\(\), wordsWaiting: wordsWaitingNow\(\) \}\)/);
    expect(card).toMatch(/const wordsWaitingNow = \(\) => \[\.\.\.document\.querySelectorAll<HTMLTextAreaElement \| HTMLInputElement>\("textarea, input"\)\]\.some/);
    expect(card).toMatch(/if \(!b\.value\.trim\(\)\) return false;/);
    expect(card).toMatch(/return r\.width > 0 && r\.height > 0 && r\.bottom > 0 && r\.top < window\.innerHeight;/);
    // (the keyboard's rule, as it was)
    expect(card).toMatch(/if \(a\.isContentEditable \|\| a\.tagName === "TEXTAREA"\) return true;/);
  });
});
