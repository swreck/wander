/**
 * Batch 222 (Dec 2026): reactions on a shared photo, as in the iPhone's Messages. Ken (Dec 18 2026): "Write it. And not
 * just heart. Copy the full flexible emoji options in iPhone iMessage."
 *
 * One reaction a person, a photo: a new choice replaces theirs; DELETE takes it off. Exactly one emoji, nothing else. A
 * photo the person may not see (someone's "just me", their own "just me", another trip's, an unknown id) answers 404 as
 * an unknown photo does. The list gives each photo its reactions, already filtered for the caller. A photo kept back keeps
 * its reaction rows; they are simply not sent while it is not shared. Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-photo-reactions";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "", otherTrip = "";
const who: Record<string, { id: string; token: string }> = {};
const ids: Record<string, string> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const listOf = (name: string) => request(app).get(`/api/trip-photos/trip/${trip}`).set(as(name));
const react = (name: string, photo: string, emoji: unknown) => request(app).put(`/api/trip-photos/${photo}/reaction`).set(as(name)).send({ emoji });
const unreact = (name: string, photo: string) => request(app).delete(`/api/trip-photos/${photo}/reaction`).set(as(name));
const rowsOn = (photo: string) => prisma.tripPhotoReaction.findMany({ where: { photoId: photo }, select: { travelerId: true, emoji: true } });
const reactionsIn = (body: any, photo: string) => (body.photos as any[]).find((p) => p.id === photo)?.reactions;

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B222 Reactions Trip", status: "archived" } })).id;
  otherTrip = (await prisma.trip.create({ data: { name: "B222 Reactions Other Trip", status: "archived" } })).id;
  for (const name of ["B222PrKen", "B222PrLarisa", "B222PrQuinn", "B222PrOutsider"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PrKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PrLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PrQuinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: otherTrip, travelerId: who.B222PrOutsider.id, role: "owner" } });
  const mk = (key: string, name: string, shared: boolean, tripId = trip) =>
    prisma.tripPhoto.create({ data: { tripId, travelerId: who[name].id, authorName: name, dayDate: "2026-12-20", shared, image: JPEG, thumb: JPEG } }).then((p: any) => { ids[key] = p.id; });
  await mk("kenShared", "B222PrKen", true);
  await mk("kenJustMe", "B222PrKen", false);
  await mk("quinnShared", "B222PrQuinn", true);
  await mk("quinnJustMe", "B222PrQuinn", false);
  await mk("outsiderShared", "B222PrOutsider", true, otherTrip);
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: { in: [trip, otherTrip] } } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("reacting to a shared photo", () => {
  it("is put, replaced by a new choice, and taken off", async () => {
    const put = await react("B222PrQuinn", ids.kenShared, "❤️");
    expect(put.status).toBe(200);
    expect(await rowsOn(ids.kenShared)).toEqual([{ travelerId: who.B222PrQuinn.id, emoji: "❤️" }]);
    expect((await react("B222PrQuinn", ids.kenShared, "👍")).status).toBe(200);
    expect(await rowsOn(ids.kenShared)).toEqual([{ travelerId: who.B222PrQuinn.id, emoji: "👍" }]);
    expect((await unreact("B222PrQuinn", ids.kenShared)).status).toBe(200);
    expect(await rowsOn(ids.kenShared)).toEqual([]);
    // (taking off what isn't there is no error)
    expect((await unreact("B222PrQuinn", ids.kenShared)).status).toBe(200);
  });

  it("its taker can react to their own shared photo", async () => {
    expect((await react("B222PrKen", ids.kenShared, "😂")).status).toBe(200);
    expect(await rowsOn(ids.kenShared)).toEqual([{ travelerId: who.B222PrKen.id, emoji: "😂" }]);
    await unreact("B222PrKen", ids.kenShared);
  });

  it("takes any one emoji: Messages' six, a flag, a keycap, a family, a newer face", async () => {
    for (const e of ["❤️", "👍", "👎", "😂", "‼️", "❓", "🇻🇳", "1️⃣", "👩‍👩‍👧", "🫨", "🤩", "🍜"]) {
      const r = await react("B222PrLarisa", ids.kenShared, e);
      expect([e, r.status]).toEqual([e, 200]);
      expect((await rowsOn(ids.kenShared)).map((x: any) => x.emoji)).toEqual([e]);
    }
    await unreact("B222PrLarisa", ids.kenShared);
  });

  it("refuses two emoji, a letter, an empty string, forty emoji, and anything not a string, and keeps nothing", async () => {
    for (const bad of ["❤️👍", "a", "", "😀".repeat(40), " ", "❤️ ", 5, null, undefined, ["❤️"]]) {
      const r = await react("B222PrQuinn", ids.kenShared, bad);
      expect([JSON.stringify(bad), r.status]).toEqual([JSON.stringify(bad), 400]);
    }
    expect(await rowsOn(ids.kenShared)).toEqual([]);
  });

  it("a server whose Unicode is older than the phone's emoji still takes a newer one, and still refuses the rest", async () => {
    const { oneEmoji } = await import("../src/services/tripPhotos.js");
    for (const rgi of [undefined, null]) {
      for (const e of ["❤️", "‼️", "❓", "🇻🇳", "1️⃣", "#️⃣", "👩‍👩‍👧", "🐦‍🔥", "🍋‍🟩", "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "🤩"]) expect([e, rgi, oneEmoji(e, rgi as any)]).toEqual([e, rgi, true]);
      for (const bad of ["❤️👍", "a", "1", "", "😀".repeat(40), "❤️ ", "ab", "🇻🇳🇯🇵"]) expect([bad, rgi, oneEmoji(bad, rgi as any)]).toEqual([bad, rgi, false]);
    }
  });

  it("a photo the person may not see answers 404, exactly as an unknown photo does", async () => {
    const unknown = await react("B222PrQuinn", "c0000000000000000000nothere", "❤️");
    expect(unknown.status).toBe(404);
    for (const [name, key] of [["B222PrKen", "quinnJustMe"], ["B222PrQuinn", "kenJustMe"], ["B222PrKen", "kenJustMe"], ["B222PrQuinn", "outsiderShared"], ["B222PrOutsider", "kenShared"]]) {
      const r = await react(name, ids[key], "❤️");
      expect([name, key, r.status, r.body]).toEqual([name, key, 404, unknown.body]);
      const d = await unreact(name, ids[key]);
      expect([name, key, d.status]).toEqual([name, key, 404]);
    }
    expect(await prisma.tripPhotoReaction.count({ where: { photoId: { in: [ids.quinnJustMe, ids.kenJustMe, ids.outsiderShared] } } })).toBe(0);
  });
});

describe("what the list sends", () => {
  it("each photo's reactions, with each person's name and which is mine", async () => {
    await react("B222PrLarisa", ids.kenShared, "❤️");
    await react("B222PrQuinn", ids.kenShared, "❤️");
    await react("B222PrKen", ids.kenShared, "😂");
    const k = await listOf("B222PrKen");
    expect(k.status).toBe(200);
    const kr = reactionsIn(k.body, ids.kenShared) as any[];
    expect(kr.map((r) => [r.emoji, r.name, r.mine]).sort()).toEqual([["❤️", "B222PrLarisa", false], ["❤️", "B222PrQuinn", false], ["😂", "B222PrKen", true]].sort());
    for (const r of kr) expect(typeof r.at).toBe("string");
    const q = await listOf("B222PrQuinn");
    const qr = reactionsIn(q.body, ids.kenShared) as any[];
    expect(qr.filter((r) => r.mine).map((r) => [r.emoji, r.name])).toEqual([["❤️", "B222PrQuinn"]]);
    expect(qr.length).toBe(3);
    // (a photo with none: an empty list)
    expect(reactionsIn(q.body, ids.quinnShared)).toEqual([]);
  });

  it("a photo kept back sends no reactions, keeps them, and has them again when shared again", async () => {
    expect((await request(app).patch(`/api/trip-photos/${ids.kenShared}`).set(as("B222PrKen")).send({ shared: false })).status).toBe(200);
    const k = await listOf("B222PrKen");
    expect(reactionsIn(k.body, ids.kenShared)).toEqual([]);
    expect(JSON.stringify((k.body.photos as any[]).find((p) => p.id === ids.kenShared))).not.toContain("B222PrQuinn");
    expect((await rowsOn(ids.kenShared)).length).toBe(3);
    // (and while it is just his, nobody can react to it)
    expect((await react("B222PrQuinn", ids.kenShared, "👍")).status).toBe(404);
    // (shared again, by the many-at-once route this time)
    expect((await request(app).patch(`/api/trip-photos/trip/${trip}/share`).set(as("B222PrKen")).send({ ids: [ids.kenShared], shared: true })).status).toBe(200);
    const again = await listOf("B222PrKen");
    expect((reactionsIn(again.body, ids.kenShared) as any[]).length).toBe(3);
    expect((await rowsOn(ids.kenShared)).map((r: any) => r.emoji).sort()).toEqual(["❤️", "❤️", "😂"]);
  });

  it("a photo deleted takes its reactions with it", async () => {
    const p = await prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who.B222PrQuinn.id, authorName: "B222PrQuinn", dayDate: "2026-12-21", shared: true, image: JPEG, thumb: JPEG } });
    await react("B222PrKen", p.id, "🤩");
    expect((await request(app).delete(`/api/trip-photos/${p.id}`).set(as("B222PrQuinn"))).status).toBe(200);
    expect(await prisma.tripPhotoReaction.count({ where: { photoId: p.id } })).toBe(0);
  });
});
