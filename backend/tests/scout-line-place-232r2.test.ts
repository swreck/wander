/**
 * Batch 232r PART TWO, F2 (finding 29). Met: Scout told Ken the plan gives no place for Tầm Vị at 1:00 PM on Thu Dec 24;
 * the plan names one for that line ("Tầm Vị, 4B Yen The Street, Ba Dinh, Hanoi"), kept for the line's photo
 * (tabMappings.planExtras.photoPlaces). What Scout was handed for the line had no place. Fixed means: the line Scout is
 * handed carries the plan's place for it, labelled as the plan's place for that line; a line with a place of its own
 * keeps it as before; a Guide trip is untouched (scout-japan-unchanged's hashes).
 * Read from this Mac's local copy of the trips (tests/local-db.ts), read only. B232Q_BSRC points at the commit before.
 */
import { describe, it, expect, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";

const BSRC = process.env.B232Q_BSRC || new URL("../src", import.meta.url).pathname;
const { buildGuideContextParts } = await import(`${BSRC}/services/guide/scoutContext.ts`);
const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

describe("Scout is handed the plan's place for a line", () => {
  it("Tầm Vị at 1:00 PM on Dec 24: the plan's place, labelled as the plan's", async () => {
    const line = await prisma.guideItem.findFirst({ where: { title: "Tầm Vị" }, select: { tripId: true } });
    expect(line, "the December plan's Tầm Vị line is in this copy").toBeTruthy();
    const parts = await buildGuideContextParts(line!.tripId, { phoneZone: "Asia/Ho_Chi_Minh", now: new Date("2026-12-24T02:00:00Z") });
    const all = [...parts.stableLines, ...parts.liveLines].map((l: any) => l.text as string);
    const it = all.find((t) => /13:00 tour: Tầm Vị/.test(t));
    expect(it).toBeTruthy();
    expect(it).toContain("[the plan's place for this line: Tầm Vị, 4B Yen The Street, Ba Dinh, Hanoi]");
  });
  it("the plan's other named places reach Scout too, each said once on its line", async () => {
    const line = await prisma.guideItem.findFirst({ where: { title: "Tầm Vị" }, select: { tripId: true } });
    const parts = await buildGuideContextParts(line!.tripId, { phoneZone: "Asia/Ho_Chi_Minh", now: new Date("2026-12-24T02:00:00Z") });
    const all = [...parts.stableLines, ...parts.liveLines].map((l: any) => l.text as string);
    const said = all.filter((t) => t.includes("[the plan's place for this line: "));
    expect(said.length).toBeGreaterThan(5);
    for (const t of said) expect(t.split("[the plan's place for this line: ").length).toBe(2);
  });
});
