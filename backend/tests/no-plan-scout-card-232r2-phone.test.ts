/**
 * Batch 232r PART TWO, the new Home with no plan on the phone. Met: Home's Scout card offered "What are we doing
 * tomorrow?" (and "What should I wear today?", "What's for dinner tonight?") to a person whose plan had not reached the
 * phone; Scout's own welcome already offers none until the plan is in hand (PART ONE). Fixed means: until the plan is on
 * the phone the card offers no question; the row "Ask Scout anything about the trip" above it still opens Scout.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const home = fs.readFileSync(`${SRC}/components/HomeFirst.tsx`, "utf-8");
const scoutAsk = home.match(/export function ScoutAsk\([\s\S]*?\n\}\n/)?.[0] || "";

describe("Home's Scout card waits for the plan", () => {
  it("with no plan on the phone it offers no question", () => {
    expect(scoutAsk).toMatch(/if \(!copy && !planInHand\(tripId\)\) return null;/);
    // (before any question is drawn)
    expect(scoutAsk.indexOf("if (!copy && !planInHand(tripId)) return null;")).toBeLessThan(scoutAsk.indexOf("data-scout-question"));
  });
  it("it comes when the plan does: the copy is read again when the plan arrives", () => {
    expect(home).toMatch(/window\.addEventListener\(PLAN_ARRIVED, came\);/);
    expect(scoutAsk).toMatch(/const copy = useGuideCopy\(tripId\);/);
  });
  it("the row that opens Scout is not inside the card", () => {
    expect(scoutAsk).not.toMatch(/ASK_SCOUT_ROW/);
  });
});
