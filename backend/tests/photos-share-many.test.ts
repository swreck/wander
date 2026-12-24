/**
 * Batch 221 (Dec 2026): choose photos like the iPhone does. Ken (Dec 18 2026): "Make sharing a flexible feature: one,
 * all, or select in a way similar to iPhone photo app selection from all available photos".
 *
 * One request shares or keeps back many of a person's own photos: PATCH /api/trip-photos/trip/:tripId/share with
 * { ids, shared }. Only the caller's own photos on that trip change; an id that is someone else's, or another trip's, is
 * left alone and never named back. Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-photos-share-many";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient();

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 0xff, 0xd9]);
let trip = "", otherTrip = "";
const who: Record<string, { id: string; token: string }> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const share = (name: string, body: unknown, tripId = trip) => request(app).patch(`/api/trip-photos/trip/${tripId}/share`).set(as(name)).send(body as object);
const photo = (tripId: string, name: string, shared: boolean, dayDate = "2026-12-19") =>
  prisma.tripPhoto.create({ data: { tripId, travelerId: who[name].id, authorName: name, dayDate, shared, image: JPEG, thumb: JPEG } }).then((p) => p.id);
const sharedOf = async (ids: string[]) => Object.fromEntries((await prisma.tripPhoto.findMany({ where: { id: { in: ids } }, select: { id: true, shared: true } })).map((r) => [r.id, r.shared]));

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B221 Share Many Trip", status: "archived" } })).id;
  otherTrip = (await prisma.trip.create({ data: { name: "B221 Share Many Other Trip", status: "archived" } })).id;
  for (const name of ["B221SmKen", "B221SmLarisa", "B221SmOutsider"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B221SmKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B221SmLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: otherTrip, travelerId: who.B221SmKen.id, role: "owner" } });
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: { in: [trip, otherTrip] } } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("sharing many of my photos at once", () => {
  it("mine flip both ways, and the answer counts only the ones that changed", async () => {
    const a = await photo(trip, "B221SmKen", false), b = await photo(trip, "B221SmKen", false), c = await photo(trip, "B221SmKen", true);
    const on = await share("B221SmKen", { ids: [a, b, c], shared: true });
    expect(on.status).toBe(200);
    expect(on.body.changed).toBe(2);
    expect([...on.body.ids].sort()).toEqual([a, b, c].sort());
    expect(await sharedOf([a, b, c])).toEqual({ [a]: true, [b]: true, [c]: true });
    const off = await share("B221SmKen", { ids: [a, c], shared: false });
    expect(off.status).toBe(200);
    expect(off.body.changed).toBe(2);
    expect(await sharedOf([a, b, c])).toEqual({ [a]: false, [b]: true, [c]: false });
  });

  it("another traveler's id in the list is left alone and not named", async () => {
    const mine = await photo(trip, "B221SmKen", false), hers = await photo(trip, "B221SmLarisa", false), hersShared = await photo(trip, "B221SmLarisa", true);
    const r = await share("B221SmKen", { ids: [mine, hers, hersShared], shared: true });
    expect(r.status).toBe(200);
    expect(r.body.ids).toEqual([mine]);
    expect(r.body.changed).toBe(1);
    expect(JSON.stringify(r.body)).not.toContain(hers);
    expect(JSON.stringify(r.body)).not.toContain(hersShared);
    expect(await sharedOf([mine, hers, hersShared])).toEqual({ [mine]: true, [hers]: false, [hersShared]: true });
    // (and the other way: her shared one stays shared when he asks to keep it back)
    await share("B221SmKen", { ids: [hersShared], shared: false });
    expect((await sharedOf([hersShared]))[hersShared]).toBe(true);
  });

  it("ids of another trip are left alone, even his own there", async () => {
    const elsewhere = await photo(otherTrip, "B221SmKen", false);
    const here = await photo(trip, "B221SmKen", false);
    const r = await share("B221SmKen", { ids: [elsewhere, here], shared: true });
    expect(r.status).toBe(200);
    expect(r.body.ids).toEqual([here]);
    expect(await sharedOf([elsewhere, here])).toEqual({ [elsewhere]: false, [here]: true });
  });

  it("an id that does not exist changes nothing and is not an error", async () => {
    const r = await share("B221SmKen", { ids: ["c0000000000000000000nothere"], shared: true });
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ changed: 0, ids: [] });
  });

  it("0 ids, 501 ids, ids that are not text, and a missing yes-or-no are refused", async () => {
    const one = await photo(trip, "B221SmKen", false);
    expect((await share("B221SmKen", { ids: [], shared: true })).status).toBe(400);
    expect((await share("B221SmKen", { ids: Array.from({ length: 501 }, (_, i) => `c${String(i).padStart(24, "0")}`), shared: true })).status).toBe(400);
    expect((await share("B221SmKen", { ids: [one, 7], shared: true })).status).toBe(400);
    expect((await share("B221SmKen", { ids: "everything", shared: true })).status).toBe(400);
    expect((await share("B221SmKen", { ids: [one] })).status).toBe(400);
    expect((await share("B221SmKen", { ids: [one], shared: "yes" })).status).toBe(400);
    expect((await sharedOf([one]))[one]).toBe(false);
    // (500 is the most: allowed)
    const r = await share("B221SmKen", { ids: [one, ...Array.from({ length: 499 }, (_, i) => `c${String(i).padStart(24, "0")}`)], shared: true });
    expect(r.status).toBe(200);
    expect((await sharedOf([one]))[one]).toBe(true);
  });

  it("someone not on the trip is refused and changes nothing", async () => {
    const his = await photo(trip, "B221SmKen", false);
    const r = await share("B221SmOutsider", { ids: [his], shared: true });
    expect(r.status).toBe(403);
    expect((await sharedOf([his]))[his]).toBe(false);
  });

  it("signed out is refused", async () => {
    const his = await photo(trip, "B221SmKen", false);
    const r = await request(app).patch(`/api/trip-photos/trip/${trip}/share`).send({ ids: [his], shared: true });
    expect(r.status).toBe(401);
    expect((await sharedOf([his]))[his]).toBe(false);
  });

  it("the one-photo change still works, and \"trip\" is never read as a photo's id", async () => {
    const one = await photo(trip, "B221SmKen", false);
    expect((await request(app).patch(`/api/trip-photos/${one}`).set(as("B221SmKen")).send({ shared: true })).status).toBe(200);
    expect((await sharedOf([one]))[one]).toBe(true);
    expect((await request(app).patch("/api/trip-photos/trip").set(as("B221SmKen")).send({ shared: true })).status).toBe(404);
  });
});
