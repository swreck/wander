/**
 * Batch 232m-7: the new Home's card after the eighth reader (behind the start-simple switch; components/HomeFirst,
 * lib/homeFirst, components/TripGlance). Larisa, Wed Dec 30: at 9:00 AM reading her day top to bottom; at 6:00 PM in the
 * immigration line.
 * 1. One way to the rest of today. The row at the end of today's own lines is the only one: "and N more today ›" when
 *    lines are not listed; when every line is listed, or the day has none, "See all of today ›" in that same row style
 *    and place. The underlined "See all of today ›" under the deadlines, about 380 pt below and in another style, is gone.
 *    The border row and the kept-papers row follow that row.
 * 2. The heading over today's lines. "Next for you" only when every listed line has a clock time; when any has none, it
 *    reads "Your day, in order" (at 6:00 PM "Next for you" sat over the morning's biking, which has no time in the plan,
 *    and Next goes by the clock).
 * 3. A deadline that falls today: in the new card its label reads "Today" where it read "Last day", which beside a Japan
 *    hotel on the morning she leaves Vietnam read as her last day there. Its place stays. The switch-off card keeps "Last day".
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const simpleAt = glance.indexOf("if (START_SIMPLE && simple) {");
const productionAt = glance.indexOf("\n  return (\n    <section className={card}>", simpleAt);
const branch = glance.slice(simpleAt, productionAt);
const production = glance.slice(productionAt);
const card = first.slice(first.indexOf("export function FirstCard"));
const at = (s: string) => card.indexOf(s);
const heading = (H as Record<string, unknown>).cardHeading as (l: { passed?: boolean; time?: string | null }[]) => string;

describe("1. Larisa, Dec 30, 9:00 AM: one way to the rest of today", () => {
  it("every line listed: \"See all of today ›\" is the row at the end of today's own lines, where \"and N more today ›\" stands", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: the own list's last row, one left edge)
    // (Batch 236 round three, the lead's ruling after reader 236-b 5: under "Nothing on the plan for you today." the row says "See everyone's day ›", the same page)
    expect(card).toContain('<li data-see-all-today><LineRow l={{ key: "see-all-today", time: null, title: seeAllWords(seeAll.words, next), place: null, mine: true }} open={seeAllOpen(seeAll, next)} /></li>');
    expect(card).toMatch(/\{moreToday\s*\? <li data-more-today>[^\n]+\n\s*: <li data-see-all-today>/);
  });
  it("the day has none of her own lines: the same row, after \"Nothing …\" and the later day's row", () => {
    const empty = at("data-next-empty");
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one list whether or not the day has lines of hers; the same row ends it)
    const row = card.indexOf('<li data-see-all-today><LineRow l={{ key: "see-all-today", time: null, title: seeAllWords(seeAll.words, next), place: null, mine: true }} open={seeAllOpen(seeAll, next)} /></li>', empty);
    expect(row).toBeGreaterThan(at("data-next-later"));
    expect(row).toBeLessThan(at('data-card-part="tonight"'));
  });
  it("the underlined link under the deadlines is gone: no links part, and the words drawn only in those two rows", () => {
    expect(card).not.toContain('data-card-part="links"');
    expect(card).not.toContain("{seeAll.words}</button>");
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one row for both, the own list's last)
    expect(card.split("title: seeAllWords(seeAll.words, next)").length - 1).toBe(1);
    // ("See everyone's day ›" opens the others' plans: seeAllOpen, Batch 243 round four)
    expect(card.split("open={seeAllOpen(seeAll, next)}").length - 1).toBe(1);
  });
  it("the border row and the kept-papers row directly above that row (232m-9; they followed it), above Tonight", () => {
    const papers = at("{papersRow && <li>{papersRow}</li>}");
    expect(papers).toBeLessThan(at("<li data-more-today>"));
    expect(card.lastIndexOf("{papersRow}")).toBeLessThan(card.lastIndexOf("data-see-all-today"));
    expect(card.lastIndexOf("{papersRow}")).toBeLessThan(at('data-card-part="tonight"'));
  });
  it("tomorrow, at the card's foot, a part gap under the part before it", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 8: Tomorrow right after Tonight: the part gap under Tonight's box, or under today's own list)
    // (Batch 236 round five, the lead after reader 236-d: Tomorrow takes the one section step, from the hairline that ends today's list or Tonight's box's foot)
    expect(card).toContain('<div data-card-part="tomorrow" data-tomorrow-ahead style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}>');
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: at other hours too, in the card's one form for Tomorrow, the same part gap)
    expect(card).toContain('<div data-card-part="tomorrow" data-tomorrow-first style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}>');
  });
});

describe("2. Larisa, Dec 30, 6:00 PM: the heading says \"Next\" only when the clock can say it", () => {
  it("any listed line with no clock time: \"Your day, in order\"", () => {
    expect((H as Record<string, unknown>).YOUR_DAY_IN_ORDER).toBe("Your day, in order");
    expect(heading([{ time: null }, { time: null }])).toBe("Your day, in order");
    expect(heading([{ time: "9:00 AM" }, { time: null }])).toBe("Your day, in order");
    expect(heading([{ time: "Morning" }, { time: "2:00 PM" }])).toBe("Your day, in order");
    // one row alone is not "in order": "For you today" (Batch 243 round three)
    expect(heading([{ time: "After landing" }])).toBe("For you today");
    expect(heading([{ passed: true }, { time: "10:00 PM" }])).toBe("Your day, in order");
  });
  it("every listed line with a clock time: \"Next for you\", or \"For you today\" once the first has passed", () => {
    expect(heading([{ time: "7:00 PM" }])).toBe("Next for you");
    expect(heading([{ time: "by 12:00 PM" }, { time: "3:30 PM" }])).toBe("Next for you");
    expect(heading([{ passed: true, time: "9:10 PM" }, { time: "10:00 PM" }])).toBe("For you today");
  });
  it("the card draws it from the lines it lists; which lines show does not change", () => {
    expect(card).toContain("{cardHeading(next.lines, next.outOfOrder)}");
    // (Batch 236 round four-B, the lead: the card also says when a lifted row put its lines out of order)
    // (Batch 236 round six: the card's lines carry the label over the lines a lifted flight or train jumped)
    expect(branch).toContain("next={cardLines.length ? { lines: cardLines, empty: null, outOfOrder, before: beforeTravel } : nextLines}");
  });
});

describe("3. Larisa, Dec 30, 9:00 AM: a deadline that falls today", () => {
  const label = (w: string) => `isFreeCancel(i) ? "${w}" : "Deadline"}</span>`;
  it("in the new card its label reads \"Today\", never \"Last day\"", () => {
    expect(branch).toContain(label("Today"));
    expect(branch).not.toContain(label("Last day"));
  });
  it("in the same place: first in the card, above today's own lines", () => {
    expect(at('data-card-part="deadlines-today"')).toBeLessThan(at('<div data-card-part="own"'));
    expect(branch).toContain("deadlinesToday={deadlinesToday}");
  });
  it("the switch-off card keeps \"Last day\"", () => {
    expect(production).toContain(label("Last day"));
    expect(production).not.toContain(label("Today"));
  });
});
