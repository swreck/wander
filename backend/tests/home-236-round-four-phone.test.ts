/**
 * Batch 236, round four: the lead's rulings after reader 236-c (the new Home only, behind the start-simple switch). Names
 * are Ken, Larisa, Andy, Julie; places are made up.
 *  1. From row 2's drawn words to Scout's card: the cards' own step (12 pt, never more than 16); the row's 44 pt reaches
 *     lie over a strip at the top of Scout's card, which keeps its first line's own 44 pt.
 *  2. A planner's row 2: the dates leave whole before the trip's name is cut; a name cut alone ends "…" with no space.
 *  3. "Directions ↗" centred on its row at the right; the row's words share one width; a compact outline, a 44 pt reach.
 *  4. The new Home fades into its background before the floating bar.
 *  5. A night on a plane: Tonight names the flight and where it lands, no times; tomorrow does not repeat the landing.
 *  6. The person's own flight or train still ahead today is the card's first row.
 *  7. "Morning:" leaves Home's rows after noon, "Afternoon:" after 5:00 PM.
 *  8. Order: own today, Tonight, Tomorrow, then the others.
 *  9. No forecast note on the band; a rain amount reads "rain 0.22 in".
 * 10. Scout's card: "Ask Scout anything about the trip" and its questions first at every hour; the evening question or the
 *     nightly ask under them, its answers outlined buttons.
 * Rules from frontend/src (B236_SRC points at round four's starting head to see them fail).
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
const page = read("pages/TripOverview.tsx");
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };
const top = between(first, "export function HomeTop(", "export function NewHomeNote(");
const unit = between(first, "export function ScoutUnit(", "function useCardForecast(");
const row = between(first, "function LineRow(", "function DriverSheet(");
const card = between(first, "export function FirstCard(", "\n}\n");
const branch = between(glance, "if (START_SIMPLE && simple) {", "\n  return (\n    <section className={card}>");
const NB = " ";

describe("1. row 2's words to Scout's card: the cards' own step", () => {
  it("Scout's card stands 11 pt under row 2's line box, 14 under a planner's chip; 1 pt under row 1 with no row 2", () => {
    // (Batch 236 round four-B, the lead: the ask line sat about 25 pt under the card's top edge, the chips 6 pt from the divider and the foot: even padding, no strip)
    // (row 2's words end 2 to 4 pt above its line box's foot: 13 to 15 pt of page, never more than 16; the chip's outline 12)
    // (Batch 236 round five, the lead after reader 236-d: a planner's chip is the row's 20 pt, Scout's card 13 pt under the row: 12 under the chip, 16 or less under the words)
    expect(top).toContain('<div className={!row2 ? "mb-px" : review > 0 ? "mb-[13px]" : "mb-[11px]"} data-home-top>');
    expect(11 + 4).toBeLessThanOrEqual(16);
  });
  it("no strip at the top of Scout's card: its first line 44 pt, the line centred, from the card's top edge", () => {
    expect(first).not.toContain("UNDER_ROW2");
    expect(first).not.toContain("data-row2");
    // (Batch 236 round five, the lead after reader 236-d: between two cards 12 to 16 pt drawn: Scout's card 13 pt above the day's card (11.5 drawn before))
    expect(unit).toContain('<section data-scout-unit aria-label="Scout" className="mb-[13px] rounded-xl bg-white border border-[#e0d8cc] overflow-hidden">');
  });
  it("the chips' row: the same space above and below the chips, 8 pt each", () => {
    // (a 44 pt button around a 32 pt chip leaves 6 pt each side; 2 pt of row padding above and below makes 8)
    expect(unit).toContain('data-scout-chips className="flex gap-2 overflow-x-auto py-0.5 pl-4 ');
  });
  it("row 2's reach: 12 pt above its 20 pt line and 11 below, never over search, the gear or Scout's card", () => {
    expect(top).toContain('<div ref={line} className="relative z-[1] flex items-center min-w-0 text-sm text-[#6b5d4a]" data-home-top-line>');
    // (Batch 236 round six, the lead after reader 236-e: no control's reach covers Scout's card; the name's reach 12 pt above its line and 11 below (43 pt), ending on the card's top edge and 10 pt under the greeting's middle, where a tap snapped to it at 9)
    expect(top).toContain('data-trip-picker aria-label={title!} className="min-w-0 pt-[12px] pb-[11px] -mt-[12px] -mb-[11px] flex items-center text-left"');
    expect(12 + 20 + 11).toBe(43);
    // (the chip under the gear keeps its reach from row 1's foot down)
    // (Batch 236 round five, the lead after reader 236-d: the chip is the row's 20 pt; its reach still starts at row 1's foot)
    // (Batch 236 round six, the lead after reader 236-e: the chip's reach ran 12 pt into Scout's card; now 32 pt, from the gear's foot to the card's top edge, 8 pt past the chip at each side)
    expect(top).toContain('data-review className="ml-auto shrink-0 pl-2 pr-2 -mr-2 pb-[12px] -mb-[12px] flex items-start"');
  });
});

describe("2. a planner's row 2: the name is never cut to make room", () => {
  const w = (s: string) => s.length * 7;
  const name = "Vietnam, Cambodia and Japan", dates = "Dec 14 – Jan 8";
  it("everything fits: dates, then the whole name", () => {
    expect(H.fitTripRow(400, dates, name, w)).toEqual({ dates: true, name });
  });
  it("too narrow for both: the dates leave whole, the name stays whole", () => {
    expect(H.fitTripRow(w(name) + 10, dates, name, w)).toEqual({ dates: false, name });
  });
  it("the name alone too long: it ends \"…\" with no space, comma or dot before the dots", () => {
    const r = H.fitTripRow(w("Vietnam, Cambodia …"), dates, name, w);
    expect(r.dates).toBe(false);
    expect(r.name).toBe("Vietnam, Cambodia…");
    expect(H.cutName("Vietnam, Cambodia and Japan", w("Vietnam,…") + 3, w)).toBe("Vietnam…");
  });
  it("Home measures the row in its own type and draws what fits", () => {
    expect(top).toContain("const next = fitTripRow(room, dates, title!, (s) => ctx.measureText(s).width);");
    expect(top).toContain('<span className="whitespace-nowrap overflow-hidden" data-trip-name>{fit ? fit.name : title}</span>');
    expect(top).toContain("{datesShown && <span className=\"shrink-0 whitespace-nowrap\" data-home-top-dates>");
    expect(top).not.toContain('<span className="truncate">{title}</span>');
  });
});

describe("3. \"Directions ↗\" on a row", () => {
  it("centred top to bottom at the row's right, a 44 pt reach around a 32 pt outline", () => {
    expect(row).toContain('className="absolute right-0 top-1/2 -translate-y-1/2 h-[44px] flex items-center"');
    expect(first).toContain('const DIR_OUTLINE = "inline-flex items-center h-8 px-2.5 rounded-lg border border-[#e0d8cc] bg-white text-sm text-[#514636] whitespace-nowrap";');
  });
  it("the row's words, time, title and address, share one width; the row does not grow for the button", () => {
    expect(row).toContain("style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN, ...(l.directions ? { paddingRight: DIR_ROOM } : {}) }}");
    expect(row).not.toContain("paddingRight: DIR_ROOM } : undefined} data-line-place");
    expect(row).not.toContain("DIR_BELOW");
  });
});

describe("4. the page fades before the bar", () => {
  it("one layer under the bar, taking no touch, the page's own colour from the bar's top down", () => {
    const fade = between(first, "export function HomeBarFade()", "/** The visit's one offer");
    expect(fade).toContain('className="fixed left-0 right-0 bottom-0 z-40 pointer-events-none"');
    expect(fade).toContain("linear-gradient(to bottom, rgba(250,248,245,0) 0, #faf8f5 ${FADE_ABOVE}px, #faf8f5 100%)");
  });
  it("on the new Home only", () => {
    expect(page).toContain("{simple ? <><NewHomeNote /><HomeBarFade />");
  });
});

describe("5. Ken on Jan 1 at 1:00 PM: a night on a plane", () => {
  it("Tonight names the flight and where it lands: no times, no dash, no capital after the separator", () => {
    expect(H.planeTonightWords("JL034 · Bangkok Suvarnabhumi (BKK) → Tokyo Haneda (HND), Terminal 3")).toBe("on the plane, JL034 to Tokyo Haneda");
    expect(H.planeTonightWords("Overnight bus")).toBe("on the plane overnight");
    expect(branch).toContain("{night.away.length > 0 ? planeTonight ?? night.away[0].text : <>");
  });
  it("the flight's row says the landing airport once: on its title, not again on its landing line", () => {
    // (with the flights first on the card, Jan 1's two flight rows took the first screen at 393 pt with a photo; the
    // landing line said the airport the title already names)
    const ends = { departs: new Date("2027-01-01T15:05:00Z"), lands: new Date("2027-01-01T20:45:00Z"), clock: "5:45 AM", airport: "Tokyo Haneda (HND), Terminal 3",
      number: "JL034", sameClock: false, words: "Lands at Tokyo Haneda (HND), Terminal 3 · Sat, Jan 2, 5:45 AM Japan time" };
    const before = new Date("2027-01-01T06:00:00Z");
    const named = { key: "f", time: "10:05 PM", title: "JL034 · Bangkok Suvarnabhumi (BKK) → Tokyo Haneda (HND), Terminal 3", place: null, mine: true };
    expect(H.withFlightEnds(named, ends, before).lands).toBe("Lands Sat, Jan 2, 5:45 AM Japan time");
    expect(H.withFlightEnds({ ...named, title: "JL034 · Bangkok to Tokyo" }, ends, before).lands).toBe(ends.words);
  });
  it("tomorrow does not repeat the landing the flight's row carries", () => {
    expect(branch).toContain("const landingSaid = !!planeTonight || cardLines.some((l) => !!l.lands);");
    expect(branch).toContain("const tomorrowHome = landingSaid ? tomorrowItems.filter((i) => !isLanding(i)) : tomorrowItems;");
    expect(branch).toContain("const tomorrowLeadHome = leadItem(tomorrowHome);");
    expect(branch).toContain("const tomorrowLead = tomorrowLeadHome;");
  });
});

describe("6. the person's own flight or train still ahead is the card's first row", () => {
  it("flights and trains ahead first, in their order; the rest keep theirs", () => {
    const ls = ["shuttle", "PG908", "brunch", "JL034"].map((k) => ({ k, fly: k.length === 5 }));
    expect(H.travelFirst(ls, (l: { fly: boolean }) => l.fly).map((l: { k: string }) => l.k)).toEqual(["PG908", "JL034", "shuttle", "brunch"]);
  });
  it("the card's lines go through it, a flight that has left stays where it was", () => {
    // (Batch 236 round four-B, the lead: the order a lift makes is kept for the heading: unlifted, then lifted)
    expect(branch).toContain("const unlifted = withOwnTravel(nextLines.lines, travel, placeOf).map((l) => {");
    // (Batch 236 round five, the lead after reader 236-d: the way to the airport goes with its flight)
    // (Batch 236 round six, the lead after reader 236-e: the lines a lifted flight or train jumped stand last, under "Before your flight"; travelSections, travelFirst's order)
    expect(branch).toContain("const sections = travelSections(unlifted, travelAhead, (l) => waysToTravel(l.title));");
    expect(branch).toContain("const lifted = [...sections.first, ...sections.before];");
    expect(branch).toContain('return !l.passed && (l.key.startsWith("train-") || (!!g && !isLanding(g) && (g.kind === "flight" || g.kind === "train")));');
  });
});

describe("6-B. the heading over a flight lifted to the first row", () => {
  // (Batch 236 round four-B, the lead: "Your day, in order" over rows no longer in order is false; Jan 1, 1 PM)
  const lines = [{ time: "7:25 PM", passed: false }, { time: null, passed: false }];
  it("a lifted row above an earlier or untimed line: \"For you today\"", () => {
    expect(H.cardHeading(lines, true)).toBe("For you today");
  });
  it("nothing lifted out of order: as it was", () => {
    expect(H.cardHeading(lines)).toBe("Your day, in order");
    expect(H.cardHeading([{ time: "9:00 AM", passed: false }], false)).toBe("Next for you");
  });
  it("the card knows when the order changed, and says so in its heading", () => {
    expect(branch).toContain("const outOfOrder = lifted.some((l, k) => l.key !== unlifted[k]?.key);");
    // (Batch 236 round six: the card's lines carry the label over the lines a lifted flight or train jumped)
    expect(branch).toContain("next={cardLines.length ? { lines: cardLines, empty: null, outOfOrder, before: beforeTravel } : nextLines}");
    expect(card).toContain("{cardHeading(next.lines, next.outOfOrder)}");
  });
});

describe("7. a part of the day that is over", () => {
  it("\"Morning:\" leaves after noon, \"Afternoon:\" after 5:00 PM", () => {
    expect(H.partOfDayOver("Morning: Hang Gai and Dong Xuan Market", 11 * 60 + 59)).toBe(false);
    expect(H.partOfDayOver("Morning: Hang Gai and Dong Xuan Market", 12 * 60)).toBe(true);
    expect(H.partOfDayOver("Afternoon: Temple of Literature", 16 * 60 + 59)).toBe(false);
    expect(H.partOfDayOver("Afternoon: Temple of Literature", 17 * 60)).toBe(true);
    expect(H.partOfDayOver("Food tour and train station", 23 * 60)).toBe(false);
  });
  it("Home's own and others' rows only", () => {
    expect(branch).toContain("!partOfDayOver(l.title, tripNow))");
    // (Batch 241 E1: and the others' lines that are over by the clock leave too)
    expect(branch).toContain("todays.filter((i) => theirs(i) && !partOfDayOver(i.title, tripNow) && !theirsOver.has(i.id))");
  });
});

describe("8. own today, Tonight, Tomorrow, then the others", () => {
  it("in that order on the card, with the person's deadlines before the others", () => {
    const at = (s: string) => card.indexOf(s);
    expect(at('data-card-part="own"')).toBeLessThan(at('data-card-part="tonight"'));
    expect(at('data-card-part="tonight"')).toBeLessThan(at("data-tomorrow-ahead"));
    expect(at("data-tomorrow-first")).toBeLessThan(at('data-card-part="deadlines-soon"'));
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow)
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    expect(at('data-card-part="tonight"')).toBeLessThan(at("{!tomorrowFirst && othersPart}"));
    expect(at("{!tomorrowFirst && othersPart}")).toBeLessThan(at("data-tomorrow-ahead"));
  });
  it("the slept-in exception stays inside today's own list", () => {
    const own = between(card, "data-own-list>", "</ul>");
    expect(own).toContain("data-begun-others");
  });
});

describe("9. the band's weather", () => {
  it("no forecast note", () => {
    expect(H.weatherWords({ lo: 71, hi: 78, rain: 65, models: "split" })).toBe("71–78°F · rain 65%");
    expect(H.weatherWords({ lo: 71, hi: 78, rain: 65, models: "dry" })).toBe("71–78°F · rain 65%");
  });
  it("a rain amount with its leading zero and its unit word", () => {
    expect(H.weatherWords({ lo: 71, hi: 78, rain: 65, inches: 0.22 })).toBe(`71–78°F · rain 0.22${NB}in, 65% chance`);
    expect(H.weatherWords({ lo: 54, hi: 63, rain: 20, inches: 0 })).toBe(`54–63°F · rain under 0.01${NB}in, 20% chance`);
    expect(H.weatherWords({ lo: 70, hi: 80, rain: 90, inches: 1.2 })).toBe(`70–80°F · rain 1.20${NB}in, 90% chance`);
  });
});

describe("10. Scout's card in the evening", () => {
  it("its first line, with the glyph, and its questions, at every hour", () => {
    expect(unit.indexOf("data-scout-ask-row")).toBeLessThan(unit.indexOf("data-scout-chips"));
    expect(unit).toContain("{offered.length > 0 && (");
    expect(unit).not.toContain("{!asks && <ScoutBubble />}");
  });
  it("the evening question or the nightly ask under them, its answers outlined buttons of 44 pt", () => {
    expect(unit.indexOf("data-scout-chips")).toBeLessThan(unit.indexOf("data-scout-asks={asks.name}"));
    expect(unit).toContain("className={`${SMALL_BUTTON} px-3 disabled:opacity-60${a.first ? \" font-medium\" : \"\"}`}>{a.words}</button>");
    expect(unit).not.toContain("rounded-full bg-[#f6f1e8] text-sm text-[#3a3128]${a.first");
  });
});
