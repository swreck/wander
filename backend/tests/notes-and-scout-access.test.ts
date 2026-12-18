/**
 * NOTES ON IDEAS, AND SCOUT, STAY WITH THEIR TRIP (Sep 28 2026, round-4 fixes)
 *
 * - Notes on ideas are read and written only by people on that trip; only a note's author can take
 *   it back, and taking back a group note shows in History.
 * - Scout (POST /api/chat) refuses a trip you're not on — before anything runs.
 * - Scout's add_idea_note / take_back_idea_note: normal use, "just for me", taking back twice, someone
 *   else's note, empty words, made-up ids, an idea on a trip you're not on.
 *
 * The trip is built directly in the database (not POST /api/trips, which switches Wander's active
 * trip and would disturb other test files running at the same time).
 */

import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-notes-access";

const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { executeTool } = await import("../src/routes/chat.js");
const prisma = new PrismaClient();

const NAMES = ["NAPlanner", "NAFriend", "NAOutsider"];
const people: Record<string, { token: string; travelerId: string }> = {};
let tripId = "";
let otherTripId = "";
let cityId = "";
let ideaId = "";
let otherIdeaId = "";

beforeAll(async () => {
  for (const name of NAMES) {
    let t = await prisma.traveler.findFirst({ where: { displayName: name } });
    if (!t) t = await prisma.traveler.create({ data: { displayName: name } });
    people[name] = { token: signToken({ code: name, displayName: name, travelerId: t.id }), travelerId: t.id };
  }
  const trip = await prisma.trip.create({ data: { name: "NA Notes Trip", status: "archived" } });
  tripId = trip.id;
  await prisma.tripMember.create({ data: { tripId, travelerId: people.NAPlanner.travelerId, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId, travelerId: people.NAFriend.travelerId, role: "member" } });
  const city = await prisma.city.create({ data: { tripId, name: "NA City", sequenceOrder: 1 } });
  cityId = city.id;
  ideaId = (await prisma.experience.create({ data: { tripId, cityId, name: "NA Fish Market", createdBy: "NAPlanner" } })).id;
  // A trip only the outsider is on
  const other = await prisma.trip.create({ data: { name: "NA Other Trip", status: "archived" } });
  otherTripId = other.id;
  await prisma.tripMember.create({ data: { tripId: otherTripId, travelerId: people.NAOutsider.travelerId, role: "planner" } });
  const otherCity = await prisma.city.create({ data: { tripId: otherTripId, name: "NA Elsewhere", sequenceOrder: 1 } });
  otherIdeaId = (await prisma.experience.create({ data: { tripId: otherTripId, cityId: otherCity.id, name: "NA Other Idea", createdBy: "NAOutsider" } })).id;
});

afterAll(async () => {
  for (const id of [tripId, otherTripId]) if (id) await prisma.trip.delete({ where: { id } }).catch(() => {});
  await prisma.traveler.deleteMany({ where: { displayName: { in: NAMES } } }).catch(() => {});
  await prisma.$disconnect();
});

const auth = (who: string) => ({ Authorization: `Bearer ${people[who].token}` });

describe("Notes on ideas stay with their trip", () => {
  let friendNoteId = "";

  it("someone on the trip writes a note and reads the city's notes", async () => {
    const res = await request(app).post("/api/experience-notes").set(auth("NAFriend")).send({ experienceId: ideaId, content: "go before 8" });
    expect(res.status).toBe(201);
    friendNoteId = res.body.id;
    const list = await request(app).get(`/api/experience-notes/city/${cityId}`).set(auth("NAPlanner"));
    expect(list.status).toBe(200);
    expect(list.body[ideaId].map((n: { content: string }) => n.content)).toContain("go before 8");
  });

  it("someone not on the trip can't read its notes or write one", async () => {
    expect((await request(app).get(`/api/experience-notes/city/${cityId}`).set(auth("NAOutsider"))).status).toBe(403);
    const write = await request(app).post("/api/experience-notes").set(auth("NAOutsider")).send({ experienceId: ideaId, content: "hello" });
    expect(write.status).toBe(403);
    expect(await prisma.experienceNote.count({ where: { experienceId: ideaId, content: "hello" } })).toBe(0);
  });

  it("only the author can take a note back", async () => {
    expect((await request(app).delete(`/api/experience-notes/${friendNoteId}`).set(auth("NAPlanner"))).status).toBe(403);
    expect(await prisma.experienceNote.count({ where: { id: friendNoteId } })).toBe(1);
  });

  it("the author takes it back: gone, and History says so", async () => {
    const res = await request(app).delete(`/api/experience-notes/${friendNoteId}`).set(auth("NAFriend"));
    expect(res.status).toBe(200);
    expect(await prisma.experienceNote.count({ where: { id: friendNoteId } })).toBe(0);
    await new Promise((r) => setTimeout(r, 300));
    const logged = await prisma.changeLog.findFirst({ where: { tripId, actionType: "note_removed" } });
    expect(logged?.description).toContain("took back a note on NA Fish Market");
  });

  it("taking it back again says it's not there", async () => {
    expect((await request(app).delete(`/api/experience-notes/${friendNoteId}`).set(auth("NAFriend"))).status).toBe(404);
  });
});

describe("Scout stays with your trips", () => {
  it("refuses a trip you're not on, before doing anything", async () => {
    const res = await request(app).post("/api/chat").set(auth("NAOutsider"))
      .send({ message: "what's on today?", context: { page: "Home", tripId }, history: [] });
    expect(res.status).toBe(403);
  });
});

describe("Scout's idea-note tools (Dec 17 2026: Maybes left Wander, so they save and remove nothing)", () => {
  const as = (name: string) => ({ code: name, displayName: name });
  const GONE = /no longer has a Maybes list/;
  // Counted by this file's authors only — other test files write notes at the same time
  const mine = () => ({ travelerId: { in: NAMES.map((n) => people[n].travelerId) } });

  it("add_idea_note saves nothing: for the group, just for the asker, or named on someone else's trip", async () => {
    const before = await prisma.experienceNote.count({ where: mine() });
    const asked = [
      { tripId, experienceId: ideaId, content: "cash only at the stalls" },
      { tripId, experienceId: ideaId, content: "buy knives here", justForMe: true },
      { tripId: otherTripId, experienceId: otherIdeaId, content: "sneaky" },
    ];
    for (const input of asked) {
      const out = await executeTool("add_idea_note", input, as("NAFriend"));
      expect(out.result.error, input.content).toMatch(GONE);
      expect(out.result.saved, input.content).toBeUndefined();
    }
    expect(await prisma.experienceNote.count({ where: mine() })).toBe(before);
    expect(await prisma.experienceNote.count({ where: { content: "sneaky" } })).toBe(0);
  });

  it("take_back_idea_note removes nothing, the asker's own note included", async () => {
    const note = await prisma.experienceNote.create({ data: { experienceId: ideaId, travelerId: people["NAFriend"].travelerId, content: "cash only at the stalls", visibility: "group" } });
    for (const who of ["NAPlanner", "NAFriend"]) {
      const out = await executeTool("take_back_idea_note", { tripId, experienceId: ideaId, text: "cash only" }, as(who));
      expect(out.result.error, who).toMatch(GONE);
    }
    expect(await prisma.experienceNote.count({ where: { id: note.id } })).toBe(1);
  });
});
