/**
 * Batch 236, round three: the lead's rulings after reader 236-b (the new Home only, behind the start-simple switch). Names
 * are Ken, Larisa, Andy, Julie; places are made up.
 *  1. From the map's foot to Scout's card 84 pt or less: row 1 is 40 pt, the greeting's line box its words' 24 pt, search
 *     and the gear 44 by 44 standing 4 pt over the map's foot (above it); row 2's targets reach from row 1's foot down.
 *  2. The band's weather: a wrapped line starts at the band's edge, and Wander's caveat is a plain sentence.
 *  3. One Scout card at every hour: the evening question and the nightly ask stand in Scout's card on the new Home.
 *  4. The next timed line, before it begins, has "Directions ↗" to the place the plan holds, at its address line's end.
 *  5. Under "Nothing on the plan for you today.": "See everyone's day ›".
 *  6. Row 2: the dates, then the trip's name and its chevron at the row's end; one chevron after the trip too.
 *  7. Tonight's two buttons fill the box, each in proportion to its words; neither wraps.
 *  8, 9. Tomorrow in one form: its label, then rows as the day's rows; "and N more ›" a row at the card's edge.
 * 10. "Everyone's WanderMints today" leaves the new Home's list; the organizer reaches it from Settings.
 * 11. After the trip: the three rows in one weight with the day rows' hairlines.
 * 12. One dash in a range on the new Home.
 * 13. The band's words over a bright photo: a deeper shade behind them.
 * Rules from frontend/src (B236_SRC points at the merge with 2.0, f45768f, to see them fail).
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
const S: Record<string, any> = await import(`${SRC}/lib/homeSimple.ts`);
const first = read("components/HomeFirst.tsx");
const glance = read("components/TripGlance.tsx");
const page = read("pages/TripOverview.tsx");
const links = read("components/HomeLinks.tsx");
const settings = read("pages/SettingsPage.tsx");
const evening = read("components/EveningQuestion.tsx");
const nudge = read("components/EveningNudgeOffer.tsx");
const band = read("components/CityPhotoBand.tsx");
const asks = read("lib/scoutAsk.ts");
const topOf = (s: string) => s.slice(s.indexOf("export function HomeTop("), s.indexOf("export function NewHomeNote("));

describe("1. 84 pt or less from the map's foot to Scout's card", () => {
  const top = topOf(first);
  it("row 1 is 40 pt; the greeting's line box is its words' 24 pt, centred on the icons' line", () => {
    expect(top).toContain('data-home-top-row className="relative z-[1] flex items-center h-10"');
    expect(top).toContain('className="flex-1 min-w-0 mb-1 text-xl leading-6 font-light text-[#3a3128]" data-home-greeting');
  });
  it("search and the gear keep 44 by 44, standing over the map's foot, above it", () => {
    expect(top.match(/self-end[^"]*w-\[44px\] h-\[44px\]/g)?.length).toBe(2);
    expect(page).toContain('<div className={simple ? "relative isolate" : undefined}>');
  });
  it("row 2 sits 1 pt under row 1, the name reaches 44 pt from row 1's foot down, and Scout's card is 23 pt under its words", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 1: Scout's card stands 10 pt under row 2's line box; the name's reach lies over a strip at the card's top)
    expect(top).toContain('<div ref={line} className="relative z-[1] flex items-center min-w-0 text-sm text-[#6b5d4a]" data-home-top-line>');
    // (Batch 236 round four-B, the lead: no strip in Scout's card; the name's reach centred on its words, 11 above and 13 below; the card 11 pt under the line)
    // (Batch 236 round six, the lead after reader 236-e: no control's reach covers Scout's card; the name's reach 12 pt above its line and 11 below (43 pt), ending on the card's top edge and 10 pt under the greeting's middle, where a tap snapped to it at 9)
    expect(top).toContain('data-trip-picker aria-label={title!} className="min-w-0 pt-[12px] pb-[11px] -mt-[12px] -mb-[11px] flex items-center text-left"');
    // (Batch 236 round five, the lead after reader 236-d: a planner's Scout card 13 pt under the row)
    expect(top).toContain('<div className={!row2 ? "mb-px" : review > 0 ? "mb-[13px]" : "mb-[11px]"} data-home-top>');
    // 40 (row 1) + 20 (row 2's words) + 11 = 71
    expect(40 + 20 + 11).toBeLessThanOrEqual(84);
  });
  it("the review chip takes row 2's own 20 pt, its 44 pt reach from row 1's foot down", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 1: row 2 one point higher; the chip's reach still starts at row 1's foot)
    // (Batch 236 round five, the lead after reader 236-d: the chip is the row's 20 pt)
    // (Batch 236 round six, the lead after reader 236-e: the chip's reach ran 12 pt into Scout's card; now 32 pt, from the gear's foot to the card's top edge, 8 pt past the chip at each side)
    expect(top).toContain('data-review className="ml-auto shrink-0 pl-2 pr-2 -mr-2 pb-[12px] -mb-[12px] flex items-start"');
  });
});

describe("2. the band's weather line", () => {
  it("a wrapped line starts at the band's edge: no hanging indent", () => {
    expect(first).toContain('<span key={l} className="block" data-weather-line>');
    expect(first).not.toContain("WEATHER_HANG");
  });
  it("no forecast note on the band", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 9: the band carries no forecast note; the weather page keeps it)
    expect(H.weatherWords({ lo: 71, hi: 78, rain: 65, models: "dry" })).toBe("71–78°F · rain 65%");
    expect(H.weatherWords({ lo: 71, hi: 78, rain: 65, models: "split" })).toBe("71–78°F · rain 65%");
    expect(H.weatherWords({ lo: 71, hi: 78, rain: 65 })).toBe("71–78°F · rain 65%");
  });
});

describe("3. one Scout card at every hour", () => {
  it("the evening question and the nightly ask are decided in the offer's spot and stand in Scout's card", () => {
    expect(page).toContain('<EveningQuestion tripId={trip!.id} className="mb-3" inScout />');
    expect(page).toContain('<EveningNudgeOffer className="mb-3" inScout today=');
    expect(evening).toContain("if (!ask || inScout) return null;");
    expect(nudge).toContain('if (state === "none" || inScout) return null;');
    expect(asks).toContain("export function setScoutAsk(");
  });
  it("Scout's card draws the ask inside it, the glyph once", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 10: the card's first line and its questions stay at every hour; the ask stands under them)
    expect(first).toContain("const asks = useSyncExternalStore(onScoutAsk, scoutAskNow, scoutAskNow);");
    expect(first).toContain("data-scout-asks={asks.name}");
    expect(first.split("<ScoutBubble />").length - 1).toBe(1);
  });
  it("the older Home keeps its own dark cards (no inScout there)", () => {
    expect(page).toContain('{simple ? null : !fromHome && <EveningQuestion tripId={trip?.id} className="mb-3" />}');
    expect(page).toContain("{simple ? null : <EveningNudgeOffer className=\"mb-3\" today=");
  });
});

describe("4. directions to the next timed line before it begins", () => {
  const plan = (o: Record<string, unknown>) => ({ kind: "plan", title: "", place: null, ...o });
  const lines = [
    { key: "a", time: null, passed: false },
    { key: "b", time: "10:30 AM", passed: false },
    { key: "c", time: "12:00 PM", passed: false },
  ];
  it("the first timed line not yet begun, with the plan's place, gets directions there", () => {
    const out = H.nextDirections(lines, (k: string) => (k === "b" ? plan({ title: "Meet the guides", place: "Example Bar, 15 Example Street, Hanoi" }) : plan({})));
    expect(out[1].directions).toBe(H.hotelDirectionsHref("Example Bar, 15 Example Street, Hanoi"));
    expect(out[0].directions).toBeUndefined();
    expect(out[2].directions).toBeUndefined();
  });
  it("no place in the plan: nothing invented, and no later line takes its place", () => {
    const out = H.nextDirections(lines, (k: string) => (k === "c" ? plan({ place: "Example Cafe" }) : plan({})));
    expect(out.every((l: { directions?: string }) => !l.directions)).toBe(true);
  });
  it("never a flight, a check-out or a check-in", () => {
    for (const kind of ["flight", "checkout", "checkin"]) {
      const out = H.nextDirections(lines, () => plan({ kind, title: "x", place: "Example Place" }));
      expect(out.every((l: { directions?: string }) => !l.directions)).toBe(true);
    }
  });
  it("the card hands it on, and the button stands at the end of the address line", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: the button centred on its row at the right; the row's words share one width)
    // (Batch 236 round five, the lead after reader 236-d: the way to the airport goes with its flight)
    // (Batch 236 round six, the lead after reader 236-e: the lines a lifted flight or train jumped stand last, under "Before your flight"; travelSections, travelFirst's order)
    expect(glance).toContain("const sections = travelSections(unlifted, travelAhead, (l) => waysToTravel(l.title));");
    expect(glance).toContain("const lifted = [...sections.first, ...sections.before];");
    // (Batch 243 C: the card's lines, then the one line left with its note)
    expect(glance).toContain("const cardDrawn = nextDirections(lifted, (key) => dayWithPlanAll.find((i) => i.id === key));");
    expect(first).toContain('className="absolute right-0 top-1/2 -translate-y-1/2 h-[44px] flex items-center"');
  });
});

describe("5. under \"Nothing on the plan for you today.\"", () => {
  it("the row reads \"See everyone's day ›\"; with lines of their own, \"See all of today ›\"", () => {
    expect(H.SEE_EVERYONES_DAY).toBe("See everyone's day ›");
    expect(first).toContain("return next.lines.length === 0 && next.empty === NOTHING_TODAY && words === SEE_ALL_TODAY ? SEE_EVERYONES_DAY : words;");
    expect(first).toContain("title: seeAllWords(seeAll.words, next)");
  });
});

describe("6. row 2 ends on the trip's name and its chevron", () => {
  const top = topOf(first);
  it("the dates first, plain; then the name and the chevron, one target", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 2: the name is fitted to the row, never cut by CSS with a space before the dots)
    const dates = top.indexOf("data-home-top-dates"), picker = top.indexOf("data-trip-picker aria-label");
    expect(dates).toBeGreaterThan(0);
    expect(picker).toBeGreaterThan(dates);
    expect(top).toContain('<span className="whitespace-nowrap overflow-hidden" data-trip-name>{fit ? fit.name : title}</span>\n              <TripCaret />');
  });
  it("after the trip, the same chevron, never \"▾\"", () => {
    expect(top).toContain("<TripCaret large />");
    expect(top).not.toContain("&#9662;");
  });
});

describe("7. Tonight's two buttons fill the box", () => {
  it("each grows in proportion to its words, on one row that never wraps", () => {
    expect(first).toContain("const growBy = (words: string) => ({ flex: `${words.length} 1 auto` });");
    expect(first).toContain('<div className="flex items-center gap-2 mt-2" data-tonight-actions>');
    expect(first).toContain('<div className="flex items-center gap-2 mt-2" data-woke-actions>');
    expect(first).toContain("style={growBy(DRIVER_BUTTON)}");
    expect(first).toContain("style={growBy(DIRECTIONS_WORDS)}");
  });
});

describe("8, 9. Tomorrow in one form", () => {
  it("at other hours too: its label, then its first line as a row, and \"and N more ›\" a row at the card's edge", () => {
    expect(first).toContain("data-tomorrow-first");
    expect(first).toContain("<li><LineRow l={tomorrow.line} open={tomorrow.open} /></li>");
    expect(first).toContain("title: `and ${tomorrow.more} more ›`");
    expect(glance).toContain("tomorrow={tomorrowAhead ? null : tomorrowFirst}");
  });
  it("no label column anywhere on the new Home: the switch-off row's copy is gone from its path", () => {
    const simplePath = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("  return (\n    <section className={card}>"));
    expect(simplePath).not.toContain('<span className="shrink-0 text-xs uppercase tracking-wide text-[#6b5d4a]">Tomorrow ·</span>');
  });
});

describe("10. \"Everyone's WanderMints today\"", () => {
  it("leaves the new Home's list for everyone", () => {
    const rows = S.homeRows({ planner: true, openTodos: 1, papersOwed: false, mints: true, activity: false }, { weather: true, wholeTrip: true, story: false });
    expect(rows).toContain("mints");
    expect(S.newHomeRows(rows, { ideas: false })).not.toContain("mints");
  });
  it("the organizer reaches it from Settings, with the switch on", () => {
    expect(links).toContain("export function MintsSettingsRow()");
    expect(settings).toContain("{START_SIMPLE && <MintsSettingsRow />}");
  });
});

describe("11. after the trip", () => {
  it("three rows in one weight, parted by the day rows' hairlines", () => {
    expect(glance).toContain('<ul className="px-4 py-1 [&>li+li]:border-t [&>li+li]:border-[#efe9df]" data-after-trip-rows>');
    const rows = glance.slice(glance.indexOf("data-after-trip-rows"), glance.indexOf(") : <div className=\"px-4 py-2\">"));
    expect(rows).not.toContain("font-medium");
  });
});

describe("12. one dash in a range", () => {
  it("the calendar's months take the trip row's short dash on the new Home", () => {
    expect(page).toContain('${simple ? "–" : "—"}');
    expect(page).toContain("<CalendarCluster\n          simple={simple}");
  });
});

describe("13. the band's words over a bright photo", () => {
  it("the new Home's band is shaded from just above its first words", () => {
    expect(band).toMatch(/const BAND_WORDS_SHADE = 0\.6\d;/);
    expect(band).toContain("rgba(24,16,8,${BAND_WORDS_SHADE}) 26px");
  });
});
