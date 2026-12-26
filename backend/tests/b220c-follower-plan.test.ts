/**
 * Batch 220c (Dec 24 2026): Scout for someone following the trip from home, and a flight the plan holds with no time.
 *
 * F1, everyone's Scout. Backroads books the group's Dec 26 and Dec 30 flights, and the plan has no time or number for
 * either. Their lines are "travel", only timed flights reached TRAVEL WINDOWS, and asked "When's their next flight?" Scout
 * skipped both and named Jan 1's (the walk copy, Dec 24). A flight with no time is now on its day in that list, with what
 * the plan does hold, the plan's own arrival line when one is tied to it, and the words that no time or number is in
 * the plan. It is first when it is first by day, for a traveler and for a follower. Japan's prompt is held by hash
 * (scout-japan-unchanged.test.ts).
 *
 * F2, a follower's copy of the plan only. Ken's ruling: a follower's Scout answers "only about travel itinerary logistics
 * for Larisa and Ken". Sent to a follower: no line for other people only, no deadline, no seats, rooms, codes, prices,
 * passports or health. A traveler's two documents are held by hash, taken on the code before this batch.
 *
 * And the crop (Batch 219): a traveler's question carries one line on cropping a photo; a follower's does not.
 * The model is stubbed and no network is reached. Invented trip and people only.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { createHash } from "crypto";
import { PrismaClient } from "@prisma/client";
import { cleanFixtures, makePlan, NAMES_OF } from "./fixtures/scout-fixtures.js";

const sentToModel = vi.hoisted(() => [] as any[]);
vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real: any = await orig();
  class Fake extends real.default {
    constructor(o?: any) {
      super({ apiKey: "test", ...o });
      (this as any).messages = {
        create: async (p: any) => {
          sentToModel.push(p);
          return { id: "stub", type: "message", role: "assistant", model: "stub", stop_reason: "end_turn", stop_sequence: null,
            content: [{ type: "text", text: "(stub)", citations: null }], usage: { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } };
        },
      };
    }
  }
  return { ...real, default: Fake };
});

process.env.JWT_SECRET = "test-secret-b220c";
process.env.FOLLOWER_SCOUT = "on";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { buildGuideContextParts } = await import("../src/services/guide/scoutContext.js");
const follower: any = await import("../src/services/follower.js");
const photos: any = await import("../src/services/tripPhotos.js");
const prisma = new PrismaClient();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);

// 5:00 PM on Dec 24 in Vietnam; the follower's phone is at home in California (2:00 AM)
const NOW = new Date("2026-12-24T10:00:00Z");
const HOME = "America/Los_Angeles", VN = "Asia/Ho_Chi_Minh", KH = "Asia/Phnom_Penh", TH = "Asia/Bangkok", CA = HOME;
const PLAN_DOC = "The plan, as Wander holds it", LIVE_DOC = "Right now: the plan's deadlines and flights";
const TRIP_NAME = "B220c Follower Plan Trip";
const NAMES = ["B220cKen", "B220cLarisa", "B220cQuinn", "B220cAndy"];
const KL = "B220cKen & B220cLarisa";

const who: Record<string, { id: string; token: string }> = {};
let trip = "";

async function clean() {
  const ids = (await prisma.trip.findMany({ where: { name: TRIP_NAME }, select: { id: true } })).map((t) => t.id);
  await prisma.accommodation.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.day.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.guideItem.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.guideSnapshot.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.city.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.chatMessage.deleteMany({ where: { tripId: { in: ids } } }).catch(() => {});
  await prisma.tripMember.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.trip.deleteMany({ where: { id: { in: ids } } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: NAMES } } });
}

beforeAll(async () => {
  await clean();
  await cleanFixtures(prisma, "follow-plan");
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any) => {
    const d = String(input).match(/start_date=(\d{4}-\d{2}-\d{2})/)?.[1] || "2026-12-24";
    return new Response(JSON.stringify({ daily: { time: [d], temperature_2m_max: [80], temperature_2m_min: [70], precipitation_probability_max: [10], precipitation_sum: [0], weather_code: [1] } }), { status: 200, headers: { "content-type": "application/json" } });
  });
  trip = (await prisma.trip.create({ data: { name: TRIP_NAME, status: "active", startDate: at0("2026-12-14"), endDate: at0("2027-01-01"), timeZone: VN, datesKnown: true } })).id;
  for (const name of NAMES) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B220cKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B220cLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B220cQuinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B220cAndy.id, role: "follower", followsTravelerId: who.B220cKen.id } });
  const snap = await prisma.guideSnapshot.create({ data: { tripId: trip, sourceName: "The plan", sourceKind: "wander_plan", contentHash: `b220c-${Math.random()}`, status: "current", tabs: [] as any, importedBy: "test", importedAt: new Date("2026-12-20T12:00:00Z") } });
  const city: Record<string, string> = {};
  for (const [n, c] of [["a", "City A", "Vietnam", VN], ["b", "City B", "Vietnam", VN], ["c", "City C", "Cambodia", KH]].entries()) {
    city[c[0]] = (await prisma.city.create({ data: { tripId: trip, name: c[1], country: c[2], timeZone: c[3], sequenceOrder: n, planKey: `city-${c[0]}` } })).id;
  }
  for (const [d, c, g] of [["2026-12-14", "a"], ["2026-12-15", "a"], ["2026-12-23", "a"], ["2026-12-24", "a"], ["2026-12-25", "a", 1], ["2026-12-26", "b", 1], ["2026-12-27", "b", 1], ["2026-12-30", "c", 1], ["2027-01-01", "c", 1]] as const) {
    await prisma.day.create({ data: { tripId: trip, cityId: city[c], date: at0(d), dayType: g ? "guided" : "free" } });
  }
  const stay = (c: string, name: string, from: string, to: string, forWhom: string, extra: Record<string, unknown> = {}) =>
    prisma.accommodation.create({ data: { tripId: trip, cityId: city[c], name, checkInDate: at0(from), checkOutDate: at0(to), forWhom, address: `1 ${name} Street`, ...extra } });
  await stay("a", "Stay A Hotel", "2026-12-15", "2026-12-26", KL, { notes: "Suite with Balcony; holds 3 adults, priced for 2", confirmationNumber: "ZX98765" });
  await stay("a", "Stay Q Hotel", "2026-12-23", "2026-12-26", "B220cQuinn");
  await stay("b", "Stay B Resort", "2026-12-26", "2026-12-30", "Everyone");
  await stay("c", "Stay C Hotel", "2026-12-30", "2027-01-01", "Everyone");
  const lines: Record<string, unknown>[] = [
    { date: "2026-12-14", kind: "flight", title: "Flight 1 · San Francisco (SFO) → City A (HAN)", time: "11:45", timeZone: CA, forWhom: KL, detail: "Business · XY 1\nLands at City A (HAN) Tue, Dec 15, 9:45 PM Vietnam time\nA long flight. Seats 1A (B220cLarisa) and 1B (B220cKen)." },
    { date: "2026-12-15", kind: "checkin", title: "Check in · Stay A Hotel", time: "15:00", forWhom: KL, detail: "Room: Suite with Balcony; priced for 2\nPhone: +84 000 000", confirmation: "AB12345" },
    { date: "2026-12-23", kind: "flight", title: "Land at City A (HAN) · QQ 9", time: "23:05", forWhom: "B220cQuinn" },
    { date: "2026-12-23", kind: "checkin", title: "Check in · Stay Q Hotel", forWhom: "B220cQuinn", detail: "Room: a twin room" },
    { date: "2026-12-25", kind: "meeting", title: "Meet the leaders · Bar A", time: "10:30", forWhom: "Everyone", source: "Backroads' itinerary", detail: "Check in and drop your luggage before this. Bring your passport and a camera." },
    { date: "2026-12-26", kind: "tour", title: "Leave Stay A for the City A airport", time: "05:45", forWhom: "Everyone", source: "Backroads' app" },
    { date: "2026-12-26", kind: "tour", title: "Arrive in City B", time: "09:30", forWhom: "Everyone", source: "Backroads' app", detail: "Then a shuttle to the start of the ride." },
    { date: "2026-12-26", kind: "travel", title: "Flight to City B", forWhom: "Everyone", source: "Backroads' app", detail: "Air X (Backroads books it)\nA morning flight. The airline often changes the time." },
    { date: "2026-12-27", kind: "deadline", title: "Free cancellation ends · Stay C Hotel", forWhom: KL },
    { date: "2026-12-30", kind: "travel", title: "fly to City C - bike", forWhom: "Everyone", source: "Larisa's sheet" },
    { date: "2027-01-01", kind: "flight", title: "Flight 3 · City C (SAI) → Bangkok (BKK)", time: "19:25", timeZone: KH, forWhom: KL, detail: "Lands at Bangkok (BKK) Fri, Jan 1, 8:50 PM Thailand time" },
  ];
  for (const [n, l] of lines.entries()) {
    const { date, ...rest } = l as any;
    await prisma.guideItem.create({ data: { tripId: trip, snapshotId: snap.id, sortOrder: n, source: "Larisa's notes", sourceRef: `plan:b220c-${n}`, ...rest, date: at0(date) } });
  }
});
afterAll(async () => {
  vi.restoreAllMocks();
  await clean();
  await cleanFixtures(prisma, "follow-plan");
  await prisma.$disconnect();
});

/** One question to Scout as this person, on this trip, at NOW: what the stubbed model was sent */
async function ask(name: string, tripId: string, token = who[name]?.token) {
  sentToModel.length = 0;
  const r = await request(app).post("/api/chat").set("Authorization", `Bearer ${token}`).send({
    message: "When's their next flight?", context: { page: "Home", tripId }, history: [],
    clientTime: { iso: NOW.toISOString(), localDate: "2026-12-24", localTime: "2:00 AM", weekday: "Thursday", timeZone: HOME },
  });
  expect(r.status).toBe(200);
  expect(sentToModel.length).toBeGreaterThan(0);
  const p = sentToModel[0];
  const blocks = p.messages.flatMap((m: any) => (Array.isArray(m.content) ? m.content : [{ type: "text", text: m.content }]));
  const doc = (title: string) => blocks.filter((b: any) => b.type === "document" && b.title === title).flatMap((b: any) => b.source.content.map((c: any) => c.text as string));
  const last = p.messages[p.messages.length - 1];
  const tail = (Array.isArray(last.content) ? last.content : []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("\n");
  return { plan: doc(PLAN_DOC), live: doc(LIVE_DOC), tail };
}
const windowsOf = (lines: string[]) => {
  const at = lines.findIndex((l) => l.includes("TRAVEL WINDOWS"));
  const rest = lines.slice(at + 1);
  const end = rest.findIndex((l) => !l.startsWith("- "));
  return at < 0 ? [] : rest.slice(0, end < 0 ? rest.length : end);
};

describe("F1: a flight the plan holds with no time reaches Scout's list of flights", () => {
  it("a traveler's TRAVEL WINDOWS has Dec 26's untimed flight first, then Dec 30's, then Jan 1's timed one", async () => {
    const parts = await buildGuideContextParts(trip, { phoneZone: VN, now: NOW });
    const w = windowsOf(parts.stableLines.map((l) => l.text));
    const at = (s: string) => w.findIndex((l) => l.includes(s));
    expect(at("Flight to City B")).toBeGreaterThanOrEqual(0);
    expect(at("fly to City C")).toBeGreaterThan(at("Flight to City B"));
    expect(at("Flight 3 · City C (SAI)")).toBeGreaterThan(at("fly to City C"));
    const dec26 = w[at("Flight to City B")];
    expect(dec26).toContain("Everyone — Flight to City B: on Sat, Dec 26");
    expect(dec26).toContain("THE PLAN HOLDS NO DEPARTURE TIME AND NO FLIGHT NUMBER for it, so never state one");
    expect(dec26).toContain('what the plan does hold: "Air X (Backroads books it)"');
    expect(dec26).toContain(`the plan's line "Arrive in City B" that day is at 9:30 AM Vietnam time (source: Backroads' app)`);
    // (never a time of its own: the only clock times in it are the plan's arrival)
    expect(dec26.match(/\d{1,2}:\d{2}/g)).toEqual(["9:30"]);
    expect(w[at("fly to City C")]).toContain("on Wed, Dec 30");
    expect(w[at("fly to City C")]).not.toContain("Arrive");
    expect(parts.stable).toContain("the next flight is the next one by day, with a time or without");
    // (where it stands right now: before its day, with no time)
    expect(parts.live).toContain("- Everyone — Flight to City B: hasn't left yet — it is on Sat, Dec 26; the plan gives no time");
  });
  it("a follower is sent the same list, untimed first", async () => {
    const { plan, live } = await ask("B220cAndy", trip);
    const w = windowsOf(plan);
    const at = (s: string) => w.findIndex((l) => l.includes(s));
    // (by day: Dec 14's, then Dec 26's and Dec 30's with no time, then Jan 1's)
    expect(at("Flight 1 · San Francisco")).toBe(0);
    expect(at("Flight to City B")).toBe(1);
    expect(at("fly to City C")).toBe(2);
    expect(at("Flight 3 · City C (SAI)")).toBe(3);
    expect(live.join("\n")).toContain("Flight to City B: hasn't left yet");
  });
  it("a timed flight's line is as it was", async () => {
    const parts = await buildGuideContextParts(trip, { phoneZone: VN, now: NOW });
    expect(parts.stable).toContain("- B220cKen & B220cLarisa — Flight 3 · City C (SAI) → Bangkok (BKK): departs Fri, Jan 1, 7:25 PM Cambodia time; lands at Bangkok (BKK) Fri, Jan 1, 8:50 PM Thailand time; IN THE AIR only between those two moments");
  });
});

describe("F2: what a follower is sent of the plan", () => {
  it("leaves out other people's lines, deadlines, seats, rooms, codes, prices and passports", async () => {
    const { plan, live } = await ask("B220cAndy", trip);
    const all = [...plan, ...live].join("\n");
    for (const gone of ["Stay Q Hotel", "QQ 9", "a twin room", "Seats 1A", "Room:", "Suite with Balcony", "priced for 2", "ZX98765", "AB12345", "Free cancellation ends", "DEADLINES", "passport"]) {
      expect(all, gone).not.toContain(gone);
    }
  });
  it("keeps Ken and Larisa's itinerary and the group's", async () => {
    const { plan } = await ask("B220cAndy", trip);
    const all = plan.join("\n");
    for (const kept of ["Stay A Hotel (City A); sleeping there the nights of", "Stay B Resort", "Flight 1 · San Francisco (SFO) → City A (HAN) — Business · XY 1", "A long flight.", "Check in · Stay A Hotel — Phone: +84 000 000",
      "Meet the leaders · Bar A — Check in and drop your luggage before this.", "Flight to City B — Air X (Backroads books it)", "Arrive in City B", "Flight 3 · City C (SAI)"]) {
      expect(all, kept).toContain(kept);
    }
    // (a stay's line ends where its booking notes began)
    expect(plan.find((l) => l.startsWith("- Stay A Hotel"))).toMatch(/; for B220cKen & B220cLarisa; address 1 Stay A Hotel Street$/);
  });
  it("a traveler on the same trip is sent every line, as built", async () => {
    const { plan, live } = await ask("B220cQuinn", trip);
    const parts = await buildGuideContextParts(trip, { phoneZone: HOME, now: NOW, askerPlans: false });
    expect(plan).toEqual(parts.stableLines.map((l) => l.text).filter((t) => t.trim()));
    expect(live).toEqual(parts.liveLines.map((l) => l.text).filter((t) => t.trim()));
    expect(plan.join("\n")).toContain("Seats 1A");
  });
  it("the rule's own pieces: a fact all of visas goes; a sentence of money goes; a heading stays; a line it can't read goes; a health line goes", () => {
    const lines = [
      { text: "ALSO IN THE PLAN (belongs to no one day):" },
      { text: "- Visas needed. (Larisa's notes)", about: { kind: "fact", forWhom: null, detail: "Visas needed." } },
      { text: "- A tuk-tuk into town is easy. It is about 3 US dollars one way. (Backroads' leaders)", about: { kind: "fact", forWhom: null, detail: "A tuk-tuk into town is easy. It is about 3 US dollars one way." } },
      { text: "  - 09:00 tour: A walk — not as the detail says For Everyone (source: x)", about: { kind: "tour", forWhom: "Everyone", detail: "something else" } },
      { text: "  - 10:00 tour: Malaria pills — Take one with breakfast. For B220cKen (source: x)", about: { kind: "tour", forWhom: "B220cKen", detail: "Take one with breakfast." } },
    ];
    const got = follower.planLinesForFollower(lines, ["B220cKen", "B220cLarisa"]).map((l: any) => l.text);
    expect(got).toEqual(["ALSO IN THE PLAN (belongs to no one day):", "- A tuk-tuk into town is easy. (Backroads' leaders)"]);
  });
});

describe("a traveler's documents are byte for byte as before this batch", () => {
  // Taken on the code BEFORE Batch 220c (git stash of its changes), on the plan fixture, which holds no flight without a
  // time. Never edit these to make the test pass.
  const HELD = { plan: "bd5d41120185a1c92e29dc0d13c7ac796a812bb0b5773f5a735985cbd7c83c6f", live: "2f83d8ab252bd1fd839a70d3afd6b23661ded1a7ed16d64df149e4c788cb0c15" };
  it("the plan and right-now documents hold their hashes", async () => {
    await cleanFixtures(prisma, "follow-plan");
    const f = await makePlan(prisma, "follow-plan");
    const token = signToken({ code: NAMES_OF["follow-plan"].a, displayName: NAMES_OF["follow-plan"].a, travelerId: f.travelers.pat });
    const { plan, live } = await ask("", f.tripId, token);
    const got = { plan: sha(plan.join("\n")), live: sha(live.join("\n")) };
    if (process.env.HASH_LOG) console.log("B220C TRAVELER HASHES", JSON.stringify(got));
    expect(plan.length).toBeGreaterThan(10);
    expect(got).toEqual(HELD);
  });
});

describe("the crop: a traveler's question says how; a follower's does not", () => {
  it("is with a traveler's question, and not with a follower's", async () => {
    expect(photos.SCOUT_CROP_LINE).toContain('tap "Crop"');
    expect((await ask("B220cQuinn", trip)).tail).toContain(photos.SCOUT_CROP_LINE);
    const andy = await ask("B220cAndy", trip);
    expect(andy.tail).not.toContain("CROPPING A PHOTO");
    expect(andy.tail).toContain("FOLLOWING FROM HOME");
  });
});

describe("Batch 247, the collage: a traveler's question says how to make one; a follower's does not", () => {
  it("is with a traveler's question, beside the crop's, and not with a follower's", async () => {
    expect(photos.SCOUT_COLLAGE_LINE).toContain('tap "Make a collage"');
    expect(photos.SCOUT_COLLAGE_LINE).toContain("You can't make a collage for them");
    const quinn = (await ask("B220cQuinn", trip)).tail;
    expect(quinn).toContain(photos.SCOUT_COLLAGE_LINE);
    expect(quinn.indexOf(photos.SCOUT_COLLAGE_LINE)).toBeGreaterThan(quinn.indexOf(photos.SCOUT_CROP_LINE));
    const andy = await ask("B220cAndy", trip);
    expect(andy.tail).not.toContain("MAKING A COLLAGE");
    expect(andy.tail).not.toContain("Make a collage");
  });
});

describe("Batch 248, deleting photos: a traveler's question says how; a follower's does not", () => {
  it("is with a traveler's question, after the crop's and the collage's, and not with a follower's", async () => {
    expect(photos.SCOUT_DELETE_LINE).toContain('tap "Select"');
    expect(photos.SCOUT_DELETE_LINE).toContain('tap "Delete"');
    expect(photos.SCOUT_DELETE_LINE).toContain('"Delete for good"');
    expect(photos.SCOUT_DELETE_LINE).toContain("You can't delete photos for them");
    const quinn = (await ask("B220cQuinn", trip)).tail;
    expect(quinn).toContain(photos.SCOUT_DELETE_LINE);
    expect(quinn.indexOf(photos.SCOUT_DELETE_LINE)).toBeGreaterThan(quinn.indexOf(photos.SCOUT_COLLAGE_LINE));
    const andy = await ask("B220cAndy", trip);
    expect(andy.tail).not.toContain("DELETING PHOTOS");
    expect(andy.tail).not.toContain("Delete for good");
  });
});

// Batch 252 (Dec 26 2026): the send button. Ken: "with standard "send" button". Scout can't send or save a photo; asked,
// it gives the screen's own steps, by the buttons' own words.
describe("Batch 252, sending or saving photos: a traveler's question says how; a follower's does not", () => {
  it("is with a traveler's question, after the delete's, and not with a follower's", async () => {
    expect(photos.SCOUT_SEND_LINE).toContain("send button at the top");
    expect(photos.SCOUT_SEND_LINE).toContain('tap "Select"');
    expect(photos.SCOUT_SEND_LINE).toContain('tap "Send or save"');
    expect(photos.SCOUT_SEND_LINE).toContain('"Save Image"');
    expect(photos.SCOUT_SEND_LINE).toContain("You can't send or save a photo for them");
    const quinn = (await ask("B220cQuinn", trip)).tail;
    expect(quinn).toContain(photos.SCOUT_SEND_LINE);
    expect(quinn.indexOf(photos.SCOUT_SEND_LINE)).toBeGreaterThan(quinn.indexOf(photos.SCOUT_DELETE_LINE));
    const andy = await ask("B220cAndy", trip);
    expect(andy.tail).not.toContain("SENDING OR SAVING PHOTOS");
    expect(andy.tail).not.toContain("Send or save");
  });
});
