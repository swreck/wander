/**
 * Batch 222 (Dec 2026): Andy and Julie, following the trip from home, react to what Ken and Larisa share; nobody else
 * on the trip ever receives a follower's reaction or name, and a follower never receives another traveler's reaction or
 * words. Ken (Dec 18 2026): "yes to andy and Julie", and his ruling the same morning on the others: "they're only
 * following [Larisa and] me, not the others."
 *
 * Who sees whose, inside the one "may this person see this photo" decision (services/tripPhotos maySee):
 * - a traveler sees travelers' reactions on any photo they may see; a traveler other than the followed planners never
 *   receives a follower's reaction or name;
 * - the followed planners see everyone's, followers' included;
 * - a follower sees their own, other followers' of the same people, and the followed planners' own. Never another
 *   traveler's. Followers write no words; they see the followed planners' words under the planners' photos.
 * Every check below is a request signed as that person. Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-follower-photo-reactions";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "";
const who: Record<string, { id: string; token: string }> = {};
const ids: Record<string, string> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const listOf = (name: string) => request(app).get(`/api/trip-photos/trip/${trip}`).set(as(name));
const react = (name: string, photo: string, emoji: string) => request(app).put(`/api/trip-photos/${photo}/reaction`).set(as(name)).send({ emoji });
const photoIn = (body: any, photo: string) => (body.photos as any[]).find((p) => p.id === photo);

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B222 Follower Reactions Trip", status: "archived" } })).id;
  for (const name of ["B222FrKen", "B222FrLarisa", "B222FrQuinn", "B222FrAndy", "B222FrJulie"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222FrKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222FrLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222FrQuinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222FrAndy.id, role: "follower", followsTravelerId: who.B222FrKen.id } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222FrJulie.id, role: "follower", followsTravelerId: who.B222FrKen.id } });
  const mk = (key: string, name: string, shared: boolean) =>
    prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who[name].id, authorName: name, dayDate: "2026-12-20", shared, image: JPEG, thumb: JPEG } }).then((p: any) => { ids[key] = p.id; });
  await mk("kenShared", "B222FrKen", true);
  await mk("kenJustMe", "B222FrKen", false);
  await mk("larisaShared", "B222FrLarisa", true);
  await mk("quinnShared", "B222FrQuinn", true);
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("a follower reacts from home", () => {
  it("to Ken's shared photo, and to Larisa's", async () => {
    expect((await react("B222FrAndy", ids.kenShared, "🤩")).status).toBe(200);
    expect((await react("B222FrAndy", ids.larisaShared, "❤️")).status).toBe(200);
    expect((await react("B222FrJulie", ids.kenShared, "😂")).status).toBe(200);
    expect(await prisma.tripPhotoReaction.count({ where: { travelerId: { in: [who.B222FrAndy.id, who.B222FrJulie.id] } } })).toBe(3);
  });

  it("is refused, as an unknown photo, on another traveler's shared photo and on Ken's just-me", async () => {
    for (const key of ["quinnShared", "kenJustMe"]) {
      const r = await react("B222FrAndy", ids[key], "🤩");
      expect([key, r.status]).toEqual([key, 404]);
      expect(await prisma.tripPhotoReaction.count({ where: { photoId: ids[key] } })).toBe(0);
    }
  });

  it("cannot write words under any photo, by the route or by the service itself", async () => {
    const r = await request(app).post(`/api/trip-photos/${ids.kenShared}/words`).set(as("B222FrAndy")).send({ words: "from home" });
    expect(r.status).toBe(403);
    const { addWords } = await import("../src/services/tripPhotos.js");
    expect(await addWords(ids.kenShared, who.B222FrAndy.id, "B222FrAndy", "from home")).toBeNull();
    expect(await prisma.tripPhotoWords.count({ where: { travelerId: who.B222FrAndy.id } })).toBe(0);
  });
});

describe("who receives whose", () => {
  beforeAll(async () => {
    await react("B222FrQuinn", ids.kenShared, "👎");
    await react("B222FrLarisa", ids.kenShared, "‼️");
    await react("B222FrKen", ids.kenShared, "❓");
    await request(app).post(`/api/trip-photos/${ids.kenShared}/words`).set(as("B222FrQuinn")).send({ words: "Quinn's words here" });
    await request(app).post(`/api/trip-photos/${ids.kenShared}/words`).set(as("B222FrKen")).send({ words: "Ken's own words" });
    await request(app).post(`/api/trip-photos/${ids.kenShared}/words`).set(as("B222FrLarisa")).send({ words: "Larisa's words" });
  });

  it("Ken's list holds the followers' reactions, with their names", async () => {
    const k = photoIn((await listOf("B222FrKen")).body, ids.kenShared);
    expect(k.reactions.map((r: any) => `${r.name} ${r.emoji}`).sort()).toEqual(["B222FrAndy 🤩", "B222FrJulie 😂", "B222FrKen ❓", "B222FrLarisa ‼️", "B222FrQuinn 👎"].sort());
    const l = photoIn((await listOf("B222FrLarisa")).body, ids.larisaShared);
    expect(l.reactions.map((r: any) => `${r.name} ${r.emoji}`)).toEqual(["B222FrAndy ❤️"]);
  });

  it("another traveler's list of the same photo holds no follower's reaction, by emoji or by name", async () => {
    const body = (await listOf("B222FrQuinn")).body;
    const q = photoIn(body, ids.kenShared);
    expect(q.reactions.map((r: any) => `${r.name} ${r.emoji}`).sort()).toEqual(["B222FrKen ❓", "B222FrLarisa ‼️", "B222FrQuinn 👎"].sort());
    const all = JSON.stringify(body);
    for (const kept of ["🤩", "B222FrAndy", "B222FrJulie", who.B222FrAndy.id, who.B222FrJulie.id]) expect(all).not.toContain(kept);
    expect(photoIn(body, ids.larisaShared).reactions).toEqual([]);
  });

  it("a follower's list holds no other traveler's reaction or words; it holds theirs, the other follower's, and Ken's and Larisa's", async () => {
    const body = (await listOf("B222FrAndy")).body;
    const a = photoIn(body, ids.kenShared);
    expect(a.reactions.map((r: any) => `${r.name} ${r.emoji} ${r.mine}`).sort()).toEqual(["B222FrAndy 🤩 true", "B222FrJulie 😂 false", "B222FrKen ❓ false", "B222FrLarisa ‼️ false"].sort());
    expect(a.words.map((w: any) => `${w.name}: ${w.words}`)).toEqual(["B222FrKen: Ken's own words", "B222FrLarisa: Larisa's words"]);
    const all = JSON.stringify(body);
    for (const kept of ["👎", "B222FrQuinn", "Quinn's words here", who.B222FrQuinn.id]) expect(all).not.toContain(kept);
  });

  it("a follower can take their own reaction off, and nothing else", async () => {
    expect((await request(app).delete(`/api/trip-photos/${ids.larisaShared}/reaction`).set(as("B222FrAndy"))).status).toBe(200);
    expect(await prisma.tripPhotoReaction.count({ where: { photoId: ids.larisaShared } })).toBe(0);
    const w = await prisma.tripPhotoWords.findFirst({ where: { photoId: ids.kenShared, travelerId: who.B222FrKen.id } });
    expect((await request(app).delete(`/api/trip-photos/words/${w.id}`).set(as("B222FrAndy"))).status).toBe(403);
    expect(await prisma.tripPhotoWords.count({ where: { id: w.id } })).toBe(1);
  });
});
