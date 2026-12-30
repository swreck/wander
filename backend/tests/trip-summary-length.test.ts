/**
 * Batch 260: a summary at any length, on the server (plan trip-data/december-plan/batch-260-notes.md, sections 2.1, 2.2,
 * 3.5 and 4). Scout puts his sentences in order of what to keep and writes no words; the order rides inside the version's
 * sections (no schema change); the server fills plain order for anything never ordered, so the phone never splits text
 * itself; Scout's read at a length gives exactly what the screen shows. Canned writer (SUMMARY_STUB=1: its order is the
 * longest sentence first, so it can be told from plain order), made-up notes; no model is called.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { seedExam, type Seeded } from "./fixtures/summary-exam.js";

process.env.JWT_SECRET = "test-secret-trip-summary-length";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { CEILINGS } = await import("../src/services/usage.js");
const W = await import("../src/services/tripSummaries/write.js");
const L = await import("../src/services/tripSummaries/length.js");
const V = await import("../src/services/tripSummaries/view.js");
const { executeTool } = await import("../src/routes/chat.js");
const phone = await import("../../frontend/src/lib/summaryLength.ts");
const prisma = new PrismaClient() as any;

const TAG = `tsl260-${Date.now()}`;
let ex: Seeded, ken: any, tok = "", sid = "";
const auth = () => ({ Authorization: `Bearer ${tok}` });
const until = async (id: string) => { for (const v of await prisma.tripSummaryVersion.findMany({ where: { summaryId: id } })) { await W.settled(v.id); await W.orderSettled(v.id); } };
const newest = (id: string) => prisma.tripSummaryVersion.findFirst({ where: { summaryId: id }, orderBy: { number: "desc" } });
const sec = (v: any, key: string) => (v.sections as any[]).find((x) => x.key === key);
const words = (s: any) => s.blocks.filter((b: any) => b.type === "words").map((b: any) => b.runs.map((r: any) => r.t).join("")).join("\n\n");
const LAKE = "We walked around the lake after dinner and the whole city seemed to be out on scooters.";

beforeAll(async () => {
  ken = await prisma.traveler.create({ data: { displayName: `${TAG}-Ken` } });
  tok = signToken({ code: ken.displayName, displayName: ken.displayName, travelerId: ken.id });
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.displayName });
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: ken?.id } });
  await prisma.$disconnect();
});

describe("a call refused by the day's ceiling: plain order, and the writing is still done", () => {
  it("the day's writing and its check pass, its order is refused: the day is done, in plain order", async () => {
    const was = Object.getOwnPropertyDescriptor(CEILINGS, "ai.summary")!;
    let asked = 0;
    // (this process's third ask of the day's allowance is refused: the write, the check, then the order)
    Object.defineProperty(CEILINGS, "ai.summary", { configurable: true, enumerable: true, get: () => (++asked >= 3 ? 0 : 1e9) });
    try {
      const m = W.inSpan(await W.loadAll(ex.tripId, ken.id), { spanKind: "day", spanCity: null, spanFrom: "2026-12-17", spanTo: "2026-12-17" });
      const r = await W.writeDay(m, "2026-12-17", false, { calls: 0, in: 0, out: 0, ms: 0 });
      expect(asked).toBe(3);
      expect(r.section.state).toBe("done");
      expect(r.section.ordered).toBe("plain");
      const ws = r.section.blocks.filter((b: any) => b.type === "words");
      expect(ws.every((b: any) => Array.isArray(b.sents) && b.sents.length > 0)).toBe(true);
      expect(L.textAt(r.section, 0)).toBe("The cooking class was cancelled because the teacher was sick so we went to the Temple of Literature instead.");
    } finally { Object.defineProperty(CEILINGS, "ai.summary", was); }
  });
  it("orderSentences with no allowance left: every section in plain order, no words changed", async () => {
    const was = CEILINGS["ai.summary"];
    CEILINGS["ai.summary"] = 0;
    try {
      const s = { key: "2026-12-16", day: "2026-12-16", heading: "Wed, Dec 16", from: null, planned: null, state: "done", noteIds: [], blocks: [{ type: "words", runs: [{ t: `First night. ${LAKE}`, his: true }], noteIds: [], from: null, to: null }] } as any;
      const [o] = await W.orderSentences([s], "Ken", "facts", { calls: 0, in: 0, out: 0, ms: 0 });
      expect(o.ordered).toBe("plain");
      expect(o.blocks[0].runs).toEqual(s.blocks[0].runs);
      expect(o.blocks[0].sents).toEqual([[0, 2], [13, 1]]);
    } finally { CEILINGS["ai.summary"] = was; }
  });
});

describe("Scout's order rides inside the version", () => {
  beforeAll(async () => {
    const r = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(auth()).send({ spanKind: "trip", kind: "facts" });
    sid = r.body.id;
    await until(sid);
  }, 60_000);

  it("each written day is ordered by Scout (the canned order: longest first); one sentence makes no call and stays plain", async () => {
    const v = await newest(sid);
    const d16 = sec(v, "2026-12-16");
    expect(d16.ordered).toBe("scout");
    expect(L.textAt(d16, 0)).toBe(LAKE);
    // (Dec 17 kept two sentences; Dec 19 has photos and no words; Dec 18's birthday is a paragraph of its own)
    expect(sec(v, "2026-12-17").ordered).toBe("scout");
    expect(sec(v, "2026-12-19").ordered).toBeUndefined();
    for (const s of v.sections as any[]) for (const b of s.blocks) if (b.type === "words") expect(L.sentencesOf({ blocks: [b] }).map((x: any) => x.text).join("")).toBe(b.runs.map((r: any) => r.t).join(""));
  });

  it("a version stored without sentences is read in plain order at once, ordered once in the background, and its words never change", async () => {
    const v1 = await newest(sid);
    const bare = (v1.sections as any[]).map((s) => ({ ...s, ordered: undefined, blocks: s.blocks.map((b: any) => (b.type === "words" ? { ...b, sents: undefined } : b)) }));
    const old = await prisma.tripSummaryVersion.create({ data: { summaryId: sid, number: v1.number + 1, status: "done", how: "edited", ask: "2026-12-16", sections: JSON.parse(JSON.stringify(bare)), leftOut: v1.leftOut, noteIds: v1.noteIds, photoIds: v1.photoIds } });
    const g = await request(app).get(`/api/trip-summaries/${sid}`).set(auth());
    expect(g.body.version.number).toBe(old.number);
    const d16 = g.body.version.sections.find((x: any) => x.key === "2026-12-16");
    expect(d16.ordered).toBe("plain");
    expect(d16.blocks.filter((b: any) => b.type === "words").every((b: any) => b.sents?.length)).toBe(true);
    expect(L.textAt(d16, 0)).toBe(LAKE);   // (plain: the first sentence of six words or more)
    expect(L.sentencesOf(d16)[0].text).toBe("First night. ");
    await W.orderSettled(old.id);
    const after = await prisma.tripSummaryVersion.findUnique({ where: { id: old.id } });
    expect(sec(after, "2026-12-16").ordered).toBe("scout");
    expect((after.sections as any[]).map(words)).toEqual(bare.map(words));
    const g2 = await request(app).get(`/api/trip-summaries/${sid}`).set(auth());
    expect(g2.body.version.sections.find((x: any) => x.key === "2026-12-16").ordered).toBe("scout");
  });

  it("an edited section is ordered again; the other sections keep theirs", async () => {
    const before = await newest(sid);
    const r = await request(app).patch(`/api/trip-summaries/${sid}/section`).set(auth()).send({ version: before.number, key: "2026-12-17", text: "Rain. The courtyards of the Temple of Literature were quiet and full of students." });
    expect(r.status).toBe(200);
    const v = await newest(sid);
    const d17 = sec(v, "2026-12-17");
    expect(d17.ordered).toBe("scout");
    expect(L.textAt(d17, 0)).toBe("The courtyards of the Temple of Literature were quiet and full of students.");
    expect(sec(v, "2026-12-16")).toEqual(sec(before, "2026-12-16"));
  });

  it("Write them in: the days copied keep their order exactly; only the day written again is ordered again", async () => {
    const base = await newest(sid);
    // (a made-up order of the copied day's own, so keeping it can be told from ordering it again)
    const d16 = sec(base, "2026-12-16");
    const n = L.sentencesOf(d16).length;
    const mine = L.withRanks(d16, Array.from({ length: n }, (_, k) => n - k), "scout");
    await prisma.tripSummaryVersion.update({ where: { id: base.id }, data: { sections: (base.sections as any[]).map((x) => (x.key === "2026-12-16" ? mine : x)) } });
    const note = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: ken.displayName, clientId: `${TAG}-late`, original: "Rain again. We ate pho by the bridge with the whole family at a long table.", text: "Rain again. We ate pho by the bridge with the whole family at a long table.", dayDate: "2026-12-21", city: "Hué" } });
    try {
      const r = await request(app).post(`/api/trip-summaries/${sid}/write-in`).set(auth());
      expect(r.status).toBe(201);
      await until(sid);
      const v = await newest(sid);
      expect(v.number).toBe(base.number + 1);
      expect(sec(v, "2026-12-16")).toEqual(mine);
      const d21 = sec(v, "2026-12-21");
      expect(d21.ordered).toBe("scout");
      expect(words(d21)).toContain("pho by the bridge with the whole family");
    } finally { await prisma.tripNote.delete({ where: { id: note.id } }); }
  });
});

describe("Scout's read at a length: exactly what the screen and Send show", () => {
  it("line, short, whole and notes each give the function's sentences, the same as the phone's", async () => {
    await until(sid);
    const as = { code: ken.displayName, displayName: ken.displayName, travelerId: ken.id };
    const g = await request(app).get(`/api/trip-summaries/${sid}`).set(auth());
    const view = g.body;
    for (const [length, v] of [["line", 0], ["short", 100], ["whole", 200], ["notes", 300]] as const) {
      const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read", length }, as);
      expect(r.result.length).toBe(length);
      // (the server's own function, from the version's sections)
      const want = (view.version.sections as any[]).map((s) => ({ heading: s.heading, words: v < 250 ? L.textAt(s, v) : phone.sectionWordsAt(s, view, v, new Set()) })).filter((x) => x.words);
      expect(r.result.sections, length).toEqual(want);
      // (the phone's Send, word for word, at the same length)
      const sent = phone.shareText(view, v).text;
      for (const x of r.result.sections) expect(sent, length).toContain(`${x.heading}\n${x.words}`);
    }
    const line: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read", length: "line" }, as);
    // (Dec 16 kept the made-up order the write-in test gave it, last sentence first)
    expect(line.result.sections.find((x: any) => x.heading.startsWith("Wed, Dec 16")).words).toBe("The bun cha was 60,000 dong and better than anything at home.");
    const notes: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read", length: "notes" }, as);
    const d16 = notes.result.sections.find((x: any) => x.heading.startsWith("Wed, Dec 16")).words;
    expect(d16).toContain("Room 412. Door code 7731#.");
    expect(d16).toContain("The bun cha was 60,000 dong");
    expect(JSON.stringify(notes.result.sections)).not.toContain("1,969 islands");
    // (the fix round: each note carries the time it was written, and the far end reads them by the clock, the left-out
    // details among them; Room 412 was written before the evening's note)
    expect(view.notes.length).toBeGreaterThan(0);
    expect(view.notes.every((n: any) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(n.at))).toBe(true);
    const d16Notes = (view.notes as any[]).filter((n) => n.day === "2026-12-16" && n.source !== "scout-answer").sort((a, b) => a.at.localeCompare(b.at)).map((n) => n.words.trim());
    expect(d16).toBe(d16Notes.filter((w) => d16.includes(w)).join("\n\n"));
    // (no length, or one it does not know: whole)
    const plain: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read" }, as);
    expect(plain.result.length).toBe("whole");
    const odd: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read", length: "tiny" }, as);
    expect(odd.result.length).toBe("whole");
  });
  it("the tool offers the four lengths, and the plan's rule says to read at that length and never shorten it itself", async () => {
    const { TRIP_SUMMARY, PLAN_BLOCK } = await import("../src/services/planTrip.js");
    expect((TRIP_SUMMARY.input_schema.properties as any).length.enum).toEqual(["line", "short", "whole", "notes"]);
    expect(PLAN_BLOCK.replace(/\n  /g, " ")).toContain("Never write the summary in the chat. Asked for a short version or a line a day, read it with that length. Never shorten or reword a summary yourself.");
    expect(V.LENGTHS).toEqual({ line: 0, short: 100, whole: 200, notes: 300 });
  });
});
