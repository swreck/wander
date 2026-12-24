/**
 * Batch 250 (Dec 24 2026): a guided riding day at the minutes a rider lives it.
 *
 * What was wrong: the tour's app gives one clock time for the morning ("8am Meet outside by the bikes") and the ride,
 * the lunch and the afternoon as words. The plan held those words UNDER the timed line, so an hour after it began the
 * whole day's riding sat under "Earlier today" and Home led with dinner. The plan now gives each part a line of its own
 * with no time, after the timed line. This file holds the two rules that plan leans on:
 *   1. lines with no time that follow a timed line stay ahead of the person until their next timed line begins;
 *   2. the timed line they follow stays under way for FOLLOWED_HELD_MIN minutes (a person running late still reads
 *      where to meet), then is behind. Before Batch 250 it was behind at its own minute.
 * The phone's own code (frontend lib/guideDisplay, lib/homeFirst) runs beside the server's copy (services/planUnderWay).
 */
import { describe, it, expect } from "vitest";

const S: any = await import("../src/services/planUnderWay.js");
const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const H: any = await import(`${SRC}/lib/homeFirst.ts`);

const ZONE = "Asia/Ho_Chi_Minh";
const DAY = "2026-12-27";
let n = 0;
const ref = (k: number) => `plan:day:${DAY}:line:${k}`;
const line = (o: Partial<Record<string, any>>) => ({
  id: `r${++n}`, date: `${DAY}T00:00:00.000Z`, time: null, endTime: null, timeZone: null, kind: "tour", title: "", detail: null,
  forWhom: "Everyone", place: null, source: "The tour's app", sourceRef: null, ...o,
});
const hm = (h: number, m = 0) => h * 60 + m;

// A riding day from the hotel: breakfast, the meeting by the bikes, the day's three parts, two timed lines at its end
const rideDay = [
  line({ kind: "meal", title: "Breakfast at the hotel restaurant", time: "06:00", sourceRef: ref(1) }),
  line({ title: "Meet outside by the bikes", time: "08:00", detail: "Pack snacks. Walking shoes go in your trunk bag.", sourceRef: ref(2) }),
  line({ title: "Morning ride: the river road to a village lunch", detail: "21 miles.", sourceRef: ref(3) }),
  line({ kind: "meal", title: "Lunch with traditional music", sourceRef: ref(4) }),
  line({ title: "Afternoon: shuttle back from lunch, or ride on to the hotel", detail: "The ride is 16 miles.", sourceRef: ref(5) }),
  line({ title: "Optional: shuttle from the lobby to the old fort", time: "16:00", sourceRef: ref(6) }),
  line({ kind: "travel", title: "Shuttle to dinner at a family home", time: "17:15", sourceRef: ref(7) }),
];
// The day the tour arrives by air: a noon briefing, the ride's parts, a check-in with no hour, dinner at your leisure
const arrivalDay = [
  line({ title: "Arrive at the airport", time: "09:30", detail: "Change into biking clothes.", sourceRef: ref(1) }),
  line({ title: "Safety talk, bike fitting and route overview, then the ride", time: "12:00", sourceRef: ref(2) }),
  line({ title: "Morning ride: the coast road to a family temple", detail: "7 miles.", sourceRef: ref(3) }),
  line({ kind: "meal", title: "Lunch at the family temple", sourceRef: ref(4) }),
  line({ title: "Afternoon ride: the family temple to the Riverside Hotel", detail: "22 miles.", sourceRef: ref(5) }),
  // (the plan tool numbers a check-in with no hour after the dinner line that names its hotel; the day draws it before)
  line({ kind: "meal", title: "Dinner at your leisure at the Riverside Hotel's restaurant", sourceRef: ref(6) }),
  line({ kind: "checkin", title: "Check in · Riverside Hotel", sourceRef: "plan:stay:riverside:in" }),
];
const PEOPLE = ["Quinn", "Rae"];

const sortedFor = (items: any[]) => G.sortDay(items.filter((i) => G.ymd(i.date) === DAY), ZONE, true, null);
/** The titles still ahead of (or under way for) a person at a minute, in the day's order: the phone's own rule */
function ahead(items: any[], me: string, nowMin: number): string[] {
  const sorted = sortedFor(items);
  const done: Set<string> = G.doneThrough(sorted, me, nowMin, { tripZone: ZONE, staysTonight: true, arrivalUnknown: false });
  return sorted.filter((i: any) => G.isFor(i, me) && !done.has(i.id)).map((i: any) => i.title);
}
/** What Home marks "Started" for a person at a minute */
function homeStarted(items: any[], me: string, nowMin: number): string[] {
  const sorted = sortedFor(items);
  const done: Set<string> = G.doneThrough(sorted, me, nowMin, { tripZone: ZONE, staysTonight: true, arrivalUnknown: false });
  const passed = (i: any) => H.timedLinePassed(i.kind, i.time ? G.tripClockMinutes(i, ZONE) : null, nowMin);
  return sorted.filter((i: any) => G.isFor(i, me) && !done.has(i.id) && H.startedLine({ passed: passed(i), endTime: i.endTime, kind: i.kind, title: i.title })).map((i: any) => i.id);
}
function serverUnderWay(items: any[], me: string, nowMin: number): string[] {
  const sorted = S.homeDay(items, DAY, ZONE, me, null);
  const w = S.whereByPlan(sorted, me, nowMin, { tripZone: ZONE, staysTonight: true, arrivalUnknown: false });
  return w.underWay ? [w.underWay.id] : [];
}

const PARTS = ["Morning ride: the river road to a village lunch", "Lunch with traditional music", "Afternoon: shuttle back from lunch, or ride on to the hotel"];

describe("a riding day from the hotel, at a rider's minutes", () => {
  it("the day is drawn in the tour's order: each part follows the meeting it is written after", () => {
    expect(sortedFor(rideDay).map((i: any) => i.title)).toEqual(rideDay.map((i) => i.title));
  });
  it("8:10 AM, running late: the meeting by the bikes is still under way, with the ride ahead", () => {
    const a = ahead(rideDay, "Quinn", hm(8, 10));
    expect(a[0]).toBe("Meet outside by the bikes");
    expect(a.slice(1, 4)).toEqual(PARTS);
    expect(homeStarted(rideDay, "Quinn", hm(8, 10))).toEqual([rideDay[1].id]);
  });
  it(`${G.FOLLOWED_HELD_MIN} minutes after it began the meeting is behind, and the ride's parts lead the day`, () => {
    expect(G.FOLLOWED_HELD_MIN).toBe(30);
    expect(ahead(rideDay, "Quinn", hm(8, 29))[0]).toBe("Meet outside by the bikes");
    expect(ahead(rideDay, "Quinn", hm(8, 30)).slice(0, 3)).toEqual(PARTS);
  });
  it("12:30 PM, at lunch: the ride, the lunch and the afternoon's choice are all still on the page", () => {
    expect(ahead(rideDay, "Rae", hm(12, 30))).toEqual([...PARTS, "Optional: shuttle from the lobby to the old fort", "Shuttle to dinner at a family home"]);
    expect(homeStarted(rideDay, "Rae", hm(12, 30))).toEqual([]);
  });
  it("4:00 PM: the next timed line has begun, and the ride is behind", () => {
    expect(ahead(rideDay, "Rae", hm(16, 0))).toEqual(["Optional: shuttle from the lobby to the old fort", "Shuttle to dinner at a family home"]);
  });
});

describe("the day the tour arrives by air, at a rider's minutes", () => {
  it("12:10 PM, at the bike fitting: the noon line is under way, the ride's parts and dinner follow", () => {
    const a = ahead(arrivalDay, "Quinn", hm(12, 10));
    expect(a[0]).toBe("Safety talk, bike fitting and route overview, then the ride");
    expect(a).toContain("Afternoon ride: the family temple to the Riverside Hotel");
    expect(homeStarted(arrivalDay, "Quinn", hm(12, 10))).toEqual([arrivalDay[1].id]);
  });
  it("3:00 PM, riding: the ride's parts lead, then the check-in and dinner", () => {
    expect(ahead(arrivalDay, "Quinn", hm(15, 0))).toEqual([
      "Morning ride: the coast road to a family temple", "Lunch at the family temple", "Afternoon ride: the family temple to the Riverside Hotel",
      "Check in · Riverside Hotel", "Dinner at your leisure at the Riverside Hotel's restaurant",
    ]);
  });
});

describe("every minute of both days, the server's line under way is the one Home marks \"Started\"", () => {
  for (const [name, items] of [["the riding day", rideDay], ["the arrival day", arrivalDay]] as const) {
    it(name, () => {
      const off: string[] = [];
      for (const me of PEOPLE) {
        for (let m = 0; m < 24 * 60; m++) {
          const home = homeStarted(items as any[], me, m).join();
          const server = serverUnderWay(items as any[], me, m).join();
          if (home !== server) off.push(`${me} ${m}: server ${server} home ${home}`);
        }
      }
      expect(off.slice(0, 5)).toEqual([]);
    });
  }
});
