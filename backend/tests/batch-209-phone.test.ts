/**
 * Batch 209 (Dec 17 2026): when to leave for the airport in Vietnam. A fresh look found that the evening before a
 * 10:30 AM flight from Hanoi no screen said when to leave: only Japan's airports were known, and a plan trip's day is
 * named for where you sleep, so "the day's city" was the wrong town. Invented flights; no network, no database.
 */
import { describe, it, expect } from "vitest";

const gd = await import("../../frontend/src/lib/guideDisplay.ts");
const item = (o: Record<string, unknown>) => ({ id: String(o.title), kind: "flight", date: "2026-12-18T00:00:00.000Z", time: null, endTime: null, timeZone: "Asia/Ho_Chi_Minh", forWhom: "Pat & Sam", detail: null, confirmation: null, sourceRef: null, ...o }) as any;
const out = item({ title: "QQ 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3", time: "10:30" });
const back = item({ title: "QQ 258 · Ho Chi Minh City (SGN), Terminal 3 → Hanoi Noi Bai (HAN), Terminal 1", time: "19:00", date: "2026-12-20T00:00:00.000Z" });
const abroad = item({ title: "QQ 10 · Hanoi Noi Bai (HAN) → Seoul Incheon (ICN)", time: "23:00" });

describe("leaveForAirport: a flight within Vietnam", () => {
  it("leaves Hanoi at 7:45 AM for a 10:30 flight, whatever the day's city is called", () => {
    for (const dayCity of ["Ho Chi Minh City", "Hanoi", null, undefined, ""]) {
      const l = gd.leaveForAirport(out, dayCity)!;
      expect(l, String(dayCity)).toBeTruthy();
      expect(l.minutes).toBe(7 * 60 + 45);
      expect(l.text).toBe("Leave for Noi Bai airport by about 7:45 AM");
      expect(l.why).toContain("about 45 min from Hanoi to Noi Bai, and 2 hours at the airport before a flight within Vietnam.");
      expect(l.why).not.toMatch(/international/);
    }
  });
  it("leaves Ho Chi Minh City at 4:15 PM for a 7:00 PM flight", () => {
    const l = gd.leaveForAirport(back, "Hanoi")!;
    expect(l.text).toBe("Leave for Tan Son Nhat airport by about 4:15 PM");
    expect(l.why).toContain("about 45 min from Ho Chi Minh City to Tan Son Nhat, and 2 hours at the airport before a flight within Vietnam.");
  });
  it("allows 2½ hours for a flight that leaves the country", () => {
    const l = gd.leaveForAirport(abroad, "Hanoi")!;
    expect(l.minutes).toBe(23 * 60 - 150 - 45);
    expect(l.why).toContain("2 hr 30 min at the airport before an international flight");
    expect(l.within).toBeUndefined();
  });
  it("says nothing for an airport it doesn't know, a landing, or a flight with no time", () => {
    expect(gd.leaveForAirport(item({ title: "QQ 5 · Danang (DAD) → Siem Reap (SAI)", time: "18:00" }), "Hoi An")).toBeNull();
    expect(gd.leaveForAirport(item({ title: "Land at Hanoi Noi Bai (HAN) · QQ 258", time: "21:10" }), "Hanoi")).toBeNull();
    expect(gd.leaveForAirport(item({ title: out.title }), "Hanoi")).toBeNull();
  });
  it("Japan is as it was: the day's city, 2½ hours", () => {
    const kix = item({ title: "United UA34 · Osaka (KIX) → San Francisco (SFO)", time: "17:00", timeZone: "Asia/Tokyo" });
    const l = gd.leaveForAirport(kix, "Kyoto")!;
    expect(l.text).toMatch(/^Leave for Kansai airport by about /);
    expect(l.why).toMatch(/from Kyoto to Kansai, and 2 hr 30 min at the airport before an international flight/);
    expect(gd.leaveForAirport(kix, null)).toBeNull();
  });
});

describe("lateLeaveWords: past the time to leave", () => {
  const l = gd.leaveForAirport(out, "Ho Chi Minh City")!;
  it("go now, while the ride still beats check-in's close (40 minutes before a flight within Vietnam)", () => {
    expect(gd.lateLeaveWords(l, out, 8 * 60 + 30)).toBe("Past the time to leave for Noi Bai — if you're not on the way, go now");
    expect(gd.lateLeaveWords(l, out, 9 * 60 + 5)).toBe("Past the time to leave for Noi Bai — if you're not on the way, go now");
  });
  it("after that, check-in may be missed, and the airline is named, never its two letters", () => {
    const vn = item({ title: "VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3", time: "10:30" });
    expect(gd.lateLeaveWords(l, vn, 9 * 60 + 10)).toBe("At this point you may miss check-in at Noi Bai (it usually closes 40 minutes before a flight within Vietnam, about 9:50 AM) — call Vietnam Airlines now");
    expect(gd.lateLeaveWords(l, out, 9 * 60 + 10)).toMatch(/— call the airline now$/);
    expect(gd.lateLeaveWords(l, item({ title: "PG908 · Hanoi Noi Bai (HAN) → Ho Chi Minh City (SGN)", time: "10:30" }), 9 * 60 + 10)).toMatch(/— call Bangkok Airways now$/);
  });
  it("an international flight keeps its hour, and a named airline its name", () => {
    const kix = item({ title: "United UA34 · Osaka (KIX) → San Francisco (SFO)", time: "17:00", timeZone: "Asia/Tokyo" });
    const k = gd.leaveForAirport(kix, "Kyoto")!;
    expect(gd.lateLeaveWords(k, kix, 16 * 60)).toBe("At this point you may miss check-in at Kansai (it usually closes an hour before an international flight, about 4:00 PM) — call United now");
  });
});

describe("tomorrowLeaveWords: the night before a flight", () => {
  const ride = item({ kind: "travel", title: "Car to airport", time: "16:00", date: "2026-12-20T00:00:00.000Z" });
  it("Wander's estimate when the plan has no ride of its own", () => {
    expect(gd.tomorrowLeaveWords(out, [out], "Pat", "2026-12-18", "Hanoi", false, true)).toBe(". Leave about 7:45 AM (Wander's estimate)");
  });
  it("the plan's own ride and its time instead, for the people it is for", () => {
    expect(gd.tomorrowLeaveWords(back, [back, ride], "Pat", "2026-12-20", "Ho Chi Minh City", false, true)).toBe(". Car to airport at 4:00 PM");
    expect(gd.tomorrowLeaveWords(back, [back, { ...ride, forWhom: "Lee" }], "Pat", "2026-12-20", "Ho Chi Minh City", false, true)).toBe(". Leave about 4:15 PM (Wander's estimate)");
    expect(gd.tomorrowLeaveWords(back, [back, { ...ride, date: "2026-12-19T00:00:00.000Z" }], "Pat", "2026-12-20", "Ho Chi Minh City", false, true)).toBe(". Leave about 4:15 PM (Wander's estimate)");
  });
  it("nothing when the plan's ride has no time, when the Guide has its own plan, or for a landing", () => {
    expect(gd.tomorrowLeaveWords(back, [back, { ...ride, time: null }], "Pat", "2026-12-20", "Ho Chi Minh City", false, true)).toBe("");
    expect(gd.tomorrowLeaveWords(back, [back], "Pat", "2026-12-20", "Ho Chi Minh City", true, true)).toBe("");
    expect(gd.tomorrowLeaveWords(item({ title: "Land at Hanoi Noi Bai (HAN) · QQ 258", time: "21:10" }), [], "Pat", "2026-12-20", "Hanoi", false, true)).toBe("");
  });
  it("a sheet trip never reads a plan's ride", () => {
    expect(gd.tomorrowLeaveWords(back, [back, ride], "Pat", "2026-12-20", "Ho Chi Minh City", false, false)).toBe(". Leave about 4:15 PM (Wander's estimate)");
  });
});

describe("checkOutBeforeWords: why to check out early", () => {
  it("names when you leave for the airport, never take-off, where Wander can say it", () => {
    expect(gd.checkOutBeforeWords(out, [], "2026-12-18", [out])).toBe("Leave for Noi Bai airport by about 7:45 AM (Wander's estimate), so check out before then");
  });
  it("keeps the flight's own time beside the plan's own way to the airport, and for an airport it has no estimate for", () => {
    const car = item({ kind: "travel", title: "Car to airport", time: null });
    expect(gd.checkOutBeforeWords(out, [], "2026-12-18", [car, out])).toMatch(/ is at 10:30 AM, so check out before then$/);
    const far = item({ title: "QQ 9 · Da Nang (DAD) → Hanoi Noi Bai (HAN)", time: "09:00" });
    expect(gd.checkOutBeforeWords(far, [], "2026-12-18", [far])).toMatch(/ is at 9:00 AM, so check out before then$/);
  });
});
