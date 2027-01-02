/**
 * Batch 267: every length of Scout's story is its own version (plan trip-data/december-plan/batch-267-notes.md, sections
 * 3 to 6). The long story Scout tells from the notes, photos, plan, tour and sheet stays as built; any other length is a
 * NEW version, written new for that length from the checked long story, and every version is kept.
 *
 * Here: the long story read as a version's one source (numbered S<block>.<sentence> across the whole trip, photos by
 * their short ids, background marked, or left out when the person asked for none); the code checks, each with a version
 * that fails it as written (length, a copied share, a made-up id, a photo not in the story); code putting a version right
 * after a CHECK, and the last tidy; the pipeline (its tools, the long story first and cached, the job after, at most five
 * calls, no EDIT and no REWRITE, the ceiling, a model failure, a check that never answers); and on the made-up exam trip through the routes: a version is a new row and the long story's rows are
 * untouched; two versions of different lengths both stay; the list's order and every field of a row; `from` never
 * reaches the phone; chaos (two taps, junk asks, another person's story, unknown ids, no long story, a long story still
 * writing, the ceiling, a model failure, background off with background present, a run left stale); Scout's
 * trip_summary starting and listing versions. The canned teller answers (SUMMARY_STUB=1): nothing here is paid.
 * Every note, photo, person and place is made up.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { seedExam, type Seeded } from "./fixtures/summary-exam.js";

process.env.JWT_SECRET = "test-secret-story-versions-267";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { settled, useStoryCaller, NOT_SENT } = await import("../src/services/tripSummaries/story/runs.js");
const T = await import("../src/services/tripSummaries/story/telling.js");
const { requestOf } = await import("../src/services/tripSummaries/story/call.js");
const { VERSION_SYSTEM, TELL_VERSION } = await import("../src/services/tripSummaries/story/prompts.js");
const { executeTool } = await import("../src/routes/chat.js");
const prisma = new PrismaClient() as any;

const TAG = `sv267-${Date.now()}`;
const who: Record<string, { id: string; tok: string; name: string }> = {};
let ex: Seeded;
const as = (name: string) => ({ Authorization: `Bearer ${who[name].tok}` });
const user = (name: string) => ({ code: who[name].name, displayName: who[name].name, travelerId: who[name].id });

beforeAll(async () => {
  for (const n of ["Ken", "Quinn", "Lee"]) {
    const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
    who[n] = { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
  }
  ex = await seedExam(prisma, { tag: TAG, travelerId: who.Ken.id, authorName: who.Ken.name });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: who.Quinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: who.Lee.id, role: "traveler" } });
  // (one sentence of Scout's own knowledge in the long story: the canned teller's STUB-KNOWS)
  await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, authorName: who.Ken.name, clientId: `${TAG}-knows`, original: "We walked the old walls at dusk. STUB-KNOWS", text: "We walked the old walls at dusk. STUB-KNOWS", source: "typed", dayDate: "2026-12-16", city: "Hanoi" } });
}, 60_000);
afterAll(async () => {
  useStoryCaller(null);
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: { in: Object.values(who).map((w) => w.id) } } });
  await prisma.$disconnect();
});

// ── a made-up long story, two stretches, for the pure tests ──
const S = (t: string, lv = 3, from = ["note:n1"], bg = false) => ({ t, lv, from, ...(bg ? { bg: true } : {}) });
const STRETCHES: any[] = [
  { key: "s:2026-12-16", from: "2026-12-16", to: "2026-12-17", cities: ["Hanoi"], state: "done", mark: "", at: "2026-12-18T01:00:00.000Z",
    told: { notes: 3, photosIn: 3, photosAll: 4, tour: false, sheet: false, cut: 0, calls: 5, seconds: 100, background: 1, shortCalls: 2 },
    blocks: [
      { type: "day", date: "2026-12-16", city: "Hanoi", photo: "ph1" },
      { type: "para", sents: [S("Pat walked around the lake after dinner, and the whole city was out on scooters."), S("A man sold balloons by the water.", 4)] },
      { type: "photos", ids: ["ph1", "ph2"] },
      { type: "day", date: "2026-12-17", city: "Hanoi" },
      { type: "para", sents: [S("The cooking class was cancelled, so Pat went to the Temple of Literature instead."), S("The temple was founded in 1070 to honor Confucius.", 3, ["knowledge"], true)] },
    ],
    short: [], lively: null },
  { key: "s:2026-12-18", from: "2026-12-18", to: "2026-12-18", cities: ["Ha Long Bay"], state: "done", mark: "", at: "2026-12-19T01:00:00.000Z",
    told: { notes: 1, photosIn: 1, photosAll: 1, tour: false, sheet: false, cut: 0, calls: 5, seconds: 100, background: 0, shortCalls: 2 },
    blocks: [
      { type: "day", date: "2026-12-18", city: "Ha Long Bay" },
      { type: "para", sents: [S("Pat kayaked into a cave with Dorian, who tipped them over at its mouth."), S("They laughed about it for an hour.", 5)] },
      { type: "photos", ids: ["ph3"] },
    ],
    short: [], lively: null },
];
const long = () => T.longStoryOf(STRETCHES, { versionId: "v-long", person: "Pat", people: ["Pat", "Dorian"] })!;
const input = (words: number, background = true, voice: "plain" | "lively" = "plain") => T.versionInput(long(), { words, voice, background });
const V = (t: string, from: string[]) => ({ t, from });
const para = (...sents: any[]) => ({ type: "para", sents });
const kinds = (blocks: any[], x: any) => T.versionChecks(blocks, x).map((p: any) => `${p.block}${p.sentence ? `.${p.sentence}` : ""} ${p.kind}`);

describe("the long story as a version's one source", () => {
  it("every sentence numbered S<block>.<sentence> across the whole trip, day lines, photos by short ids, background marked", () => {
    const x = input(40);
    const lines = x.text.split("\n");
    expect(lines).toContain("[1] day 2026-12-16 · Wednesday, Dec 16 · Hanoi (the day's photo: P1)");
    expect(lines).toContain("[S2.1] Pat walked around the lake after dinner, and the whole city was out on scooters.");
    expect(lines).toContain("[S2.2] A man sold balloons by the water.");
    expect(lines).toContain("[3] photos: P1, P2");
    expect(lines).toContain("[S5.2] (background) The temple was founded in 1070 to honor Confucius.");
    expect(lines).toContain("[6] day 2026-12-18 · Friday, Dec 18 · Hanoi to Ha Long Bay");
    expect(lines).toContain("[8] photos: P3");
    expect(lines[0]).toBe("The reader is Pat. THE WHOLE STORY of Pat's trip, Wednesday Dec 16 to Friday Dec 18, as Scout told it and checked it against the plan, Pat's notes and Pat's photos. Each sentence has its id in brackets, S<block>.<sentence>; name the ids a sentence rests on in its \"from\". Each photo has its short id where it sits in the story.");
    expect(lines).toContain("THE PEOPLE ON THIS TRIP, as their names are spelled: Pat, Dorian.");
    expect([...x.refs.keys()]).toEqual(["S2.1", "S2.2", "S5.1", "S5.2", "S7.1", "S7.2"]);
    expect([...x.photos.keys()]).toEqual(["P1", "P2", "P3"]);
    expect(x.photos.get("P3")).toEqual({ id: "ph3", day: "2026-12-18" });
    expect(x.longWords).toBe(T.countWords(STRETCHES.flatMap((s) => s.blocks).filter((b: any) => b.type === "para").flatMap((b: any) => b.sents.map((s: any) => s.t)).join(" ")));
    expect(x.background).toBe(1);
  });
  it("background off: its sentences are left out of the text and cannot be named", () => {
    const x = input(40, false);
    expect(x.text).not.toContain("Confucius");
    expect(x.text).not.toContain("(background)");
    expect(x.refs.has("S5.2")).toBe(false);
    expect(x.refs.has("S5.1")).toBe(true);
  });
  it("no telling at all: no long story", () => {
    expect(T.longStoryOf([{ ...STRETCHES[0], state: "writing", blocks: [] }], { versionId: "v", person: "Pat", people: [] })).toBeNull();
  });
  it("words: counted by spaces, a word needs a letter or a digit; the range is 40 to 70% of the long story", () => {
    expect(T.countWords("Pat walked, at 9:40, 6,240 steps — far.")).toBe(7);
    expect(T.wordRange(6240)).toEqual({ min: 40, max: 4368 });
    expect(T.wordRange(30)).toEqual({ min: 40, max: 40 });
    expect(T.clampWords(5, 6240)).toBe(40);
    expect(T.clampWords(99999, 6240)).toBe(4368);
    expect(T.clampWords(400, 6240)).toBe(400);
  });
});

describe("the code checks, each with a version that fails it", () => {
  it("a clean version passes", () => {
    const x = input(20);
    expect(kinds([para(V("Pat spent two days in Hanoi and a night on the bay, where a kayak went over.", ["S2.1", "S7.1"]))], x)).toEqual([]);
  });
  it("length: within 12% of the words asked, or within 10 words under 120", () => {
    const one = [para(V("Pat spent two days in Hanoi and a night on the bay, where a kayak went over.", ["S2.1", "S7.1"]))];   // 17 words
    expect(kinds(one, input(400))).toEqual(["0 length"]);
    expect(kinds(one, input(28))).toEqual(["0 length"]);
    expect(kinds(one, input(27))).toEqual([]);
    const why = T.versionChecks(one, input(400))[0].why;
    expect(why).toBe("The version comes to 17 words. About 400 were asked for: between 352 and 448.");
  });
  it("copied: the share of its words in a run of 8 or more from the story; too much over 50% at every size", () => {
    const x = input(40);
    const copy = V("Pat walked around the lake after dinner, and the whole city was out on scooters.", ["S2.1"]);   // 15 words
    const own = V("Pat told the day's story three times over dinner that week, and each time the lake grew a little wider.", ["S2.1"]);   // 20 words
    // (15 of 35 words, 43%: not too much, whatever share of the story's words is asked; the 35% step went)
    expect(kinds([para(copy, own)], { ...x, words: 45, longWords: 400 })).toEqual([]);
    expect(kinds([para(copy, own)], { ...x, words: 45, longWords: 80 })).toEqual([]);
    // (over half: too much)
    const over = [para(copy, V("Pat saw it all.", ["S2.1"]))];
    expect(kinds(over, { ...x, words: 20, longWords: 50 })).toEqual(["0 copied"]);
    expect(kinds(over, { ...x, words: 20, longWords: 4000 })).toEqual(["0 copied"]);
    expect(T.versionChecks(over as any, { ...x, words: 20, longWords: 4000 })[0].why).toBe("79% of its words are the story's own sentences set down again. Build sentences of the version's own around the story's facts; a fact keeps the story's word for it.");
    expect(T.COPIED_LIMIT).toBe(0.5);
  });
  it("copied: a run of 7 shared words is not counted; 8 are; letters and digits only, case ignored", () => {
    const x = input(40);
    expect(T.copiedShare(["Dorian walked around the lake after dinner, and then everyone slept."], x.longGrams)).toBe(0);
    expect(T.copiedShare(["PAT walked around the lake, after dinner; and then everyone slept."], x.longGrams)).toBeCloseTo(8 / 11);
    // (the long story's runs cross its sentences, in order)
    expect(T.copiedShare(["It rained: balloons by the water. The cooking class was cancelled."], x.longGrams)).toBeGreaterThan(0);
  });
  it("sentences and the cap, handed to the model: 60, 300 and 1,200 asked", () => {
    expect([60, 300, 1200].map(T.sentencesFor)).toEqual([3, 15, 60]);
    expect([60, 119, 120, 300, 1200].map(T.capFor)).toEqual([28, 28, 34, 34, 34]);
    expect(T.sentencesFor(20)).toBe(2);
    expect(T.sizeOf(300)).toEqual({ words: 300, sentences: 15, cap: 34, lo: 264, hi: 336 });
    expect(T.sizeOf(60)).toEqual({ words: 60, sentences: 3, cap: 28, lo: 50, hi: 70 });
    expect(T.outOf(583, 300)).toBe(247);
    expect(T.outOf(300, 300)).toBe(0);
    expect(T.outOf(40, 60)).toBe(10);
  });
  it("a sentence past the cap: named by its block and sentence, with its words", () => {
    const x = input(60);
    const thirty = "Pat walked around the lake after a long dinner with Dorian and the others, while the whole city rode past them on scooters and a man sold bright balloons.";
    expect(T.countWords(thirty)).toBe(29);
    const p = [{ type: "photos", ids: ["P1"] }, para(V("Pat was in Hanoi for two days.", ["S2.1"]), V(thirty, ["S2.1", "S2.2"]), V("Then came the bay, where a kayak went over at the mouth of a cave.", ["S7.1"]))];
    const long = T.versionChecks(p as any, x).filter((q: any) => q.kind === "long");
    expect(long).toEqual([{ block: 2, sentence: 2, kind: "long", why: "It runs 29 words. No sentence may pass 28.", by: "code" }]);
    // (at 120 asked and over, the cap is 34)
    expect(T.versionChecks(p as any, { ...x, words: 130 }).filter((q: any) => q.kind === "long")).toEqual([]);
    const m = T.measureVersion(p as any, x, [{ holds: "Hanoi and the bay", words: 60 }]);
    expect([m.got, m.n, m.longest, m.long, m.paras]).toEqual([51, 3, 29, [{ block: 2, sentence: 2, w: 29 }], [{ block: 2, w: 51, p: 60 }]]);
  });
  it("a made-up id: a sentence that names no sentence of the story, or names one that is not there", () => {
    const x = input(20);
    expect(kinds([para(V("Pat spent two days in Hanoi and then went on to the bay.", ["S99.9"]))], x)).toEqual(["1.1 from"]);
    expect(kinds([para(V("Pat spent two days in Hanoi and then went on to the bay.", ["S2.1", "S99.9"]))], x)).toEqual(["1.1 from"]);
    expect(kinds([para(V("The temple honored Confucius, and Pat went there when the class was off.", ["S5.1", "S5.2"]))], input(20, false))).toEqual(["1.1 from"]);
  });
  it("a photo not in the story, one used twice, five in a block", () => {
    const x = input(20);
    const p = para(V("Pat spent two days in Hanoi and a night on the bay, where a kayak went over.", ["S2.1", "S7.1"]));
    expect(kinds([p, { type: "photos", ids: ["P9"] }], x)).toEqual(["2 photos"]);
    expect(kinds([p, { type: "photos", ids: ["P1"] }, p, { type: "photos", ids: ["P1"] }], { ...x, words: 34 })).toEqual(["4 photos"]);
    expect(kinds([p, { type: "photos", ids: ["P1", "P2", "P3", "P1", "P2"] }], x)).toContain("2 photos");
  });
  it("days: a day not of the story, twice, out of order; the style checks that fit (quotes, a dash, the second person)", () => {
    const x = input(20);
    const p = para(V("Pat spent two days in Hanoi and a night on the bay, where a kayak went over.", ["S2.1", "S7.1"]));
    expect(kinds([{ type: "day", date: "2026-12-30" }, p], x)).toEqual(["1 day"]);
    expect(kinds([{ type: "day", date: "2026-12-18" }, p, { type: "day", date: "2026-12-16" }], x)).toEqual(["3 day"]);
    expect(kinds([para(V("Pat called it “the best soup” and went back the next day for more of it.", ["S2.1"]))], x)).toEqual(["1.1 quote"]);
    expect(kinds([para(V("Pat spent two days in Hanoi — and a night on the bay, where a kayak went over.", ["S2.1"]))], x)).toEqual(["1.1 dash"]);
    expect(kinds([para(V("You spent two days in Hanoi and a night on the bay, where a kayak went over.", ["S2.1"]))], x)).toEqual(["1.1 person"]);
  });
});

describe("trip-edge: a version never calls a day the first or last of the trip unless a named sentence does (second build b)", () => {
  // (made-up story sentences; the long story may cover only some days of a longer trip)
  const WENT_ON = "The biking trip went on with a very early flight out of Hanoi to Danang, and then an hour and a half on a bus to Hué, where it was raining and the first ride began.";
  const xWith = (story: Record<string, string>) => ({ ...input(60), refs: new Map(Object.entries(story).map(([id, t]) => [id, { t, bg: false, day: "2026-12-16" }])) });
  const edges = (t: string, story: Record<string, string>) =>
    T.versionChecks([para(V(t, Object.keys(story)))] as any, xWith(story)).filter((p: any) => p.kind === "trip-edge");
  it("a last day the named sentence never says is a problem, with its words and the exact why", () => {
    const p = edges("On the last day the group rode about thirty miles around Hoi An.", { "S9.1": "The group rode about thirty miles around Hoi An in the sun." });
    expect(p).toEqual([{ block: 1, sentence: 1, kind: "trip-edge", by: "code", words: "last day",
      why: 'the story above may cover only some days of the trip, and no sentence named here says "last day": say only what the named sentences say' }]);
  });
  it("the same, from a story sentence that says it: no problem", () => {
    expect(edges("On the last day the group rode about thirty miles around Hoi An.", { "S9.1": "On the last day of the ride the group went about thirty miles around Hoi An." })).toEqual([]);
  });
  it("the trip started, when the story's trip and began are more than 40 characters apart: a problem", () => {
    const p = edges("Ken's biking trip through Vietnam started in the rain in Hué.", { "S2.1": WENT_ON });
    expect(p.map((q: any) => [q.sentence, q.words])).toEqual([[1, "trip through Vietnam started"]]);
  });
  it("the first ride began, when the story says the first ride: no problem", () => {
    expect(edges("The first ride began in the rain in Hué.", { "S2.1": WENT_ON })).toEqual([]);
  });
  it("the trip had opened: a problem", () => {
    expect(edges("The trip had opened with a very early flight.", { "S2.1": WENT_ON }).map((q: any) => q.words)).toEqual(["trip had opened"]);
  });
  it("a sentence with none of the words: no problem", () => {
    expect(edges("The group rode through the rain to a pagoda with a tall white tower.", { "S2.1": WENT_ON })).toEqual([]);
  });
  it("it goes to the RESIZE as a line, its why, and is never a reason to cut", async () => {
    const { VERSION_CUT_KINDS } = await import("../src/services/tripSummaries/story/prompts.js");
    expect(VERSION_CUT_KINDS.has("trip-edge")).toBe(false);
    const draft = { ...sized(2), blocks: [para(ten(1), ten(2), V("On the last day Pat walked around the lake in Hanoi.", ["S2.1"]))] };   // 31 words, in range for 30
    const seen: any[] = [];
    const caller = async (r: any) => { seen.push(r); return r.stubTool === "tell_version" ? said(r, r.label.endsWith(" write") ? draft : sized(3)) : answered(r, { problems: [], fixes: [] }); };
    await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(stepsOf(seen)).toEqual(["write", "resize 1", "check 1"]);
    expect(seen[1].messages[2].content[0].content.split("\n")).toEqual([
      "Code counted your version: 31 words in 3 sentences. The reader asked for about 30, and it must come to between 20 and 40 words.",
      '[1.3] the story above may cover only some days of the trip, and no sentence named here says "last day": say only what the named sentences say',
      "The size is right. Write again only the sentences named, and keep the version between 20 and 40 words.",
      "Answer with tell_version, the whole version.",
    ]);
  });
  it("the job holds both new prompt sentences", async () => {
    const { versionJob } = await import("../src/services/tripSummaries/story/prompts.js");
    const job = String(versionJob("Pat", T.sizeOf(300), "plain", true)).replace(/\s+/g, " ");
    expect(job).toContain("- The story above may cover only some days of a longer trip. Never call a day, a ride or a meal the first or the last of the trip, and never say the trip began, opened or ended somewhere, unless a sentence above says so in those words.");
    expect(job).toContain("would begin, and end where they would stop. Nothing follows the ending: no leftover fact after it.");
    expect(job.indexOf("The story above may cover only some days")).toBeGreaterThan(job.indexOf("stays that."));
  });
});

describe("code puts a version right after a CHECK, and the last tidy", () => {
  it("a sure lie with no fix goes; one not sure stays; a sure cute with no fix stays; then the tidy: a made-up id goes, a photo not in the story goes, quotes stripped", () => {
    const x = input(30);
    const blocks = [
      para(V("Pat spent two days in Hanoi.", ["S2.1"]), V("It rained the whole time.", ["S2.1"]), V("The soup was hot.", ["S2.1"]), V("A dragon flew by.", ["S99.1"])),
      { type: "photos", ids: ["P1", "P9"] },
      para(V("On the bay a kayak went “over” at a cave.", ["S7.1"])),
    ];
    const p = T.putRight(blocks as any, [
      { block: 1, sentence: 2, kind: "no-source", words: "It rained the whole time", why: "", sure: true, by: "check" },
      { block: 1, sentence: 3, kind: "no-source", words: "The soup was hot", why: "", sure: false, by: "check" },
      { block: 3, sentence: 1, kind: "cute", words: "went over", why: "", sure: true, by: "check" },
    ], []);
    expect([p.changed, p.fixed, p.cut]).toEqual([true, 0, 1]);
    const c = T.tidyVersion(p.blocks, x);
    expect(c.blocks).toEqual([
      { type: "para", sents: [{ t: "Pat spent two days in Hanoi.", from: ["S2.1"] }, { t: "The soup was hot.", from: ["S2.1"] }] },
      { type: "photos", ids: ["P1"] },
      { type: "para", sents: [{ t: "On the bay a kayak went over at a cave.", from: ["S7.1"] }] },
    ]);
    expect(c.cut).toBe(1);
  });
  it("a sentence found by its words when its number is wrong; a fix code cannot place, and a fix with no sure problem, are left with a log line", () => {
    const blocks = [para(V("Pat spent two days in Hanoi.", ["S2.1"]), V("It rained the whole time.", ["S2.1"])), para(V("On the bay a kayak went over.", ["S7.1"]))];
    const p = T.putRight(blocks as any, [
      { block: 1, sentence: 1, kind: "stronger", words: "the whole time", why: "", sure: true, by: "check" },
      { block: 4, sentence: 2, kind: "no-source", words: "a dragon", why: "", sure: true, by: "check" },
    ], [{ block: 1, sentence: 1, t: "It rained for part of the day." }, { block: 4, sentence: 2, t: "" }, { block: 2, sentence: 1, t: "On the bay a boat went over." }]);
    expect(p.blocks).toEqual([para(V("Pat spent two days in Hanoi.", ["S2.1"]), V("It rained for part of the day.", ["S2.1"])), para(V("On the bay a kayak went over.", ["S7.1"]))]);
    expect([p.fixed, p.cut]).toEqual([1, 0]);
    expect(p.log).toEqual(["block 4.2: no-source named nowhere it can be found, its fix left", "block 2.1: a fix with no sure problem, left", "block 1.2: put right (stronger)"]);
    // (a fix the same as the sentence changes nothing; a paragraph left with no sentence goes)
    expect(T.putRight(blocks as any, [{ block: 2, sentence: 1, kind: "cute", words: "", why: "", sure: true, by: "check" }], [{ block: 2, sentence: 1, t: "On the bay a kayak went over." }]).changed).toBe(false);
    expect(T.putRight(blocks as any, [{ block: 2, sentence: 1, kind: "link", words: "", why: "", sure: true, by: "check" }], []).blocks).toEqual([blocks[0]]);
  });
  it("a day with nothing under it goes; a paragraph left empty goes and its photos join the block before", () => {
    const x = input(30);
    const c = T.tidyVersion([{ type: "day", date: "2026-12-16" }, para(V("Pat was in Hanoi.", ["S2.1"])), { type: "photos", ids: ["P1"] },
      para(V("Made up.", ["S99.1"])), { type: "photos", ids: ["P2"] }, { type: "day", date: "2026-12-18" }, para(V("Also made up.", ["S98.1"]))] as any, x);
    expect(c.blocks).toEqual([{ type: "day", date: "2026-12-16" }, { type: "para", sents: [{ t: "Pat was in Hanoi.", from: ["S2.1"] }] }, { type: "photos", ids: ["P1", "P2"] }]);
  });
});

// ── the pipeline, with no database ──
function recorder(answer?: (r: any) => any) {
  const seen: any[] = [];
  const caller = async (r: any) => {
    seen.push(r);
    const a = answer ? answer(r) : null;
    if (a) return a;
    return { ok: true, content: [{ type: "tool_use", id: `t${seen.length}`, name: r.stubTool, input: r.stub() }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } };
  };
  return { seen, caller, steps: () => seen.map((x) => x.label.split(" ").slice(1).join(" ")) };
}
const quiet = () => undefined;
const sure = (r: any) => (r.stubTool === "report_version_problems" ? { ok: true, content: [{ type: "tool_use", id: "c", name: "report_version_problems", input: { problems: [{ block: 1, sentence: 1, kind: "no-source", words: "x", why: "y", sure: true }], fixes: [] } }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } } : null);

describe("the pipeline of one version", () => {
  it("a clean version: WRITE, one CHECK; its own two tools; the long story first and cached in every call, the job after", async () => {
    const { seen, caller, steps } = recorder();
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(steps()).toEqual(["write", "check 1"]);
    expect(r.ok).toBe(true);
    for (const s of seen) {
      expect(s.kit).toBe("version");
      const first = s.messages[0].content[0];
      expect(first.text).toBe(input(30).text);
      expect(first.cache_control).toEqual({ type: "ephemeral" });
    }
    expect(seen[0].messages[0].content[1].text).toContain("THE VERSION JOB");
    expect(seen[0].messages[0].content[1].text).toContain("about 30 words");
    const checkText = seen[1].messages[0].content[1].text;
    expect(checkText).toContain("THE VERSION CHECK JOB");
    expect(checkText).toContain("For every sentence with a problem you are sure of, also give its fix in `fixes`: the same sentence with only the wrong\nwords changed to what the story says, and every other word kept as it stands. A fix adds no fact and does not grow\nthe sentence by more than a few words. When nothing of the sentence stands in the story, give its fix as an empty\ntext, and the sentence is taken out.\nIf there is nothing, answer with empty lists. Answer with the tool report_version_problems.\n\nTHE VERSION TO CHECK");
    expect(checkText).not.toContain("report_problems.");
    const req = requestOf(seen[0]);
    expect(req.system).toBe(VERSION_SYSTEM);
    expect(req.tools.map((t: any) => t.name)).toEqual(["tell_version", "report_version_problems"]);
    expect(req.tool_choice).toEqual({ type: "any" });
    expect(Object.keys(TELL_VERSION.input_schema.properties)).toEqual(["concept", "plan", "blocks"]);
    expect(TELL_VERSION.input_schema.required).toEqual(["concept", "plan", "blocks"]);
    // (the CHECK's tool: the problems as report_problems has them without `on`, and the fixes; both required)
    const rvp: any = req.tools[1];
    expect(Object.keys(rvp.input_schema.properties.problems.items.properties)).toEqual(["block", "sentence", "kind", "words", "why", "sure"]);
    expect(Object.keys(rvp.input_schema.properties.fixes.items.properties)).toEqual(["block", "sentence", "t"]);
    expect(rvp.input_schema.required).toEqual(["problems", "fixes"]);
    // (the numbers code works out, in the job: sentences, the cap, the range)
    expect(seen[0].messages[0].content[1].text).toContain("About 30 words is about 2 sentences of about twenty words.");
    expect(seen[0].messages[0].content[1].text).toContain("No sentence runs\n  past 28 words.");
    expect(seen[0].messages[0].content[1].text).toContain("does not come to between 20 and 40 words comes back to\nyou");
    expect(seen[0].messages[0].content[1].text).not.toMatch(/\{(words|sentences|cap|lo|hi|got|person)\}/);
    // (the plan is kept with the version)
    expect(r.plan).toEqual([{ holds: "where Pat was each day", words: 30 }]);
    expect(r.concept.length).toBeGreaterThan(10);
    expect(r.words).toBe(T.countWords(r.blocks.filter((b: any) => b.type === "para").flatMap((b: any) => b.sents.map((s: any) => s.t)).join(" ")));
    // (the long story's sentence ids stay with each sentence; photos become their real ids)
    expect(r.blocks.find((b: any) => b.type === "para").sents[0].from[0]).toMatch(/^S\d+\.\d+$/);
    expect(JSON.stringify(r.blocks)).not.toMatch(/"P\d+"/);
  });
  it("the lively voice: the same job with the lively rules; background off tells the job so", async () => {
    const { seen, caller } = recorder();
    await T.tellVersion(input(30, false, "lively"), { call: caller, log: quiet });
    expect(seen[0].messages[0].content[1].text).toContain("Tell it with more life");
    // (a version's own lively rules, not the story's)
    expect(seen[0].messages[0].content[1].text).toContain("A lively version and a plain one of the same size are different tellings");
    expect(seen[0].messages[0].content[1].text).not.toContain("Open a day with the thing");
    expect(seen[0].messages[0].content[0].text).not.toContain("Confucius");
  });
  it("never clean: two CHECKs at most, each sure lie with no fix cut where it stands, and never a REWRITE", async () => {
    const { caller, steps } = recorder(sure);
    const before: any = await T.tellVersion(input(30), { call: recorder().caller, log: quiet });
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(steps()).toEqual(["write", "check 1", "check 2"]);
    expect(r.ok).toBe(true);
    expect([r.told.calls, r.told.cut, r.report.fixed]).toEqual([3, 2, 0]);
    expect(sentsOfResult(r).map((s: any) => s.t)).toEqual(sentsOfResult(before).slice(2).map((s: any) => s.t));
    let n = 0;
    const bad = recorder((q: any) => (q.stubTool === "tell_version" && n++ === 0 ? { ok: true, content: [{ type: "text", text: "no" }], stop: "end_turn", measure: { label: q.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "end_turn" } } : sure(q)));
    await T.tellVersion(input(30), { call: bad.caller, log: quiet });
    expect(bad.steps()).toEqual(["write", "write again", "check 1", "check 2"]);
  });
  it("a second CHECK that gives no usable answer: the version stands as the first CHECK left it", async () => {
    let checks = 0;
    const { caller, steps } = recorder((q: any) => (q.stubTool !== "report_version_problems" ? null : ++checks === 1 ? sure(q)
      : { ok: true, content: [{ type: "text", text: "no" }], stop: "end_turn", measure: { label: q.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "end_turn" } }));
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(steps()).toEqual(["write", "check 1", "check 2", "check 2 again"]);
    expect([r.ok, r.told.cut]).toEqual([true, 1]);
    expect(r.report.steps).toContain("check 2 gave no usable answer: the version stands as check 1 left it");
  });
  it("the day's ceiling, a model failure, a CHECK that never answers: no version, each with its why", async () => {
    const ceiling = recorder(() => ({ ok: false, why: "ceiling" }));
    expect(await T.tellVersion(input(30), { call: ceiling.caller, log: quiet })).toMatchObject({ ok: false, why: "ceiling" });
    const down = recorder(() => ({ ok: false, why: "down" }));
    expect(await T.tellVersion(input(30), { call: down.caller, log: quiet })).toMatchObject({ ok: false, why: "down" });
    const silent = recorder((q: any) => (q.stubTool === "report_version_problems" ? { ok: true, content: [], stop: "end_turn", measure: { label: q.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "end_turn" } } : null));
    expect(await T.tellVersion(input(30), { call: silent.caller, log: quiet })).toMatchObject({ ok: false, why: "check" });
  });
});

// ── on the made-up trip, through the routes ──
// ── the second build: code measures a draft and sends it back to be conceived again ──
const said = (r: any, input: any) => ({ ok: true, content: [{ type: "tool_use", id: `u-${r.label}`, name: "tell_version", input }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } });
const ten = (n: number) => V(`Pat spent day ${n} in Hanoi and walked the lake.`, ["S2.1"]);   // 10 words
/** A version of `n` sentences of ten words each, and the story's first photo (so the EDIT's keep rule holds) */
const sized = (n: number, extra: any[] = []) => ({ concept: "What it holds. What it leaves out.", plan: [{ holds: "Hanoi", words: 30 }], blocks: [para(...Array.from({ length: n }, (_, i) => ten(i + 1)), ...extra), { type: "photos", ids: ["P1"] }] });
const stepsOf = (seen: any[]) => seen.map((x) => x.label.split(" ").slice(1).join(" "));

describe("the second build's RESIZE, with the third build's gate and five calls", () => {
  it("a long first draft gets a RESIZE with the numbers; the answer back in range is taken; a draft in range gets none", async () => {
    const seen: any[] = [];
    const caller = async (r: any) => {
      seen.push(r);
      if (r.label.endsWith(" write")) return said(r, sized(6));          // 60 words, asked 30: 15 past 45
      return { ok: true, content: [{ type: "tool_use", id: `t${seen.length}`, name: r.stubTool, input: r.stub() }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } };
    };
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(stepsOf(seen)).toEqual(["write", "resize 1", "check 1"]);
    const msgs = seen[1].messages;
    expect(msgs.map((m: any) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(msgs[1].content[0].id).toBe("u-v30 write");
    const ask = msgs[2].content[0];
    expect(ask.type).toBe("tool_result");
    expect(ask.tool_use_id).toBe("u-v30 write");
    expect(ask.content).toBe([
      "Code counted your version: 60 words in 6 sentences. The reader asked for about 30, and it must come to between 20 and 40 words.",
      "Paragraph 1: 60 words (planned 30).",
      "It is 20 words too long. Trimming words from these sentences will not do it. A story of 30 words holds fewer things: take whole threads and whole sentences out, say in `concept` what this size holds now, make a new plan that adds up to 30, and write the version again whole.",
      "Answer with tell_version, the whole version.",
    ].join("\n"));
    expect(r.ok).toBe(true);
    expect(r.report.resizes).toBe(1);
    expect(r.report.steps[1]).toMatch(/^resize 1 taken: /);
    // (the CHECK reads the resized draft)
    expect(seen[2].messages[0].content[1].text).not.toContain("Pat spent day 6 in Hanoi");
    expect(r.words).toBeLessThanOrEqual(40);
    // (a draft in range: no RESIZE)
    const clean = recorder();
    await T.tellVersion(input(30), { call: clean.caller, log: quiet });
    expect(clean.steps()).toEqual(["write", "check 1"]);
  });
  it("short, a sentence past the cap, too much copied: each line of the RESIZE only when it applies", async () => {
    const size = T.sizeOf(300);
    const short = (await import("../src/services/tripSummaries/story/prompts.js")).versionResizeAsk(size, { got: 200, n: 10, paras: [{ w: 120, p: 150 }, { w: 80, p: null }], long: [{ block: 3, sentence: 2, w: 41 }], copiedPct: 44, over: 0, under: 64 });
    expect(short.split("\n")).toEqual([
      "Code counted your version: 200 words in 10 sentences. The reader asked for about 300, and it must come to between 264 and 336 words.",
      "Paragraph 1: 120 words (planned 150).",
      "Paragraph 2: 80 words.",
      "[3.2] runs 41 words. No sentence may pass 34.",
      "44% of its words are the story's own sentences set down again. Build sentences of the version's own around the story's facts; a fact keeps the story's word for it.",
      "It is 64 words short. There is room for one more thread, or for more of one you have. Add it from the story above, to a new plan that adds up to 300.",
      "Answer with tell_version, the whole version.",
    ]);
    const right = (await import("../src/services/tripSummaries/story/prompts.js")).versionResizeAsk(T.sizeOf(1200), { got: 1250, n: 60, paras: [{ w: 1250, p: 1200 }], long: [{ block: 1, sentence: 4, w: 39 }], copiedPct: null, over: 0, under: 0 }, [{ block: 2, sentence: 1, why: "a dash: use none" }, { block: 4, why: "a photo block with no photos" }]);
    expect(right.split("\n")).toEqual([
      "Code counted your version: 1,250 words in 60 sentences. The reader asked for about 1,200, and it must come to between 1,056 and 1,344 words.",
      "[1.4] runs 39 words. No sentence may pass 34.",
      "[2.1] a dash: use none",
      "[4] a photo block with no photos",
      "The size is right. Write again only the sentences named, and keep the version between 1,056 and 1,344 words.",
      "Answer with tell_version, the whole version.",
    ]);
  });
  it("a RESIZE that lands farther out is not taken; at most two; the CHECK then reads the first draft", async () => {
    const seen: any[] = [];
    const caller = async (r: any) => {
      seen.push(r);
      if (r.label.endsWith(" write")) return said(r, sized(6));                 // 15 past
      if (r.label.includes(" resize")) return said(r, sized(9));                // 45 past
      return { ok: true, content: [{ type: "tool_use", id: `t${seen.length}`, name: r.stubTool, input: r.stub() }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } };
    };
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(stepsOf(seen)).toEqual(["write", "resize 1", "resize 2", "check 1"]);
    expect(r.report.steps.slice(1, 3).map((s: string) => s.split(":")[0])).toEqual(["resize 1 not taken (50 outside against 20)", "resize 2 not taken (50 outside against 20)"]);
    // (the second RESIZE answers the first draft again, in the same conversation)
    expect(seen[2].messages[1].content[0].id).toBe("u-v30 write");
    expect(seen[3].messages[0].content[1].text).toContain("Pat spent day 6 in Hanoi");
    expect(seen[3].messages[0].content[1].text).not.toContain("Pat spent day 9 in Hanoi");
  });
  it("the gate: a RESIZE with more sentences past the cap and the same words outside is not taken; one equal on all three is", async () => {
    const longOne = V("Pat walked the lake with Dorian after a long dinner, while the whole city rode by on scooters and a man sold bright red balloons down by the water.", ["S2.1", "S2.2"]);
    expect(T.countWords(longOne.t)).toBe(29);
    const draft = sized(7, [longOne]);   // 99 words for 100, one past the cap of 28
    const run = async (answer: any) => {
      const caller = async (r: any) => (r.stubTool === "tell_version" ? said(r, r.label.endsWith(" write") ? draft : answer) : answered(r, { problems: [], fixes: [] }));
      return (await T.tellVersion(input(100), { call: caller, log: quiet })) as any;
    };
    const worse = await run(sized(4, [longOne, longOne]));   // 98 words, two past the cap
    expect(worse.report.steps[1]).toMatch(/^resize 1 not taken \(2 sentences past the cap against 1\)/);
    const equal = await run(sized(7, [longOne]));
    expect(equal.report.steps[1]).toMatch(/^resize 1 taken: /);
    // (the order: copied too much first, then words outside, then sentences past the cap)
    const m = (o: any) => ({ got: 0, n: 0, over: 0, under: 0, paras: [], longest: 0, copied: o.copied ?? 0, tooCopied: !!o.tooCopied, out: o.out ?? 0, long: Array.from({ length: o.long ?? 0 }, () => ({ block: 1, sentence: 1, w: 40 })) });
    expect(T.worseBy(m({ out: 30 }), m({ tooCopied: true, copied: 0.56 }))).toBe("");
    expect(T.worseBy(m({ tooCopied: true, copied: 0.56 }), m({ out: 30 }))).toBe("copied 56%, too much, against 0%");
    expect(T.worseBy(m({ out: 1, long: 0 }), m({ out: 0, long: 3 }))).toBe("1 outside against 0");
    expect(T.worseBy(m({ out: 0, long: 0 }), m({ out: 1, long: 0 }))).toBe("");
  });
  it("never more than five calls, never more than two RESIZEs; a version still outside its range is shown with its true count", async () => {
    for (const badFirst of [false, true]) {
      const seen: any[] = [];
      let n = 0;
      const caller = async (r: any) => {
        seen.push(r);
        if (r.stubTool === "tell_version") return badFirst && n++ === 0 ? { ok: true, content: [{ type: "text", text: "no" }], stop: "end_turn", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "end_turn" } } : said(r, sized(8));
        return answered(r, { problems: [], fixes: [] });
      };
      const lines: string[] = [];
      const r: any = await T.tellVersion(input(30), { call: caller, log: (l: string) => lines.push(l) });
      expect(seen.length).toBeLessThanOrEqual(T.VERSION_CALLS);
      expect(T.VERSION_CALLS).toBe(5);
      expect(stepsOf(seen)).toEqual(badFirst ? ["write", "write again", "resize 1", "check 1"] : ["write", "resize 1", "resize 2", "check 1"]);
      expect(r.ok).toBe(true);
      expect(r.words).toBe(80);
      expect(r.report.final.out).toBe(40);
      expect(lines.filter((l) => l.includes("shown outside its range"))).toEqual(["[trip-story] version v30 shown outside its range: came to 80 words, asked 30, range 20 to 40"]);
    }
  });
});

// ── the third build: a checked sentence is put right, never re-told and rarely cut ──
const answered = (r: any, input: any) => ({ ok: true, content: [{ type: "tool_use", id: `c-${r.label}`, name: r.stubTool, input }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } });
/** A caller: every version call answers `draft`; a CHECK that reads `flag` in the version answers the problem and its
 *  fixes, and any other CHECK finds nothing */
const checker = (draft: any, flag: string, problems: any[], fixes: any[]) => {
  const seen: any[] = [];
  const caller = async (r: any) => {
    seen.push(r);
    if (r.stubTool === "tell_version") return said(r, draft);
    const read = String(r.messages[0].content[1].text);
    return answered(r, read.includes(flag) ? { problems, fixes } : { problems: [], fixes: [] });
  };
  return { seen, caller };
};
const sentsOfResult = (r: any) => r.blocks.filter((b: any) => b.type === "para").flatMap((b: any) => b.sents);
const TWO = "Pat spent day 2 in Hanoi and walked the lake.";

describe("the third build: the CHECK's fix is put in place; a sentence is cut only when nothing of it stands", () => {
  it("a sure stronger with a fix: the sentence becomes the fix, nothing is cut, its from kept", async () => {
    const fixed = "Pat spent day 2 in Hanoi and walked by the lake.";
    const { seen, caller } = checker(sized(3), TWO, [{ block: 1, sentence: 2, kind: "stronger", words: "walked the lake", why: "the story says by the lake", sure: true }], [{ block: 1, sentence: 2, t: fixed }]);
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(r.ok).toBe(true);
    expect(sentsOfResult(r)).toEqual([{ t: "Pat spent day 1 in Hanoi and walked the lake.", from: ["S2.1"] }, { t: fixed, from: ["S2.1"] }, { t: "Pat spent day 3 in Hanoi and walked the lake.", from: ["S2.1"] }]);
    expect(r.told.cut).toBe(0);
    // (a change: a second CHECK reads the version as it now stands)
    expect(stepsOf(seen)).toEqual(["write", "check 1", "check 2"]);
    expect(seen[2].messages[0].content[1].text).toContain(fixed);
  });
  it("a sure no-source with an empty fix: the sentence is cut", async () => {
    const { seen, caller } = checker(sized(3), TWO, [{ block: 1, sentence: 2, kind: "no-source", words: "walked the lake", why: "not in the story", sure: true }], [{ block: 1, sentence: 2, t: "" }]);
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(sentsOfResult(r).map((s: any) => s.t)).toEqual(["Pat spent day 1 in Hanoi and walked the lake.", "Pat spent day 3 in Hanoi and walked the lake."]);
    expect(r.told.cut).toBe(1);
    expect(stepsOf(seen)).toEqual(["write", "check 1", "check 2"]);
  });
  it("a sure cute with no fix: the sentence stays, and one CHECK is all", async () => {
    const { seen, caller } = checker(sized(3), TWO, [{ block: 1, sentence: 2, kind: "cute", words: "walked the lake", why: "decorative", sure: true }], []);
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(sentsOfResult(r).map((s: any) => s.t)).toContain(TWO);
    expect(r.told.cut).toBe(0);
    expect(stepsOf(seen)).toEqual(["write", "check 1"]);
  });
  it("no sure problem: one CHECK only, and a fix for a problem not sure changes nothing", async () => {
    const { seen, caller } = checker(sized(3), TWO, [{ block: 1, sentence: 2, kind: "stronger", words: "walked the lake", why: "maybe", sure: false }], [{ block: 1, sentence: 2, t: "Pat walked by the lake." }]);
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(sentsOfResult(r).map((s: any) => s.t)).toContain(TWO);
    expect(stepsOf(seen)).toEqual(["write", "check 1"]);
  });
  it("never more than 5 calls: two RESIZEs and two CHECKs at most, one RESIZE when the WRITE needed a second try", async () => {
    for (const badFirst of [false, true]) {
      const seen: any[] = [];
      let n = 0;
      const caller = async (r: any) => {
        seen.push(r);
        if (r.stubTool === "tell_version") return badFirst && n++ === 0 ? { ok: true, content: [{ type: "text", text: "no" }], stop: "end_turn", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "end_turn" } } : said(r, sized(8));
        return answered(r, { problems: [{ block: 1, sentence: 1, kind: "no-source", words: "day 1", why: "y", sure: true }], fixes: [{ block: 1, sentence: 1, t: "" }] });
      };
      const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
      expect(T.VERSION_CALLS).toBe(5);
      expect(seen.length).toBeLessThanOrEqual(5);
      expect(stepsOf(seen)).toEqual(badFirst ? ["write", "write again", "resize 1", "check 1", "check 2"] : ["write", "resize 1", "resize 2", "check 1", "check 2"]);
      expect(r.ok).toBe(true);
    }
  });
  it("the RESIZE's gate: 333 words with too much copied against 338 clean and 2 outside, the 338 is taken", async () => {
    const copy = V("Pat walked around the lake after dinner, and the whole city was out on scooters.", ["S2.1"]);   // 15 words, all the story's
    const draft = { concept: "c. c.", plan: [{ holds: "Hanoi", words: 300 }], blocks: [para(...Array.from({ length: 12 }, () => copy), ...Array.from({ length: 15 }, (_, i) => ten(i + 1)), V("Pat loved Hanoi.", ["S2.1"]))] };
    const clean = { concept: "c. c.", plan: [{ holds: "Hanoi", words: 300 }], blocks: [para(...Array.from({ length: 33 }, (_, i) => ten(i + 1)), V("Pat walked by the lake late at night.", ["S2.1"]))] };
    const x = input(300);
    const md = T.measureVersion(draft.blocks as any, x), mc = T.measureVersion(clean.blocks as any, x);
    expect([md.got, md.out, md.tooCopied, mc.got, mc.out, mc.tooCopied]).toEqual([333, 0, true, 338, 2, false]);
    const caller = async (r: any) => (r.stubTool === "tell_version" ? said(r, r.label.endsWith(" write") ? draft : clean) : answered(r, { problems: [], fixes: [] }));
    const r: any = await T.tellVersion(x, { call: caller, log: quiet });
    expect(r.report.steps[1]).toMatch(/^resize 1 taken: 338 words/);
  });
  it("under 120 words asked, the range is within 10 words: 74 for 60 is outside", () => {
    expect(T.sizeOf(60)).toMatchObject({ lo: 50, hi: 70 });
    expect(T.outOf(74, 60)).toBe(4);
  });
  it("the writer keeps the story's word for a fact, and the version's path never asks for an EDIT or a REWRITE", async () => {
    const P = await import("../src/services/tripSummaries/story/prompts.js");
    const job = String(P.versionJob("Pat", T.sizeOf(300), "plain", true)).replace(/\s+/g, " ");
    expect(job).toContain("- A version is new in what it chooses, in its order and in how its sentences are built. It is never new in its facts. Keep the story's own word for a fact: what kind, how much, how many, who, and what someone did or said. A \"steep climb\" stays steep, it does not become brutal. \"The villagers\" stay the villagers, they do not become farmers. \"About forty\" stays about forty. A near word is a different fact.");
    expect(job).toContain("- Where a few of Pat's own words are the life of a moment, keep them inside your sentence. Never set a whole sentence of the story down again.");
    expect(job).not.toContain("Say a thing in the version's own words");
    expect((P as any).versionEditAsk).toBeUndefined();
    expect((P as any).versionRewriteAsk).toBeUndefined();
    const { seen, caller } = checker(sized(8), "day 1", [{ block: 1, sentence: 1, kind: "stronger", words: "day 1", why: "y", sure: true }], [{ block: 1, sentence: 1, t: "Pat spent a day in Hanoi." }]);
    await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(stepsOf(seen).filter((s) => /edit|rewrite/.test(s))).toEqual([]);
    const sent = JSON.stringify(seen.map((s) => s.messages));
    expect(sent).not.toContain("THE VERSION EDIT JOB");
    expect(sent).not.toContain("A check of your version found");
  });
});

const post = (id: string, body: any, name = "Ken") => request(app).post(`/api/trip-summaries/${id}/tellings`).set(as(name)).send(body);
const list = async (id: string, name = "Ken") => (await request(app).get(`/api/trip-summaries/${id}/tellings`).set(as(name))).body;
const one = (id: string, tid: string, name = "Ken") => request(app).get(`/api/trip-summaries/${id}/tellings/${tid}`).set(as(name));
const versionOf = (tid: string) => prisma.tripSummaryVersion.findFirst({ where: { summaryId: tid } });
const zoneDay = (d: Date) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Ho_Chi_Minh", weekday: "short", month: "short", day: "numeric" }).formatToParts(d).map((x) => [x.type, x.value])); return `${p.weekday} ${p.month} ${p.day}`; };

describe("Ken's versions of the made-up trip", () => {
  let SID = "", longBefore = "", first = "", second = "";
  it("before the long story is told: 409, and nothing is made", async () => {
    // (Lee has a story row whose only run is still writing; Quinn has none at all)
    const s = await prisma.tripSummary.create({ data: { tripId: ex.tripId, travelerId: who.Lee.id, kind: "story", spanKind: "trip", spanFrom: "2026-12-16", spanTo: "2026-12-21" } });
    await prisma.tripSummaryVersion.create({ data: { summaryId: s.id, number: 1, status: "writing", how: "first", sections: [{ ...STRETCHES[0], state: "writing", blocks: [] }], leftOut: [], noteIds: [], photoIds: [] } });
    const r = await post(s.id, { words: 100, voice: "plain", background: true }, "Lee");
    expect(r.status).toBe(409);
    expect(r.body.error).toBe("Scout tells the whole story first.");
    expect(await prisma.tripSummary.count({ where: { travelerId: who.Lee.id, kind: "telling" } })).toBe(0);
  });
  it("the long story told; a version asked: a new row of its own, and the long story's rows untouched", async () => {
    const t = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    SID = t.body.id;
    for (const v of await prisma.tripSummaryVersion.findMany({ where: { summaryId: SID } })) await settled(v.id);
    longBefore = JSON.stringify(await prisma.tripSummaryVersion.findMany({ where: { summaryId: SID }, orderBy: { number: "asc" } }));
    process.env.SUMMARY_STUB_MS = "300";
    try {
      const [a, b] = await Promise.all([1, 2].map(() => post(SID, { words: 60, voice: "lively", background: true })));
      expect(a.status).toBe(201);
      expect(a.body.started).toBe(true);
      expect(b.body.id).toBe(a.body.id);
      first = a.body.id;
      // (a tap during the run returns the run)
      const c = await post(SID, { words: 70, voice: "plain", background: false });
      expect(c.body).toEqual({ id: first, started: false, writing: true });
      await T.settledTelling(first);
    } finally { process.env.SUMMARY_STUB_MS = "0"; }
    const row = await prisma.tripSummary.findUnique({ where: { id: first } });
    expect([row.kind, row.travelerId, row.tripId, row.spanKind, row.spanFrom, row.spanTo]).toEqual(["telling", who.Ken.id, ex.tripId, "days", "2026-12-16", "2026-12-21"]);
    const v = await versionOf(first);
    expect([v.number, v.how, v.status]).toEqual([1, "telling", "done"]);
    expect(JSON.parse(v.ask)).toEqual({ words: 60, voice: "lively", background: true });
    const longV = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: SID }, orderBy: { number: "desc" } });
    expect(Object.keys(v.sections).sort()).toEqual(["base", "blocks", "concept", "plan", "told", "words"]);
    expect(v.sections.plan).toHaveLength(1);
    expect(v.sections.plan[0].words).toBe(60);
    expect(v.sections.base).toEqual({ versionId: longV.id, through: "2026-12-21", background: 1 });
    expect(v.sections.words).toBe(T.countWords(v.sections.blocks.filter((b: any) => b.type === "para").flatMap((b: any) => b.sents.map((s: any) => s.t)).join(" ")));
    expect(v.sections.told.calls).toBe(2);
    expect(v.sections.blocks.filter((b: any) => b.type === "para").flatMap((b: any) => b.sents).every((s: any) => s.from.every((f: string) => /^S\d+\.\d+$/.test(f)))).toBe(true);
    expect(JSON.stringify(await prisma.tripSummaryVersion.findMany({ where: { summaryId: SID }, orderBy: { number: "asc" } }))).toBe(longBefore);
    expect(await prisma.tripSummary.count({ where: { travelerId: who.Ken.id, kind: "telling" } })).toBe(1);
  });
  it("a second version of another length: both stay, the first word for word", async () => {
    const before = JSON.stringify(await versionOf(first));
    const r = await post(SID, { words: 70, voice: "plain", background: false });
    expect(r.status).toBe(201);
    second = r.body.id;
    await T.settledTelling(second);
    expect(JSON.stringify(await versionOf(first))).toBe(before);
    const v2 = await versionOf(second);
    expect(JSON.parse(v2.ask)).toEqual({ words: 70, voice: "plain", background: false });
    // (background off with background in the long story: no sentence of the version rests on it)
    expect(JSON.stringify(v2.sections.blocks)).not.toContain("nineteenth century");
    expect(JSON.stringify((await versionOf(first)).sections.blocks)).toContain('"bg":true');
    expect(JSON.stringify(v2.sections.blocks)).not.toContain('"bg":true');
    expect(JSON.stringify(await prisma.tripSummaryVersion.findMany({ where: { summaryId: SID }, orderBy: { number: "asc" } }))).toBe(longBefore);
  });
  it("the list: newest first, the long story last, every field of a row", async () => {
    const b = await list(SID);
    const v1 = await versionOf(first), v2 = await versionOf(second);
    const longV = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: SID }, orderBy: { number: "desc" } });
    const st = longV.sections as any[];
    const longWords = T.countWords(st.flatMap((s: any) => s.blocks).filter((x: any) => x.type === "para").flatMap((x: any) => x.sents.map((y: any) => y.t)).join(" "));
    expect(b.zone).toBe("Asia/Ho_Chi_Minh");
    expect(b.through).toBe("2026-12-21");
    expect(b.range).toEqual(T.wordRange(longWords));
    expect(b.rows.map((r: any) => r.id)).toEqual([second, first, SID]);
    expect(b.rows[0]).toEqual({ id: second, kind: "version", state: "done", words: v2.sections.words, asked: { words: 70, voice: "plain", background: false }, bgOffered: true, from: "2026-12-16", to: "2026-12-21", at: v2.updatedAt.toISOString() });
    expect(b.rows[1]).toEqual({ id: first, kind: "version", state: "done", words: v1.sections.words, asked: { words: 60, voice: "lively", background: true }, bgOffered: true, from: "2026-12-16", to: "2026-12-21", at: v1.updatedAt.toISOString() });
    const toldAt = st.map((s: any) => s.at).sort().pop();
    expect(b.rows[2]).toEqual({ id: SID, kind: "story", state: "done", words: longWords, background: 1, notes: st.reduce((n: number, s: any) => n + s.told.notes, 0), photos: st.reduce((n: number, s: any) => n + s.told.photosAll, 0), from: "2026-12-16", to: "2026-12-21", at: toldAt });
  });
  it("one version for the phone: its blocks with photo links and day headings; a sentence's sources never leave the server", async () => {
    const r = await one(SID, first);
    expect(r.status).toBe(200);
    const b = r.body;
    expect([b.id, b.state, b.words, b.from, b.to]).toEqual([first, "done", (await versionOf(first)).sections.words, "2026-12-16", "2026-12-21"]);
    expect(b.asked).toEqual({ words: 60, voice: "lively", background: true });
    const paras = b.blocks.filter((x: any) => x.type === "para");
    expect(paras.length).toBeGreaterThan(0);
    expect(paras[0].sents.map((s: any) => Object.keys(s).sort().join(","))).toEqual(paras[0].sents.map(() => "bg,lv,t"));
    const photos = b.blocks.filter((x: any) => x.type === "photos").flatMap((x: any) => x.photos);
    expect(photos.every((p: any) => p.url.startsWith(`/api/trip-photos/image/${p.id}/full?t=`))).toBe(true);
    const json = JSON.stringify(b);
    expect(json).not.toMatch(/"from":\[/);
    expect(json).not.toMatch(/"S\d+\.\d+"|"P\d+"|concept|"plan"|holds/);
    expect(JSON.stringify(await list(SID))).not.toMatch(/"S\d+\.\d+"|concept|"plan"|holds/);
  });
  it("the story's own reads never show a version: its view, its Notes row, and a version's id asked as a story", async () => {
    const v = (await request(app).get(`/api/trip-summaries/${SID}`).set(as("Ken"))).body;
    expect(v.id).toBe(SID);
    expect(JSON.stringify(v)).not.toContain(first);
    expect((await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"))).body.story.id).toBe(SID);
    expect((await request(app).get(`/api/trip-summaries/${first}`).set(as("Ken"))).status).toBe(404);
    expect((await request(app).post(`/api/trip-summaries/${first}/tellings`).set(as("Ken")).send({ words: 60, voice: "plain", background: true })).status).toBe(404);
  });
  it("junk asks: 400 with the story's words, nothing made; words out of the range are brought into it", async () => {
    const n0 = await prisma.tripSummary.count({ where: { travelerId: who.Ken.id, kind: "telling" } });
    for (const body of [{ words: "lots", voice: "plain", background: true }, { words: null, voice: "plain", background: true }, { voice: "plain", background: true },
      { words: 60, voice: "loud", background: true }, { words: 60, voice: "plain", background: "yes" }, { words: Number.NaN, voice: "plain", background: true }, {}]) {
      const r = await post(SID, body);
      expect(r.status).toBe(400);
      expect(r.body.error).toBe(NOT_SENT);
    }
    expect(await prisma.tripSummary.count({ where: { travelerId: who.Ken.id, kind: "telling" } })).toBe(n0);
    const small = await post(SID, { words: 5, voice: "plain", background: true });
    await T.settledTelling(small.body.id);
    expect(JSON.parse((await versionOf(small.body.id)).ask).words).toBe(40);
    const big = await post(SID, { words: 999999, voice: "plain", background: true });
    await T.settledTelling(big.body.id);
    expect(JSON.parse((await versionOf(big.body.id)).ask).words).toBe((await list(SID)).range.max);
  });
  it("another person's story, unknown ids, and someone else asking for Ken's version: 404", async () => {
    expect((await post(SID, { words: 60, voice: "plain", background: true }, "Quinn")).status).toBe(404);
    expect((await request(app).get(`/api/trip-summaries/${SID}/tellings`).set(as("Quinn"))).status).toBe(404);
    expect((await one(SID, first, "Quinn")).status).toBe(404);
    expect((await post("nope", { words: 60, voice: "plain", background: true })).status).toBe(404);
    expect((await one(SID, "nope")).status).toBe(404);
    expect((await one(SID, SID)).status).toBe(404);
  });
  it("the day's ceiling and a model failure: the version settles as one Scout couldn't write, with its why; the story's rows untouched", async () => {
    const at = (why: string) => async () => ({ ok: false as const, why: why as any });
    useStoryCaller(at("ceiling") as any);
    try {
      const r = await post(SID, { words: 60, voice: "plain", background: true });
      await T.settledTelling(r.body.id);
      const v = await versionOf(r.body.id);
      expect([v.status, v.sections.why]).toEqual(["couldnt", "ceiling"]);
      expect((await list(SID)).rows[0]).toMatchObject({ id: r.body.id, state: "couldnt", why: "ceiling", words: null });
      expect((await one(SID, r.body.id)).body).toMatchObject({ state: "couldnt", why: "ceiling", blocks: [] });
      useStoryCaller(at("down") as any);
      const d = await post(SID, { words: 60, voice: "plain", background: true });
      await T.settledTelling(d.body.id);
      expect((await list(SID)).rows[0]).toMatchObject({ id: d.body.id, state: "couldnt", why: "down" });
    } finally { useStoryCaller(null); }
    expect(JSON.stringify(await prisma.tripSummaryVersion.findMany({ where: { summaryId: SID }, orderBy: { number: "asc" } }))).toBe(longBefore);
  });
  it("a run left writing for seven minutes reads as one Scout couldn't write, and a new tap is not held by it", async () => {
    const row = await prisma.tripSummary.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, kind: "telling", spanKind: "days", spanFrom: "2026-12-16", spanTo: "2026-12-21" } });
    const v = await prisma.tripSummaryVersion.create({ data: { summaryId: row.id, number: 1, status: "writing", how: "telling", ask: JSON.stringify({ words: 60, voice: "plain", background: true }), sections: { blocks: [], words: 0, concept: "", base: { versionId: "x", through: "2026-12-21", background: 1 }, told: null }, leftOut: [], noteIds: [], photoIds: [] } });
    await prisma.$executeRaw`UPDATE trip_summary_versions SET updated_at = now() - interval '7 minutes' WHERE id = ${v.id}`;
    await prisma.$executeRaw`UPDATE trip_summaries SET created_at = now() WHERE id = ${row.id}`;
    const l = await list(SID);
    expect(l.rows.find((r: any) => r.id === row.id)).toMatchObject({ state: "couldnt", why: "stopped" });
    const r = await post(SID, { words: 60, voice: "plain", background: true });
    expect(r.status).toBe(201);
    expect(r.body.id).not.toBe(row.id);
    await T.settledTelling(r.body.id);
  });
  it("a long story still writing: 409, and the versions already told stay readable", async () => {
    const latest = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: SID }, orderBy: { number: "desc" } });
    const w = await prisma.tripSummaryVersion.create({ data: { summaryId: SID, number: latest.number + 1, status: "writing", how: "new-days", sections: latest.sections, leftOut: [], noteIds: [], photoIds: [] } });
    try {
      const r = await post(SID, { words: 60, voice: "plain", background: true });
      expect(r.status).toBe(409);
      expect(r.body.error).toBe("Scout tells the whole story first.");
      expect((await one(SID, first)).status).toBe(200);
    } finally { await prisma.tripSummaryVersion.delete({ where: { id: w.id } }); }
  });
  it("Scout: starts a version in the words asked, with a button that opens it, and lists the versions", async () => {
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "version", words: 200, voice: "lively" }, user("Ken"));
    expect(r.result.started).toBe(true);
    expect(r.result.say).toContain("Never write the version here.");
    expect(r.navigate).toMatchObject({ label: "Scout's story of your trip", go: false });
    const tid = r.navigate.path.split("?v=")[1];
    expect(r.navigate.path).toBe(`/summaries/${SID}?v=${tid}`);
    await T.settledTelling(tid);
    const asked = T.clampWords(200, (await list(SID)).rows.at(-1).words);
    expect(JSON.parse((await versionOf(tid)).ask)).toEqual({ words: asked, voice: "lively", background: true });
    const l: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "versions" }, user("Ken"));
    expect(l.result.versions[0]).toMatchObject({ words: (await versionOf(tid)).sections.words, asked: `about ${asked} words, lively, with background`, days: "Dec 16 to 21", told: zoneDay((await versionOf(tid)).updatedAt) });
    expect(l.result.versions.at(-1)).toMatchObject({ everything: true });
    expect(l.navigate.path).toBe(`/summaries/${SID}`);
    const q: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "version", words: 200 }, user("Quinn"));
    expect(q.result.error).toContain("no story of this trip yet");
  });
});
