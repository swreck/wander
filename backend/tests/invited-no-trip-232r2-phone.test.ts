/**
 * Batch 232r PART TWO, THE REMOVED PERSON, the phone's half. Met (232q-2's icon walk): a person taken off a trip, or
 * whose traveler row is gone, opened Wander to "Drop a PDF, paste text, or share a URL", the screen for making a trip.
 * What tells such a person from a trip-maker is in the data: an invitation they claimed (trip_invites), or no traveler
 * row at all; the server says so as /auth/me's invitedNoTrip (the backend half, tests/auth-invited-no-trip-232r2).
 * Fixed means: with no trip and invitedNoTrip, plain words with no blame, and a way to look again; everyone else as before.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const overview = fs.readFileSync(`${SRC}/pages/TripOverview.tsx`, "utf-8");
const auth = fs.readFileSync(`${SRC}/contexts/AuthContext.tsx`, "utf-8");

describe("a person who was only ever invited, on no trip now", () => {
  it("reads plain words, no blame, and can look again", () => {
    expect(overview).toContain(`head: "You're not on a trip in Wander right now."`);
    expect(overview).toContain(`line: "Whoever planned your trip can add you back. When they do, it opens here."`);
    expect(overview).toContain(`button: "Look again"`);
    expect(overview).not.toMatch(/link you were sent/i);
  });
  it("in place of the trip-maker screen, only for them, before that screen is reached", () => {
    const at = overview.indexOf("if (!showCreate && !trip && allTrips.length === 0 && user?.invitedNoTrip) {");
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(overview.indexOf("if (showCreate || (!trip && allTrips.length === 0)) {"));
    expect(overview.slice(at, at + 700)).toMatch(/onClick=\{\(\) => loadTrips\(\)\}/);
  });
  it("the phone reads it from /auth/me", () => {
    expect(auth).toMatch(/invitedNoTrip\?: boolean;/);
  });
});
