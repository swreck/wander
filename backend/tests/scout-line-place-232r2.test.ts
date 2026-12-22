/**
 * Batch 232r PART TWO, after reader 19 (clause 2a, an honesty blocker). F2 had handed Scout a plan line's photo place
 * as "[the plan's place for this line: …]" wherever the line had no place of its own. The lead checked all 19 photo
 * places against their lines: they were chosen for pictures, not as where a line happens ("Dinner in Hoi An" would hand
 * Scout "Hoi An Ancient Town", the 19-mile ride "Perfume River, Hué", the Trúc Bach walk the temple it ends at).
 * Fixed means (the lead's ruling): Scout is handed no photo place (the plan tool's "never Scout", plan-lib.mts, is true
 * again): a line with no place of its own and a photo place hands Scout no place; a line with a place of its own still
 * reads "at {place}". A Guide trip is untouched (scout-japan-unchanged's hashes).
 * Read from this Mac's local copy of the trips (tests/local-db.ts), read only. B232Q_BSRC points at the commit before.
 */
import { describe, it, expect, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";

const BSRC = process.env.B232Q_BSRC || new URL("../src", import.meta.url).pathname;
const { buildGuideContextParts } = await import(`${BSRC}/services/guide/scoutContext.ts`);
const { planPhotoPlacesOf } = await import(`${BSRC}/services/planTrip.ts`);
const prisma = new PrismaClient();
afterAll(() => prisma.$disconnect());

/** Everything Scout is handed for the December plan at 9:00 AM on Thu Dec 24, with the plan's photo places and lines */
async function handed() {
  const one = await prisma.guideItem.findFirst({ where: { title: "Tầm Vị" }, select: { tripId: true } });
  expect(one, "the December plan's Tầm Vị line is in this copy").toBeTruthy();
  const tripId = one!.tripId;
  const parts = await buildGuideContextParts(tripId, { phoneZone: "Asia/Ho_Chi_Minh", now: new Date("2026-12-24T02:00:00Z") });
  const all: string[] = [...parts.stableLines, ...parts.liveLines].map((l: any) => l.text as string);
  const cfg = await prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } });
  const photo: Record<string, string> = planPhotoPlacesOf(cfg?.tabMappings);
  const copy = await prisma.guideSnapshot.findFirst({ where: { tripId, status: "current" }, orderBy: { importedAt: "desc" }, select: { id: true } });
  const items = await prisma.guideItem.findMany({ where: { snapshotId: copy!.id }, select: { title: true, time: true, place: true, sourceRef: true, kind: true, detail: true } });
  return { all, photo, items };
}

describe("Scout is handed no photo place", () => {
  it("no line Scout is handed carries a photo place as the plan's place", async () => {
    const { all } = await handed();
    expect(all.filter((t) => t.includes("the plan's place for this line"))).toEqual([]);
  });
  it("a line with no place of its own and a photo place: Scout's line for it names no place", async () => {
    const { all, photo, items } = await handed();
    const placeless = items.filter((i) => !i.place && i.sourceRef && photo[i.sourceRef]);
    expect(placeless.length, "the plan has lines with a photo place and no place of their own").toBeGreaterThan(5);
    let read = 0;
    for (const i of placeless) {
      const said = all.filter((t) => t.includes(`${i.kind}: ${i.title}`) && (!i.time || t.includes(i.time)));
      if (!said.length) continue;
      read++;
      for (const said1 of said) {
        // (as a place handed for the line: "at …" or a bracket; the line's own words may name the same town, and so may the
        // plan's own note under it, which Scout is handed whole: Dec 31's "Sunrise at Angkor Wat, then the ride", the app's
        // words since Dec 22 2026. The note is taken out before the check: Batch 243, the suite found it failing on 7676cbc)
        const t = (i.detail || "").split("\n").map((x) => x.trim()).filter(Boolean).reduce((acc, x) => acc.split(x).join(""), said1);
        expect(t, `${i.title} ${i.time ?? ""}`).not.toContain(`at ${photo[i.sourceRef!]}`);
        expect(t, `${i.title} ${i.time ?? ""}`).not.toContain(`: ${photo[i.sourceRef!]}]`);
      }
    }
    expect(read, "Scout's lines for most of them were found").toBeGreaterThan(placeless.length / 2);
  });
  it("Tầm Vị at 1:00 PM on Dec 24: no place handed, until the plan gives the line one of its own", async () => {
    const { all, items } = await handed();
    const line = items.find((i) => i.title === "Tầm Vị");
    const t = all.find((x) => /13:00 tour: Tầm Vị/.test(x));
    expect(t).toBeTruthy();
    if (line!.place) expect(t).toContain(`at ${line!.place}`);
    else expect(t).not.toContain("4B Yen The Street");
  });
  it("a line with a place of its own still reads \"at {place}\"", async () => {
    const { all, items } = await handed();
    const placed = items.filter((i) => i.place && i.time && !["checkin", "checkout"].includes(i.kind));
    expect(placed.length).toBeGreaterThan(0);
    const said = placed.filter((i) => all.some((t) => t.includes(`${i.kind}: `) && t.includes(i.title) && t.includes(`at ${i.place}`)));
    expect(said.length, "Scout's lines name their own places").toBeGreaterThan(placed.length / 2);
  });
});
