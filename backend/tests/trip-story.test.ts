/**
 * Batch 264: Scout's story of your trip (plan trip-data/december-plan/batch-264-notes.md, sections 2.12 and 2.14). Scout
 * tells stretches of finished days from the plan, the person's own notes and photos, the tour's days and the organizer's
 * sheet, in sentences of levels 3 to 5, with a short telling (levels 1 and 2) made from the checked story; what its
 * last check is still sure of is cut by code before anyone reads it.
 *
 * Here: each code check with a failing story (levels, a day with no level 3 sentence, a day's photo, background); the
 * short telling's code checks; stretches from days; the photo cap and which copy goes; the cut (sure only, by sentence,
 * a paragraph, "leans" raising a level, a day kept with a level 3 sentence, a day with nothing left, a day's photo from
 * another day, photos); the short telling's cut and its fallback; the sources in the sample's format; one model call's
 * shape; the pipeline (clean, one problem then none, never clean, ten calls at most, not sure, leans, background, the
 * short telling that fails, that lies, a ceiling or a silent check during it, lively, broken, the ceiling); and on the
 * made-up exam trip: a run, a second tap, what the phone is sent (never a sentence's sources), mark and "changed",
 * telling a stretch again, a run that fails keeping the earlier telling, "Tell it lively" as a run, "more days" told in
 * both voices, "again" in both, a run that stopped, and no call for a person with nothing to tell from. The kept tests
 * of the day as it was lived (Batch 259 fixes D, E, G) are at the end. The writer answers from its canned fixture
 * (SUMMARY_STUB=1): nothing here is paid. Every note, photo, person, tour and place is made up.
 *
 * Order and time: each test of the made-up trip reads what the one before it left (a real person taps, comes back the
 * next day, taps again); nothing waits on a clock. A tap after a run has ended is judged afresh.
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
const { codeChecks, shortChecks } = await import("../src/services/tripSummaries/story/checks.js");
const { cutStory, cutShort, cleanText } = await import("../src/services/tripSummaries/story/cut.js");
const { packStretches, isFinished, finishedDays } = await import("../src/services/tripSummaries/story/stretches.js");
const { choosePhotos, copiesFor, piecesOf, sourceText, sharedPrefix, storySoFar, FULL_MAX_BYTES } = await import("../src/services/tripSummaries/story/sources.js");
const { tellStory, contextOf, aloneLines, editKeeps } = await import("../src/services/tripSummaries/story/tell.js");
const { makeCaller, requestOf, tokenNotes } = await import("../src/services/tripSummaries/story/call.js");
const { SYSTEM, writeJob, checkJob, shortJob, sourcesWords, CUT_KINDS } = await import("../src/services/tripSummaries/story/prompts.js");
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
/** A sentence (level 3 from N1 unless said), and a paragraph of sentences */
const S = (t: string, from = ["N1"], lv = 3) => ({ t, lv, from });
const P = (...sents: any[]) => ({ type: "para", sents });
const PH = (...ids: string[]) => ({ type: "photos", ids });
const kinds = (blocks: any[]) => codeChecks(blocks, CTX).map((p) => `${p.block}${p.sentence ? `.${p.sentence}` : ""} ${p.kind}`);

describe("the code checks, each with a story that fails it", () => {
  it("a clean story passes", () => {
    expect(codeChecks([{ ...D16, photo: "P01" }, P(S("Dinner was in the old part of town."), S("You stayed out late.", ["N1"], 4)), PH("P01", "P02"), D17, P(S("A slow start.", ["N2"])), PH("P03")], CTX)).toEqual([]);
  });
  it("quotation marks around words; an apostrophe inside a word passes", () => {
    expect(kinds([D16, P(S("You called it “the best soup”."))])).toEqual(["2.1 quote"]);
    expect(kinds([D16, P(S("It was 'perfect' there."))])).toEqual(["2.1 quote"]);
    expect(kinds([D16, P(S("Kim's bowl was hot."))])).toEqual([]);
  });
  it("seven words in a row from a note are a lifted run, over a paragraph's sentences joined, named with its words", () => {
    const p = codeChecks([D16, P(S("After dinner we walked around the lake."), S("After dinner and the whole city."))], CTX);
    expect(p.map((x) => `${x.sentence} ${x.kind}`)).toEqual(["1 lifted"]);
    expect(p[0].words).toBe("we walked around the lake after dinner and the whole city");
    expect(kinds([D16, P(S("We walked by the lake, and the city was out."))])).toEqual([]);
  });
  it("an em dash or a spaced en dash", () => {
    expect(kinds([D16, P(S("Dinner — then the lake."))])).toEqual(["2.1 dash"]);
    expect(kinds([D16, P(S("Dinner – then the lake."))])).toEqual(["2.1 dash"]);
    expect(kinds([D16, P(S("From 7-9 PM."))])).toEqual([]);
  });
  it("levels: 3, 4 or 5; every day needs a level 3 sentence", () => {
    expect(kinds([D16, P(S("x.", ["N1"], 2), S("y.", ["N1"], 6), S("z."), { t: "w.", lv: "4", from: ["N1"] })])).toEqual(["2.1 level", "2.2 level", "2.4 level"]);
    expect(kinds([D16, P(S("x.", ["N1"], 4), S("y.", ["N1"], 5))])).toEqual(["1 level"]);
  });
  it("a day that a note or photo tells never opens at level 3 with the plan alone", () => {
    expect(kinds([D16, P(S("The plan had a walk at six.", ["L16.1"]), S("You walked by the water."))])).toEqual(["2.1 opens"]);
    expect(kinds([D16, P(S("The plan had a walk at six.", ["L16.1"], 4), S("Known.", ["K"]), S("The plan had dinner.", ["L16.1"])), P(S("You ate late.", ["N1"], 5))])).toEqual(["2.3 opens"]);
    expect(kinds([D16, P(S("That morning you were at the water.", ["L16.1", "P01"])), PH("P01")])).toEqual([]);
    expect(kinds([D16, P(S("The plan had a walk at six.", ["L16.1"]))])).toEqual([]);
    expect(kinds([D16, P(S("You walked by the water."), S("The plan had dinner after.", ["L16.1"]))])).toEqual([]);
  });
  it("what a note holds is told in the note's day: a sentence under another day, with no note or photo of that day, is named", () => {
    const ctx = { ...CTX, noteWords: [{ ...CTX.noteWords[0], day: "2026-12-16" }, { ...CTX.noteWords[1], day: "2026-12-17" }] };
    const k = (blocks: any[]) => codeChecks(blocks, ctx).map((p) => `${p.block}.${p.sentence} ${p.kind}`);
    expect(k([D16, P(S("You walked.")), D17, P(S("A slow start.", ["N2"]), S("Kim told you about the lake.", ["N1"], 4))])).toEqual(["4.2 wrong-day"]);
    expect(codeChecks([D16, P(S("You walked.")), D17, P(S("A slow start.", ["N2"]), S("Kim told you about the lake.", ["N1"], 4))], ctx)[0].why).toContain("N1 is a note of 2026-12-16, told here under 2026-12-17");
    expect(k([D16, P(S("You walked.")), D17, P(S("A slow start after the lake.", ["N2", "N1"]))])).toEqual([]);
    expect(k([D16, P(S("You walked.")), D17, P(S("A slow start.", ["N2"]), S("The lake again.", ["N1", "P03"])), PH("P03")])).toEqual([]);
  });
  it("a clock time in a sentence that rests on a photo and no note is named; a note's own time, or a plain time of day, is not", () => {
    const ps = codeChecks([D16, P(S("You walked."), S("Not long after half past eight you were in a stone gallery.", ["P01"]), S("A little before one a kitten came up.", ["P02", "L16.1"]), S("By eight you were at the lake.", ["P01"])), PH("P01", "P02")], CTX);
    expect(ps.filter((p) => p.kind === "photo-clock").map((p) => `${p.block}.${p.sentence} ${p.words}`)).toEqual(["2.2 half past eight", "2.3 A little before one", "2.4 By eight"]);
    const quiet = [S("You walked."), S("At half past eight you were at the lake.", ["N1", "P01"]), S("That morning you were up at the pass.", ["P01"]), S("One of the four of you stood at the rail.", ["P02"]), S("By late morning there were two of you at the rail.", ["P02"])];
    expect(codeChecks([D16, P(...quiet), PH("P01", "P02")], CTX).filter((p) => p.kind === "photo-clock")).toEqual([]);
  });
  it("a sentence that says somewhere in these days, or at some point, is named with the time its note was written", () => {
    const ctx = { ...CTX, noteWords: [{ ...CTX.noteWords[0], day: "2026-12-16", label: "N1 · written Wed Dec 16, 7:40 AM" }, CTX.noteWords[1]] };
    const ps = codeChecks([D16, P(S("You walked."), S("Somewhere in these days Kim talked about boats.", ["N1"], 4), S("At some point it rained.", ["L16.1"], 4))], ctx);
    expect(ps.map((p) => `${p.block}.${p.sentence} ${p.kind}`)).toEqual(["2.2 unplaced", "2.3 unplaced"]);
    expect(ps[0].why).toContain("N1 · written Wed Dec 16, 7:40 AM. Put it at that hour of that day");
    expect(ps[1].why).toContain("from the plan or a photo's time");
    expect(kinds([D16, P(S("Somewhere near the lake you stopped."))])).toEqual([]);
  });
  it("photos: not one of these days, twice, five in a block, no paragraph before, under another day, out of time order", () => {
    expect(kinds([D16, P(S("x.")), PH("P09")])).toEqual(["3 photos"]);
    expect(kinds([D16, P(S("x.")), PH("P01"), P(S("y.")), PH("P01")])).toEqual(["5 photos"]);
    expect(codeChecks([D16, P(S("x.")), PH("P01", "P02", "P01", "P02", "P01")], CTX).some((p) => p.why.includes("four at most"))).toBe(true);
    expect(kinds([D16, PH("P01"), P(S("x."))])).toEqual(["2 photos"]);
    expect(kinds([D16, P(S("x.")), PH("P03")])).toEqual(["3 photos"]);
    expect(kinds([D16, P(S("x.")), PH("P02"), P(S("y.")), PH("P01")])).toEqual(["5 photos"]);
  });
  it("a day's photo: taken that day and in one of that day's photo blocks, or none", () => {
    expect(kinds([{ ...D16, photo: "P03" }, P(S("x.")), PH("P01")])).toEqual(["1 photos"]);
    expect(kinds([{ ...D16, photo: "P02" }, P(S("x.")), PH("P01")])).toEqual(["1 photos"]);
    expect(kinds([{ ...D16, photo: "P01" }, P(S("x.")), PH("P01")])).toEqual([]);
  });
  it("days: a block before the first, out of order, twice, not of these days, a day with a note and no marker", () => {
    expect(kinds([P(S("x.")), D16])).toEqual(["1 day", "2 level"]);
    expect(kinds([D17, P(S("x.", ["N2"])), D16, P(S("y."))])).toEqual(["3 day"]);
    expect(kinds([D16, P(S("x.")), D16, P(S("y."))])).toEqual(["3 day"]);
    expect(kinds([D16, P(S("x.")), { type: "day", date: "2026-12-30" }])).toEqual(["3 day"]);
    expect(kinds([D17, P(S("x.", ["N2"]))])).toEqual(["0 day"]);
  });
  it("sources: none that exists, or some that do not; and a block of no known kind, an empty paragraph or sentence", () => {
    expect(kinds([D16, P(S("x.", ["N7"]))])).toEqual(["2.1 from"]);
    expect(kinds([D16, P(S("x.", []))])).toEqual(["2.1 from"]);
    expect(kinds([D16, P(S("x.", ["N1", "Q4"]))])).toEqual(["2.1 from"]);
    expect(kinds([D16, P(S("x.")), { type: "heading", text: "Day one" }])).toEqual(["3 shape"]);
    expect(kinds([D16, P(S("  "))])).toEqual(["2.1 shape"]);
    expect(kinds([D16, P()])).toEqual(["2 shape", "1 level"]);
  });
  it("K, Scout's own knowledge: a sentence of its own is background; a paragraph needs one sentence that is not", () => {
    expect(kinds([D16, P(S("The old walls are two centuries old.", ["K"]), S("You walked them."))])).toEqual([]);
    expect(kinds([D16, P(S("The old walls are two centuries old.", ["K"]))])).toEqual(["2 background"]);
    expect(kinds([D16, P(S("x.", ["N1", "K"]))])).toEqual([]);
    expect(kinds([D16, P(S("x.", ["N1", "K", "Q4"]))])).toEqual(["2.1 from"]);
  });
});

describe("the short telling's code checks", () => {
  const story = [{ ...D16, photo: "P01" }, P(S("A."), S("B.", ["K"])), PH("P01"), D17, P(S("C.", ["N2"]))];
  const sk = (short: any[]) => shortChecks(short, story as any).map((p) => `${p.block}${p.sentence ? `.${p.sentence}` : ""} ${p.kind}`);
  it("every day a level 1 line; level 2 reads on; each names the story sentences it rests on", () => {
    expect(sk([D16, P(S("A line.", ["S2.1"], 1), S("More.", ["S2.1"], 2)), D17, P(S("C line.", ["S5.1"], 1))])).toEqual([]);
  });
  it("a level of the story's, a sentence that is not the story's, K, the days, a day with no line, quotes and dashes", () => {
    expect(sk([D16, P(S("A.", ["S2.1"], 3)), D17, P(S("C.", ["S5.1"], 1))])).toEqual(["2.1 level", "0 level"]);
    expect(sk([D16, P(S("A.", ["S9.1"], 1)), D17, P(S("C.", ["S5.1"], 1))])).toEqual(["2.1 from", "1 opens"]);
    expect(sk([D16, P(S("A.", ["S2.1", "K"], 1)), D17, P(S("C.", ["S5.1"], 1))])).toEqual(["2.1 from"]);
    expect(sk([D16, P(S("A.", ["S2.1"], 1))])).toEqual(["0 day"]);
    expect(sk([D16, P(S("“A” — then.", ["S2.1"], 1)), D17, P(S("C.", ["S5.1"], 1))])).toEqual(["2.1 quote", "2.1 dash"]);
  });
  it("a day whose level 1 sentences all rest on something other than the story's opening sentence of that day is named", () => {
    expect(sk([D16, P(S("A moment.", ["S2.2"], 1)), D17, P(S("C line.", ["S5.1"], 1))])).toEqual(["1 opens"]);
    expect(shortChecks([D16, P(S("A moment.", ["S2.2"], 1)), D17, P(S("C line.", ["S5.1"], 1))], story as any)[0].why).toContain("rests on S2.1, the story's opening sentence of that day");
    expect(sk([D16, P(S("The day.", ["S2.1", "S2.2"], 1), S("A moment.", ["S2.2"], 1)), D17, P(S("C line.", ["S5.1"], 1))])).toEqual([]);
  });
});

describe("a day's marker", () => {
  it("a day that began in another city of the story names both; the first day, a day after a gap and a day with no city don't", async () => {
    const { dayMarker, cameFromOf } = await import("../src/services/tripSummaries/story/words.js");
    const from = cameFromOf([
      { type: "day", date: "2026-12-28", city: "Hué" }, { type: "para" }, { type: "day", date: "2026-12-29", city: "Hoi An" },
      { type: "day", date: "2026-12-30", city: "Hoi An" }, { type: "day", date: "2027-01-01", city: "Siem Reap" }, { type: "day", date: "2027-01-02", city: null },
    ]);
    expect([...from]).toEqual([["2026-12-29", "Hué"]]);
    expect(dayMarker("2026-12-29", "Hoi An", from.get("2026-12-29") ?? null)).toBe("Tuesday, Dec 29 · Hué to Hoi An");
    expect(dayMarker("2026-12-30", "Hoi An", from.get("2026-12-30") ?? null)).toBe("Wednesday, Dec 30 · Hoi An");
    expect(dayMarker("2027-01-02", null, "Siem Reap")).toBe("Saturday, Jan 2");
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

const prob = (block: number, sentence: number, kind: string, words: string, sure = true, extra: object = {}) => ({ block, sentence, kind, words, why: "", sure, by: "check" as const, ...extra });

describe("the cut: what the last check is still sure of", () => {
  it("a sure lie goes by its sentence; a problem not sure stays; a style kind stays", () => {
    const r = cutStory([D16, P(S("You walked along the river."), S("The river was 999 meters wide."), S("Then dinner.")), P(S("The lanterns glowed like little moons."))] as any,
      [prob(2, 2, "no-source", "The river was 999 meters wide"), prob(3, 1, "cute", "like little moons"), prob(2, 3, "no-source", "Then dinner", false)], CTX);
    expect(r.blocks).toEqual([D16, P(S("You walked along the river."), S("Then dinner.")), P(S("The lanterns glowed like little moons."))]);
    expect([r.cut, r.notSure]).toEqual([1, 1]);
  });
  it("the words in another sentence of that paragraph: that one goes; words nowhere on a sentence that is not there: the paragraph goes", () => {
    expect(cutStory([D16, P(S("The boat left at dawn."), S("It was cold."))] as any, [prob(2, 1, "no-source", "It was cold")], CTX).blocks).toEqual([D16, P(S("The boat left at dawn."))]);
    const r = cutStory([D16, P(S("The boat left at dawn."), S("It was cold.")), P(S("You walked."))] as any, [prob(2, 9, "plan-as-fact", "a boat that never sailed")], CTX);
    expect(r.blocks).toEqual([D16, P(S("You walked."))]);
    expect(r.cut).toBe(2);
  });
  it("each kind the cut takes out, and the kinds it leaves", () => {
    for (const kind of CUT_KINDS) {
      const r = cutStory([D16, P(S("One."), S("Two."), S("Three."))] as any, [prob(2, 2, kind, "Two")], CTX);
      expect(r.blocks, kind).toEqual([D16, P(S("One."), S("Three."))]);
    }
    expect([...CUT_KINDS].sort()).toEqual(["background", "link", "no-source", "photo-described", "photo-overread", "plan-as-fact", "stronger"]);
    for (const kind of ["cute", "tense", "mixed"]) expect(cutStory([D16, P(S("One."), S("Two."))] as any, [prob(2, 2, kind, "Two")], CTX).blocks, kind).toEqual([D16, P(S("One."), S("Two."))]);
  });
  it("leans: the sentence's level is raised to the level of the one it leans on", () => {
    const r = cutStory([D16, P(S("You stopped at the market."), S("You had tea first.", ["N1"], 4), S("It was green."))] as any, [prob(2, 3, "leans", "It was green", true, { on: "2.2" })], CTX);
    expect((r.blocks[1] as any).sents.map((s: any) => s.lv)).toEqual([3, 4, 4]);
    expect(r.raised).toBe(1);
  });
  it("photo-described named on the photo block: the sentence just before it goes", () => {
    const r = cutStory([D16, P(S("You reached the bridge."), S("The bridge was red.")), PH("P01")] as any, [prob(3, 1, "photo-described", "")], CTX);
    expect(r.blocks).toEqual([D16, P(S("You reached the bridge.")), PH("P01")]);
  });
  it("background straight after a cut sentence goes with it; background after a kept sentence stays", () => {
    const r = cutStory([D16, P(S("You reached the bridge."), S("A tower stood over it."), S("Towers like that are common there.", ["K"]), S("You crossed."), S("The river is long.", ["K"]))] as any,
      [prob(2, 2, "photo-described", "A tower stood over it")], CTX);
    expect(r.blocks).toEqual([D16, P(S("You reached the bridge."), S("You crossed."), S("The river is long.", ["K"]))]);
    expect(r.log.join(" ")).toContain("background about a sentence that was cut");
  });
  it("a day left with no level 3 sentence: its lowest level left becomes 3", () => {
    const r = cutStory([D16, P(S("x."), S("y.", ["N1"], 4), S("z.", ["N1"], 5))] as any, [prob(2, 1, "no-source", "x")], CTX);
    expect(r.blocks).toEqual([D16, P(S("y."), S("z.", ["N1"], 5))]);
    expect(r.promoted).toBe(1);
  });
  it("a day left with no sentence loses its day block, and its photos stay under the day before; a day's photo from another day goes", () => {
    const r = cutStory([{ ...D16, photo: "P01" }, P(S("Dinner.")), PH("P01"), { ...D17, photo: "P03" }, P(S("Slow.", ["N2"])), PH("P03")] as any, [prob(5, 1, "no-source", "Slow")], CTX);
    expect(r.blocks).toEqual([{ ...D16, photo: "P01" }, P(S("Dinner.")), PH("P01", "P03")]);
    expect(cutStory([{ ...D16, photo: "P03" }, P(S("x."))] as any, [], CTX).blocks).toEqual([D16, P(S("x."))]);
  });
  it("a photo that breaks a rule goes; photos whose paragraph went join the block before", () => {
    const r = cutStory([D16, P(S("Dinner.")), PH("P01"), P(S("It rained.")), PH("P02", "P01", "P03", "P09")] as any, [prob(4, 1, "no-source", "It rained")], CTX);
    expect(r.blocks).toEqual([D16, P(S("Dinner.")), PH("P01", "P02")]);
  });
  it("quotes stripped, a dash a comma, levels kept in 3 to 5; a sentence with no source, a block before the first day and a day with nothing under it go", () => {
    expect(cleanText("You called it “the best soup” — and Kim's bowl.")).toBe("You called it the best soup, and Kim's bowl.");
    const r = cutStory([P(S("Before.")), D16, P(S("Kept “here”."), S("Low.", ["N1"], 1), S("High.", ["N1"], 9)), P(S("No source.", ["Q1"])), D17] as any, [], CTX);
    expect(r.blocks).toEqual([D16, P(S("Kept here."), S("Low."), S("High.", ["N1"], 5))]);
    expect(r.cut).toBe(2);
  });
  it("K stays: a background sentence of its own, and K beside an id that does not exist", () => {
    const r = cutStory([D16, P(S("The walls are old.", ["K", "Q1"]), S("You walked them."))] as any, [], CTX);
    expect(r.blocks).toEqual([D16, P(S("The walls are old.", ["K"]), S("You walked them."))]);
  });
});

describe("the short telling's cut, and its fallback", () => {
  const story: any[] = [{ type: "day", date: "2026-12-16", photo: "P01" }, P(S("Bg.", ["K"]), S("A.", ["N1"], 4), S("B.")), PH("P01"), D17, P(S("C.", ["N2"]))];
  it("no usable short telling: each day's line is its first level 3 sentence that is not background", () => {
    const r = cutShort(null, [], story);
    expect(r.blocks).toEqual([{ type: "day", date: "2026-12-16", photo: "P01" }, P(S("B.", ["S2.3"], 1)), D17, P(S("C.", ["S5.1"], 1))]);
    expect(r.fallback).toBe(true);
  });
  it("a level 2 sentence still listed goes; a level 1 sentence still listed becomes the story's line; a day with no line gets it; the story's days and photos", () => {
    const answer: any[] = [{ type: "day", date: "2026-12-16", photo: "P05" }, P(S("Line.", ["S2.3"], 1), S("More.", ["S2.2"], 2), S("Snow.", ["S2.3"], 2), S("Known.", ["K"], 2)), D17, P(S("Two.", ["S5.1"], 2)), { type: "day", date: "2026-12-30" }, P(S("Not a day of it.", ["S5.1"], 1))];
    const r = cutShort(answer, [prob(2, 3, "no-source", "Snow"), prob(2, 1, "stronger", "Line")], story);
    expect(r.blocks).toEqual([{ type: "day", date: "2026-12-16", photo: "P01" }, P(S("B.", ["S2.3"], 1), S("More.", ["S2.2"], 2)), D17, P(S("C.", ["S5.1"], 1))]);   // "Two." rested on the line's own story sentence alone
    expect([r.replaced, r.removed, r.added, r.fallback]).toEqual([1, 3, 1, false]);
  });
  it("a day that keeps a level 1 sentence of its own loses a listed second one, and the story's line is not said twice", () => {
    const answer: any[] = [{ type: "day", date: "2026-12-16" }, P(S("The day.", ["S2.3"], 1), S("And a second thing.", ["S2.2"], 1), S("More.", ["S2.2"], 2)), D17, P(S("Next.", ["S5.1"], 1))];
    const r = cutShort(answer, [prob(2, 2, "link", "second")], story);
    expect(r.blocks).toEqual([{ type: "day", date: "2026-12-16", photo: "P01" }, P(S("The day.", ["S2.3"], 1), S("More.", ["S2.2"], 2)), D17, P(S("Next.", ["S5.1"], 1))]);
    expect([r.replaced, r.removed, r.added]).toEqual([0, 1, 0]);
  });
  it("where the story's line stands in for a listed level 1 sentence, a level 2 sentence resting on that story sentence alone goes", () => {
    const answer: any[] = [{ type: "day", date: "2026-12-16" }, P(S("The day, and more than it was.", ["S2.3"], 1), S("The same again.", ["S2.3"], 2), S("More.", ["S2.2", "S2.3"], 2)), D17, P(S("Next.", ["S5.1"], 1), S("Next again.", ["S5.1"], 2))];
    const r = cutShort(answer, [prob(2, 1, "stronger", "more than it was")], story);
    expect(r.blocks).toEqual([{ type: "day", date: "2026-12-16", photo: "P01" }, P(S("B.", ["S2.3"], 1), S("More.", ["S2.2", "S2.3"], 2)), D17, P(S("Next.", ["S5.1"], 1), S("Next again.", ["S5.1"], 2))]);
    expect([r.replaced, r.removed]).toEqual([1, 1]);
  });
  it("a level 2 sentence that shares six words in a row with a level 1 sentence of its day goes, whatever it names", () => {
    const answer: any[] = [{ type: "day", date: "2026-12-16" }, P(S("The day was the pass and a long curve of white surf.", ["S2.3"], 1), S("There was a long curve of white surf, and then a lookout.", ["S2.2", "S2.3"], 2), S("A long curve, and lunch.", ["S2.2"], 2)), D17, P(S("Next.", ["S5.1"], 1))];
    const r = cutShort(answer, [], story);
    expect(r.blocks[1]).toEqual(P(S("The day was the pass and a long curve of white surf.", ["S2.3"], 1), S("A long curve, and lunch.", ["S2.2"], 2)));
    expect([r.replaced, r.removed, r.added]).toEqual([0, 1, 0]);
  });
  it("a day whose only level 1 sentence tells a moment: the story's line leads and the day goes back into the story's order", () => {
    const long: any[] = [D16, P(S("Sunday you rode out with stops all along the way.", ["N1"]), S("Then came a tomb.", ["N1"]), S("The day ended at a house.", ["N2"])), D17, P(S("C.", ["N2"]))];
    const answer: any[] = [D16, P(S("The day ended at a house.", ["S2.3"], 1), S("First came a tomb.", ["S2.2"], 2)), D17, P(S("Next.", ["S4.1"], 1))];
    const r = cutShort(answer, [], long);
    expect(r.blocks[1]).toEqual(P(S("Sunday you rode out with stops all along the way.", ["S2.1"], 1), S("First came a tomb.", ["S2.2"], 2), S("The day ended at a house.", ["S2.3"], 1)));
    expect(r.blocks[3]).toEqual(P(S("Next.", ["S4.1"], 1)));
    expect([r.replaced, r.removed, r.added]).toEqual([0, 0, 1]);
    // (a level 1 sentence that says the day in the story's own words, naming another sentence, is the day's line)
    const own: any[] = [D16, P(S("Sunday you rode out with stops all along the way, slowly.", ["S2.2"], 1)), D17, P(S("Next.", ["S4.1"], 1))];
    expect(cutShort(own, [], long).added).toBe(0);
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
  it("the trip's people, as their names are spelled, stand under the first line when Wander holds them; no line without them", () => {
    const x = sample();
    expect(sourceText(x)).not.toContain("THE PEOPLE ON THIS TRIP");
    const t = sourceText({ ...x, people: ["Pat", "Jo", "Lin"] }).split("\n");
    expect(t[2]).toBe("THE PEOPLE ON THIS TRIP, as their names are spelled: Pat, Jo, Lin. A note spoken aloud may spell one of them by ear, another way. When a note plainly means one of these people, use the spelling here. This list says who is on the trip, never who was where: it is no source for a sentence.");
    expect(t[3]).toBe("");
  });
  it("notes with their written time (Scout's kept answers out), the plan with city and hotel, the tour's day, the sheet's row, the photos", () => {
    const t = sourceText(sample()).split("\n");
    expect(t[0]).toBe("The reader is Pat. The sources for Saturday, Dec 26 to Sunday, Dec 27 2026. Each piece has a short id; name the ids a sentence rests on in its \"from\".");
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
  it("a day in the air before the trip's first hotel has no city; the day the first hotel is checked into has", () => {
    const plan = new Map<string, any>([
      ["2026-12-14", { date: "2026-12-14", city: "Hanoi", cameFrom: null, zone: "Asia/Ho_Chi_Minh", lines: [line("f1", "flight", "XX 1 · Home → Hub", "11:45")] }],
      ["2026-12-15", { date: "2026-12-15", city: "Hanoi", cameFrom: null, zone: "Asia/Ho_Chi_Minh", lines: [line("f2", "flight", "XX 2 · Hub → Hanoi", "18:45"), line("c1", "checkin", "Check in · Lake House", null)] }],
    ]);
    const x = piecesOf({ key: "s:2026-12-14", from: "2026-12-14", to: "2026-12-15", person: "Pat", sources: { days: {} } as any, days: ["2026-12-14", "2026-12-15"], plan, hotelBefore: null, m: { notes: [], photos: [] } as any, soFar: null });
    expect(x.days.map((d) => [d.date, d.city, d.hotel])).toEqual([["2026-12-14", null, null], ["2026-12-15", "Hanoi", "Lake House"]]);
    // (a flight day later in the trip, with a hotel behind it, keeps its city)
    const later = piecesOf({ key: "s:2026-12-14", from: "2026-12-14", to: "2026-12-14", person: "Pat", sources: { days: {} } as any, days: ["2026-12-14"], plan, hotelBefore: "Old Inn", m: { notes: [], photos: [] } as any, soFar: null });
    expect(later.days[0].city).toBe("Hanoi");
  });
  it("{sources} names only what the stretch has, the names from the data, and Scout's own knowledge last", () => {
    expect(sourcesWords({ person: "Pat", tour: "Trailways", owner: "Jo", notes: true, photos: true })).toBe("the plan, Trailways' description, Jo's sheet, Pat's notes, what you can see in the photos, and, for background about a place only, what you know yourself");
    expect(sourcesWords({ person: "Pat", notes: true, photos: false })).toBe("the plan, Pat's notes, and, for background about a place only, what you know yourself");
    expect(writeJob("Pat", "the plan and Pat's notes")).toContain("Every fact comes from the sources: the plan and Pat's notes.");
    expect(checkJob("Pat", "the plan")).toContain("The sources are above: the plan. You can see the photos.");
    expect(checkJob("Pat", "the plan")).toContain("that says what Pat saw, did, heard or");
    expect(writeJob("Pat", "x", "lively")).toContain("Tell it with more life");
    expect(writeJob("Pat", "x")).not.toContain("Tell it with more life");
    for (const t of [SYSTEM, writeJob("Pat", "x"), writeJob("Pat", "x", "lively"), checkJob("Pat", "x"), shortJob("Pat")]) expect(t).not.toMatch(/\{person\}|\{sources\}/);
  });
  it("one cache breakpoint, on the last image; THE STORY SO FAR ahead of the sources, the stretch before at The story", () => {
    const x = { ...sample(), soFar: storySoFar([{ from: "2026-12-20", to: "2026-12-21", cities: ["Hanoi"], blocks: [{ type: "day", date: "2026-12-20", city: "Hanoi" }, { type: "para", sents: [S("Earlier days.", [])] }] },
      { from: "2026-12-22", to: "2026-12-25", cities: ["Hanoi"], blocks: [{ type: "day", date: "2026-12-25", city: "Hanoi" }, { type: "para", sents: [S("The night before.", []), S("Hidden at four.", [], 4), S("It was old.", ["knowledge"])] }] }] as any) };
    const p = sharedPrefix(x);
    expect(p.filter((b: any) => b.cache_control).length).toBe(1);
    expect(p[p.length - 1].type).toBe("image");
    expect(p[p.length - 1].cache_control).toEqual({ type: "ephemeral" });
    expect(p[0].text.startsWith("THE STORY SO FAR")).toBe(true);
    expect(p[0].text).toContain("Earlier: Sunday Dec 20 to Monday Dec 21 · Hanoi");
    expect(p[0].text).toContain("Friday, Dec 25 · Hanoi\nThe night before. It was old.");
    expect(p[0].text).not.toContain("Hidden at four");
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
  return { seen, caller, steps: () => seen.map((x) => x.label.split(" ").slice(1).join(" ")) };
}
const sentsOfAll = (blocks: any[]) => blocks.filter((b) => b.type === "para").flatMap((b) => b.sents);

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
    expect(sent.tools[1].input_schema.properties.problems.items.required).toEqual(["block", "sentence", "kind", "words", "why", "sure"]);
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
  it("a clean telling: WRITE, one CHECK, the SHORT and its check, the same sources first in all four, ids made real", async () => {
    const { seen, caller, steps } = recorder();
    const r = await tellStory(sample(), { call: caller, log: () => undefined });
    expect(steps()).toEqual(["write", "edit", "check 1", "short 1", "short check 1"]);
    const head = JSON.stringify(seen[0].messages[0].content.slice(0, -1));
    for (const s of seen.slice(1)) expect(JSON.stringify(s.messages[0].content.slice(0, -1))).toBe(head);
    expect(seen[1].messages[0].content.at(-1).text).toContain("THE EDIT JOB");
    expect(seen[1].messages[0].content.at(-1).text).toContain('THE DRAFT\n[{"type":"day"');
    expect(seen[2].messages[0].content.at(-1).text).toContain("THE STORY TO CHECK");
    expect(seen[2].messages[0].content.at(-1).text).toContain("[2.1] (level 3; from N1, N2, L26.1) You kept 2 notes on Saturday");
    // (the CHECK is also given the level 3 sentences alone, as "The story" shows them, to find a sentence that leans)
    const alone = seen[2].messages[0].content.at(-1).text.split('THE SAME STORY AS "THE STORY" SHOWS IT')[1];
    expect(alone).toContain("day 2026-12-26\n[2.1] You kept 2 notes on Saturday");
    expect(alone).not.toContain("(level ");
    expect(aloneLines([{ type: "day", date: "2026-12-26" }, { type: "para", sents: [{ t: "A doctor named Sam saw you.", lv: 4, from: ["N1"] }, { t: "He talked as he worked.", lv: 3, from: ["N1"] }] }, { type: "photos", ids: ["P01"] }] as any))
      .toBe("day 2026-12-26\n[2.2] He talked as he worked.");
    expect(seen[3].messages[0].content.at(-1).text).toContain("THE SHORT TELLING JOB");
    expect(seen[3].messages[0].content.at(-1).text).toContain("[1] day 2026-12-26 (the day's photo: P01)\n[2.1] You kept 2 notes on Saturday");
    expect(seen[4].messages[0].content.at(-1).text).toContain("THE SHORT TELLING\n");
    expect(seen.map((x) => x.maxTokens)).toEqual([12000, 12000, 5000, 8000, 5000]);
    if (!r.ok) throw new Error("not told");
    expect(r.blocks[0]).toEqual({ type: "day", date: "2026-12-26", city: "Hué", photo: "ph0" });
    const para = r.blocks.find((b) => b.type === "para") as any;
    expect(para.sents.map((s: any) => s.lv)).toEqual([3, 4]);
    expect(para.sents.flatMap((s: any) => s.from).every((f: string) => /^(note|line|photo|tour|sheet):/.test(f))).toBe(true);
    expect((r.blocks.find((b) => b.type === "photos") as any).ids).toEqual(["ph0", "ph1"]);
    expect(r.short).toEqual([{ type: "day", date: "2026-12-26", city: "Hué", photo: "ph0" },
      { type: "para", sents: [{ t: "Saturday, in a line.", lv: 1, from: ["S2.1"] }, { t: "The plan for Saturday had more after that.", lv: 2, from: ["S2.2"] }] }]);
    expect(r.told).toMatchObject({ notes: 2, photosIn: 2, photosAll: 2, tour: true, sheet: true, cut: 0, calls: 5, shortCalls: 2, background: 0 });
    expect(r.told.shortFallback).toBeUndefined();
  });
  it("background from Scout's own knowledge: kept as a sentence of its own, stored as knowledge; what the CHECK calls background is cut", async () => {
    const { caller } = recorder();
    const r = await tellStory(sample(["STUB-KNOWS STUB-LORE at the old walls."]), { call: caller, log: () => undefined });
    if (!r.ok) throw new Error("not told");
    const all = sentsOfAll(r.blocks);
    const known = all.find((s: any) => s.t.includes("nineteenth century"));
    expect(known).toMatchObject({ lv: 3, from: ["knowledge"], bg: true });
    expect(all.find((s: any) => s.t === "You walked along them.").bg).toBeUndefined();
    expect(r.told.background).toBe(1);
    expect(JSON.stringify(r.blocks)).not.toContain("999 doors");
    expect(all.some((s: any) => s.t === "You walked to the gate.")).toBe(true);
    expect(r.report.checks.map((c) => c.kinds)).toEqual(["background 1", "background 1", "background 1"]);
    expect(r.told.cut).toBe(1);
    // (the short telling has no background)
    expect(JSON.stringify(r.short)).not.toContain("nineteenth");
  });
  it("one problem, then none: the REWRITE goes on the WRITE conversation with each problem marked sure, then a second CHECK", async () => {
    const { seen, caller, steps } = recorder();
    const r = await tellStory(sample(["STUB-PROBLEM: the temple."]), { call: caller, log: () => undefined });
    expect(steps()).toEqual(["write", "edit", "check 1", "rewrite 1", "check 2", "short 1", "short check 1"]);
    const rw = seen[3].messages;
    expect(rw[0].content.at(-1).text).toContain("THE JOB THE DRAFT WAS WRITTEN TO");
    expect(rw.map((m: any) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(rw[1].content[0].type).toBe("tool_use");
    expect(rw[2].content[0]).toMatchObject({ type: "tool_result", tool_use_id: rw[1].content[0].id });
    expect(rw[2].content[0].content).toContain("Block 3, sentence 1, no-source, sure. The words: It rained all day.");
    expect(rw[2].content[0].content).toContain("Fix only these. Change nothing else. Answer with tell_story, the whole story.");
    expect(r.ok && JSON.stringify(r.blocks).includes("rained")).toBe(false);
    expect(r.ok && r.told.cut).toBe(0);
  });
  it("never clean, and a short telling that lies: the EDIT, two REWRITEs, two SHORTs, eleven calls at most; the cuts take out what is still named", async () => {
    const { seen, caller, steps } = recorder();
    const r = await tellStory(sample(["STUB-STUBBORN STUB-SHORTLIE by the river."]), { call: caller, log: () => undefined });
    expect(steps()).toEqual(["write", "edit", "check 1", "rewrite 1", "check 2", "rewrite 2", "check 3", "short 1", "short check 1", "short 2", "short check 2"]);
    expect(seen[5].messages.map((m: any) => m.role)).toEqual(["user", "assistant", "user", "assistant", "user"]);
    expect(seen[9].messages.map((m: any) => m.role)).toEqual(["user", "assistant", "user"]);
    expect(seen[9].messages[2].content[0].content).toContain("A check of your short telling found these problems.");
    expect(seen[9].messages[2].content[0].content).toContain("Answer with tell_story, the whole short telling.");
    if (!r.ok) throw new Error("not told");
    expect(JSON.stringify(r.blocks)).not.toContain("999");
    expect(sentsOfAll(r.blocks).some((s: any) => s.t === "You walked along the river.")).toBe(true);
    expect(r.told.cut).toBe(1);
    expect(r.report.checks.map((c) => c.kinds)).toEqual(["no-source 1", "no-source 1", "no-source 1"]);
    // (the short: the snow goes; the first day's line, still named, becomes the story's first level 3 sentence)
    const short = sentsOfAll(r.short);
    expect(JSON.stringify(short)).not.toContain("snowed");
    expect(short[0]).toEqual({ t: "You kept 2 notes on Saturday, and the plan had Check in.", lv: 1, from: ["S2.1"] });
    expect([r.told.calls, r.told.shortCalls]).toEqual([11, 4]);
  });
  it("a problem the CHECK is not sure of stays; a sentence that leans on a longer length's is raised to it", async () => {
    const { caller } = recorder();
    const r = await tellStory(sample(["STUB-UNSURE STUB-LEANS at lunch."]), { call: caller, log: () => undefined });
    if (!r.ok) throw new Error("not told");
    const all = sentsOfAll(r.blocks);
    expect(all.find((s: any) => s.t === "The soup was hot.")).toMatchObject({ lv: 4 });
    expect(all.find((s: any) => s.t === "It was green.")).toMatchObject({ lv: 4 });
    expect([r.told.cut, r.report.raised, r.report.notSure]).toEqual([0, 1, 1]);
    expect(r.report.checks[0].notSure).toBe(1);
  });
  it("words the check names that are not in their paragraph, on a sentence that is not there: the paragraph is cut; a photo shown twice is shown once; quotes go", async () => {
    const { caller } = recorder();
    const r = await tellStory(sample(["STUB-WHOLE STUB-PHOTO STUB-QUOTE"]), { call: caller, log: () => undefined });
    if (!r.ok) throw new Error("not told");
    expect(JSON.stringify(r.blocks)).not.toContain("The boat left at dawn");
    expect(r.blocks.flatMap((b: any) => (b.type === "photos" ? b.ids : [])).filter((id: string) => id === "ph0").length).toBe(1);
    expect(sentsOfAll(r.blocks).some((s: any) => s.t === "You called it the best soup that night.")).toBe(true);
  });
  it("a short telling with no usable answer, a silent SHORT CHECK, or the day's ceiling during it: the story stands, each day's line from it by code", async () => {
    const a = recorder();
    const r = await tellStory(sample(["STUB-SHORTFAIL"]), { call: a.caller, log: () => undefined });
    expect(a.steps()).toEqual(["write", "edit", "check 1", "short 1"]);
    if (!r.ok) throw new Error("not told");
    expect(r.short).toEqual([{ type: "day", date: "2026-12-26", city: "Hué", photo: "ph0" }, { type: "para", sents: [{ t: "You kept 2 notes on Saturday, and the plan had Check in.", lv: 1, from: ["S2.1"] }] }]);
    expect([r.told.shortFallback, r.told.shortCalls]).toEqual([true, 1]);
    const silent = recorder((x) => (x.label.includes("short check") ? { ok: true, content: [], stop: "end_turn", measure: {} } : null));
    const s = await tellStory(sample(), { call: silent.caller, log: () => undefined });
    expect(silent.steps()).toEqual(["write", "edit", "check 1", "short 1", "short check 1"]);
    expect(s.ok && s.told.shortFallback).toBe(true);
    const ceiling = recorder((x) => (x.label.includes("short") ? { ok: false, why: "ceiling" } : null));
    const c = await tellStory(sample(), { call: ceiling.caller, log: () => undefined });
    expect(c.ok && c.told.shortFallback).toBe(true);
  });
  it("the lively telling: the same pipeline, the WRITE job with more life", async () => {
    const { seen, caller, steps } = recorder();
    const r = await tellStory(sample(), { call: caller, voice: "lively", log: () => undefined });
    expect(steps()).toEqual(["lively write", "lively edit", "lively check 1", "lively short 1", "lively short check 1"]);
    expect(seen[0].messages[0].content.at(-1).text).toContain("Tell it with more life");
    expect(r.ok && (r.blocks[1] as any).sents[0].t).toBe("Saturday first: you kept 2 notes, and the plan had Check in.");
    expect(r.ok && r.report.voice).toBe("lively");
  });
  it("no usable telling: one more try, then it could not be told; the day's ceiling stops at once", async () => {
    const a = recorder();
    const r = await tellStory(sample(["STUB-BROKEN"]), { call: a.caller, log: () => undefined });
    expect(r).toMatchObject({ ok: false, why: "check" });
    expect(a.steps()).toEqual(["write", "write again"]);
    const cutOff = recorder((x) => (x.stubTool === "tell_story" ? { ok: true, content: [{ type: "tool_use", id: "t", name: "tell_story", input: x.stub() }], stop: "max_tokens", measure: {} } : null));
    expect(await tellStory(sample(), { call: cutOff.caller, log: () => undefined })).toMatchObject({ ok: false, why: "check" });
    expect(cutOff.seen.length).toBe(2);
    const ceiling = recorder(() => ({ ok: false, why: "ceiling" }));
    const c = await tellStory(sample(), { call: ceiling.caller, log: () => undefined });
    expect(c).toMatchObject({ ok: false, why: "ceiling" });
    expect(ceiling.seen.length).toBe(1);
  });
  it("the EDIT: its story is what the checks read; no answer, a lost day or lost photos leave the draft standing", async () => {
    // (the edit answers with the draft, its first sentence reworded, on the day given)
    const answer = (date: string) => (x: any) => {
      if (!x.label.endsWith(" edit")) return null;
      const blocks = JSON.parse(JSON.stringify(x.stub().blocks));
      blocks.find((b: any) => b.type === "day").date = date;
      blocks.find((b: any) => b.type === "para").sents[0].t = "You walked to the gate after breakfast.";
      return { ok: true, content: [{ type: "tool_use", id: "e1", name: "tell_story", input: { blocks } }], stop: "tool_use", measure: {} };
    };
    const taken = recorder(answer("2026-12-26"));
    const a = await tellStory(sample(), { call: taken.caller, log: () => undefined });
    expect(taken.seen[2].label).toContain("check 1");
    expect(taken.seen[2].messages[0].content.at(-1).text).toContain("You walked to the gate after breakfast.");
    expect(a.report.edited).toBe(true);
    const lostDay = recorder(answer("2026-12-27"));
    const b = await tellStory(sample(), { call: lostDay.caller, log: () => undefined });
    expect(lostDay.seen[2].messages[0].content.at(-1).text).toContain("You kept 2 notes on Saturday");
    expect([b.ok, b.report.edited]).toEqual([true, false]);
    const silent = recorder((x) => (x.label.endsWith(" edit") ? { ok: true, content: [], stop: "end_turn", measure: {} } : null));
    const c = await tellStory(sample(), { call: silent.caller, log: () => undefined });
    expect(silent.steps()).toEqual(["write", "edit", "check 1", "short 1", "short check 1"]);
    expect([c.ok, c.report.edited]).toEqual([true, false]);
    const five = [{ type: "day", date: "2026-12-26" }, { type: "photos", ids: ["P01", "P02", "P03"] }, { type: "photos", ids: ["P04", "P05"] }];
    expect(editKeeps(five, [{ type: "day", date: "2026-12-26" }, { type: "photos", ids: ["P01", "P02", "P03", "P04"] }])).toBe(true);
    expect(editKeeps(five, [{ type: "day", date: "2026-12-26" }, { type: "photos", ids: ["P01", "P02", "P03"] }])).toBe(false);
    expect(editKeeps(five, [{ type: "photos", ids: ["P01", "P02", "P03", "P04", "P05"] }])).toBe(false);
  });
  it("a CHECK that never answers: the telling is never shown", async () => {
    const q = recorder((x) => (x.stubTool === "report_problems" ? { ok: true, content: [], stop: "end_turn", measure: {} } : null));
    const r = await tellStory(sample(), { call: q.caller, log: () => undefined });
    expect(r).toMatchObject({ ok: false, why: "check" });
    expect(q.steps()).toEqual(["write", "edit", "check 1", "check 1 again"]);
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
    expect(v.sections.map((x: any) => [x.key, x.state, x.lively])).toEqual([["s:2026-12-16", "done", null], ["s:2026-12-20", "done", null]]);
    // (the sources stay on the server, as audit ids; the short telling names story sentences)
    const para = v.sections[0].blocks.find((b: any) => b.type === "para");
    expect(para.sents.flatMap((x: any) => x.from).every((f: string) => /^(note|line|photo|tour|sheet):/.test(f))).toBe(true);
    expect(v.sections[0].short.find((b: any) => b.type === "para").sents[0].from[0]).toMatch(/^S\d+\.\d+$/);
  });
  it("what the phone is sent: the stretches, their days and photos, sentences with levels, the short telling, every photo, the notes of each day, what was read; never a sentence's sources", async () => {
    const g = await request(app).get(`/api/trip-summaries/${id}`).set(as("Ken"));
    expect(g.status).toBe(200);
    const b = g.body;
    expect([b.status, b.toldThrough, b.tripOver, b.changed, b.more, b.none, b.telling]).toEqual(["done", "2026-12-21", true, false, null, null, null]);
    expect(b.stretches.map((s: any) => [s.key, s.heading, s.dates, s.state, s.changed, s.lively])).toEqual([
      ["s:2026-12-16", "Hanoi and Ha Long Bay", "Wednesday Dec 16 to Saturday Dec 19", "done", false, null],
      ["s:2026-12-20", "Hanoi and Hué", "Sunday Dec 20 to Monday Dec 21", "done", false, null]]);
    const s1 = b.stretches[0];
    expect(s1.blocks[0]).toEqual({ type: "day", date: "2026-12-16", city: "Hanoi", heading: "Wednesday, Dec 16 · Hanoi", photo: ex.photo.p1 });
    expect(s1.blocks[1].sents.map((x: any) => Object.keys(x).sort().join(","))).toEqual(["bg,lv,t", "bg,lv,t"]);
    expect(s1.blocks[1].sents.map((x: any) => [x.lv, x.bg])).toEqual([[3, false], [4, false]]);
    expect(s1.blocks.filter((x: any) => x.type === "day").map((x: any) => x.date)).toEqual(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]);
    const photos = s1.blocks.filter((x: any) => x.type === "photos").flatMap((x: any) => x.photos);
    expect(photos.map((p: any) => ex.label[p.id])).toEqual(["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8", "p9", "p10", "p11"]);
    expect(photos.every((p: any) => p.url.startsWith(`/api/trip-photos/image/${p.id}/full?t=`) && p.width === 1600 && p.height === 1200)).toBe(true);
    expect(s1.photosAll.map((p: any) => [ex.label[p.id], p.date])).toEqual([["p1", "2026-12-16"], ["p2", "2026-12-16"], ["p3", "2026-12-16"], ["p4", "2026-12-17"], ["p5", "2026-12-17"], ["p6", "2026-12-17"], ["p7", "2026-12-18"], ["p8", "2026-12-18"], ["p9", "2026-12-18"], ["p10", "2026-12-19"], ["p11", "2026-12-19"]]);
    expect(s1.short.filter((x: any) => x.type === "day").map((x: any) => x.date)).toEqual(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]);
    expect(s1.short.filter((x: any) => x.type === "para").map((x: any) => x.sents[0])).toEqual(["Wednesday", "Thursday", "Friday", "Saturday"].map((d) => ({ t: `${d}, in a line.`, lv: 1, bg: false })));
    expect(Object.keys(s1.notes)).toEqual(["2026-12-16", "2026-12-17", "2026-12-18"]);
    expect(s1.notes["2026-12-18"].map((n: any) => ex.label[n.id])).toEqual(["n6", "n7"]);   // (n5, Scout's kept answer, is not one of his notes)
    expect(s1.told).toEqual({ notes: 6, photosIn: 11, photosAll: 11, tour: true, tourName: "Trailways", sheet: false, background: false });
    const json = JSON.stringify(b);
    expect(json).not.toMatch(/"from":\[/);
    expect(json).not.toMatch(/note:|line:|photo:|sheet:|tour:|"S\d+\.\d+"/);
    expect(json).not.toContain("Her section");
    const l = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(l.body).toEqual({ story: { id, status: "done", toldThrough: "2026-12-21", changed: false, more: null, telling: null }, none: null, tripOver: true });
  });
  it("tapped again after the run ended, with nothing new: nothing is told and no version is made", async () => {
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
      expect(JSON.stringify(v3.sections[0].short)).toBe(JSON.stringify(before.short));
      const s = (await view(id)).stretches[0];
      expect([s.state, s.why]).toEqual(["couldnt", "check"]);
      expect(s.blocks.length).toBeGreaterThan(0);
    } finally { await prisma.tripNote.delete({ where: { id: n.id } }); }
  });
  it("Tell it lively: every stretch with a telling is told lively as a run, the plain telling untouched; asked again, nothing more", async () => {
    const v3 = await latest(id);
    expect((await request(app).post(`/api/trip-summaries/${id}/voice`).set(as("Ken")).send({ voice: "loud" })).status).toBe(400);
    const r = await request(app).post(`/api/trip-summaries/${id}/voice`).set(as("Ken")).send({ voice: "lively" });
    expect(r.status).toBe(201);
    const v4 = await settle(id);
    expect([v4.number, v4.how, v4.ask, v4.status]).toEqual([4, "voice", "lively", "done"]);
    expect(v4.sections.map((x: any) => [x.key, x.state, x.lively.state])).toEqual([["s:2026-12-16", "done", "done"], ["s:2026-12-20", "done", "done"]]);
    for (let i = 0; i < 2; i++) expect(JSON.stringify(v4.sections[i].blocks)).toBe(JSON.stringify(v3.sections[i].blocks));
    const s = (await view(id)).stretches[0];
    expect(s.lively.state).toBe("done");
    expect(s.lively.blocks[1].sents[0].t).toBe("Wednesday first: you kept 2 notes, and the plan had Arrive in Hanoi.");
    expect(s.blocks[1].sents[0].t).toBe("You kept 2 notes on Wednesday, and the plan had Arrive in Hanoi.");
    expect(s.lively.short.filter((x: any) => x.type === "day").length).toBe(4);
    expect(s.lively.told.background).toBe(false);
    expect(JSON.stringify(s.lively)).not.toMatch(/"from":\[/);
    const again = await request(app).post(`/api/trip-summaries/${id}/voice`).set(as("Ken")).send({ voice: "lively" });
    expect([again.status, again.body.started]).toEqual([200, false]);
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: id } })).toBe(4);
  });
  it("another day over: more days are offered, told alone in both voices, and every earlier stretch is carried as it was", async () => {
    const v4 = await latest(id);
    const hue = await prisma.city.findFirst({ where: { tripId: ex.tripId, name: "Hué" } });
    await prisma.day.create({ data: { tripId: ex.tripId, cityId: hue.id, date: new Date("2026-12-22T00:00:00Z") } });
    await prisma.trip.update({ where: { id: ex.tripId }, data: { endDate: new Date("2026-12-22T00:00:00Z") } });
    await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, authorName: "Ken", clientId: `${TAG}-d22`, original: "Rain again, a long lunch.", text: "Rain again, a long lunch.", dayDate: "2026-12-22" } });
    const l = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(l.body.story.more).toEqual({ days: 1 });
    const r = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
    expect(r.status).toBe(201);
    const v5 = await settle(id);
    expect([v5.number, v5.how]).toEqual([5, "new-days"]);
    expect(v5.sections.map((x: any) => [x.key, x.state, x.lively.state])).toEqual([["s:2026-12-16", "done", "done"], ["s:2026-12-20", "done", "done"], ["s:2026-12-22", "done", "done"]]);
    for (let i = 0; i < 2; i++) expect(JSON.stringify(v5.sections[i])).toBe(JSON.stringify(v4.sections[i]));
    const b = await view(id);
    expect([b.more, b.toldThrough, b.stretches[2].heading, b.stretches[2].dates]).toEqual([null, "2026-12-22", "Hué", "Tuesday Dec 22"]);
  });
  it("again, once the story holds a lively telling: the stretch is told again in both voices", async () => {
    await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: who.Ken.id, authorName: "Ken", clientId: `${TAG}-d22b`, original: "The river was brown after the rain.", text: "The river was brown after the rain.", dayDate: "2026-12-22" } });
    const r = await request(app).post(`/api/trip-summaries/${id}/again`).set(as("Ken")).send({ key: "s:2026-12-22" });
    expect(r.status).toBe(201);
    const v6 = await settle(id);
    expect([v6.number, v6.how]).toEqual([6, "again"]);
    const s = v6.sections[2];
    expect([s.state, s.lively.state, s.told.notes, s.lively.told.notes]).toEqual(["done", "done", 2, 2]);
    expect(s.lively.blocks[1].sents[0].t).toMatch(/^Tuesday first: you kept 2 notes/);
    expect(s.blocks[1].sents[0].t).toMatch(/^You kept 2 notes on Tuesday/);
  });
  it("a run left writing six minutes reads stopped; Try again tells the rest in the same version", async () => {
    const v6 = await latest(id);
    const sections = v6.sections.map((x: any) => (x.key === "s:2026-12-22" ? { ...x, state: "writing", blocks: [], short: null, told: null } : x));
    const v7 = await prisma.tripSummaryVersion.create({ data: { summaryId: id, number: 7, status: "writing", how: "new-days", sections, leftOut: [], noteIds: [], photoIds: [] } });
    await prisma.$executeRaw`UPDATE trip_summary_versions SET updated_at = now() - interval '7 minutes' WHERE id = ${v7.id}`;
    const b = await view(id);
    expect([b.status, b.telling, b.more]).toEqual(["stopped", { from: "2026-12-22", to: "2026-12-22" }, null]);
    const r = await request(app).post(`/api/trip-summaries/${id}/rest`).set(as("Ken"));
    expect(r.body.started).toBe(true);
    await settled(v7.id);
    const done = await prisma.tripSummaryVersion.findUnique({ where: { id: v7.id } });
    expect(done.status).toBe("done");
    expect(done.sections[2].state).toBe("done");
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: id } })).toBe(7);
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
