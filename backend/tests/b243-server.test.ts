/**
 * BATCH 243 on the server (the lead's brief, Wed Dec 23 2026). Written before the code and run failing on 7676cbc. Names,
 * hotels and lines are made up.
 *
 * A. The server's copy of the plan day's order (services/planUnderWay, which tells Scout where the others are) draws a
 *    check-in the plan puts before a timed line above that line, as the phone does (lib/guideDisplay sortDay), and the
 *    plan tool writes that fact from a stay's "checkInBefore": the check-in numbered just under the line it comes before;
 *    a time that is no line of that day is HELD (the tool lives in the private trip-data folder: those tests skip without
 *    it). They run against the suite's own local database, with the suite's own client.
 * I. Scout, for someone with nothing on the plan today (the reader of Batch 242's finding 8: a traveler at 9:00 AM on Dec 24
 *    was told "The plan doesn't say whether your family is on them; Larisa would know" of two lines the plan gives to three
 *    named people, and never heard that her next plan line is the next morning). Cause, found first: what Scout is given
 *    carried who each line is for ("For Ken, Larisa & Andy" in this file's made-up words), and the prompt's own rule told it to say those words. So the
 *    prompt rule changes, and RIGHT NOW now carries, worked out by Wander, that the plan has nothing for them today and
 *    their next plan line with its day, time, place and note. And the what-to-wear answer: each sentence agrees with the one
 *    before, a part of the day is named by its clock.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import prisma from "../src/services/db.js";
import { fakePlan } from "./fixtures/fake-plan.js";

// (B243_SERVER_SRC, B243_SRC and B243_PLANLIB point at the code before this batch, to see these fail there)
const SERVER_SRC = process.env.B243_SERVER_SRC || new URL("../src", import.meta.url).pathname;
const S: any = await import(`${SERVER_SRC}/services/planUnderWay.ts`);
const T: any = await import(`${SERVER_SRC}/services/planTrip.ts`);
const SRC = process.env.B243_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const chat = fs.readFileSync(`${SERVER_SRC}/routes/chat.ts`, "utf-8");

const ZONE = "Asia/Ho_Chi_Minh";
let n = 0;
const line = (date: string, o: Partial<Record<string, any>>) => ({
  id: `l${++n}`, date: `${date}T00:00:00.000Z`, time: null, endTime: null, timeZone: ZONE, kind: "plan", title: "", detail: null,
  forWhom: "Everyone", place: null, source: "The tour company's itinerary", sourceRef: null, ...o,
});

describe("A. the server's copy of the day's order", () => {
  const D = "2027-03-03";
  const day = [
    line(D, { id: "meet", kind: "meeting", time: "10:30", title: "Meet the tour leaders · The Bar, Grand Hotel", place: "The Bar, Grand Hotel, 1 Made Up Street", sourceRef: `plan:day:${D}:need:1`, sortOrder: 41 }),
    line(D, { id: "ride", kind: "tour", time: "11:30", title: "Cyclo ride", sourceRef: `plan:day:${D}:line:1`, sortOrder: 42 }),
    line(D, { id: "out", kind: "checkout", title: "Check out · Small Hotel", forWhom: "Bo & Cy", sourceRef: "plan:stay:small:out", sortOrder: 43 }),
    line(D, { id: "in", kind: "checkin", title: "Check in · Grand Hotel", sourceRef: "plan:stay:grand:in", sortOrder: 40 }),
  ];
  it("the check-in the plan puts before the 10:30 meeting comes first, as on the phone", () => {
    const server = S.homeDay(day, D, ZONE, "Bo", null).map((i: any) => i.id);
    expect(server).toEqual(["out", "in", "meet", "ride"]);
    const phone = G.sortDay(day.filter((i) => !["deadline", "stop", "weather", "block"].includes(i.kind)), ZONE, true, null).map((i: any) => i.id);
    expect(server).toEqual(phone);
  });
  it("a check-in numbered after every timed line keeps its old place", () => {
    const later = day.map((i) => (i.id === "in" ? { ...i, sortOrder: 44 } : i));
    expect(S.homeDay(later, D, ZONE, "Bo", null).map((i: any) => i.id)).toEqual(["out", "meet", "in", "ride"]);
  });
  it("the server reads each line's number from the trip", () => {
    expect(fs.readFileSync(`${SERVER_SRC}/services/planUnderWay.ts`, "utf-8")).toMatch(/sourceRef: i\.sourceRef \?\? null, sortOrder: /);
  });
});

const DIR = path.resolve(import.meta.dirname, "../../trip-data/session-tools/december");
const LIB = process.env.B243_PLANLIB || path.join(DIR, "plan-lib.mts");
const have = fs.existsSync(LIB);
const lib: any = have ? await import(LIB) : null;
const TAG = `PLANB243${Date.now()}`;
const names = { a: `${TAG}-Ken`, b: `${TAG}-Larisa` };
const planners = [{ name: names.a, showSamples: true }, { name: names.b, showSamples: false }];
let ownTripId = "";
const run = (plan: any, extra: any = {}) => lib.runPlan(prisma, plan, { mode: "test", planners, ...(ownTripId ? { tripId: ownTripId } : {}), ...extra });
const planFor = (over: (p: any) => void = () => {}) => { const p = fakePlan(); p.trip.name = `A Trip ${TAG}`; over(p); return p; };

describe.skipIf(!have)("A. the plan tool writes a stay's checkInBefore as the check-in's place in the day's order", () => {
  beforeAll(async () => {
    for (const nm of Object.values(names)) await prisma.traveler.create({ data: { displayName: nm } });
    const own = await prisma.trip.create({ data: { name: `A Trip ${TAG}`, status: "archived" } });
    ownTripId = own.id;
    await prisma.guideSnapshot.create({ data: { tripId: own.id, sourceName: "December plan", sourceKind: "wander_plan", contentHash: "x", status: "current", tabs: [], importedBy: "plan-tool" } });
  });
  afterAll(async () => {
    await prisma.trip.deleteMany({ where: { name: { contains: TAG } } });
    await prisma.traveler.deleteMany({ where: { displayName: { startsWith: TAG } } });
  });
  const dayRows = async () => (await prisma.guideItem.findMany({ where: { tripId: ownTripId, date: new Date("2027-03-03T00:00:00Z") }, orderBy: { sortOrder: "asc" } })).map((i) => [i.kind, i.time, i.title]);

  it("without it, the check-in is numbered after the day's timed lines, as before", async () => {
    const r = await run(planFor());
    expect(r.refused).toBeFalsy();
    const rows = await dayRows();
    const at = (k: string) => rows.findIndex((x) => x[0] === k);
    expect(at("checkin")).toBeGreaterThan(at("meeting"));
  });
  it("with it, the check-in is numbered directly before the meeting at that time; its own time stays empty", async () => {
    const r = await run(planFor((p) => { p.stays[1].checkInBefore = "9:00 am"; }));
    expect(r.refused).toBeFalsy();
    const rows = await dayRows();
    const ci = rows.findIndex((x) => x[0] === "checkin");
    expect(rows[ci + 1][0]).toBe("meeting");
    expect(rows[ci][1]).toBeNull();
    expect(r.text).not.toMatch(/checkInBefore.*HELD/);
  });
  it("a time that is no timed line of the check-in day is HELD, and the check-in keeps its old place", async () => {
    const r = await run(planFor((p) => { p.stays[1].checkInBefore = "11:00 am"; }), { mode: "find" });
    expect(r.text).toMatch(/stay stay-b checkInBefore "11:00 am": HELD, no timed line of 2027-03-03 at 11:00/);
    const r2 = await run(planFor((p) => { p.stays[1].checkInBefore = "soon"; }), { mode: "find" });
    expect(r2.text).toMatch(/stay stay-b checkInBefore "soon": HELD, it is not a clock time/);
  });
});

describe("I. someone with nothing on the plan today", () => {
  const D = "2027-03-03", NEXT = "2027-03-04";
  const items = [
    line(D, { id: "lunch", kind: "meal", time: "13:00", title: "Lunch at a noodle house", forWhom: "Bo, Cy & Di", place: "4 Made Up Lane", sourceRef: `plan:day:${D}:line:1`, sortOrder: 1 }),
    line(D, { id: "shop", title: "Shopping night", forWhom: "Bo, Cy & Di", sourceRef: `plan:day:${D}:line:2`, sortOrder: 2 }),
    line(NEXT, { id: "out", kind: "checkout", title: "Check out · Small Hotel", forWhom: "Ed & Flo", sourceRef: "plan:stay:small:out", sortOrder: 4 }),
    line(NEXT, { id: "in", kind: "checkin", title: "Check in · Grand Hotel", sourceRef: "plan:stay:grand:in", sortOrder: 5 }),
    line(NEXT, { id: "meet", kind: "meeting", time: "10:30", title: "Meet the tour leaders · The Bar, Grand Hotel", place: "The Bar, Grand Hotel, 1 Made Up Street", detail: "Check in at the hotel and drop your luggage before this.", sourceRef: `plan:day:${NEXT}:need:1`, sortOrder: 6 }),
    line(NEXT, { id: "ride", kind: "tour", time: "11:30", title: "Cyclo ride", sourceRef: `plan:day:${NEXT}:line:1`, sortOrder: 7 }),
  ];
  it("says the plan has nothing today for them, then their next plan line with its day, time, place and note", () => {
    const w = S.askerTodayWords?.(items, "Ed", D, ZONE, { from: "2027-03-01", to: "2027-03-05" });
    expect(w).toMatch(/nothing/i);
    expect(w).toContain("Thu, Mar 4");
    // (nothing on the plan is called a line to a person: Batch 241 round four)
    expect(w).not.toMatch(/plan line|later line/);
    expect(w).toContain("10:30 AM");
    expect(w).toContain("Meet the tour leaders · The Bar, Grand Hotel");
    expect(w).toContain("The Bar, Grand Hotel, 1 Made Up Street");
    expect(w).toContain("Check in at the hotel and drop your luggage before this.");
    // (who today's lines are for is the plan's fact, said as it is)
    expect(w).toContain("Bo, Cy & Di");
  });
  it("someone with a line today gets nothing added; nor someone whose days end today", () => {
    expect(S.askerTodayWords?.(items, "Bo", D, ZONE, { from: "2027-03-01", to: "2027-03-05" })).toBe("");
    expect(S.askerTodayWords?.(items, "Ed", D, ZONE, { from: "2027-03-01", to: D })).toMatch(/nothing/i);
    expect(S.askerTodayWords?.(items, "Ed", D, ZONE, { from: "2027-03-01", to: D })).not.toContain("Thu, Mar 4");
  });
  it("RIGHT NOW carries it, for the person asking (never for someone following from home)", () => {
    expect(chat).toContain("planAskerTodayLine(");
    expect(chat).toMatch(/following \? "" : await planAskerTodayLine\(/);
  });
  it("the prompt never sends them to Larisa for whom a line is for, and gives the next plan line", () => {
    const block: string = T.PLAN_BLOCK;
    expect(block).not.toContain("The plan doesn't say whether your family is on them; Larisa would know.");
    expect(block).not.toContain("Where the plan names\n  nobody of the asker's family for a line: \"The plan doesn't say whether your family is on it; Larisa would know\"");
    expect(block).toMatch(/their next plan as RIGHT NOW gives it/);
    expect(block).not.toMatch(/next plan line/);
    expect(block).toMatch(/Larisa would know" only for what the plan leaves open/);
  });
  it("the what-to-wear answer: each sentence agrees with the one before; a part of the day by its clock", () => {
    const block: string = T.PLAN_BLOCK;
    expect(block).toMatch(/"What should I wear\?"/);
    expect(block).toMatch(/never ends on a sentence\s+that takes back/);
    expect(block).toMatch(/evening from 5:00 PM/);
  });
});
