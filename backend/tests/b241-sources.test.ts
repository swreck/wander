/**
 * BATCH 241, the lead's answers to section I (Dec 22 2026): the server's half. Written before the code, and run failing
 * on 97c4c07.
 *
 * J1. Sources never puts Scout's or Wander's words under Larisa's name. On a trip built from a plan, each line Scout
 *     reads carries its own words as the plan's ("The plan"), and what Wander added to a day's line (an address found
 *     online) apart, with where it was found when the plan records it. A temperature Scout gave sits under the forecast's
 *     own lines. Japan's trip is unchanged (scout-japan-unchanged.test.ts holds its context and prompt).
 * J2. A plan added in Wander comes off its day only by the person who added it or the trip's first member, on screen and
 *     through Scout alike; anyone else is told plainly who can. The What changed record stays.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { cleanFixtures, makePlan, NAMES_OF } from "./fixtures/scout-fixtures.js";

process.env.JWT_SECRET = "test-secret-b241-sources";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { buildGuideContextParts } = await import("../src/services/guide/scoutContext.js");
const answer: any = await import("../src/services/guide/answerSources.js");
const prisma = new PrismaClient();

describe("J1. a temperature Scout gave sits under the forecast's own lines", () => {
  // (moment 6's answer as the paid walk kept it; its first sentence was one cited piece)
  const FORECAST = ["Tuesday, Dec 22: Hanoi, where you sleep: 51–65°F · no rain forecast", "Wednesday, Dec 23: Hanoi, where you sleep: 58–66°F · drizzle"];
  const shown = "Hanoi today is 51 to 65°F with no rain in the forecast. Layers: long pants and a light sweater. Early morning and after dark will feel cool, so bring the jacket along.";
  it("a cited piece with a temperature gets the forecast's line first", () => {
    const pieces = [{ text: "Hanoi today is 51 to 65°F with no rain in the forecast. Layers: long pants and a light sweater.", citations: [] }];
    const s = answer.answerSources(shown, pieces, [], "December plan", [], [], FORECAST);
    expect(s.claims).toEqual([expect.objectContaining({ said: "Hanoi today is 51 to 65°F with no rain in the forecast.", sources: [{ type: "forecast", lines: [FORECAST[0]] }] })]);
    // (advice stays Scout's own words)
    expect(s.ownWords).toContain("Early morning and after dark will feel cool, so bring the jacket along.");
    expect(s.ownWords.join(" ")).not.toMatch(/51 to 65/);
  });
  it("the temperatures read from a sentence, and only a line holding them all", () => {
    expect(answer.temperaturesIn("51 to 65°F")).toEqual(["51", "65"]);
    expect(answer.temperaturesIn("a high of 66°F")).toEqual(["66"]);
    expect(answer.forecastFor("about 58 to 66°F", FORECAST)).toEqual([FORECAST[1]]);
    expect(answer.forecastFor("no number here", FORECAST)).toEqual([]);
  });
});

describe("J1. a plan trip's lines carry their own words, never her name", () => {
  let tripId = "";
  let srcs: any[] = [];
  beforeAll(async () => {
    await cleanFixtures(prisma, "sources-plan");
    const plan = await makePlan(prisma, "sources-plan");
    tripId = plan.tripId;
    // a day's line from her sheet, with the place Wander found for it (its linePlace) and where it was found
    await prisma.guideItem.create({ data: { tripId, snapshotId: plan.snapshotId, date: new Date("2026-12-20T00:00:00Z"), time: "13:00", timeZone: "Asia/Ho_Chi_Minh", kind: "tour",
      title: "Lunch at Place Q", forWhom: "Pat & Sam", place: "Place Q, 4 Made Up Street, City A", source: "Larisa's sheet", sourceRef: "plan:day:2026-12-20:line:1", sortOrder: 50 } });
    await prisma.sheetSyncConfig.create({ data: { tripId, spreadsheetId: "none", tabMappings: { planExtras: { ideas: [], facts: [], placeFound: { "plan:day:2026-12-20:line:1": "the Michelin Guide's page" } } } as any } });
    const parts = await buildGuideContextParts(tripId, { phoneZone: "Asia/Ho_Chi_Minh", now: new Date("2026-12-20T02:00:00Z") });
    srcs = [...parts.stableLines, ...parts.liveLines].map((l: any) => l.src).filter(Boolean);
  });
  afterAll(async () => {
    await cleanFixtures(prisma, "sources-plan");
  });
  it("no line is filed under a source's name with nothing of that source under it", () => {
    expect(srcs.length).toBeGreaterThan(5);
    expect(srcs.filter((s) => s.type === "guide" && !s.cells.length)).toEqual([]);
    expect(srcs.filter((s) => s.type === "plan" && !String(s.words).trim())).toEqual([]);
    expect(JSON.stringify(srcs)).not.toMatch(/Larisa/);
  });
  it("the day's line: its own words as the plan's; the address apart, with where it was found", () => {
    const line = srcs.find((s) => s.type === "plan" && /Lunch at Place Q/.test(s.words));
    expect(line).toEqual({ type: "plan", words: "Sun, Dec 20 · 1:00 PM · Lunch at Place Q\nFor Pat & Sam", added: [{ words: "Place Q, 4 Made Up Street, City A", foundAt: "the Michelin Guide's page" }] });
  });
  it("a stay, in the plan's own words", () => {
    const stay = srcs.find((s) => s.type === "plan" && /^Stay A Hotel, City A/.test(s.words));
    expect(stay?.words).toBe("Stay A Hotel, City A\nThe nights of Tue, Dec 15, Wed, Dec 16, Thu, Dec 17, Fri, Dec 18, Sat, Dec 19, Sun, Dec 20, Mon, Dec 21, Tue, Dec 22, Wed, Dec 23, Thu, Dec 24, Fri, Dec 25\nCheck-in 3:00 pm\nCheck-out 12:00 pm\n1 Made Up Street, City A");
  });
});

describe("J2. taking an added plan off its day: the person who added it and the trip's first member only", () => {
  const NAMES = ["B241First", "B241Adder", "B241Other"];
  const people: Record<string, { token: string; travelerId: string }> = {};
  let tripId = "";
  let choiceId = "";
  const auth = (who: string) => ({ Authorization: `Bearer ${people[who].token}` });
  beforeAll(async () => {
    for (const name of NAMES) {
      const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) ?? (await prisma.traveler.create({ data: { displayName: name } }));
      people[name] = { token: signToken({ code: name, displayName: name, travelerId: t.id }), travelerId: t.id };
    }
    const trip = await prisma.trip.create({ data: { name: "B241 Take Off Trip", status: "archived" } });
    tripId = trip.id;
    // (joined in this order: the first is the trip's first member)
    const city = await prisma.city.create({ data: { tripId, name: "B241 City", sequenceOrder: 1 } });
    await prisma.day.create({ data: { tripId, cityId: city.id, date: new Date("2026-12-22T00:00:00.000Z") } });
    for (const [n, name] of NAMES.entries()) await prisma.tripMember.create({ data: { tripId, travelerId: people[name].travelerId, role: n === 0 ? "planner" : "member", joinedAt: new Date(Date.UTC(2026, 10, 1 + n)) } });
    const added = await request(app).post(`/api/day-choices/${tripId}`).set(auth("B241Adder")).send({ date: "2026-12-22", time: "15:00", text: "Coffee at Place Z" });
    choiceId = added.body.id;
  });
  afterAll(async () => {
    if (tripId) {
      await prisma.changeLog.deleteMany({ where: { tripId } }).catch(() => {});
      await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
    }
    await prisma.traveler.deleteMany({ where: { displayName: { in: NAMES } } }).catch(() => {});
    await prisma.$disconnect();
  });
  it("each plan says whether this person may take it off", async () => {
    const as = async (who: string) => (await request(app).get(`/api/day-choices/${tripId}?date=2026-12-22`).set(auth(who))).body[0]?.canTakeOff;
    expect(await as("B241Adder")).toBe(true);
    expect(await as("B241First")).toBe(true);
    expect(await as("B241Other")).toBe(false);
  });
  it("anyone else is refused, in plain words, and the plan stays", async () => {
    const r = await request(app).delete(`/api/day-choices/${tripId}/${choiceId}`).set(auth("B241Other"));
    expect(r.status).toBe(403);
    expect(r.body.error).toBe("Only B241Adder, who added it, or B241First can take it off the day.");
    expect(await prisma.dayChoice.count({ where: { id: choiceId } })).toBe(1);
  });
  it("the trip's first member takes it off, and What changed records it", async () => {
    const r = await request(app).delete(`/api/day-choices/${tripId}/${choiceId}`).set(auth("B241First"));
    expect(r.status).toBe(200);
    expect(await prisma.dayChoice.count({ where: { id: choiceId } })).toBe(0);
    await new Promise((ok) => setTimeout(ok, 300));
    expect(await prisma.changeLog.count({ where: { tripId, actionType: "day_choice_removed", entityId: choiceId } })).toBe(1);
  });
  it("Scout's tool keeps the same rule (one service for both)", async () => {
    const svc: any = await import("../src/services/dayChoices.js");
    const added = await request(app).post(`/api/day-choices/${tripId}`).set(auth("B241Adder")).send({ date: "2026-12-22", text: "Tea at Place Y" });
    const refused = await svc.removeDayChoice(tripId, added.body.id, people.B241Other.travelerId);
    expect(refused).toEqual({ ok: false, status: 403, error: "Only B241Adder, who added it, or B241First can take it off the day." });
    expect((await svc.removeDayChoice(tripId, added.body.id, people.B241Adder.travelerId)).ok).toBe(true);
  });
});
