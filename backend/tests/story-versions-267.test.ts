/**
 * Batch 267: every length of Scout's story is its own version (plan trip-data/december-plan/batch-267-notes.md, sections
 * 3 to 6). The long story Scout tells from the notes, photos, plan, tour and sheet stays as built; any other length is a
 * NEW version, written new for that length from the checked long story, and every version is kept.
 *
 * Here: the long story read as a version's one source (numbered S<block>.<sentence> across the whole trip, photos by
 * their short ids, background marked, or left out when the person asked for none); the code checks, each with a version
 * that fails it as written (length, a copied share, a made-up id, a photo not in the story); the cut; the pipeline (its
 * tools, the long story first and cached, the job after, at most six calls, the ceiling, a model failure, a check that
 * never answers); and on the made-up exam trip through the routes: a version is a new row and the long story's rows are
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
  it("length: within 12% of the words asked, or within 15 words under 120", () => {
    const one = [para(V("Pat spent two days in Hanoi and a night on the bay, where a kayak went over.", ["S2.1", "S7.1"]))];   // 17 words
    expect(kinds(one, input(400))).toEqual(["0 length"]);
    expect(kinds(one, input(33))).toEqual(["0 length"]);
    expect(kinds(one, input(32))).toEqual([]);
    const why = T.versionChecks(one, input(400))[0].why;
    expect(why).toBe("The version comes to 17 words. About 400 were asked for: between 352 and 448.");
  });
  it("a copied share: under half the long story's words, more than a quarter of the sentences word for word from it", () => {
    const x = input(40);
    const copy = "They laughed about it for an hour.";
    const own = (n: number) => V(`Pat told the day's story ${n} times over dinner that week.`, ["S7.1"]);
    expect(kinds([para(V(copy, ["S7.2"]), own(1), own(2), own(3))], { ...x, words: 45, longWords: 400 })).toEqual([]);
    expect(kinds([para(V(copy, ["S7.2"]), V("A man sold balloons by the water.", ["S2.2"]), own(2), own(3))], { ...x, words: 45, longWords: 400 })).toEqual(["0 copied"]);
    // (half the long story or more: the share is not counted)
    expect(kinds([para(V(copy, ["S7.2"]), V("A man sold balloons by the water.", ["S2.2"]), own(2), own(3))], { ...x, words: 45, longWords: 80 })).toEqual([]);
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

describe("the cut", () => {
  it("a sure lie goes; one not sure stays; a made-up id goes; a photo not in the story goes; quotes stripped; words counted after", () => {
    const x = input(30);
    const blocks = [
      para(V("Pat spent two days in Hanoi.", ["S2.1"]), V("It rained the whole time.", ["S2.1"]), V("The soup was hot.", ["S2.1"]), V("A dragon flew by.", ["S99.1"])),
      { type: "photos", ids: ["P1", "P9"] },
      para(V("On the bay a kayak went “over” at a cave.", ["S7.1"])),
    ];
    const c = T.cutVersion(blocks as any, [
      { block: 1, sentence: 2, kind: "no-source", words: "It rained the whole time", why: "", sure: true, by: "check" },
      { block: 1, sentence: 3, kind: "no-source", words: "The soup was hot", why: "", sure: false, by: "check" },
      { block: 3, sentence: 1, kind: "cute", words: "went over", why: "", sure: true, by: "check" },
    ], x);
    expect(c.blocks).toEqual([
      { type: "para", sents: [{ t: "Pat spent two days in Hanoi.", from: ["S2.1"] }, { t: "The soup was hot.", from: ["S2.1"] }] },
      { type: "photos", ids: ["P1"] },
      { type: "para", sents: [{ t: "On the bay a kayak went over at a cave.", from: ["S7.1"] }] },
    ]);
    expect(c.cut).toBe(2);
  });
  it("a day with nothing under it goes; a paragraph left empty goes and its photos join the block before", () => {
    const x = input(30);
    const c = T.cutVersion([{ type: "day", date: "2026-12-16" }, para(V("Pat was in Hanoi.", ["S2.1"])), { type: "photos", ids: ["P1"] },
      para(V("Made up.", ["S99.1"])), { type: "photos", ids: ["P2"] }, { type: "day", date: "2026-12-18" }, para(V("Also made up.", ["S98.1"]))] as any, [], x);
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
const sure = (r: any) => (r.stubTool === "report_problems" ? { ok: true, content: [{ type: "tool_use", id: "c", name: "report_problems", input: { problems: [{ block: 1, sentence: 1, kind: "no-source", words: "x", why: "y", sure: true }] } }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } } : null);

describe("the pipeline of one version", () => {
  it("a clean version: WRITE, EDIT, one CHECK; its own two tools; the long story first and cached in every call, the job after", async () => {
    const { seen, caller, steps } = recorder();
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(steps()).toEqual(["write", "edit", "check 1"]);
    expect(r.ok).toBe(true);
    for (const s of seen) {
      expect(s.kit).toBe("version");
      const first = s.messages[0].content[0];
      expect(first.text).toBe(input(30).text);
      expect(first.cache_control).toEqual({ type: "ephemeral" });
    }
    expect(seen[0].messages[0].content[1].text).toContain("THE VERSION JOB");
    expect(seen[0].messages[0].content[1].text).toContain("about 30 words");
    expect(seen[1].messages[0].content[1].text).toContain("THE VERSION EDIT JOB");
    expect(seen[2].messages[0].content[1].text).toContain("THE VERSION CHECK JOB");
    const req = requestOf(seen[0]);
    expect(req.system).toBe(VERSION_SYSTEM);
    expect(req.tools.map((t: any) => t.name)).toEqual(["tell_version", "report_problems"]);
    expect(req.tool_choice).toEqual({ type: "any" });
    expect(Object.keys(TELL_VERSION.input_schema.properties)).toEqual(["concept", "blocks"]);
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
    expect(seen[0].messages[0].content[0].text).not.toContain("Confucius");
  });
  it("never clean: at most six calls, a REWRITE only when its CHECK can follow, and the cut takes what is still sure", async () => {
    const { caller, steps } = recorder(sure);
    const r: any = await T.tellVersion(input(30), { call: caller, log: quiet });
    expect(steps()).toEqual(["write", "edit", "check 1", "rewrite 1", "check 2"]);
    expect(r.ok).toBe(true);
    expect(r.told.calls).toBe(5);
    let n = 0;
    const bad = recorder((q: any) => (q.stubTool === "tell_version" && n++ === 0 ? { ok: true, content: [{ type: "text", text: "no" }], stop: "end_turn", measure: { label: q.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "end_turn" } } : sure(q)));
    await T.tellVersion(input(30), { call: bad.caller, log: quiet });
    expect(bad.steps()).toEqual(["write", "write again", "edit", "check 1", "rewrite 1", "check 2"]);
    expect(bad.seen.length).toBeLessThanOrEqual(6);
  });
  it("the day's ceiling, a model failure, a CHECK that never answers: no version, each with its why", async () => {
    const ceiling = recorder(() => ({ ok: false, why: "ceiling" }));
    expect(await T.tellVersion(input(30), { call: ceiling.caller, log: quiet })).toMatchObject({ ok: false, why: "ceiling" });
    const down = recorder(() => ({ ok: false, why: "down" }));
    expect(await T.tellVersion(input(30), { call: down.caller, log: quiet })).toMatchObject({ ok: false, why: "down" });
    const silent = recorder((q: any) => (q.stubTool === "report_problems" ? { ok: true, content: [], stop: "end_turn", measure: { label: q.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "end_turn" } } : null));
    expect(await T.tellVersion(input(30), { call: silent.caller, log: quiet })).toMatchObject({ ok: false, why: "check" });
  });
});

// ── on the made-up trip, through the routes ──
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
    expect(Object.keys(v.sections).sort()).toEqual(["base", "blocks", "concept", "told", "words"]);
    expect(v.sections.base).toEqual({ versionId: longV.id, through: "2026-12-21", background: 1 });
    expect(v.sections.words).toBe(T.countWords(v.sections.blocks.filter((b: any) => b.type === "para").flatMap((b: any) => b.sents.map((s: any) => s.t)).join(" ")));
    expect(v.sections.told.calls).toBe(3);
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
    expect(JSON.stringify(await versionOf(first))).toContain("nineteenth century");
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
    expect(json).not.toMatch(/"S\d+\.\d+"|"P\d+"|concept/);
    expect(JSON.stringify(await list(SID))).not.toMatch(/"S\d+\.\d+"|concept/);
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
