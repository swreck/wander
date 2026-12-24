/**
 * Batch 221 (Dec 2026): Andy and Julie, following the trip from home, see what Ken and Larisa share, and nothing else.
 * Ken (Dec 18 2026): "yes to andy and Julie", and his ruling of the same morning on what the others on the trip see:
 * "they're only following [Larisa and] me, not the others."
 *
 * A follower's list holds only photos that are shared AND were added by one of the people they follow (the person whose
 * link they opened and the trip's other planners: the same names their sign-in gives them). The picture itself answers
 * 404 for anything else, exactly as an unknown photo does. Nothing can be added, changed or deleted from home. A
 * traveler's own list is as it was. Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-follower-photos";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient();

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "";
const who: Record<string, { id: string; token: string }> = {};
const ids: Record<string, string> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const listOf = (name: string) => request(app).get(`/api/trip-photos/trip/${trip}`).set(as(name));
/** The picture's address as the server would make it for this viewer (an <img> carries no sign-in) */
const linkFor = (id: string, size: "full" | "thumb", viewer: string) =>
  `/api/trip-photos/image/${id}/${size}?t=${jwt.sign({ photo: id, viewer, iat: Math.floor(Date.now() / 86_400_000) * 86_400 }, process.env.JWT_SECRET!, { expiresIn: "2d" })}`;

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B221 Follower Photos Trip", status: "archived" } })).id;
  for (const name of ["B221FpKen", "B221FpLarisa", "B221FpQuinn", "B221FpAndy"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B221FpKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B221FpLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B221FpQuinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B221FpAndy.id, role: "follower", followsTravelerId: who.B221FpKen.id } });
  const mk = (key: string, name: string, shared: boolean, dayDate: string) =>
    prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who[name].id, authorName: name, dayDate, shared, image: JPEG, thumb: JPEG } }).then((p) => { ids[key] = p.id; });
  await mk("kenShared", "B221FpKen", true, "2026-12-19");
  await mk("kenJustMe", "B221FpKen", false, "2026-12-19");
  await mk("larisaShared", "B221FpLarisa", true, "2026-12-20");
  await mk("quinnShared", "B221FpQuinn", true, "2026-12-20");
  await mk("quinnJustMe", "B221FpQuinn", false, "2026-12-20");
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("a follower's photos", () => {
  it("their list holds Ken's shared and Larisa's shared, and none of the rest", async () => {
    const r = await listOf("B221FpAndy");
    expect(r.status).toBe(200);
    const got = (r.body.photos as { id: string }[]).map((p) => p.id).sort();
    expect(got).toEqual([ids.kenShared, ids.larisaShared].sort());
    expect(r.body.shareDefault).toBe(false);
    for (const p of r.body.photos) expect(p.mine).toBe(false);
  });

  it("the picture of each kept-back kind answers 404 at both sizes, as an unknown photo does", async () => {
    for (const key of ["kenJustMe", "quinnShared", "quinnJustMe"]) {
      for (const size of ["thumb", "full"] as const) {
        const r = await request(app).get(linkFor(ids[key], size, who.B221FpAndy.id));
        expect([key, size, r.status]).toEqual([key, size, 404]);
        expect(r.body).toEqual({ error: "That photo isn't there anymore." });
      }
    }
    const unknown = await request(app).get(linkFor("c0000000000000000000nothere", "thumb", who.B221FpAndy.id));
    expect(unknown.status).toBe(404);
    expect(unknown.body).toEqual({ error: "That photo isn't there anymore." });
  });

  it("the pictures in their list open, at both sizes", async () => {
    const r = await listOf("B221FpAndy");
    for (const p of r.body.photos as { url: string; thumbUrl: string }[]) {
      expect((await request(app).get(p.thumbUrl)).status).toBe(200);
      expect((await request(app).get(p.url)).status).toBe(200);
    }
  });

  it("a photo Ken keeps back afterwards leaves their list, and its picture answers 404", async () => {
    const before = await listOf("B221FpAndy");
    const link = (before.body.photos as { id: string; thumbUrl: string }[]).find((p) => p.id === ids.kenShared)!.thumbUrl;
    expect((await request(app).get(link)).status).toBe(200);
    await prisma.tripPhoto.update({ where: { id: ids.kenShared }, data: { shared: false } });
    try {
      const after = await listOf("B221FpAndy");
      expect((after.body.photos as { id: string }[]).map((p) => p.id)).toEqual([ids.larisaShared]);
      expect((await request(app).get(link)).status).toBe(404);
    } finally {
      await prisma.tripPhoto.update({ where: { id: ids.kenShared }, data: { shared: true } });
    }
  });

  it("adding, changing (one or many) and deleting are refused from home, and change nothing", async () => {
    const add = await request(app).post(`/api/trip-photos/trip/${trip}`).set(as("B221FpAndy"))
      .send({ image: JPEG.toString("base64"), thumb: JPEG.toString("base64"), dayDate: "2026-12-19", shared: true });
    expect(add.status).toBe(403);
    const one = await request(app).patch(`/api/trip-photos/${ids.kenShared}`).set(as("B221FpAndy")).send({ shared: false, caption: "from home" });
    expect([403, 404]).toContain(one.status);
    const many = await request(app).patch(`/api/trip-photos/trip/${trip}/share`).set(as("B221FpAndy")).send({ ids: [ids.kenShared, ids.larisaShared], shared: false });
    expect(many.status).toBe(403);
    const del = await request(app).delete(`/api/trip-photos/${ids.larisaShared}`).set(as("B221FpAndy"));
    expect([403, 404]).toContain(del.status);
    const rows = await prisma.tripPhoto.findMany({ where: { tripId: trip }, select: { id: true, shared: true, caption: true } });
    expect(rows.length).toBe(5);
    expect(rows.find((r) => r.id === ids.kenShared)).toEqual({ id: ids.kenShared, shared: true, caption: null });
    expect(rows.find((r) => r.id === ids.larisaShared)?.shared).toBe(true);
  });

  it("a traveler's own list is as it was: their own, and everyone's shared", async () => {
    const q = await listOf("B221FpQuinn");
    expect(q.status).toBe(200);
    expect((q.body.photos as { id: string }[]).map((p) => p.id).sort()).toEqual([ids.kenShared, ids.larisaShared, ids.quinnShared, ids.quinnJustMe].sort());
    const k = await listOf("B221FpKen");
    expect((k.body.photos as { id: string }[]).map((p) => p.id).sort()).toEqual([ids.kenShared, ids.kenJustMe, ids.larisaShared, ids.quinnShared].sort());
    // (and another traveler's shared photo still opens for a traveler)
    const link = (q.body.photos as { id: string; thumbUrl: string }[]).find((p) => p.id === ids.kenShared)!.thumbUrl;
    expect((await request(app).get(link)).status).toBe(200);
    expect((await request(app).get(linkFor(ids.quinnShared, "thumb", who.B221FpKen.id))).status).toBe(200);
    expect((await request(app).get(linkFor(ids.quinnJustMe, "thumb", who.B221FpKen.id))).status).toBe(404);
  });
});
