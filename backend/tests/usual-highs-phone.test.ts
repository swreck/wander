/**
 * The number at the foot of a calendar square (Ken, Dec 10 2026: "add averages with an * next to the temperatures on
 * the homepage calendar so they all have a number… that * should go away as the accurate forecast moves out while
 * we're there"). Read straight from the phone's own file, as day-zone-phone.test.ts does. The averages are checked
 * against Backroads's printed table, written here from the print and not from the file under test.
 */
import { describe, it, expect } from "vitest";

const { usualHigh, squareNumber, usualWords } = await import("../../frontend/src/lib/usualHighs.ts");

const fc = (hi: number) => ({ hi, lo: hi - 10, code: 2, summary: "", outlook: "", at: 0 }) as any;

describe("the averages", () => {
  it("Backroads's three towns read as its table prints them", () => {
    expect([usualHigh("Hanoi", "2026-12-16"), usualHigh("Hanoi", "2027-01-01")]).toEqual([71, 66]);
    expect([usualHigh("Da Nang", "2026-12-28"), usualHigh("Da Nang", "2027-01-01")]).toEqual([75, 76]);
    expect([usualHigh("Siem Reap", "2026-12-30"), usualHigh("Siem Reap", "2027-01-01")]).toEqual([88, 90]);
  });
  it("Hoi An reads Da Nang's, the next town down the coast", () => {
    expect(usualHigh("Hoi An", "2026-12-28")).toBe(75);
  });
  it("a name is read as people write it: accents, capitals, short forms", () => {
    expect(usualHigh("Hué", "2026-12-26")).toBe(75);
    expect(usualHigh("Huế", "2026-12-26")).toBe(75);
    expect(usualHigh("Hue", "2026-12-26")).toBe(75);
    expect(usualHigh("Hội An", "2026-12-28")).toBe(75);
    expect(usualHigh("Đà Nẵng", "2026-12-28")).toBe(75);
    expect(usualHigh("  HANOI ", "2026-12-16")).toBe(71);
    expect(usualHigh("Ha Noi", "2026-12-16")).toBe(71);
    expect(usualHigh("HCMC", "2026-12-19")).toBe(89);
    expect(usualHigh("Ho Chi Minh", "2026-12-19")).toBe(89);
    expect(usualHigh("Ho Chi Minh City", "2027-01-02")).toBe(90);
    expect(usualHigh("Shiga Kogen", "2027-01-04")).toBe(22);
    expect(usualHigh("Tokyo", "2027-01-08")).toBe(50);
  });
  it("no guess: an unknown town, or a month with no number, has none", () => {
    expect(usualHigh("Kyoto", "2026-12-20")).toBeNull();
    expect(usualHigh("Tokyo", "2026-10-12")).toBeNull();
    expect(usualHigh("Hanoi", "2027-02-01")).toBeNull();
    expect(usualHigh("", "2026-12-20")).toBeNull();
    expect(usualHigh(null, "2026-12-20")).toBeNull();
    expect(usualHigh(undefined, "2026-12-20")).toBeNull();
  });
});

describe("the number at a square's foot", () => {
  const today = "2026-12-10";
  it("a forecast always wins, near or far, settled or not", () => {
    for (const settled of [false, true]) for (const date of ["2026-12-10", "2026-12-20", "2026-12-30"]) {
      expect(squareNumber({ date, today, forecast: fc(64), settled, town: "Hanoi" })).toEqual({ forecast: fc(64) });
    }
  });
  it("a day too far for a forecast shows the average at once", () => {
    expect(squareNumber({ date: "2026-12-28", today, settled: false, town: "Hoi An" })).toEqual({ usual: 75 });
    expect(squareNumber({ date: "2027-01-04", today, settled: false, town: "Shiga Kogen" })).toEqual({ usual: 22 });
  });
  it("a near day waits for the forecast's answer, so its number never swaps on arrival", () => {
    for (const date of ["2026-12-10", "2026-12-16", "2026-12-24", "2026-12-26"]) {
      expect(squareNumber({ date, today, settled: false, town: "Hanoi" }), date).toBeNull();
      expect(squareNumber({ date, today, settled: true, town: "Hanoi" }), date).toEqual({ usual: 71 });
    }
    // (the first day past the wait)
    expect(squareNumber({ date: "2026-12-27", today, settled: false, town: "Hué" })).toEqual({ usual: 75 });
  });
  it("the * goes when the forecast reaches the day: the same square, a week on", () => {
    const sq = { date: "2026-12-28", town: "Hoi An" };
    expect(squareNumber({ ...sq, today: "2026-12-10", settled: true })).toEqual({ usual: 75 });
    expect(squareNumber({ ...sq, today: "2026-12-17", settled: true, forecast: fc(73) })).toEqual({ forecast: fc(73) });
  });
  it("a past day has nothing, forecast or not", () => {
    expect(squareNumber({ date: "2026-12-09", today, settled: true, town: "Hanoi" })).toBeNull();
    expect(squareNumber({ date: "2026-12-09", today, settled: true, town: "Hanoi", forecast: fc(70) })).toBeNull();
  });
  it("a town Wander holds no average for has nothing, never a guess", () => {
    expect(squareNumber({ date: "2026-12-28", today, settled: true, town: "Kyoto" })).toBeNull();
    expect(squareNumber({ date: "2026-12-28", today, settled: true })).toBeNull();
  });
  it("January's average on a January day, across the year's end", () => {
    expect(squareNumber({ date: "2027-01-01", today: "2026-12-31", settled: true, town: "Siem Reap" })).toEqual({ usual: 90 });
  });
});

describe("an average in words", () => {
  it("names what the number is, and its month", () => {
    expect(usualWords(75, "2026-12-28")).toBe("average high 75°F for December");
    expect(usualWords(22, "2027-01-04")).toBe("average high 22°F for January");
  });
});
