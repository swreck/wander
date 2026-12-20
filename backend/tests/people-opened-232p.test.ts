/**
 * Batch 232p: "Has opened Wander" never from a WanderMint the screen recorded by itself. Reader-13 (Batch 232o's report,
 * 1h): the card's "shown" event is sent the moment Home draws the card (components/EggCard.tsx), with no act by the
 * person, so any sign-in as that person that is not their own phone (a look at their Home through a made sign-in) wrote
 * it, and from then on Ken's People page said they had opened Wander. Only the kinds a finger writes prove an open:
 * "held", "later", "stopped", "more", "started" (routes/people.ts, FINGER_EGG_KINDS). Never "opened", "shown",
 * "reshown", "faded", "failed", or "closed" (a scroll writes it too, and a scroll can be the page's own).
 */
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { takeTurnsWithActiveTrip } from "./active-trip-lock.js";

takeTurnsWithActiveTrip();
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-people-opened-232p";

const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient();

const TRIP_NAME = "People Opened 232p Trip";
const SCREEN_ONLY = ["opened", "shown", "reshown", "faded", "failed", "closed"];
const FINGER = ["held", "later", "stopped", "more", "started"];
const PLANNER = "PO232pPlanner";
// one member with only the card drawn; one with every kind the screen writes by itself; one per finger kind
const SHOWN = "PO232pShownOnly", ALL_SCREEN = "PO232pScreenWrote";
const FINGERS = FINGER.map((k) => `PO232p${k[0].toUpperCase()}${k.slice(1)}`);
const NAMES = [PLANNER, SHOWN, ALL_SCREEN, ...FINGERS];
let tripId = "";
const ids: Record<string, string> = {};
const tokenOf = (name: string) => signToken({ code: name, displayName: name, travelerId: ids[name] });

beforeAll(async () => {
  for (const name of NAMES) ids[name] = (await prisma.traveler.upsert({ where: { displayName: name }, create: { displayName: name }, update: {} })).id;
  const trip = await prisma.trip.create({ data: { name: TRIP_NAME, status: "archived", startDate: new Date("2027-05-01"), endDate: new Date("2027-05-05") } });
  tripId = trip.id;
  await prisma.tripMember.create({ data: { tripId, travelerId: ids[PLANNER], role: "planner", openedAt: new Date() } });
  for (const name of NAMES.slice(1)) await prisma.tripMember.create({ data: { tripId, travelerId: ids[name], role: "traveler" } });
  const mint = (who: string, kind: string) => prisma.eggEvent.create({ data: { tripId, travelerId: ids[who], day: "2027-05-02", kind } });
  await mint(SHOWN, "shown");
  for (const kind of SCREEN_ONLY) await mint(ALL_SCREEN, kind);
  for (const [i, kind] of FINGER.entries()) await mint(FINGERS[i], kind);
});

afterAll(async () => {
  await prisma.trip.deleteMany({ where: { name: TRIP_NAME } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: NAMES } } }).catch(() => {});
  await prisma.$disconnect();
});

const people = async () => {
  const r = await request(app).get(`/api/people/${tripId}`).set("Authorization", `Bearer ${tokenOf(PLANNER)}`);
  expect(r.status).toBe(200);
  return new Map<string, any>(r.body.people.map((p: any) => [p.name, p]));
};

describe("Ken's People page: a WanderMint proves an open only when a finger answered it", () => {
  it("the card drawn on their Home and nothing else (a look at their Home through a made sign-in writes exactly this): not opened yet", async () => {
    expect((await people()).get(SHOWN)).toMatchObject({ status: "not-yet" });
  });
  it(`every kind the screen writes by itself (${SCREEN_ONLY.join(", ")}): not opened yet`, async () => {
    expect((await people()).get(ALL_SCREEN)).toMatchObject({ status: "not-yet" });
  });
  it.each(FINGERS.map((name, i) => [FINGER[i], name]))("a finger's answer, \"%s\": has opened Wander", async (_kind, name) => {
    expect((await people()).get(name)).toMatchObject({ status: "link" });
  });
});
