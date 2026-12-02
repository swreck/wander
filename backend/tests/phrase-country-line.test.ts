/**
 * A LINE WRITTEN FOR ONE COUNTRY'S CARD (Dec 2026). A trip through three countries carries a line to show a server in
 * each country's own language (an allergy). Until now every added line was Japanese and drawn on the Japanese card
 * only. Such a line is first on the card of the person it is for (TripPhrase.firstFor, kept on the server) and with the
 * other added lines on everyone else's.
 *
 * What must hold:
 *  - the card that asks (?every=1) gets the line with its country and its headline; a card that doesn't ask (an older
 *    one still open on a phone) gets the Japanese lines only, as before;
 *  - the Japanese card that Scout reads, Add's "already on the card" and Scout's tools are what they were, to the byte,
 *    with such a line on the trip;
 *  - remove and put back follow the card's rule (the adder and the organizer for everyone; anyone for their own card);
 *  - a person's place for the line survives their adding a Japanese phrase, and Scout rearranging their card.
 * Made-up people and a made-up trip.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-phrase-country";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { executeTool } = await import("../src/routes/chat.js");
const { cardPhrases, phrasePrefsOf, withFirstFor } = await import("../src/services/phrasePrefs.js");
const prisma = new PrismaClient();

let tripId = "", orgId = "", otherId = "", orgTok = "", otherTok = "", vi = "", km = "", ja = "";
const HEAD = "NO SHELLFISH (made-up headline)";
beforeAll(async () => {
  const mk = async (n: string) => (await prisma.traveler.findFirst({ where: { displayName: n } })) || prisma.traveler.create({ data: { displayName: n } });
  const org = await mk("CLOrganizer"), other = await mk("CLOther");
  orgId = org.id; otherId = other.id;
  tripId = (await prisma.trip.create({ data: { name: "CL Three Countries", status: "archived", startDate: new Date("2031-12-14"), endDate: new Date("2032-01-02") } })).id;
  await prisma.tripMember.create({ data: { tripId, travelerId: org.id, role: "planner", joinedAt: new Date("2031-01-01") } });
  await prisma.tripMember.create({ data: { tripId, travelerId: other.id, role: "member", joinedAt: new Date("2031-02-01") } });
  orgTok = signToken({ code: "CLOrganizer", displayName: "CLOrganizer", travelerId: org.id });
  otherTok = signToken({ code: "CLOther", displayName: "CLOther", travelerId: other.id });
});
afterAll(async () => {
  await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
  for (const id of [orgId, otherId]) await prisma.traveler.update({ where: { id }, data: { preferences: {} } }).catch(() => {});
  await prisma.$disconnect();
});
const org = () => ({ code: "CLOrganizer", displayName: "CLOrganizer", travelerId: orgId });
const other = () => ({ code: "CLOther", displayName: "CLOther", travelerId: otherId });
type Line = { id: string; english: string; country: string | null; headline: string | null; removedAt: string | null; mayRemoveForAll: boolean };
const list = async (tok: string, every = true) => (await request(app).get(`/api/phrases/trip/${tripId}${every ? "?every=1" : ""}`).set("Authorization", `Bearer ${tok}`)).body as Line[];
const mine = async (tok: string) => (await request(app).get(`/api/phrases/trip/${tripId}/mine`).set("Authorization", `Bearer ${tok}`)).body as { order: string[]; hidden: string[] };
const patch = (tok: string, body: object) => request(app).patch(`/api/phrases/trip/${tripId}/mine`).set("Authorization", `Bearer ${tok}`).send(body);

describe("a line written for one country's card", () => {
  let before = "";
  it("the Japanese card Scout reads is the same, to the byte, once the country lines are on the trip", async () => {
    await executeTool("add_phrase", { tripId, english: "Where is the station?", romaji: "Eki wa doko desu ka?" }, other());
    before = JSON.stringify(await cardPhrases(tripId));
    const mkLine = async (country: string) => (await prisma.tripPhrase.create({ data: {
      tripId, english: "Shellfish allergy", romaji: "I am allergic to all shellfish.", script: `(made-up ${country} words)`, headline: HEAD, country,
      followUps: [{ english: "Which dishes have no shellfish?", script: `(made-up ${country} question)` }], addedBy: "CLOrganizer",
    } })).id;
    vi = await mkLine("vietnam"); km = await mkLine("cambodia"); ja = await mkLine("japan");
    expect(JSON.stringify(await cardPhrases(tripId))).toBe(before);
  });

  it("the card that asks gets them, each with its country and headline; a card that doesn't ask gets Japanese lines only", async () => {
    const all = await list(otherTok);
    expect(all.filter((p) => p.english === "Shellfish allergy").map((p) => p.country).sort()).toEqual(["cambodia", "japan", "vietnam"]);
    expect(all.find((p) => p.id === vi)!.headline).toBe(HEAD);
    // (a Japanese line added on the trip has neither)
    const station = all.find((p) => p.english === "Where is the station?")!;
    expect(station.country).toBeNull();
    expect(station.headline).toBeNull();
    const old = await list(otherTok, false);
    expect(old.map((p) => p.english)).toEqual(["Where is the station?"]);
  });

  it("Scout's add and the card's Add don't take it for a line already on the Japanese card", async () => {
    // (the same title and words, asked of Scout: a new Japanese line, never "already on the card")
    const r = await executeTool("add_phrase", { tripId, english: "Shellfish allergy", romaji: "I am allergic to all shellfish." }, other());
    expect(r.result.saved).toBe(true);
    const viaRoute = await request(app).post("/api/phrases").set("Authorization", `Bearer ${otherTok}`).send({ tripId, english: "Shellfish allergy", romaji: "Kai to ebi no arerugii desu" });
    expect(viaRoute.status).toBe(201);
    expect(viaRoute.body.country).toBeNull();
    // (and Scout's remove finds the Japanese line alone by its words: with the three country lines counted, four would
    // fit and it would ask which; the country lines stay)
    const rm = await executeTool("arrange_my_phrases", { tripId, phrase: "I am allergic to all shellfish.", action: "remove", forEveryone: true }, other());
    expect(rm.result.done).toBe(true);
    expect((await list(orgTok)).filter((p) => p.country && !p.removedAt)).toHaveLength(3);
  });

  it("remove and put back: the adder and the organizer for everyone; anyone else only their own card; a gone id is 404", async () => {
    const refused = await request(app).post(`/api/phrases/${km}/remove`).set("Authorization", `Bearer ${otherTok}`).send({});
    expect(refused.status).toBe(403);
    // (their own card: hidden there, still on the organizer's)
    await patch(otherTok, { hidden: [`p:${km}`] });
    expect((await mine(otherTok)).hidden).toEqual([`p:${km}`]);
    expect((await mine(orgTok)).hidden).toEqual([]);
    await patch(otherTok, { hidden: [] });
    // (the organizer, for everyone: hidden, never deleted; twice is once; only they see it to put it back)
    expect((await request(app).post(`/api/phrases/${km}/remove`).set("Authorization", `Bearer ${orgTok}`).send({})).status).toBe(200);
    expect((await request(app).post(`/api/phrases/${km}/remove`).set("Authorization", `Bearer ${orgTok}`).send({})).status).toBe(200);
    expect((await list(otherTok)).some((p) => p.id === km)).toBe(false);
    expect((await list(orgTok)).find((p) => p.id === km)!.removedAt).toBeTruthy();
    expect(await prisma.tripPhrase.count({ where: { id: km } })).toBe(1);
    expect((await request(app).post(`/api/phrases/${km}/put-back`).set("Authorization", `Bearer ${otherTok}`).send({})).status).toBe(403);
    expect((await request(app).post(`/api/phrases/${km}/put-back`).set("Authorization", `Bearer ${orgTok}`).send({})).status).toBe(200);
    expect((await list(otherTok)).some((p) => p.id === km)).toBe(true);
    expect((await request(app).post(`/api/phrases/00000000-0000-0000-0000-000000000000/remove`).set("Authorization", `Bearer ${orgTok}`).send({})).status).toBeGreaterThanOrEqual(403);
  });

  it("a place the person gave it survives their adding a Japanese phrase, and Scout moving one", async () => {
    // (they moved the Vietnamese line under "Hello" on the Vietnamese card, and the Japanese one last on the Japanese card)
    const placed = ["core:vietnam:Hello", `p:${vi}`, "core:japan:Hello", "core:japan:Thank you", `p:${ja}`];
    await patch(otherTok, { order: placed });
    await executeTool("add_phrase", { tripId, english: "One more, please", romaji: "Mou hitotsu onegaishimasu" }, other());
    const added = (await list(otherTok)).find((p) => p.english === "One more, please")!.id;
    let order = (await mine(otherTok)).order;
    // (the new phrase first; then everything they placed, in the order they left it)
    expect(order.slice(0, 6)).toEqual([`p:${added}`, ...placed]);
    // (Scout: "put Excuse me first" — the Japanese card's own keys move; the others keep their order)
    const r = await executeTool("arrange_my_phrases", { tripId, phrase: "Excuse me", action: "move_to_top" }, other());
    expect(r.result.done).toBe(true);
    order = (await phrasePrefsOf(otherId, tripId)).order;
    expect(order[0]).toBe("core:japan:Excuse me");
    const at = (k: string) => order.indexOf(k);
    expect(at("core:vietnam:Hello")).toBeLessThan(at(`p:${vi}`));
    expect(at("core:japan:Thank you")).toBeLessThan(at(`p:${ja}`));
    // (a line nobody placed is in nobody's order: the card draws it with the other added lines, after the everyday ones)
    expect((await mine(orgTok)).order).not.toContain(`p:${vi}`);
    expect(order).not.toContain(`p:${km}`);
  });

  // Ken (Dec 2 2026): "It should be lower down on their list, but available, and only at the top of" one person's list
  describe("a line that is first for one person", () => {
    let a = "", b = "", gone = "";
    const mk = async (english: string, country: string, firstFor: string[]) => (await prisma.tripPhrase.create({ data: {
      tripId, english, romaji: "(made-up English)", script: "(made-up words)", headline: HEAD, country, firstFor, addedBy: "CLOrganizer" } })).id;
    it("the rule itself: their first name, any case; a line they placed stays put; no name, no line", () => {
      const lines = [{ id: "1", firstFor: ["Pat"] }, { id: "2", firstFor: ["sam", "PAT"] }, { id: "3", firstFor: [] }, { id: "4", firstFor: ["", "  "] }];
      expect(withFirstFor(["core:japan:Hello"], "pat", lines)).toEqual(["p:1", "p:2", "core:japan:Hello"]);
      expect(withFirstFor(["core:japan:Hello"], "Pat Hash", lines)).toEqual(["p:1", "p:2", "core:japan:Hello"]);
      expect(withFirstFor(["core:japan:Hello", "p:1"], "Pat", lines)).toEqual(["p:2", "core:japan:Hello", "p:1"]);
      expect(withFirstFor(["core:japan:Hello"], "Sam", lines)).toEqual(["p:2", "core:japan:Hello"]);
      expect(withFirstFor(["core:japan:Hello"], "Patricia", lines)).toEqual(["core:japan:Hello"]);
      expect(withFirstFor(["core:japan:Hello"], "", lines)).toEqual(["core:japan:Hello"]);
      expect(withFirstFor([], "Pat", [])).toEqual([]);
    });
    it("it is first in that person's order and in nobody else's, and reading changes nothing", async () => {
      await prisma.traveler.update({ where: { id: otherId }, data: { preferences: {} } });
      a = await mk("Nut allergy", "vietnam", ["clother"]);
      b = await mk("Nut allergy", "cambodia", ["CLOther"]);
      expect((await mine(otherTok)).order).toEqual([`p:${a}`, `p:${b}`]);
      expect((await mine(otherTok)).order).toEqual([`p:${a}`, `p:${b}`]);
      expect((await mine(orgTok)).order).not.toContain(`p:${a}`);
      // (nothing was saved by reading)
      expect(JSON.stringify((await prisma.traveler.findUnique({ where: { id: otherId } }))!.preferences)).toBe("{}");
    });
    it("no phone is sent whose line it is: not the person's own, not the organizer's", async () => {
      for (const tok of [otherTok, orgTok]) {
        const r = await request(app).get(`/api/phrases/trip/${tripId}?every=1`).set("Authorization", `Bearer ${tok}`);
        expect(r.body.length).toBeGreaterThan(3);
        expect(JSON.stringify(r.body)).not.toMatch(/firstFor|first_for/i);
        // (the two lines themselves, added by the organizer: the person's name is nowhere in what is sent)
        const sent = (r.body as Line[]).filter((p) => p.id === a || p.id === b);
        expect(sent).toHaveLength(2);
        expect(JSON.stringify(sent)).not.toMatch(/clother/i);
      }
    });
    it("they move it down: it stays where they put it; they take it off their card: it stays off", async () => {
      await patch(otherTok, { order: ["core:vietnam:Hello", `p:${a}`] });
      // (the Khmer one they never placed is still first)
      expect((await mine(otherTok)).order).toEqual([`p:${b}`, "core:vietnam:Hello", `p:${a}`]);
      await patch(otherTok, { hidden: [`p:${b}`] });
      expect((await mine(otherTok)).hidden).toEqual([`p:${b}`]);
    });
    it("Scout moving another phrase keeps it; a line taken off everyone's card is first for nobody", async () => {
      await prisma.traveler.update({ where: { id: otherId }, data: { preferences: {} } });
      const r = await executeTool("arrange_my_phrases", { tripId, phrase: "Excuse me", action: "move_to_top" }, other());
      expect(r.result.done).toBe(true);
      const order = (await mine(otherTok)).order;
      expect(order[0]).toBe("core:japan:Excuse me");
      expect(order.indexOf(`p:${a}`)).toBeGreaterThan(0);
      expect(order.indexOf(`p:${a}`)).toBeLessThan(order.indexOf("core:japan:Hello"));
      await prisma.traveler.update({ where: { id: otherId }, data: { preferences: {} } });
      gone = await mk("Egg allergy", "japan", ["CLOther"]);
      expect((await mine(otherTok)).order).toContain(`p:${gone}`);
      expect((await request(app).post(`/api/phrases/${gone}/remove`).set("Authorization", `Bearer ${orgTok}`).send({})).status).toBe(200);
      expect((await mine(otherTok)).order).not.toContain(`p:${gone}`);
      // (a trip id that is not theirs, or not there: an empty order, no error)
      expect((await phrasePrefsOf(otherId, "no-such-trip")).order).toEqual([]);
      expect((await phrasePrefsOf("no-such-person", tripId)).order).toEqual([]);
    });
  });

  it("someone not on the trip gets none of it", async () => {
    const stranger = await prisma.traveler.create({ data: { displayName: "CLStranger" } });
    const tok = signToken({ code: "CLStranger", displayName: "CLStranger", travelerId: stranger.id });
    const r = await request(app).get(`/api/phrases/trip/${tripId}?every=1`).set("Authorization", `Bearer ${tok}`);
    expect(r.status).toBeGreaterThanOrEqual(403);
    expect((await request(app).post(`/api/phrases/${vi}/remove`).set("Authorization", `Bearer ${tok}`).send({})).status).toBeGreaterThanOrEqual(403);
    await prisma.traveler.delete({ where: { id: stranger.id } }).catch(() => {});
  });
});
