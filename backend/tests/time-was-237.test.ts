/**
 * A line a new reading of the plan moved keeps the time it had (the eleven-moment walk, moment 8: Larisa moved tomorrow's
 * start, and each person who opened Wander after the change saw only the new time). The lead's ruling, Dec 21 2026:
 * - Honest: only when the reader is sure it is the same line (the same day and the same words apart from the time). A line
 *   that is new, or whose words changed too, claims nothing.
 * - Shown as the new time, then "was 5:00 PM", until that line's day is over, then it goes.
 * - A second move keeps the time the person most likely last saw: the one before the latest move.
 * The record: guide_items.time_was (nullable), written by the plan's reader (trip-data plan-lib runPlan; these parts skip
 * without that private folder; PLAN_LIB points them at an older copy, to see them fail). The items route sends it as
 * `timeWas` while the day is not over; every other line, and every sheet trip's line, has no such key.
 * Made-up plan data only (tests/fixtures/fake-plan), in the suite's own local database.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "fs";
import path from "path";
import request from "supertest";
import { fakePlan } from "./fixtures/fake-plan.js";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-time-was-237";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { default: prisma } = await import("../src/services/db.js");
const { timeWasShown } = await import("../src/services/timeMoved.js");

const LIB = process.env.PLAN_LIB || path.resolve(import.meta.dirname, "../../trip-data/session-tools/december/plan-lib.mts");
const have = fs.existsSync(LIB);
const lib: any = have ? await import(LIB) : null;
const TAG = `TIMEWAS${Date.now()}`;
const planners = [{ name: `${TAG}-Pat`, showSamples: false }, { name: `${TAG}-Sam`, showSamples: false }];
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);
let ownTripId = "";

afterAll(async () => {
  await prisma.trip.deleteMany({ where: { name: { contains: TAG } } });
  await prisma.traveler.deleteMany({ where: { displayName: { startsWith: TAG } } });
});

describe("timeWasShown: said until the line's day is over on its own clock", () => {
  const line = { date: at0("2026-12-23"), time: "17:30", timeWas: "17:00", timeZone: "Asia/Ho_Chi_Minh" };
  it("before the day and through its last minute there", () => {
    expect(timeWasShown(line, new Date("2026-12-22T20:00:00+07:00"))).toBe("17:00");
    expect(timeWasShown(line, new Date("2026-12-23T23:59:00+07:00"))).toBe("17:00");
  });
  it("gone once the day is over there, though it is still Dec 23 in California", () => {
    expect(timeWasShown(line, new Date("2026-12-24T00:01:00+07:00"))).toBeNull();
  });
  it("nothing with no record, no time, or a record equal to the time", () => {
    const now = new Date("2026-12-23T10:00:00+07:00");
    expect(timeWasShown({ ...line, timeWas: null }, now)).toBeNull();
    expect(timeWasShown({ ...line, time: null }, now)).toBeNull();
    expect(timeWasShown({ ...line, timeWas: "17:30" }, now)).toBeNull();
  });
});

describe.skipIf(!have)("the plan's reader records the time a line moved from", () => {
  const DAY = "2027-03-03";
  const planWith = (lines: string[]) => { const p = fakePlan(); p.trip.name = `A Trip ${TAG}`; p.days[2].lines = lines; (p.days[2] as any).linesFrom = "The planner's sheet"; return p; };
  const run = (lines: string[]) => lib.runPlan(prisma, planWith(lines), { mode: "test", planners, tripId: ownTripId });
  const dayLines = async () => (await prisma.guideItem.findMany({ where: { tripId: ownTripId, date: at0(DAY), sourceRef: { startsWith: `plan:day:${DAY}:line:` } }, orderBy: { sourceRef: "asc" } }))
    .map((i: any) => ({ ref: i.sourceRef.replace(`plan:day:${DAY}:`, ""), time: i.time, title: i.title, was: i.timeWas ?? null }));
  const line = async (title: string) => (await dayLines()).find((l) => l.title === title);

  beforeAll(async () => {
    for (const p of planners) await prisma.traveler.create({ data: { displayName: p.name } });
    const own = await prisma.trip.create({ data: { name: `A Trip ${TAG}`, status: "archived" } });
    ownTripId = own.id;
    await prisma.guideSnapshot.create({ data: { tripId: own.id, sourceName: "December plan", sourceKind: "wander_plan", contentHash: "x", status: "current", tabs: [], importedBy: "plan-tool" } });
    expect((await run(["9a Welcome walk, 1 hour", "5p Dinner together"])).refused).toBeFalsy();
  });

  it("a first reading claims nothing", async () => {
    expect(await line("Dinner together")).toEqual({ ref: "line:2", time: "17:00", title: "Dinner together", was: null });
  });
  it("the same line at a new time: the new time, and the time it had", async () => {
    await run(["9a Welcome walk, 1 hour", "5:30p Dinner together"]);
    expect(await line("Dinner together")).toMatchObject({ time: "17:30", was: "17:00" });
    expect(await line("Welcome walk, 1 hour")).toMatchObject({ time: "09:00", was: null });
  });
  it("a reading that leaves it as it is keeps the record, and changes nothing", async () => {
    const r = await run(["9a Welcome walk, 1 hour", "5:30p Dinner together"]);
    expect(r.text).toMatch(/\b0 changes\b/);
    expect(await line("Dinner together")).toMatchObject({ time: "17:30", was: "17:00" });
  });
  it("a second move keeps the time before the latest move", async () => {
    await run(["9a Welcome walk, 1 hour", "6p Dinner together"]);
    expect(await line("Dinner together")).toMatchObject({ time: "18:00", was: "17:30" });
  });
  it("Scout is handed the move for that line alone, while its day is not over, and never after", async () => {
    const { buildGuideContextParts } = await import("../src/services/guide/scoutContext.js");
    const handed = async (now: string) => { const p = await buildGuideContextParts(ownTripId, { now: new Date(now) }); return [...p.stableLines, ...p.liveLines].map((l: any) => String(l.text)); };
    const before = (await handed("2027-03-02T12:00:00Z")).filter((t) => t.includes("[MOVED"));
    expect(before.length).toBe(1);
    expect(before[0]).toMatch(/18:00 \[MOVED: [^\]]+\] meal: Dinner together/);
    expect(before[0]).toContain("moved this from 5:30 PM to 6:00 PM");
    expect((await handed("2027-03-04T12:00:00Z")).some((t) => t.includes("[MOVED"))).toBe(false);
  });
  it("the same words moved down by a new line before them: still the same line", async () => {
    await run(["8a Coffee", "9a Welcome walk, 1 hour", "6:30p Dinner together"]);
    expect(await line("Dinner together")).toMatchObject({ ref: "line:3", time: "18:30", was: "18:00" });
    expect(await line("Coffee")).toMatchObject({ time: "08:00", was: null });
    expect(await line("Welcome walk, 1 hour")).toMatchObject({ ref: "line:2", time: "09:00", was: null });
  });
  it("words changed too: claims nothing", async () => {
    await run(["8a Coffee", "9a Welcome walk, 1 hour", "7p Dinner together at the hotel"]);
    expect(await line("Dinner together at the hotel")).toMatchObject({ time: "19:00", was: null });
  });
  it("the words under it changed too: claims nothing", async () => {
    await run(["8a Coffee", "9a Welcome walk, 1 hour", "7p Dinner together at the hotel (bring a jacket)"]);
    await run(["8a Coffee", "9a Welcome walk, 1 hour", "7:30p Dinner together at the hotel (bring a coat)"]);
    expect(await line("Dinner together at the hotel")).toMatchObject({ time: "19:30", was: null });
  });
  it("a time taken away, or given where there was none: claims nothing", async () => {
    await run(["Coffee", "9a Welcome walk, 1 hour", "7:30p Dinner together at the hotel (bring a coat)"]);
    expect(await line("Coffee")).toMatchObject({ time: null, was: null });
    await run(["8:15a Coffee", "9a Welcome walk, 1 hour", "7:30p Dinner together at the hotel (bring a coat)"]);
    expect(await line("Coffee")).toMatchObject({ time: "08:15", was: null });
  });
  it("two lines with the same words on the day: claims nothing for either", async () => {
    await run(["8:15a Coffee", "3p Coffee", "9a Welcome walk, 1 hour"]);
    await run(["8:30a Coffee", "3:30p Coffee", "9a Welcome walk, 1 hour"]);
    expect((await dayLines()).filter((l) => l.title === "Coffee").map((l) => l.was)).toEqual([null, null]);
  });
});

describe("GET /api/guide/items/:tripId says it until the line's day is over", () => {
  let tok = "", planTrip = "", sheetTrip = "";
  async function trip(name: string, kind: string, travelerId: string, refPrefix: string) {
    const t = await prisma.trip.create({ data: { name, status: "active", startDate: at0("2026-01-01"), endDate: at0("2027-03-02"), timeZone: "Asia/Tokyo", datesKnown: true } });
    await prisma.tripMember.create({ data: { tripId: t.id, travelerId, role: "planner" } });
    const snap = await prisma.guideSnapshot.create({ data: { tripId: t.id, sourceName: "A copy", sourceKind: kind, contentHash: `${TAG}-${kind}`, status: "current", tabs: [] as any, importedBy: "test" } });
    const rows: [string, string, string | null, string][] = [["Dinner later", "17:30", "17:00", "2027-03-01"], ["Dinner long ago", "17:30", "17:00", "2026-01-01"], ["Walk", "09:00", null, "2027-03-01"]];
    for (const [n, [title, time, timeWas, date]] of rows.entries())
      await prisma.guideItem.create({ data: { tripId: t.id, snapshotId: snap.id, sortOrder: n, date: at0(date), time, timeWas, timeZone: "Asia/Tokyo", kind: "tour", title, source: "Notes", sourceRef: `${refPrefix}line-${n}` } });
    return t.id;
  }
  beforeAll(async () => {
    const pat = await prisma.traveler.create({ data: { displayName: `${TAG} Pat` } });
    tok = signToken({ code: `${TAG} Pat`, displayName: `${TAG} Pat`, travelerId: pat.id });
    planTrip = await trip(`${TAG} Plan Trip`, "wander_plan", pat.id, "plan:");
    sheetTrip = await trip(`${TAG} Sheet Trip`, "xlsx", pat.id, "Itinerary!");
  });
  it("a moved line whose day is ahead carries timeWas; one whose day is over, and a line never moved, have no key", async () => {
    const r = await request(app).get(`/api/guide/items/${planTrip}`).set("Authorization", `Bearer ${tok}`);
    expect(r.status).toBe(200);
    const by = Object.fromEntries(r.body.map((i: any) => [i.title, i]));
    expect(by["Dinner later"].timeWas).toBe("17:00");
    expect(by["Dinner later"].time).toBe("17:30");
    expect("timeWas" in by["Dinner long ago"]).toBe(false);
    expect("timeWas" in by["Walk"]).toBe(false);
  });
  it("a sheet trip's rows have no timeWas key, as before", async () => {
    const r = await request(app).get(`/api/guide/items/${sheetTrip}`).set("Authorization", `Bearer ${tok}`);
    expect(r.status).toBe(200);
    for (const i of r.body) if (i.title !== "Dinner later") expect("timeWas" in i).toBe(false);
  });
});
