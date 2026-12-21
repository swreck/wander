/**
 * Batch 232f: facts back on the first screen of Home, one offer, and the finish (behind the start-simple switch; lib/homeFirst,
 * components/HomeFirst, components/TripGlance, pages/TripOverview, lib/scoutTips). Each test starts from a person's moment.
 * 1. Ken's own flight with both ends: before it leaves, "Lands 9:10 PM · <airport, terminal>" under it; in the air, the line
 *    by the clock, "9:10 PM  You land at <airport, terminal> · <number>"; landed, as 232e has it.
 * 2. A day with two cities: the band names each city beside its numbers, the city the person is in now first.
 * 3. The rain amount beside the chance, as production writes it ("rain 20% (under .01")").
 * 4. "Directions in Maps ↗" for tonight's hotel on every day the card names one; "Ask Scout the ways to go ›" a landing day's.
 * 5. The "Tomorrow" line under "See all of today ›", production's own rule and words.
 * 6. The others' one or two lines themselves in place of the count row; three or more, the row as now.
 * 7. Scout's "Ask me anything about the plan" tip never on a Home that carries Scout's own card.
 * 8. and 12. A timed line's time starts at the heading's left edge; an untimed line is flush left, no empty time slot.
 * 9. to 11. The Tonight links one style, room around the map, no empty page above the bar.
 * Names are Ken, Larisa, Andy, Julie or made up; hotels, airports and flights are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const T = await import("../../frontend/src/lib/scoutTips.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const overview = src("pages/TripOverview.tsx");
const tipCard = src("components/ScoutTip.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const offCard = glance.slice(glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
const at = (iso: string) => new Date(iso);

// Ken and Larisa's evening flight: leaves 7:00 PM, lands 9:10 PM, both on Vietnam's clock (UTC+7)
const flight = {
  id: "f1", kind: "flight", title: "XX 258 · Example City (EXC), Terminal 3 → Example Capital (EXA), Terminal 1",
  date: "2026-12-20T00:00:00.000Z", time: "19:00", timeZone: "Asia/Ho_Chi_Minh", forWhom: "Ken & Larisa",
  detail: "Economy · XX 258, Example Air\nLands at Example Capital (EXA), Terminal 1 Sun, Dec 20, 9:10 PM Vietnam time\nA 2 h 10 min flight.",
};
const departLine = { key: "f1", time: "7:00 PM", title: flight.title, place: null, mine: true };

describe("1. Ken's own flight with both ends", () => {
  const ends = () => fn("flightEnds")?.(flight, "Asia/Ho_Chi_Minh", "2026-12-20") as Record<string, unknown> | null;
  it("the plan's flight is read for its two ends: the landing's time, airport and terminal, and the flight's number", () => {
    expect(fn("flightEnds")).toBeTypeOf("function");
    const e = ends()!;
    expect(e.clock).toBe("9:10 PM");
    expect(e.airport).toBe("Example Capital (EXA), Terminal 1");
    expect(e.number).toBe("XX 258");
    expect(e.sameClock).toBe(true);
  });
  it("Sun 6:00 PM, in the departure city before it leaves: the line as now, and under it the landing", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T11:00:00Z")) as Record<string, unknown>;
    expect(l.title).toBe(flight.title);
    expect(l.time).toBe("7:00 PM");
    // (Batch 232i: the line above names the airport and terminal already, so the time alone)
    expect(l.lands).toBe("Lands 9:10 PM");
  });
  it("Sun 9:00 PM, in the air: the line goes by the clock, the landing with the flight's number", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T14:00:00Z")) as Record<string, unknown>;
    expect(l.time).toBe("9:10 PM");
    expect(l.title).toBe("You land at Example Capital (EXA), Terminal 1 · XX 258");
    expect(l.passed).toBe(false);
    expect(l.lands ?? null).toBeNull();
    expect(l.key).toBe("f1");
  });
  it("Sun 9:40 PM, past its landing time: the number first, its time passed (Batch 232l; until then as it read in the air, Batch 232i)", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T14:40:00Z")) as Record<string, unknown>;
    expect(l.title).toBe("XX 258 was due to land · Example Capital (EXA), Terminal 1");
    expect(l.passed).toBe(true);
  });
  it("a flight that lands on another day or on another clock: under it the plan's own landing words, until it lands", () => {
    const night = { ...flight, title: "XX 34 · Example City (EXC) → Far Away (FAR), Terminal 3", time: "22:05", timeZone: "Asia/Bangkok",
      date: "2027-01-01T00:00:00.000Z", detail: "XX 34\nLands at Far Away (FAR), Terminal 3 Sat, Jan 2, 5:45 AM Japan time" };
    const e = fn("flightEnds")?.(night, "Asia/Bangkok", "2027-01-01") as Record<string, unknown>;
    expect(e.sameClock).toBe(false);
    const line = { key: "f2", time: "10:05 PM", title: night.title, place: null, mine: true };
    const before = fn("withFlightEnds")?.(line, e, at("2027-01-01T12:00:00Z")) as Record<string, unknown>;
    // (Batch 236 round four, the lead's ruling after reader 236-c 5: the landing said once; the airport the title already
    // names is not said again on the landing line)
    expect(before.lands).toBe("Lands Sat, Jan 2, 5:45 AM Japan time");
    expect((fn("withFlightEnds")?.({ ...line, title: "XX 34 · Example City to Far Away" }, e, at("2027-01-01T12:00:00Z")) as Record<string, unknown>).lands)
      .toBe("Lands at Far Away (FAR), Terminal 3 · Sat, Jan 2, 5:45 AM Japan time");
    const air = fn("withFlightEnds")?.(line, e, at("2027-01-01T16:00:00Z")) as Record<string, unknown>;
    expect(air.title).toBe(night.title);
    expect(air.lands).toBe("Lands Sat, Jan 2, 5:45 AM Japan time");
  });
  it("a landing line, a flight with no landing words, and a train: nothing", () => {
    expect(fn("flightEnds")?.({ ...flight, title: "Land at Example Capital (EXA)" }, "Asia/Ho_Chi_Minh", "2026-12-20")).toBeNull();
    expect(fn("flightEnds")?.({ ...flight, detail: "XX 258" }, "Asia/Ho_Chi_Minh", "2026-12-20")).toBeNull();
    expect(fn("flightEnds")?.({ ...flight, kind: "train" }, "Asia/Ho_Chi_Minh", "2026-12-20")).toBeNull();
    expect(fn("withFlightEnds")?.(departLine, null, at("2026-12-20T14:00:00Z"))).toEqual(departLine);
  });
  it("TripGlance puts each card line through it; the card draws the landing under the line", () => {
    expect(branch).toContain("withFlightEnds(");
    expect(branch).toContain("flightEnds(");
    expect(first).toContain("data-line-lands");
  });
});

describe("2. A day with two cities: each city named beside its numbers, the one the person is in now first", () => {
  const f = { lo: 54, hi: 63, rain: 20, inches: 0, town: "Example Capital", also: { place: "Example City", when: "morning", lo: 77, hi: 93, rain: 73, inches: 0.15 } };
  it("Ken at 6:00 PM, before his flight leaves the morning's city: that city first", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 9: a rain amount reads "rain 0.22 in")
    expect(fn("bandWeather")?.(f, { left: false, noonPassed: true })).toEqual([
      "Example City: 77–93°F · rain 0.15\u00a0in, 73% chance", "Example Capital: 54–63°F · rain under 0.01\u00a0in, 20% chance"]);
  });
  // (Batch 232p: once the flight has left, tonight's city alone; moving-day-weather-232p-phone.test.ts)
  it("Ken at 9:00 PM, his flight gone: tonight's city alone", () => {
    expect((fn("bandWeather")?.(f, { left: true, noonPassed: true }) as string[]).length).toBe(1);
    expect(fn("bandWeather")?.(f, { left: true, noonPassed: true })).not.toEqual([
      "Example Capital: 54–63°F · rain 20%\u00a0(under .01\")", "Example City: 77–93°F · rain 73%\u00a0(.15\")"]);
  });
  it("Ken at 9:00 PM: the one line is tonight's city", () => {
    expect((fn("bandWeather")?.(f, { left: true, noonPassed: true }) as string[])[0]).toMatch(/^Example Capital: 54–63°F/);
  });
  it("no travel of their own today: production's rule, the morning's city until noon", () => {
    expect((fn("bandWeather")?.(f, { left: null, noonPassed: false }) as string[])[0]).toMatch(/^Example City: /);
    expect((fn("bandWeather")?.(f, { left: null, noonPassed: true }) as string[])[0]).toMatch(/^Example Capital: /);
  });
  it("a day trip (\"day\"): the day's place first, as production has it; one city: one line, no name", () => {
    expect((fn("bandWeather")?.({ ...f, also: { ...f.also, when: "day" } }, { left: true, noonPassed: true }) as string[])[0]).toMatch(/^Example City: /);
    expect(fn("bandWeather")?.({ lo: 54, hi: 63, rain: 20, inches: 0 }, { left: null, noonPassed: false })).toEqual(["54–63°F · rain under 0.01\u00a0in, 20% chance"]);
    expect(fn("bandWeather")?.(null, { left: null, noonPassed: false })).toEqual([]);
  });
  it("the card's band draws each line, and is told when the person's own travel leaves", () => {
    expect(card).toContain("bandWeather(");
    expect(branch).toContain("leaves:");
  });
});

describe("3. The rain amount beside the chance, as production writes it", () => {
  it("Hanoi's 20% with an amount that rounds to nothing: \"rain 20% (under .01\")\"", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 9: "rain under 0.01 in" beside a real chance, by production's rule)
    expect(H.weatherWords({ lo: 54, hi: 63, rain: 20, inches: 0 })).toBe("54–63°F · rain under 0.01\u00a0in, 20% chance");
  });
  it("Saigon's 73% with .15 inch: \"rain 73% (.15\")\"; an inch or more with two places", () => {
    expect(H.weatherWords({ lo: 77, hi: 93, rain: 73, inches: 0.15 })).toBe("77–93°F · rain 0.15\u00a0in, 73% chance");
    expect(H.weatherWords({ lo: 70, hi: 80, rain: 90, inches: 1.2 })).toBe("70–80°F · rain 1.20\u00a0in, 90% chance");
  });
  it("no amount in the forecast: the chance alone; no chance of rain: as before", () => {
    expect(H.weatherWords({ lo: 71, hi: 75, rain: 20, inches: null })).toBe("71–75°F · rain 20%");
    expect(H.weatherWords({ lo: 49, hi: 62, rain: 0, inches: 0 })).toBe("49–62°F · no rain forecast");
  });
});

describe("4. Directions to tonight's hotel on every day the card names one", () => {
  it("the card has \"Directions ↗\" for the hotel when there is no way from the airport", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 3: one name for directions on Home)
    expect(card).toContain("hotelDirections");
    expect(card.split("{DIRECTIONS_WORDS}").length - 1).toBeGreaterThanOrEqual(1);
  });
  it("TripGlance gives the hotel's directions from where the phone is, found by the words its Maps link uses", () => {
    expect(branch).toContain("hotelDirectionsHref(stayMapsQuery(one,");
    expect(fn("hotelDirectionsHref")?.("Example Hotel, 1 Example Street, Example City")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=Example%20Hotel%2C%201%20Example%20Street%2C%20Example%20City");
  });
  it("\"Ask Scout the ways to go ›\" stays a landing day's, with the way from the airport", () => {
    // (Batch 232l: under the switch-off card's sentence for the way, `curb`, which only a landing day's way has)
    const ask = card.indexOf("Ask Scout the ways to go ›</button>");
    expect(ask).toBeGreaterThan(-1);
    expect(card.lastIndexOf("const curb = way?.say && (", ask)).toBeGreaterThan(card.indexOf("const tonightLinks"));
  });
});

describe("5. Tomorrow, under \"See all of today ›\"", () => {
  const offRow = offCard.slice(offCard.indexOf("<button onClick={() => openDay(tomorrow)}"), offCard.indexOf("</button>", offCard.indexOf("<button onClick={() => openDay(tomorrow)}")) + 9);
  it("the switched branch says what the switch-off card's row says, by its rule, in the card's form for Tomorrow", () => {
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: one form for Tomorrow on the new Home, its label over rows drawn as the day's rows, the time above the
    // words; so the words are the switch-off row's, split where it puts " · " between the time and the words, and its count)
    expect(offRow.length).toBeGreaterThan(200);
    const t = branch.slice(branch.indexOf("const tomorrowFirst = tomorrow <= last ? (() => {"), branch.indexOf("const backroadsLine"));
    for (const words of [
      "${clock(tomorrowFlight.time)}${zoneTag(tomorrowFlight)}", "briefFlight(tomorrowFlight.title)", "tomorrowLeaveNote(tomorrowLeave, [])",
      "twelveHour(colOf(tomorrowTrains[0].r.cols, /^depart/))", "${colOf(tomorrowTrains[0].r.cols, /^train$/)} · ${colOf(tomorrowTrains[0].r.cols, /^route$/)}",
      "tomorrowPlanFirst!.title", "${v.herGuide} lists two places", "itemTitle(tomorrowLead, data.stays, tomorrow)",
      "Nothing set in the ${v.plan ? \"plan\" : \"Guide\"} yet", "const more = n + planStops + tomorrowTrains.length - 1;",
    ]) { expect(t, words).toContain(words); expect(offRow + offCard, words).toContain(words.replace("tomorrowLeaveNote(tomorrowLeave, [])", "tomorrowLeave")); }
    // (Batch 236 round four, the lead's ruling after reader 236-c 5: the new Home's tomorrowLead is the switch-off row's lead over tomorrow's lines less a landing today's flight row already says)
    expect(t).toContain("const tomorrowLead = tomorrowLeadHome;");
  });
  it("(the switch-off row, as it was)", () => {
    // (232m-5: the row opens tomorrow's page, so its count reads "and N more ›" in the rows' colour and size; 232m-8: on
    // its own line under the row's words)
    const OFF = '<span className="text-xs text-[#6b5d4a]"> and {more} more</span>';
    const ON = '<span className="block text-sm text-[#3a3128]" style={{ paddingTop: 2 * ROW_PAD }} data-tomorrow-more>and {more} more ›</span>';
    expect(offRow).toContain(OFF);
    // (the switched branch no longer copies this row: above)
    expect(ON).toContain("and {more} more ›");
  });
  it("by production's own rule: every day of theirs but the last, at any hour", () => {
    expect(branch).toContain("tomorrow <= last ? (");
    expect(branch).not.toContain("tomorrowShows(");
  });
  it("the card draws it at its foot, after the deadlines (232m-7: \"See all of today ›\" is with today's lines)", () => {
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: drawn in the card's form for Tomorrow)
    // (Batch 236 round four, the lead's ruling after reader 236-c 8: own today, Tonight, Tomorrow, then the person's deadlines and the others)
    expect(card.indexOf("data-tomorrow-first")).toBeLessThan(card.indexOf('data-card-part="deadlines-soon"'));
    expect(card.indexOf("data-tomorrow-first")).toBeGreaterThan(card.indexOf("data-see-all-today"));
  });
});

describe("6. The others' lines", () => {
  it("Ken on Dec 20 at 9:00 PM, one line of the others: the line itself", () => {
    expect(fn("othersAsLines")?.(1)).toBe(true);
    expect(fn("othersAsLines")?.(2)).toBe(true);
  });
  it("three or more: the row with its count, as now; none: nothing", () => {
    expect(fn("othersAsLines")?.(3)).toBe(false);
    expect(fn("othersAsLines")?.(10)).toBe(false);
    expect(fn("othersAsLines")?.(0)).toBe(false);
  });
  it("TripGlance hands the lines, and the count row only when they are not shown", () => {
    expect(branch).toContain("othersLines=");
    expect(branch).toContain("othersAsLines(");
  });
  it("the card draws them where the count row was (Batch 232g: names first, no \"For …\" line, start-simple-232g)", () => {
    expect(first).toContain("data-others-line");
    expect(first).not.toContain("l.forWho");
  });
});

describe("7. One Scout card on Home", () => {
  const used = {} as never;
  const day = { n: 3, date: "2026-12-22", landsAt: null, currency: null, language: null };
  it("the \"ask\" tip is due, as before, where Scout's own card is not on the screen", () => {
    expect(T.tipDue({ askedScout: false }, used, 600, day)?.key).toBe("ask");
  });
  it("on a Home that carries Scout's card it never is", () => {
    expect((T.tipDue as (...a: unknown[]) => unknown)({ askedScout: false }, used, 600, day, true)).toBeNull();
  });
  it("Home tells the tip it carries Scout's card", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 12: the new Home draws no Scout tip at all; the tip still knows a page that carries Scout's card)
    expect(overview).not.toContain("<ScoutTip");
    expect(tipCard).toContain("scoutCard");
  });
});

describe("8. and 12. The time column and untimed lines", () => {
  it("a time starts at the heading's left edge (left aligned in its column)", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: no time column; the time is a small line of its own above the words, at the heading's left edge)
    expect(first).not.toContain("w-[4.75rem]");
    expect(first).toContain('<span className="block text-xs leading-4 text-[#6b5d4a] tabular-nums" data-line-time>');
  });
  it("an untimed line is flush left in a list with no time; in a list with one, its words at the words column (Batch 232i)", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: every line's words at the card's inner edge, timed or not: one left edge)
    expect(first).toContain("{l.time && (");
    expect(first).not.toMatch(/timed=\{|\btimed\b\s*\|\|/);
  });
});

describe("9. to 11. The finish", () => {
  it("9. the Tonight box's links: one style, the driver's button the one button", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 4: one control style in a box: directions and the driver's button are the same small bordered button; no
    // underlined link on the card)
    // (Batch 236 round three, the lead's ruling after reader 236-b 7: each pair fills its box, each button growing in proportion to its words)
    expect(card.match(/className=\{SMALL_BUTTON\} style=\{growBy\((DIRECTIONS_WORDS|DRIVER_BUTTON)\)\}>\{(DIRECTIONS_WORDS|DRIVER_BUTTON)\}/g)?.length).toBe(4);
    expect(card).not.toContain("underline");
  });
  it("10. room between Scout's cards and the map, and between the map and the calendar", () => {
    // (232j: the map under today's card is gone, back at the top of Home: nothing to keep room from)
    expect(overview).not.toContain("data-home-map-under-today");
  });
  it("11. the page ends a little above the bar, on every phone: no 144 pt of empty page under the switch", () => {
    expect(overview).not.toContain("\"max-w-2xl mx-auto px-4 pt-3 pb-36\"");
    expect(overview).toContain("FOOT_ROOM");
  });
});
