/**
 * Batch 259: Scout's trip_summary (plan section 3.6 D; chat parity: writing, changing and reading a summary each have
 * the tool). A plan trip's tool only, after get_my_notes, never in the shared array Japan's Scout is sent
 * (scout-japan-unchanged.test.ts holds its hashes) and never in what someone following from home may run. It starts the
 * writing or the change and answers with the button to /summaries/:id; read answers with a finished summary's words.
 * Canned writer (SUMMARY_STUB=1), made-up notes; no model is called.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import { seedExam, type Seeded } from "./fixtures/summary-exam.js";

process.env.JWT_SECRET = "test-secret-trip-summary-scout";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { executeTool, scoutTools } = await import("../src/routes/chat.js");
const { planTools, TRIP_SUMMARY, PLAN_BLOCK } = await import("../src/services/planTrip.js");
const { FOLLOWER_TOOLS } = await import("../src/services/follower.js");
const { settled } = await import("../src/services/tripSummaries/write.js");
const prisma = new PrismaClient() as any;

const TAG = `tss259-${Date.now()}`;
let ex: Seeded, ken: any, home: any;
const as = (t: any) => ({ code: t.displayName, displayName: t.displayName, travelerId: t.id });
const until = async (id: string) => { for (const v of await prisma.tripSummaryVersion.findMany({ where: { summaryId: id } })) await settled(v.id); };

beforeAll(async () => {
  ken = await prisma.traveler.create({ data: { displayName: `${TAG}-Ken` } });
  home = await prisma.traveler.create({ data: { displayName: `${TAG}-Home` } });
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.displayName });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: home.id, role: "follower", followsTravelerId: ken.id } });
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: { in: [ken?.id, home?.id].filter(Boolean) } } });
  await prisma.$disconnect();
});

describe("the tool, where it is sent", () => {
  it("a plan trip is sent trip_summary right after get_my_notes; Japan's shared list and a follower's never hold it", () => {
    const names = (planTools(scoutTools as any[]) as any[]).map((t) => t.name);
    expect(names.filter((n) => n === "trip_summary")).toHaveLength(1);
    expect(names[names.indexOf("get_my_notes") + 1]).toBe("trip_summary");
    expect((scoutTools as any[]).map((t) => t.name)).not.toContain("trip_summary");
    expect(FOLLOWER_TOOLS.has("trip_summary")).toBe(false);
    expect(TRIP_SUMMARY.input_schema.required).toEqual(["tripId", "do"]);
  });
  it("the plan's rule: the tool, one or two sentences, never the summary in the chat", () => {
    const one = PLAN_BLOCK.replace(/\n  /g, " ");
    expect(one).toContain('("summarize my trip so far", "write up Hué as a short letter to my kids", "make my summary shorter"): trip_summary.');
    expect(one).toContain("Say in one or two sentences what was started and that the button under the answer opens it. Never write the summary in the chat.");
  });
});

describe("write, change, read", () => {
  let id = "";
  it("\"summarize my trip so far\": started, and the button opens /summaries/:id", async () => {
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(ken));
    expect(r.result.started).toBe(true);
    expect(r.result.say).toContain("Never write the summary here.");
    expect(r.navigate.path).toMatch(/^\/summaries\/[a-z0-9]+$/);
    expect(r.navigate.go).toBe(false);
    id = r.navigate.path.split("/").pop();
    const s = await prisma.tripSummary.findUnique({ where: { id } });
    expect([s.travelerId, s.spanKind, s.kind]).toEqual([ken.id, "trip", "facts"]);
    await until(id);
    // (a second ask inside two seconds is the same ask, a double tap: start.ts. Asked again after that, it is open to read)
    await new Promise((ok) => setTimeout(ok, 2100));
    const again: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(ken));
    expect(again.result.alreadyWritten).toBe(true);
    expect(again.navigate.path).toBe(`/summaries/${id}`);
  });
  it("\"write up Hue as a short letter to my kids\": the city as the plan spells it, their own words kept", async () => {
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write", days: "city", city: "Hue", kind: "own", ownWords: "a short letter to my kids" }, as(ken));
    expect(r.result.started).toBe(true);
    const s = await prisma.tripSummary.findUnique({ where: { id: r.navigate.path.split("/").pop() } });
    expect([s.spanKind, s.spanCity, s.kind, s.ownWords]).toEqual(["city", "Hué", "own", "a short letter to my kids"]);
    await until(s.id);
  });
  it("\"make it shorter\": a change to the newest summary, the earlier kept", async () => {
    await prisma.tripSummary.update({ where: { id }, data: { openedAt: new Date() } });
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "change", ask: "shorter" }, as(ken));
    expect(r.result.changing).toBe(true);
    expect(r.navigate.path).toBe(`/summaries/${id}`);
    await until(id);
    const vs = await prisma.tripSummaryVersion.findMany({ where: { summaryId: id }, orderBy: { number: "asc" } });
    expect(vs.map((v: any) => [v.number, v.how, v.status])).toEqual([[1, "first", "done"], [2, "asked", "done"]]);
  });
  it("read: a finished summary's words, for Scout to answer from", async () => {
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read" }, as(ken));
    expect(r.result.sections.length).toBeGreaterThan(0);
    expect(r.result.sections.map((x: any) => x.words).join(" ")).toContain("Temple of Literature");
    expect(r.result.say).toContain("Never paste the whole summary");
  });
  it("asked again later in the trip, with a note written since: what was added is said, and the line that writes it in", async () => {
    const n = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: "Ken", clientId: `${ex.tripId}-later`, original: "A second coffee by the lake.", text: "A second coffee by the lake.", dayDate: "2026-12-17" } });
    try {
      await new Promise((ok) => setTimeout(ok, 2100));
      const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(ken));
      expect(r.result.alreadyWritten).toBe(true);
      expect(r.result.addedSince).toEqual({ notes: 1, photos: 0 });
      expect(r.result.say).toContain("they have added 1 note since it was written");
      expect(r.result.say).toContain("\"Write them in\" at its top adds them.");
      expect(r.result.say).toContain("Never write the summary here.");
      expect(r.navigate.path).toBe(`/summaries/${id}`);
    } finally { await prisma.tripNote.delete({ where: { id: n.id } }); }
  });
  it("days with nothing in them start nothing, in plain words; someone following from home is refused", async () => {
    const none: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write", days: "day", from: "2026-12-20" }, as(ken));
    expect(none.result.error).toContain("You have none in these days.");
    const f: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(home));
    expect(f.result.error).toBeTruthy();
    expect(await prisma.tripSummary.count({ where: { travelerId: home.id } })).toBe(0);
  });
});
