/**
 * Batch 264: Scout's story of your trip (plan trip-data/december-plan/batch-264-notes.md, section 2.12). Scout tells
 * stretches of finished days from the plan, the person's own notes and photos, the tour's days and the organizer's sheet;
 * what its last check still finds is cut by code before anyone reads it.
 *
 * Here: each code check with a failing story; stretches from days (one city, four days, a long stay, a gap, a stretch
 * with nothing, today never told, the trip's clock at midnight); the photo cap and which copy goes; the cut (a sentence,
 * a paragraph, a photo); the sources in the sample's format; one model call's shape (the same tools, tool_choice "any",
 * one cache breakpoint on the last image, cache reads counted apart); the pipeline (clean, one problem then none, never
 * clean, broken, the ceiling); and on the made-up exam trip: a run, a second tap, what the phone is sent (never a
 * paragraph's sources), mark and "changed", telling a stretch again, a run that fails keeping the earlier telling,
 * "more days", a run that stopped, and no call for a person with nothing to tell from. The kept tests of the day as it
 * was lived (Batch 259 fixes D, E, G) are at the end. The writer answers from its canned fixture (SUMMARY_STUB=1):
 * nothing here is paid. Every note, photo, person, tour and place is made up.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { seedExam, type Seeded } from "./fixtures/summary-exam.js";

process.env.JWT_SECRET = "test-secret-trip-story";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { codeChecks } = await import("../src/services/tripSummaries/story/checks.js");
const { cut, sentencesHolding, cleanText } = await import("../src/services/tripSummaries/story/cut.js");
const { packStretches, isFinished, finishedDays } = await import("../src/services/tripSummaries/story/stretches.js");
const { choosePhotos, copiesFor, piecesOf, sourceText, sharedPrefix, storySoFar, FULL_MAX_BYTES } = await import("../src/services/tripSummaries/story/sources.js");
const { tellStory, contextOf } = await import("../src/services/tripSummaries/story/tell.js");
const { makeCaller, requestOf, tokenNotes } = await import("../src/services/tripSummaries/story/call.js");
const { SYSTEM, writeJob, checkJob, sourcesWords } = await import("../src/services/tripSummaries/story/prompts.js");
const { settled, NOTHING_WORDS, NO_DAY_WORDS } = await import("../src/services/tripSummaries/story/runs.js");
const { storySourcesFrom } = await import("../src/services/guide/storySources.js");
const { planDaysFor, planDayFor, plannedWords, dayHeading } = await import("../src/services/tripSummaries/day.js");
const { loadAll, opensAboutYesterday, firstName } = await import("../src/services/tripSummaries/material.js");
const prisma = new PrismaClient() as any;

const TAG = `story264-${Date.now()}`;
const who: Record<string, { id: string; tok: string }> = {};
let ex: Seeded, plainTrip = "", futureTrip = "";
const as = (name: string) => ({ Authorization: `Bearer ${who[name].tok}` });

beforeAll(async () => {
  for (const n of ["Ken", "Quinn"]) {
    const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
    who[n] = { id: t.id, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
  }
  ex = await seedExam(prisma, { tag: TAG, travelerId: who.Ken.id, authorName: `${TAG}-Ken` });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: who.Quinn.id, role: "traveler" } });
  // (the tour's days and the organizer's rows, as the plan tool writes them: the sheet's row is someone else's)
  await prisma.sheetSyncConfig.create({ data: { tripId: ex.tripId, spreadsheetId: "", lastSyncAt: new Date(), lastSyncStatus: "success", tabMappings: { storySources: {
    tour: "Trailways", owner: "Jo", days: { "2026-12-16": { tour: "Trailways' printed day: arrive and settle in." }, "2026-12-17": { sheet: "In her section \"Hotels\": the hotel, 2 nights", sheetFor: "Somebody Else" } } } } } });
  plainTrip = (await prisma.trip.create({ data: { name: `${TAG} plain`, status: "archived", timeZone: "Asia/Tokyo" } })).id;
  await prisma.tripMember.create({ data: { tripId: plainTrip, travelerId: who.Ken.id, role: "planner" } });
  futureTrip = (await prisma.trip.create({ data: { name: `${TAG} later`, status: "active", timeZone: "Asia/Tokyo", startDate: new Date("2099-03-01T00:00:00Z"), endDate: new Date("2099-03-05T00:00:00Z") } })).id;
  await prisma.tripMember.create({ data: { tripId: futureTrip, travelerId: who.Ken.id, role: "planner" } });
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: { in: [ex?.tripId, plainTrip, futureTrip].filter(Boolean) } } });
  await prisma.traveler.deleteMany({ where: { id: { in: Object.values(who).map((w) => w.id) } } });
  await prisma.$disconnect();
});

// ── made-up sources for the pure tests ──
const CTX = {
  ids: new Set(["N1", "N2", "L16.1", "P01", "P02", "P03"]),
  photos: [{ sid: "P01", day: "2026-12-16", takenAt: "2026-12-16T19:42" }, { sid: "P02", day: "2026-12-16", takenAt: "2026-12-16T20:15" }, { sid: "P03", day: "2026-12-17", takenAt: null }],
  noteWords: [{ sid: "N1", words: "We walked around the lake after dinner and the whole city seemed to be out on scooters." }, { sid: "N2", words: "A quiet morning." }],
  days: ["2026-12-16", "2026-12-17"], mustDays: ["2026-12-16"],
};
const D16 = { type: "day", date: "2026-12-16" }, D17 = { type: "day", date: "2026-12-17" };
const P = (text: string, from = ["N1"]) => ({ type: "para", text, from });
const kinds = (blocks: any[]) => codeChecks(blocks, CTX).map((p) => `${p.block} ${p.kind}`);

describe("the code checks, each with a story that fails it", () => {
  it("a clean story passes", () => {
    expect(codeChecks([D16, P("Dinner was in the old part of town."), { type: "photos", ids: ["P01", "P02"] }, D17, P("A slow start.", ["N2"]), { type: "photos", ids: ["P03"] }], CTX)).toEqual([]);
  });
  it("quotation marks around words; an apostrophe inside a word passes", () => {
    expect(kinds([D16, P("You called it “the best soup”.")])).toEqual(["2 quote"]);
    expect(kinds([D16, P("It was 'perfect' there.")])).toEqual(["2 quote"]);
    expect(kinds([D16, P("Kim's bowl was hot.")])).toEqual([]);
  });
  it("seven words in a row from a note are a lifted run, named with its words", () => {
    const p = codeChecks([D16, P("After dinner we walked around the lake after dinner and the whole city.")], CTX);
    expect(p.map((x) => x.kind)).toEqual(["lifted"]);
    expect(p[0].words).toBe("we walked around the lake after dinner and the whole city");
    expect(kinds([D16, P("We walked by the lake, and the city was out.")])).toEqual([]);
  });
  it("an em dash or a spaced en dash", () => {
    expect(kinds([D16, P("Dinner — then the lake.")])).toEqual(["2 dash"]);
    expect(kinds([D16, P("Dinner – then the lake.")])).toEqual(["2 dash"]);
    expect(kinds([D16, P("From 7-9 PM.")])).toEqual([]);
  });
  it("photos: not one of these days, twice, five in a block, no paragraph before, under another day, out of time order", () => {
    expect(kinds([D16, P("x."), { type: "photos", ids: ["P09"] }])).toEqual(["3 photos"]);
    expect(kinds([D16, P("x."), { type: "photos", ids: ["P01"] }, P("y."), { type: "photos", ids: ["P01"] }])).toEqual(["5 photos"]);
    expect(kinds([D16, P("x."), { type: "photos", ids: ["P01", "P02", "P01", "P02", "P01"] }]).filter((k) => k === "3 photos").length).toBeGreaterThanOrEqual(1);
    expect(codeChecks([D16, P("x."), { type: "photos", ids: ["P01", "P02", "P01", "P02", "P01"] }], CTX).some((p) => p.why.includes("four at most"))).toBe(true);
    expect(kinds([D16, { type: "photos", ids: ["P01"] }, P("x.")])).toEqual(["2 photos"]);
    expect(kinds([D16, P("x."), { type: "photos", ids: ["P03"] }])).toEqual(["3 photos"]);
    expect(kinds([D16, P("x."), { type: "photos", ids: ["P02"] }, P("y."), { type: "photos", ids: ["P01"] }])).toEqual(["5 photos"]);
  });
  it("days: a block before the first, out of order, twice, not of these days, a day with a note and no marker", () => {
    expect(kinds([P("x."), D16])).toEqual(["1 day"]);
    expect(kinds([D17, P("x.", ["N2"]), D16, P("y.")])).toEqual(["3 day"]);
    expect(kinds([D16, P("x."), D16, P("y.")])).toEqual(["3 day"]);
    expect(kinds([D16, P("x."), { type: "day", date: "2026-12-30" }])).toEqual(["3 day"]);
    expect(kinds([D17, P("x.", ["N2"])])).toEqual(["0 day"]);
  });
  it("sources: none that exists, or some that do not; and a block of no known kind, an empty paragraph", () => {
    expect(kinds([D16, P("x.", ["N7"])])).toEqual(["2 from"]);
    expect(kinds([D16, P("x.", [])])).toEqual(["2 from"]);
    expect(kinds([D16, P("x.", ["N1", "Q4"])])).toEqual(["2 from"]);
    expect(kinds([D16, P("x."), { type: "heading", text: "Day one" }])).toEqual(["3 shape"]);
    expect(kinds([D16, P("  ")])).toEqual(["2 shape"]);
  });
  it("K, Scout's own knowledge: allowed beside a source that exists; a paragraph on K alone fails", () => {
    expect(kinds([D16, P("The old walls are two centuries old. You walked them.", ["N1", "K"])])).toEqual([]);
    expect(kinds([D16, P("The old walls are two centuries old.", ["K"])])).toEqual(["2 from"]);
    expect(codeChecks([D16, P("x.", ["K"])], CTX)[0].why).toContain("K alone");
    expect(kinds([D16, P("x.", ["N1", "K", "Q4"])])).toEqual(["2 from"]);
  });
});

describe("stretches from days", () => {
  const days = (list: [string, string | null][]) => list.map(([date, city]) => ({ date, city }));
  it("runs of one city packed in order, four days at most: Hué and Hoi An together, Siem Reap after", () => {
    const s = packStretches(days([["2026-12-26", "Hué"], ["2026-12-27", "Hué"], ["2026-12-28", "Hoi An"], ["2026-12-29", "Hoi An"], ["2026-12-30", "Siem Reap"], ["2026-12-31", "Siem Reap"], ["2027-01-01", "Siem Reap"]]));
    expect(s.map((x) => [x.key, x.from, x.to, x.cities])).toEqual([["s:2026-12-26", "2026-12-26", "2026-12-29", ["Hué", "Hoi An"]], ["s:2026-12-30", "2026-12-30", "2027-01-01", ["Siem Reap"]]]);
  });
  it("a city run is never split to fill a stretch: two days and three days are two stretches", () => {
    const s = packStretches(days([["2026-12-20", "A"], ["2026-12-21", "A"], ["2026-12-22", "B"], ["2026-12-23", "B"], ["2026-12-24", "B"]]));
    expect(s.map((x) => `${x.from}..${x.to}`)).toEqual(["2026-12-20..2026-12-21", "2026-12-22..2026-12-24"]);
  });
  it("a stay longer than four days is cut every four", () => {
    const s = packStretches(["01", "02", "03", "04", "05", "06", "07", "08", "09"].map((d) => ({ date: `2027-01-${d}`, city: "Shiga" })));
    expect(s.map((x) => x.days.length)).toEqual([4, 4, 1]);
  });
  it("a gap in the days ends a stretch", () => {
    expect(packStretches(days([["2026-12-16", "A"], ["2026-12-18", "A"]])).length).toBe(2);
  });
  it("today is never told; the trip's own clock decides at midnight", async () => {
    const before = new Date("2026-12-18T16:59:00Z"), after = new Date("2026-12-18T17:00:00Z");   // (11:59 PM and midnight in Hanoi)
    expect(await isFinished(ex.tripId, "Asia/Ho_Chi_Minh", "2026-12-18", before)).toBe(false);
    expect(await isFinished(ex.tripId, "Asia/Ho_Chi_Minh", "2026-12-17", before)).toBe(true);
    expect(await isFinished(ex.tripId, "Asia/Ho_Chi_Minh", "2026-12-18", after)).toBe(true);
    expect(await isFinished(ex.tripId, "Asia/Ho_Chi_Minh", "2026-12-21", after)).toBe(false);
    const f = await finishedDays(ex.tripId, `${TAG}-Ken`, [], after);
    expect(f.days).toEqual(["2026-12-16", "2026-12-17", "2026-12-18"]);
    expect(f.over).toBe(false);
  });
});

describe("photos to the model", () => {
  const at = (n: number) => { const t = new Date(Date.UTC(2026, 11, 26, 8, 0) + n * 1000); return t.toISOString().slice(0, 16); };
  it("24 at most: near duplicates go first, then 24 spread evenly, the first and the last kept", () => {
    const ps = [...Array.from({ length: 10 }, (_, i) => ({ id: `a${i}`, takenAt: at(i * 60) })), ...Array.from({ length: 30 }, (_, i) => ({ id: `b${i}`, takenAt: at(3600 + i * 600) }))];
    const kept = choosePhotos(ps);
    expect(kept.length).toBe(24);
    expect(kept[0].id).toBe("a0");
    expect(kept[kept.length - 1].id).toBe("b29");
    for (let i = 1; i < kept.length; i++) expect(Date.parse(`${kept[i].takenAt}:00Z`) - Date.parse(`${kept[i - 1].takenAt}:00Z`)).toBeGreaterThan(90_000);
    const few = ps.slice(0, 20);
    expect(choosePhotos(few)).toEqual(few);
  });
  it("the full copy, or the thumb when the full copy is over 3.5 MB or a side is over 3,000 px; the largest go as thumbs past the request's share", () => {
    const c = copiesFor([{ id: "a", full: 800_000, thumb: 60_000, width: 1800, height: 1350 }, { id: "b", full: FULL_MAX_BYTES + 1, thumb: 90_000, width: 1800, height: 1350 }, { id: "c", full: 900_000, thumb: 70_000, width: 4000, height: 3000 }]);
    expect([c.get("a"), c.get("b"), c.get("c")]).toEqual(["image", "thumb", "thumb"]);
    const many = Array.from({ length: 24 }, (_, i) => ({ id: `p${i}`, full: 3_400_000 + i, thumb: 300_000, width: 1800, height: 1350 }));
    const m = copiesFor(many);
    const bytes = many.reduce((n, r) => n + (m.get(r.id) === "image" ? r.full : r.thumb), 0) * 4 / 3;
    expect(bytes).toBeLessThanOrEqual(100 * 1024 * 1024);
    expect(m.get("p23")).toBe("thumb");   // (the largest went first)
    expect(m.get("p0")).toBe("image");
  });
});

describe("the cut: what the last check still names", () => {
  it("a lie goes by its sentence; the rest of the paragraph stays; a style kind stays", () => {
    const r = cut([D16, P("You walked along the river. The river was 999 meters wide. Then dinner."), P("The lanterns glowed like little moons.")],
      [{ block: 2, kind: "no-source", words: "The river was 999 meters wide", why: "", by: "check" }, { block: 3, kind: "cute", words: "like little moons", why: "", by: "check" }], CTX);
    expect(r.blocks).toEqual([D16, P("You walked along the river. Then dinner."), P("The lanterns glowed like little moons.")]);
    expect(r.cut).toBe(1);
  });
  it("words not found in their block: the paragraph goes, counted by its sentences", () => {
    const r = cut([D16, P("The boat left at dawn. It was cold."), P("You walked.")], [{ block: 2, kind: "plan-as-fact", words: "a boat that never sailed", why: "", by: "check" }], CTX);
    expect(r.blocks).toEqual([D16, P("You walked.")]);
    expect(r.cut).toBe(2);
  });
  it("each lying kind cuts; words across two sentences take both", () => {
    for (const kind of ["no-source", "link", "plan-as-fact", "stronger", "photo-overread", "background"]) {
      const r = cut([D16, P("One. Two. Three.")], [{ block: 2, kind, words: "Two", why: "", by: "check" }], CTX);
      expect(r.blocks, kind).toEqual([D16, P("One. Three.")]);
    }
    expect(sentencesHolding("One went. Two went.", "went. Two")).toEqual([0, 1]);
  });
  it("a photo that breaks a rule goes; photos whose paragraph went join the block before", () => {
    const r = cut([D16, P("Dinner."), { type: "photos", ids: ["P01"] }, P("It rained."), { type: "photos", ids: ["P02", "P01", "P03", "P09"] }],
      [{ block: 4, kind: "no-source", words: "It rained", why: "", by: "check" }], CTX);
    expect(r.blocks).toEqual([D16, P("Dinner."), { type: "photos", ids: ["P01", "P02"] }]);
  });
  it("quotes stripped, a dash a comma; a paragraph with no source, a block before the first day and a day with nothing under it go", () => {
    expect(cleanText("You called it “the best soup” — and Kim's bowl.")).toBe("You called it the best soup, and Kim's bowl.");
    const r = cut([P("Before."), D16, P("Kept.", ["N1"]), P("No source.", ["Q1"]), D17], [], CTX);
    expect(r.blocks).toEqual([D16, P("Kept.")]);
  });
  it("K stays beside a real source; a paragraph on K alone goes", () => {
    const r = cut([D16, P("The walls are old. You walked them.", ["N1", "K", "Q1"]), P("Built long ago.", ["K"])], [], CTX);
    expect(r.blocks).toEqual([D16, P("The walls are old. You walked them.", ["N1", "K"])]);
    expect(r.cut).toBe(1);
  });
});

// ── the sources in the sample's format ──
const line = (id: string, kind: string, title: string, time: string | null, extra: object = {}) => ({ id, kind, title, time, endTime: null, timeZone: null, detail: null, forWhom: null, place: null, source: "plan", sourceRef: null, date: null, ...extra });
function sample(words: string[] = ["A long day at the family temple."], photos = 2) {
  const plan = new Map<string, any>([
    ["2026-12-26", { date: "2026-12-26", city: "Hué", cameFrom: "Hanoi", zone: "Asia/Ho_Chi_Minh", lines: [line("g1", "checkin", "Check in · Azure House", "15:00"), line("g2", "tour", "Family temple", "10:00", { place: "Hué", detail: "Lunch\nthere" })] }],
    ["2026-12-27", { date: "2026-12-27", city: "Hué", cameFrom: null, zone: "Asia/Ho_Chi_Minh", lines: [line("g3", "tour", "Citadel walk", null)] }],
  ]);
  const notes = [
    ...words.map((w, i) => ({ id: `n${i}`, day: "2026-12-26", city: null, words: w, source: "typed", at: `2026-12-26T21:1${i}`, written: "", h: `h${i}` })),
    { id: "late", day: "2026-12-26", city: null, words: "From yesterday: the market.", source: "typed", at: "2026-12-27T07:02", written: "", h: "hl", late: true as const },
    { id: "kept", day: "2026-12-26", city: null, words: "An answer Scout gave.", source: "scout-answer", at: "2026-12-26T08:00", written: "", h: "hk" },
  ];
  const ph = Array.from({ length: photos }, (_, i) => ({ id: `ph${i}`, dayDate: "2026-12-26", takenAt: i === photos - 1 ? null : `2026-12-26T09:1${i}` })) as any[];
  const x = piecesOf({ key: "s:2026-12-26", from: "2026-12-26", to: "2026-12-27", person: "Pat", sources: { tour: "Trailways", owner: "Jo", days: { "2026-12-26": { tour: "Trailways' Day 2.", sheet: "Her row." } } },
    days: ["2026-12-26", "2026-12-27"], plan, hotelBefore: "Old Inn", m: { notes, photos: ph } as any, soFar: null });
  return { ...x, photos: x.photos.map((p) => ({ ...p, media: "image/jpeg", data: "AAAA" })) };
}

describe("the sources, in the sample tool's format", () => {
  it("notes with their written time (Scout's kept answers out), the plan with city and hotel, the tour's day, the sheet's row, the photos", () => {
    const t = sourceText(sample()).split("\n");
    expect(t[0]).toBe("The sources for Saturday, Dec 26 to Sunday, Dec 27 2026. Each piece has a short id; name the ids a paragraph rests on in its \"from\".");
    expect(t).toContain("PAT'S NOTES (N): what happened, in their own words. Each says the day it is about and when they wrote it.");
    expect(t).toContain("N1 · written Sat Dec 26, 9:10 PM");
    expect(t).toContain("N2 · written Sun Dec 27, 7:02 AM · it opens by saying it is about the day before, Sat Dec 26");
    expect(t.join("\n")).not.toContain("An answer Scout gave.");
    expect(t).toContain("Sat Dec 26 · city: Hué · hotel that night: Azure House · came from Hanoi");
    expect(t).toContain("L26.2 · 10:00 AM · Family temple · Hué · Lunch there");
    expect(t).toContain("Sun Dec 27 · city: Hué · hotel that night: Azure House");
    expect(t).toContain("L27.1 · no time · Citadel walk");
    expect(t).toContain("TRAILWAYS (B): Trailways' own description of each day of the tour, and its app's times for that day. It says what was planned.");
    expect(t).toContain("B26 · Sat Dec 26");
    expect(t).toContain("JO'S SHEET (S): Jo's rows for these days, where they say more than the date. Jo planned the trip.");
    expect(t[t.length - 1]).toBe("PAT'S PHOTOS (P): 2 photos follow, in time order, each after a line with its id and the time it was taken.");
    expect(sample().photos.map((p) => p.label)).toEqual(["P01, taken Sat Dec 26, 9:10 AM", "P02, taken Sat Dec 26, time not known"]);
  });
  it("{sources} names only what the stretch has, the names from the data", () => {
    expect(sourcesWords({ person: "Pat", tour: "Trailways", owner: "Jo", notes: true, photos: true })).toBe("the plan, Trailways' description, Jo's sheet, Pat's notes, and what you can see in the photos");
    expect(sourcesWords({ person: "Pat", notes: true, photos: false })).toBe("the plan and Pat's notes");
    expect(writeJob("Pat", "the plan and Pat's notes")).toContain("Every fact comes from the sources: the plan and Pat's notes.");
    expect(checkJob("Pat", "the plan")).toContain("The sources are above: the plan. You can see the photos.");
    for (const t of [SYSTEM, writeJob("Pat", "x"), checkJob("Pat", "x")]) expect(t).not.toMatch(/\{person\}|\{sources\}/);
  });
  it("one cache breakpoint, on the last image; THE STORY SO FAR ahead of the sources", () => {
    const x = { ...sample(), soFar: storySoFar([{ from: "2026-12-20", to: "2026-12-21", cities: ["Hanoi"], blocks: [{ type: "day", date: "2026-12-20", city: "Hanoi" }, { type: "para", text: "Earlier days.", from: [] }] },
      { from: "2026-12-22", to: "2026-12-25", cities: ["Hanoi"], blocks: [{ type: "day", date: "2026-12-25", city: "Hanoi" }, { type: "para", text: "The night before.", from: [] }] }]) };
    const p = sharedPrefix(x);
    expect(p.filter((b: any) => b.cache_control).length).toBe(1);
    expect(p[p.length - 1].type).toBe("image");
    expect(p[p.length - 1].cache_control).toEqual({ type: "ephemeral" });
    expect(p[0].text.startsWith("THE STORY SO FAR")).toBe(true);
    expect(p[0].text).toContain("Earlier: Sunday Dec 20 to Monday Dec 21 · Hanoi");
    expect(p[0].text).toContain("Friday, Dec 25 · Hanoi\nThe night before.");
    const none = sharedPrefix({ ...sample(), photos: [] });
    expect(none.length).toBe(1);
    expect(none[0].cache_control).toEqual({ type: "ephemeral" });
  });
});

describe("the tour's days and the sheet's rows, for whom they are", () => {
  it("each person is handed only what is for them; a name with nothing to read is not named", () => {
    const raw = { tour: "Trailways", owner: "Jo", days: { "2026-12-26": { tour: "Day 2.", sheet: "Her row.", sheetFor: "Kim & Jo" }, "2026-12-27": { tour: "Day 3.", tourFor: "Everyone" } } };
    expect(storySourcesFrom(raw, "Kim")).toEqual({ tour: "Trailways", owner: "Jo", days: { "2026-12-26": { tour: "Day 2.", sheet: "Her row." }, "2026-12-27": { tour: "Day 3." } } });
    expect(storySourcesFrom(raw, "Pat")).toEqual({ tour: "Trailways", owner: null, days: { "2026-12-26": { tour: "Day 2." }, "2026-12-27": { tour: "Day 3." } } });
    expect(storySourcesFrom(undefined, "Pat")).toEqual({ tour: null, owner: null, days: {} });
  });
});

// ── one call, and the pipeline, with no database ──
function recorder(answer?: (r: any) => any) {
  const seen: any[] = [];
  const caller = async (r: any) => {
    seen.push(r);
    const a = answer ? answer(r) : null;
    if (a) return a;
    return { ok: true, content: [{ type: "tool_use", id: `t${seen.length}`, name: r.stubTool, input: r.stub() }], stop: "tool_use", measure: { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: 0, stop: "tool_use" } };
  };
  return { seen, caller };
}

describe("one call: the same tools, tool_choice any, the model from the env; cache reads counted apart", () => {
  it("the request as sent, and the tokens noted", async () => {
    const was = process.env.SUMMARY_STUB;
    process.env.SUMMARY_STUB = "0";
    let sent: any = null, opts: any = null;
    const client: any = { messages: { create: async (params: any, o: any) => { sent = params; opts = o; return { content: [{ type: "tool_use", id: "t1", name: "report_problems", input: { problems: [] } }], stop_reason: "tool_use", usage: { input_tokens: 100, cache_creation_input_tokens: 200, cache_read_input_tokens: 5000, output_tokens: 40 } }; } } };
    const day = new Date().toISOString().slice(0, 10);
    // (the "ai.summary" row is cleared as each test file starts, side by side with this one: its notes are read from
    // tokenNotes; the cache reads' own row, which no other file writes, is read from the database)
    const row = (kind: string) => prisma.serviceUsage.findUnique({ where: { day_kind: { day, kind } } });
    const before = await row("ai.summary.cache_read");
    try {
      const r = await makeCaller({ count: true, client })({ label: "t", messages: [{ role: "user", content: "x" }], maxTokens: 4000, stubTool: "report_problems", stub: () => ({}) });
      expect(r.ok).toBe(true);
    } finally { process.env.SUMMARY_STUB = was; }
    expect(sent.tool_choice).toEqual({ type: "any" });
    expect(sent.tools.map((t: any) => t.name)).toEqual(["tell_story", "report_problems"]);
    expect(sent.system).toBe(SYSTEM);
    expect(sent.model).toBe(process.env.STORY_MODEL || "claude-opus-5");
    expect(sent.max_tokens).toBe(4000);
    expect(opts).toEqual({ timeout: 300_000, maxRetries: 1 });
    expect(requestOf({ messages: [], maxTokens: 12000 }).max_tokens).toBe(12000);
    expect(tokenNotes({ in: 100, cacheWrite: 200, cacheRead: 5000, out: 40 })).toEqual([{ kind: "ai.summary", in: 300, out: 40 }, { kind: "ai.summary.cache_read", in: 5000, out: 0 }]);
    expect(tokenNotes({ in: 100, cacheWrite: 0, cacheRead: 0, out: 40 })).toEqual([{ kind: "ai.summary", in: 100, out: 40 }]);
    // (noted after the answer, without waiting: read until it lands)
    let c: any = null;
    for (let i = 0; i < 40; i++) {
      c = await row("ai.summary.cache_read");
      if (c && c.tokensIn - (before?.tokensIn || 0) >= 5000) break;
      await new Promise((ok) => setTimeout(ok, 50));
    }
    expect(c.tokensIn - (before?.tokensIn || 0)).toBe(5000);
  });
});

describe("the pipeline for one stretch", () => {
  it("a clean telling: WRITE and one CHECK, the same sources first in both, ids made real", async () => {
    const { seen, caller } = recorder();
    const r = await tellStory(sample(), { call: caller, log: () => undefined });
    expect(seen.map((x) => x.label)).toEqual(["s:2026-12-26 write", "s:2026-12-26 check 1"]);
    expect(JSON.stringify(seen[0].messages[0].content.slice(0, -1))).toBe(JSON.stringify(seen[1].messages[0].content.slice(0, -1)));
    expect(seen[1].messages[0].content.at(-1).text).toContain("THE STORY TO CHECK");
    expect(seen.map((x) => x.maxTokens)).toEqual([12000, 4000]);
    if (!r.ok) throw new Error("not told");
    expect(r.blocks[0]).toEqual({ type: "day", date: "2026-12-26", city: "Hué" });
    const para = r.blocks.find((b) => b.type === "para") as any;
    expect(para.from.every((f: string) => /^(note|line|photo|tour|sheet):/.test(f))).toBe(true);
    expect((r.blocks.find((b) => b.type === "photos") as any).ids).toEqual(["ph0", "ph1"]);
    expect(r.told).toMatchObject({ notes: 2, photosIn: 2, photosAll: 2, tour: true, sheet: true, cut: 0, calls: 2, background: false });
  });
  it("background from Scout's own knowledge: kept beside a note and stored as knowledge; what the CHECK calls background is cut", async () => {
    const { caller } = recorder();
    const r = await tellStory(sample(["STUB-KNOWS STUB-LORE at the old walls."]), { call: caller, log: () => undefined });
    if (!r.ok) throw new Error("not told");
    const known = r.blocks.find((b: any) => b.type === "para" && b.text.includes("nineteenth century")) as any;
    expect(known.from).toContain("knowledge");
    expect(known.from.some((f: string) => f.startsWith("note:"))).toBe(true);
    expect(r.told.background).toBe(true);
    expect(JSON.stringify(r.blocks)).not.toContain("999 doors");
    expect(r.blocks.some((b: any) => b.type === "para" && b.text === "You walked to the gate.")).toBe(true);
    expect(r.report.checks.map((c) => c.kinds)).toEqual(["background 1", "background 1", "background 1"]);
    expect(r.told.cut).toBe(1);
  });
  it("one problem, then none: the REWRITE goes on the WRITE conversation, then a second CHECK", async () => {
    const { seen, caller } = recorder();
    const r = await tellStory(sample(["STUB-PROBLEM: the temple."]), { call: caller, log: () => undefined });
    expect(seen.map((x) => x.label.split(" ").slice(1).join(" "))).toEqual(["write", "check 1", "rewrite 1", "check 2"]);
    const rw = seen[2].messages;
    expect(rw.map((m: any) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(rw[1].content[0].type).toBe("tool_use");
    expect(rw[2].content[0]).toMatchObject({ type: "tool_result", tool_use_id: rw[1].content[0].id });
    expect(rw[2].content[0].content).toContain("It rained all day");
    expect(rw[2].content[0].content).toContain("Fix only these. Change nothing else. Answer with tell_story, the whole story.");
    expect(r.ok && JSON.stringify(r.blocks).includes("rained")).toBe(false);
    expect(r.ok && r.told.cut).toBe(0);
  });
  it("never clean: two REWRITEs, six calls at most, and the cut takes the one sentence out", async () => {
    const { seen, caller } = recorder();
    const r = await tellStory(sample(["STUB-STUBBORN by the river."]), { call: caller, log: () => undefined });
    expect(seen.map((x) => x.label.split(" ").slice(1).join(" "))).toEqual(["write", "check 1", "rewrite 1", "check 2", "rewrite 2", "check 3"]);
    expect(seen[4].messages.map((m: any) => m.role)).toEqual(["user", "assistant", "user", "assistant", "user"]);
    if (!r.ok) throw new Error("not told");
    expect(JSON.stringify(r.blocks)).not.toContain("999");
    expect(r.blocks.some((b: any) => b.type === "para" && b.text === "You walked along the river.")).toBe(true);
    expect(r.told.cut).toBe(1);
    expect(r.report.checks.map((c) => c.kinds)).toEqual(["no-source 1", "no-source 1", "no-source 1"]);
  });
  it("words the check names that are not in their paragraph: the paragraph is cut; a photo shown twice is shown once", async () => {
    const { caller } = recorder();
    const r = await tellStory(sample(["STUB-WHOLE STUB-PHOTO STUB-QUOTE"]), { call: caller, log: () => undefined });
    if (!r.ok) throw new Error("not told");
    expect(JSON.stringify(r.blocks)).not.toContain("The boat left at dawn");
    expect(r.blocks.flatMap((b: any) => (b.type === "photos" ? b.ids : [])).filter((id: string) => id === "ph0").length).toBe(1);
    expect(r.blocks.some((b: any) => b.type === "para" && b.text === "You called it the best soup that night.")).toBe(true);
  });
  it("no usable telling: one more try, then it could not be told; the day's ceiling stops at once", async () => {
    const a = recorder();
    const r = await tellStory(sample(["STUB-BROKEN"]), { call: a.caller, log: () => undefined });
    expect(r).toMatchObject({ ok: false, why: "check" });
    expect(a.seen.map((x) => x.label.split(" ").slice(1).join(" "))).toEqual(["write", "write again"]);
    const cutOff = recorder((x) => (x.stubTool === "tell_story" ? { ok: true, content: [{ type: "tool_use", id: "t", name: "tell_story", input: x.stub() }], stop: "max_tokens", measure: {} } : null));
    expect(await tellStory(sample(), { call: cutOff.caller, log: () => undefined })).toMatchObject({ ok: false, why: "check" });
    expect(cutOff.seen.length).toBe(2);
    const ceiling = recorder(() => ({ ok: false, why: "ceiling" }));
    const c = await tellStory(sample(), { call: ceiling.caller, log: () => undefined });
    expect(c).toMatchObject({ ok: false, why: "ceiling" });
    expect(ceiling.seen.length).toBe(1);
  });
  it("a CHECK that never answers: the telling is never shown", async () => {
    const q = recorder((x) => (x.stubTool === "report_problems" ? { ok: true, content: [], stop: "end_turn", measure: {} } : null));
    const r = await tellStory(sample(), { call: q.caller, log: () => undefined });
    expect(r).toMatchObject({ ok: false, why: "check" });
    expect(q.seen.map((x) => x.label.split(" ").slice(1).join(" "))).toEqual(["write", "check 1", "check 1 again"]);
  });
  it("the stub, through the app's own caller: the same telling", async () => {
    const r = await tellStory(sample(), { call: makeCaller({ count: false }), log: () => undefined });
    expect(r.ok).toBe(true);
    expect(contextOf(sample()).mustDays).toEqual(["2026-12-26"]);
  });
});

// ── the story on the made-up exam trip ──
const latest = async (summaryId: string) => prisma.tripSummaryVersion.findFirst({ where: { summaryId }, orderBy: { number: "desc" } });
const settle = async (summaryId: string) => { const v = await latest(summaryId); if (v) await settled(v.id); return latest(summaryId); };
const view = async (id: string) => (await request(app).get(`/api/trip-summaries/${id}`).set(as("Ken"))).body;

describe("Ken's story of the made-up trip", () => {
  let id = "";
  it("before anything is told: the row has no story and something to tell; Quinn, with nothing of his, starts nothing", async () => {
    const l = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(l.status).toBe(200);
    expect(l.body).toEqual({ story: null, none: null, tripOver: true });
    const q = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Quinn"));
    expect(q.status).toBe(400);
    expect(q.body).toEqual({ error: NOTHING_WORDS, none: "nothing" });
    expect(await prisma.tripSummary.count({ where: { travelerId: who.Quinn.id } })).toBe(0);
    expect((await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Quinn"))).body.none).toBe("nothing");
  });
  it("a trip whose days are all ahead: no finished day yet", async () => {
    const r = await request(app).post(`/api/trip-summaries/trip/${futureTrip}`).set(as("Ken"));
    expect(r.status).toBe(400);
    expect(r.body).toEqual({ error: NO_DAY_WORDS, none: "no-day" });
  });
  it("a double tap is one run: one story, one version, two stretches told in order", async () => {
    const [a, b] = await Promise.all([1, 2].map(() => request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"))));
    expect(a.status).toBe(201);
    expect(b.body.id).toBe(a.body.id);
    id = a.body.id;
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: id } })).toBe(1);
    const s = await prisma.tripSummary.findUnique({ where: { id } });
    expect([s.kind, s.travelerId]).toEqual(["story", who.Ken.id]);
    const v = await settle(id);
    expect(v.status).toBe("done");
    expect(v.sections.map((x: any) => [x.key, x.state])).toEqual([["s:2026-12-16", "done"], ["s:2026-12-20", "done"]]);
    // (the sources stay on the server, as audit ids)
    const para = v.sections[0].blocks.find((b: any) => b.type === "para");
    expect(para.from.every((f: string) => /^(note|line|photo|tour|sheet):/.test(f))).toBe(true);
  });
  it("what the phone is sent: the stretches, their days and photos, the notes of each day, what was read; never a paragraph's sources", async () => {
    const g = await request(app).get(`/api/trip-summaries/${id}`).set(as("Ken"));
    expect(g.status).toBe(200);
    const b = g.body;
    expect([b.status, b.toldThrough, b.tripOver, b.changed, b.more, b.none, b.telling]).toEqual(["done", "2026-12-21", true, false, null, null, null]);
    expect(b.stretches.map((s: any) => [s.key, s.heading, s.dates, s.state, s.changed])).toEqual([
      ["s:2026-12-16", "Hanoi and Ha Long Bay", "Wednesday Dec 16 to Saturday Dec 19", "done", false],
      ["s:2026-12-20", "Hanoi and Hué", "Sunday Dec 20 to Monday Dec 21", "done", false]]);
    const s1 = b.stretches[0];
    expect(s1.blocks[0]).toEqual({ type: "day", date: "2026-12-16", city: "Hanoi", heading: "Wednesday, Dec 16 · Hanoi" });
    expect(s1.blocks.filter((x: any) => x.type === "day").map((x: any) => x.date)).toEqual(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]);
    const photos = s1.blocks.filter((x: any) => x.type === "photos").flatMap((x: any) => x.photos);
    expect(photos.map((p: any) => ex.label[p.id])).toEqual(["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11"]);
    expect(photos.every((p: any) => p.url.startsWith(`/api/trip-photos/image/${p.id}/full?t=`) && p.width === 1600 && p.height === 1200)).toBe(true);
    expect(Object.keys(s1.notes)).toEqual(["2026-12-16", "2026-12-17", "2026-12-18"]);
    expect(s1.notes["2026-12-18"].map((n: any) => ex.label[n.id])).toEqual(["n6", "n7"]);   // (n5, Scout's kept answer, is not one of his notes)
    expect(s1.told).toEqual({ notes: 6, photosIn: 11, photosAll: 11, tour: true, tourName: "Trailways", sheet: false, background: false });
    const json = JSON.stringify(b);
    expect(json).not.toMatch(/"from":\[/);
    expect(json).not.toMatch(/note:|line:|photo:|sheet:|tour:/);
    expect(json).not.toContain("Her section");
    const l = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(l.body).toEqual({ story: { id, status: "done", toldThrough: "2026-12-21", changed: false, more: null, telling: null }, none: null, tripOver: true });
  });
  it("tapped again with nothing new: nothing is told and no version is made", async () => {
    const r = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ id, started: false });
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: id } })).toBe(1);
  });
  it("a note added to a told day: that stretch has changed; told again, it is a new version and the first stays word for word", async () => {
    const v1 = await latest(id);
    const again0 = await request(app).post(`/api/trip-summaries/${id}/again`).set(as("Ken")).send({ key: "s:2026-12-20" });
    expect(again0.body.started).toBe(false);   // (unchanged: never told again)
    await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, authorName: "Ken", clientId: `${TAG}-more`, original: "A second coffee by the lake.", text: "A second coffee by the lake.", dayDate: "2026-12-17" } });
    const b = await view(id);
    expect(b.changed).toBe(true);
    expect(b.stretches.map((s: any) => s.changed)).toEqual([true, false]);
    const r = await request(app).post(`/api/trip-summaries/${id}/again`).set(as("Ken")).send({ key: "s:2026-12-16" });
    expect(r.status).toBe(201);
    const v2 = await settle(id);
    expect(v2.number).toBe(2);
    expect(v2.how).toBe("again");
    expect(v2.sections[0].told.notes).toBe(7);
    expect(JSON.stringify(v2.sections[1])).toBe(JSON.stringify(v1.sections[1]));
    const v1now = await prisma.tripSummaryVersion.findUnique({ where: { id: v1.id } });
    expect(JSON.stringify(v1now.sections)).toBe(JSON.stringify(v1.sections));
    expect((await view(id)).changed).toBe(false);
  });
  it("told again and failed: the earlier telling stays, marked as one Scout couldn't tell this time", async () => {
    const before = (await latest(id)).sections[0];
    const n = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, authorName: "Ken", clientId: `${TAG}-broken`, original: "STUB-BROKEN", text: "STUB-BROKEN", dayDate: "2026-12-18" } });
    try {
      await request(app).post(`/api/trip-summaries/${id}/again`).set(as("Ken")).send({ key: "s:2026-12-16" });
      const v3 = await settle(id);
      expect(v3.number).toBe(3);
      expect(v3.sections[0].state).toBe("couldnt");
      expect(v3.sections[0].why).toBe("check");
      expect(JSON.stringify(v3.sections[0].blocks)).toBe(JSON.stringify(before.blocks));
      const s = (await view(id)).stretches[0];
      expect([s.state, s.why]).toEqual(["couldnt", "check"]);
      expect(s.blocks.length).toBeGreaterThan(0);
    } finally { await prisma.tripNote.delete({ where: { id: n.id } }); }
  });
  it("another day over: more days are offered, told alone, and every earlier stretch is carried as it was", async () => {
    const hue = await prisma.city.findFirst({ where: { tripId: ex.tripId, name: "Hué" } });
    await prisma.day.create({ data: { tripId: ex.tripId, cityId: hue.id, date: new Date("2026-12-22T00:00:00Z") } });
    await prisma.trip.update({ where: { id: ex.tripId }, data: { endDate: new Date("2026-12-22T00:00:00Z") } });
    await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, authorName: "Ken", clientId: `${TAG}-d22`, original: "Rain again, a long lunch.", text: "Rain again, a long lunch.", dayDate: "2026-12-22" } });
    const l = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(l.body.story.more).toEqual({ days: 1 });
    const r = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(r.status).toBe(201);
    const v4 = await settle(id);
    expect(v4.how).toBe("new-days");
    expect(v4.sections.map((x: any) => [x.key, x.state])).toEqual([["s:2026-12-16", "done"], ["s:2026-12-20", "done"], ["s:2026-12-22", "done"]]);
    const b = await view(id);
    expect([b.more, b.toldThrough, b.stretches[2].heading, b.stretches[2].dates]).toEqual([null, "2026-12-22", "Hué", "Tuesday Dec 22"]);
  });
  it("a run left writing six minutes reads stopped; Try again tells the rest in the same version", async () => {
    const v4 = await latest(id);
    const sections = v4.sections.map((x: any) => (x.key === "s:2026-12-22" ? { ...x, state: "writing", blocks: [], told: null } : x));
    const v5 = await prisma.tripSummaryVersion.create({ data: { summaryId: id, number: 5, status: "writing", how: "new-days", sections, leftOut: [], noteIds: [], photoIds: [] } });
    await prisma.$executeRaw`UPDATE trip_summary_versions SET updated_at = now() - interval '7 minutes' WHERE id = ${v5.id}`;
    const b = await view(id);
    expect([b.status, b.telling, b.more]).toEqual(["stopped", { from: "2026-12-22", to: "2026-12-22" }, null]);
    const r = await request(app).post(`/api/trip-summaries/${id}/rest`).set(as("Ken"));
    expect(r.body.started).toBe(true);
    await settled(v5.id);
    const done = await prisma.tripSummaryVersion.findUnique({ where: { id: v5.id } });
    expect(done.status).toBe("done");
    expect(done.sections[2].state).toBe("done");
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: id } })).toBe(5);
  });
  it("a row of the old kinds is no longer shown", async () => {
    const old = await prisma.tripSummary.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, kind: "facts", spanKind: "trip", spanFrom: "2026-12-16", spanTo: "2026-12-21" } });
    expect((await request(app).get(`/api/trip-summaries/${old.id}`).set(as("Ken"))).status).toBe(404);
    expect((await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"))).body.story.id).toBe(id);
  });
});

// ── kept from Batch 259: the day as it was lived (day.ts, material.ts) ──
describe("the day as it was lived", () => {
  it("G: a day before the person's first day on the trip is marked, and only that day", async () => {
    const days = await planDaysFor(ex.tripId, `${TAG}-Ken`, ["2026-12-11", "2026-12-15", "2026-12-16", "2026-12-17"]);
    expect(days.get("2026-12-11")?.before).toBe(true);
    expect(days.get("2026-12-15")?.before).toBe(true);
    expect(days.get("2026-12-16")?.before).toBeUndefined();
  });
  it("a trip built from a plan: the day's lines in the plan's order, the city, its clock; a plain trip: the notes' city", async () => {
    const d = await planDayFor(ex.tripId, `${TAG}-Ken`, "2026-12-16");
    expect([d.city, d.zone]).toEqual(["Hanoi", "Asia/Ho_Chi_Minh"]);
    expect(plannedWords(d.lines)).toBe("Arrive in Hanoi · 3:00 PM Check in at the hotel · 7:00 PM Dinner in the Old Quarter");
    expect(await planDayFor(plainTrip, `${TAG}-Ken`, "2026-10-14", "Kyoto")).toEqual({ date: "2026-10-14", city: "Kyoto", cameFrom: null, zone: "Asia/Tokyo", lines: [] });
  });
  it("E: a travel day is headed with the city of the day before", async () => {
    const d18 = await planDayFor(ex.tripId, `${TAG}-Ken`, "2026-12-18");
    expect(dayHeading("2026-12-18", d18.city, d18.cameFrom)).toBe("Fri, Dec 18 · Hanoi to Ha Long Bay");
  });
  it("D: a note that opens by saying it is about yesterday moves to the day before; one put on another day stays", async () => {
    expect(opensAboutYesterday("This is from yesterday, Sunday. We drove out early.")).toBe(true);
    expect(opensAboutYesterday("We went back to the market we saw yesterday.")).toBe(false);
    const n = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, authorName: "Ken", clientId: `${TAG}-late`, original: "This is from yesterday, a slow morning on deck.", text: "This is from yesterday, a slow morning on deck.", dayDate: "2026-12-20", createdAt: new Date("2026-12-20T07:26:00+07:00") } });
    try {
      const m = await loadAll(ex.tripId, who.Ken.id);
      const x = m.notes.find((y) => y.id === n.id)!;
      expect([x.day, x.late, x.written]).toEqual(["2026-12-19", true, "the next day, 7:26 AM"]);
    } finally { await prisma.tripNote.delete({ where: { id: n.id } }); }
    expect(firstName("  Mai Linh Tran ")).toBe("Mai");
  });
});
