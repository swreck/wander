/**
 * Batch 248 (Dec 2026): the chaos around deleting a trip photo, as the Photos select bar now does it for several at once
 * (one DELETE /api/trip-photos/:id per photo, the route the viewer's "Delete for good" has always used). Ken (Dec 24
 * 2026): "From this spot, can a user delete from wander? There should be a way. Perhaps next to "share," with
 * confirmation."
 *
 * Written from the person: Ken in Hanoi after dinner chooses three blurred near-duplicates and a photo of Quinn's, and
 * taps "Delete for good".
 * - His three go, with their reactions and words; Quinn's stays, and the server refuses it as for an unknown photo.
 * - A repeated call, or a photo already deleted elsewhere (his other phone), answers 404; the bar counts that as gone.
 * - An id that never was answers 404 too, and touches nothing.
 * - Someone following from home is refused by the follower gate, and nothing goes.
 * - A shared photo's going reaches the others' open screens by the live stream.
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

process.env.JWT_SECRET = "test-secret-photo-delete";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const jpeg = (mark: number) => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, mark, mark, 0xff, 0xd9]);

let trip = "";
const who: Record<string, { id: string; token: string }> = {};
const ids: Record<string, string> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const del = (name: string, id: string) => request(app).delete(`/api/trip-photos/${id}`).set(as(name));
const listOf = (name: string) => request(app).get(`/api/trip-photos/trip/${trip}`).set(as(name));
const there = async (id: string) => !!(await prisma.tripPhoto.findUnique({ where: { id }, select: { id: true } }));

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B248 Delete Trip", status: "archived" } })).id;
  for (const name of ["B248DlKen", "B248DlLarisa", "B248DlQuinn", "B248DlAndy"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B248DlKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B248DlLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B248DlQuinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B248DlAndy.id, role: "follower", followsTravelerId: who.B248DlKen.id } });
  const mk = (key: string, name: string, shared: boolean, n: number) =>
    prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who[name].id, authorName: name, dayDate: "2026-12-24", takenAt: `2026-12-24T19:${String(10 + n)}`, shared,
      sharedAt: shared ? new Date("2026-12-24T12:00:00Z") : null, image: jpeg(n), thumb: jpeg(n + 50), width: 1800, height: 1350 } }).then((p: any) => { ids[key] = p.id; });
  await mk("dinner1", "B248DlKen", true, 1);
  await mk("dinner2", "B248DlKen", true, 2);
  await mk("dinner3", "B248DlKen", false, 3);
  await mk("keeper", "B248DlKen", true, 4);
  await mk("quinns", "B248DlQuinn", true, 5);
  await prisma.tripPhotoReaction.create({ data: { photoId: ids.dinner1, travelerId: who.B248DlLarisa.id, emoji: "❤️" } });
  await prisma.tripPhotoWords.create({ data: { photoId: ids.dinner1, travelerId: who.B248DlQuinn.id, authorName: "B248DlQuinn", words: "Blurry but fun" } });
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("Batch 248: deleting several of one's own photos, one call each", () => {
  it("someone following from home is refused, and nothing goes", async () => {
    const r = await del("B248DlAndy", ids.dinner1);
    expect(r.status).toBe(403);
    expect(await there(ids.dinner1)).toBe(true);
  });
  it("someone else's photo is refused as for an unknown one, and stays", async () => {
    const r = await del("B248DlKen", ids.quinns);
    expect(r.status).toBe(404);
    expect(await there(ids.quinns)).toBe(true);
    expect((await del("B248DlLarisa", ids.dinner2)).status).toBe(404);
    expect(await there(ids.dinner2)).toBe(true);
  });
  it("an id that never was answers 404 and touches nothing", async () => {
    const before = await prisma.tripPhoto.count({ where: { tripId: trip } });
    expect((await del("B248DlKen", "not-a-photo-id")).status).toBe(404);
    expect(await prisma.tripPhoto.count({ where: { tripId: trip } })).toBe(before);
  });
  it("his three go at once, with their reactions and words; his fourth and Quinn's stay", async () => {
    sent.length = 0;
    const rs = await Promise.all([ids.dinner1, ids.dinner2, ids.dinner3].map((id) => del("B248DlKen", id)));
    expect(rs.map((r) => r.status)).toEqual([200, 200, 200]);
    for (const k of ["dinner1", "dinner2", "dinner3"]) expect(await there(ids[k])).toBe(false);
    expect(await there(ids.keeper)).toBe(true);
    expect(await there(ids.quinns)).toBe(true);
    expect(await prisma.tripPhotoReaction.count({ where: { photoId: ids.dinner1 } })).toBe(0);
    expect(await prisma.tripPhotoWords.count({ where: { photoId: ids.dinner1 } })).toBe(0);
    // (the list read back is three shorter, for him and for Quinn)
    const ken = (await listOf("B248DlKen")).body.photos.map((p: any) => p.id);
    expect(ken).not.toContain(ids.dinner1);
    expect(ken).toContain(ids.keeper);
    expect(ken).toContain(ids.quinns);
    expect(ken.length).toBe(2);
    const quinn = (await listOf("B248DlQuinn")).body.photos.map((p: any) => p.id);
    expect(quinn.sort()).toEqual([ids.keeper, ids.quinns].sort());
    // (two were shared: the others' open screens hear of it)
    expect(sent.filter((s) => s.tripId === trip).length).toBeGreaterThanOrEqual(1);
  });
  it("a repeated call, or a photo already deleted elsewhere, answers 404 and changes nothing", async () => {
    const before = await prisma.tripPhoto.count({ where: { tripId: trip } });
    expect((await del("B248DlKen", ids.dinner1)).status).toBe(404);
    expect((await del("B248DlKen", ids.dinner3)).status).toBe(404);
    expect(await prisma.tripPhoto.count({ where: { tripId: trip } })).toBe(before);
  });
});
