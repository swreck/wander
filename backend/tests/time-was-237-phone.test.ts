/**
 * A line a new reading of the plan moved says what it was on a phone that never held the old time (the eleven-moment
 * walk, moment 8: Larisa moved tomorrow's start; Ken, a traveler and a planner each opened Wander after the change and saw
 * only the new time). The plan's reader records the time it moved from (guide_items.time_was) and the items route sends it
 * as `timeWas` until the line's day is over; the phone's movedFrom (lib/guideData), which the day page and Home already use
 * for "was 5:00 PM" beside the time, now reads it when the phone has no record of its own. What this phone saw itself
 * still comes first. Pure: lib/guideData read straight from frontend/src with storage and window as stand-ins.
 * B232Q_SRC points it at an older frontend/src, to see it fail.
 */
import { describe, it, expect, vi } from "vitest";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
(globalThis as any).window = new EventTarget();
(globalThis as any).document = Object.assign(new EventTarget(), { visibilityState: "visible" });
vi.stubGlobal("navigator", { onLine: true });
const GD: any = await import(`${SRC}/lib/guideData.ts`);

const ZONE = "Asia/Ho_Chi_Minh";
// the foodie tour on Wed Dec 23, moved by the plan from 5:00 PM to 5:30 PM
const tour = (over: Record<string, unknown> = {}) => ({ id: "tour", date: "2026-12-23T00:00:00.000Z", time: "17:30", timeWas: "17:00", timeZone: ZONE, title: "Foodie tour", forWhom: "Everyone", kind: "tour", ...over });
const at = (iso: string) => Date.parse(iso);

describe("the plan reader's own record of a moved time, on a phone that never held the old one", () => {
  it("the day before and on the day itself, to its last minute on the line's clock: \"was 5:00 PM\"", () => {
    expect(GD.movedFrom("trip-a", tour(), at("2026-12-22T20:00:00+07:00"))).toBe("17:00");
    expect(GD.movedFrom("trip-a", tour(), at("2026-12-23T10:00:00+07:00"))).toBe("17:00");
    expect(GD.movedFrom("trip-a", tour(), at("2026-12-23T23:59:00+07:00"))).toBe("17:00");
  });
  it("once the line's day is over on its own clock, it goes (though it is still Dec 23 in California)", () => {
    expect(GD.movedFrom("trip-a", tour(), at("2026-12-24T00:01:00+07:00"))).toBeNull();
    expect(GD.movedFrom("trip-a", tour(), at("2026-12-26T09:00:00+07:00"))).toBeNull();
  });
  it("claims nothing with no record, no time, or a record equal to the time", () => {
    const now = at("2026-12-23T10:00:00+07:00");
    expect(GD.movedFrom("trip-a", tour({ timeWas: undefined }), now)).toBeNull();
    expect(GD.movedFrom("trip-a", tour({ time: null }), now)).toBeNull();
    expect(GD.movedFrom("trip-a", tour({ timeWas: "17:30" }), now)).toBeNull();
  });
  it("what this phone saw itself comes first (it held 4:30 PM; the plan's record says 5:00 PM)", () => {
    const now = at("2026-12-23T10:00:00+07:00");
    GD.noteMovedLines("trip-b", [tour({ time: "16:30", timeWas: undefined })], [tour()], now - 60_000);
    expect(GD.movedFrom("trip-b", tour(), now)).toBe("16:30");
  });
});

// Home (the lead, Batch 237): "was 5:00 PM" right beside the time on today's rows and on Tomorrow's rows. HomeFirst's
// LineRow already draws a row's `was` beside its time (232q, home-236-round-two-phone); today's rows carry it from
// TripGlance's lineOf. Tomorrow's rows, as TripGlance builds them, must carry it too.
const fs = await import("node:fs");
const glance = fs.readFileSync(`${SRC}/components/TripGlance.tsx`, "utf8");
const tomorrowOwn = glance.slice(glance.indexOf("const tomorrowOwn = "), glance.indexOf("const tomorrowGrp = "));
const tomorrowFirst = glance.slice(glance.indexOf("const tomorrowFirst = "), glance.indexOf("No line in the Guide for tomorrow"));
describe("Home's Tomorrow rows say what a moved time was", () => {
  it("tomorrow's own lines and the plan's timed lines carry it", () => {
    // (and each its kind, which tomorrow's preview chooses its rows by: Batch 244 round two)
    expect(tomorrowOwn).toMatch(/mine: true, was: wasOf\(i\)(, kind: i\.kind)? \}/);
    expect(tomorrowOwn).toMatch(/mine: true, was: wasOf\(b\)(, kind: b\.kind)? \}/);
  });
  it("the one Tomorrow row at other hours carries it when that row is a plan line or the day's first appointment", () => {
    expect(tomorrowFirst).toMatch(/was: wasOf\(tomorrowPlanFirst!\)/);
    expect(tomorrowFirst).toMatch(/was: wasOf\(tomorrowLead\)/);
  });
});
