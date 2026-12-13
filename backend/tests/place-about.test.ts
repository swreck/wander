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
const { kindOf, countryOf, withoutStayLabel } = await import("../src/services/placeAbout.js");
const prisma = new PrismaClient();
let tok = "", yesId = "", noId = "", newId = "";
const PLACE = `test-place-about-${Date.now()}`;
// (checked under the current rules, as services/placePhotos.ts `current` reads "[2] ": test files run side by side, and
// another file's GET /known starts the background re-check of every place not yet current, which re-judged the hotel
// below mid-test and made it "a place Scout doesn't know" — the intermittent failure of Dec 13 2026)
const KEPT_CHECKED = "[2] test row, already checked";
// Google and Claude are stood in for in this whole file: nothing is ever asked of either. One stand-in for the file
// (the writer keeps the fetch it is first given), and each test sets what it answers.
const realFetch = globalThis.fetch;
const noNetwork = async (): Promise<Response> => { throw new Error("stand-in: no network in this test"); };
let standIn: (url: string, init?: any) => Promise<Response> = noNetwork;
const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any, init?: any) => {
  const url = String(input?.url ?? input);
  return /googleapis\.com|anthropic\.com/.test(url) ? standIn(url, init) : realFetch(input, init);
});
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
/** The writer's instructions for a place in Japan, as they stood before the families' trip (Dec 3 2026): 3,124 characters */
const JAPAN_SYSTEM_SHA256 = "96be8b3969e85afbe1c919c175db41a9537719ec9c744d48cb21d1c47376d6ff";

beforeAll(async () => {
  const t = (await prisma.traveler.findFirst({ where: { displayName: "PAReader" } })) || await prisma.traveler.create({ data: { displayName: "PAReader" } });
  tok = signToken({ code: "PAReader", displayName: "PAReader", travelerId: t.id });
  yesId = (await prisma.placePhoto.create({ data: { query: `${PLACE} yes`, line: "Raku Museum", placeId: PLACE, name: "Raku Museum", verdict: "yes", why: KEPT_CHECKED } })).id;
  noId = (await prisma.placePhoto.create({ data: { query: `${PLACE} no`, line: "Taxi to Raku Museum", placeId: `${PLACE}-no`, name: "Somewhere else", verdict: "no" } })).id;
  newId = (await prisma.placePhoto.create({ data: { query: `${PLACE} new`, line: "Hotel nobody has opened", placeId: `${PLACE}-new`, name: "Hotel nobody has opened", verdict: "yes", why: KEPT_CHECKED } })).id;
  await prisma.placeAbout.create({ data: { placeId: PLACE, name: "Raku Museum", kind: "background", gist: "A small museum beside the family's kiln.",
    text: "First paragraph.\n\nSecond paragraph.\n\nThird paragraph.", rating: 4.3, ratingCount: 516, sources: [{ title: "Google's listing and reviews", url: "https://www.google.com/maps" }] } });
});
afterAll(async () => {
  spy.mockRestore();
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
    let google = 0, claude = 0;
    standIn = async (url) => {
      if (/googleapis/.test(url)) google++; else claude++;
      await new Promise((ok) => setTimeout(ok, 300));
      throw new Error("stand-in: no network in this test");
    };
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
    } finally { standIn = noNetwork; }
  }, 60_000);

  // Dec 2 2026: December's ten were written for as "four friends on a trip in Japan", and the Dec 26 hotel's piece
  // was written and headed as a place to eat. A piece is kept once per place for every trip, so who reads it goes by
  // the place's own country; a place in Japan is asked for exactly as it always was.
  it("who reads it goes by the place's own country, a hotel is written as a place to stay, and a place in Japan is asked for word for word as before", async () => {
    const { createHash } = await import("node:crypto");
    const places: Record<string, any> = {
      [`${PLACE}-jp`]: { name: "Stand-in Temple", formatted_address: "1 Test, Kyoto, Japan", address_components: [{ long_name: "Kyoto", types: ["locality"] }, { long_name: "Japan", short_name: "JP", types: ["country", "political"] }], types: ["tourist_attraction", "place_of_worship"] },
      [`${PLACE}-vn`]: { name: "Stand-in Hotel", formatted_address: "1 Test, Hanoi 100000, Vietnam", address_components: [{ long_name: "Vietnam", short_name: "VN", types: ["country", "political"] }], types: ["lodging", "restaurant", "bar", "point_of_interest"], rating: 4.6, user_ratings_total: 1234 },
      // (no country from Google: the last part of its address)
      [`${PLACE}-kh`]: { name: "Stand-in Kitchen", formatted_address: "2 Test, Siem Reap 17252, Cambodia", types: ["restaurant", "food"], rating: 4.4, user_ratings_total: 87 },
    };
    const ids: Record<string, string> = {};
    // (the hotel's line arrives as the day sends it, under Wander's own label for the stay)
    for (const [placeId, p] of Object.entries(places)) ids[placeId] = (await prisma.placePhoto.create({ data: { query: `${PLACE} ${placeId}`, line: placeId.endsWith("-vn") ? `Tonight's hotel: ${p.name}` : p.name, placeId, name: p.name, verdict: "yes", why: KEPT_CHECKED } })).id;
    const asked: Record<string, any[]> = {};
    standIn = async (url, init) => {
      if (/googleapis/.test(url)) {
        expect(url).toMatch(/fields=[^&]*address_components/);
        return json({ status: "OK", result: places[new URL(url).searchParams.get("place_id")!] });
      }
      const body = JSON.parse(String(init?.body));
      const which = Object.keys(places).find((id) => String(body.messages[0].content).includes(places[id].name))!;
      (asked[which] ||= []).push(body);
      return json({ id: "msg_stand_in", type: "message", role: "assistant", model: body.model, stop_reason: "end_turn", stop_sequence: null,
        usage: { input_tokens: 1000, output_tokens: 200, server_tool_use: { web_search_requests: 2 } },
        content: [{ type: "text", text: "The gist in one sentence.\n\nA first paragraph.\n\nA second paragraph.\n\nA third paragraph." }] });
    };
    // (what the usage record holds for today before any of these is written)
    const usedNow = async () => Object.fromEntries((await prisma.$queryRaw<any[]>`SELECT kind, count, tokens_in, tokens_out FROM service_usage WHERE day = ${new Date().toISOString().slice(0, 10)} AND kind IN ('ai.about', 'ai.about.search')`)
      .map((r) => [r.kind, { count: Number(r.count), in: Number(r.tokens_in), out: Number(r.tokens_out) }])) as Record<string, { count: number; in: number; out: number }>;
    const before = await usedNow();
    try {
      const jp = await get(ids[`${PLACE}-jp`]);
      expect(jp.status).toBe(200);
      expect(jp.body.kind).toBe("background");
      const jpAsks = asked[`${PLACE}-jp`];
      expect(jpAsks).toHaveLength(2); // the writing, then its check
      for (const b of jpAsks) expect(createHash("sha256").update(b.system).digest("hex")).toBe(JAPAN_SYSTEM_SHA256);
      expect(jpAsks[0].system).toContain("for four friends on a trip in Japan, who read it on a phone");
      expect(jpAsks[0].messages[0].content).toMatch(/^Write the background\. Her plan's line for it: "Stand-in Temple"\.\n\nGoogle's listing:\n/);

      const vn = await get(ids[`${PLACE}-vn`]);
      expect(vn.status).toBe(200);
      expect(vn.body).toMatchObject({ kind: "stay", rating: 4.6, ratingCount: 1234, gist: "The gist in one sentence." });
      const vnAsks = asked[`${PLACE}-vn`];
      for (const b of vnAsks) {
        expect(b.system).toContain("for a group of family and friends travelling together in Vietnam, who read it on a phone");
        expect(b.system).not.toMatch(/Japan|four friends/);
        // (everything after who reads it is the same instructions)
        expect(b.system.split("who read it on a phone")[1]).toBe(jpAsks[0].system.split("who read it on a phone")[1]);
      }
      expect(vnAsks[0].messages[0].content).toMatch(/^This is a hotel or another place to stay, so write what staying there is like/);
      expect(vnAsks[0].messages[0].content).not.toMatch(/^This is a place to eat or drink/);
      // (a kept piece is read on any day: Wander's own label for the stay never reaches the writer. Dec 3 2026, one
      // piece opened "Tonight's hotel is…" and another "Check-out is at 12:00 PM")
      expect(vnAsks[0].messages[0].content).toContain(`Her plan's line for it: "Stand-in Hotel".`);
      expect(JSON.stringify(vnAsks)).not.toMatch(/Tonight's hotel/);
      expect(vnAsks[0].messages[0].content).toContain("The first line is about the stay itself, never a check-in or check-out time.");
      expect(["Tonight's hotel: Stand-in Hotel", "Check in · Stand-in Hotel", "Check out · Stand-in Hotel\nher note", "Stand-in Hotel"].map(withoutStayLabel))
        .toEqual(["Stand-in Hotel", "Stand-in Hotel", "Stand-in Hotel\nher note", "Stand-in Hotel"]);
      // (a place's own website gives facts, never wording: the request ends with it and the check repeats it,
      // in Japan too, where the instructions themselves stay word for word)
      for (const asks of [jpAsks, vnAsks]) {
        expect(asks[0].messages[0].content).toMatch(/\n\nA place's own website is a source for facts, never for wording: [^\n]+ leave out its praise of itself\.$/);
        expect(asks[1].messages[2].content).toContain("Put into plain words of your own any sentence or phrase taken from the place's own website");
      }
      // (nothing about the travelers goes to the writer: no names, no ages, no count)
      expect(JSON.stringify(vnAsks)).not.toMatch(/PAReader|years old|\bages?\b/i);

      const kh = await get(ids[`${PLACE}-kh`]);
      expect(kh.body.kind).toBe("reviews");
      expect(asked[`${PLACE}-kh`][0].system).toContain("travelling together in Cambodia, who read it");
      expect(asked[`${PLACE}-kh`][0].messages[0].content).toMatch(/^This is a place to eat or drink: write what reviewers say\. Her plan's line for it: /);

      // a kept hotel piece comes back as a stay, to any trip
      expect((await get(ids[`${PLACE}-vn`])).body.kind).toBe("stay");
      expect(asked[`${PLACE}-vn`]).toHaveLength(2);

      // each piece's cost is on record: one ai.about a piece with the tokens of its writing and its check, and its web
      // searches (three pieces here, two calls each; the kept piece opened again adds nothing)
      let after = await usedNow();
      for (let i = 0; i < 40 && (after["ai.about"]?.count ?? 0) - (before["ai.about"]?.count ?? 0) < 3; i++) { await new Promise((r) => setTimeout(r, 50)); after = await usedNow(); }
      const grew = (kind: string, f: "count" | "in" | "out") => (after[kind]?.[f] ?? 0) - (before[kind]?.[f] ?? 0);
      expect(grew("ai.about", "count")).toBe(3);
      expect(grew("ai.about", "in")).toBe(6000);
      expect(grew("ai.about", "out")).toBe(1200);
      for (let i = 0; i < 40 && grew("ai.about.search", "count") < 12; i++) { await new Promise((r) => setTimeout(r, 50)); after = await usedNow(); }
      expect(grew("ai.about.search", "count")).toBe(12);
    } finally { standIn = noNetwork; }

    expect(kindOf(["japanese_inn", "point_of_interest"])).toBe("stay");
    expect(kindOf(["cafe"])).toBe("reviews");
    expect(kindOf(["museum"])).toBe("background");
    expect(kindOf([])).toBe("background");
    expect(countryOf({}, "Shigaraki, Shiga, Japan")).toBe("Japan");
    expect(countryOf({ formatted_address: "12 Hang Bac, Hanoi 100000" }, "")).toBeNull(); // a town and a postcode is not a country
    expect(countryOf({}, "")).toBeNull();
  }, 60_000);
});
