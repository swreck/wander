/**
 * A hotel's two ends are one place with one set of words (Dec 1 2026). A day sends a stay's line as "Check in · X" on the
 * day you arrive and "Check out · X" on the day you leave, both searched as "X". The kept answer held one line, so each
 * opening of the other day read as changed words: Google's place, the place check and the photo check all ran again, and
 * again when someone opened the first day (production, Dec 1: one hotel checked at 19:47 and 20:02 UTC).
 * Now the label "Check in · " / "Check out · " is Wander's own and isn't part of the words compared. Words that truly
 * change are still checked again. Google is made up; both checks are stand-ins that count their calls.
 */
import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-photo-stay-ends";
process.env.GOOGLE_MAPS_API_KEY = "test-key";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const checks = await import("../src/services/placePhotoChecks.js");
const { setJudgeForTests, setPlaceCheckForTests } = await import("../src/services/photoJudge.js");
const prisma = new PrismaClient();

const TAG = `pse-${Date.now()}`;
const DAY = 86400_000;
const asked = { search: 0, details: 0, photos: 0, placeChecks: 0, judged: [] as string[], issued: 0 };
const paid = () => asked.search + asked.details + asked.placeChecks + asked.judged.length;
const realFetch = globalThis.fetch;
vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any, init?: any) => {
  const url = new URL(String(input?.url ?? input));
  if (url.hostname !== "maps.googleapis.com") return realFetch(input, init);
  const json = (b: unknown) => new Response(JSON.stringify(b), { headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });
  if (url.pathname.includes("/place/details/")) {
    asked.details++; asked.issued++;
    const photos = ["good-lobby", "good-pool"].map((id, k) => ({ photo_reference: `${id}~${asked.issued}`, width: 4000 + k, height: 3000, html_attributions: [`<a>Guest ${k}</a>`] }));
    return json({ status: "OK", result: { photos, name: `${TAG} Grand Hotel`, formatted_address: "1 Lake Road, City A", types: ["lodging"] } });
  }
  if (url.pathname.includes("/place/textsearch/")) {
    asked.search++;
    return json({ status: "OK", results: [{ place_id: `${TAG}-hotel`, name: `${TAG} Grand Hotel`, formatted_address: "1 Lake Road, City A", types: ["lodging"] }] });
  }
  if (url.pathname.includes("/place/photo")) {
    asked.photos++;
    const ref = url.searchParams.get("photo_reference") || "";
    return new Response(new TextEncoder().encode(`${ref.split("~")[0]}@${url.searchParams.get("maxwidth")}`), { headers: { "content-type": "image/jpeg", "cache-control": "public, max-age=86400" } });
  }
  return json({ status: "ZERO_RESULTS", results: [] });
});

const ids = { trips: [] as string[], travelers: [] as string[] };
let tok = "";
async function trip(name: string, startIn: number, endIn: number): Promise<string> {
  const t = await prisma.trip.create({ data: { name: `${TAG} ${name}`, startDate: new Date(Date.now() + startIn * DAY), endDate: new Date(Date.now() + endIn * DAY) } });
  ids.trips.push(t.id);
  await prisma.tripMember.create({ data: { tripId: t.id, travelerId: ids.travelers[0], role: "planner" } });
  return t.id;
}
const lookup = (tripId: string, query: string, line: string) =>
  request(app).post("/api/place-photos/lookup").set({ Authorization: `Bearer ${tok}` }).send({ tripId, places: [{ key: query, query, line }] });

beforeAll(async () => {
  setJudgeForTests(async (words, _name, images, most) => { asked.judged.push(words); return images.map((_im, i) => i).slice(0, most); });
  setPlaceCheckForTests(async () => { asked.placeChecks++; return { same: true, why: "the named hotel (test)" }; });
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-ken` } });
  ids.travelers.push(t.id);
  tok = signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id });
});
beforeEach(() => { checks.forgetForTests(); });
afterAll(async () => {
  setJudgeForTests(null); setPlaceCheckForTests(null);
  const made = await prisma.placePhoto.findMany({ where: { query: { startsWith: TAG } }, select: { id: true } });
  await prisma.placePhotoCheck.deleteMany({ where: { placeRowId: { in: made.map((m) => m.id) } } });
  await prisma.placePhoto.deleteMany({ where: { query: { startsWith: TAG } } });
  await prisma.tripMember.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.trip.deleteMany({ where: { id: { in: ids.trips } } });
  await prisma.traveler.deleteMany({ where: { id: { in: ids.travelers } } });
  await prisma.$disconnect();
});

describe("sameWords", () => {
  it("a stay's two ends are the same words; her list's description after them still counts as more said", () => {
    expect(checks.sameWords("Check in · Grand Hotel", "Check out · Grand Hotel")).toBe(true);
    expect(checks.sameWords("Check out · Grand Hotel", "Check in · Grand Hotel")).toBe(true);
    expect(checks.sameWords("Check in · Grand Hotel", "Grand Hotel")).toBe(true);
    expect(checks.sameWords("Check in · Grand Hotel (her booking for it: Grand)", "Check out · Grand Hotel")).toBe(true);
    expect(checks.sameWords("Grand Hotel", "Grand Hotel")).toBe(true);
  });
  it("other words are other words, and nothing kept is never the same", () => {
    expect(checks.sameWords("Check in · Grand Hotel", "Check out · Lake Hotel")).toBe(false);
    expect(checks.sameWords("Check in · Grand Hotel", "Dinner at Grand Hotel")).toBe(false);
    expect(checks.sameWords("Check out · Grand Hotel", "Check out · Grand Hotel (her booking for it: Grand)")).toBe(false);
    expect(checks.sameWords("Lunch — Check in · Grand Hotel", "Lunch — Check out · Grand Hotel")).toBe(false);
    expect(checks.sameWords(null, "Check in · Grand Hotel")).toBe(false);
    expect(checks.sameWords("", "")).toBe(false);
  });
});

describe("a hotel asked for from its check-in day and its check-out day", () => {
  const Q = `${TAG} Grand Hotel`;
  let coming = "";

  it("is looked up and checked once, on the first day opened", async () => {
    coming = await trip("coming", 20, 30);
    const r = await lookup(coming, Q, `Check in · ${Q}`);
    expect(r.status).toBe(200);
    expect(r.body.places[Q].photos).toHaveLength(2);
    expect(asked.search).toBe(1);
    expect(asked.placeChecks).toBe(1);
    expect(asked.judged).toEqual([`Check in · ${Q}`]);
  });

  it("the other day, then the first again, then both at once: the same photos, and nothing paid for again", async () => {
    const before = paid(), photosBefore = asked.photos;
    const first = (await prisma.placePhoto.findUnique({ where: { query: Q } }))!;
    const photoIds = (await prisma.placePhotoCheck.findMany({ where: { placeRowId: first.id }, orderBy: { rank: "asc" } })).map((c) => c.id);
    const out = await lookup(coming, Q, `Check out · ${Q}`);
    expect(out.body.places[Q].photos.map((p: any) => p.id)).toEqual(photoIds);
    await lookup(coming, Q, `Check in · ${Q}`);
    await lookup(coming, Q, `Check out · ${Q}`);
    await Promise.all([lookup(coming, Q, `Check in · ${Q}`), lookup(coming, Q, `Check out · ${Q}`), lookup(coming, Q, Q)]);
    expect(paid()).toBe(before);
    expect(asked.photos).toBe(photosBefore);
    const after = (await prisma.placePhoto.findUnique({ where: { query: Q } }))!;
    expect(after.checkedAt.getTime()).toBe(first.checkedAt.getTime());
    expect(after.line).toBe(`Check in · ${Q}`);
  }, 60_000);

  it("words that truly change are still checked again — once", async () => {
    const places = asked.placeChecks;
    const r = await lookup(coming, Q, `Dinner at the rooftop of ${Q}`);
    expect(r.status).toBe(200);
    expect(asked.placeChecks).toBe(places + 1);
    expect(asked.judged[asked.judged.length - 1]).toBe(`Dinner at the rooftop of ${Q}`);
    const n = paid();
    await lookup(coming, Q, `Dinner at the rooftop of ${Q}`);
    expect(paid()).toBe(n);
  }, 60_000);

  it("an empty line, a line of spaces and a very long line answer without an error", async () => {
    for (const line of ["", "   ", `Check out · ${"x".repeat(900)}`]) expect((await lookup(coming, Q, line)).status).toBe(200);
  }, 60_000);
});

describe("a line Google's place wasn't the place for (a \"no\")", () => {
  it("isn't asked again two days later; is asked again after a week", async () => {
    const coming = await trip("coming too", 20, 30);
    const Q = `${TAG} Biking, 13 miles, ending at the hotel`;
    const row = await prisma.placePhoto.create({ data: { query: Q, line: Q, placeId: `${TAG}-hotel`, name: `${TAG} Grand Hotel`, photos: [], verdict: "no", why: "[2] a ride, not a visit to the hotel", checkedAt: new Date(Date.now() - 2 * DAY) } });
    const before = paid();
    const r = await lookup(coming, Q, Q);
    expect(r.status).toBe(200);
    expect(r.body.places[Q]).toBeNull();
    expect(paid()).toBe(before);
    await prisma.placePhoto.update({ where: { id: row.id }, data: { checkedAt: new Date(Date.now() - 8 * DAY) } });
    const searches = asked.search;
    await lookup(coming, Q, Q);
    expect(asked.search).toBe(searches + 1);
    const n = paid();
    await lookup(coming, Q, Q);
    expect(paid()).toBe(n);
  }, 60_000);
});

describe("on a finished trip, where a kept place is never searched again", () => {
  it("the photos judged for one end aren't judged again for the other", async () => {
    const done = await trip("finished", -45, -20);
    const Q = `${TAG} Old Inn`;
    const row = await prisma.placePhoto.create({ data: { query: Q, line: `Check in · ${Q}`, placeId: `${TAG}-inn`, name: "Old Inn", photos: [], verdict: "yes", why: "[2] same", checkedAt: new Date(Date.now() - 30 * DAY) } });
    await prisma.placePhotoCheck.createMany({ data: [0, 1].map((k) => ({ placeRowId: row.id, keyHash: checks.keyOf(`Guest ${k}`, 4000 + k, 3000), imageHash: checks.imageHashOf(Buffer.from(`${k ? "good-pool" : "good-lobby"}@640`)), pass: true, rank: k, credit: `Guest ${k}`, source: "check", words: `Check in · ${Q}` })) });
    const count = () => asked.judged.length + asked.placeChecks + asked.search;
    const before = count();
    const r = await lookup(done, Q, `Check out · ${Q}`);
    expect(r.status).toBe(200);
    expect(r.body.places[Q].photos).toHaveLength(2);
    await lookup(done, Q, `Check in · ${Q}`);
    await new Promise((res) => setTimeout(res, 300));
    expect(count()).toBe(before);
    expect((await prisma.placePhotoCheck.findFirst({ where: { placeRowId: row.id } }))!.words).toBe(`Check in · ${Q}`);
  }, 60_000);
});
