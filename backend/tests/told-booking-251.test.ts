/**
 * Batch 251 (Dec 25 2026): a booking a traveler tells Scout goes on its day for everyone, as added by them.
 * Ken (Dec 17 2026): "I think if a user specifically describes their plan, it should be allowed." · "Yes on a person
 * adding own info. Telling scout is a yes." What was agreed: what a traveler tells Scout about their own plans goes on
 * the plan for everyone, marked as from them; where it differs from the plan the organizers see both; Scout never
 * changes the plan's lines; Scout reads it back and saves on their yes.
 *
 * Each test starts from a traveler's own words (trip-data notes, S1 to S8). The read-back and the yes are Scout's (the
 * prompt, held below; the paid exam checks the answers). Here: what the tools do once Scout calls them. A plan trip made
 * the way plan-s1.test.ts makes one; invented people only (Quinn, Rae, Kai; Ken and Larisa as the organizers). No paid call.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

// (every notice is recorded here and none is sent: the test database is a copy of production)
vi.mock("../src/services/push.js", async (orig) => {
  const real: any = await orig();
  return { ...real, sendToPhones: vi.fn(async () => 1) };
});
// (the message to Ken, made to fail on demand: a failed send never fails the save)
const fail = vi.hoisted(() => ({ mode: null as null | "throw" | "error" }));
vi.mock("../src/services/tellKen.js", async (orig) => {
  const real: any = await orig();
  return { ...real, tellKen: vi.fn(async (i: any) => {
    if (fail.mode === "throw") throw new Error("the database went away");
    if (fail.mode === "error") return { error: "This trip has no organizer to send it to." };
    return real.tellKen(i);
  }) };
});

process.env.JWT_SECRET = "test-secret-told-booking-251";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { executeTool, NOT_IN_THE_PLAN, scoutTools } = await import("../src/routes/chat.js");
const { PLAN_BLOCK, planTools } = await import("../src/services/planTrip.js");
const { buildGuideContextParts } = await import("../src/services/guide/scoutContext.js");
const { tellKenList } = await import("../src/services/tellKen.js");
const prisma = new PrismaClient();

const TAG = `tb251-${Date.now()}`;
const ids = { travelers: [] as string[], trips: [] as string[] };
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);

const person = async (who: string) => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${who}` } });
  ids.travelers.push(t.id);
  return { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
};
type Person = Awaited<ReturnType<typeof person>>;
const as = (p: Person) => ({ code: p.name, displayName: p.name, travelerId: p.id });
const run = async (tool: string, input: any, p: Person): Promise<any> => (await executeTool(tool, input, as(p))).result;

// The words the plan gives, exactly (its example's traveler is made up here: Quinn)
const QUINN_FLIGHT = "Quinn's flight: ZIPAIR ZG 26, Tokyo Narita to San Francisco. Leaves 9:25 PM, lands 1:50 PM.";
const BOOKING_SAY = "One short line: where it is ('On Jan 8 for everyone, as from you.'). It is on the day, not in the plan. If kenHasBoth: add that Ken has both. If they gave the airline's or hotel's own confirmation and its ticket is not in their papers yet: keep it now (save_travel_document, type ticket, one per person named, isPrivate true) and say it is in their papers.";
const NEW_REFUSAL = "Nothing was added by this tool, and no screen changed: on this trip the plan's own days, flights and hotels come only from the plan Larisa and Ken keep. Never say it is in the plan. A booking the person gave you has one way onto the days: read it back in one sentence, ask if it is right, and on their yes use add_same_day_plan with booking set. It then shows on that day for everyone as added by them, beside the plan's lines and never in place of them. When they gave a confirmation, also keep each traveler's own ticket in their papers (save_travel_document, type ticket, one per person named, isPrivate true). Say exactly which of these you did, and nothing you did not.";
const TOOL_SENTENCE = " A booking someone gives you (a flight, a hotel, a tour they booked) also goes here, with booking set, only after you read it back and they said yes. Its words open with whose it is and never hold a confirmation code, a ticket number, a price or a card.";
const PLAN_LINES = [
  `- A booking someone tells you (a flight, a hotel, a tour they booked; in words, a photo, a PDF or an email's words) goes on its day for everyone as added by them. First read it back in one sentence with the day, the times and the places, and ask if it is right. Save nothing until they say yes. On their yes: add_same_day_plan with booking set, the date it leaves or begins as that place's own date, the time as the ticket gives it, and words that open with whose it is ("${QUINN_FLIGHT}"). A landing on another date says its date. Never a confirmation code, a ticket number, a price or a card in those words. Then say where it is in a few words ("On Jan 8 for everyone, as from you."). It is on the day, never "in the plan": the plan's own lines stay as they are.`,
  "- When DAY BY DAY already has that booking and what they tell you differs (another time, flight number, hotel or day): say both in the read-back, in one sentence, and pass the plan's line word for word in differsFromPlan. Both stay on the day and Ken is sent both. Never choose between them and never say which is right.",
  "- Asked about someone's flight, hotel or plans: lines marked ADDED IN WANDER count. Give them and say who added them. Never say the plan has nothing for someone before reading those lines.",
  "- When what they gave is the airline's or hotel's own confirmation (a photo, a PDF or its words): on that same yes also keep each traveler's own ticket in their papers (save_travel_document, type ticket, one per person named, isPrivate true), and say it is in their papers. The confirmation code lives there, never on the day.",
];

let ken: Person, larisa: Person, quinn: Person, rae: Person, kai: Person;
let planTrip = "", guideTrip = "", planFlightId = "";
const PLAN_FLIGHT_WORDS = "Fri, Jan 8 · 8:00 PM · Fly Tokyo Narita to San Francisco · ZIPAIR ZG 24\nFor Quinn & Rae";

beforeAll(async () => {
  ken = await person("Ken"); larisa = await person("Larisa"); quinn = await person("Quinn"); rae = await person("Rae"); kai = await person("Kai");
  const t = await prisma.trip.create({ data: { name: `${TAG} plan trip`, status: "active", startDate: at0("2027-01-06"), endDate: at0("2027-01-09"), timeZone: "Asia/Tokyo" } });
  planTrip = t.id; ids.trips.push(t.id);
  // (Ken first: the trip's organizer, the one tell_ken's messages go to)
  for (const [i, p] of [ken, larisa, quinn, rae, kai].entries()) {
    await prisma.tripMember.create({ data: { tripId: planTrip, travelerId: p.id, role: i < 2 ? "planner" : "traveler", joinedAt: new Date(Date.now() - (10 - i) * 60_000) } });
  }
  const city = await prisma.city.create({ data: { tripId: planTrip, name: "Tokyo", country: "Japan", timeZone: "Asia/Tokyo", sequenceOrder: 0, planKey: "tokyo" } });
  for (const d of ["2027-01-07", "2027-01-08"]) await prisma.day.create({ data: { tripId: planTrip, cityId: city.id, date: at0(d) } });
  const snap = await prisma.guideSnapshot.create({ data: { tripId: planTrip, sourceName: "A plan", sourceKind: "wander_plan", contentHash: `${TAG}-plan`, status: "current", tabs: [] as any, importedBy: "test" } });
  // (the plan's own line for Quinn's family's flight home: another number, another time)
  planFlightId = (await prisma.guideItem.create({ data: { tripId: planTrip, snapshotId: snap.id, date: at0("2027-01-08"), time: "20:00", kind: "flight", title: "Fly Tokyo Narita to San Francisco · ZIPAIR ZG 24", forWhom: "Quinn & Rae", source: "Larisa's notes", sourceRef: "plan:day:2027-01-08:line:1", sortOrder: 0 } })).id;

  const g = await prisma.trip.create({ data: { name: `${TAG} guide trip`, status: "active", startDate: at0("2027-01-06"), endDate: at0("2027-01-09") } });
  guideTrip = g.id; ids.trips.push(g.id);
  await prisma.tripMember.create({ data: { tripId: guideTrip, travelerId: ken.id, role: "planner", joinedAt: new Date(Date.now() - 20 * 60_000) } });
  await prisma.tripMember.create({ data: { tripId: guideTrip, travelerId: quinn.id, role: "traveler" } });
  const gc = await prisma.city.create({ data: { tripId: guideTrip, name: "Kyoto", sequenceOrder: 0 } });
  await prisma.day.create({ data: { tripId: guideTrip, cityId: gc.id, date: at0("2027-01-08") } });
  await prisma.guideSnapshot.create({ data: { tripId: guideTrip, sourceName: "A Guide.xlsx", sourceKind: "xlsx", contentHash: `${TAG}-guide`, status: "current", tabs: [] as any, importedBy: "test" } });
});
afterAll(async () => {
  vi.restoreAllMocks();
  await prisma.tellKen.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.dayChoice.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.changeLog.deleteMany({ where: { tripId: { in: ids.trips } } }).catch(() => {});
  await prisma.accommodation.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.routeSegment.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.day.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.guideItem.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.guideSnapshot.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.city.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.tripMember.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.trip.deleteMany({ where: { id: { in: ids.trips } } });
  await prisma.traveler.deleteMany({ where: { id: { in: ids.travelers } } });
  await prisma.$disconnect();
});

const messagesToKen = () => prisma.tellKen.findMany({ where: { tripId: planTrip }, orderBy: { createdAt: "asc" } });

describe("S1: Quinn: \"My flight home is ZIPAIR ZG 26 on Jan 8…\", then \"yes\"", () => {
  it("saved on Jan 8, for everyone, as added by Quinn; Scout is told to say where it is in a few words", async () => {
    const r = await run("add_same_day_plan", { tripId: planTrip, date: "2027-01-08", time: "21:25", text: QUINN_FLIGHT, booking: "flight" }, quinn);
    expect(r.saved).toBe(true);
    expect(r.choice).toMatchObject({ date: "2027-01-08", time: "21:25", text: QUINN_FLIGHT, addedBy: quinn.name });
    expect(r.whoSees).toBe("everyone on the trip");
    expect(r.say).toBe(BOOKING_SAY);
    // (nothing differs from the plan: nothing to send, and nothing said of it)
    expect(r.kenHasBoth).toBeUndefined();
    expect(await messagesToKen()).toHaveLength(0);
  });

  it("Rae's day page for Jan 8 has it, with Quinn as the one who added it", async () => {
    const res = await request(app).get(`/api/day-choices/${planTrip}?date=2027-01-08`).set({ Authorization: `Bearer ${rae.tok}` });
    expect(res.status).toBe(200);
    expect(res.body.find((c: any) => c.text === QUINN_FLIGHT)).toMatchObject({ time: "21:25", addedBy: quinn.name, date: "2027-01-08" });
  });

  it("S2: Scout's DAY BY DAY, for anyone who asks, holds it as ADDED IN WANDER by Quinn, beside the plan's own line", async () => {
    const { stable } = await buildGuideContextParts(planTrip, { now: new Date("2027-01-07T03:00:00Z") });
    expect(stable).toContain(`21:25 ADDED IN WANDER by ${quinn.name} (not in the plan): ${QUINN_FLIGHT}`);
    expect(stable).toContain("Fly Tokyo Narita to San Francisco · ZIPAIR ZG 24");
  });
});

describe("S3: what Quinn says differs from the plan's own line for the same flight", () => {
  const theirs = "Quinn's flight: ZIPAIR ZG 26, Tokyo Narita to San Francisco. Leaves 9:30 PM, lands 1:55 PM.";
  it("both stay: the plan's line untouched, Quinn's beside it, and Ken is sent both word for word", async () => {
    const before = await prisma.guideItem.findUniqueOrThrow({ where: { id: planFlightId } });
    const r = await run("add_same_day_plan", { tripId: planTrip, date: "2027-01-08", time: "21:30", text: theirs, booking: "flight", differsFromPlan: PLAN_FLIGHT_WORDS }, quinn);
    expect(r.saved).toBe(true);
    expect(r.kenHasBoth).toBe(true);
    expect(r.say).toBe(BOOKING_SAY);
    expect(await prisma.guideItem.findUniqueOrThrow({ where: { id: planFlightId } })).toEqual(before);
    expect((await prisma.dayChoice.findMany({ where: { tripId: planTrip, text: theirs } })).map((c) => [c.date, c.time])).toEqual([["2027-01-08", "21:30"]]);
    const sent = await messagesToKen();
    expect(sent).toHaveLength(1);
    expect(sent[0].words).toBe(`${quinn.name} told Scout: "${theirs}" (Fri, Jan 8, 9:30 PM). The plan has: "${PLAN_FLIGHT_WORDS}".`);
    expect([sent[0].travelerId, sent[0].authorName, sent[0].screen, sent[0].imageType]).toEqual([quinn.id, quinn.name, null, null]);
    // (it reaches Ken, the trip's organizer, and no one else)
    expect((await tellKenList(planTrip, ken.id))?.map((m) => m.words)).toEqual([sent[0].words]);
    expect(await tellKenList(planTrip, larisa.id)).toBeNull();
  });

  it("no time given: the message says the day alone", async () => {
    const stay = "Kai's hotel: Hotel Alpha, Jan 8 to Jan 9.";
    const r = await run("add_same_day_plan", { tripId: planTrip, date: "2027-01-08", text: stay, booking: "stay", differsFromPlan: "Check in · Hotel Beta" }, kai);
    expect(r.kenHasBoth).toBe(true);
    expect((await messagesToKen()).at(-1)!.words).toBe(`${kai.name} told Scout: "${stay}" (Fri, Jan 8). The plan has: "Check in · Hotel Beta".`);
  });

  it("the send to Ken fails (it throws, or it refuses): the line is still saved, and kenHasBoth is false", async () => {
    for (const mode of ["throw", "error"] as const) {
      const text = `Rae's flight: ZIPAIR ZG 28, Tokyo Narita to San Francisco. Leaves 10:00 PM, lands 2:20 PM. (${mode})`;
      const sentBefore = (await messagesToKen()).length;
      fail.mode = mode;
      let r: any;
      try { r = await run("add_same_day_plan", { tripId: planTrip, date: "2027-01-08", time: "22:00", text, booking: "flight", differsFromPlan: PLAN_FLIGHT_WORDS }, rae); }
      finally { fail.mode = null; }
      expect(r.error, mode).toBeUndefined();
      expect(r.saved, mode).toBe(true);
      expect(r.kenHasBoth, mode).toBe(false);
      expect(r.say, mode).toContain("Ken was NOT sent the difference");
      expect(await prisma.dayChoice.count({ where: { tripId: planTrip, text } }), mode).toBe(1);
      expect((await messagesToKen()).length, mode).toBe(sentBefore);
    }
  });

  it("a trip that isn't a plan: nothing is sent to Ken, and nothing is said of it", async () => {
    const r = await run("add_same_day_plan", { tripId: guideTrip, date: "2027-01-08", time: "21:25", text: QUINN_FLIGHT, booking: "flight", differsFromPlan: "Something else" }, quinn);
    expect(r.saved).toBe(true);
    expect(r.kenHasBoth).toBeUndefined();
    expect(await prisma.tellKen.count({ where: { tripId: guideTrip } })).toBe(0);
  });
});

describe("S6 and the refusal: \"change our flight to 9:25\" still writes nothing to the plan", () => {
  it("add_route_segment and add_accommodation on a plan trip write nothing, and their answer is the new refusal", async () => {
    expect(NOT_IN_THE_PLAN).toBe(NEW_REFUSAL);
    const flight: any = await run("add_route_segment", { tripId: planTrip, originCity: "Tokyo", destinationCity: "San Francisco", transportMode: "flight", departureDate: "2027-01-08", serviceNumber: "ZG 26", departureTime: "21:25", arrivalTime: "13:50" }, quinn);
    expect(flight.error).toBe(NEW_REFUSAL);
    expect(await prisma.routeSegment.count({ where: { tripId: planTrip } })).toBe(0);
    const stay: any = await run("add_accommodation", { tripId: planTrip, cityId: "any", name: "Hotel Alpha" }, quinn);
    expect(stay.error).toBe(NEW_REFUSAL);
    expect(await prisma.accommodation.count({ where: { tripId: planTrip } })).toBe(0);
  });
});

describe("S8: \"we're going to the night market at 8\" is as it was", () => {
  it("no booking, no differsFromPlan: the same result, key for key, and nothing sent", async () => {
    const sentBefore = (await messagesToKen()).length;
    const out = await executeTool("add_same_day_plan", { tripId: planTrip, date: "2027-01-07", time: "20:00", text: "Quinn & Rae: night market" }, as(quinn));
    const r: any = out.result;
    expect(Object.keys(r)).toEqual(["saved", "choice", "whoSees", "guideChanged"]);
    expect([r.saved, r.whoSees, r.guideChanged]).toEqual([true, "everyone on the trip", false]);
    expect((out as any).actionDescription).toBe("On Thu, Jan 7: Quinn & Rae: night market");
    expect((await messagesToKen()).length).toBe(sentBefore);
  });

  it("a booking word it doesn't know, or differsFromPlan with no words: as a plain plan", async () => {
    const r1: any = await run("add_same_day_plan", { tripId: planTrip, date: "2027-01-07", time: "19:00", text: "Kai: dinner", booking: "banana" }, kai);
    expect(Object.keys(r1)).toEqual(["saved", "choice", "whoSees", "guideChanged"]);
    const sentBefore = (await messagesToKen()).length;
    const r2: any = await run("add_same_day_plan", { tripId: planTrip, date: "2027-01-07", time: "18:00", text: "Kai: drinks", differsFromPlan: "   " }, kai);
    expect(Object.keys(r2)).toEqual(["saved", "choice", "whoSees", "guideChanged"]);
    expect((await messagesToKen()).length).toBe(sentBefore);
    // (a day that isn't the trip's: the same error as before, and nothing sent)
    const r3: any = await run("add_same_day_plan", { tripId: planTrip, date: "2027-02-01", text: "Kai's flight: X", booking: "flight", differsFromPlan: "Something" }, kai);
    expect(r3.error).toBe("That day isn't part of this trip.");
    expect((await messagesToKen()).length).toBe(sentBefore);
  });
});

describe("what Scout is told", () => {
  const flat = PLAN_BLOCK.replace(/\n  /g, " ");
  it("PLAN_BLOCK holds the three lines, word for word, and the old way is gone", () => {
    for (const l of PLAN_LINES) expect(flat).toContain(l);
    expect(NOT_IN_THE_PLAN).not.toMatch(/once the plan does|can't add to it from here|tell_ken/);
  });
  it("a plan trip's add_same_day_plan takes booking and differsFromPlan, and its description holds the new sentence", () => {
    const shared: any = scoutTools.find((t: any) => t.name === "add_same_day_plan");
    const mine: any = planTools(scoutTools as any[]).find((t: any) => t.name === "add_same_day_plan");
    expect(mine.description).toBe(`${shared.description}${TOOL_SENTENCE}`);
    expect(mine.input_schema.properties.booking.enum).toEqual(["flight", "stay", "other"]);
    expect(mine.input_schema.properties.differsFromPlan.type).toBe("string");
    expect(mine.input_schema.required).toEqual(["tripId", "date", "text"]);
    // (Japan's tools stay as they were: the shared one is not changed)
    expect(shared.input_schema.properties.booking).toBeUndefined();
    expect(shared.description).not.toContain("booking set");
  });
});
