/**
 * Beauty 2, part C (Dec 1 2026): the plan names a place for a line's photo. The plan tool keeps `photoPlaces` (the line's
 * sourceRef → search words) in the trip's config, beside the ideas and facts; the items route adds `photoPlace` to those
 * lines on a plan trip only. Scout reads the ideas and facts and nothing else, so `planExtrasOf` is unchanged by it.
 * Invented trips, people and lines only; no network, no model.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-plan-photo-places";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { planPhotoPlacesOf, planExtrasOf, withPhotoPlaces } = await import("../src/services/planTrip.js");
const prisma = new PrismaClient();

const TAG = `PHOTOPL${Date.now()}`;
const PERSON = `${TAG} Pat`;
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);

describe("planPhotoPlacesOf", () => {
  it("keeps text keys with words, trimmed", () => {
    expect(planPhotoPlacesOf({ planExtras: { photoPlaces: { "plan:a": "Place A", "plan:b": "  Place B, City  " } } })).toEqual({ "plan:a": "Place A", "plan:b": "Place B, City" });
  });
  it("drops empty and non-text values", () => {
    expect(planPhotoPlacesOf({ planExtras: { photoPlaces: { a: "", b: "   ", c: 4, d: null, e: ["x"], f: { g: "h" }, ok: "Place" } } })).toEqual({ ok: "Place" });
  });
  it("reads anything else as nothing", () => {
    for (const x of [null, undefined, 7, "x", [], {}, { planExtras: null }, { planExtras: {} }, { planExtras: { photoPlaces: null } }, { planExtras: { photoPlaces: "a" } }, { planExtras: { photoPlaces: ["a"] } }, { planExtras: [] }])
      expect(planPhotoPlacesOf(x)).toEqual({});
  });
});

describe("planExtrasOf is unchanged", () => {
  it("returns exactly ideas and facts, with no photoPlaces key", () => {
    const r = planExtrasOf({ planExtras: { photoPlaces: { a: "b" }, facts: [{ text: " x " }], ideas: [{ city: "City A", items: ["One", " ", 3] }] } });
    expect(Object.keys(r).sort()).toEqual(["facts", "ideas"]);
    expect(r).toEqual({ ideas: [{ city: "City A", items: ["One"], from: null, note: null }], facts: [{ text: "x", from: null }] });
    expect(planExtrasOf({ planExtras: { photoPlaces: { a: "b" } } })).toEqual({ ideas: [], facts: [] });
  });
});

describe("withPhotoPlaces", () => {
  it("adds the key to the named lines only, and returns the same rows when there are none", () => {
    const rows = [{ sourceRef: "plan:a", title: "A" }, { sourceRef: "plan:b", title: "B" }];
    expect(withPhotoPlaces(rows, { planExtras: { photoPlaces: { "plan:a": "Place A" } } })).toEqual([{ sourceRef: "plan:a", title: "A", photoPlace: "Place A" }, { sourceRef: "plan:b", title: "B" }]);
    expect(withPhotoPlaces(rows, { planExtras: { photoPlaces: {} } })).toBe(rows);
    expect("photoPlace" in withPhotoPlaces(rows, { planExtras: { photoPlaces: { "plan:a": "Place A" } } })[1]).toBe(false);
  });
});

describe("GET /api/guide/items/:tripId", () => {
  let tok = "";
  let sheetTrip = "";
  let planTrip = "";

  async function trip(name: string, kind: string, travelerId: string, refPrefix: string) {
    const t = await prisma.trip.create({ data: { name, status: "active", startDate: at0("2027-03-01"), endDate: at0("2027-03-02"), timeZone: "Asia/Tokyo", datesKnown: true } });
    await prisma.tripMember.create({ data: { tripId: t.id, travelerId, role: "planner" } });
    const snap = await prisma.guideSnapshot.create({ data: { tripId: t.id, sourceName: "A copy", sourceKind: kind, contentHash: `${TAG}-${kind}`, status: "current", tabs: [] as any, importedBy: "test", importedAt: new Date("2026-12-01T12:00:00Z") } });
    for (const [n, title] of ["Dinner at Place A", "Shuttle to Place B"].entries())
      await prisma.guideItem.create({ data: { tripId: t.id, snapshotId: snap.id, sortOrder: n, date: at0("2027-03-01"), kind: n ? "travel" : "meal", title, source: "Notes", sourceRef: `${refPrefix}line-${n}` } });
    // (the same config on both: a sheet trip never reads it)
    await prisma.sheetSyncConfig.create({ data: { tripId: t.id, spreadsheetId: "none", tabMappings: { planExtras: { photoPlaces: { [`${refPrefix}line-0`]: "Place A, City A" } } } } });
    return t.id;
  }

  beforeAll(async () => {
    const pat = await prisma.traveler.create({ data: { displayName: PERSON } });
    tok = signToken({ code: PERSON, displayName: PERSON, travelerId: pat.id });
    sheetTrip = await trip(`${TAG} Sheet Trip`, "xlsx", pat.id, "Itinerary!");
    planTrip = await trip(`${TAG} Plan Trip`, "wander_plan", pat.id, "plan:");
  });
  afterAll(async () => {
    await prisma.trip.deleteMany({ where: { name: { startsWith: TAG } } });
    await prisma.traveler.deleteMany({ where: { displayName: { startsWith: TAG } } });
    await prisma.$disconnect();
  });

  it("a sheet trip's items carry no photoPlace key, even with the same config", async () => {
    const r = await request(app).get(`/api/guide/items/${sheetTrip}`).set("Authorization", `Bearer ${tok}`);
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(2);
    for (const i of r.body) expect("photoPlace" in i).toBe(false);
  });

  it("a plan trip's named line carries it, and its other lines do not", async () => {
    const r = await request(app).get(`/api/guide/items/${planTrip}`).set("Authorization", `Bearer ${tok}`);
    expect(r.status).toBe(200);
    const by = Object.fromEntries(r.body.map((i: any) => [i.sourceRef, i]));
    expect(by["plan:line-0"].photoPlace).toBe("Place A, City A");
    expect("photoPlace" in by["plan:line-1"]).toBe(false);
  });
});
