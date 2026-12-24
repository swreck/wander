/**
 * Batch 222 (Dec 2026): when someone reacts to a photo or writes under it, the others' open screens are told to ask
 * again, by the trip's live stream (routes/sse.ts broadcastChange), which every member's phone listens to, a follower's
 * included. That news carries no name and no code: a follower's reaction and name reach only Ken and Larisa (by the
 * list, filtered per person), and a follower never receives another traveler's reaction or words, not even who just
 * did something. Ken's ruling, Dec 18 2026: "they're only following [Larisa and] me, not the others."
 * Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

const sent: any[] = [];
vi.mock("../src/routes/sse.js", async (importOriginal) => {
  const real: any = await importOriginal();
  return { ...real, broadcastChange: (tripId: string, data: any) => { sent.push({ tripId, ...data }); } };
});

process.env.JWT_SECRET = "test-secret-photo-talk-broadcast";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "", photo = "";
const who: Record<string, { id: string; token: string }> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B222 Broadcast Trip", status: "archived" } })).id;
  for (const name of ["B222PbKen", "B222PbQuinn", "B222PbAndy"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PbKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PbQuinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PbAndy.id, role: "follower", followsTravelerId: who.B222PbKen.id } });
  photo = (await prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who.B222PbKen.id, authorName: "B222PbKen", dayDate: "2026-12-20", shared: true, image: JPEG, thumb: JPEG } })).id;
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("the live stream's news of a reaction or words", () => {
  it("tells open screens to ask again, with no name and no code", async () => {
    sent.length = 0;
    expect((await request(app).put(`/api/trip-photos/${photo}/reaction`).set(as("B222PbAndy")).send({ emoji: "🤩" })).status).toBe(200);
    expect((await request(app).delete(`/api/trip-photos/${photo}/reaction`).set(as("B222PbAndy"))).status).toBe(200);
    expect((await request(app).put(`/api/trip-photos/${photo}/reaction`).set(as("B222PbQuinn")).send({ emoji: "😂" })).status).toBe(200);
    const w = await request(app).post(`/api/trip-photos/${photo}/words`).set(as("B222PbQuinn")).send({ words: "from the trip" });
    expect(w.status).toBe(200);
    expect((await request(app).delete(`/api/trip-photos/words/${w.body.id}`).set(as("B222PbKen"))).status).toBe(200);
    const ours = sent.filter((s) => s.tripId === trip);
    expect(ours.length).toBe(5);
    for (const s of ours) {
      expect(s.quiet).toBe(true);
      expect(JSON.stringify(s)).not.toMatch(/B222Pb/);
      expect(s.displayName).toBe("");
      expect(s.userCode).toBe("");
    }
  });
});
