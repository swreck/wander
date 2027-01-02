/**
 * Batch 264: Scout's trip_summary is now Scout's story of your trip (plan batch-264-notes.md, section 2.9; chat parity:
 * the page's button and Scout both start a telling, and Scout can read a told stretch to answer from). The tool keeps
 * its name and its place (after get_my_notes, with with_no_signal right after it), never in the shared array Japan's
 * Scout is sent (scout-japan-unchanged.test.ts holds its hashes) and never in what someone following from home may run.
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
const { settled, NOTHING_WORDS } = await import("../src/services/tripSummaries/story/runs.js");
const prisma = new PrismaClient() as any;

const TAG = `tss264-${Date.now()}`;
let ex: Seeded, ken: any, home: any, quinn: any;
const as = (t: any) => ({ code: t.displayName, displayName: t.displayName, travelerId: t.id });
const until = async (id: string) => { for (const v of await prisma.tripSummaryVersion.findMany({ where: { summaryId: id } })) await settled(v.id); };

beforeAll(async () => {
  ken = await prisma.traveler.create({ data: { displayName: `${TAG}-Ken` } });
  home = await prisma.traveler.create({ data: { displayName: `${TAG}-Home` } });
  quinn = await prisma.traveler.create({ data: { displayName: `${TAG}-Quinn` } });
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.displayName });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: home.id, role: "follower", followsTravelerId: ken.id } });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: quinn.id, role: "traveler" } });
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: { in: [ken?.id, home?.id, quinn?.id].filter(Boolean) } } });
  await prisma.$disconnect();
});

describe("the tool, where it is sent", () => {
  it("a plan trip is sent trip_summary right after get_my_notes, and with_no_signal right after it; Japan's list and a follower's never hold it", () => {
    const names = (planTools(scoutTools as any[]) as any[]).map((t) => t.name);
    expect(names.filter((n) => n === "trip_summary")).toHaveLength(1);
    expect(names[names.indexOf("get_my_notes") + 1]).toBe("trip_summary");
    expect(names[names.indexOf("trip_summary") + 1]).toBe("with_no_signal");
    expect((scoutTools as any[]).map((t) => t.name)).not.toContain("trip_summary");
    expect(FOLLOWER_TOOLS.has("trip_summary")).toBe(false);
    expect(TRIP_SUMMARY.input_schema.required).toEqual(["tripId", "do"]);
    // (Batch 267: a version in the words asked, and the list of versions)
    expect(TRIP_SUMMARY.input_schema.properties.do.enum).toEqual(["write", "read", "version", "versions"]);
    expect(Object.keys(TRIP_SUMMARY.input_schema.properties)).toEqual(["tripId", "do", "day", "words", "voice", "background"]);
  });
  it("its words and the plan's rule speak of the story: no summary of their own words, no length, no PDF", () => {
    const one = PLAN_BLOCK.replace(/\n  /g, " ");
    const rule = one.slice(one.indexOf("- Asked to tell, write up or summarize"), one.indexOf("- No signal."));
    expect(rule.length).toBeGreaterThan(100);
    expect(rule).toContain('("tell the story of my trip so far", "summarize my trip so far", "write up our days in Hué"): trip_summary.');
    expect(rule).toContain('The story tells each finished day from the plan, their notes and their photos, and is kept under Notes as "Scout\'s story of your trip".');
    expect(rule).toContain("Say in one or two sentences what was started and that the button under the answer opens it. Telling takes a few minutes. Today is told once it is over. Never write the story in the chat.");
    for (const t of [TRIP_SUMMARY.description, rule]) {
      expect(t).not.toMatch(/own words|their own notes|\bPDF\b|a line a day|\blength\b|make my summary/i);
    }
  });
});

describe("write and read", () => {
  let id = "";
  it("\"tell the story of my trip so far\": started, and the button opens the story", async () => {
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(ken));
    expect(r.result.started).toBe(true);
    expect(r.result.say).toContain("Never write the story here.");
    expect(r.result.say).toContain("from the plan, their notes and their photos, which takes a few minutes");
    expect(r.navigate).toMatchObject({ label: "Scout's story of your trip", go: false });
    expect(r.navigate.path).toMatch(/^\/summaries\/[a-z0-9]+$/);
    id = r.navigate.path.split("/").pop();
    const s = await prisma.tripSummary.findUnique({ where: { id } });
    expect([s.travelerId, s.kind]).toEqual([ken.id, "story"]);
    await until(id);
  });
  it("asked again with nothing new: nothing is told again; today is told once it is over", async () => {
    // (no wait: an ask during a run is that run; an ask after it ended is judged afresh, never by a clock: runs.ts)
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(ken));
    expect(r.result.started).toBe(false);
    expect(r.result.toldThrough).toBe("2026-12-21");
    expect(r.result.say).toContain("Scout has told every finished day so far, today is told once it is over");
    expect(r.navigate.path).toBe(`/summaries/${id}`);
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: id } })).toBe(1);
  });
  it("with a note changed since: says so, and where the story's button brings it in", async () => {
    await prisma.tripNote.update({ where: { id: ex.note.n6 }, data: { text: "Kayaked into a cave. We tipped over at its mouth." } });
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(ken));
    expect(r.result.started).toBe(false);
    expect(r.result.say).toContain("their notes or photos from some of those days have changed since Scout told them");
    expect(r.result.say).toContain("\"Tell these days again\"");
  });
  it("read: one told stretch's words, the one holding the day asked; a day not told is said to be so", async () => {
    const r: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read", day: "2026-12-17" }, as(ken));
    expect([r.result.heading, r.result.dates]).toEqual(["Hanoi and Ha Long Bay", "Wednesday Dec 16 to Saturday Dec 19"]);
    expect(r.result.words).toContain("Thursday, Dec 17 · Hanoi");
    expect(r.result.words).toContain("spent Thursday in Hanoi");   // (the canned teller, in the third person: Batch 265)
    expect(r.result.say).toContain("Never paste the whole story into the chat");
    const last: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read" }, as(ken));
    expect(last.result.heading).toBe("Hanoi and Hué");
    const not: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read", day: "2026-12-30" }, as(ken));
    expect(not.result.notTold).toBe("2026-12-30");
    expect(not.result.words).toBeUndefined();
  });
  it("a person with nothing to tell from starts nothing, in plain words; someone following from home is refused", async () => {
    const none: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(quinn));
    expect(none.result.error).toBe(`${NOTHING_WORDS} Nothing was started: say so in their words.`);
    expect(await prisma.tripSummary.count({ where: { travelerId: quinn.id } })).toBe(0);
    const read: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "read" }, as(quinn));
    expect(read.result.error).toContain("no story of this trip yet");
    const f: any = await executeTool("trip_summary", { tripId: ex.tripId, do: "write" }, as(home));
    expect(f.result.error).toContain("following the trip from home");
    expect(await prisma.tripSummary.count({ where: { travelerId: home.id } })).toBe(0);
  });
});
