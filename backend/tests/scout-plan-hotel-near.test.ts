/**
 * Batch 234i (Dec 20 2026): places_near_hotel, a plan trip's tool. Asked what is near the hotel, Scout had built "where"
 * from a web search's snippets, and the last check gave a chocolate shop "on your own street" that is on another street.
 * The tool gives real places from Google's place search around the hotel's own point, with how far and which way.
 * Google, the hotel's point and the model are stubbed: no network, no paid call. Invented trip and places only.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { cleanFixtures, makePlan, makeJapan, NAMES_OF } from "./fixtures/scout-fixtures.js";

const sentToModel = vi.hoisted(() => [] as any[]);
const script = vi.hoisted(() => [] as { stop_reason: string; content: any[] }[]);
// (Google's place search and the hotel's point, recorded: what point each was asked about)
const calls = vi.hoisted(() => ({ near: [] as { at: { lat: number; lng: number }; kind: string }[], point: [] as string[] }));
const answers = vi.hoisted(() => ({ near: "places" as "places" | "none" | "down", point: "found" as "found" | "none" }));
vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real: any = await orig();
  class Fake extends real.default {
    constructor(o?: any) {
      super({ apiKey: "test", ...o });
      (this as any).messages = {
        create: async (p: any) => {
          sentToModel.push(JSON.parse(JSON.stringify(p)));
          const next = script.shift();
          const usage = { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
          if (next) return { id: "stub", type: "message", role: "assistant", model: "stub", stop_sequence: null, ...next, usage };
          return { id: "stub", type: "message", role: "assistant", model: "stub", stop_reason: "end_turn", stop_sequence: null, content: [{ type: "text", text: "(stub)", citations: null }], usage };
        },
      };
    }
  }
  return { ...real, default: Fake };
});
vi.mock("../src/services/guide/nearby.js", async (orig) => {
  const real: any = await orig();
  return { ...real, placesNear: async (at: { lat: number; lng: number }, kind: string) => {
    calls.near.push({ at: { lat: at.lat, lng: at.lng }, kind });
    if (answers.near === "down") return null;
    if (answers.near === "none") return [];
    return [
      { name: "Cafe One", lat: at.lat + 0.002, lng: at.lng, m: 222, way: "north", words: "about 200 m — roughly 2 blocks", open: true, rating: 4.6, ratings: 812, area: "12 Made Up Lane, Ward A" },
      { name: "Temple Two", lat: at.lat, lng: at.lng + 0.006, m: 650, way: "east", words: "about 650 m — roughly 7 blocks", open: null, rating: 4.4, ratings: 3021, area: "Old Quarter Road" },
    ];
  } };
});
vi.mock("../src/services/packingWeather.js", async (orig) => {
  const real: any = await orig();
  return { ...real, hotelPoint: async (q: string) => { calls.point.push(q); return answers.point === "found" ? { lat: 21.03, lng: 105.85 } : null; } };
});

process.env.JWT_SECRET = "test-secret-scout-hotel-near";
process.env.GOOGLE_MAPS_API_KEY = "test-key";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { placesNearHotel } = await import("../src/services/planHotelNear.js");
const prisma = new PrismaClient();
const NAMES = NAMES_OF["near-plan"];
const JNAMES = NAMES_OF["near-japan"];
const PHONE = "America/Los_Angeles";
// (the phone is somewhere else entirely: never this point)
const HERE = { lat: 10.7769, lng: 106.7009, acc: 20, age: 5 };
const ALL = { from: null, to: null };

let plan: Awaited<ReturnType<typeof makePlan>>;
let japan: Awaited<ReturnType<typeof makeJapan>>;
const callTool = (name: string, input: any) => ({ stop_reason: "tool_use", content: [{ type: "tool_use", id: `tu-${name}`, name, input }] });
const endWith = (t: string) => ({ stop_reason: "end_turn", content: [{ type: "text", text: t, citations: null }] });
const ask = (tripId: string, name: string, travelerId: string, message: string, localDate = "2026-12-20") =>
  request(app).post("/api/chat").set("Authorization", `Bearer ${signToken({ code: name, displayName: name, travelerId })}`).send({
    message, context: { page: "Home", tripId }, history: [], here: HERE,
    clientTime: { iso: `${localDate}T06:00:00Z`, localDate, localTime: "1:00 PM", weekday: "Sunday", timeZone: PHONE },
  });
/** The tool's result as sent back to the model, from the step after the call */
const resultSent = () => {
  const msgs = sentToModel[sentToModel.length - 1].messages as any[];
  const block = msgs[msgs.length - 1].content.find((b: any) => b.type === "tool_result");
  return JSON.parse(block.content);
};

beforeAll(async () => {
  await cleanFixtures(prisma, "near-plan");
  await cleanFixtures(prisma, "near-japan");
  plan = await makePlan(prisma, "near-plan");
  japan = await makeJapan(prisma, "near-japan");
});
afterAll(async () => {
  await cleanFixtures(prisma, "near-plan");
  await cleanFixtures(prisma, "near-japan");
  await prisma.$disconnect();
});
beforeEach(() => {
  calls.near.length = 0; calls.point.length = 0; sentToModel.length = 0; script.length = 0;
  answers.near = "places"; answers.point = "found";
});

describe("1. Pat, Sun Dec 20, 1 PM: \"what's near our hotel?\" is measured from tonight's hotel by the plan", () => {
  it("tonight's hotel is the one RIGHT NOW gives; with no point in the plan, Google's for its name and address", async () => {
    const r = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "coffee" });
    expect(calls.point).toEqual(["Stay A Hotel, 1 Made Up Street, City A"]);
    expect(calls.near).toEqual([{ at: { lat: 21.03, lng: 105.85 }, kind: "coffee" }]);
    expect(r.hotel).toBe("Stay A Hotel");
  });
  it("each place: its name, how far and which way from the hotel, open now and rating; no street, and no dash in the words", async () => {
    const r: any = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "coffee" });
    expect(r.found).toEqual([
      { name: "Cafe One", howFar: "about 200 m, roughly 2 blocks", way: "north of the hotel", openNow: true, rating: 4.6, ratings: 812 },
      { name: "Temple Two", howFar: "about 650 m, roughly 7 blocks", way: "east of the hotel", openNow: null, rating: 4.4, ratings: 3021 },
    ]);
    expect(JSON.stringify(r)).not.toMatch(/Made Up Lane|Old Quarter Road|area/);
    expect(r.say).toContain("said as from Google, not the plan");
    expect(r.say).toContain("No street for any place, the hotel's own included");
    // (234j: two or three in the whole answer, counting every call; it read "two or three of these", per call)
    expect(r.say).toMatch(/^Name two or three places in the whole answer, counting every call, each with howFar and way /);
    expect(r.say).not.toContain("of these");
  });
  it("the plan's own point when the stay holds one: no Google call for the point", async () => {
    const stay = await prisma.accommodation.findFirst({ where: { tripId: plan.tripId, name: "Stay A Hotel" } });
    await prisma.accommodation.update({ where: { id: stay!.id }, data: { latitude: 21.0301, longitude: 105.8402 } });
    try {
      await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "things to see" });
      expect(calls.point).toEqual([]);
      expect(calls.near[0].at).toEqual({ lat: 21.0301, lng: 105.8402 });
    } finally { await prisma.accommodation.update({ where: { id: stay!.id }, data: { latitude: null, longitude: null } }); }
  });
  it("a stay of his alone that night (two rooms in one hotel) is his hotel; a tentative one is said as RIGHT NOW says it", async () => {
    const r = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-27" }, { kind: "coffee" });
    expect(r.hotel).toBe("Stay D Hotel");
    const d = await prisma.accommodation.findFirst({ where: { tripId: plan.tripId, name: "Stay D Hotel", forWhom: "Pat" } });
    await prisma.accommodation.update({ where: { id: d!.id }, data: { tentative: true } });
    try { expect((await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-27" }, { kind: "coffee" })).hotel).toBe("Stay D Hotel (tentative: not confirmed)"); }
    finally { await prisma.accommodation.update({ where: { id: d!.id }, data: { tentative: false } }); }
  });
  it("a hotel they name that isn't tonight's: that hotel, by its name, town and country when the plan has no address", async () => {
    const r = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "coffee", hotel: "stay b resort" });
    expect(r.hotel).toBe("Stay B Resort");
    expect(calls.point).toEqual(["Stay B Resort City B Cambodia"]);
  });
});

describe("2. when it can't measure, Scout is told to say so and fall back to 234h's rule; Google is never asked about the phone", () => {
  it("no hotel for them tonight by the plan (or outside their own days): say so and ask which; nothing goes to Google", async () => {
    const before = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-14" }, { kind: "coffee" });
    expect(String(before.error)).toContain("The plan has no hotel for them tonight");
    const ended = await placesNearHotel(plan.tripId, { person: NAMES.a, own: { from: "2026-12-14", to: "2026-12-18" }, today: "2026-12-20" }, { kind: "coffee" });
    expect(String(ended.error)).toContain("The plan has no hotel for them tonight");
    expect(calls.near).toEqual([]); expect(calls.point).toEqual([]);
  });
  it("a hotel name the plan doesn't have: ask which; nothing goes to Google", async () => {
    const r = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "coffee", hotel: "Grand Nowhere" });
    expect(String(r.error)).toContain('The plan has no hotel called "Grand Nowhere"');
    expect(calls.near).toEqual([]);
  });
  it("Google gives no point for the hotel, or no answer: an error that says to say so, then web_search with names only", async () => {
    answers.point = "none";
    const noPoint = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "coffee" });
    expect(String(noPoint.error)).toMatch(/^Google gave no point for Stay A Hotel\. Say in a few words that Wander couldn't measure from the hotel just now, then answer by the "Near the hotel" rule's fallback: web_search, each place by its name and what it is, no street\.$/);
    expect(calls.near).toEqual([]);
    answers.point = "found"; answers.near = "down";
    const down = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "coffee" });
    expect(String(down.error)).toContain("Google didn't answer just now. Say in a few words that Wander couldn't measure from the hotel just now");
  });
  it("Google finds none of that kind: said, with nothing made up", async () => {
    answers.near = "none";
    const r: any = await placesNearHotel(plan.tripId, { person: NAMES.a, own: ALL, today: "2026-12-20" }, { kind: "pharmacy" });
    expect(r.found).toEqual([]);
    expect(r.say).toBe("Google shows no pharmacy near Stay A Hotel. Say so; another kind may be asked.");
  });
});

describe("3. through Scout: the phone's position is never what is measured from", () => {
  it("with the phone far away, the tool measures from the hotel's point, and the places go back to Scout", async () => {
    script.push(callTool("places_near_hotel", { kind: "coffee" }), endWith("(stub)"));
    const res = await ask(plan.tripId, NAMES.a, plan.travelers.pat, "What's near our hotel?");
    expect(res.status).toBe(200);
    expect(calls.near).toHaveLength(1);
    expect(calls.near[0].at).toEqual({ lat: 21.03, lng: 105.85 });
    expect(calls.near[0].at).not.toEqual({ lat: HERE.lat, lng: HERE.lng });
    const r = resultSent();
    expect(r.hotel).toBe("Stay A Hotel");
    expect(r.found.map((p: any) => p.name)).toEqual(["Cafe One", "Temple Two"]);
  });
  it("on a trip read from a sheet (Japan's kind) the tool is never sent, and a call to it anyway reaches no Google", async () => {
    script.push(endWith("(stub)"));
    await ask(japan.tripId, JNAMES.a, japan.travelers.pat, "What's near our hotel?", "2026-10-13");
    expect((sentToModel[0].tools as any[]).map((t) => t.name)).not.toContain("places_near_hotel");
    expect((sentToModel[0].tools as any[]).map((t) => t.name)).toContain("places_near_me");
    sentToModel.length = 0;
    script.push(callTool("places_near_hotel", { kind: "coffee" }), endWith("(stub)"));
    await ask(japan.tripId, JNAMES.a, japan.travelers.pat, "What's near our hotel?", "2026-10-13");
    expect(resultSent().error).toBe("Not on this trip: use places_near_me or web_search.");
    expect(calls.near).toEqual([]); expect(calls.point).toEqual([]);
  });
});
