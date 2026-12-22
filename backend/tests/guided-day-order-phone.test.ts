/**
 * Two day-page follow-ups on Backroads' days (the lead, Dec 22 2026). The plan now holds Backroads' app clock times for
 * Dec 25 to Jan 1, and two things on the day page read wrong on those days:
 *  1. A check-in was drawn after an untimed dinner. Dec 30: the 11:30 shuttle, the flight, the dinner, then the check-in;
 *     Dec 26: the 12:00 tour, the dinner, then the check-in. Fixed means: an arrival's check-in with no hour is lived
 *     before that day's untimed evening line, and an untimed evening line written after the day's last timed line is
 *     drawn after the check-in. A line with no time still follows the timed line written before it (Dec 4).
 *  2. "Backroads sets the times." showed above lists that carry clock times. Fixed means: the caption shows only when
 *     the guided day has no timed line at all.
 * The days are the plan's shape; no traveler is named.
 */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const P: any = await import("../../frontend/src/lib/planTrip.ts");
const G: any = await import("../../frontend/src/lib/guideDisplay.ts");
const SRC = process.env.DAY_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const dayPage = fs.readFileSync(`${SRC}/pages/DayPage.tsx`, "utf-8");

const VN = "Asia/Ho_Chi_Minh", KH = "Asia/Phnom_Penh";
let n = 0;
const mk = (date: string, zone: string) => (kind: string, title: string, o: any = {}): any =>
  ({ id: `x${n++}`, kind, title, detail: null, time: null, endTime: null, timeZone: zone, forWhom: "Everyone", source: "Backroads' app", sortOrder: n, date: `${date}T00:00:00.000Z`, ...o });
const line = (date: string, k: number) => ({ sourceRef: `plan:day:${date}:line:${k}` });
const titles = (list: any[]) => list.map((i) => i.title);

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Backroads' app"], []); });

describe("an untimed check-in comes before the day's untimed dinner", () => {
  it("Dec 30: the 11:30 shuttle, the flight, the check-in, then dinner", () => {
    const D = "2026-12-30", d = mk(D, VN);
    const list = [
      d("meal", "Breakfast at the hotel", { time: "07:00", ...line(D, 1) }),
      d("tour", "Morning ride", { time: "08:00", ...line(D, 2) }),
      d("tour", "Temple visit", { time: "11:00", ...line(D, 3) }),
      d("travel", "Shuttle from reception to lunch", { time: "11:30", ...line(D, 4) }),
      d("travel", "Flight to Siem Reap", line(D, 5)),
      d("meal", "Dinner at Raffles, your choice of two restaurants", line(D, 6)),
      d("checkin", "Check in · Raffles Grand Hotel d'Angkor", { timeZone: KH, sourceRef: "plan:stay:siem-reap:in" }),
    ];
    expect(titles(G.sortDay(list, VN, true))).toEqual([
      "Breakfast at the hotel", "Morning ride", "Temple visit", "Shuttle from reception to lunch", "Flight to Siem Reap",
      "Check in · Raffles Grand Hotel d'Angkor", "Dinner at Raffles, your choice of two restaurants",
    ]);
  });
  it("Dec 26: the flight after 5:45, the 9:30 and 12:00 tours, the check-in, then dinner", () => {
    const D = "2026-12-26", d = mk(D, VN);
    const list = [
      d("meal", "Breakfast box", { time: "05:30", ...line(D, 1) }),
      d("tour", "Transfer to the airport", { time: "05:45", ...line(D, 2) }),
      d("travel", "Flight to Danang", line(D, 3)),
      d("tour", "Hoi An walk", { time: "09:30", ...line(D, 4) }),
      d("tour", "Lantern workshop", { time: "12:00", ...line(D, 5) }),
      d("meal", "Dinner at your leisure at the hotel restaurant", line(D, 6)),
      d("checkin", "Check in · Riverside Resort", { sourceRef: "plan:stay:hoi-an:in" }),
    ];
    expect(titles(G.sortDay(list, VN, true))).toEqual([
      "Breakfast box", "Transfer to the airport", "Flight to Danang", "Hoi An walk", "Lantern workshop",
      "Check in · Riverside Resort", "Dinner at your leisure at the hotel restaurant",
    ]);
  });
  it("Dec 4, as before: an untimed line follows the timed line written before it; one written first opens the day", () => {
    const D = "2026-12-04", d = mk(D, VN);
    const list = [
      d("plan", "Coffee by the lake", line(D, 1)),
      d("meal", "1pm Tam Vi", { time: "13:00", ...line(D, 2) }),
      d("plan", "Shopping in the Old Quarter", line(D, 3)),
      d("tour", "Water puppets", { time: "17:00", ...line(D, 4) }),
    ];
    expect(titles(G.sortDay(list, VN, true))).toEqual(["Coffee by the lake", "1pm Tam Vi", "Shopping in the Old Quarter", "Water puppets"]);
  });
  it("an untimed dinner written between two timed lines still follows the one before it", () => {
    const D = "2026-12-27", d = mk(D, VN);
    const list = [
      d("tour", "Cooking class", { time: "15:00", ...line(D, 1) }),
      d("meal", "Dinner in the market", line(D, 2)),
      d("tour", "Night boat", { time: "20:00", ...line(D, 3) }),
      d("checkin", "Check in · Riverside Resort", { sourceRef: "plan:stay:hoi-an:in" }),
    ];
    expect(titles(G.sortDay(list, VN, true))).toEqual(["Cooking class", "Dinner in the market", "Night boat", "Check in · Riverside Resort"]);
  });
});

// (Dec 22 2026, the day-order proof on every day and person: one family's Dec 30 drew its 11:59 PM free cancellation
// between the check-in and the dinner, once the dinner joined the evening)
describe("a deadline that ends with the day (from 11 PM) comes after the evening", () => {
  const D = "2026-12-30", d = mk(D, VN);
  const day = () => [
    d("travel", "Shuttle from reception to lunch", { time: "11:30", ...line(D, 4) }),
    d("travel", "Flight to Siem Reap", line(D, 5)),
    d("meal", "Dinner at Raffles, your choice of two restaurants", line(D, 6)),
    d("checkin", "Check in · Raffles Grand Hotel d'Angkor", { timeZone: KH, sourceRef: "plan:stay:siem-reap:in" }),
  ];
  it("Dec 30 with an 11:59 PM free cancellation: the check-in, the dinner, then the deadline", () => {
    const list = [...day(), d("deadline", "Free cancellation ends · Harbour Hotel", { time: "23:59", forWhom: "Family A", sourceRef: "plan:deadline:1" })];
    expect(titles(G.sortDay(list, VN, true))).toEqual([
      "Shuttle from reception to lunch", "Flight to Siem Reap", "Check in · Raffles Grand Hotel d'Angkor",
      "Dinner at Raffles, your choice of two restaurants", "Free cancellation ends · Harbour Hotel",
    ]);
  });
  it("the same when the hotel's 11:59 PM is on Tokyo's clock (9:59 PM in Vietnam)", () => {
    const list = [...day(), d("deadline", "Free cancellation ends · Harbour Hotel", { time: "23:59", timeZone: "Asia/Tokyo", forWhom: "Family A", sourceRef: "plan:deadline:1" })];
    expect(titles(G.sortDay(list, VN, true)).slice(-3)).toEqual(["Check in · Raffles Grand Hotel d'Angkor", "Dinner at Raffles, your choice of two restaurants", "Free cancellation ends · Harbour Hotel"]);
  });
  it("a deadline with no hour still comes after the timed one", () => {
    const list = [...day(), d("deadline", "Pay the guide", { forWhom: "Family A" }), d("deadline", "Free cancellation ends · Harbour Hotel", { time: "23:59", forWhom: "Family A" })];
    expect(titles(G.sortDay(list, VN, true)).slice(-3)).toEqual(["Dinner at Raffles, your choice of two restaurants", "Free cancellation ends · Harbour Hotel", "Pay the guide"]);
  });
  it("a deadline before the day's last timed line keeps its hour", () => {
    const list = [d("deadline", "Book the boat by 10", { time: "10:00", forWhom: "Family A" }), ...day()];
    expect(titles(G.sortDay(list, VN, true))[0]).toBe("Book the boat by 10");
  });
});

describe("\"Backroads sets the times.\" only on a guided day with no timed line", () => {
  const D = "2026-12-28", d = mk(D, VN);
  it("a day whose lines carry clock times: no caption", () => {
    expect(G.backroadsSetsTimes([d("tour", "Hoi An walk", { time: "09:30", ...line(D, 1) }), d("tour", "Basket boats", line(D, 2))])).toBe(false);
  });
  it("a day whose lines have no time: the caption", () => {
    expect(G.backroadsSetsTimes([d("tour", "Hoi An walk", line(D, 1)), d("tour", "Basket boats", line(D, 2))])).toBe(true);
  });
  it("a timed check-in or a row that is not a line does not count as a timed line", () => {
    expect(G.backroadsSetsTimes([d("tour", "Hoi An walk", line(D, 1)), d("checkin", "Check in · Riverside Resort", { time: "14:00", sourceRef: "plan:stay:hoi-an:in" }), d("plan", "Drinks", { time: "19:00", sourceRef: "wander:added" })])).toBe(true);
  });
  it("a day with nothing untimed but its hotel rows: no caption", () => {
    expect(G.backroadsSetsTimes([d("checkin", "Check in · Riverside Resort", { sourceRef: "plan:stay:hoi-an:in" })])).toBe(false);
  });
  it("the day page asks it, for a guided day on a plan trip", () => {
    expect(dayPage).toMatch(/const guidedNoClock = v\.plan && day\?\.dayType === "guided" && backroadsSetsTimes\(dayItems\);/);
  });
});
