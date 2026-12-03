/**
 * "About this place" (Oct 27; services/placeAbout.ts, GET /api/place-photos/about/:id). Only a place Wander found and
 * checked as the one her line means gets a piece; one already written comes back as kept (nothing written again); its
 * paragraphs come apart at blank lines. Invented data; no Google or Claude call is made.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-place-about";
// (the writing test below: no real key ever leaves this file, and the wait is the tests' own)
process.env.ANTHROPIC_API_KEY = "test-key-never-real";
process.env.GOOGLE_MAPS_API_KEY = "test-key-never-real";
process.env.WANDER_ABOUT_SOON_MS = "150";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient();
let tok = "", yesId = "", noId = "", newId = "";
const PLACE = `test-place-about-${Date.now()}`;

beforeAll(async () => {
  const t = (await prisma.traveler.findFirst({ where: { displayName: "PAReader" } })) || await prisma.traveler.create({ data: { displayName: "PAReader" } });
  tok = signToken({ code: "PAReader", displayName: "PAReader", travelerId: t.id });
  yesId = (await prisma.placePhoto.create({ data: { query: `${PLACE} yes`, line: "Raku Museum", placeId: PLACE, name: "Raku Museum", verdict: "yes" } })).id;
  noId = (await prisma.placePhoto.create({ data: { query: `${PLACE} no`, line: "Taxi to Raku Museum", placeId: `${PLACE}-no`, name: "Somewhere else", verdict: "no" } })).id;
  newId = (await prisma.placePhoto.create({ data: { query: `${PLACE} new`, line: "Hotel nobody has opened", placeId: `${PLACE}-new`, name: "Hotel nobody has opened", verdict: "yes" } })).id;
  await prisma.placeAbout.create({ data: { placeId: PLACE, name: "Raku Museum", kind: "background", gist: "A small museum beside the family's kiln.",
    text: "First paragraph.\n\nSecond paragraph.\n\nThird paragraph.", rating: 4.3, ratingCount: 516, sources: [{ title: "Google's listing and reviews", url: "https://www.google.com/maps" }] } });
});
afterAll(async () => {
  await prisma.placeAbout.deleteMany({ where: { placeId: { startsWith: PLACE } } });
  await prisma.placePhoto.deleteMany({ where: { query: { startsWith: PLACE } } });
  await prisma.$disconnect();
});
const get = (id: string, auth = true) => { const r = request(app).get(`/api/place-photos/about/${id}`); return auth ? r.set("Authorization", `Bearer ${tok}`) : r; };

describe("About this place", () => {
  it("a written piece comes back as kept, in paragraphs, with its rating and sources", async () => {
    const r = await get(yesId);
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ name: "Raku Museum", kind: "background", gist: "A small museum beside the family's kiln.", rating: 4.3, ratingCount: 516 });
    expect(r.body.paragraphs).toEqual(["First paragraph.", "Second paragraph.", "Third paragraph."]);
    expect(r.body.sources[0].title).toMatch(/Google/);
  });
  it("a place not checked as the one her line means, or no such place: refused, said plainly", async () => {
    expect((await get(noId)).status).toBe(404);
    expect((await get(noId)).body.error).toMatch(/doesn't know this place/);
    expect((await get("no-such-place")).status).toBe(404);
  });
  it("only signed in", async () => {
    expect((await get(yesId, false)).status).toBe(401);
  });
  it("a line with a piece of its own (no Google place): listed, and found by her words; one without isn't", async () => {
    const title = `Studio 9: ${PLACE} and family`;
    await prisma.placeAbout.create({ data: { placeId: `line:${title.toLowerCase()}`, name: `${PLACE} and family`, kind: "background", gist: "A family kiln.", text: "One.\n\nTwo.\n\nThree." } });
    const lines = (await request(app).get("/api/place-photos/about-lines").set("Authorization", `Bearer ${tok}`)).body.lines as string[];
    expect(lines).toContain(`line:${title.toLowerCase()}`);
    const r = await request(app).get(`/api/place-photos/about-line?title=${encodeURIComponent(title)}`).set("Authorization", `Bearer ${tok}`);
    expect(r.status).toBe(200);
    expect(r.body.paragraphs).toEqual(["One.", "Two.", "Three."]);
    expect((await request(app).get(`/api/place-photos/about-line?title=${encodeURIComponent("Taxi to nowhere")}`).set("Authorization", `Bearer ${tok}`)).status).toBe(404);
    expect((await request(app).get("/api/place-photos/about-lines")).status).toBe(401);
    await prisma.placeAbout.deleteMany({ where: { placeId: `line:${title.toLowerCase()}` } });
  });

  it("asked to answer soon, a kept piece still comes at once, kept by the phone for the hour", async () => {
    const r = await get(`${yesId}?soon=1`);
    expect(r.status).toBe(200);
    expect(r.body.paragraphs).toHaveLength(3);
    expect(r.body.writing).toBeUndefined();
    expect(r.headers["cache-control"]).toMatch(/max-age=3600/);
  });

  // Ken (Dec 2 2026), a hotel nobody had opened: the screen said to try again while the server was still writing.
  // Google and Claude are stood in for here (slow, then failing): nothing is asked of either.
  it("a place nobody has opened: 'writing' within the short wait (never kept by the phone), one writing for every ask, a failure not paid for twice, Try again starts it again", async () => {
    const real = globalThis.fetch;
    let google = 0, claude = 0;
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any, init?: any) => {
      const url = String(input?.url ?? input);
      if (!/googleapis\.com|anthropic\.com/.test(url)) return real(input, init);
      if (/googleapis/.test(url)) google++; else claude++;
      await new Promise((ok) => setTimeout(ok, 300));
      throw new Error("stand-in: no network in this test");
    });
    const untilAnswered = async (first: any) => {
      let last = first;
      for (let i = 0; i < 80 && last.body?.writing; i++) last = await get(`${newId}?soon=1`);
      return last;
    };
    try {
      const [a, b] = await Promise.all([get(`${newId}?soon=1`), get(`${newId}?soon=1`)]);
      for (const r of [a, b]) {
        expect(r.status).toBe(200);
        expect(r.body).toEqual({ writing: true });
        expect(r.headers["cache-control"]).toBe("no-store");
      }
      // the screen asks again until it has an answer: here the writing fails, said in Wander's words
      const failed = await untilAnswered(a);
      expect(failed.status).toBe(404);
      expect(failed.body.error).toMatch(/couldn't write this just now/);
      expect(google).toBe(1); // one writing, however many asks
      const paid = claude;
      expect(paid).toBeGreaterThan(0);
      // the screen asking again by itself: the same answer, nothing started
      const again = await get(`${newId}?soon=1`);
      expect(again.status).toBe(404);
      expect(google).toBe(1);
      expect(claude).toBe(paid);
      // the person's own "Try again": a new writing
      const fresh = await get(`${newId}?soon=1&fresh=1`);
      expect(fresh.body).toEqual({ writing: true });
      expect(google).toBe(2);
      expect((await untilAnswered(fresh)).status).toBe(404);
      // a phone on an older Wander (no "soon") is held until the answer, as before
      const old = await get(newId);
      expect(old.status).toBe(404);
      expect(old.body.writing).toBeUndefined();
      expect(google).toBe(3);
    } finally { spy.mockRestore(); }
  }, 60_000);
});
