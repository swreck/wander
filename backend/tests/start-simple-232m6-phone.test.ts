/**
 * Batch 232m-6: the border's row with today's own lines (behind the start-simple switch; components/HomeFirst).
 * Larisa, Wed Dec 30, 9:00 AM in Hoi An, reading her day: the row "Entering Cambodia today · If the officer asks ›"
 * sat under "Deadlines in the next few days", after that block's last words, and read as one of the deadlines. It
 * belongs to today's travel. Outside the border's landing window that row, and the kept-papers row with a paper kept,
 * sit right after the last of today's own lines (after "and N more today ›" when it shows), above Tonight, with the
 * rows' spacing; never under the deadlines. Inside the window, the card's first row, as Batch 232m-5 built it.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const papers = src("components/BorderPapers.tsx");
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const today = papers.slice(papers.indexOf("export function BorderPapersToday"), papers.indexOf("function DeskSheet"));
const at = (s: string) => card.indexOf(s);

describe("Larisa, Wed Dec 30, 9:00 AM: the border's row is with her own lines, never under the deadlines", () => {
  it("outside the window it is drawn in the own part, after the last own line, directly above \"and N more today ›\" (232m-9; it was after it)", () => {
    const row = at('{papersRow && <li>{papersRow}</li>}');
    expect(row).toBeGreaterThan(at('data-card-part="own"'));
    expect(row).toBeGreaterThan(at("next.lines.map"));
    expect(row).toBeLessThan(at("<li data-more-today>"));
    expect(card.lastIndexOf("{papersRow}")).toBeGreaterThan(at("data-next-later"));
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one left edge, so the row needs no empty time column beside it)
    expect(card).toContain('const papersRow = papers && <div data-papers-own>{papers}</div>;');
  });
  it("above Tonight, and above the deadlines of the next few days", () => {
    const row = card.lastIndexOf("{papersRow}");
    expect(at('{papersRow && <li>{papersRow}</li>}')).toBeGreaterThan(-1);
    expect(row).toBeLessThan(at('data-card-part="tonight"'));
    expect(row).toBeLessThan(at('data-card-part="deadlines-soon"'));
  });
  it("drawn once, directly above the one way to the rest of today (232m-7: \"and N more today ›\" or \"See all of today ›\"; 232m-9)", () => {
    expect(at('{papersRow && <li>{papersRow}</li>}')).toBeLessThan(at("<li data-see-all-today>"));
    expect(card.lastIndexOf("{papersRow}")).toBeLessThan(card.lastIndexOf("data-see-all-today"));
    expect(card.split("{papers}").length - 1).toBe(1);
  });
  it("in the rows' spacing: under the lines' titles when they have times, as \"and N more today ›\" is, 44 pt to tap", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: under the lines' words, at the card's inner edge as every row is)
    expect(card).not.toContain('w-[4.75rem]');
    expect(card).toContain('{papersRow && <li>{papersRow}</li>}');
    // (Batch 232q, P2b: a time the plan moved says what it was under it, inside the same column)
    // (Batch 232r: and "Started" over a time that has begun and has no end, inside the same column)
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: now on the small line above the words: "Started 4:00 PM", "6:00 PM · was 5:30 PM")
    expect(first).toMatch(/data-line-time>\n\s*\{l\.started && <span data-started>Started <\/span>\}\{l\.time\}/);
    expect(today).toContain('data-papers-today className="w-full text-left min-h-[44px] text-sm text-[#514636]"');
    expect(today).toContain('data-desk-today className="w-full text-left min-h-[44px] text-sm text-[#514636]"');
  });
  it("both rows go there: the kept-papers row and the desk row are the one row the card is given", () => {
    expect(branch).toContain("papers={border.first || ridesDone ? null : border.row}" /* Batch 245 C: and not once every ride of the day has ended */);
    expect(today).toContain("{GUIDE_TITLE} ›</button>");
    expect(today).toContain("{deskRowWords(border!.country)}</button>");
  });
  it("inside the window, as 232m-5 built it: the card's first row, above a deadline and \"Next for you\"", () => {
    expect(branch).toContain("papersFirst={border.first && !ridesDone ? border.row : null}" /* Batch 245 C: and not once every ride of the day has ended */);
    const top = at('{papersFirst && <div data-card-part="papers-first">{papersFirst}</div>}');
    expect(top).toBeGreaterThan(at("{band("));
    expect(top).toBeLessThan(at('data-card-part="deadlines-today"'));
    expect(top).toBeLessThan(at('data-card-part="own"'));
  });
});
