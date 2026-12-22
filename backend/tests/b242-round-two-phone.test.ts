/**
 * BATCH 242 Round Two, Parts E and F, on the phone (the lead's brief, Wed Dec 23 2026). Written before the code and run
 * failing on 8742b46. Names and lines are made up.
 *
 * E (F1 in the evening table). On Dec 26 the plan's untimed "Flight to Danang" (kind "travel", Backroads books it) opened
 *   Home's list at 2:00, 6:00 and 9:30 PM, after the 9:30 AM landing and the 12:00 PM ride had passed. The card keeps a
 *   person's own flights and trains all day, passed or not (Batch 232b, the flight number at the baggage belts), and Batch
 *   232c counted a plan line that names a flight as one of them. Now only a flight or train with a clock time stays all
 *   day; an untimed line that names a flight goes by untimedBehind like any untimed line.
 * F (F2 and F3). "The others today" kept a line of theirs after their own card had dropped it: an untimed line of two people
 *   when a later timed line of all nine had begun (othersOver matched the people's words exactly), and a timed line with
 *   an untimed line of theirs after it (two clocks). Now a line of theirs also leaves once lib/guideDisplay doneThrough, for
 *   its first person, holds it behind: the rule their own card uses.
 * B242_SRC points the test at another copy of the phone's source (the build before this round, to see it fail there).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B242_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const H: any = await import(`${SRC}/lib/homeFirst.ts`);

const hm = (h: number, m = 0) => h * 60 + m;

describe("E. an untimed plan line that names a flight is not kept on the card all day", () => {
  // Bo's day: the plan's flight with no time, the landing at 9:30 AM, the ride at 12:00 PM, dinner with no time
  const day = [
    { key: "fly", kind: "travel", title: "Flight to Danang", at: null, evening: false },
    { key: "land", kind: "travel", title: "Arrive in Danang", at: hm(9, 30), evening: false },
    { key: "ride", kind: "activity", title: "Safety talk, then the ride", at: hm(12), evening: false },
    { key: "dinner", kind: "meal", title: "Dinner at your leisure", at: null, evening: true },
  ];
  /** on the card now: not behind, or kept all day as travel (before this round, by ownTravelLine: Batch 232c) */
  const allDay = (i: { kind: string; title: string; time: string | null }): boolean => !!(H.travelAllDay ?? H.ownTravelLine)(i);
  const onCard = (lines: typeof day, now: number) => {
    const behind: Set<string> = H.untimedBehind(lines, now, false);
    return lines.filter((l) => l.at === null).filter((l) => !behind.has(l.key) || allDay({ kind: l.kind, title: l.title, time: null })).map((l) => l.key);
  };
  it("gone once a timed line written after it has passed", () => {
    expect(onCard(day, hm(8))).toContain("fly");
    expect(onCard(day, hm(14))).not.toContain("fly");
    expect(onCard(day, hm(18))).not.toContain("fly");
    expect(onCard(day, hm(21, 30))).not.toContain("fly");
  });
  it("stays with no timed line written after it (the border day's \"Flight to Siem Reap\")", () => {
    const border = [{ key: "ride", kind: "activity", title: "Morning ride", at: hm(8), evening: false }, { key: "fly", kind: "travel", title: "Flight to Siem Reap", at: null, evening: false }];
    expect(onCard(border, hm(14))).toContain("fly");
    expect(onCard(border, hm(21, 30))).toContain("fly");
  });
  it("a timed flight or train is kept all day, passed or not (Batch 232b's baggage belts)", () => {
    expect(H.travelAllDay?.({ kind: "flight", title: "VN 123 · Hanoi → Danang", time: "07:00" })).toBe(true);
    expect(H.travelAllDay?.({ kind: "train", title: "SE1", time: "19:30" })).toBe(true);
    expect(H.travelAllDay?.({ kind: "travel", title: "Flight to Danang", time: "07:00" })).toBe(true);
    expect(H.travelAllDay?.({ kind: "travel", title: "Flight to Danang", time: null })).toBe(false);
    expect(H.travelAllDay?.({ kind: "travel", title: "Bus to Hue", time: "07:00" })).toBe(false);
  });
  it("Home's card builds its all-day travel list by that rule", () => {
    expect(read("components/TripGlance.tsx")).toContain("...mineToday.filter((i) => travelAllDay(i) && !theirs(i))");
  });
});

describe("F. a line of the others' leaves \"The others today\" when it leaves its own people's card", () => {
  const line = (id: string, time: string | null, title: string, forWhom: string, kind = "activity") => ({ id, kind, title, time, endTime: null, forWhom, detail: null, date: "2026-12-23" });
  it("an untimed line of two, once a timed line of all nine has begun (F2: the aquarium after the 5:00 PM tour began)", () => {
    const todays = [line("aqua", null, "Aquarium and shopping", "Ann & Bo"), line("tour", "17:00", "Foodie tour", "Ann, Bo, Cy, Di, Ed, Fay, Gus, Hal & Ivy")];
    expect([...(H.othersBehind?.(todays, todays, hm(16), "Asia/Ho_Chi_Minh") ?? ["?"])]).toEqual([]);
    expect([...(H.othersBehind?.(todays, todays, hm(18), "Asia/Ho_Chi_Minh") ?? [])]).toContain("aqua");
    expect([...(H.othersBehind?.(todays, todays, hm(21, 30), "Asia/Ho_Chi_Minh") ?? [])]).toContain("aqua");
  });
  it("a timed line with an untimed line of the same people after it, once it has begun (F3: the 1:00 PM lunch at 2:00 PM)", () => {
    const todays = [line("lunch", "13:00", "Lunch at a cafe", "Ann, Bo & Jo"), line("shop", null, "Christmas shopping night", "Ann, Bo & Jo")];
    expect([...(H.othersBehind?.(todays, todays, hm(12), "Asia/Ho_Chi_Minh") ?? ["?"])]).toEqual([]);
    expect([...(H.othersBehind?.(todays, todays, hm(14), "Asia/Ho_Chi_Minh") ?? [])]).toEqual(["lunch"]);
  });
  it("another family's line never ends it, and a line still ahead stays", () => {
    const todays = [line("walk", null, "Old Quarter walk", "Cy & Di"), line("tour", "17:00", "Foodie tour", "Ann & Bo")];
    expect([...(H.othersBehind?.(todays, todays, hm(18), "Asia/Ho_Chi_Minh") ?? ["?"])]).toEqual([]);
  });
  it("Home's card leaves those lines out of \"The others today\"", () => {
    const t = read("components/TripGlance.tsx");
    expect(t).toContain("!theirsOver.has(i.id) && !theirsBehind.has(i.id)");
    expect(t).toContain("othersBehind(todays, todays.filter((i) => theirs(i)), tripNow, tz)");
  });
});
