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
// (Batch 236 B: Scout's one card, ScoutUnit: "Ask Scout anything about the trip" and its questions together)
const scoutAsk = home.match(/export function ScoutUnit\([\s\S]*?\n\}\n/)?.[0] || "";

describe("Home's Scout card waits for the plan", () => {
  it("with no plan on the phone it offers no question", () => {
    expect(scoutAsk).toMatch(/const offered = !copy && !planInHand\(tripId\) \? \[\] : questions;/);
    // (before any question is drawn, and only offered questions are drawn)
    expect(scoutAsk.indexOf("const offered = !copy && !planInHand(tripId)")).toBeLessThan(scoutAsk.indexOf("data-scout-question"));
    expect(scoutAsk).toContain("{offered.map((q) => (");
  });
  it("it comes when the plan does: the copy is read again when the plan arrives", () => {
    expect(home).toMatch(/window\.addEventListener\(PLAN_ARRIVED, came\);/);
    expect(scoutAsk).toMatch(/const copy = useGuideCopy\(tripId\);/);
  });
  it("the line that opens Scout is drawn with no plan too: the card's first line, never waiting", () => {
    // (Batch 236 B: the row became the card's first line; the card is drawn whether or not a question is offered)
    expect(scoutAsk).toMatch(/ASK_SCOUT_ROW/);
    expect(scoutAsk).not.toMatch(/return null/);
    // (Batch 236 round three, the lead's ruling after reader 236-b 3: while the evening question or the nightly ask stands in the card, its answers take the questions' place)
    // (Batch 236 round four, the lead's ruling after reader 236-c 10: the questions stay at every hour; the evening question or the nightly ask stands under them)
    expect(scoutAsk.indexOf("{ASK_SCOUT_ROW}")).toBeLessThan(scoutAsk.indexOf("{offered.length > 0 && ("));
  });
});
