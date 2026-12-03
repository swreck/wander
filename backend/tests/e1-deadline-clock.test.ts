/**
 * E1 (Dec 2 2026), Scout's side: a deadline is on its own row's clock, and an opening is not a last chance.
 * B1 a hotel's free cancellation on the hotel's clock, said again on the asker's own. B2 a Japan-clock row on a Cambodia day.
 * B3 an opening: not open yet, open now, the asker on Japan's clock, never "last chance". B4 a row with no time: the end of
 * that day on its own clock. The expected words are typed from the design (trip-data/december-plan/e1-design.md); every
 * ISO date in Scout's context carries its weekday ("2026-12-14 (Mon)"), which the design's sentences leave out.
 * Invented hotel and train names; Ken, Larisa, Andy and Julie only. No model call, no network (fetch is stubbed).
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-e1-deadline";
const { buildGuideContextParts } = await import("../src/services/guide/scoutContext.js");
const prisma = new PrismaClient();

const TRIP = "E1 Deadline Clock Test Trip";
const VN = "Asia/Ho_Chi_Minh", KH = "Asia/Phnom_Penh", JP = "Asia/Tokyo", CA = "America/Los_Angeles";
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);
let tripId = "";

const HANOI = "Free cancellation ends · Made Up Hanoi Hotel";
const TOKYO_CLOCK = "Free cancellation ends · Made Up Tokyo Hotel";
const NO_TIME = "Free cancellation ends · Made Up Kyoto Inn";
const OPENING = "Book Made Up Express 9 · Town A → Town B";

async function clean() {
  const trips = await prisma.trip.findMany({ where: { name: TRIP }, select: { id: true } });
  const ids = trips.map((t) => t.id);
  await prisma.guideItem.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.guideSnapshot.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.day.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.city.deleteMany({ where: { tripId: { in: ids } } });
  await prisma.trip.deleteMany({ where: { id: { in: ids } } });
}

beforeAll(async () => {
  await clean();
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any) => {
    const d = String(input).match(/start_date=(\d{4}-\d{2}-\d{2})/)?.[1] || "2026-12-20";
    return new Response(JSON.stringify({ daily: { time: [d], temperature_2m_max: [80], temperature_2m_min: [70], precipitation_probability_max: [10], precipitation_sum: [0], weather_code: [1] } }), { status: 200, headers: { "content-type": "application/json" } });
  });
  const trip = await prisma.trip.create({ data: { name: TRIP, status: "active", startDate: at0("2026-12-14"), endDate: at0("2027-01-08"), timeZone: VN, datesKnown: true } });
  tripId = trip.id;
  const snap = await prisma.guideSnapshot.create({ data: { tripId, sourceName: "The plan", sourceKind: "wander_plan", contentHash: `e1-${Math.random()}`, status: "current", tabs: [] as any, importedBy: "test", importedAt: new Date("2026-12-01T12:00:00Z") } });
  const city = async (key: string, name: string, country: string, zone: string, n: number) =>
    (await prisma.city.create({ data: { tripId, name, country, timeZone: zone, sequenceOrder: n, planKey: key } })).id;
  const a = await city("town-a", "Town A", "Vietnam", VN, 0), b = await city("town-b", "Town B", "Cambodia", KH, 1), c = await city("town-c", "Town C", "Japan", JP, 2);
  for (const [date, cityId] of [["2026-12-14", a], ["2026-12-29", a], ["2026-12-30", b], ["2027-01-07", c]] as const) await prisma.day.create({ data: { tripId, cityId, date: at0(date), dayType: "free" } });
  const row = (n: number, r: Record<string, unknown>) => prisma.guideItem.create({ data: { tripId, snapshotId: snap.id, kind: "deadline", source: "Larisa's notes", sourceRef: `plan:e1-${n}`, sortOrder: n, ...(r as any) } });
  // a hotel's cancellation on the hotel's clock (Vietnam), on a day that is also Vietnam's
  await row(1, { date: at0("2026-12-14"), time: "18:00", timeZone: VN, title: HANOI, forWhom: "Ken & Larisa" });
  // a Japan-clock row on a Cambodia day
  await row(2, { date: at0("2026-12-30"), time: "23:59", timeZone: JP, title: TOKYO_CLOCK, forWhom: "Ken & Larisa" });
  // a Japan-clock row with no time, on a Vietnam day
  await row(3, { date: at0("2026-12-29"), timeZone: JP, title: NO_TIME, forWhom: "Andy & Julie", detail: 'The plan says "before Dec 30, Japan time".' });
  // an opening: opens Dec 7 at 10:00 on Japan's clock; the thing itself is on Jan 7
  await row(4, { date: at0("2027-01-07"), windowStart: "2026-12-07", windowStartTime: "10:00", timeZone: JP, title: OPENING, forWhom: "Ken & Larisa", detail: "Gran Class\nThe train is on Thu, Jan 7." });
});
afterAll(async () => {
  vi.restoreAllMocks();
  await clean();
  await prisma.$disconnect();
});

/** The one line of Scout's live context about a deadline, at a moment, for an asker on a clock */
async function lineAt(iso: string, phoneZone: string, title: string): Promise<string> {
  const { live } = await buildGuideContextParts(tripId, { phoneZone, now: new Date(iso) });
  const line = live.split("\n").find((l) => l.includes(title));
  expect(line, `no line for "${title}"`).toBeTruthy();
  return line!;
}

describe("B1 a hotel's cancellation is on the hotel's clock, said again on the asker's", () => {
  it("2026-12-03 12:00 PST, asker in California", async () => {
    const line = await lineAt("2026-12-03T20:00:00Z", CA, HANOI);
    expect(line).toContain("OPEN NOW — last chance 2026-12-14 (Mon) at 6:00 PM Vietnam time = Mon, Dec 14, 3:00 AM on the asker's own clock (California time) — say both");
  });
});

describe("B2 a 23:59 Japan-clock row on a Cambodia day", () => {
  it("says 11:59 PM Japan time", async () => {
    expect(await lineAt("2026-12-30T08:00:00Z", KH, TOKYO_CLOCK)).toContain("at 11:59 PM Japan time");
  });
  it("is PASSED at 2026-12-30 15:10 UTC (after 11:59 PM Japan, before midnight Cambodia)", async () => {
    expect(await lineAt("2026-12-30T15:10:00Z", KH, TOKYO_CLOCK)).toContain("PASSED");
  });
  it("is still open at 14:50 UTC", async () => {
    expect(await lineAt("2026-12-30T14:50:00Z", KH, TOKYO_CLOCK)).toContain("OPEN NOW");
  });
});

describe("B3 an opening is not a last chance", () => {
  const NOT_YET = "NOT OPEN YET — it opens 2026-12-07 (Mon) at 10:00 AM Japan time = Sun, Dec 6, 5:00 PM on the asker's own clock (California time) — say both; it is for 2027-01-07 (Thu); the plan gives no last day to do it, so never state one";
  const OPENED = "OPEN NOW — it opened 2026-12-07 (Mon) at 10:00 AM Japan time; it is for 2027-01-07 (Thu); the plan gives no last day to do it, so never state one";
  it("at 2026-12-06 16:59 PST: not open yet, word for word", async () => {
    const line = await lineAt("2026-12-07T00:59:00Z", CA, OPENING);
    expect(line).toContain(NOT_YET);
    expect(line).not.toMatch(/last chance/i);
  });
  it("at 17:01 PST: open now, word for word", async () => {
    const line = await lineAt("2026-12-07T01:01:00Z", CA, OPENING);
    expect(line).toContain(OPENED);
    expect(line).not.toMatch(/last chance/i);
  });
  it("an asker on Japan's clock has no \"= …\" part", async () => {
    const before = await lineAt("2026-12-06T23:00:00Z", JP, OPENING);
    expect(before).toContain("NOT OPEN YET — it opens 2026-12-07 (Mon) at 10:00 AM Japan time; it is for 2027-01-07 (Thu); the plan gives no last day to do it, so never state one");
    expect(before).not.toContain(" = ");
    expect(before).not.toMatch(/last chance/i);
  });
  it("after its day it is PASSED, and never a last chance", async () => {
    const line = await lineAt("2027-01-08T05:00:00Z", JP, OPENING);
    expect(line).toContain("PASSED");
    expect(line).not.toMatch(/last chance/i);
  });
});

describe("B4 a row with no time is the end of that day on its own clock", () => {
  it("2026-12-29 at 14:00 UTC (23:00 in Japan): open until the end of that day (Japan time)", async () => {
    const line = await lineAt("2026-12-29T14:00:00Z", VN, NO_TIME);
    expect(line).toContain("by the end of that day (Japan time)");
    expect(line).toContain("OPEN NOW");
  });
  it("is PASSED at 2026-12-29 15:01 UTC (00:01 in Japan)", async () => {
    expect(await lineAt("2026-12-29T15:01:00Z", VN, NO_TIME)).toContain("PASSED");
  });
});
