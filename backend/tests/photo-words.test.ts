/**
 * Batch 222 (Dec 2026): a few words under a shared photo. Ken (Dec 18 2026), asking for photos that trigger discussion:
 * "Think about optimizing for them from home AND [another family] sharing and getting excited about sharing and
 * triggering discussion", and to the five ideas: "all your suggestions".
 *
 * Up to 280 characters, kept exactly as written. The writer can remove their own; the photo's taker can remove any under
 * their photo; nobody else can. Only on a shared photo the person may see. Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-photo-words";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "";
const who: Record<string, { id: string; token: string }> = {};
const ids: Record<string, string> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const listOf = (name: string) => request(app).get(`/api/trip-photos/trip/${trip}`).set(as(name));
const write = (name: string, photo: string, words: unknown) => request(app).post(`/api/trip-photos/${photo}/words`).set(as(name)).send({ words });
const remove = (name: string, wordsId: string) => request(app).delete(`/api/trip-photos/words/${wordsId}`).set(as(name));
const wordsIn = (body: any, photo: string) => (body.photos as any[]).find((p) => p.id === photo)?.words;

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B222 Words Trip", status: "archived" } })).id;
  for (const name of ["B222PwKen", "B222PwLarisa", "B222PwQuinn"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PwKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PwLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PwQuinn.id, role: "traveler" } });
  const mk = (key: string, name: string, shared: boolean) =>
    prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who[name].id, authorName: name, dayDate: "2026-12-20", shared, image: JPEG, thumb: JPEG } }).then((p: any) => { ids[key] = p.id; });
  await mk("kenShared", "B222PwKen", true);
  await mk("kenJustMe", "B222PwKen", false);
  await mk("quinnJustMe", "B222PwQuinn", false);
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("a few words under a shared photo", () => {
  it("are written and listed, oldest first, kept exactly as written", async () => {
    const first = await write("B222PwQuinn", ids.kenShared, "that's my noodle face 🍜");
    expect(first.status).toBe(200);
    expect(typeof first.body.id).toBe("string");
    const second = await write("B222PwLarisa", ids.kenShared, "  Two spaces, then this.  ");
    expect(second.status).toBe(200);
    const k = await listOf("B222PwKen");
    const w = wordsIn(k.body, ids.kenShared) as any[];
    expect(w.map((x) => [x.name, x.words, x.mine])).toEqual([["B222PwQuinn", "that's my noodle face 🍜", false], ["B222PwLarisa", "  Two spaces, then this.  ", false]]);
    for (const x of w) { expect(typeof x.id).toBe("string"); expect(typeof x.at).toBe("string"); }
    const q = await listOf("B222PwQuinn");
    expect((wordsIn(q.body, ids.kenShared) as any[]).map((x) => x.mine)).toEqual([true, false]);
  });

  it("take 280 characters and refuse the 281st, and refuse nothing at all", async () => {
    expect((await write("B222PwQuinn", ids.kenShared, "a".repeat(280))).status).toBe(200);
    // (an emoji is one character, as the person counts it)
    expect((await write("B222PwQuinn", ids.kenShared, "😀".repeat(280))).status).toBe(200);
    const before = await prisma.tripPhotoWords.count({ where: { photoId: ids.kenShared } });
    for (const bad of ["a".repeat(281), "😀".repeat(281), "", "   ", 7, null, undefined]) {
      const r = await write("B222PwQuinn", ids.kenShared, bad);
      expect([String(bad).slice(0, 8), r.status]).toEqual([String(bad).slice(0, 8), 400]);
    }
    expect(await prisma.tripPhotoWords.count({ where: { photoId: ids.kenShared } })).toBe(before);
  });

  it("only on a shared photo the person may see: anything else answers 404", async () => {
    for (const [name, key] of [["B222PwQuinn", "kenJustMe"], ["B222PwKen", "kenJustMe"], ["B222PwKen", "quinnJustMe"]]) {
      const r = await write(name, ids[key], "hello");
      expect([name, key, r.status]).toEqual([name, key, 404]);
    }
    expect((await write("B222PwQuinn", "c0000000000000000000nothere", "hello")).status).toBe(404);
  });

  it("the writer removes their own", async () => {
    const w = await write("B222PwQuinn", ids.kenShared, "mine to take back");
    expect((await remove("B222PwQuinn", w.body.id)).status).toBe(200);
    expect(await prisma.tripPhotoWords.count({ where: { id: w.body.id } })).toBe(0);
  });

  it("the photo's taker removes another person's", async () => {
    const w = await write("B222PwLarisa", ids.kenShared, "his photo, her words");
    expect((await remove("B222PwKen", w.body.id)).status).toBe(200);
    expect(await prisma.tripPhotoWords.count({ where: { id: w.body.id } })).toBe(0);
  });

  it("a third person cannot, and the words stay", async () => {
    const w = await write("B222PwQuinn", ids.kenShared, "only Quinn or the taker");
    const r = await remove("B222PwLarisa", w.body.id);
    expect(r.status).toBe(404);
    expect(await prisma.tripPhotoWords.count({ where: { id: w.body.id } })).toBe(1);
    expect((await remove("B222PwLarisa", "c0000000000000000000nothere")).status).toBe(404);
  });

  it("a photo kept back sends no words and keeps them; shared again, they are back", async () => {
    const n = (wordsIn((await listOf("B222PwKen")).body, ids.kenShared) as any[]).length;
    expect(n).toBeGreaterThan(0);
    await request(app).patch(`/api/trip-photos/${ids.kenShared}`).set(as("B222PwKen")).send({ shared: false });
    expect(wordsIn((await listOf("B222PwKen")).body, ids.kenShared)).toEqual([]);
    await request(app).patch(`/api/trip-photos/${ids.kenShared}`).set(as("B222PwKen")).send({ shared: true });
    expect((wordsIn((await listOf("B222PwKen")).body, ids.kenShared) as any[]).length).toBe(n);
  });
});
