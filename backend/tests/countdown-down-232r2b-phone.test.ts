/**
 * Batch 232r PART TWO, after reader 19 (finding 1). Met: with 2 hr 31 min left the day page read "LEAVE IN 3 HR": the
 * countdown rounded to the nearest hour, and "Leave in…" and "Flight in…" used it, half an hour more than the traveler
 * had on the one line where that costs a flight. Fixed means (the lead's ruling): a countdown never says more time than
 * there is. One function, Home and the day page alike: over two hours, whole hours rounded down ("in 2 hr" at 2 hr 31
 * min, "in 7 hr" at 7 hr 59 min). "Leave in…" and "Flight in…" keep their minutes whenever less than six hours are left
 * ("Leave in 2 hr 31 min"); six hours or more, whole hours rounded down. A part of a minute is never counted as a whole
 * one, except that under one minute still reads "in 1 min".
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const leave = (m: number) => G.countdownWords(m, G.LEAVE_MINUTES_WITHIN);

describe("a countdown never says more time than there is", () => {
  it("over two hours: whole hours, rounded down", () => {
    expect(G.countdownWords(151)).toBe("in 2 hr"); // 2 hr 31 min
    expect(G.countdownWords(479)).toBe("in 7 hr"); // 7 hr 59 min
    expect(G.countdownWords(150)).toBe("in 2 hr");
    expect(G.countdownWords(179)).toBe("in 2 hr");
    expect(G.countdownWords(180)).toBe("in 3 hr");
    expect(G.countdownWords(611)).toBe("in 10 hr");
  });
  it("two hours or less keeps the minutes", () => {
    expect(G.countdownWords(120)).toBe("in 2 hr");
    expect(G.countdownWords(119)).toBe("in 1 hr 59 min");
    expect(G.countdownWords(25)).toBe("in 25 min");
  });
  it("a part of a minute is not counted as a whole one; under one minute reads \"in 1 min\"", () => {
    expect(G.countdownWords(24.6)).toBe("in 24 min");
    expect(G.countdownWords(119.9)).toBe("in 1 hr 59 min");
    expect(G.countdownWords(479.5)).toBe("in 7 hr");
    expect(G.countdownWords(0.3)).toBe("in 1 min");
    expect(G.countdownWords(0)).toBe("now");
  });
  it("leaving and flying: the minutes under six hours, whole hours rounded down from six", () => {
    expect(G.LEAVE_MINUTES_WITHIN).toBe(360);
    expect(leave(151)).toBe("in 2 hr 31 min");
    expect(leave(359)).toBe("in 5 hr 59 min");
    expect(leave(240)).toBe("in 4 hr");
    expect(leave(360)).toBe("in 6 hr");
    expect(leave(419)).toBe("in 6 hr");
    expect(leave(45)).toBe("in 45 min");
  });
  it("the day page's \"Leave in…\" and \"Flight in…\" and Home's \"Flight in…\" use the leaving words", () => {
    const day = read("pages/DayPage.tsx"), home = read("components/TripGlance.tsx");
    expect(day).toMatch(/const leaveIn = \(m: number\) => countdownWords\(m, LEAVE_MINUTES_WITHIN\);/);
    expect(day).toContain("`Flight ${leaveIn(flightAt - flightNow)}` : `Leave ${leaveIn(leave.minutes - flightNow)}`");
    expect(day).toContain("`Leave ${leaveIn(rideAt - tripNow)}` : `Flight ${leaveIn(flightAt - flightNow)}`");
    expect(day).not.toMatch(/`(Leave|Flight) \$\{inWords\(/);
    expect(home).toContain("`Flight ${countdownWords(flightAt - flightNow, LEAVE_MINUTES_WITHIN)} — ");
  });
});
