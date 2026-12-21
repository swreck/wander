/**
 * Batch 232r, reader-16, a person whose plan had not reached the phone: with the plan refused, "The story so far" showed only "Your plan hasn't reached this
 * phone yet, and Wander keeps trying." and only the bar led back. Fixed means: it has "Back to the trip", as Today's
 * waiting screen has. Read from frontend/src (B232Q_SRC points at the commit before, to see it fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const story = fs.readFileSync(`${SRC}/pages/TripStoryPage.tsx`, "utf-8");
const day = fs.readFileSync(`${SRC}/pages/DayPage.tsx`, "utf-8");

describe("the story's waiting screen", () => {
  it("says the plan is on its way and offers \"Back to the trip\", as Today's does", () => {
    const waiting = story.slice(story.indexOf("&& waitingFor) return"), story.indexOf("&& waitingFor) return") + 700);
    expect(waiting).toMatch(/Your plan hasn't reached this phone yet, and Wander keeps trying\./);
    expect(waiting).toMatch(/<button onClick=\{\(\) => navigate\("\/"\)\}[^>]*>Back to the trip<\/button>/);
    expect(day).toMatch(/data-plan-waiting>[\s\S]{0,300}>Back to the trip<\/button>/);
  });
  it("round two: \"Back to the trip\" is underlined, as Wander's other links in a page are (\"Directions in Maps\")", () => {
    const back = (story.match(/className="([^"]*)" data-plan-waiting-back>Back to the trip</) || [])[1] ?? "";
    // (Batch 236 round two, the lead's ruling after reader 236-A 4: the new Home's card has no text link now; the older card's and the day page's "Directions in Maps ↗" keep it)
    const maps = (fs.readFileSync(`${SRC}/components/TripGlance.tsx`, "utf-8").match(/className="([^"]*)">Directions in Maps ↗</) || [])[1] ?? "";
    for (const k of ["underline", "underline-offset-2", "text-sm", "text-[#514636]", "min-h-[44px]"]) {
      expect(back.split(/\s+/), k).toContain(k);
      expect(maps.split(/\s+/), k).toContain(k);
    }
  });
  it("round two: Today's waiting screen's \"Back to the trip\" looks the same as the story's", () => {
    const back = (story.match(/className="([^"]*)" data-plan-waiting-back>Back to the trip</) || [])[1] ?? "";
    const today = (day.match(/className="([^"]*)" data-plan-waiting-back>Back to the trip</) || [])[1] ?? "";
    expect(today).not.toBe("");
    expect(today).toBe(back);
    expect(day).toMatch(/data-plan-waiting>[\s\S]{0,400}data-plan-waiting-back>Back to the trip<\/button>/);
    // (and the one under "Try again" when Wander can't reach the trip: a link too, not grey words)
    for (const m of day.matchAll(/className="([^"]*)"[^>]*>Back to the trip</g)) expect(m[1].split(/\s+/)).toContain("underline");
  });
});
