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
  // (Batch 236 A replaced the dates at the left of the row of controls: on the new Home, for everyone, a planner too, they
  // are row 2 of its top, after the trip's name, in the same short form; backend/tests/home-top-236a-phone.test.ts)
  it("only on the new Home, for everyone with dates (a planner too), until the plan is on the phone nothing", () => {
    expect(home).not.toContain("datesInRow");
    expect(home).toContain("dates={planHere ? (trip.startDate && trip.endDate ? rowDates(ownHeading?.dates?.from || trip.startDate, ownHeading?.dates?.to || trip.endDate) : `${days.length} days planned · Dates TBD`) : null}");
  });
  it("production's dates line under the trip's name stays the older Home's", () => {
    const at = home.indexOf("{simple ? null : <div className=\"px-4 pt-3\">");
    expect(at).toBeGreaterThan(-1);
    expect(home.slice(at, at + 1500)).toContain("{formatDate(ownHeading?.dates?.from || trip.startDate)} — {formatDate(ownHeading?.dates?.to || trip.endDate)}");
  });
  it("the row: the dates in the dates' own type, never cut; the older Home's row of controls unchanged", () => {
    const first = fs.readFileSync(new URL("../../frontend/src/components/HomeFirst.tsx", import.meta.url), "utf-8");
    // (Batch 236 round two, the lead's ruling after reader 236-A 2: the row closes once the plan's answer is that it isn't on the phone)
    // (Batch 236 round three, the lead's ruling after reader 236-b 1: row 2 sits 1 pt under a row 1 of 40 pt)
    // (Batch 236 round four, the lead's ruling after reader 236-c 1 and 2: row 2 measured for its fit; the dates leave whole when the row cannot hold them, never cut)
    expect(first).toMatch(/<div ref=\{line\} className="relative z-\[1\] flex items-center min-w-0 text-sm text-\[#6b5d4a\]" data-home-top-line>/);
    expect(first).toContain("{datesShown && <span className=\"shrink-0 whitespace-nowrap\" data-home-top-dates>{dates ?? \"\\u00a0\"}</span>}");
    expect(home).toContain("{hasMap && <span className=\"mr-auto\" />}");
    expect(home).toContain("{simple ? null : <div className=\"flex items-center gap-1 mb-3\">");
  });
});
