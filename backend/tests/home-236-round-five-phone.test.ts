/**
 * Batch 236, round five: the lead's rulings after reader 236-d (the new Home only, behind the start-simple switch). Names are
 * Ken, Larisa, Andy, Julie; places are made up. The drawn steps themselves are measured in the walks (scratchpad steps
 * check); these hold the rules that make them.
 *  1. One spacing scale: between two cards 12 to 16 pt drawn; ONE section step inside the day's card, from the last thing
 *     drawn above a section to its first, the same constant everywhere; a list a section follows ends with its own hairline.
 *  2. The way to the airport goes with its flight: the plan's line just before a lifted flight or train, when its words say
 *     airport, station or transfer, stands directly above it.
 * Rules from frontend/src (B236_SRC points at 2.0's fa06f96 to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B236_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  get length() { return store.size; }, key: (k: number) => [...store.keys()][k] ?? null,
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const first = read("components/HomeFirst.tsx");
const glance = read("components/TripGlance.tsx");
const links = read("components/HomeLinks.tsx");
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };
const card = between(first, "export function FirstCard(", "\n}\n");
const top = between(first, "export function HomeTop(", "export function NewHomeNote(");

describe("1. one spacing scale", () => {
  it("ONE section step, 18 to 20 pt, from one constant", () => {
    expect(H.SECTION_STEP).toBeGreaterThanOrEqual(18);
    expect(H.SECTION_STEP).toBeLessThanOrEqual(20);
    expect(H.sectionMargin(0)).toBe(H.SECTION_STEP);
    expect(H.sectionMargin(H.SECTION_TOP.heading)).toBe(H.SECTION_STEP - H.SECTION_TOP.heading);
  });
  it("every section inside the day's card takes it: Tonight's box, Tomorrow (both forms), the deadlines, the others", () => {
    // (Batch 236 round six, the lead after reader 236-e: the box padded evenly, its padding beside the step)
    expect(card).toContain("style={{ marginTop: sectionMargin(SECTION_TOP.box), paddingTop: boxTop, paddingBottom: boxFoot(boxEnd) }}>");
    expect(card.split("style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}>").length - 1).toBe(3);
    // (Batch 236 round six, the lead after reader 236-e: two hairlines stood 19 pt apart above the deadlines; the hairline that ends the list above is their one line, one step to their heading's words)
    expect(card).toContain("style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}>{deadlinesSoon}</div>}");
    expect(card).toContain("style={{ marginTop: sectionMargin(othersAsRows ? SECTION_TOP.heading : SECTION_TOP.countRow) }}>");
    // (no part below today's own lines keeps the old part gap)
    const below = card.slice(card.indexOf('data-card-part="tonight"'));
    expect(below).not.toContain("partMargin(");
  });
  it("a list a section follows ends with its own hairline, so the step never depends on a line's letters", () => {
    expect(card).toContain("const ownClosed = !!tonight || tomorrowShown || !!deadlinesSoon || othersShown;");
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow)
    // (Batch 241 E2: with Tomorrow first, the others end the card above the deadlines, and Tomorrow closes above them)
    expect(card).toContain("const othersClosed = tomorrowFirst ? !!deadlinesSoon : tomorrowShown || !!deadlinesSoon;");
    expect(card).toContain("const tomorrowClosed = tomorrowFirst ? othersShown || !!deadlinesSoon : !!deadlinesSoon;");
    expect(card).toContain('<ul className={ownClosed ? `${DIVIDED} ${CLOSED}` : DIVIDED}');
    expect(card.split("<ul className={tomorrowClosed ? `${DIVIDED} ${CLOSED}` : DIVIDED}").length - 1).toBe(2);
  });
  it("between two cards 12 to 16 pt: Scout's card to the day's card, the no-plan card to the list", () => {
    expect(first).toContain('<section data-scout-unit aria-label="Scout" className="mb-[13px] rounded-xl');
    expect(links).toContain('data-home-links-simple className="mt-[13px] mb-6"');
  });
  it("a planner's chip is the row's 20 pt, so Scout's card stands 12 pt under it and 16 or less under the words", () => {
    expect(top).toContain('<div className={!row2 ? "mb-px" : review > 0 ? "mb-[13px]" : "mb-[11px]"} data-home-top>');
    expect(top).toContain('<span className="block h-[20px] px-2 rounded-full');
  });
});

describe("2. the way to the airport goes with its flight", () => {
  type L = { k: string; fly?: boolean };
  const fly = (l: L) => !!l.fly, way = (l: L) => H.waysToTravel(l.k);
  it("Jan 1 at 1 PM: the shuttle to the airport stands directly above the flight it leads to", () => {
    const ls: L[] = [{ k: "Early shuttle to the temple" }, { k: "Biking" }, { k: "Farewell brunch" }, { k: "Shuttle to Example airport, 1½ hours" },
      { k: "PG908", fly: true }, { k: "JL034", fly: true }];
    expect(H.travelFirst(ls, fly, way).map((l: L) => l.k)).toEqual(["Shuttle to Example airport, 1½ hours", "PG908", "JL034", "Early shuttle to the temple", "Biking", "Farewell brunch"]);
  });
  it("only the line just before, and only when its words say airport, station or transfer", () => {
    expect(H.waysToTravel("Transfer to the station")).toBe(true);
    expect(H.waysToTravel("Lunch near the river")).toBe(false);
    const ls: L[] = [{ k: "Shuttle to Example airport" }, { k: "Lunch" }, { k: "XX 1", fly: true }];
    expect(H.travelFirst(ls, fly, way).map((l: L) => l.k)).toEqual(["XX 1", "Shuttle to Example airport", "Lunch"]);
  });
  it("the card lifts it so, the heading rule of four-B unchanged", () => {
    // (Batch 236 round six, the lead after reader 236-e: the lines a lifted flight or train jumped stand last, under "Before your flight"; travelSections, travelFirst's order)
    expect(glance).toContain("const sections = travelSections(unlifted, travelAhead, (l) => waysToTravel(l.title));");
    expect(glance).toContain("const lifted = [...sections.first, ...sections.before];");
    expect(glance).toContain("const outOfOrder = lifted.some((l, k) => l.key !== unlifted[k]?.key);");
  });
});
