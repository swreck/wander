/**
 * Batch 222 (Dec 2026): what is new on Home's Photos row. A photo's `sharedAt` is when it was last shared with the trip:
 * set whenever `shared` turns true (adding one shared, the one-photo route and Batch 221's many-at-once route), cleared
 * when it is kept back. "Last looked" is kept per person on Wander, stamped by Wander's own clock (a phone whose clock is
 * off can neither hide news nor repeat it): POST /trip-photos/seen { what: "photos" | "news" }, merged into their
 * preferences so the rest stays as it is, and read back with the list. Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-photos-new";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "";
const who: Record<string, { id: string; token: string }> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const sharedAt = async (id: string) => (await prisma.tripPhoto.findUnique({ where: { id }, select: { sharedAt: true } })).sharedAt as Date | null;
const mk = (shared: boolean) => prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who.B222PnKen.id, authorName: "B222PnKen", dayDate: "2026-12-20", shared, image: JPEG, thumb: JPEG } }).then((p: any) => p.id as string);

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B222 New Photos Trip", status: "archived" } })).id;
  for (const name of ["B222PnKen", "B222PnQuinn"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name, preferences: { photos: { share: false }, tour: { offers: 2 } } } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PnKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B222PnQuinn.id, role: "traveler" } });
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("when a photo was shared", () => {
  it("one photo: set when shared, cleared when kept back, set anew when shared again", async () => {
    const id = await mk(false);
    expect(await sharedAt(id)).toBeNull();
    const t0 = Date.now();
    await request(app).patch(`/api/trip-photos/${id}`).set(as("B222PnKen")).send({ shared: true });
    const first = await sharedAt(id);
    expect(first).toBeInstanceOf(Date);
    expect(first!.getTime()).toBeGreaterThanOrEqual(t0 - 1000);
    // (a caption change leaves it as it was)
    await request(app).patch(`/api/trip-photos/${id}`).set(as("B222PnKen")).send({ caption: "the lane" });
    expect((await sharedAt(id))!.getTime()).toBe(first!.getTime());
    // (sharing what is already shared leaves it too)
    await request(app).patch(`/api/trip-photos/${id}`).set(as("B222PnKen")).send({ shared: true });
    expect((await sharedAt(id))!.getTime()).toBe(first!.getTime());
    await request(app).patch(`/api/trip-photos/${id}`).set(as("B222PnKen")).send({ shared: false });
    expect(await sharedAt(id)).toBeNull();
    await new Promise((r) => setTimeout(r, 20));
    await request(app).patch(`/api/trip-photos/${id}`).set(as("B222PnKen")).send({ shared: true });
    expect((await sharedAt(id))!.getTime()).toBeGreaterThan(first!.getTime());
  });

  it("many at once: set on those shared, cleared on those kept back, untouched on those already so", async () => {
    const a = await mk(false), b = await mk(false), c = await mk(true);
    expect((await request(app).patch(`/api/trip-photos/trip/${trip}/share`).set(as("B222PnKen")).send({ ids: [a, b, c], shared: true })).status).toBe(200);
    expect(await sharedAt(a)).toBeInstanceOf(Date);
    expect(await sharedAt(b)).toBeInstanceOf(Date);
    // (c was already shared, before sharedAt existed: it stays as it was, and counts from when it was added)
    expect(await sharedAt(c)).toBeNull();
    expect((await request(app).patch(`/api/trip-photos/trip/${trip}/share`).set(as("B222PnKen")).send({ ids: [a, c], shared: false })).status).toBe(200);
    expect(await sharedAt(a)).toBeNull();
    expect(await sharedAt(c)).toBeNull();
    expect(await sharedAt(b)).toBeInstanceOf(Date);
  });

  it("added shared: set; added just for me: none", async () => {
    const add = (shared: boolean) => request(app).post(`/api/trip-photos/trip/${trip}`).set(as("B222PnKen")).send({ image: JPEG.toString("base64"), thumb: JPEG.toString("base64"), dayDate: "2026-12-21", shared });
    const s = await add(true), m = await add(false);
    expect(await sharedAt(s.body.id)).toBeInstanceOf(Date);
    expect(await sharedAt(m.body.id)).toBeNull();
  });

  it("the list sends it, and when the photo was added", async () => {
    const r = await request(app).get(`/api/trip-photos/trip/${trip}`).set(as("B222PnQuinn"));
    for (const p of r.body.photos) {
      expect("sharedAt" in p).toBe(true);
      expect(typeof p.createdAt).toBe("string");
    }
    expect(r.body.photos.some((p: any) => typeof p.sharedAt === "string")).toBe(true);
  });
});

describe("when this person last looked", () => {
  it("is stamped by Wander's clock, read back with the list, and leaves the rest of their preferences as it was", async () => {
    const before = await request(app).get(`/api/trip-photos/trip/${trip}`).set(as("B222PnQuinn"));
    expect(before.body.seen).toEqual({ photos: null, news: null });
    const t0 = Date.now();
    expect((await request(app).post("/api/trip-photos/seen").set(as("B222PnQuinn")).send({ what: "photos" })).status).toBe(200);
    const mid = (await request(app).get(`/api/trip-photos/trip/${trip}`).set(as("B222PnQuinn"))).body.seen;
    expect(new Date(mid.photos).getTime()).toBeGreaterThanOrEqual(t0 - 1000);
    expect(mid.news).toBeNull();
    expect((await request(app).post("/api/trip-photos/seen").set(as("B222PnQuinn")).send({ what: "news" })).status).toBe(200);
    const after = (await request(app).get(`/api/trip-photos/trip/${trip}`).set(as("B222PnQuinn"))).body.seen;
    expect(typeof after.news).toBe("string");
    expect(after.photos).toBe(mid.photos);
    const prefs = (await prisma.traveler.findUnique({ where: { id: who.B222PnQuinn.id }, select: { preferences: true } })).preferences;
    expect(prefs.tour).toEqual({ offers: 2 });
    expect(prefs.photos).toEqual({ share: false });
    expect(typeof prefs.photosSeenAt).toBe("string");
    expect(typeof prefs.photoNewsSeenAt).toBe("string");
  });

  it("refuses anything else, and someone signed out", async () => {
    expect((await request(app).post("/api/trip-photos/seen").set(as("B222PnQuinn")).send({ what: "everything" })).status).toBe(400);
    expect((await request(app).post("/api/trip-photos/seen").send({ what: "photos" })).status).toBe(401);
  });
});
