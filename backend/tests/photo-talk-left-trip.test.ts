/**
 * Batch 222 (Dec 2026): a reaction or words whose author is no longer on the trip at all reaches no one.
 * The one reader's finding: the per-person rule knew an author as a follower only while their follower row existed, so
 * once that row was gone their reaction and name reached every traveler. No screen removes a row today; a script can,
 * and "stop following" one day will. The rule now fails closed: an author with no row on the trip is heard by nobody
 * but themself. Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-photo-talk-left-trip";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "", photo = "";
const who: Record<string, { id: string; token: string }> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const talkOf = async (name: string) => {
  const r = await request(app).get(`/api/trip-photos/trip/${trip}`).set(as(name));
  expect(r.status).toBe(200);
  const p = r.body.photos.find((x: any) => x.id === photo);
  return { reactions: p.reactions.map((x: any) => `${x.name} ${x.emoji}`), words: p.words.map((x: any) => `${x.name}: ${x.words}`) };
};

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B222 Left Trip", status: "archived" } })).id;
  for (const name of ["B222LtKen", "B222LtQuinn", "B222LtGone", "B222LtWent"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222LtKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222LtQuinn.id, role: "traveler" } });
  photo = (await prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who.B222LtKen.id, authorName: "B222LtKen", dayDate: "2026-12-20", shared: true, image: JPEG, thumb: JPEG } })).id;
  // Gone followed from home and reacted; Went travelled and wrote. Neither has a row on the trip any more.
  await prisma.tripPhotoReaction.create({ data: { photoId: photo, travelerId: who.B222LtGone.id, emoji: "🤩" } });
  await prisma.tripPhotoWords.create({ data: { photoId: photo, travelerId: who.B222LtWent.id, authorName: "B222LtWent", words: "what a lane" } });
  await prisma.tripPhotoReaction.create({ data: { photoId: photo, travelerId: who.B222LtQuinn.id, emoji: "😂" } });
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("what someone no longer on the trip said about a photo", () => {
  it("reaches no traveler and no planner; what people on the trip said still does", async () => {
    for (const name of ["B222LtQuinn", "B222LtKen"]) {
      const t = await talkOf(name);
      expect(t.reactions).toEqual(["B222LtQuinn 😂"]);
      expect(t.words).toEqual([]);
    }
  });
});
