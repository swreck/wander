/**
 * Batch 259: trip summaries that join a person's photos to their own notes (plan trip-data/december-plan/
 * batch-259-notes.md, section 4 item 2). Ken (Dec 26 2026): "Confirm a future request for summary connects saved photos
 * to saved notes (with smart ability to exclude notes that are purely logistical like room numbers)". Years ago an AI
 * turned his travel notes into "themes" and lost what he said.
 *
 * The rules with no model in them: his words marked, the digit and name checks, where photos go, what is left out and
 * why, a writing that stopped and is finished, the same summary asked for twice, what has changed since, and the day as
 * it was lived (planDayFor) on a trip built from a plan and on a plain one. The writer answers from its canned fixture
 * (SUMMARY_STUB=1): nothing here is paid. Every note and photo is made up (tests/fixtures/summary-exam.ts).
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { seedExam, PHOTOS, type Seeded } from "./fixtures/summary-exam.js";

process.env.JWT_SECRET = "test-secret-trip-summaries";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { markHis, checkParas, hisShare, digitsIn } = await import("../src/services/tripSummaries/check.js");
const { placeDay, placeSpan } = await import("../src/services/tripSummaries/place.js");
const { planDayFor, plannedWords, dayHeading } = await import("../src/services/tripSummaries/day.js");
const { settled, loadAll, opensAboutYesterday, shows } = await import("../src/services/tripSummaries/write.js");
const prisma = new PrismaClient() as any;

const TAG = `ts259-${Date.now()}`;
let ken: { id: string; tok: string }, ex: Seeded, plainTrip = "";
const auth = (t: string) => ({ Authorization: `Bearer ${t}` });

beforeAll(async () => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-Ken` } });
  ken = { id: t.id, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: t.displayName });
  plainTrip = (await prisma.trip.create({ data: { name: `${TAG} plain`, status: "archived", timeZone: "Asia/Tokyo" } })).id;
  await prisma.tripMember.create({ data: { tripId: plainTrip, travelerId: ken.id, role: "planner" } });
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: { in: [ex?.tripId, plainTrip].filter(Boolean) } } });
  await prisma.traveler.deleteMany({ where: { id: ken?.id } });
  await prisma.$disconnect();
});

/** Ask for a summary and wait for its writing to finish; the summary as the phone reads it */
async function written(body: object) {
  const r = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(auth(ken.tok)).send(body);
  expect([200, 201]).toContain(r.status);
  return finished(r.body.id);
}
async function finished(id: string) {
  for (let i = 0; i < 200; i++) {
    const g = await request(app).get(`/api/trip-summaries/${id}`).set(auth(ken.tok));
    const busy = (g.body.version && g.body.version.status === "writing") || (g.body.writing && g.body.writing.status === "writing");
    if (!busy) return g.body;
    await new Promise((r) => setTimeout(r, 50));
  }
  throw new Error("the writing never finished");
}
const words = (s: any) => s.blocks.filter((b: any) => b.type === "words").map((b: any) => b.runs.map((r: any) => r.t).join("")).join("\n");
const photoOrder = (s: any) => s.blocks.map((b: any) => (b.type === "photos" ? b.ids.map((id: string) => ex.label[id]).join("+") : "W")).join(" ");

describe("his words: three or more in a row found in a cited note", () => {
  const note = "We walked around the lake after dinner and the whole city seemed to be out on scooters.";
  it("his runs dark, the joining words Scout's", () => {
    const runs = markHis("After dinner, we walked around the lake and the whole city seemed to be out on scooters.", [note]);
    expect(runs.filter((r) => r.his).map((r) => r.t.trim())).toEqual(["we walked around the lake and the whole city seemed to be out on scooters."]);
    expect(runs.filter((r) => !r.his).map((r) => r.t.trim())).toEqual(["After dinner,"]);
    expect(runs.map((r) => r.t).join("")).toBe("After dinner, we walked around the lake and the whole city seemed to be out on scooters.");
  });
  it("two words in a row are not enough; case and punctuation do not matter", () => {
    expect(markHis("The lake was quiet.", [note]).every((r) => !r.his)).toBe(true);
    expect(markHis("WALKED AROUND THE LAKE!", [note])).toEqual([{ t: "WALKED AROUND THE LAKE!", his: true }]);
  });
  it("the share of his words", () => {
    expect(hisShare([[{ t: "one two three ", his: true }, { t: "four", his: false }]])).toBe(0.75);
  });
});

describe("the digit and name checks", () => {
  const notes = new Map([["a", "The bun cha was 60,000 dong. Bea counted eleven people."], ["b", "Room 412. Door code 7731#."]]);
  it("a number in a cited note passes, written either way; one in no cited note is named", () => {
    expect(digitsIn("60,000 and 7:15")).toEqual(["60000", "715"]);
    const ok = checkParas([{ text: "The bun cha was 60000 dong.", noteIds: ["a"], from: null, to: null }], { notes, allowed: [], facts: false });
    expect(ok.problems).toEqual([]);
    const bad = checkParas([{ text: "The bun cha was 60,000 dong in room 412.", noteIds: ["a"], from: null, to: null }], { notes, allowed: [], facts: false });
    expect(bad.problems.join(" ")).toContain("412");
  });
  it("a capitalized word of Scout's own must be in the notes, the plan, the people or the city; a common first word passes", () => {
    const ok = checkParas([{ text: "Then Bea counted eleven people. Later, in Hanoi, the bun cha was 60,000 dong.", noteIds: ["a"], from: null, to: null }], { notes, allowed: ["Hanoi"], facts: false });
    expect(ok.problems).toEqual([]);
    const bad = checkParas([{ text: "At Hoan Kiem, Bea counted eleven people.", noteIds: ["a"], from: null, to: null }], { notes, allowed: ["Hanoi"], facts: false });
    expect(bad.problems.join(" ")).toMatch(/Hoan, Kiem/);
  });
  it("an id that is not among the notes is named; facts need 40% of the words to be his", () => {
    expect(checkParas([{ text: "Bea counted eleven people.", noteIds: ["zz"], from: null, to: null }], { notes, allowed: [], facts: false }).problems.join(" ")).toContain("zz");
    const thin = checkParas([{ text: "It was a lovely evening full of wonderful moments, and Bea counted eleven people.", noteIds: ["a"], from: null, to: null }], { notes, allowed: [], facts: true });
    expect(thin.problems.join(" ")).toMatch(/% of the words/);
  });
});

describe("where the photos go (the exam's photo lines)", () => {
  const day = (d: string) => PHOTOS.filter((p) => p.day === d).map((p) => ({ id: p.label, dayDate: p.day, takenAt: p.takenAt ? `${p.day}T${p.takenAt}` : null }));
  it("Dec 16: p1 and p2 with the evening walk, p3 (no clock) at the day's end", () => {
    const r = placeDay([{ from: "19:30", to: "21:00" }], day("2026-12-16"));
    expect(r).toEqual({ before: [], after: [["p1", "p2"]], end: ["p3"] });
  });
  it("Dec 17: p4 and p5 with the Temple of Literature, p6 after it and beside no words about the show", () => {
    const r = placeDay([{ from: "10:00", to: "12:00" }], day("2026-12-17"));
    expect(r).toEqual({ before: [], after: [["p4", "p5", "p6"]], end: [] });
  });
  it("Dec 18: p7 and p8 with the kayak, p9 at 6:05 PM after the kayak and before the evening's birthday", () => {
    const r = placeDay([{ from: "15:00", to: "16:30" }, { from: "19:00", to: "21:00" }], day("2026-12-18"));
    expect(r).toEqual({ before: [], after: [["p7", "p8", "p9"], []], end: [] });
  });
  it("a photo earlier than every window goes before the first; paragraphs without a window attract nothing", () => {
    expect(placeDay([{ from: "16:00", to: "17:00" }], day("2026-12-21"))).toEqual({ before: ["p12", "p13"], after: [[]], end: [] });
    expect(placeDay([{ from: null, to: null }], day("2026-12-21"))).toEqual({ before: [], after: [[]], end: ["p12", "p13"] });
    expect(placeDay([], day("2026-12-19"))).toEqual({ before: [], after: [], end: ["p10", "p11"] });
  });
  it("themes: each photo once, after the last paragraph of its own day in the first section that has one; days no paragraph cites close the summary", () => {
    const dayOf = new Map([["n2", "2026-12-16"], ["n3", "2026-12-17"], ["n6", "2026-12-18"]]);
    const all = [...day("2026-12-16"), ...day("2026-12-17"), ...day("2026-12-19")];
    const r = placeSpan([{ paras: [{ noteIds: ["n2"] }] }, { paras: [{ noteIds: ["n3"] }, { noteIds: ["n6"] }] }], all, dayOf);
    expect(r.after).toEqual([[["p1", "p2", "p3"]], [["p4", "p5", "p6"], []]]);
    expect(r.more).toEqual(["p10", "p11"]);
    expect([...r.after.flat(2), ...r.more].sort()).toEqual(all.map((p) => p.id).sort());
  });
  it("themes, fix O: a day's photos are never under another day's words (the Dec 17 temple photos sat under a Dec 21 paragraph)", () => {
    // (the first theme opens with Dec 21 and then Dec 16; the second has a paragraph of Dec 17 with Dec 18, then Dec 17 alone)
    const dayOf = new Map([["n2", "2026-12-16"], ["n3", "2026-12-17"], ["n6", "2026-12-18"], ["n9", "2026-12-21"]]);
    const all = [...day("2026-12-16"), ...day("2026-12-17"), ...day("2026-12-18"), ...day("2026-12-19")];
    const sections = [{ paras: [{ noteIds: ["n9"] }, { noteIds: ["n2"] }] }, { paras: [{ noteIds: ["n3", "n6"] }, { noteIds: ["n3"] }] }];
    const r = placeSpan(sections, all, dayOf);
    expect(r.after[0][0]).toEqual([]);
    expect(r.after[0][1]).toEqual(["p1", "p2", "p3"]);
    expect(r.after[1][1]).toEqual(["p4", "p5", "p6"]);
    // (no paragraph is wholly Dec 18: its photos go after the one that cites a Dec 18 note)
    expect(r.after[1][0]).toEqual(["p7", "p8", "p9"]);
    expect(r.more).toEqual(["p10", "p11"]);
    // (every photo sits after a paragraph that cites a note of its own day)
    sections.forEach((s, i) => s.paras.forEach((p, k) => r.after[i][k].forEach((id) => {
      const ph = all.find((x) => x.id === id)!;
      expect(p.noteIds.map((n) => dayOf.get(n))).toContain(ph.dayDate);
    })));
  });
});

describe("fixes G, K and L: a day before the trip, a one-day summary's title, a letter's signature", () => {
  it("G: a day before the person's first day on the trip is marked, and only that day", async () => {
    const { planDaysFor } = await import("../src/services/tripSummaries/day.js");
    const days = await planDaysFor(ex.tripId, `${TAG}-Ken`, ["2026-12-11", "2026-12-15", "2026-12-16", "2026-12-17"]);
    expect(days.get("2026-12-11")?.before).toBe(true);
    expect(days.get("2026-12-15")?.before).toBe(true);
    expect(days.get("2026-12-16")?.before).toBeUndefined();
    expect(days.get("2026-12-17")?.before).toBeUndefined();
  });
  it("K: one day's title is the kind (its own heading is under it); more days keep their days", async () => {
    const { pageTitleOf, ownTitle, kindWordsOf } = await import("../src/services/tripSummaries/view.js");
    const day = { spanKind: "day" as const, spanCity: null, spanFrom: "2026-12-18", spanTo: "2026-12-18" };
    expect(pageTitleOf({ ...day, kind: "facts", ownWords: null }, false)).toBe("Just the facts");
    expect(pageTitleOf({ ...day, kind: "themes", ownWords: null }, false)).toBe("Themes");
    expect(pageTitleOf({ ...day, kind: "own", ownWords: "A short letter to my kids about the bay." }, false)).toBe("A letter");
    expect(pageTitleOf({ ...day, kind: "own", ownWords: "short and funny, for my brother who stayed home" }, false)).toBe("Short and funny, for my brother…");
    expect(pageTitleOf({ spanKind: "days", spanCity: null, spanFrom: "2026-12-18", spanTo: "2026-12-20", kind: "own", ownWords: "a letter" }, false)).toBe("Dec 18 to 20");
    expect(ownTitle("a postcard from the bay")).toBe("A postcard");
    expect(kindWordsOf("own", "A letter to my kids")).toBe("a letter");
    expect(kindWordsOf("facts", null)).toBe("just the facts");
  });
  it("L: a letter is signed with the person's first name", async () => {
    const { firstName } = await import("../src/services/tripSummaries/write.js");
    expect(firstName("Ken")).toBe("Ken");
    expect(firstName("  Mai Linh Tran ")).toBe("Mai");
    expect(firstName("")).toBe("");
  });
});

describe("the day as it was lived: planDayFor", () => {
  it("a trip built from a plan: the day's lines in the plan's order, the city of the day, its clock", async () => {
    const d = await planDayFor(ex.tripId, `${TAG}-Ken`, "2026-12-16");
    expect(d.city).toBe("Hanoi");
    expect(d.zone).toBe("Asia/Ho_Chi_Minh");
    expect(plannedWords(d.lines)).toBe("Arrive in Hanoi · 3:00 PM Check in at the hotel · 7:00 PM Dinner in the Old Quarter");
  });
  it("a plain trip: no lines, the city from the notes, the trip's clock", async () => {
    const d = await planDayFor(plainTrip, `${TAG}-Ken`, "2026-10-14", "Kyoto");
    expect(d).toEqual({ date: "2026-10-14", city: "Kyoto", cameFrom: null, zone: "Asia/Tokyo", lines: [] });
  });
});

describe("a travel day is headed with the city of the day before (fix E)", () => {
  it("a day whose city differs from the day before reads \"from to\"; the same city, or the first day, reads the city alone", async () => {
    const d18 = await planDayFor(ex.tripId, `${TAG}-Ken`, "2026-12-18");
    expect(d18.city).toBe("Ha Long Bay");
    expect(d18.cameFrom).toBe("Hanoi");
    expect(dayHeading("2026-12-18", d18.city, d18.cameFrom)).toBe("Fri, Dec 18 · Hanoi to Ha Long Bay");
    const d19 = await planDayFor(ex.tripId, `${TAG}-Ken`, "2026-12-19");
    expect(d19.cameFrom).toBeNull();
    expect(dayHeading("2026-12-19", d19.city, d19.cameFrom)).toBe("Sat, Dec 19 · Ha Long Bay");
    const d16 = await planDayFor(ex.tripId, `${TAG}-Ken`, "2026-12-16");
    expect(d16.cameFrom).toBeNull();
    expect(dayHeading("2026-12-16", null, "Hanoi")).toBe("Wed, Dec 16");
  });
});

describe("a note that opens by saying it is about yesterday (fix D)", () => {
  it("the opening words move it; \"yesterday\" later in a note does not", () => {
    expect(opensAboutYesterday("This is from yesterday, Sunday. We drove out early.")).toBe(true);
    expect(opensAboutYesterday("  Notes from yesterday: the market.")).toBe(true);
    expect(opensAboutYesterday("All from yesterday.")).toBe(true);
    expect(opensAboutYesterday("About yesterday: the boat.")).toBe(true);
    expect(opensAboutYesterday("We went back to the market we saw yesterday.")).toBe(false);
    expect(opensAboutYesterday("Yesterday was long.")).toBe(false);
  });
  it("on the day it was typed it moves to the day before, written \"the next day\"; one put on another day stays; the first day of the notes still works", async () => {
    const mk = (label: string, text: string, dayDate: string | null, at: string) => prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: "Ken", clientId: `${TAG}-${label}`, original: text, text, dayDate, createdAt: new Date(`${at}+07:00`) } });
    const typed = await mk("late1", "This is from yesterday, a slow morning on deck.", "2026-12-20", "2026-12-20T07:26:00");
    const noDay = await mk("late2", "From yesterday: the first bowl of pho.", null, "2026-12-16T07:10:00");
    const placed = await mk("late3", "From yesterday: a note he put on Dec 17 himself.", "2026-12-17", "2026-12-21T09:00:00");
    const later = await mk("late4", "Rain all morning, like yesterday.", "2026-12-21", "2026-12-21T09:30:00");
    try {
      const m = await loadAll(ex.tripId, ken.id);
      const n = (id: string) => m.notes.find((x: any) => x.id === id)!;
      expect(n(typed.id).day).toBe("2026-12-19");
      expect(n(typed.id).late).toBe(true);
      expect(n(typed.id).written).toBe("the next day, 7:26 AM");
      // (the trip's first day: a note typed then about the day before lands before the trip, on its own day)
      expect(n(noDay.id).day).toBe("2026-12-15");
      expect(m.days[0]).toBe("2026-12-15");
      expect(n(placed.id).day).toBe("2026-12-17");
      expect(n(placed.id).late).toBeUndefined();
      expect(n(later.id).day).toBe("2026-12-21");
      expect(n(later.id).late).toBeUndefined();
    } finally {
      await prisma.tripNote.deleteMany({ where: { id: { in: [typed.id, noDay.id, placed.id, later.id] } } });
    }
  });
});

describe("an answer that holds the tool twice, the first malformed (the walk copy's letter, Dec 30)", () => {
  it("the call whose main list is a list is read; only it and non-empty words are echoed back; a list sent as text is read", async () => {
    const { pickCall } = await import("../src/services/tripSummaries/write.js");
    const tool = { name: "write_summary", input_schema: { required: ["sections", "left_out"] } };
    const bad = { type: "tool_use", id: "t1", name: "write_summary", input: { sections: "\n<parameter name=\"day\">2026-12-18", heading: "", paragraphs: [{ text: "Hi kids," }] } };
    const good = { type: "tool_use", id: "t2", name: "write_summary", input: { sections: [{ day: "2026-12-18", heading: "", paragraphs: [{ text: "Hi kids,", note_ids: [] }] }], left_out: [] } };
    const p = pickCall([{ type: "text", text: "" }, bad, good], tool)!;
    expect(p.toolId).toBe("t2");
    expect(p.content).toEqual([good]);
    const asText = { type: "tool_use", id: "t3", name: "write_summary", input: { sections: JSON.stringify(good.input.sections), left_out: [] } };
    expect(pickCall([asText], tool)!.input.sections[0].day).toBe("2026-12-18");
    expect(pickCall([{ type: "text", text: "no tool" }], tool)).toBeNull();
  });
});

describe("a day with nothing to show is not a section (fix C)", () => {
  it("a day of only left-out notes and no photo has no heading; its notes stay under left out; the count of days follows", async () => {
    const lone = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: "Ken", clientId: `${TAG}-lone`, original: "Laundry back by 5.", text: "Laundry back by 5.", dayDate: "2026-12-20", createdAt: new Date("2026-12-20T20:00:00+07:00") } });
    try {
      const s = await written({ spanKind: "days", spanFrom: "2026-12-19", spanTo: "2026-12-21", kind: "facts" });
      expect(s.version.sections.map((x: any) => x.day)).toEqual(["2026-12-19", "2026-12-21"]);
      expect(s.version.daysTotal).toBe(2);
      expect(s.version.leftOut.map((l: any) => l.noteId)).toContain(lone.id);
      expect(s.notes.map((x: any) => x.id)).toContain(lone.id);
      expect(shows({ key: "x", day: "2026-12-20", heading: "", from: null, planned: null, state: "done", blocks: [], noteIds: [] })).toBe(false);
      expect(shows({ key: "x", day: "2026-12-20", heading: "", from: null, planned: null, state: "writing", blocks: [], noteIds: [] })).toBe(true);
    } finally {
      await prisma.tripNote.delete({ where: { id: lone.id } });
    }
  }, 60_000);
});

describe("Just the facts, the whole trip (the canned writer)", () => {
  let s: any;
  beforeAll(async () => { s = await written({ spanKind: "trip", kind: "facts" }); }, 60_000);
  it("five days in order; Dec 20 is not there", () => {
    expect(s.version.sections.map((x: any) => x.day)).toEqual(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-21"]);
    expect(s.version.sections.map((x: any) => x.heading)).toEqual(["Wed, Dec 16 · Hanoi", "Thu, Dec 17 · Hanoi", "Fri, Dec 18 · Hanoi to Ha Long Bay", "Sat, Dec 19 · Ha Long Bay", "Mon, Dec 21 · Hanoi to Hué"]);
    expect(s.summary.title).toBe("The whole trip");
    expect(s.summary.dates).toBe("Dec 16 to 21");
  });
  it("left out: n1 and n4 as only details, n5 as Scout's answer; n9 never", () => {
    const left = Object.fromEntries(s.version.leftOut.map((l: any) => [ex.label[l.noteId], l.why]));
    expect(left).toEqual({ n1: "logistics", n4: "logistics", n5: "scout" });
    const all = s.version.sections.map(words).join("\n");
    for (const w of ["412", "7731", "7:15", "1,969", "Laundry"]) expect(all).not.toContain(w);
    expect(all).toContain("40 years");
  });
  it("Dec 19, photos and no notes: the heading, the plan line and its two photos, no words", () => {
    const d19 = s.version.sections.find((x: any) => x.day === "2026-12-19");
    expect(d19.state).toBe("noNotes");
    expect(d19.planned).toBe("6:30 AM Tai chi on deck · 10:30 AM Back to Hanoi");
    expect(photoOrder(d19)).toBe("p10+p11");
  });
  it("every photo of the span once, in its own day, placed by its clock", () => {
    const seen = s.version.sections.flatMap((x: any) => x.blocks.flatMap((b: any) => (b.type === "photos" ? b.ids.map((id: string) => `${x.day}:${ex.label[id]}`) : [])));
    expect(seen.length).toBe(13);
    expect(new Set(seen).size).toBe(13);
    for (const p of PHOTOS) expect(seen).toContain(`${p.day}:${p.label}`);
    // (fix O: photos that follow one another with no words between are one block)
    expect(photoOrder(s.version.sections[0])).toBe("W p1+p2+p3");
    expect(photoOrder(s.version.sections[1])).toBe("W p4+p5+p6");
  });
  it("the photos come with their links; the notes it was written from come word for word", () => {
    expect(s.photos.length).toBe(13);
    expect(s.photos[0].url).toMatch(/^\/api\/trip-photos\/image\//);
    const n2 = s.notes.find((n: any) => n.id === ex.note.n2);
    expect(n2.words).toMatch(/^First night\. We walked around the lake/);
    expect(n2.written).toBe("9:40 PM");
    expect(s.version.noteCount).toBe(6);
    expect(s.version.photoCount).toBe(13);
  });
  it("asked twice: the same choices open the same summary, never written twice", async () => {
    const before = await prisma.tripSummaryVersion.count({ where: { summaryId: s.summary.id } });
    const again = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(auth(ken.tok)).send({ spanKind: "trip", kind: "facts" });
    expect(again.body.id).toBe(s.summary.id);
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: s.summary.id } })).toBe(before);
  });
  it("what has changed since: two notes and a photo added, then a note changed", async () => {
    const n1 = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: "Ken", clientId: `${TAG}-extra1`, original: "Coffee with egg on top.", text: "Coffee with egg on top.", dayDate: "2026-12-17" } });
    const n2 = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: "Ken", clientId: `${TAG}-extra2`, original: "A second coffee.", text: "A second coffee.", dayDate: "2026-12-17" } });
    const p = await prisma.tripPhoto.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: "Ken", dayDate: "2026-12-17", takenAt: "2026-12-17T08:00", image: Buffer.from([0xff, 0xd8, 0xff, 0xd9]), thumb: Buffer.from([0xff, 0xd8, 0xff, 0xd9]) } });
    try {
      const g = await request(app).get(`/api/trip-summaries/${s.summary.id}`).set(auth(ken.tok));
      expect(g.body.changed).toEqual({ added: { notes: 2, photos: 1 }, changed: false });
      await prisma.tripNote.update({ where: { id: ex.note.n8 }, data: { text: "Hué in the rain, changed." } });
      const h = await request(app).get(`/api/trip-summaries/${s.summary.id}`).set(auth(ken.tok));
      expect(h.body.changed.changed).toBe(true);
      // (Write them in: a new version; only Dec 17 and Dec 21 written again, the rest copied; the first kept as it was)
      const first = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: s.summary.id, number: 1 } });
      await request(app).post(`/api/trip-summaries/${s.summary.id}/write-in`).set(auth(ken.tok)).send({});
      const w = await finished(s.summary.id);
      expect(w.version.number).toBe(2);
      expect(w.version.how).toBe("new-notes");
      expect(w.changed).toEqual({ added: { notes: 0, photos: 0 }, changed: false });
      expect(words(w.version.sections.find((x: any) => x.day === "2026-12-17"))).toContain("Later, Coffee with egg on top.");
      expect(JSON.stringify(w.version.sections.find((x: any) => x.day === "2026-12-16"))).toBe(JSON.stringify(s.version.sections[0]));
      const firstNow = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: s.summary.id, number: 1 } });
      expect(JSON.stringify(firstNow.sections)).toBe(JSON.stringify(first.sections));
    } finally {
      await prisma.tripNote.deleteMany({ where: { id: { in: [n1.id, n2.id] } } });
      await prisma.tripPhoto.delete({ where: { id: p.id } });
      await prisma.tripNote.update({ where: { id: ex.note.n8 }, data: { text: (await prisma.tripNote.findUnique({ where: { id: ex.note.n8 } })).original } });
    }
  }, 60_000);
});

describe("left out, and written back in", () => {
  it("one day with Include everything: the room, the door code and the breakfast hour are there exactly", async () => {
    const s = await written({ spanKind: "day", spanFrom: "2026-12-16", kind: "facts", everything: true });
    const all = words(s.version.sections[0]);
    for (const w of ["412", "7731#", "6:30"]) expect(all).toContain(w);
    expect(s.version.leftOut).toEqual([]);
  });
  it("\"Write it again with these in\": a new version with the left-out notes in; the notes themselves untouched", async () => {
    const s = await written({ spanKind: "day", spanFrom: "2026-12-17", kind: "facts" });
    expect(s.version.leftOut.map((l: any) => ex.label[l.noteId])).toEqual(["n4"]);
    const before = await prisma.tripNote.findUnique({ where: { id: ex.note.n4 } });
    await request(app).post(`/api/trip-summaries/${s.summary.id}/everything`).set(auth(ken.tok)).send({});
    const w = await finished(s.summary.id);
    expect(w.version.number).toBe(2);
    expect(words(w.version.sections[0])).toContain("7:15");
    expect(w.version.leftOut).toEqual([]);
    expect(await prisma.tripNote.findUnique({ where: { id: ex.note.n4 } })).toEqual(before);
  });
});

describe("a writing that stopped (a deploy, a crash) is finished", () => {
  it("left writing for over three minutes it reads as stopped; Write the rest finishes the days not done", async () => {
    const s = await written({ spanKind: "days", spanFrom: "2026-12-18", spanTo: "2026-12-21", kind: "facts" });
    const v = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: s.summary.id }, orderBy: { number: "desc" } });
    const sections = (v.sections as any[]).map((x) => (x.day === "2026-12-21" ? { ...x, state: "writing", blocks: x.blocks.filter((b: any) => b.type === "photos") } : x));
    await prisma.tripSummaryVersion.update({ where: { id: v.id }, data: { status: "writing", sections } });
    await prisma.$executeRawUnsafe(`UPDATE trip_summary_versions SET updated_at = now() - interval '4 minutes' WHERE id = '${v.id}'`);
    const g = await request(app).get(`/api/trip-summaries/${s.summary.id}`).set(auth(ken.tok));
    expect(g.body.version.status).toBe("stopped");
    expect(g.body.version.daysDone).toBe(g.body.version.daysTotal - 1);
    await request(app).post(`/api/trip-summaries/${s.summary.id}/rest`).set(auth(ken.tok)).send({});
    await settled(v.id);
    const done = await finished(s.summary.id);
    expect(done.version.number).toBe(v.number);
    expect(done.version.status).toBe("done");
    expect(words(done.version.sections.find((x: any) => x.day === "2026-12-21"))).toContain("Hué in the rain.");
  }, 60_000);
});

describe("themes, their own description, an asked change", () => {
  it("themes: sections headed in plain words, each saying the days it comes from; n1, n4, n5 out", async () => {
    const s = await written({ spanKind: "trip", kind: "themes" });
    expect(s.version.sections.length).toBeGreaterThanOrEqual(2);
    expect(s.version.sections[0].from).toMatch(/^From Dec \d+/);
    expect(s.version.leftOut.map((l: any) => ex.label[l.noteId]).sort()).toEqual(["n1", "n4", "n5"]);
    const seen = s.version.sections.flatMap((x: any) => x.blocks.flatMap((b: any) => (b.type === "photos" ? b.ids : [])));
    expect(seen.length).toBe(13);
    expect(new Set(seen).size).toBe(13);
  }, 60_000);
  it("an asked change is a new version; the earlier stays; one the check refuses is not kept and the summary is as it was", async () => {
    const s = await written({ spanKind: "day", spanFrom: "2026-12-18", kind: "facts" });
    await request(app).post(`/api/trip-summaries/${s.summary.id}/change`).set(auth(ken.tok)).send({ ask: "shorter" });
    const c = await finished(s.summary.id);
    expect(c.version.number).toBe(2);
    expect(c.version.how).toBe("asked");
    expect(c.versions.map((v: any) => v.how)).toEqual(["the first", "you asked: shorter"]);
    expect(words(c.version.sections[0]).length).toBeLessThan(words(s.version.sections[0]).length);
    const one = await request(app).get(`/api/trip-summaries/${s.summary.id}?version=1`).set(auth(ken.tok));
    expect(JSON.stringify(one.body.version.sections)).toBe(JSON.stringify(s.version.sections));
    await request(app).post(`/api/trip-summaries/${s.summary.id}/change`).set(auth(ken.tok)).send({ ask: "STUB-INVENT a night boat" });
    const r = await finished(s.summary.id);
    expect(r.version.number).toBe(2);
    expect(r.notice).toEqual({ why: "couldnt", how: "asked", first: false, number: 3 });
    expect(JSON.stringify(r)).not.toContain("Zanzibar");
  }, 60_000);
});
