/**
 * Batch 219 (Dec 2026): a simple crop on a trip photo. Ken (Dec 17 2026): "Can you add simple crops function to all
 * photos to pull in from sides and corners instead of just each corner individually."
 *
 * Written before the route existed, from the person: Ken in Hanoi has a photo with something at its edge he wants gone
 * before he shares it. He opens it, taps Crop, pulls a side and a corner in, and saves.
 * - The photo stays the same photo: same id, day, caption, shared or just-me, reactions and words. Its picture and
 *   thumbnail are replaced. The FIRST picture is kept, always (CLAUDE.md §6: "the original always kept"), and a second
 *   crop never replaces it.
 * - "Back to the whole photo" puts the first picture back.
 * - Only the taker crops. Another traveler is answered exactly as for an unknown photo; someone following from home is
 *   refused by the follower gate. The first picture's address answers only the taker; anyone else, 404 as unknown.
 * - Others' open screens catch up by the live stream, and its news names no one.
 * Invented trip and people, nothing real.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import { PrismaClient } from "@prisma/client";

const sent: any[] = [];
vi.mock("../src/routes/sse.js", async (importOriginal) => {
  const real: any = await importOriginal();
  return { ...real, broadcastChange: (tripId: string, data: any) => { sent.push({ tripId, ...data }); } };
});

process.env.JWT_SECRET = "test-secret-photo-crop";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

/** A JPEG's first bytes, then a mark of which picture it is */
const jpeg = (mark: number) => Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, mark, mark, 0xff, 0xd9]);
const FIRST = jpeg(1), FIRST_T = jpeg(2), CROP1 = jpeg(3), CROP1_T = jpeg(4), CROP2 = jpeg(5), CROP2_T = jpeg(6);
const b64 = (b: Buffer) => b.toString("base64");

let trip = "";
const who: Record<string, { id: string; token: string }> = {};
const ids: Record<string, string> = {};
const as = (name: string) => ({ Authorization: `Bearer ${who[name].token}` });
const listOf = (name: string) => request(app).get(`/api/trip-photos/trip/${trip}`).set(as(name));
const inList = (body: any, id: string) => (body.photos as any[]).find((p) => p.id === id);
const crop = (name: string, id: string, body: any) => request(app).put(`/api/trip-photos/${id}/crop`).set(as(name)).send(body);
const whole = (name: string, id: string) => request(app).delete(`/api/trip-photos/${id}/crop`).set(as(name));
const cropBody = (image: Buffer, thumb: Buffer, box = { l: 0, t: 0, r: 0.7, b: 0.8 }) => ({ image: b64(image), thumb: b64(thumb), width: 1260, height: 1080, box });
/** A picture's address as the server signs it for one viewer (an <img> carries no sign-in) */
const signed = (id: string, size: string, viewer: string) =>
  `/api/trip-photos/image/${id}/${size}?t=${jwt.sign({ photo: id, viewer, iat: Math.floor(Date.now() / 86_400_000) * 86_400 }, process.env.JWT_SECRET!, { expiresIn: "2d" })}`;
const bytesOf = async (url: string, etag?: string) => {
  const r = await request(app).get(url).set(etag ? { "If-None-Match": etag } : {}).buffer(true).parse((res, done) => { const c: Buffer[] = []; res.on("data", (d: Buffer) => c.push(d)); res.on("end", () => done(null, Buffer.concat(c))); });
  return { status: r.status, body: r.body as Buffer, etag: r.headers.etag as string | undefined };
};
const row = (id: string) => prisma.tripPhoto.findUnique({ where: { id }, select: { image: true, thumb: true, width: true, height: true, dayDate: true, caption: true, shared: true, sharedAt: true, takenAt: true, travelerId: true } });
const originalRow = (id: string) => prisma.tripPhotoOriginal.findUnique({ where: { photoId: id } });

beforeAll(async () => {
  trip = (await prisma.trip.create({ data: { name: "B219 Crop Trip", status: "archived" } })).id;
  for (const name of ["B219CrKen", "B219CrLarisa", "B219CrQuinn", "B219CrAndy"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: name } })) || (await prisma.traveler.create({ data: { displayName: name } }));
    who[name] = { id: t.id, token: signToken({ code: name, displayName: name, travelerId: t.id }) };
  }
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B219CrKen.id, role: "owner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B219CrLarisa.id, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B219CrQuinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: trip, travelerId: who.B219CrAndy.id, role: "follower", followsTravelerId: who.B219CrKen.id } });
  const mk = (key: string, name: string, shared: boolean, caption: string | null = null) =>
    prisma.tripPhoto.create({ data: { tripId: trip, travelerId: who[name].id, authorName: name, dayDate: "2026-12-22", takenAt: "2026-12-22T10:15", caption, shared,
      sharedAt: shared ? new Date("2026-12-22T05:00:00Z") : null, image: FIRST, thumb: FIRST_T, width: 1800, height: 1350 } }).then((p: any) => { ids[key] = p.id; });
  await mk("kenShared", "B219CrKen", true, "The lake at seven");
  await mk("kenJustMe", "B219CrKen", false);
  await mk("quinnShared", "B219CrQuinn", true);
  // (on Ken's shared photo: Larisa's reaction and Quinn's words, there before he crops)
  await prisma.tripPhotoReaction.create({ data: { photoId: ids.kenShared, travelerId: who.B219CrLarisa.id, emoji: "❤️" } });
  await prisma.tripPhotoReaction.create({ data: { photoId: ids.kenShared, travelerId: who.B219CrAndy.id, emoji: "🤩" } });
  await prisma.tripPhotoWords.create({ data: { photoId: ids.kenShared, travelerId: who.B219CrQuinn.id, authorName: "B219CrQuinn", words: "That light" } });
});
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: trip } });
  await prisma.traveler.deleteMany({ where: { displayName: { in: Object.keys(who) } } });
  await prisma.$disconnect();
});

describe("Ken crops his own shared photo", () => {
  it("the picture and its thumbnail are replaced; the first picture is kept; the photo is the same photo", async () => {
    const before = await row(ids.kenShared);
    const listBefore = inList((await listOf("B219CrKen")).body, ids.kenShared);
    const r = await crop("B219CrKen", ids.kenShared, cropBody(CROP1, CROP1_T));
    expect(r.status).toBe(200);
    const after = await row(ids.kenShared);
    expect(Buffer.from(after.image)).toEqual(CROP1);
    expect(Buffer.from(after.thumb)).toEqual(CROP1_T);
    expect([after.width, after.height]).toEqual([1260, 1080]);
    // (same day, caption, who sees it, when it was shared, the photo's own clock, the taker)
    for (const k of ["dayDate", "caption", "shared", "sharedAt", "takenAt", "travelerId"] as const) expect([k, after[k]]).toEqual([k, before[k]]);
    const kept = await originalRow(ids.kenShared);
    expect(Buffer.from(kept.image)).toEqual(FIRST);
    expect(Buffer.from(kept.thumb)).toEqual(FIRST_T);
    expect([kept.width, kept.height]).toEqual([1800, 1350]);
    expect(kept.box).toEqual({ l: 0, t: 0, r: 0.7, b: 0.8 });
    // (the list: same id, and new addresses, so every phone draws the new picture)
    const listAfter = inList((await listOf("B219CrKen")).body, ids.kenShared);
    expect(listAfter.id).toBe(listBefore.id);
    expect(listAfter.url).not.toBe(listBefore.url);
    expect(listAfter.thumbUrl).not.toBe(listBefore.thumbUrl);
    expect([listAfter.width, listAfter.height]).toEqual([1260, 1080]);
  });

  it("its reactions and words are still there, for him and for the others", async () => {
    const k = inList((await listOf("B219CrKen")).body, ids.kenShared);
    expect(k.reactions.map((r: any) => r.emoji).sort()).toEqual(["❤️", "🤩"].sort());
    expect(k.words.map((w: any) => w.words)).toEqual(["That light"]);
    const q = inList((await listOf("B219CrQuinn")).body, ids.kenShared);
    expect(q.words.map((w: any) => w.words)).toEqual(["That light"]);
    expect(await prisma.tripPhotoReaction.count({ where: { photoId: ids.kenShared } })).toBe(2);
  });

  it("the picture's address now gives the cropped picture, even to a phone that kept the old one", async () => {
    const r = await bytesOf(signed(ids.kenShared, "full", who.B219CrQuinn.id));
    expect(r.status).toBe(200);
    expect(r.body).toEqual(CROP1);
    // (a phone that asks "has it changed?" with the tag the uncropped picture carried is sent the new one)
    const old = await bytesOf(signed(ids.kenJustMe, "full", who.B219CrKen.id));
    expect(old.status).toBe(200);
    const asked = await bytesOf(signed(ids.kenShared, "full", who.B219CrQuinn.id), `"${ids.kenShared}-f"`);
    expect(asked.status).toBe(200);
    expect(asked.body).toEqual(CROP1);
    const t = await bytesOf(signed(ids.kenShared, "thumb", who.B219CrQuinn.id), `"${ids.kenShared}-t"`);
    expect(t.status).toBe(200);
    expect(t.body).toEqual(CROP1_T);
    // (and "not changed" still works for the cropped one)
    const again = await bytesOf(signed(ids.kenShared, "full", who.B219CrQuinn.id), r.etag);
    expect(again.status).toBe(304);
  });

  it("the list tells only the taker where the first picture is and which box is on it", async () => {
    const k = inList((await listOf("B219CrKen")).body, ids.kenShared);
    expect(k.original?.box).toEqual({ l: 0, t: 0, r: 0.7, b: 0.8 });
    expect(k.original?.url).toMatch(new RegExp(`^/api/trip-photos/image/${ids.kenShared}/original\\?t=`));
    const first = await bytesOf(k.original.url);
    expect(first.status).toBe(200);
    expect(first.body).toEqual(FIRST);
    for (const name of ["B219CrQuinn", "B219CrLarisa", "B219CrAndy"]) {
      const p = inList((await listOf(name)).body, ids.kenShared);
      expect([name, !!p]).toEqual([name, true]);
      expect([name, "original" in p]).toEqual([name, false]);
    }
    // (an uncropped photo of his carries none)
    expect("original" in inList((await listOf("B219CrKen")).body, ids.kenJustMe)).toBe(false);
  });

  it("a second crop replaces the picture again and keeps the FIRST picture", async () => {
    const r = await crop("B219CrKen", ids.kenShared, cropBody(CROP2, CROP2_T, { l: 0.1, t: 0.05, r: 0.9, b: 0.8 }));
    expect(r.status).toBe(200);
    expect(Buffer.from((await row(ids.kenShared)).image)).toEqual(CROP2);
    const kept = await originalRow(ids.kenShared);
    expect(Buffer.from(kept.image)).toEqual(FIRST);
    expect(Buffer.from(kept.thumb)).toEqual(FIRST_T);
    expect(kept.box).toEqual({ l: 0.1, t: 0.05, r: 0.9, b: 0.8 });
  });

  it("Back to the whole photo puts the first picture back, and it stays kept", async () => {
    const r = await whole("B219CrKen", ids.kenShared);
    expect(r.status).toBe(200);
    const after = await row(ids.kenShared);
    expect(Buffer.from(after.image)).toEqual(FIRST);
    expect(Buffer.from(after.thumb)).toEqual(FIRST_T);
    expect([after.width, after.height]).toEqual([1800, 1350]);
    expect(after.shared).toBe(true);
    const k = inList((await listOf("B219CrKen")).body, ids.kenShared);
    expect(k.original?.box).toBeNull();
    // (cropped again after: still the first picture kept)
    expect((await crop("B219CrKen", ids.kenShared, cropBody(CROP1, CROP1_T))).status).toBe(200);
    expect(Buffer.from((await originalRow(ids.kenShared)).image)).toEqual(FIRST);
    expect((await whole("B219CrKen", ids.kenShared)).status).toBe(200);
    // (on a photo never cropped there is nothing to put back, and nothing changes)
    expect((await whole("B219CrKen", ids.kenJustMe)).status).toBe(200);
    expect(await originalRow(ids.kenJustMe)).toBeNull();
    expect(Buffer.from((await row(ids.kenJustMe)).image)).toEqual(FIRST);
  });

  it("a box that is the whole photo puts the first picture back instead of keeping a copy of it", async () => {
    expect((await crop("B219CrKen", ids.kenShared, cropBody(CROP1, CROP1_T))).status).toBe(200);
    expect((await crop("B219CrKen", ids.kenShared, cropBody(CROP2, CROP2_T, { l: 0, t: 0, r: 1, b: 1 }))).status).toBe(200);
    expect(Buffer.from((await row(ids.kenShared)).image)).toEqual(FIRST);
    expect((await originalRow(ids.kenShared)).box).toBeNull();
  });
});

describe("nobody else crops it", () => {
  it("another traveler, and Larisa, are answered exactly as for an unknown photo, and nothing changes", async () => {
    expect((await crop("B219CrKen", ids.kenShared, cropBody(CROP1, CROP1_T))).status).toBe(200);
    const unknown = await crop("B219CrQuinn", "c0000000000000000000nothere", cropBody(CROP2, CROP2_T));
    expect(unknown.status).toBe(404);
    for (const name of ["B219CrQuinn", "B219CrLarisa"]) {
      const r = await crop(name, ids.kenShared, cropBody(CROP2, CROP2_T));
      expect([name, r.status, r.body]).toEqual([name, 404, unknown.body]);
      const w = await whole(name, ids.kenShared);
      expect([name, w.status, w.body]).toEqual([name, 404, (await whole(name, "c0000000000000000000nothere")).body]);
    }
    // (Ken on Quinn's photo: the same)
    expect((await crop("B219CrKen", ids.quinnShared, cropBody(CROP2, CROP2_T))).status).toBe(404);
    expect(Buffer.from((await row(ids.kenShared)).image)).toEqual(CROP1);
    expect(Buffer.from((await row(ids.quinnShared)).image)).toEqual(FIRST);
    expect(await originalRow(ids.quinnShared)).toBeNull();
  });

  it("someone following from home is refused by the follower gate, and the service refuses them too", async () => {
    const { followerRefuses } = await import("../src/services/follower.js");
    expect(followerRefuses("PUT", `/trip-photos/${ids.kenShared}/crop`)).toBe(true);
    expect(followerRefuses("DELETE", `/trip-photos/${ids.kenShared}/crop`)).toBe(true);
    const r = await crop("B219CrAndy", ids.kenShared, cropBody(CROP2, CROP2_T));
    expect(r.status).toBe(403);
    expect(r.body.following).toBe(true);
    expect((await whole("B219CrAndy", ids.kenShared)).status).toBe(403);
    const { cropPhoto, wholePhoto } = await import("../src/services/tripPhotos.js");
    expect(await cropPhoto(ids.kenShared, who.B219CrAndy.id, cropBody(CROP2, CROP2_T))).toBeNull();
    expect(await wholePhoto(ids.kenShared, who.B219CrAndy.id)).toBeNull();
    expect(Buffer.from((await row(ids.kenShared)).image)).toEqual(CROP1);
  });

  it("the first picture's address answers only the taker: anyone else, with their own good link, gets 404 as unknown", async () => {
    const unknown = await bytesOf(signed("c0000000000000000000nothere", "original", who.B219CrQuinn.id));
    expect(unknown.status).toBe(404);
    for (const name of ["B219CrQuinn", "B219CrLarisa", "B219CrAndy"]) {
      // (the picture itself they may see, and the first one they may not)
      expect([name, (await bytesOf(signed(ids.kenShared, "full", who[name].id))).status]).toEqual([name, 200]);
      const r = await bytesOf(signed(ids.kenShared, "original", who[name].id));
      expect([name, r.status, r.body.toString()]).toEqual([name, 404, unknown.body.toString()]);
    }
    // (the taker, yes; and a photo never cropped has no first picture to send)
    expect((await bytesOf(signed(ids.kenShared, "original", who.B219CrKen.id))).body).toEqual(FIRST);
    expect((await bytesOf(signed(ids.kenJustMe, "original", who.B219CrKen.id))).status).toBe(404);
    // (a link made for another photo, or with another key, is refused as every picture link is)
    expect((await bytesOf(signed(ids.kenJustMe, "original", who.B219CrKen.id).replace(ids.kenJustMe, ids.kenShared))).status).toBe(403);
  });
});

describe("what is refused, and changes nothing", () => {
  it("anything not a JPEG, no thumbnail, too large, or a box that isn't a box", async () => {
    const before = Buffer.from((await row(ids.kenShared)).image);
    const bad = [
      { ...cropBody(CROP2, CROP2_T), image: b64(Buffer.from("not a photo")) },
      { ...cropBody(CROP2, CROP2_T), thumb: "" },
      { ...cropBody(CROP2, CROP2_T), image: b64(Buffer.concat([CROP2, Buffer.alloc(5 * 1024 * 1024)])) },
      cropBody(CROP2, CROP2_T, { l: 0.5, t: 0, r: 0.4, b: 1 }),
      cropBody(CROP2, CROP2_T, { l: -0.1, t: 0, r: 0.5, b: 1 }),
      cropBody(CROP2, CROP2_T, { l: 0, t: 0, r: 1.2, b: 1 }),
      { ...cropBody(CROP2, CROP2_T), box: "all of it" },
      { ...cropBody(CROP2, CROP2_T), box: null },
      { image: b64(CROP2), thumb: b64(CROP2_T) },
    ];
    for (const body of bad) {
      const r = await crop("B219CrKen", ids.kenShared, body);
      expect([JSON.stringify(body).slice(0, 80), r.status]).toEqual([JSON.stringify(body).slice(0, 80), 400]);
    }
    expect(Buffer.from((await row(ids.kenShared)).image)).toEqual(before);
  });
});

describe("the others' open screens catch up", () => {
  it("a crop or the whole photo again on a shared photo tells them to ask again, naming no one", async () => {
    sent.length = 0;
    expect((await crop("B219CrKen", ids.kenShared, cropBody(CROP2, CROP2_T))).status).toBe(200);
    expect((await whole("B219CrKen", ids.kenShared)).status).toBe(200);
    const ours = sent.filter((s) => s.tripId === trip);
    expect(ours.length).toBe(2);
    for (const s of ours) {
      expect(s.quiet).toBe(true);
      expect(JSON.stringify(s)).not.toMatch(/B219Cr/);
      expect(s.displayName).toBe("");
      expect(s.userCode).toBe("");
    }
  });
  it("one just his says nothing to anyone", async () => {
    sent.length = 0;
    expect((await crop("B219CrKen", ids.kenJustMe, cropBody(CROP1, CROP1_T))).status).toBe(200);
    expect(sent.filter((s) => s.tripId === trip).length).toBe(0);
  });
});

describe("deleting", () => {
  it("a cropped photo deleted by its taker takes its first picture with it", async () => {
    expect(await originalRow(ids.kenJustMe)).not.toBeNull();
    expect((await request(app).delete(`/api/trip-photos/${ids.kenJustMe}`).set(as("B219CrKen"))).status).toBe(200);
    expect(await originalRow(ids.kenJustMe)).toBeNull();
  });
});
