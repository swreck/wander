/**
 * Batch 232l-2: the lead's rulings on 232l's two open points (behind the start-simple switch). Names are Ken, Larisa,
 * Andy, Julie or made up.
 * 1. A person's own landing with no flight number in the plan, once its time has passed: "<time>  Landing at <the plan's
 *    airport words>". Before its time it reads "You land at …" as before. Never "landed".
 * 2. One row less above the day on a traveler's Home: the trip's dates at the left of the row of controls, "Dec 14 –
 *    Jan 8", and production's dates line under the trip's name gone. A planner's Home (Ken, Larisa) keeps production's
 *    two rows and dates: "What changed" does not fit beside the dates at 402 pt (441.5 pt needed, 370 there).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
const home = fs.readFileSync(new URL("../../frontend/src/pages/TripOverview.tsx", import.meta.url), "utf-8");

describe("1. Andy at the belts, half an hour after a landing the plan gives no number for", () => {
  it("past its time: \"Landing at <the plan's airport words>\" beside its time", () => {
    expect(fn("ownLandingLine")?.("You were due to land at Example Airport (EXA)")).toBe("Landing at Example Airport (EXA)");
    expect(fn("ownLandingLine")?.("You were due to land at Example Airport (EXA), Terminal 2")).toBe("Landing at Example Airport (EXA), Terminal 2");
  });
  it("before its time, as before; with a number, the number first; never \"landed\"", () => {
    expect(fn("ownLandingLine")?.("You land at Example Airport (EXA)")).toBe("You land at Example Airport (EXA)");
    expect(fn("ownLandingLine")?.("You were due to land at Example Airport (EXA) · XX 123")).toBe("XX 123 was due to land · Example Airport (EXA)");
    for (const t of ["You were due to land at Example Airport (EXA)", "You were due to land at Example Airport (EXA) · XX 123"]) {
      expect(fn("ownLandingLine")?.(t)).not.toMatch(/\blanded\b/i);
    }
  });
  it("another person's landing and every other line stay as they are", () => {
    for (const t of ["Julie & Andy were due to land at Example Airport (EXA)", "Check in · Hotel Example", "Landing was due at Example Airport (EXA)"]) {
      expect(fn("ownLandingLine")?.(t)).toBe(t);
    }
  });
});

describe("2. Julie opens Home on a trip day: the dates sit at the left of the row of controls", () => {
  it("the dates as \"Dec 14 – Jan 8\": no years for a trip that ends within twelve months of its start", () => {
    const rowDates = fn("rowDates");
    expect(rowDates).toBeTypeOf("function");
    expect(rowDates!("2026-12-14T00:00:00.000Z", "2027-01-08T00:00:00.000Z")).toBe("Dec 14 – Jan 8");
    expect(rowDates!("2026-12-20T00:00:00.000Z", "2026-12-24T00:00:00.000Z")).toBe("Dec 20–24");
    expect(rowDates!("2026-10-05T00:00:00.000Z", "2026-10-29T00:00:00.000Z")).toBe("Oct 5–29");
    expect(rowDates!("2026-12-14T00:00:00.000Z", "2027-12-13T00:00:00.000Z")).toBe("Dec 14 – Dec 13");
    expect(rowDates!("2026-12-14T00:00:00.000Z", "2027-12-14T00:00:00.000Z")).toBe("Dec 14, 2026 – Dec 14, 2027");
    expect(rowDates!("2026-12-14T00:00:00.000Z", "2028-01-08T00:00:00.000Z")).toBe("Dec 14, 2026 – Jan 8, 2028");
  });
  it("only on a traveler's Home under the switch, with the map, and with dates", () => {
    expect(home).toContain("const datesInRow = START_SIMPLE && !fromHome && !isPlanner && !!hasMap && !!trip?.startDate && !!trip?.endDate;");
  });
  it("production's dates line under the trip's name is drawn only where the dates are not in the row", () => {
    const at = home.indexOf("{!datesInRow && <p className=\"text-sm text-[#6b5d4a] mt-1\">");
    expect(at).toBeGreaterThan(-1);
    expect(home.slice(at, at + 700)).toContain("{formatDate(ownHeading?.dates?.from || trip.startDate)} — {formatDate(ownHeading?.dates?.to || trip.endDate)}");
  });
  it("the row: the dates at its left in the dates' own type, the controls unchanged at its right", () => {
    // (empty until the person's own plan is on the phone: Batch 232p)
    expect(home).toContain("? <span className=\"mr-auto min-w-0 truncate text-sm text-[#6b5d4a]\" data-dates-in-row>{planHere ? rowDates(ownHeading?.dates?.from || trip.startDate!, ownHeading?.dates?.to || trip.endDate!) : \"\"}</span>");
    expect(home).toContain(": <span className=\"mr-auto\" />)}");
    // ("What changed" stays a planner's, as before)
    expect(home).toContain("{(!simple || isPlanner) && <button");
  });
});
