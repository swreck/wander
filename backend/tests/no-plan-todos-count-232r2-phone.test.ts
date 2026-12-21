/**
 * Batch 232r PART TWO, the older To-dos page with no plan on the phone. Met: it said "Your plan hasn't reached this
 * phone yet, and Wander keeps trying." and under it the trip-maker's "Ken's to-dos · 3 ›", to a person just joining. The
 * same panel is what the older Home opens for its to-dos (PART ONE's "to-dos · 3"). Fixed means: until the plan is on
 * the phone it shows no one's count, and the waiting sentence still shows.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const panel = fs.readFileSync(`${SRC}/components/ActionsPanel.tsx`, "utf-8");
const overview = fs.readFileSync(`${SRC}/pages/TripOverview.tsx`, "utf-8");

describe("no one's to-do count before the plan is on the phone", () => {
  it("other people's lists are empty until the plan is in hand", () => {
    expect(panel).toMatch(/const noPlanYet = !guide && isPlanTrip\(tripId\) && !planInHand\(tripId\);/);
    expect(panel).toMatch(/const othersLists = noPlanYet \? \[\] :/);
  });
  it("the waiting sentence still shows when nothing else is listed", () => {
    expect(panel).toMatch(/\{\(open\.length > 0 \|\| othersLists\.length > 0 \|\| \(!guide && planRefused\(tripId\)\)\) && \(/);
    expect(panel).toContain("Your plan hasn't reached this phone yet, and Wander keeps trying.");
  });
  it("the older Home's to-dos open this same panel", () => {
    expect(overview).toMatch(/<ActionsPanel tripId=\{trip\.id\}/);
  });
});
