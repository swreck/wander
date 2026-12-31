/**
 * Batch 260's order of sentences, kept for the story (the plan amendment of Jan 1 2027, batch-264-notes.md): Scout puts a
 * section's sentences in order of what to keep and writes no words; a call refused or failed leaves plain order; the
 * order rides inside a version's sections, saved only where the words are unchanged. The tests of the old writer, its
 * routes and its read at a length went with that writer in Batch 264; the story's own length tests come with plan 2.14.
 * Canned order (SUMMARY_STUB=1: the longest sentence first, so it can be told from plain order), made-up words; no
 * model is called.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { seedExam, type Seeded } from "./fixtures/summary-exam.js";

process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { CEILINGS } = await import("../src/services/usage.js");
const O = await import("../src/services/tripSummaries/order.js");
const L = await import("../src/services/tripSummaries/length.js");
const prisma = new PrismaClient() as any;

const TAG = `tsl264-${Date.now()}`;
let ex: Seeded, pat: any;
const LAKE = "We walked around the lake after dinner and the whole city seemed to be out on scooters.";
const section = (key: string, text: string) => ({ key, day: key, heading: key, from: null, planned: null, state: "done", noteIds: [], blocks: [{ type: "words", runs: [{ t: text, his: true }], noteIds: [], from: null, to: null }] }) as any;
const used = () => ({ calls: 0, in: 0, out: 0, ms: 0 });

beforeAll(async () => {
  pat = await prisma.traveler.create({ data: { displayName: `${TAG}-Pat` } });
  ex = await seedExam(prisma, { tag: TAG, travelerId: pat.id, authorName: pat.displayName });
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: pat?.id } });
  await prisma.$disconnect();
});

describe("Scout's order of sentences", () => {
  it("with no allowance left: every section in plain order, no words changed", async () => {
    const was = CEILINGS["ai.summary"];
    CEILINGS["ai.summary"] = 0;
    try {
      const s = section("2026-12-16", `First night. ${LAKE}`);
      const [o] = await O.orderSentences([s], "Pat", "story", used());
      expect(o.ordered).toBe("plain");
      expect((o.blocks[0] as any).runs).toEqual(s.blocks[0].runs);
      expect((o.blocks[0] as any).sents).toEqual([[0, 2], [13, 1]]);
    } finally { CEILINGS["ai.summary"] = was; }
  });
  it("the canned order: the longest sentence first; a section of one sentence makes no call and stays plain", async () => {
    const u = used();
    const [two, one] = await O.orderSentences([section("2026-12-16", `First night. ${LAKE} Bed early.`), section("2026-12-17", "Rain.")], "Pat", "story", u);
    expect(two.ordered).toBe("scout");
    expect(L.textAt(two, 0)).toBe(LAKE);
    expect(one.ordered).toBe("plain");
    expect(O.needsOrder(one)).toBe(false);
    expect(O.needsOrder(section("x", "One. Two."))).toBe(true);
  });
  it("in the background: a version stored without order is ordered once, and its words never change", async () => {
    const summary = await prisma.tripSummary.create({ data: { tripId: ex.tripId, travelerId: pat.id, kind: "facts", spanKind: "trip", spanFrom: "2026-12-16", spanTo: "2026-12-16" } });
    const bare = [section("2026-12-16", `First night. ${LAKE}`)];
    const v = await prisma.tripSummaryVersion.create({ data: { summaryId: summary.id, number: 1, status: "done", how: "first", sections: bare, leftOut: [], noteIds: [], photoIds: [] } });
    O.orderLater(v.id, bare, "Pat", "story");
    await O.orderSettled(v.id);
    const after = await prisma.tripSummaryVersion.findUnique({ where: { id: v.id } });
    expect(after.sections[0].ordered).toBe("scout");
    expect(after.sections[0].blocks[0].runs).toEqual(bare[0].blocks[0].runs);
    expect(L.textAt(after.sections[0], 0)).toBe(LAKE);
  });
});
