/**
 * BATCH 241 on the phone, the lead's answers to section I (J1, J2) and the moved-time half of E3 (Dec 22 2026). Written
 * before the code, and run failing on 97c4c07.
 *
 * J1. Sources never puts Scout's or Wander's words under Larisa's name. On a trip built from a plan, her name heads only
 *     her cell's words, and a plan keeps no cell of hers: each source is shown with its own words under "The plan", what
 *     Wander added to a line under "Added by Wander" (with where it was found), a forecast under "The forecast", and
 *     Scout's sentence as Scout's own words. A heading with nothing under it never shows. Answers kept from before (the
 *     paid walk's moments 6 and 9) show no heading over nothing.
 * J2. "Take off this day" on an added plan shows to the person who added it and the trip's first member only.
 * E3. A time the plan moved, on a line still to come for this person, names Home's "What changed" row ahead of the log;
 *     the page opens with every moved line under "Times that changed".
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const has = (p: string) => fs.existsSync(`${SRC}/${p}`);
const lib = async (p: string): Promise<any> => (has(p) ? import(`${SRC}/${p}`) : {});

// Moment 6's and moment 9's answers as the paid walk of fac0aed kept them (Dec 22 2026), names but Ken's and Larisa's
// stood in for. The server filed each cited sentence under "Larisa's sheet" with none of her words under it.
const SAVED_6 = {
  copy: "December plan",
  claims: [
    { said: "Hanoi today is 51 to 65°F with no rain in the forecast. Layers: long pants and a light sweater or jacket you can peel off by midday, and comfortable walking shoes for the city exploration and coffee on Train Street.", sources: [{ type: "guide", label: "Larisa's sheet", cells: [] }] },
    { said: "For the 4:00 PM cooking class, something you don't mind getting a bit splashed.", sources: [{ type: "guide", label: "Larisa's sheet", cells: [] }] },
  ],
  ownWords: ["Early morning and after dark will feel cool, so bring the jacket along rather than leaving it at the hotel."],
};
const SAVED_9 = {
  copy: "December plan",
  claims: [
    { said: "Tầm Vị at 1:00 PM, at 4B Yen The Street, Ba Dinh", sources: [{ type: "guide", label: "Larisa's sheet", cells: [] }] },
    { said: "a Christmas shopping night", sources: [{ type: "guide", label: "Larisa's sheet", cells: [] }] },
  ],
  ownWords: [],
};
// Her cell for Dec 24, word for word (the plan file's note of her sheet, read Dec 20 2026)
const HER_CELL_24 = "1pm Tam Vi, Christmas Shopping Night (Bzk's first full day in Hanoi)";

/** Every heading Sources would draw on a plan trip, with the words under it */
async function headingsOf(sources: any) {
  const { planSourceBlocks } = await lib("lib/sourceHeadings.ts");
  return sources.claims.flatMap((c: any) => c.sources.flatMap((s: any) => planSourceBlocks(s) ?? [{ heading: "(drawn as before)", words: ["?"] }]));
}

describe("J1. Sources: her name heads only her cell's words", () => {
  it("the paid walk's moment 6 and 9 answers: no heading names her, and none stands over nothing", async () => {
    for (const saved of [SAVED_6, SAVED_9]) {
      const blocks = await headingsOf(saved);
      for (const b of blocks) {
        expect(b.words.length).toBeGreaterThan(0);
        if (/larisa/i.test(b.heading)) expect(b.words).toEqual([HER_CELL_24]);
      }
      expect(blocks.some((b: any) => /larisa/i.test(b.heading))).toBe(false);
    }
  });
  it("a plan line: its own words under \"The plan\"; Wander's address apart under \"Added by Wander\", with where it was found", async () => {
    const { planSourceBlocks } = await lib("lib/sourceHeadings.ts");
    const blocks = planSourceBlocks({ type: "plan", words: "Thu, Dec 24 · 1:00 PM · Tầm Vị\nFor Ken, Larisa & Bzk", added: [{ words: "Tầm Vị, 4B Yen The Street, Ba Dinh, Hanoi", foundAt: "the Michelin Guide's page" }] });
    expect(blocks).toEqual([
      { heading: "The plan", words: ["Thu, Dec 24 · 1:00 PM · Tầm Vị\nFor Ken, Larisa & Bzk"] },
      { heading: "Added by Wander", words: ["Tầm Vị, 4B Yen The Street, Ba Dinh, Hanoi"], note: "Found on the Michelin Guide's page." },
    ]);
    // (no record of where: the address alone, still apart)
    expect(planSourceBlocks({ type: "plan", words: "Sun, Dec 20 · 9:00 AM · Walk to the palace", added: [{ words: "The palace, City A", foundAt: null }] })[1]).toEqual({ heading: "Added by Wander", words: ["The palace, City A"] });
  });
  it("a forecast number under \"The forecast\"; an empty source shows no heading at all", async () => {
    const { planSourceBlocks } = await lib("lib/sourceHeadings.ts");
    expect(planSourceBlocks({ type: "forecast", lines: ["Tuesday, Dec 22: Hanoi: 51–65°F, no rain forecast"] })).toEqual([{ heading: "The forecast", words: ["Tuesday, Dec 22: Hanoi: 51–65°F, no rain forecast"] }]);
    expect(planSourceBlocks({ type: "forecast", lines: [] })).toEqual([]);
    expect(planSourceBlocks({ type: "plan", words: "  " })).toEqual([]);
    // (a web page, a document, a person's added plan keep their own drawing)
    expect(planSourceBlocks({ type: "web", title: "x", url: "https://example.com", quote: "" })).toBe(null);
  });
  it("the headings' words, and an older answer's sentence said plainly", async () => {
    const h = await lib("lib/sourceHeadings.ts");
    expect(h.SCOUT_SAID).toBe("Scout said");
    expect(h.SCOUT_OWN_WORDS).toBe("Scout's own words");
    expect(h.OLDER_ANSWER_NOTE).toBe("From the plan. Its words weren't kept with this older answer.");
    // (moment 9's saved answer, as the walk of fac0aed kept it: nothing to draw, so the plain line)
    expect(h.claimShowsNothing([{ type: "guide", label: "Larisa's sheet", cells: [] }])).toBe(true);
    // (the same sentence from the 241 server: the plan's words and Wander's address beneath)
    expect(h.claimShowsNothing([{ type: "plan", words: "Thu, Dec 24 · 1:00 PM · Tầm Vị", added: [{ words: "4B Yen The Street", foundAt: "the Michelin Guide's page" }] }])).toBe(false);
    // (a note of Wander's on an older line is still shown; a web page keeps its own drawing)
    expect(h.claimShowsNothing([{ type: "guide", label: "x", cells: [], wanderNotes: ["a note"] }])).toBe(false);
    expect(h.claimShowsNothing([{ type: "web", title: "x", url: "https://example.com", quote: "" }])).toBe(false);
    expect(h.claimShowsNothing([])).toBe(false);
  });
  it("the sheet: Scout's sentence is headed as Scout's own words, each source by its blocks, a source with nothing drawn not at all", () => {
    const c = read("components/ScoutSources.tsx");
    expect(c).toMatch(/import \{ planSourceBlocks, claimShowsNothing, SCOUT_SAID, SCOUT_OWN_WORDS, OLDER_ANSWER_NOTE \} from "\.\.\/lib\/sourceHeadings"/);
    expect(c).toMatch(/const blocks = v\.plan \? planSourceBlocks\(s\) : null;/);
    expect(c).toMatch(/if \(!blocks\.length && !notes\.length\) return null;/);
    // (after the walk of the 241 build, the lead: a sentence with a source is "Scout said", its source beneath; one with
    // none is "Scout's own words"; an older answer's wordless source gets one plain line)
    expect(c).toMatch(/\{v\.plan && <p [^>]*data-scout-said>\{SCOUT_SAID\}<\/p>\}/);
    expect(c).toMatch(/\{v\.plan && claimShowsNothing\(c\.sources\) \? \(\s*<p [^>]*data-older-answer>\{OLDER_ANSWER_NOTE\}<\/p>/);
    expect(c).toMatch(/: v\.plan \? SCOUT_OWN_WORDS : "Scout's own words — no source"\}/);
    // ("From the plan:" with nothing under it never shows; Japan's test as before 241: 241 round two)
    expect(c).toContain("{(v.plan ? s.from.some((f) => (f.cells?.length ?? 0) > 0) : s.from.length > 0) && (");
    // (the hooks of Source stand above its first return)
    const src = c.slice(c.indexOf("function Source("));
    expect(src.indexOf("useAuth()")).toBeLessThan(src.indexOf("return"));
  });
});

describe("J2. \"Take off this day\": the person who added it and the trip's first member only", () => {
  it("one rule, from the server's word on each plan", async () => {
    const { mayTakeOffDay } = await lib("lib/takeOff.ts");
    expect(mayTakeOffDay({ addedBy: "Bzx", canTakeOff: false }, "Bze")).toBe(false);
    expect(mayTakeOffDay({ addedBy: "Bzx", canTakeOff: true }, "Ken")).toBe(true);
    expect(mayTakeOffDay({ addedBy: "Bzx", canTakeOff: true }, "Bzx")).toBe(true);
    // (still on this phone: the person's own; a list kept from before the server said: the adder only)
    expect(mayTakeOffDay({ addedBy: "Bzx", _pending: true }, "Bzx")).toBe(true);
    expect(mayTakeOffDay({ addedBy: "Bzx" }, "Bzx")).toBe(true);
    expect(mayTakeOffDay({ addedBy: "Bzx" }, "Bze")).toBe(false);
  });
  it("the day page draws the control only then, and says the server's refusal in its own words", () => {
    const d = read("pages/DayPage.tsx");
    expect(d).toMatch(/\{mayTakeOffDay\(c, me\) && <button onClick=\{\(\) => setConfirmRemove\(c\.id\)\}/);
    expect(d).toMatch(/e\?\.status === 403 && typeof e\?\.body\?\.error === "string" \? e\.body\.error/);
    // (the ask-first step stays)
    expect(d).toContain("Take this off the day?");
  });
});

describe("E3. a moved time names Home's row ahead of the log, and opens the What changed page", () => {
  // Moment 8: the foodie tour on Dec 23 moved from 5:00 PM to 5:30 PM. The third person (Bzb) is on it; Bzk is not.
  const TOUR = { id: "tour", date: "2026-12-23T00:00:00.000Z", time: "17:30", endTime: null, timeZone: "Asia/Ho_Chi_Minh", kind: "tour", title: "Foodie tour", detail: "(ABC & DEXE)",
    forWhom: "Ken, Larisa, Bzb, Bzc, Bzd", place: null, confirmation: null, link: null, source: "Larisa's sheet", timeWas: "17:00" };
  const AQUARIUM = { ...TOUR, id: "aq", time: null, timeWas: undefined, title: "Aquarium", forWhom: "Ken & Larisa" };
  const at = (iso: string) => Date.parse(iso);
  it("the third person at 8:00 PM the night before: the row names the move", async () => {
    const { timesChanged, rowTimeChange } = await lib("lib/timesChanged.ts");
    const list = timesChanged("t", [AQUARIUM, TOUR], "Bzb", at("2026-12-22T13:00:00Z"));
    expect(rowTimeChange(list)?.words).toBe("Foodie tour, Wed Dec 23, moved from 5:00 PM to 5:30 PM");
  });
  it("a person not on the line: never their row; the page still lists it, with whose it is", async () => {
    const { timesChanged, rowTimeChange } = await lib("lib/timesChanged.ts");
    const list = timesChanged("t", [TOUR], "Bzk", at("2026-12-22T13:00:00Z"));
    expect(rowTimeChange(list)).toBe(null);
    expect(list).toEqual([expect.objectContaining({ words: "Foodie tour, Wed Dec 23, moved from 5:00 PM to 5:30 PM", whose: "Ken, Larisa, Bzb, Bzc, Bzd", mine: false })]);
  });
  it("once the tour is over its row falls back to the log; after the tour's day, the page drops it too", async () => {
    const { timesChanged, rowTimeChange } = await lib("lib/timesChanged.ts");
    // (Dec 23, 8:00 PM: past 5:30 PM plus two hours)
    const evening = timesChanged("t", [TOUR], "Bzb", at("2026-12-23T13:00:00Z"));
    expect(rowTimeChange(evening)).toBe(null);
    expect(evening.length).toBe(1);
    expect(timesChanged("t", [TOUR], "Bzb", at("2026-12-24T03:00:00Z"))).toEqual([]);
  });
  it("Home's row and the page read it; nothing is written", () => {
    const h = read("components/HomeLinks.tsx");
    expect(h).toMatch(/sub: START_SIMPLE && moved \? moved\.words : START_SIMPLE && feed\[0\] \? oneLine\(activityWords\(feed\[0\]\)\)/);
    expect(h).toMatch(/activity: feed\.length > 0 \|\| !!moved/);
    const p = read("pages/HistoryPage.tsx");
    expect(p).toMatch(/\{START_SIMPLE && movedTimes\.length > 0 && \(/);
    expect(p).toContain("{TIMES_CHANGED_HEADING}");
    expect(p.indexOf("data-times-changed")).toBeLessThan(p.indexOf("{/* Search */}"));
  });
});
