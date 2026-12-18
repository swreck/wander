/**
 * Search the trip (Batch 184), what a fresh agent's walk as Larisa and a person from another family found wrong (Batch 186, Dec 12 2026),
 * read straight from the phone's own file. Invented lines in the plan's own shapes.
 * - "dec 14" answered with Jan 7's Kagayaki 514; "dec 19" put Dec 27's "19 miles" ride before Dec 19's dinner
 * - "deadline" found nothing, though four lines on screen say "Deadline"
 * - Vera searching "seats" was shown Ken & Larisa's seat numbers, which their day screen folds away
 */
import { describe, it, expect } from "vitest";

const { searchTrip, dayOf, scoreOf, findAt, asksForPapers } = await import("../../frontend/src/lib/tripSearch.ts");

let n = 0;
const item = (date: string, kind: string, title: string, o: Record<string, unknown> = {}) =>
  ({ id: `i${++n}`, date: `${date}T00:00:00.000Z`, time: null, endTime: null, timeZone: null, kind, title, detail: null, forWhom: "Everyone", place: null, confirmation: null, link: null, source: "Wander's plan", sourceRef: null, ...o }) as any;
const ITEMS = [
  item("2026-12-19", "meal", "Dinner at Upstairs", { time: "20:45", place: "36 Nguyen Ba Huan Street", forWhom: "Ken & Larisa" }),
  item("2026-12-19", "flight", "Fly to Ho Chi Minh City", { time: "09:00", forWhom: "Ken & Larisa", detail: "Seats 4C and 4A." }),
  item("2026-12-19", "plan", "Mekong Delta tour, all day", { forWhom: "Ken & Larisa" }),
  item("2026-12-27", "plan", "Bike along the river", { detail: "About 19 miles, mostly flat." }),
  item("2026-12-25", "hotel", "Check out of Hanoi Solis Hotel", { time: "11:00" }),
  item("2027-01-07", "train", "Kagayaki 514", { time: "19:05" }),
  item("2026-12-20", "deadline", "Cancel Hotel des Arts without charge"),
  item("2026-12-21", "plan", "Meet the Backroads leaders", { detail: "Bring your passport." }),
];
const DAYS = new Set(["2026-12-14", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-25", "2026-12-27", "2027-01-07"]);
const find = (q: string, me = "Larisa") => searchTrip(q, { items: ITEMS, maybes: [], notes: [], cityName: () => null, today: "2026-12-17", tripDays: DAYS, me });
const titles = (q: string, me?: string) => find(q, me).map((h: any) => (h.kind === "day" ? `DAY ${h.date}` : h.item?.title));

describe("a day typed as a day", () => {
  it("reads the ways people write a day", () => {
    for (const q of ["dec 19", "Dec 19", "19 dec", "December 19", "december 19th", "12/19", "Sat, Dec 19", "Sat Dec 19", "Dec. 19", "Dec 19, 2026"]) expect(dayOf(q, DAYS)).toBe("2026-12-19");
    expect(dayOf("jan 7", DAYS)).toBe("2027-01-07");
    for (const q of ["dec", "19", "upstairs", "dec 30", "decor 19", "kagayaki 514"]) expect(dayOf(q, DAYS)).toBeNull();
  });
  it("answers with the day, then its lines by the clock, nothing from another day", () => {
    expect(titles("dec 19")).toEqual(["DAY 2026-12-19", "Mekong Delta tour, all day", "Fly to Ho Chi Minh City", "Dinner at Upstairs"]);
    expect(titles("dec 14")).toEqual(["DAY 2026-12-14"]);
  });
});

describe("numbers are whole numbers", () => {
  it("14 is never found inside 514, 19 never inside 1900", () => {
    expect(findAt("kagayaki 514", "14")).toBe(-1);
    expect(findAt("about 19 miles", "19")).toBe(6);
    expect(findAt("19th", "19")).toBe(-1);
    expect(scoreOf("14", [{ text: "Kagayaki 514", weight: 1 }])).toBe(0);
    expect(titles("514")).toEqual(["Kagayaki 514"]);
  });
});

describe("the words the screens use", () => {
  it("deadline finds the deadlines still to come; flight and train find theirs", () => {
    expect(titles("deadline")).toEqual(["Cancel Hotel des Arts without charge"]);
    expect(titles("train")).toEqual(["Kagayaki 514"]);
    expect(titles("flight")).toContain("Fly to Ho Chi Minh City");
  });
});

describe("another family's notes", () => {
  it("Vera's search never reaches the notes under Ken & Larisa's lines; Larisa's does", () => {
    expect(titles("seats", "Vera")).toEqual([]);
    expect(titles("seats", "Larisa")).toEqual(["Fly to Ho Chi Minh City"]);
    // (their line itself is still found by its name, place or whom it's for)
    expect(titles("upstairs", "Vera")).toEqual(["Dinner at Upstairs"]);
    // (a line for everyone: its notes are everyone's)
    expect(titles("passport", "Vera")).toEqual(["Meet the Backroads leaders"]);
  });
});

// (Batch 212, Dec 17 2026, the experience walk: in Siem Reap someone searched "visa" and read "Nothing on the trip says
// 'visa'", while Home's own card says "like a visa" and their papers are in Profile, under Your Documents)
describe("someone looking for their own papers", () => {
  it("visa, passport, immigration and their like ask for Your Documents, as they are typed", () => {
    for (const q of ["visa", "Visa", "my visa", "e-visa", "evisa", "visas", "passport", "pass", "passp", "immigration", "immig", "papers", "travel papers", "documents", "docu", "insurance", "arrival card", "customs"]) expect(asksForPapers(q), q).toBe(true);
  });
  it("other words never do, and a short start of one doesn't yet", () => {
    for (const q of ["", "v", "vi", "vis", "pa", "pas", "paper lanterns", "upstairs", "dec 19", "vista", "passage", "card", "arrival", "pho", "inside", "custom tour", "dock"]) expect(asksForPapers(q), q).toBe(false);
  });
});
