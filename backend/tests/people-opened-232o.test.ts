/**
 * Batch 232o: "Has opened Wander" only for someone who has. Ken reads his People page to learn whether a person he showed
 * Wander to came back. A trip member with no Face ID and no sign-in read "Has opened Wander · Face ID not set up yet", with
 * "New phone? New link", because every member without Face ID was given "link".
 * What the server holds that proves an open: a sign-in their phone recorded (POST /api/auth/login-event, sent on every
 * sign-in by Face ID, by their link or by name), or a trip chosen as theirs (trip_members.opened_at: set only while they are
 * signed in, by opening their link, switching trips, or making or importing one). A link made for someone already on the
 * trip is claimed when it is made, so it proves nothing. Anyone else reads as an invite not opened yet ("not-yet").
 */
import { describe, it, expect, afterAll, beforeAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { takeTurnsWithActiveTrip } from "./active-trip-lock.js";

takeTurnsWithActiveTrip();
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-people-opened";

const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient();

const TRIP_NAME = "People Opened 232o Trip";
const NAMES = ["PO232oPlanner", "PO232oNever", "PO232oSignedIn", "PO232oChose", "PO232oLinkMade", "PO232oFaceId"];
let tripId = "";
const ids: Record<string, string> = {};
const tokenOf = (name: string) => signToken({ code: name, displayName: name, travelerId: ids[name] });

beforeAll(async () => {
  for (const name of NAMES) ids[name] = (await prisma.traveler.upsert({ where: { displayName: name }, create: { displayName: name }, update: {} })).id;
  // (archived: never anyone's active trip in the shared test database)
  const trip = await prisma.trip.create({ data: { name: TRIP_NAME, status: "archived", startDate: new Date("2027-04-01"), endDate: new Date("2027-04-05") } });
  tripId = trip.id;
  // Each member as a script or a walk can leave one: on the trip, with what the server holds for them and nothing else
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.PO232oPlanner, role: "planner", openedAt: new Date() } });
  for (const name of ["PO232oNever", "PO232oSignedIn", "PO232oChose", "PO232oLinkMade", "PO232oFaceId"])
    await prisma.tripMember.create({ data: { tripId, travelerId: ids[name], role: "traveler", ...(name === "PO232oChose" ? { openedAt: new Date() } : {}) } });
  await prisma.loginEvent.create({ data: { travelerId: ids.PO232oSignedIn, ipAddress: "test", userAgent: "test" } });
  await prisma.traveler.update({ where: { id: ids.PO232oFaceId }, data: { webauthnCredentials: [{ id: "k1", publicKey: Buffer.from("pk").toString("base64url"), counter: 0, transports: ["internal"], createdAt: new Date().toISOString() }] as any } });
});

afterAll(async () => {
  await prisma.trip.deleteMany({ where: { name: TRIP_NAME } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: NAMES } } }).catch(() => {});
  await prisma.$disconnect();
});

const people = async (as: string) => {
  const r = await request(app).get(`/api/people/${tripId}`).set("Authorization", `Bearer ${tokenOf(as)}`);
  expect(r.status).toBe(200);
  return new Map<string, any>(r.body.people.map((p: any) => [p.name, p]));
};

describe("Ken's People page: whether someone has opened Wander, from what the server holds", () => {
  it("a member who never signed in and never opened a link: not opened yet, the words and button of an invite not opened", async () => {
    expect((await people("PO232oPlanner")).get("PO232oNever")).toMatchObject({ status: "not-yet", faceIdPhones: 0, role: "traveler", isMe: false });
  });
  it("a link Ken makes for them is claimed when it is made: still not opened", async () => {
    const r = await request(app).post(`/api/people/${tripId}/link`).set("Authorization", `Bearer ${tokenOf("PO232oPlanner")}`).send({ travelerId: ids.PO232oLinkMade });
    expect(r.status).toBe(200);
    expect((await people("PO232oPlanner")).get("PO232oLinkMade")).toMatchObject({ status: "not-yet" });
  });
  it("a sign-in recorded: has opened Wander", async () => {
    expect((await people("PO232oPlanner")).get("PO232oSignedIn")).toMatchObject({ status: "link" });
  });
  it("a trip chosen as theirs (their link opened, a trip switched to): has opened Wander", async () => {
    expect((await people("PO232oPlanner")).get("PO232oChose")).toMatchObject({ status: "link" });
  });
  it("Face ID set up: as before", async () => {
    expect((await people("PO232oPlanner")).get("PO232oFaceId")).toMatchObject({ status: "face-id", faceIdPhones: 1 });
  });
  it("opening their link makes it so", async () => {
    const r = await request(app).post(`/api/people/${tripId}/link`).set("Authorization", `Bearer ${tokenOf("PO232oPlanner")}`).send({ travelerId: ids.PO232oNever });
    const join = await request(app).post(`/api/auth/join/${r.body.token}`).send({});
    expect(join.status).toBe(200);
    expect((await people("PO232oPlanner")).get("PO232oNever")).toMatchObject({ status: "link" });
  });
  it("the person reading their own row is signed in now: never \"not opened\"", async () => {
    const mine = (await people("PO232oLinkMade")).get("PO232oLinkMade");
    expect(mine).toMatchObject({ isMe: true, status: "link" });
  });
});
