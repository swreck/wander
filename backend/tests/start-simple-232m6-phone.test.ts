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
const links = card.slice(at('data-card-part="links"'), at('data-card-part="tomorrow"'));

describe("Larisa, Wed Dec 30, 9:00 AM: the border's row is with her own lines, never under the deadlines", () => {
  it("outside the window it is drawn in the own part, after the last own line and \"and N more today ›\"", () => {
    const row = at('{papers && (');
    expect(row).toBeGreaterThan(at('data-card-part="own"'));
    expect(row).toBeGreaterThan(at("data-more-today"));
    expect(row).toBeGreaterThan(at("data-next-later"));
    expect(card).toContain('<div className="flex gap-3" data-papers-own>');
  });
  it("above Tonight, and above the deadlines of the next few days", () => {
    const row = at('{papers && (');
    expect(row).toBeGreaterThan(-1);
    expect(row).toBeLessThan(at('data-card-part="tonight"'));
    expect(row).toBeLessThan(at('data-card-part="deadlines-soon"'));
    expect(row).toBeLessThan(at('data-card-part="links"'));
  });
  it("the links part holds \"See all of today ›\" alone: the row is no longer there", () => {
    expect(links).toContain("{seeAll.words}");
    expect(links).not.toContain("{papers}");
    expect(card.split("{papers}").length - 1).toBe(1);
  });
  it("in the rows' spacing: under the lines' titles when they have times, as \"and N more today ›\" is, 44 pt to tap", () => {
    expect(card).toContain('{next.lines.length > 0 && ownTimed && <span className="w-[4.75rem] shrink-0" aria-hidden />}');
    expect(first).toContain('<span className="w-[4.75rem] shrink-0 text-left text-sm text-[#3a3128] tabular-nums leading-snug">{l.time}</span>');
    expect(today).toContain('data-papers-today className="w-full text-left min-h-[44px] text-sm text-[#514636]"');
    expect(today).toContain('data-desk-today className="w-full text-left min-h-[44px] text-sm text-[#514636]"');
  });
  it("both rows go there: the kept-papers row and the desk row are the one row the card is given", () => {
    expect(branch).toContain("papers={border.first ? null : border.row}");
    expect(today).toContain("{GUIDE_TITLE} ›</button>");
    expect(today).toContain("{deskRowWords(border!.country)}</button>");
  });
  it("inside the window, as 232m-5 built it: the card's first row, above a deadline and \"Next for you\"", () => {
    expect(branch).toContain("papersFirst={border.first ? border.row : null}");
    const top = at('{papersFirst && <div data-card-part="papers-first">{papersFirst}</div>}');
    expect(top).toBeGreaterThan(at("{band("));
    expect(top).toBeLessThan(at('data-card-part="deadlines-today"'));
    expect(top).toBeLessThan(at('data-card-part="own"'));
  });
});
