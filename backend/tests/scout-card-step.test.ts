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
 *  T9  a line added in each tab's language, by Scout and by the card's own Add (Dec 15 2026)
 *  T10 the translator's lines checked for each language; T11 its routes, the model's reply set by the test
 *  T12 a line to say changed by Scout on everyone's card, an everyday line or an added one, and put back (Dec 17 2026)
 * The model is stubbed and no network is reached. Made-up trip, people and lines only.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { readFileSync } from "fs";
import { PrismaClient } from "@prisma/client";
import { cleanFixtures, makePlan, NAMES_OF } from "./fixtures/scout-fixtures.js";

const sentToModel = vi.hoisted(() => [] as any[]);
// (what the stubbed model answers next: T11 sets the translator's reply)
const nextReply = vi.hoisted(() => ({ text: "(stub)" }));
vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real: any = await orig();
  class Fake extends real.default {
    constructor(o?: any) {
      super({ apiKey: "test", ...o });
      (this as any).messages = {
        create: async (p: any) => {
          sentToModel.push(p);
          return { id: "stub", type: "message", role: "assistant", model: "stub", stop_reason: "end_turn", stop_sequence: null,
            content: [{ type: "text", text: nextReply.text, citations: null }], usage: { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 } };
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
const { FOOD_SENTENCE_START, FOOD_SENTENCE_END, PLAN_FOOD_SENTENCE, ADD_COUNTRY, CHANGE_PHRASE } = await import("../src/services/planTrip.js");
const S = await import("../src/services/phraseSuggest.js");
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
  // (Ken, Dec 15 2026, in Hanoi, on Scout saying it could add to the Japanese tab only: "wander should be able to add
  // phrases in all languages")
  it("B2: add_phrase takes the country of the tab, must be given it, and says how each language's line is written", () => {
    const add = tools.find((t) => t.name === "add_phrase");
    expect(add.input_schema.properties.country).toEqual(ADD_COUNTRY);
    expect(ADD_COUNTRY.enum).toEqual(["japan", "vietnam", "cambodia"]);
    expect(add.input_schema.required).toEqual(["tripId", "english", "romaji", "country"]);
    expect(add.description.startsWith("Add a line to the shared trip phrase card, on the tab of one country (country). Use when user says 'add a phrase', 'how do you say X in Vietnamese' (or Khmer, or Japanese), ")).toBe(true);
    for (const w of ["For vietnam: romaji is the Vietnamese itself, with every tone and vowel mark", "script is the same Vietnamese again, always", "For cambodia: romaji is the Khmer in plain Latin letters", "never Khmer script", "script is the same line in Khmer script, always",
      // (Batch 209, the Dec 17 trial: a Khmer line added by Scout came back with its Latin letters as its sounding-out)
      "pronunciation sounds it out for an English speaker and is never the romaji's letters again", "hyphens inside a word, no apostrophe standing for a vowel ('Orkun' → 'Aw-koon')"]) expect(ADD_COUNTRY.description).toContain(w);
    expect(system).toContain("add_phrase adds a line to any tab: give it the country whose language the line is");
    expect(system + JSON.stringify(tools)).not.toMatch(/Japanese lines only|Japanese tab only|never add_phrase them/);
  });
  it("a trip that is no plan trip is sent neither: its tools have no country and keep their words", () => {
    const arr = (scoutTools as any[]).find((t) => t.name === "arrange_my_phrases");
    expect(arr.input_schema.properties.country).toBeUndefined();
    expect(arr.description).toContain("the 日 card");
    const add = (scoutTools as any[]).find((t) => t.name === "add_phrase");
    expect(add.input_schema.properties.script.description).toContain("'Allium allergy'");
    expect(add.input_schema.properties.country).toBeUndefined();
    expect(add.input_schema.required).toEqual(["tripId", "english", "romaji"]);
    expect(add.description.startsWith("Add a line to the shared trip phrase card. Use when user says 'add a phrase', 'how do you say X in Japanese', ")).toBe(true);
  });
  it("the plan trip's prompt is rebuilt each time from Japan's: the shared array is never touched", async () => {
    await ask(plan.tripId);
    expect((scoutTools as any[]).find((t) => t.name === "arrange_my_phrases").input_schema.properties.country).toBeUndefined();
    const add = (scoutTools as any[]).find((t) => t.name === "add_phrase");
    expect(add.input_schema.properties.country).toBeUndefined();
    expect(add.input_schema.required).toEqual(["tripId", "english", "romaji"]);
  });
});

describe("T3 the PHRASE CARD context", () => {
  const OLD = async () => `PHRASE CARD (everyone's, before each person's own order): ${(await P.cardPhrases(plan.tripId)).filter((p) => !p.removedAt).map((p) => `${p.english}: ${p.local}${p.pronunciation ? ` (${p.pronunciation})` : ""}${p.script ? ` [to show: ${p.script}]` : ""}`).join(" · ")}`;
  let before = "";
  const everydayOf = (rows: { english: string; local: string; pronunciation: string }[]) => rows.map((p) => `${p.english}: ${p.local} (${p.pronunciation})`).join(" · ");
  const ADDING = "PHRASE CARD, adding a line: add_phrase adds to the tab of the country you give it: vietnam for the Vietnamese tab, cambodia for the Khmer tab, japan for the Japanese tab.";
  it("a trip with no country line: the first line is the old formula's to the byte; then each other tab's everyday lines, and where a line can be added", async () => {
    const lines = cardLines(await ask(plan.tripId));
    before = await OLD();
    expect(await P.tripCardCountries(plan.tripId)).toEqual(["vietnam", "cambodia", "japan"]);
    expect(lines).toEqual([before, `PHRASE CARD, Vietnamese tab: ${everydayOf(P.VIETNAM_EVERYDAY)}`, `PHRASE CARD, Khmer tab: ${everydayOf(P.CAMBODIA_EVERYDAY)}`, ADDING]);
  });
  it("with country lines: the same first line, then a line for each tab in the trip's order", async () => {
    await mkLine("vietnam", { english: "Nut allergy", romaji: "I am allergic to all nuts.", headline: "NO NUTS\n\nKhong an hat", script: "Toi bi di ung voi tat ca cac loai hat.\nXin dung cho hat.", firstFor: ["Zed"],
      followUps: [{ english: "Which dishes have no nuts?", script: "Mon nao khong co hat?" }, { english: "Can it be made without?", script: "Co the nau khong co khong?" }] });
    await mkLine("vietnam", { english: "Gone line", romaji: "Removed line.", script: "Da bo.", headline: "GONE", removedAt: new Date(), removedBy: NAMES.a });
    await mkLine("vietnam", { english: "Where is the pharmacy?", romaji: "Where is the pharmacy?", pronunciation: "Nha thuoc o dau" });
    await mkLine("cambodia", { english: "Egg allergy", romaji: "I am allergic to eggs.", headline: "NO EGGS", script: "(made-up Khmer words)" });
    await mkLine("japan", { english: "Dairy allergy", romaji: "I am allergic to dairy.", headline: "NO DAIRY", script: "(made-up Japanese words)", followUps: [{ english: "Is there butter in it?", script: "(made-up question)" }] });
    const sent = await ask(plan.tripId);
    const lines = cardLines(sent);
    if (process.env.DUMP_CARD) console.log(`\n${lines.join("\n")}\n`);
    expect(lines).toHaveLength(5);
    // (last: where a line can be added. Dec 2 to Dec 15 2026 this line said the Japanese tab only.)
    expect(lines[4]).toBe(ADDING);
    expect(lines.join("\n")).not.toMatch(/Japanese tab only|Never offer to add/);
    expect(lines[0]).toBe(before);
    expect(lines[0]).not.toContain("allergy");
    const everyday = (rows: { english: string; local: string; pronunciation: string }[]) => rows.map((p) => `${p.english}: ${p.local} (${p.pronunciation})`).join(" · ");
    expect(lines[1]).toBe(`PHRASE CARD, Vietnamese tab: ${everyday(P.VIETNAM_EVERYDAY)}`
      + ` · Nut allergy: I am allergic to all nuts. [a line to show: "Show large"; its headline: NO NUTS / Khong an hat; its words: Toi bi di ung voi tat ca cac loai hat. / Xin dung cho hat.]`
      + ` · Where is the pharmacy?: Where is the pharmacy? (Nha thuoc o dau)`);
    expect(lines[2]).toBe(`PHRASE CARD, Khmer tab: ${everyday(P.CAMBODIA_EVERYDAY)} · Egg allergy: I am allergic to eggs. [a line to show: "Show large"; its headline: NO EGGS; its words: (made-up Khmer words)]`);
    // (the Japanese tab's line holds only its country lines: its other lines are in the first line)
    // (Batch 220: an allergy card's ready-made questions reach Scout in Japanese only. Ken, Dec 18 2026, of the
    // Vietnamese card's: "Do not include them.")
    expect(lines[1]).not.toContain("its questions");
    expect(lines[3]).toBe(`PHRASE CARD, Japanese tab: Dairy allergy: I am allergic to dairy. [a line to show: "Show large"; its headline: NO DAIRY; its words: (made-up Japanese words)] [its questions: Is there butter in it?: (made-up question)]`);
    expect(lines.join("\n")).not.toContain("Gone line");
    // (whose card has it first: nowhere in what Scout was sent)
    expect(JSON.stringify(sent)).not.toContain("Zed");
    expect(JSON.stringify(sent)).not.toMatch(/first_for|firstFor|first for/i);
  });
  it("a line taken off everyone's card is gone from Scout's lines; with none left, each tab has its everyday lines alone", async () => {
    await prisma.tripPhrase.updateMany({ where: { tripId: plan.tripId, country: { not: null } }, data: { removedAt: new Date() } });
    const lines = cardLines(await ask(plan.tripId));
    expect(lines).toEqual([before, `PHRASE CARD, Vietnamese tab: ${everydayOf(P.VIETNAM_EVERYDAY)}`, `PHRASE CARD, Khmer tab: ${everydayOf(P.CAMBODIA_EVERYDAY)}`, ADDING]);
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
      const r = await executeTool("add_phrase", { tripId: plan.tripId, english, romaji: "I cannot eat nuts.", script: "Tôi không ăn được các loại hạt.", country: "vietnam" }, pat);
      expect(r.result.alreadyOnCard, english).toEqual({ english: "Nut allergy", tabs: ["Vietnamese"] });
      expect(r.result.say).toContain("Phrases");
      expect(r.result.say).not.toContain("日");
    }
    expect(await prisma.tripPhrase.count({ where: { tripId: plan.tripId } })).toBe(n);
    // (the card stops a line for its own tab only: the Vietnamese card is no Japanese one, and Japan's tab has none)
    const jp = await executeTool("add_phrase", { tripId: plan.tripId, english: "Nut allergy", romaji: "I cannot eat nuts.", script: "ナッツは食べられません。", country: "japan" }, pat);
    expect(jp.result.saved).toBe(true);
    expect(jp.result.tab).toBe("Japanese");
    await prisma.tripPhrase.deleteMany({ where: { tripId: plan.tripId, english: "Nut allergy", country: null } });
    await reset(pat);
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

// Ken, Dec 15 2026, in Hanoi. Scout had told him: "I can only add lines to the Japanese tab of the card — Vietnamese and
// Khmer lines have to live in my answers like this one." Ken: "wander should be able to add phrases in all languages."
// The people: Pat, in Hanoi, wants "Where is the pharmacy?" kept in Vietnamese; later, in Siem Reap, "No ice, please"
// in Khmer. Each is asked of Scout and of the card's own Add.
describe("T9 a line added in the language of each tab", () => {
  const VI = { english: "No ice, please", romaji: "Xin đừng cho đá", pronunciation: "Sin dung chaw dah" };
  const KM = { english: "No ice, please", romaji: "Som kom dak tuk kork", pronunciation: "Som kom dak tuk kork", script: "សូមកុំដាក់ទឹកកក" };
  const made: string[] = [];
  const post = (body: Record<string, unknown>) => request(app).post("/api/phrases").set("Authorization", `Bearer ${tok}`).send({ tripId: plan.tripId, ...body });
  beforeAll(async () => { await reset(pat); await reset(sam); });
  afterAll(async () => { await prisma.tripPhrase.deleteMany({ where: { id: { in: made } } }); await reset(pat); await reset(sam); });

  it("Scout, country vietnam: kept on the Vietnamese tab with its writing, first on the adder's tab, last on everyone else's", async () => {
    const r = await executeTool("add_phrase", { tripId: plan.tripId, ...VI, country: "vietnam" }, pat);
    expect(r.result.saved).toBe(true);
    expect(r.result.tab).toBe("Vietnamese");
    expect(r.result.where).toBe("first on their phrase card's Vietnamese tab; at the bottom of everyone else's");
    const row = await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: VI.english, country: "vietnam" } });
    made.push(row.id);
    // (a Vietnamese line to say, given no writing: it is its own writing, so the card can show it large)
    expect(row).toMatchObject({ romaji: VI.romaji, pronunciation: VI.pronunciation, script: VI.romaji, headline: null });
    // (on the Vietnamese tab, and no part of the Japanese card)
    expect((await P.tabLines(plan.tripId, "vietnam")).map((l) => l.key)).toContain(`p:${row.id}`);
    expect((await P.tabLines(plan.tripId, "japan")).map((l) => l.key)).not.toContain(`p:${row.id}`);
    expect((await P.cardPhrases(plan.tripId)).map((l) => l.key)).not.toContain(`p:${row.id}`);
    // (as the phone draws it: first for Pat, last for Sam)
    const rows = (await P.tabLines(plan.tripId, "vietnam")).filter((l) => !l.removedAt);
    const patSees = O.cardOrder(rows, (await mineOf(pat)).order), samSees = O.cardOrder(rows, (await mineOf(sam)).order);
    expect(patSees[0]).toBe(`p:${row.id}`);
    expect(samSees[samSees.length - 1]).toBe(`p:${row.id}`);
    // (and the phone puts it on the Vietnamese card, drawn once, with Show large)
    expect(O.countryOfLine(row)).toBe("vietnam");
    expect(O.writtenAsSaid({ script: row.script, local: row.romaji })).toBe(true);
    expect(O.ADD_LANGUAGE).toEqual({ japan: "Japanese", vietnam: "Vietnamese", cambodia: "Khmer" });
  });
  it("asked again, or for a line the tab's everyday phrases hold: nothing added, and Scout is told the Vietnamese tab", async () => {
    const n = await prisma.tripPhrase.count({ where: { tripId: plan.tripId } });
    const again = await executeTool("add_phrase", { tripId: plan.tripId, ...VI, country: "vietnam" }, pat);
    expect(again.result.alreadyOnCard.english).toBe(VI.english);
    expect(again.result.say).toContain("under Phrases, the Vietnamese tab");
    const thanks = await executeTool("add_phrase", { tripId: plan.tripId, english: "Thank you", romaji: "Cảm ơn", pronunciation: "Kahm uhn", country: "vietnam" }, pat);
    expect(thanks.result.alreadyOnCard).toMatchObject({ english: "Thank you", romaji: "Cảm ơn" });
    expect(await prisma.tripPhrase.count({ where: { tripId: plan.tripId } })).toBe(n);
  });
  it("the same title on another tab is another line: Khmer, with Khmer writing kept and Latin 'writing' dropped", async () => {
    const r = await executeTool("add_phrase", { tripId: plan.tripId, ...KM, country: "cambodia" }, pat);
    expect(r.result.saved).toBe(true);
    expect(r.result.tab).toBe("Khmer");
    const row = await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: KM.english, country: "cambodia" } });
    made.push(row.id);
    expect(row.script).toBe(KM.script);
    const latin = await executeTool("add_phrase", { tripId: plan.tripId, english: "A table for two", romaji: "Tok samrab pi neak", pronunciation: "Tok sam-rab pee nay-ak", script: "Tok samrab pi neak", country: "cambodia" }, pat);
    expect(latin.result.saved).toBe(true);
    const l = await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "A table for two", country: "cambodia" } });
    made.push(l.id);
    expect(l.script).toBeNull();
  });
  it("another language's writing for the country given: nothing added, and Scout is told why", async () => {
    const n = await prisma.tripPhrase.count({ where: { tripId: plan.tripId } });
    const jaInVi = await executeTool("add_phrase", { tripId: plan.tripId, english: "Vegetarian meal", romaji: "I do not eat meat.", script: "肉は食べません。", country: "vietnam" }, pat);
    expect(jaInVi.result.error).toContain("the Vietnamese tab");
    const kmInVi = await executeTool("add_phrase", { tripId: plan.tripId, english: "Water", romaji: "Tuk", script: "ទឹក", country: "vietnam" }, pat);
    expect(kmInVi.result.error).toContain("the Vietnamese tab");
    const jaInKm = await executeTool("add_phrase", { tripId: plan.tripId, english: "Water", romaji: "Mizu", script: "水", country: "cambodia" }, pat);
    expect(jaInKm.result.error).toContain("the Khmer tab");
    const none = await executeTool("add_phrase", { tripId: plan.tripId, english: "Water", romaji: "Agua", country: "portugal" }, pat);
    expect(none.result.error).toBe("This trip's card has no portugal tab. Its tabs: Vietnamese, Khmer, Japanese. Ask which they want it on.");
    expect(await prisma.tripPhrase.count({ where: { tripId: plan.tripId } })).toBe(n);
  });
  it("no country given: the Japanese tab, as every added line was; and on a trip that is no plan trip a country changes nothing", async () => {
    const r = await executeTool("add_phrase", { tripId: plan.tripId, english: "One more, please", romaji: "Mou hitotsu onegaishimasu", pronunciation: "Moh hee-toh-tsoo oh-neh-gai-shee-mahs" }, pat);
    expect(r.result.saved).toBe(true);
    expect(r.result.tab).toBe("Japanese");
    const row = await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "One more, please" } });
    made.push(row.id);
    expect(row.country).toBeNull();
    const g = await executeTool("add_phrase", { tripId: guideTrip, english: "Two tickets, please", romaji: "Kippu o ni-mai kudasai", country: "vietnam" }, pat);
    expect(g.result.saved).toBe(true);
    expect(g.result.tab).toBeUndefined();
    expect(g.result.where).toBe("first on their phrase card; at the bottom of everyone else's");
    expect((await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: guideTrip, english: "Two tickets, please" } })).country).toBeNull();
  });
  it("the card's own Add (POST /phrases) with the open tab's country: the same line, the same checks", async () => {
    const ok = await post({ english: "Where is the pharmacy, please?", romaji: "Nhà thuốc ở đâu ạ?", pronunciation: "Nyah thwok uh dow ah?", script: "Nhà thuốc ở đâu ạ?", country: "vietnam" });
    expect(ok.status).toBe(201);
    made.push(ok.body.id);
    expect(ok.body).toMatchObject({ country: "vietnam", script: "Nhà thuốc ở đâu ạ?", english: "Where is the pharmacy, please?" });
    expect(ok.body.firstFor).toBeUndefined();
    expect((await mineOf(pat)).order[0]).toBe(`p:${ok.body.id}`);
    // (tapped twice: the line that is there, once)
    const twice = await post({ english: "Where is the pharmacy, please?", romaji: "Nhà thuốc ở đâu ạ?", pronunciation: "x", country: "vietnam" });
    expect(twice.status).toBe(200);
    expect(twice.body.id).toBe(ok.body.id);
    // (Japanese writing sent for the Vietnamese tab, and a tab the card doesn't have: refused in plain words)
    const wrong = await post({ english: "Water", romaji: "Mizu", script: "水", country: "vietnam" });
    expect(wrong.status).toBe(400);
    expect((await post({ english: "Water", romaji: "Agua", country: "portugal" })).status).toBe(400);
    // (Khmer: its writing kept; with none of it, kept without)
    const km = await post({ english: "The bill, please", romaji: "Somket loy", pronunciation: "Som ket loy", script: "សូមគិតលុយ", country: "cambodia" });
    expect(km.status).toBe(201);
    made.push(km.body.id);
    expect(km.body).toMatchObject({ country: "cambodia", script: "សូមគិតលុយ" });
    // (no country: a Japanese line, as before)
    const ja = await post({ english: "Is this seat free?", romaji: "Kono seki wa aite imasu ka?", pronunciation: "Koh-noh seh-kee wah ah-ee-teh ee-mahs kah?" });
    expect(ja.status).toBe(201);
    made.push(ja.body.id);
    expect(ja.body.country).toBeNull();
  });
  it("Scout is sent the new lines on their tabs, and the order tool finds them there", async () => {
    const lines = cardLines(await ask(plan.tripId));
    const vi_ = lines.find((l) => l.startsWith("PHRASE CARD, Vietnamese tab:")) ?? "";
    expect(vi_).toContain("No ice, please: Xin đừng cho đá (Sin dung chaw dah)");
    expect(lines.find((l) => l.startsWith("PHRASE CARD, Khmer tab:")) ?? "").toContain("No ice, please: Som kom dak tuk kork");
    expect(lines[0]).not.toContain("Xin đừng cho đá");
    const moved = await arrange(sam, { phrase: "No ice, please", action: "move_to_top", country: "vietnam" });
    expect(moved.result.done).toBe(true);
  });
});

describe("T10 the translator's lines, checked for the tab's language (no model call)", () => {
  const say = (o: Record<string, unknown>) => ({ kind: "say", english: "Where is the toilet?", note: null, sameAs: null, followUps: null, ...o });
  it("Vietnamese to say: needs its pronunciation; its writing is the line itself, whatever the model sent", () => {
    const [o] = S.checkedOptions([say({ romaji: "Nhà vệ sinh ở đâu?", pronunciation: "Nyah veh sin uh dow?", script: "Xin hỏi nhà vệ sinh ở đâu?" })], "vietnam");
    expect(o).toMatchObject({ kind: "say", romaji: "Nhà vệ sinh ở đâu?", pronunciation: "Nyah veh sin uh dow?", script: "Nhà vệ sinh ở đâu?" });
    expect(S.checkedOptions([say({ romaji: "Nhà vệ sinh ở đâu?", pronunciation: null })], "vietnam")).toEqual([]);
    expect(S.checkedOptions([say({ romaji: "トイレはどこですか", pronunciation: "x" })], "vietnam")).toEqual([]);
  });
  it("Vietnamese to show: its writing is never the English again; follow-ups keep only Vietnamese ones", () => {
    const show = { kind: "show", english: "Vegetarian", romaji: "I do not eat meat or fish.", pronunciation: null, script: "Tôi không ăn thịt và cá.",
      followUps: [{ english: "Which dishes have no meat?", script: "Món nào không có thịt?" }, { english: "Bad", script: "肉なし" }, { english: "Empty", script: "" }] };
    const [o] = S.checkedOptions([show], "vietnam");
    expect(o.script).toBe("Tôi không ăn thịt và cá.");
    expect(o.pronunciation).toBeNull();
    expect(o.followUps).toEqual([{ english: "Which dishes have no meat?", script: "Món nào không có thịt?" }]);
    expect(S.checkedOptions([{ ...show, script: "I do not eat meat or fish" }], "vietnam")).toEqual([]);
    expect(S.checkedOptions([{ ...show, script: null }], "vietnam")).toEqual([]);
  });
  it("Khmer: the line to say is Latin letters, its writing Khmer; a line to show must be Khmer; signs are Khmer characters", () => {
    const ok = say({ romaji: "Bantub teuk nov ae na?", pronunciation: "Bon-tub tuk nov ai nah?", script: "បន្ទប់ទឹកនៅឯណា?" });
    expect(S.checkedOptions([ok], "cambodia")[0]).toMatchObject({ romaji: "Bantub teuk nov ae na?", script: "បន្ទប់ទឹកនៅឯណា?" });
    expect(S.checkedOptions([say({ romaji: "បន្ទប់ទឹកនៅឯណា?", pronunciation: "x" })], "cambodia")).toEqual([]);
    // (Latin letters sent as its writing: the line is kept, without writing to show)
    expect(S.checkedOptions([{ ...ok, script: "Bantub teuk" }], "cambodia")[0].script).toBeNull();
    expect(S.checkedOptions([{ kind: "show", english: "Vegetarian", romaji: "I do not eat meat.", script: "Khnom ot nham sach" }], "cambodia")).toEqual([]);
    expect(S.checkedOptions([{ kind: "show", english: "Vegetarian", romaji: "I do not eat meat.", script: "ខ្ញុំមិនញ៉ាំសាច់ទេ។" }], "cambodia")).toHaveLength(1);
    expect(S.checkedOptions([{ kind: "recognize", english: "Toilet doors", romaji: "men; women" }], "cambodia")).toEqual([]);
    expect(S.checkedOptions([{ kind: "recognize", english: "Toilet doors", romaji: "ប្រុស = men; ស្រី = women", script: "ប្រុស" }], "cambodia")[0]).toMatchObject({ pronunciation: null, script: null });
  });
  it("Japanese is checked as it always was, with a country or without", () => {
    const ja = [{ kind: "say", english: "Excuse me", romaji: "Sumimasen", pronunciation: "Soo-mee-mah-sen", script: "すみません" }];
    expect(S.checkedOptions(ja, "japan")).toEqual(S.checkedOptions(ja));
    expect(S.checkedFollowUps([{ english: "Is it in the soup?", script: "スープに入っていますか？" }], "japan")).toEqual(S.checkedFollowUps([{ english: "Is it in the soup?", script: "スープに入っていますか？" }]));
    expect(S.scriptFor("japan", "Sumimasen")).toBe("");
    expect(S.scriptFor("vietnam", "すみません")).toBe("");
    expect(S.scriptFor("cambodia", "Orkun")).toBe("");
    expect(S.scriptFor("cambodia", "អរគុណ")).toBe("អរគុណ");
    expect(S.scriptToKeep("vietnam", { romaji: "Cảm ơn", pronunciation: "Kahm uhn" })).toBe("Cảm ơn");
    expect(S.scriptToKeep("vietnam", { romaji: "I am allergic to nuts." })).toBe("");
    expect(S.scriptToKeep("cambodia", { romaji: "Orkun", pronunciation: "Or-koon" })).toBe("");
  });
});

describe("T11 the card's Add asks the translator in the open tab's language (the model's reply is set here)", () => {
  const to = (path: string, body: Record<string, unknown>) => { sentToModel.length = 0; return request(app).post(`/api/phrases/${path}`).set("Authorization", `Bearer ${tok}`).send({ tripId: plan.tripId, ...body }); };
  const reply = (o: unknown) => { nextReply.text = typeof o === "string" ? o : JSON.stringify(o); };
  afterAll(() => { nextReply.text = "(stub)"; });

  it("Vietnamese tab: asked as a Vietnamese card, told that tab's lines alone, and the line comes back as its own writing", async () => {
    reply({ options: [{ kind: "say", english: "No ice, please", romaji: "Xin đừng cho đá", pronunciation: "Sin dung chaw dah", script: "Xin đừng cho đá", followUps: null, note: null, sameAs: null }] });
    const r = await to("suggest", { english: "no ice please", country: "vietnam" });
    expect(r.status).toBe(200);
    expect(sentToModel).toHaveLength(1);
    expect(sentToModel[0].system.startsWith("You write lines for a traveler's Vietnamese phrase card. The traveler is an English speaker in Vietnam.")).toBe(true);
    const said = sentToModel[0].messages[0].content as string;
    expect(said.startsWith("no ice please\n\nON THE CARD: ")).toBe(true);
    expect(said).toContain(`"Thank you" (Cảm ơn)`);
    expect(said).not.toContain("Arigatou");
    expect(said).not.toContain("Orkun");
    expect(r.body.options).toEqual([{ kind: "say", english: "No ice, please", romaji: "Xin đừng cho đá", pronunciation: "Sin dung chaw dah", script: "Xin đừng cho đá", note: null }]);
  });
  it("a line the Vietnamese tab has: the choice says so, by the translator's word or by its own words", async () => {
    reply({ options: [{ kind: "say", english: "Thanks a lot", romaji: "Cảm ơn nhiều", pronunciation: "Kahm uhn nyew", script: null, note: null, sameAs: "Thank you" }] });
    expect((await to("suggest", { english: "thanks a lot", country: "vietnam" })).body.options[0].onCardAs).toBe("Thank you");
    reply({ options: [{ kind: "say", english: "Hi", romaji: "Xin chào", pronunciation: "Sin chow", script: null, note: null, sameAs: null }] });
    expect((await to("suggest", { english: "hi", country: "vietnam" })).body.options[0].onCardAs).toBe("Hello");
  });
  it("Khmer tab: asked as a Khmer card; Japanese sent back for it is no choice at all", async () => {
    reply({ options: [{ kind: "say", english: "Water, please", romaji: "Som tuk", pronunciation: "Som tuk", script: "សូមទឹក", note: null, sameAs: null }] });
    const r = await to("suggest", { english: "water please", country: "cambodia" });
    expect(sentToModel[0].system.startsWith("You write lines for a traveler's Khmer phrase card. The traveler is an English speaker in Cambodia.")).toBe(true);
    expect(sentToModel[0].messages[0].content).toContain(`"Thank you" (Orkun)`);
    expect(sentToModel[0].messages[0].content).not.toContain("Cảm ơn");
    expect(r.body.options[0]).toMatchObject({ romaji: "Som tuk", script: "សូមទឹក" });
    reply({ options: [{ kind: "say", english: "Water, please", romaji: "Omizu o kudasai", pronunciation: "Oh-mee-zoo", script: "お水をください", note: null, sameAs: null }, { kind: "say", english: "Water", romaji: "お水", pronunciation: "x", script: null }] });
    const ja = await to("suggest", { english: "water please", country: "cambodia" });
    // (a line with Japanese anywhere in it was written for another country: neither is offered, and the card says it
    // couldn't put that into Khmer)
    expect(ja.body).toEqual({ options: [] });
    reply("(not an answer)");
    expect((await to("suggest", { english: "water please", country: "cambodia" })).body).toEqual({ options: [], why: "I couldn't put that into Khmer. Try saying it another way?" });
  });
  it("no country, or japan: the Japanese card's translator, word for word the same request", async () => {
    reply({ options: [{ kind: "say", english: "Water, please", romaji: "Omizu o kudasai", pronunciation: "Oh-mee-zoo oh koo-dah-sai", script: "お水をください", note: null, sameAs: null }] });
    const none = await to("suggest", { english: "water please" });
    const sentNone = JSON.stringify(sentToModel[0]);
    const ja = await to("suggest", { english: "water please", country: "japan" });
    expect(JSON.stringify(sentToModel[0])).toBe(sentNone);
    expect(sentNone).not.toMatch(/Vietnam|Khmer|Cambodia/);
    expect(sentToModel[0].messages[0].content).toContain("Arigatou gozaimasu");
    expect(none.body).toEqual(ja.body);
    expect(none.body.options[0].script).toBe("お水をください");
  });
  it("a tab the trip's card doesn't have: refused before any translation is paid for", async () => {
    const r = await to("suggest", { english: "water please", country: "portugal" });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("This trip's card has no tab for that language.");
    expect((await to("one-off", { english: "water please", country: "portugal" })).status).toBe(400);
    sentToModel.length = 0;
    const g = await request(app).post("/api/phrases/suggest").set("Authorization", `Bearer ${tok}`).send({ tripId: guideTrip, english: "water please", country: "vietnam" });
    expect(g.status).toBe(400);
    expect(sentToModel).toHaveLength(0);
  });
  it("Show large's own question on a Vietnamese line: written in Vietnamese; anything else is said plainly", async () => {
    reply({ script: "Cho tôi xin ít đá thôi.", english: "Just a little ice, please." });
    const r = await to("one-off", { english: "just a little ice", country: "vietnam", card: { english: "No ice, please", script: "Xin đừng cho đá" } });
    expect(sentToModel[0].system.startsWith("A traveler in Vietnam is holding their phone up to someone")).toBe(true);
    expect(sentToModel[0].system).toContain("polite written Vietnamese (with every tone and vowel mark) as a Vietnamese person would write it");
    expect(sentToModel[0].messages[0].content).toBe("just a little ice\n\nCARD: No ice, please (Xin đừng cho đá)");
    expect(r.body).toEqual({ english: "Just a little ice, please.", script: "Cho tôi xin ít đá thôi." });
    reply({ script: "氷を少しだけください。", english: "Just a little ice, please." });
    expect((await to("one-off", { english: "just a little ice", country: "vietnam" })).body).toEqual({ why: "I couldn't put that into Vietnamese. Try saying it another way?" });
    // (the English handed back as the writing is no translation)
    reply({ script: "Just a little ice, please", english: "Just a little ice, please." });
    expect((await to("one-off", { english: "just a little ice", country: "vietnam" })).body.why).toContain("Vietnamese");
    reply({ script: "សូមទឹកកកតិចៗ", english: "A little ice, please." });
    const km = await to("one-off", { english: "a little ice", country: "cambodia" });
    expect(sentToModel[0].system.startsWith("A traveler in Cambodia is holding")).toBe(true);
    expect(km.body).toEqual({ english: "A little ice, please.", script: "សូមទឹកកកតិចៗ" });
    reply({ script: "Som tuk kork tech tech", english: "A little ice, please." });
    expect((await to("one-off", { english: "a little ice", country: "cambodia" })).body).toEqual({ why: "I couldn't put that into Khmer. Try saying it another way?" });
  });
});

// Ken, Dec 17 2026, in Hanoi, to Scout: "Look at the Khmer transliteration. IT is not at all clear to an English speaker
// what that sounds like. Please fix and review the rest to make the sounds clear." Scout said it could add a line and
// nothing else, and offered Notes. Ken: "No. Why can't you change them. I will fix your code if you cannot."
// The people: Sam, at dinner in Siem Reap, can't read "Delicious!" aloud and asks Scout to make it clear. Pat opens the
// card afterwards and reads what Sam's reads. Later one of them wants it back as it was.
describe("T12 a line to say, changed by Scout on everyone's card", () => {
  const change = (user: ReturnType<typeof who>, input: Record<string, unknown>, tripId = plan.tripId) => executeTool("change_phrase", { tripId, ...input }, user);
  const rowsOf = (key?: string) => prisma.tripPhraseChange.findMany({ where: { tripId: plan.tripId, ...(key ? { key } : {}) }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
  const mine = async () => (await request(app).get(`/api/phrases/trip/${plan.tripId}/mine`).set("Authorization", `Bearer ${tok}`)).body;
  const lineOf = async (tab: "vietnam" | "cambodia" | "japan", english: string) => (await P.tabLines(plan.tripId, tab)).find((l) => l.english === english)!;
  const made: string[] = [];
  const KM = "core:cambodia:Delicious!";
  const FIRST = "Chung-ine! Rhymes with nine", NEW = "Chuh-nyang! Ny as in canyon";
  beforeAll(async () => { await prisma.tripPhraseChange.deleteMany({ where: { tripId: plan.tripId } }); await reset(pat); await reset(sam); });
  afterAll(async () => {
    await prisma.tripPhrase.deleteMany({ where: { id: { in: made } } });
    await prisma.tripPhraseChange.deleteMany({ where: { tripId: plan.tripId } });
    await reset(pat); await reset(sam);
  });

  it("a plan trip is sent change_phrase, once, after arrange_my_phrases, and is told never to say the card can't be changed; a trip that is no plan trip is sent neither", async () => {
    const s = await ask(plan.tripId);
    const names: string[] = s.tools.map((t: any) => t.name);
    expect(names.filter((n) => n === "change_phrase")).toHaveLength(1);
    expect(names[names.indexOf("arrange_my_phrases") + 1]).toBe("change_phrase");
    const t = s.tools.find((x: any) => x.name === "change_phrase");
    expect(t).toMatchObject({ name: CHANGE_PHRASE.name, description: CHANGE_PHRASE.description, input_schema: CHANGE_PHRASE.input_schema });
    expect(t.input_schema.required).toEqual(["tripId", "phrase"]);
    expect(Object.keys(t.input_schema.properties)).toEqual(["tripId", "phrase", "country", "pronunciation", "words", "original"]);
    expect(t.description).toContain("on everyone's card");
    const system: string = s.system[0].text;
    expect(system).toContain("Never say the card can't be changed, and never offer Notes for it.");
    expect(system).toContain("change_phrase changes a line that is on the card, for everyone");
    expect(system).toContain("one call a line, and list what\n  changed.");
    expect(system).toContain("It is an approximation in English\n  letters: say so when they ask how sure it is.");
    expect((scoutTools as any[]).some((x) => x.name === "change_phrase")).toBe(false);
    const g = await ask(guideTrip);
    expect(g.tools.some((x: any) => x.name === "change_phrase")).toBe(false);
    expect(g.system[0].text).not.toContain("change_phrase");
  });

  it("Sam has an everyday Khmer line sounded out another way: Pat's card, the tab's lines and what Scout is sent all read the new one, and the old one is kept", async () => {
    expect(await lineOf("cambodia", "Delicious!")).toMatchObject({ key: KM, local: "Chhnganh!", pronunciation: FIRST });
    const r = await change(sam, { phrase: "Delicious!", country: "cambodia", pronunciation: NEW });
    expect(r.result).toMatchObject({ changed: true, tab: "Khmer", english: "Delicious!", words: "Chhnganh!", pronunciation: NEW, was: { words: "Chhnganh!", pronunciation: FIRST }, forEveryone: true });
    expect(r.result.say).toContain("on Phrases, the Khmer tab, for everyone on the trip");
    expect(r.actionDescription).toBe(`Phrase card, Delicious!: Chhnganh! (${NEW})`);
    expect(await lineOf("cambodia", "Delicious!")).toMatchObject({ key: KM, local: "Chhnganh!", pronunciation: NEW, countryLine: false });
    // (the same title on the Vietnamese tab is another line, untouched)
    expect((await lineOf("vietnam", "Delicious!")).pronunciation).toBe("Ngawn kwah! Ng as in singer");
    // (Pat's phone is sent it with Pat's own card)
    expect((await mine()).changed).toEqual({ [KM]: { local: "Chhnganh!", pronunciation: NEW } });
    // (and Scout reads it the next time anyone asks)
    const lines = cardLines(await ask(plan.tripId));
    expect(lines.find((l) => l.startsWith("PHRASE CARD, Khmer tab:"))).toContain(`Delicious!: Chhnganh! (${NEW})`);
    expect(lines.join("\n")).not.toContain("Chung-ine");
    const rows = await rowsOf(KM);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ local: "Chhnganh!", pronunciation: NEW, wasLocal: "Chhnganh!", wasPronunciation: FIRST, changedBy: NAMES.b });
    // (a change is no part of anyone's own order or of what they took off)
    expect(await mineOf(sam)).toEqual({ order: [], hidden: [] });
  });

  it("asked again the same way: nothing new is written. By its own words, with no country: found. A dash never reaches the card", async () => {
    const again = await change(pat, { phrase: "Delicious!", country: "cambodia", pronunciation: NEW });
    expect(again.result).toMatchObject({ unchanged: true, tab: "Khmer", english: "Delicious!", words: "Chhnganh!", pronunciation: NEW });
    expect(await rowsOf(KM)).toHaveLength(1);
    const byWords = await change(pat, { phrase: "chhnganh", pronunciation: "Chuh-nyang \u2014 ny as in canyon" });
    expect(byWords.result).toMatchObject({ changed: true, tab: "Khmer", english: "Delicious!", pronunciation: "Chuh-nyang, ny as in canyon", was: { pronunciation: NEW } });
    const rows = await rowsOf(KM);
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({ pronunciation: "Chuh-nyang, ny as in canyon", wasPronunciation: NEW, changedBy: NAMES.a });
  });

  it("a sounding-out keeps no brackets of its own: the card draws it inside brackets, and an aside nested there (Dec 17 2026)", async () => {
    expect(P.plainSound("Sin dung chaw dow fawng ah (dung rhymes with sung; dow rhymes with cow)")).toBe("Sin dung chaw dow fawng ah. Dung rhymes with sung; dow rhymes with cow");
    expect(P.plainSound("Bow nyew? (Bow rhymes with cow)")).toBe("Bow nyew? Bow rhymes with cow");
    expect(P.plainSound("(Sin chow)")).toBe("Sin chow");
    expect(P.plainSound("Kahm uhn [uhn as in under]")).toBe("Kahm uhn. Uhn as in under");
    // (the card's own lines pass through as written)
    for (const t of Object.values(P.CARD_TABS)) for (const l of t.everyday) expect(P.plainSound(l.pronunciation)).toBe(l.pronunciation);
    // (added by Scout with an aside in brackets: kept without them)
    const r = await executeTool("add_phrase", { tripId: plan.tripId, english: "No peanuts, please", romaji: "Xin đừng cho đậu phộng ạ", pronunciation: "Sin dung chaw dow fawng ah (dung rhymes with sung)", country: "vietnam" }, pat);
    expect(r.result.saved).toBe(true);
    const row = await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "No peanuts, please", country: "vietnam" } });
    expect(row.pronunciation).toBe("Sin dung chaw dow fawng ah. Dung rhymes with sung");
    await prisma.tripPhrase.delete({ where: { id: row.id } });
  });
  it("put back as first written: the card's own line again, every change still kept; asked again, nothing; and writing the first words in by hand is the same", async () => {
    const back = await change(sam, { phrase: "Delicious!", country: "cambodia", original: true });
    expect(back.result).toMatchObject({ changed: true, words: "Chhnganh!", pronunciation: FIRST, was: { pronunciation: "Chuh-nyang, ny as in canyon" } });
    expect((await mine()).changed).toEqual({});
    expect((await lineOf("cambodia", "Delicious!")).pronunciation).toBe(FIRST);
    let rows = await rowsOf(KM);
    expect(rows).toHaveLength(3);
    expect(rows[2]).toMatchObject({ local: null, pronunciation: null, wasPronunciation: "Chuh-nyang, ny as in canyon", changedBy: NAMES.b });
    const twice = await change(sam, { phrase: "Delicious!", country: "cambodia", original: true });
    expect(twice.result).toMatchObject({ unchanged: true, pronunciation: FIRST });
    expect(await rowsOf(KM)).toHaveLength(3);
    // (original with a sounding-out beside it: original wins, and nothing is written)
    expect((await change(sam, { phrase: "Delicious!", country: "cambodia", original: true, pronunciation: "Zzz" })).result.unchanged).toBe(true);
    await change(pat, { phrase: "Delicious!", country: "cambodia", pronunciation: NEW });
    expect((await mine()).changed[KM].pronunciation).toBe(NEW);
    const byHand = await change(pat, { phrase: "Delicious!", country: "cambodia", pronunciation: FIRST });
    expect(byHand.result).toMatchObject({ changed: true, pronunciation: FIRST });
    expect((await mine()).changed).toEqual({});
    rows = await rowsOf(KM);
    expect(rows).toHaveLength(5);
    expect(rows[4]).toMatchObject({ local: null, pronunciation: null, wasPronunciation: NEW });
  });

  it("an everyday line's words, on the Vietnamese tab and the Japanese one; the order tool finds a changed line by its new words", async () => {
    const vi = await change(pat, { phrase: "Thank you", country: "vietnam", words: "C\u00e1m \u01a1n" });
    expect(vi.result).toMatchObject({ changed: true, tab: "Vietnamese", english: "Thank you", words: "C\u00e1m \u01a1n", pronunciation: "Kahm uhn", was: { words: "C\u1ea3m \u01a1n", pronunciation: "Kahm uhn" } });
    expect((await mine()).changed["core:vietnam:Thank you"]).toEqual({ local: "C\u00e1m \u01a1n", pronunciation: "Kahm uhn" });
    // (the Khmer and Japanese "Thank you" are other lines)
    expect((await lineOf("cambodia", "Thank you")).local).toBe("Orkun");
    const ja = await change(sam, { phrase: "Sumimasen", pronunciation: "Soo-mee-mah-sen" });
    expect(ja.result).toMatchObject({ changed: true, tab: "Japanese", english: "Excuse me", words: "Sumimasen", pronunciation: "Soo-mee-mah-sen" });
    // (the Japanese tab's everyday lines are in the line Scout has always had)
    const lines = cardLines(await ask(plan.tripId));
    expect(lines[0]).toContain("Excuse me: Sumimasen (Soo-mee-mah-sen)");
    expect(lines[0]).not.toContain("Sue-mee-mah-sen");
    expect(lines.find((l) => l.startsWith("PHRASE CARD, Vietnamese tab:"))).toContain("Thank you: C\u00e1m \u01a1n (Kahm uhn)");
    const top = await arrange(pat, { phrase: "C\u00e1m \u01a1n", action: "move_to_top", country: "vietnam" });
    expect(top.result.error).toBeUndefined();
    expect((await mineOf(pat)).order[0]).toBe("core:vietnam:Thank you");
    await reset(pat);
    await change(pat, { phrase: "Thank you", country: "vietnam", original: true });
    await change(pat, { phrase: "Excuse me", country: "japan", original: true });
    expect((await mine()).changed).toEqual({});
  });

  it("a line added on the trip is changed in place: a Vietnamese line's writing follows its words, a Khmer line's Khmer writing stays; put back, it is as it was before its first change", async () => {
    const add = await executeTool("add_phrase", { tripId: plan.tripId, english: "The bill, please", romaji: "T\u00ednh ti\u1ec1n", pronunciation: "Tin tee-en", country: "vietnam" }, pat);
    expect(add.result.saved).toBe(true);
    const row = await prisma.tripPhrase.findFirstOrThrow({ where: { tripId: plan.tripId, english: "The bill, please", country: "vietnam" } });
    made.push(row.id);
    expect(row.script).toBe("T\u00ednh ti\u1ec1n");
    const key = `p:${row.id}`;
    // (never changed: there is nothing to put back)
    expect((await change(pat, { phrase: "The bill, please", original: true })).result.unchanged).toBe(true);
    const w = await change(sam, { phrase: "The bill, please", words: "T\u00ednh ti\u1ec1n nh\u00e9", pronunciation: "Tin tee-en nyeh" });
    expect(w.result).toMatchObject({ changed: true, tab: "Vietnamese", english: "The bill, please", words: "T\u00ednh ti\u1ec1n nh\u00e9", pronunciation: "Tin tee-en nyeh", was: { words: "T\u00ednh ti\u1ec1n", pronunciation: "Tin tee-en" } });
    let now = await prisma.tripPhrase.findUniqueOrThrow({ where: { id: row.id } });
    expect(now).toMatchObject({ english: "The bill, please", romaji: "T\u00ednh ti\u1ec1n nh\u00e9", pronunciation: "Tin tee-en nyeh", script: "T\u00ednh ti\u1ec1n nh\u00e9", addedBy: row.addedBy, removedAt: null, country: "vietnam" });
    // (the phone reads an added line from the line itself: `changed` holds everyday lines only)
    expect((await mine()).changed).toEqual({});
    // (found by a word of its title; the sounding-out alone leaves its words and writing)
    const p2 = await change(pat, { phrase: "bill", country: "vietnam", pronunciation: "Tin tee-en nyeah" });
    expect(p2.result).toMatchObject({ changed: true, words: "T\u00ednh ti\u1ec1n nh\u00e9", pronunciation: "Tin tee-en nyeah" });
    now = await prisma.tripPhrase.findUniqueOrThrow({ where: { id: row.id } });
    expect(now).toMatchObject({ romaji: "T\u00ednh ti\u1ec1n nh\u00e9", pronunciation: "Tin tee-en nyeah", script: "T\u00ednh ti\u1ec1n nh\u00e9" });
    let rows = await rowsOf(key);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ local: "T\u00ednh ti\u1ec1n nh\u00e9", pronunciation: "Tin tee-en nyeh", wasLocal: "T\u00ednh ti\u1ec1n", wasPronunciation: "Tin tee-en", changedBy: NAMES.b });
    const back = await change(pat, { phrase: "The bill, please", country: "vietnam", original: true });
    expect(back.result).toMatchObject({ changed: true, words: "T\u00ednh ti\u1ec1n", pronunciation: "Tin tee-en" });
    now = await prisma.tripPhrase.findUniqueOrThrow({ where: { id: row.id } });
    expect(now).toMatchObject({ romaji: "T\u00ednh ti\u1ec1n", pronunciation: "Tin tee-en", script: "T\u00ednh ti\u1ec1n" });
    rows = await rowsOf(key);
    expect(rows).toHaveLength(3);
    expect((await change(pat, { phrase: "The bill, please", country: "vietnam", original: true })).result.unchanged).toBe(true);
    expect(await rowsOf(key)).toHaveLength(3);
    // (Khmer: the line to say is Latin letters, and its Khmer writing is not what is being changed)
    const km = await mkLine("cambodia", { english: "Not spicy, please", romaji: "Som kom hel", pronunciation: "Som kom hel", script: "\u179f\u17bc\u1798\u1780\u17bb\u17c6\u17a0\u17b7\u179a" });
    made.push(km.id);
    const k = await change(sam, { phrase: "Not spicy, please", words: "Sohm kom hel", pronunciation: "Sohm kohm hull" });
    expect(k.result).toMatchObject({ changed: true, tab: "Khmer", words: "Sohm kom hel", pronunciation: "Sohm kohm hull" });
    expect(await prisma.tripPhrase.findUniqueOrThrow({ where: { id: km.id } })).toMatchObject({ romaji: "Sohm kom hel", pronunciation: "Sohm kohm hull", script: "\u179f\u17bc\u1798\u1780\u17bb\u17c6\u17a0\u17b7\u179a" });
    // (Scout is sent the added lines as they read now)
    const lines = cardLines(await ask(plan.tripId));
    expect(lines.find((l) => l.startsWith("PHRASE CARD, Khmer tab:"))).toContain("Not spicy, please: Sohm kom hel (Sohm kohm hull)");
    expect(lines.find((l) => l.startsWith("PHRASE CARD, Vietnamese tab:"))).toContain("The bill, please: T\u00ednh ti\u1ec1n (Tin tee-en)");
  });

  it("refused, and nothing written: no phrase, nothing to change, a title on three tabs, a tab the trip lacks, nothing that fits, another script, a line to show, a line taken off, someone not on the trip, a trip that is no plan trip", async () => {
    const show = await mkLine("vietnam", { english: "Peanut card to show", romaji: "I can't eat peanuts.", script: "T\u00f4i kh\u00f4ng \u0103n \u0111\u01b0\u1ee3c \u0111\u1eadu ph\u1ed9ng." });
    const gone = await mkLine("vietnam", { english: "Line taken off", romaji: "\u0110i r\u1ed3i", pronunciation: "Dee roy", removedAt: new Date(), removedBy: NAMES.a });
    made.push(show.id, gone.id);
    const snap = async () => JSON.stringify([await rowsOf(), await P.tabLines(plan.tripId, "vietnam"), await P.tabLines(plan.tripId, "cambodia"), await P.tabLines(plan.tripId, "japan")]);
    const before = await snap();
    expect((await change(pat, {})).result.error).toBe("Which phrase?");
    expect((await change(pat, { phrase: "  ?! " })).result.error).toBe("Which phrase?");
    expect((await change(pat, { phrase: "Hello", country: "cambodia" })).result.error).toBe("Give the new sounding-out (pronunciation), the new words (words), or original: true.");
    expect((await change(pat, { phrase: "Hello", country: "cambodia", pronunciation: "   ", words: 7, original: "yes" })).result.error).toContain("Give the new sounding-out");
    const three = await change(pat, { phrase: "Hello", pronunciation: "Hi" });
    expect(three.result.error).toBe("That fits lines on more than one tab of the card (Vietnamese, Khmer, Japanese): ask which tab they mean.");
    expect(three.result.tabs).toEqual(["Vietnamese", "Khmer", "Japanese"]);
    expect((await change(pat, { phrase: "Hello", country: "portugal", pronunciation: "Oh-lah" })).result.error).toBe("This trip's card has no portugal tab. Its tabs: Vietnamese, Khmer, Japanese.");
    const nothing = await change(pat, { phrase: "zzz", country: "cambodia", pronunciation: "x" });
    expect(nothing.result.error).toBe("No phrase on the card fits that.");
    expect(nothing.result.onTheCard).toContain("Orkun (Thank you)");
    expect((await change(pat, { phrase: "Hello", country: "cambodia", pronunciation: "\u1787\u17c6\u179a\u17b6\u1794\u179f\u17bd\u179a" })).result.error).toBe("A sounding-out is plain Latin letters an English speaker can read aloud. Nothing was changed.");
    expect((await change(pat, { phrase: "Hello", country: "japan", words: "\u3053\u3093\u306b\u3061\u306f" })).result.error).toBe("A line to say on the Japanese tab is written in Latin letters. Nothing was changed.");
    expect((await change(pat, { phrase: "Hello", country: "vietnam", words: "\u1787\u17c6\u179a\u17b6\u1794" })).result.error).toBe("A line to say on the Vietnamese tab is written in Latin letters, as Vietnamese is. Nothing was changed.");
    const shown = await change(pat, { phrase: "Peanut card to show", pronunciation: "x" });
    expect(shown.result.error).toContain(`"Peanut card to show" is a line to show or to find on a sign: it has no sounding-out`);
    expect(shown.result.onTheCard).toBeUndefined();
    expect((await change(pat, { phrase: "Line taken off", pronunciation: "x" })).result.error).toBe("No phrase on the card fits that.");
    expect((await change(stranger, { phrase: "Hello", country: "cambodia", pronunciation: "x" })).result.error).toBe("That trip isn't one of yours.");
    expect((await change({ code: "x", displayName: "x" } as any, { phrase: "Hello", country: "cambodia", pronunciation: "x" })).result.error).toBe("That trip isn't one of yours.");
    expect((await change(pat, { phrase: "Hello", country: "cambodia", pronunciation: "x" }, "no-such-trip")).result.error).toBe("That trip isn't one of yours.");
    expect((await change(pat, { phrase: "Hello", country: "cambodia", pronunciation: "x" }, "")).result.error).toBe("That trip isn't one of yours.");
    expect((await change(pat, { phrase: "Hello", pronunciation: "x" }, guideTrip)).result.error).toBe("This trip's card isn't changed here.");
    expect(await prisma.tripPhraseChange.count({ where: { tripId: guideTrip } })).toBe(0);
    expect(await snap()).toBe(before);
  });

  it("the phone's card holds the same everyday lines, and draws a changed one over its own (PhraseCard.tsx)", () => {
    const src = readFileSync(new URL("../../frontend/src/components/PhraseCard.tsx", import.meta.url), "utf8");
    expect(src).toContain("wander:phrase-changed:");
    expect(src).toMatch(/changed\[[^\]]+\]/);
    for (const old of ["Or-koon", "Ch'ng", "T'lay", "Ngon kwah"]) expect(src).not.toContain(old);
  });
});
