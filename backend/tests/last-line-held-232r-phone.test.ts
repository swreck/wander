/**
 * Batch 232r round two, the fresh reader at 7:05 PM: Ken was on the 6:00 PM food tour and the new Home read "Nothing
 * more on the plan for you today." Fixed means (the lead's ruling): the person's last timed line of the day stays on
 * Home, marked "Started", for three hours from its start; every other begun line keeps its one hour. The lead's second
 * ruling: the day page and Home use one shared rule, so they cannot disagree (day-page-last-line-232r has the day page's
 * folds against 5535c39). Made-up people ("Kai") and made-up lines.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const P: any = await import(`${SRC}/lib/planTrip.ts`);
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const H: any = await import(`${SRC}/lib/homeFirst.ts`);

const VN = "Asia/Ho_Chi_Minh";
let n = 0;
const mk = (kind: string, title: string, o: any = {}): any =>
  ({ id: `x${n++}`, kind, title, detail: null, time: null, endTime: null, timeZone: VN, forWhom: "Kai", source: "Larisa's sheet", sortOrder: n, date: "2026-12-21T00:00:00.000Z", ...o });
const at = (h: number, m = 0) => h * 60 + m;
const morning = mk("plan", "Morning: the market and the silk street");
const cooking = mk("tour", "Cooking class", { time: "16:00" });
const tour = mk("tour", "Food tour and train station", { time: "18:00" });
const day = () => G.sortDay([morning, cooking, tour], VN, true, "Kai");
const HOME = () => ({ tripZone: VN, staysTonight: true });
const DAY_PAGE = { tripZone: VN, staysTonight: true };

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's sheet"], []); });

describe("the day's last timed line on the new Home", () => {
  it("three hours", () => expect(H.LAST_LINE_HELD_MIN).toBe(180));
  it("at 7:05 PM the 6:00 PM food tour is still Ken's line under way, and Home says it as started", () => {
    expect(G.doneThrough(day(), "Kai", at(19, 5), HOME()).has(tour.id)).toBe(false);
    expect(G.todayInOrder(day(), "Kai", at(19, 5), HOME()).nextTimed?.id).toBe(tour.id);
    expect(H.startedLine({ passed: true, endTime: null, kind: tour.kind, title: tour.title })).toBe(true);
  });
  it("at 8:59 PM still there; at 9:00 PM, three hours on, behind him", () => {
    expect(G.doneThrough(day(), "Kai", at(20, 59), HOME()).has(tour.id)).toBe(false);
    expect(G.doneThrough(day(), "Kai", at(21, 0), HOME()).has(tour.id)).toBe(true);
  });
  it("every other begun line keeps its hour: the 4:00 PM class is behind him at 5:00 PM", () => {
    expect(G.doneThrough(day(), "Kai", at(16, 59), HOME()).has(cooking.id)).toBe(false);
    expect(G.doneThrough(day(), "Kai", at(17, 0), HOME()).has(cooking.id)).toBe(true);
  });
  it("the day page and every Home ask the one rule with the same words, so they cannot disagree", () => {
    expect(G.LAST_LINE_HELD_MIN).toBe(180);
    expect(G.doneThrough(day(), "Kai", at(19, 5), DAY_PAGE).has(tour.id)).toBe(false);
    const g = read("components/TripGlance.tsx"), dp = read("pages/DayPage.tsx");
    expect(g).toMatch(/doneThrough\(todays, me, tripNow, \{ tripZone: tz, staysTonight, arrivalUnknown \}\)/);
    expect(g).toMatch(/todayInOrder\(todays, me, tripNow, \{ tripZone: tz, staysTonight, arrivalUnknown \}\)/);
    expect(dp).toMatch(/doneThrough\(dayItems, me, tripNow, \{ tripZone, staysTonight, arrivalUnknown \}\)/);
    expect(dp).toMatch(/todayInOrder\(dayItems, me, tripNow, \{ tripZone, staysTonight, arrivalUnknown \}\)/);
    // (no caller may ask for a different hold: the option is gone)
    for (const f of ["lib/guideDisplay.ts", "components/TripGlance.tsx", "pages/DayPage.tsx", "lib/homeFirst.ts"]) expect(read(f), f).not.toMatch(/lastHeldMin/);
  });
});
