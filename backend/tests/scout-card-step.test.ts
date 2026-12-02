/**
 * SCOUT KNOWS THE PHRASE CARD'S COUNTRY LINES (Dec 2 2026; "the Scout step"). A plan trip's phrase card has a tab for each
 * country (Vietnamese, Khmer, Japanese). Scout is told each tab's lines, never whose card has one first, and can arrange
 * any tab as the phone does. Japan's trip is untouched (scout-japan-unchanged.test.ts holds its hashes).
 *
 *  T2  the plan trip's prompt and tools hold the new words and none of the old ones
 *  T3  the PHRASE CARD context: no country line, the line as it was to the byte; with them, a line for each tab
 *  T4  arrange_my_phrases across tabs, chaos
 *  T5  the order the tool saves is the order the phone saves for the same action
 *  T6  the Vietnamese and Khmer everyday lines are the phone's, and the tabs come in the phone's order
 * The model is stubbed and no network is reached. Made-up trip, people and lines only.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";
import { cleanFixtures, makePlan, NAMES_OF } from "./fixtures/scout-fixtures.js";

const sentToModel = vi.hoisted(() => [] as any[]);
vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real: any = await orig();
  class Fake extends real.default {
    constructor(o?: any) {
      super({ apiKey: "test", ...o });
      (this as any).messages = {
        create: async (p: any) => {
          sentToModel.push(p);
          return { id: "stub", type: "message", role: "assistant", model: "stub", stop_reason: "end_turn", stop_sequence: null,
            content: [{ type: "text", text: "(stub)", citations: null }], usage: { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } };
        },
      };
    }
  }
  return { ...real, default: Fake };
});

process.env.JWT_SECRET = "test-secret-scout-card";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { executeTool, scoutTools } = await import("../src/routes/chat.js");
const P = await import("../src/services/phrasePrefs.js");
const { FOOD_SENTENCE_START, FOOD_SENTENCE_END, PLAN_FOOD_SENTENCE } = await import("../src/services/planTrip.js");
const O = await import("../../frontend/src/lib/phraseOrder.ts");
const C = await import("../../frontend/src/lib/phraseCountries.ts");
const prisma = new PrismaClient();

const NAMES = NAMES_OF["card-plan"];
let plan: Awaited<ReturnType<typeof makePlan>>;
let tok = "";
const who = (n: string, id: string) => ({ code: n, displayName: n, travelerId: id });
let pat: ReturnType<typeof who>, sam: ReturnType<typeof who>, stranger: ReturnType<typeof who>;
let guideTrip = "";   // a trip with no plan: Japan's path
const NOW = new Date("2026-12-25T12:00:00Z");
const ask = async (tripId: string, message = "Hello") => {
  sentToModel.length = 0;
  const r = await request(app).post("/api/chat").set("Authorization", `Bearer ${tok}`).send({
    message, context: { page: "Home", tripId }, history: [],
    clientTime: { iso: NOW.toISOString(), localDate: "2026-12-25", localTime: "7:00 PM", weekday: "Friday", timeZone: "Asia/Ho_Chi_Minh" },
  });
  expect(r.status).toBe(200);
  return sentToModel[0];
};
/** Every string in what was sent, one per line */
const texts = (x: unknown): string[] => (typeof x === "string" ? [x] : Array.isArray(x) ? x.flatMap(texts) : x && typeof x === "object" ? Object.values(x).flatMap(texts) : []);
const cardLines = (sent: any) => texts(sent.messages).join("\n").split("\n").filter((l) => l.startsWith("PHRASE CARD"));

beforeAll(async () => {
  await cleanFixtures(prisma, "card-plan");
  plan = await makePlan(prisma, "card-plan");
  tok = signToken({ code: NAMES.a, displayName: NAMES.a, travelerId: plan.travelers.pat });
  pat = who(NAMES.a, plan.travelers.pat); sam = who(NAMES.b, plan.travelers.sam);
  const lost = await prisma.traveler.create({ data: { displayName: "Hashtest Card Stranger" } });
  stranger = who(lost.displayName, lost.id);
  // (a trip that is no plan trip, with Pat on it: Japan's path)
  guideTrip = (await prisma.trip.create({ data: { name: "Hashtest Card Guide Trip", status: "archived", startDate: new Date("2031-01-01"), endDate: new Date("2031-01-05") } })).id;
  await prisma.tripMember.create({ data: { tripId: guideTrip, travelerId: plan.travelers.pat, role: "planner" } });
});
afterAll(async () => {
  await prisma.trip.delete({ where: { id: guideTrip } }).catch(() => {});
  await prisma.traveler.delete({ where: { id: stranger.travelerId } }).catch(() => {});
  await cleanFixtures(prisma, "card-plan");
  await prisma.$disconnect();
});

const mkLine = (country: string, o: Record<string, unknown> = {}) => prisma.tripPhrase.create({ data: { tripId: plan.tripId, country, addedBy: NAMES.a, english: "x", romaji: "y", ...o } as any });
const arrange = (user: ReturnType<typeof who>, input: Record<string, unknown>, tripId = plan.tripId) => executeTool("arrange_my_phrases", { tripId, ...input }, user);
const mineOf = async (u: ReturnType<typeof who>, tripId = plan.tripId) => P.phrasePrefsOf(u.travelerId, tripId);
const reset = async (u: ReturnType<typeof who>) => { await prisma.traveler.update({ where: { id: u.travelerId }, data: { preferences: {} } }); };

describe("T2 the plan trip's prompt and tools", () => {
  let system = "", tools: any[] = [];
  beforeAll(async () => { const s = await ask(plan.tripId); system = s.system[0].text; tools = s.tools; });
  it("hold A1 to A4 and the rule 27 sentence, in the words of the design", () => {
    expect(PLAN_FOOD_SENTENCE).toBe("Food and allergies: PHRASE CARD holds this trip's allergy lines, if any. Point out what the photo shows that may contain those foods, say which line on the card to show a server and where it is, and say plainly that a menu photo can't prove what's in a dish — confirm with the staff.");
    expect(system).toContain(PLAN_FOOD_SENTENCE);
    expect(system).toContain(`("one traveler has a food allergy", not "your allergy")`);
    expect(system).toContain(`- Languages: "INTO JAPANESE" is for Japan. In Vietnam the same rule gives Vietnamese, in Cambodia Khmer. The phrase
  card has a tab for each country of the trip, and PHRASE CARD lists each tab's lines.`);
    expect(system).toContain(`- A food allergy on the card: the card names no person, and neither do you. Never say or guess whose it is; "the
  allergy on the trip's card" is enough.`);
    expect(system).toContain("Never call a dish safe.");
    expect(system).toContain("That card opens from Phrases at the right end of the bottom bar, on any screen.");
    expect(system).not.toContain("opens from 日");
  });
  it("hold none of the old words: no allium, no 玉ねぎ, no 'holds Japanese only', no person beside an allergy", () => {
    const sent = system + JSON.stringify(tools);
    expect(sent).not.toMatch(/allium/i);
    expect(sent).not.toContain("玉ねぎ");
    expect(sent).not.toContain("holds Japanese only");
    // (Japan's food sentence names one of that trip's people: read here from Scout's prompt, written nowhere else)
    const src = readFileSync(new URL("../src/routes/chat.ts", import.meta.url), "utf8");
    const from = src.indexOf(FOOD_SENTENCE_START);
    const japanFood = src.slice(from, src.indexOf(FOOD_SENTENCE_END, from) + FOOD_SENTENCE_END.length);
    const person = /^\((\p{L}+) is allergic/u.exec(japanFood.slice(FOOD_SENTENCE_START.length - 1))?.[1] ?? "";
    expect(person.length).toBeGreaterThan(1);
    expect(sent).not.toContain(japanFood);
    expect(sent).not.toContain(`${person} is allergic`);
    // (that person is still named in rules that have nothing to do with the card: a same-day plan example, Ideas for
    // Wander, the money tool. None of them is within 300 characters of an allergy.)
    expect(sent).not.toMatch(new RegExp(`${person}[\\s\\S]{0,300}allerg|allerg[\\s\\S]{0,300}${person}`, "i"));
  });
  it("B: the add_phrase example is 'Vegetarian'; arrange_my_phrases has a country, with a tab for each", () => {
    const add = tools.find((t) => t.name === "add_phrase");
    expect(add.input_schema.properties.script.description).toContain("('Vegetarian' → a polite written statement)");
    const arr = tools.find((t) => t.name === "arrange_my_phrases");
    expect(arr.input_schema.properties.country).toEqual({ type: "string", enum: ["japan", "vietnam", "cambodia"], description: "which tab of the card; leave out when they didn't say" });
    expect(arr.description).toContain("has a tab for each country of the trip");
    expect(arr.description).not.toContain("日");
    expect(arr.input_schema.required).toEqual(["tripId", "phrase", "action"]);
  });
  it("a trip that is no plan trip is sent neither: its tools have no country and keep their words", () => {
    const arr = (scoutTools as any[]).find((t) => t.name === "arrange_my_phrases");
    expect(arr.input_schema.properties.country).toBeUndefined();
    expect(arr.description).toContain("the 日 card");
    expect((scoutTools as any[]).find((t) => t.name === "add_phrase").input_schema.properties.script.description).toContain("'Allium allergy'");
  });
  it("the plan trip's prompt is rebuilt each time from Japan's: the shared array is never touched", async () => {
    await ask(plan.tripId);
    expect((scoutTools as any[]).find((t) => t.name === "arrange_my_phrases").input_schema.properties.country).toBeUndefined();
  });
});

describe("T3 the PHRASE CARD context", () => {
  const OLD = async () => `PHRASE CARD (everyone's, before each person's own order): ${(await P.cardPhrases(plan.tripId)).filter((p) => !p.removedAt).map((p) => `${p.english}: ${p.local}${p.pronunciation ? ` (${p.pronunciation})` : ""}${p.script ? ` [to show: ${p.script}]` : ""}`).join(" · ")}`;
  let before = "";
  it("a trip with no country line: one line, equal to the old formula's to the byte", async () => {
    const lines = cardLines(await ask(plan.tripId));
    before = await OLD();
    expect(lines).toEqual([before]);
  });
  it("with country lines: the same first line, then a line for each tab in the trip's order", async () => {
    await mkLine("vietnam", { english: "Nut allergy", romaji: "I am allergic to all nuts.", headline: "NO NUTS\n\nKhong an hat", script: "Toi bi di ung voi tat ca cac loai hat.\nXin dung cho hat.", firstFor: ["Zed"],
      followUps: [{ english: "Which dishes have no nuts?", script: "Mon nao khong co hat?" }, { english: "Can it be made without?", script: "Co the nau khong co khong?" }] });
    await mkLine("vietnam", { english: "Gone line", romaji: "Removed line.", script: "Da bo.", headline: "GONE", removedAt: new Date(), removedBy: NAMES.a });
    await mkLine("vietnam", { english: "Where is the pharmacy?", romaji: "Where is the pharmacy?", pronunciation: "Nha thuoc o dau" });
    await mkLine("cambodia", { english: "Egg allergy", romaji: "I am allergic to eggs.", headline: "NO EGGS", script: "(made-up Khmer words)" });
    await mkLine("japan", { english: "Dairy allergy", romaji: "I am allergic to dairy.", headline: "NO DAIRY", script: "(made-up Japanese words)" });
    const sent = await ask(plan.tripId);
    const lines = cardLines(sent);
    if (process.env.DUMP_CARD) console.log(`\n${lines.join("\n")}\n`);
    expect(lines).toHaveLength(5);
    // (last: what can be added where, so Scout offers no line it cannot add)
    expect(lines[4]).toBe("PHRASE CARD, adding a line: add_phrase writes to the Japanese tab only. Never offer to add a line, or another wording of one, to the Vietnamese or Khmer tab: offer the words in your answer.");
    expect(lines[0]).toBe(before);
    expect(lines[0]).not.toContain("allergy");
    const everyday = (rows: { english: string; local: string; pronunciation: string }[]) => rows.map((p) => `${p.english}: ${p.local} (${p.pronunciation})`).join(" · ");
    expect(lines[1]).toBe(`PHRASE CARD, Vietnamese tab: ${everyday(P.VIETNAM_EVERYDAY)}`
      + ` · Nut allergy: I am allergic to all nuts. [a line to show: "Show large"; its headline: NO NUTS / Khong an hat; its words: Toi bi di ung voi tat ca cac loai hat. / Xin dung cho hat.]`
      + ` [its questions: Which dishes have no nuts?: Mon nao khong co hat? · Can it be made without?: Co the nau khong co khong?]`
      + ` · Where is the pharmacy?: Where is the pharmacy? (Nha thuoc o dau)`);
    expect(lines[2]).toBe(`PHRASE CARD, Khmer tab: ${everyday(P.CAMBODIA_EVERYDAY)} · Egg allergy: I am allergic to eggs. [a line to show: "Show large"; its headline: NO EGGS; its words: (made-up Khmer words)]`);
    // (the Japanese tab's line holds only its country lines: its other lines are in the first line)
    expect(lines[3]).toBe(`PHRASE CARD, Japanese tab: Dairy allergy: I am allergic to dairy. [a line to show: "Show large"; its headline: NO DAIRY; its words: (made-up Japanese words)]`);
    expect(lines.join("\n")).not.toContain("Gone line");
    // (whose card has it first: nowhere in what Scout was sent)
    expect(JSON.stringify(sent)).not.toContain("Zed");
    expect(JSON.stringify(sent)).not.toMatch(/first_for|firstFor|first for/i);
  });
  it("a line taken off everyone's card is gone from Scout's lines; with none left, there are no tab lines", async () => {
    await prisma.tripPhrase.updateMany({ where: { tripId: plan.tripId, country: { not: null } }, data: { removedAt: new Date() } });
    const lines = cardLines(await ask(plan.tripId));
    expect(lines).toEqual([before]);
    await prisma.tripPhrase.updateMany({ where: { tripId: plan.tripId, country: { not: null }, english: { not: "Gone line" } }, data: { removedAt: null } });
  });
  it("a trip that is no plan trip is sent the one line even with a country line on it", async () => {
    await prisma.tripPhrase.create({ data: { tripId: guideTrip, country: "vietnam", addedBy: NAMES.a, english: "Nut allergy", romaji: "x", script: "y", headline: "z" } });
    const lines = cardLines(await ask(guideTrip));
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^PHRASE CARD \(everyone's, before each person's own order\): Hello: Konnichiwa/);
    expect(lines[0]).not.toContain("Nut allergy");
  });
});

describe("T4 arrange_my_phrases across the card's tabs", () => {
  let vi_ = "", km_ = "", ja_ = "";
  beforeAll(async () => {
    await reset(pat); await reset(sam);
    vi_ = (await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "Nut allergy" } })).id;
    km_ = (await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "Egg allergy" } })).id;
    ja_ = (await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "Dairy allergy" } })).id;
  });
  it("each tab, with country: a line on it is moved first, and the others' places are kept", async () => {
    const a = await arrange(pat, { phrase: "nut allergy", action: "move_to_top", country: "vietnam" });
    expect(a.result.done).toBe(true);
    expect(a.result.tab).toBe("Vietnamese");
    expect((await mineOf(pat)).order[0]).toBe(`p:${vi_}`);
    const b = await arrange(pat, { phrase: "Egg allergy", action: "move_to_top", country: "cambodia" });
    expect(b.result.tab).toBe("Khmer");
    let order = (await mineOf(pat)).order;
    expect(order[0]).toBe(`p:${km_}`);
    // (the Vietnamese tab's own order is still first among its keys: moving the Khmer tab did not undo it)
    expect(order.indexOf(`p:${vi_}`)).toBeLessThan(order.indexOf("core:vietnam:Hello"));
    const c = await arrange(pat, { phrase: "Dairy allergy", action: "move_to_bottom", country: "japan" });
    expect(c.result.tab).toBe("Japanese");
    order = (await mineOf(pat)).order;
    expect(order.filter((k) => k.startsWith("core:japan") || k === `p:${ja_}`).pop()).toBe(`p:${ja_}`);
    expect(order.indexOf(`p:${vi_}`)).toBeLessThan(order.indexOf("core:vietnam:Hello"));
  });
  it("no country, and the phrase fits one tab: it acts there", async () => {
    const r = await arrange(sam, { phrase: "Egg allergy", action: "remove" });
    expect(r.result.done).toBe(true);
    expect(r.result.tab).toBe("Khmer");
    expect((await mineOf(sam)).hidden).toEqual([`p:${km_}`]);
  });
  it("no country, and the phrase fits all three tabs: nothing is saved, and the result names the tabs so Scout asks", async () => {
    const was = JSON.stringify(await mineOf(pat));
    const r = await arrange(pat, { phrase: "Excuse me", action: "remove" });
    expect(r.result.done).toBeUndefined();
    expect(r.result.error).toMatch(/more than one tab/);
    expect(r.result.tabs).toEqual(["Vietnamese", "Khmer", "Japanese"]);
    expect(JSON.stringify(await mineOf(pat))).toBe(was);
    // (and with the country it was asked for, it acts)
    const ok = await arrange(pat, { phrase: "Excuse me", action: "remove", country: "vietnam" });
    expect(ok.result.done).toBe(true);
    expect((await mineOf(pat)).hidden).toContain("core:vietnam:Excuse me");
    expect((await mineOf(pat)).hidden).not.toContain("core:japan:Excuse me");
  });
  it("twice in a row: the same order, a key hidden once", async () => {
    await arrange(sam, { phrase: "Thank you", action: "move_to_top", country: "cambodia" });
    const once = JSON.stringify(await mineOf(sam));
    await arrange(sam, { phrase: "Thank you", action: "move_to_top", country: "cambodia" });
    expect(JSON.stringify(await mineOf(sam))).toBe(once);
    await arrange(sam, { phrase: "Orkun", action: "remove", country: "cambodia" });
    await arrange(sam, { phrase: "Orkun", action: "remove", country: "cambodia" });
    expect((await mineOf(sam)).hidden.filter((k) => k === "core:cambodia:Thank you")).toHaveLength(1);
    const order = (await mineOf(sam)).order;
    expect(new Set(order).size).toBe(order.length);
  });
  it("a country the trip doesn't have, or no country at all by that name: an error that lists the tabs, nothing saved", async () => {
    const was = JSON.stringify(await mineOf(pat));
    for (const country of ["portugal", "narnia", "Vietnam "]) {
      const r = await arrange(pat, { phrase: "Hello", action: "remove", country });
      expect(r.result.error, country).toMatch(/no .* tab/);
      expect(r.result.tabs).toEqual(["Vietnamese", "Khmer", "Japanese"]);
    }
    expect(JSON.stringify(await mineOf(pat))).toBe(was);
    // (empty or null is "didn't say")
    expect((await arrange(pat, { phrase: "Egg allergy", action: "move_to_top", country: "" })).result.done).toBe(true);
    expect((await arrange(pat, { phrase: "Egg allergy", action: "move_to_top", country: null })).result.done).toBe(true);
  });
  it("a phrase that fits nothing: the result lists that tab's lines", async () => {
    const r = await arrange(pat, { phrase: "Zzzzz", action: "remove", country: "vietnam" });
    expect(r.result.error).toBe("No phrase on the card fits that.");
    // (a country line to show goes by its English title: its second line is a paragraph)
    expect(r.result.onTheCard).toContain("Nut allergy");
    expect(r.result.onTheCard.join("|")).not.toContain("I am allergic to all nuts.");
    expect(r.result.onTheCard).toContain("Xin chào (Hello)");
    expect(r.result.onTheCard.join("|")).not.toContain("Egg allergy");
    // (no country: every tab's lines, each with its tab)
    const all = await arrange(pat, { phrase: "Zzzzz", action: "remove" });
    expect(all.result.onTheCard).toContain("Khmer: Orkun (Thank you)");
    expect(all.result.onTheCard).toContain("Vietnamese: Xin chào (Hello)");
    // (a word that fits several lines of one tab)
    const two = await arrange(pat, { phrase: "e", action: "remove", country: "vietnam" });
    expect(two.result.error).toMatch(/More than one phrase fits/);
  });
  it("a Vietnamese everyday line hidden, then put back", async () => {
    await reset(sam);
    expect((await arrange(sam, { phrase: "Delicious", action: "remove", country: "vietnam" })).result.done).toBe(true);
    expect((await mineOf(sam)).hidden).toEqual(["core:vietnam:Delicious!"]);
    expect((await arrange(sam, { phrase: "Delicious", action: "put_back", country: "vietnam" })).result.done).toBe(true);
    expect((await mineOf(sam)).hidden).toEqual([]);
  });
  it("off everyone's card: someone who may not can take it off only their own; its adder and the organizer can, and put it back", async () => {
    // (the line was added by Pat, who is also the trip's first member)
    const noway = await arrange(sam, { phrase: "Nut allergy", action: "remove", forEveryone: true, country: "vietnam" });
    expect(noway.result.onlyTheirCard).toBe(true);
    expect(noway.result.notForEveryone).toBeTruthy();
    expect((await prisma.tripPhrase.findUniqueOrThrow({ where: { id: vi_ } })).removedAt).toBeNull();
    // (without the words "for everyone" it is the person's own card, even for its adder)
    const own = await arrange(pat, { phrase: "Nut allergy", action: "remove", country: "vietnam" });
    expect(own.result.onlyTheirCard).toBe(true);
    expect((await prisma.tripPhrase.findUniqueOrThrow({ where: { id: vi_ } })).removedAt).toBeNull();
    await arrange(pat, { phrase: "Nut allergy", action: "put_back", country: "vietnam" });
    const all = await arrange(pat, { phrase: "Nut allergy", action: "remove", forEveryone: true, country: "vietnam" });
    expect(all.result.offEveryonesCard).toBe(true);
    expect((await prisma.tripPhrase.findUniqueOrThrow({ where: { id: vi_ } })).removedAt).not.toBeNull();
    // (taken off: only put_back can name it, and only those who may)
    expect((await arrange(sam, { phrase: "Nut allergy", action: "put_back", country: "vietnam" })).result.error).toMatch(/Only the person who added it/);
    expect((await arrange(sam, { phrase: "Nut allergy", action: "move_to_top", country: "vietnam" })).result.error).toBe("No phrase on the card fits that.");
    expect((await arrange(pat, { phrase: "Nut allergy", action: "put_back", country: "vietnam" })).result.backOnEveryonesCard).toBe(true);
    expect((await prisma.tripPhrase.findUniqueOrThrow({ where: { id: vi_ } })).removedAt).toBeNull();
  });
  it("someone not on the trip: refused, nothing saved; a sign-in with no person too", async () => {
    expect((await arrange(stranger, { phrase: "Hello", action: "remove", country: "vietnam" })).result.error).toBe("That trip isn't one of yours.");
    expect((await prisma.traveler.findUniqueOrThrow({ where: { id: stranger.travelerId } })).preferences ?? {}).toEqual({});
    expect((await executeTool("arrange_my_phrases", { tripId: plan.tripId, phrase: "Hello", action: "remove" }, { code: "x", displayName: "x" })).result.error).toMatch(/no person/);
  });
  it("empty input, an unknown action, a missing trip", async () => {
    expect((await arrange(pat, { phrase: "", action: "remove", country: "vietnam" })).result.error).toBe("Which phrase?");
    expect((await arrange(pat, { phrase: "Hello", action: "explode", country: "vietnam" })).result.error).toMatch(/Say remove/);
    expect((await arrange(pat, { phrase: "Hello", action: "remove" }, "no-such-trip")).result.error).toBe("That trip isn't one of yours.");
  });
  it("what the tool says back about a country line to show is its English title, never its paragraph", async () => {
    const r = await arrange(sam, { phrase: "Nut allergy", action: "move_to_top", country: "vietnam" });
    expect(r.result.phrase).toBe("Nut allergy");
    expect(r.actionDescription).toBe("First on your phrase card: Nut allergy");
    // (an everyday line keeps its words)
    const e = await arrange(sam, { phrase: "Hello", action: "move_to_bottom", country: "vietnam" });
    expect(e.result.phrase).toBe("Xin chào (Hello)");
    expect(e.actionDescription).toBe("Last on your phrase card: Xin chào");
  });
  it("add_phrase on a plan trip: a title that is a country line's, or holds it, adds nothing and says where the line is", async () => {
    const n = await prisma.tripPhrase.count({ where: { tripId: plan.tripId } });
    for (const english of ["Nut allergy", "nut allergy card", "A Nut Allergy card for the waiter", "Allergy card for nut", "Allergic to nuts", "Nut allergies"]) {
      const r = await executeTool("add_phrase", { tripId: plan.tripId, english, romaji: "I cannot eat nuts.", script: "ナッツは食べられません。" }, pat);
      expect(r.result.alreadyOnCard, english).toEqual({ english: "Nut allergy", tabs: ["Vietnamese"] });
      expect(r.result.say).toContain("Phrases");
      expect(r.result.say).not.toContain("日");
    }
    expect(await prisma.tripPhrase.count({ where: { tripId: plan.tripId } })).toBe(n);
    // (a line that is not one of them is added as before, and a second asking for it is told "Phrases, the Japanese tab")
    const ok = await executeTool("add_phrase", { tripId: plan.tripId, english: "Vegetarian", romaji: "I do not eat meat or fish.", script: "肉と魚は食べません。" }, pat);
    expect(ok.result.alreadyOnCard).toBeUndefined();
    // (one word of the title is not the title: "Peanut allergy" is no "Nut allergy", "Allergy" alone is no line)
    // (and a line about a reaction is another line, though it holds both words)
    const others = ["Peanut allergy", "Allergy", "Nut allergy reaction: call a doctor"];
    for (const english of others) {
      const o = await executeTool("add_phrase", { tripId: plan.tripId, english, romaji: "x " + english, script: "アレルギー", anotherWay: false }, pat);
      expect(o.result.alreadyOnCard?.tabs, english).toBeUndefined();
    }
    await prisma.tripPhrase.deleteMany({ where: { tripId: plan.tripId, english: { in: others } } });
    expect(await prisma.tripPhrase.count({ where: { tripId: plan.tripId } })).toBe(n + 1);
    const again = await executeTool("add_phrase", { tripId: plan.tripId, english: "Vegetarian", romaji: "I do not eat meat or fish.", script: "肉と魚は食べません。" }, pat);
    expect(again.result.say).toContain("under Phrases, the Japanese tab");
    expect(await prisma.tripPhrase.count({ where: { tripId: plan.tripId } })).toBe(n + 1);
    // (a trip that is no plan trip: the country line there stops nothing, and the old words stand)
    const g = await executeTool("add_phrase", { tripId: guideTrip, english: "Hello", romaji: "Konnichiwa" }, pat);
    expect(g.result.say).toContain("under 日");
  });
  it("a trip that is no plan trip, given a country: it behaves as it always did (the Japanese card, its own order)", async () => {
    await reset(pat);
    const r = await arrange(pat, { phrase: "Excuse me", action: "move_to_top", country: "vietnam" }, guideTrip);
    expect(r.result.done).toBe(true);
    expect(r.result.phrase).toBe("Sumimasen (Excuse me)");
    expect(r.result.tab).toBeUndefined();
    expect((await mineOf(pat, guideTrip)).order[0]).toBe("core:japan:Excuse me");
    // (and the country line on that trip is still no part of the card it arranges)
    expect((await arrange(pat, { phrase: "Nut allergy", action: "remove", country: "vietnam" }, guideTrip)).result.error).toBe("No phrase on the card fits that.");
  });
});

describe("T5 what the tool saves is what the phone saves for the same action", () => {
  // (frontend PhraseCard.tsx: rows = the open tab's everyday lines and the lines added for it; orderNow = cardOrder(rows,
  // mine.order); an action calls arrange({ order, hidden }), which saves orderToSave(order, mine.order) and hidden.)
  const phoneRows = async (country: "vietnam" | "cambodia" | "japan") => {
    const lines = (await request(app).get(`/api/phrases/trip/${plan.tripId}?every=1`).set("Authorization", `Bearer ${tok}`)).body as { id: string; country?: string | null }[];
    const everyday = { vietnam: P.VIETNAM_EVERYDAY, cambodia: P.CAMBODIA_EVERYDAY, japan: P.JAPAN_EVERYDAY }[country];
    return [...everyday.map((p) => ({ key: `core:${country}:${p.english}` })), ...lines.filter((p) => O.countryOfLine(p) === country).map((p) => ({ key: `p:${p.id}` }))];
  };
  const SEED = ["core:japan:Sumimasen", "core:cambodia:Hello", "p:gone", "core:vietnam:Yes", "core:japan:Hello"];
  const cases: { phrase: string; action: "remove" | "put_back" | "move_to_top" | "move_to_bottom"; country: "vietnam" | "cambodia" | "japan"; key: string }[] = [
    { phrase: "Thank you", action: "move_to_top", country: "vietnam", key: "core:vietnam:Thank you" },
    { phrase: "Hello", action: "move_to_bottom", country: "cambodia", key: "core:cambodia:Hello" },
    { phrase: "Delicious", action: "remove", country: "vietnam", key: "core:vietnam:Delicious!" },
    { phrase: "Delicious", action: "put_back", country: "vietnam", key: "core:vietnam:Delicious!" },
    { phrase: "Check please", action: "move_to_top", country: "japan", key: "core:japan:Check please" },
    { phrase: "No", action: "remove", country: "cambodia", key: "core:cambodia:No" },
  ];
  it("six actions in a row, from a saved order that holds keys of every tab and a key that is gone", async () => {
    await reset(pat);
    await P.savePhrasePrefs(pat.travelerId, plan.tripId, { order: SEED, hidden: ["core:japan:Yes please"] });
    for (const c of cases) {
      const mine = await mineOf(pat);
      const rows = await phoneRows(c.country);
      const orderNow = O.cardOrder(rows, mine.order);
      let order = orderNow, hidden = mine.hidden;
      if (c.action === "remove") hidden = [...mine.hidden, c.key];
      else if (c.action === "put_back") hidden = mine.hidden.filter((k) => k !== c.key);
      else if (c.action === "move_to_top") { order = [c.key, ...orderNow.filter((k) => k !== c.key)]; hidden = mine.hidden.filter((k) => k !== c.key); }
      else { order = [...orderNow.filter((k) => k !== c.key), c.key]; hidden = mine.hidden.filter((k) => k !== c.key); }
      const phone = { order: O.orderToSave(order, mine.order), hidden: [...new Set(hidden)] };
      const r = await arrange(pat, { phrase: c.phrase, action: c.action, country: c.country });
      expect(r.result.done, `${c.action} ${c.phrase}`).toBe(true);
      expect(await mineOf(pat), `${c.action} ${c.phrase} (${c.country})`).toEqual(phone);
    }
  });
  it("and a line with an id (the Vietnamese allergy line) the same way", async () => {
    const id = (await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "Nut allergy" } })).id;
    const mine = await mineOf(pat);
    const orderNow = O.cardOrder(await phoneRows("vietnam"), mine.order);
    const phone = { order: O.orderToSave([`p:${id}`, ...orderNow.filter((k) => k !== `p:${id}`)], mine.order), hidden: mine.hidden };
    await arrange(pat, { phrase: "Nut allergy", action: "move_to_top", country: "vietnam" });
    expect(await mineOf(pat)).toEqual(phone);
  });
  it("the tool's order helpers are the phone's, on the same inputs", () => {
    const rows = [{ key: "a" }, { key: "b" }, { key: "c" }];
    for (const mine of [[], ["c", "a"], ["z", "b"], ["x", "y"]]) {
      expect(P.tabOrder(rows.map((r) => r.key), mine)).toEqual(O.cardOrder(rows, mine));
      expect(P.orderToSave(["b", "a"], mine)).toEqual(O.orderToSave(["b", "a"], mine));
    }
  });
});

describe("T6 the phone's everyday lines and tabs", () => {
  const src = readFileSync(new URL("../../frontend/src/components/PhraseCard.tsx", import.meta.url), "utf8");
  const block = (from: string, to: string) => src.slice(src.indexOf(`  ${from}: {`), src.indexOf(`  ${to}: {`));
  const rowsOf = (text: string) => [...text.matchAll(/\{ english: "([^"]+)", local: "([^"]+)", pronunciation: "([^"]+)" \}/g)].map((m) => ({ english: m[1], local: m[2], pronunciation: m[3] }));
  it("Vietnamese, Khmer and Japanese everyday lines equal PhraseCard.tsx's, in its order", () => {
    expect(rowsOf(block("vietnam", "cambodia"))).toEqual(P.VIETNAM_EVERYDAY);
    expect(rowsOf(block("cambodia", "portugal"))).toEqual(P.CAMBODIA_EVERYDAY);
    expect(rowsOf(block("japan", "vietnam"))).toEqual(P.JAPAN_EVERYDAY);
    expect(P.VIETNAM_EVERYDAY).toHaveLength(7);
    expect(P.CAMBODIA_EVERYDAY).toHaveLength(7);
  });
  it("the tabs' names and the tab letters' language names are the phone's", () => {
    expect(P.CARD_TABS.vietnam.language).toBe("Vietnamese");
    expect(P.CARD_TABS.cambodia.language).toBe("Khmer");
    expect(P.CARD_TABS.japan.language).toBe("Japanese");
    expect(block("vietnam", "cambodia")).toContain(`language: "Vietnamese"`);
    expect(block("cambodia", "portugal")).toContain(`language: "Khmer"`);
    expect(block("japan", "vietnam")).toContain(`language: "Japanese"`);
  });
  it("the trip's tabs come in the phone's order (phraseCountries.ts countriesInVisitOrder), Portugal left out", async () => {
    expect(await P.tripCardCountries(plan.tripId)).toEqual(["vietnam", "cambodia", "japan"]);
    const t = await prisma.trip.create({ data: { name: "Hashtest Card Order Trip", status: "archived", startDate: new Date("2031-03-01"), endDate: new Date("2031-03-20") } });
    try {
      const mk = (name: string, country: string | null, seq: number, arrive: string | null, hidden = false) => prisma.city.create({ data: { tripId: t.id, name, country, sequenceOrder: seq, arrivalDate: arrive ? new Date(`${arrive}T00:00:00Z`) : null, hidden } });
      await mk("Lisbon", "Portugal", 0, "2031-03-02");
      await mk("Siem Reap", null, 1, "2031-03-05");
      await mk("Somewhere", "Japan", 2, "2031-03-03");
      await mk("Nowhere", null, 3, null);
      await mk("Hanoi", "Vietnam", 4, "2031-03-01", true);
      const cities = [{ name: "Lisbon", country: "Portugal", arrivalDate: "2031-03-02", sequenceOrder: 0 }, { name: "Siem Reap", arrivalDate: "2031-03-05", sequenceOrder: 1 },
        { name: "Somewhere", country: "Japan", arrivalDate: "2031-03-03", sequenceOrder: 2 }, { name: "Nowhere", sequenceOrder: 3 }];
      expect(C.countriesInVisitOrder(cities)).toEqual(["portugal", "japan", "cambodia"]);
      expect(await P.tripCardCountries(t.id)).toEqual(["japan", "cambodia"]);
    } finally { await prisma.trip.delete({ where: { id: t.id } }); }
  });
});
