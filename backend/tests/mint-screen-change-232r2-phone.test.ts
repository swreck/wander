/**
 * Batch 232r PART TWO, a WanderMint and a screen change. Met (reader-18, EggCard.tsx:242): a Mint that had risen on the
 * older Home stayed over a day page the person opened, for up to 30 seconds; the older Home's branch had no path test.
 * Fixed means (the lead's ruling): a risen Mint leaves at once when the person goes to another screen, on the new Home
 * and the older; that leaving counts as nothing (not seen, not done, not one of the day's two untouched fades).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail). The walk shows it on a phone.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const card = fs.readFileSync(`${SRC}/components/EggCard.tsx`, "utf-8");
// the effect that runs on a screen change, read whole
const onChange = card.match(/useEffect\(\(\) => \{\n\s+if \(!card \|\| shownOn\.current === null \|\| location\.pathname === shownOn\.current\) return;[\s\S]*?\}, \[location\.pathname, card\]\);/)?.[0] || "";

describe("a risen WanderMint leaves with the screen", () => {
  it("it remembers the screen it rose on, for each new card", () => {
    expect(card).toMatch(/if \(onScreen && shownOn\.current === null\) shownOn\.current = location\.pathname;/);
    expect(card).toMatch(/touched\.current = false;\n\s+shownOn\.current = null;\n\s+gone\.current = false;/);
  });
  it("on another screen it is gone at once, on both Homes (no switch in the rule)", () => {
    expect(onChange).not.toBe("");
    expect(onChange).toMatch(/setCard\(null\);/);
    expect(onChange).not.toMatch(/START_SIMPLE|flow/);
    expect(onChange).not.toMatch(/setLeaving|setTimeout/);
  });
  it("its leaving is recorded as nothing: not seen, not done, not a fade; it waits for another open", () => {
    expect(onChange).not.toMatch(/setEggDay|eggEvent|afterFade|close\(/);
    expect(onChange).toMatch(/rested\.current = true;/);
    expect(onChange).toMatch(/if \(fade\.current\) clearTimeout\(fade\.current\);/);
    // a scroll or a tap heard on the way to the new screen records nothing either
    expect(card).toMatch(/if \(!card \|\| gone\.current\) return;/);
  });
  it("a tap outside it that opens another screen is that screen change, not a close", () => {
    expect(card).toMatch(/later = setTimeout\(\(\) => close\("closed"\), AWAY_SETTLES_MS\)/);
    expect(card).toMatch(/const AWAY_SETTLES_MS = 350;/);
  });
});
