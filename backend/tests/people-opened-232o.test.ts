/**
 * Batch 232o: "Has opened Wander" only for someone who has. Ken reads his People page to learn whether a person he showed
 * Wander to came back. A trip member with no Face ID and no sign-in read "Has opened Wander · Face ID not set up yet", with
 * "New phone? New link", because every member without Face ID was given "link".
 * What the server holds that proves an open: a sign-in their phone recorded (POST /api/auth/login-event, sent on every
 * sign-in by Face ID, by their link or by name), or a trip chosen as theirs (trip_members.opened_at: set only while they are
 * signed in, by opening their link, switching trips, or making or importing one). A link made for someone already on the
 * trip is claimed when it is made, so it proves nothing. Anyone else reads as an invite not opened yet ("not-yet").
 * Second commit: anything else only the person's own signed-in phone writes proves it too (a Scout question, a note, a
 * photo, a paper, …: routes/people.ts, openedWander, for the whole list and what was left out).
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
// Batch 232o, second commit: anything only the person's own signed-in phone writes proves an open (the lead's read of
// production: Andy on the Japan trip, no Face ID, no sign-in recorded, no trip chosen, asked Scout 11 questions; after the
// first commit his row read "hasn't opened their link yet"). One member per kind, each with that one row and nothing else.
const PROOFS = ["Asked", "Noted", "Photo", "Paper", "Buzz", "Mint", "TellKen", "Idea", "DayPlan", "Ticked", "AlertSeen",
  "Reacted", "IdeaNote", "Reflected", "DayItem", "Spent"].map((k) => `PO232o${k}`);
// …and one with only what someone else or the server writes in a person's name: Scout's answer row, a learning about them,
// a note to them from someone else, an amount someone else added for them
const NOT_PROOF = "PO232oOthersWrote";
const NAMES = ["PO232oPlanner", "PO232oNever", "PO232oSignedIn", "PO232oChose", "PO232oLinkMade", "PO232oFaceId", ...PROOFS, NOT_PROOF];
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
  for (const name of [...PROOFS, NOT_PROOF]) await prisma.tripMember.create({ data: { tripId, travelerId: ids[name], role: "traveler" } });
  const city = await prisma.city.create({ data: { tripId, name: "PO232o Town", sequenceOrder: 1 } });
  const day = await prisma.day.create({ data: { tripId, cityId: city.id, date: new Date("2027-04-02") } });
  const idea = await prisma.experience.create({ data: { tripId, cityId: city.id, name: "PO232o Temple", createdBy: ids.PO232oPlanner } });
  const alert = await prisma.tripAlert.create({ data: { tripId, fromId: ids.PO232oPlanner, fromName: "PO232oPlanner", text: "Bus at 8:15" } });
  const of = (k: string) => ({ id: ids[`PO232o${k}`], name: `PO232o${k}` });
  const bytes = Buffer.from("x");
  await prisma.chatMessage.create({ data: { tripId, travelerId: of("Asked").id, role: "user", content: "What time is dinner?" } });
  await prisma.tripNote.create({ data: { tripId, travelerId: of("Noted").id, authorName: of("Noted").name, clientId: "po232o-note-1", original: "Lovely", text: "Lovely" } });
  await prisma.tripPhoto.create({ data: { tripId, travelerId: of("Photo").id, authorName: of("Photo").name, dayDate: "2027-04-02", image: bytes, thumb: bytes } });
  await prisma.tripPaper.create({ data: { tripId, travelerId: of("Paper").id, authorName: of("Paper").name, title: "A bill", summary: "A bill", mimeType: "image/jpeg", bytes } });
  await prisma.pushSubscription.create({ data: { travelerId: of("Buzz").id, endpoint: "https://push.example/po232o", p256dh: "k", auth: "a" } });
  // (a finger's answer to the card, "Later": Batch 232p counts only those; "shown" is written by the screen alone,
  // people-opened-232p.test.ts)
  await prisma.eggEvent.create({ data: { tripId, travelerId: of("Mint").id, day: "2027-04-02", kind: "later" } });
  await prisma.tellKen.create({ data: { tripId, travelerId: of("TellKen").id, authorName: of("TellKen").name, words: "The map is slow" } });
  await prisma.wanderIdea.create({ data: { tripId, travelerId: of("Idea").id, authorName: of("Idea").name, words: "A packing list" } });
  await prisma.dayChoice.create({ data: { tripId, travelerId: of("DayPlan").id, date: "2027-04-02", text: "Coffee at the market" } });
  await prisma.actionMark.create({ data: { tripId, key: "todo:po232o", label: "Pay the guide", byName: of("Ticked").name, travelerId: of("Ticked").id } });
  await prisma.tripAlertSeen.create({ data: { alertId: alert.id, travelerId: of("AlertSeen").id, state: "got" } });
  await prisma.experienceReaction.create({ data: { experienceId: idea.id, travelerId: of("Reacted").id, emoji: "👍" } });
  await prisma.experienceNote.create({ data: { experienceId: idea.id, travelerId: of("IdeaNote").id, content: "Go early" } });
  await prisma.reflection.create({ data: { dayId: day.id, travelerId: of("Reflected").id, highlights: [], mediaUrls: [] } });
  await prisma.personalItem.create({ data: { dayId: day.id, travelerId: of("DayItem").id, content: "Buy stamps" } });
  await prisma.tripExpense.create({ data: { tripId, party: "PO232o family", amount: 1000, currency: "JPY", yen: 1000, addedById: of("Spent").id, addedByName: of("Spent").name } });
  // (written in their name by someone else or the server)
  const others = ids[NOT_PROOF];
  await prisma.chatMessage.create({ data: { tripId, travelerId: others, role: "assistant", content: "Dinner is at 7." } });
  await prisma.learning.create({ data: { travelerId: others, tripId, content: "Likes temples" } });
  await prisma.tripAlert.create({ data: { tripId, fromId: ids.PO232oPlanner, fromName: "PO232oPlanner", text: "Your bag is at the desk", toId: others } });
  await prisma.tripExpense.create({ data: { tripId, party: "PO232o family", amount: 500, currency: "JPY", yen: 500, forParty: NOT_PROOF, addedById: ids.PO232oPlanner, addedByName: "PO232oPlanner" } });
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
  it("a Scout question of theirs, with no Face ID, no sign-in recorded and no trip chosen: has opened Wander (Andy in Japan)", async () => {
    expect((await people("PO232oPlanner")).get("PO232oAsked")).toMatchObject({ status: "link", faceIdPhones: 0 });
  });
  it("a note of theirs, the same: has opened Wander", async () => {
    expect((await people("PO232oPlanner")).get("PO232oNoted")).toMatchObject({ status: "link", faceIdPhones: 0 });
  });
  it.each(PROOFS.slice(2))("anything else only their own signed-in phone writes (%s): has opened Wander", async (name) => {
    expect((await people("PO232oPlanner")).get(name)).toMatchObject({ status: "link" });
  });
  it("only what someone else or the server writes in their name (Scout's answer, a learning, a note to them, an amount added for them): not opened yet", async () => {
    expect((await people("PO232oPlanner")).get(NOT_PROOF)).toMatchObject({ status: "not-yet" });
  });
  it("the reader sees the same rows whoever on the trip reads them", async () => {
    const asPlanner = await people("PO232oPlanner");
    const asOther = await people("PO232oAsked");
    for (const name of [...PROOFS.slice(1), NOT_PROOF, "PO232oLinkMade", "PO232oFaceId"]) expect(asOther.get(name)?.status).toBe(asPlanner.get(name)?.status);
  });
  it("the person reading their own row is signed in now: never \"not opened\"", async () => {
    const mine = (await people("PO232oLinkMade")).get("PO232oLinkMade");
    expect(mine).toMatchObject({ isMe: true, status: "link" });
  });
});
