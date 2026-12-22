/**
 * Batch 232m-4: the new Home's card, three things the sixth reader found (behind the start-simple switch; lib/homeFirst,
 * components/HomeFirst, components/TripGlance):
 * 1. The rain caveat. Production's weather line (components/TodayWeather) writes "(other forecasts drier)" or "(forecasts
 *    differ)" beside a city's rain when the other forecasts don't share it (lib/forecastWords rainDisputed). The card's
 *    band carries the same words for the same city, beside its rain. Ken (Oct 13): "If it is real, use it."
 * 2. The Tonight box looks the same every night: the hotel's address under the row on every night the plan holds it,
 *    not only on the day the stay begins (this replaces 232e's rule).
 * 3. "and 1 more" under the "Later today" row reads "and 1 more ›", in the row's own colour and size, a row of its own
 *    44 pt to tap, opening the day page at the first of those lines. Since 232m-5 the one row "and N more today ›" in the
 *    same style replaces both rows (start-simple-232m5-phone).
 * Hotels and lines are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const todayWeather = src("components/TodayWeather.tsx");
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;

describe("1. Ken at his gate, Dec 20 6:00 PM: the rain for the city he is leaving, with production's caveat", () => {
  // (Batch 236 round three, the lead's ruling after reader 236-b 2: "(other forecasts drier)" read like a data feed, drier than what? The caveat is Wander's own, from the
  // forecasts it compares, and the new Home says it as a short sentence after the numbers; the older Home keeps production's
  // words, components/TodayWeather)
  // (Batch 236 round four, the lead's ruling after reader 236-c 9: no forecast note on the band ("The forecasts differ." read as comparing two cities); the weather page keeps it)
  it("the other forecasts drier: no note on the band", () => {
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, models: "dry" } as never)).toBe("75–91°F · rain 49%");
  });
  it("the forecasts split: no note on the band", () => {
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, models: "split" } as never)).toBe("75–91°F · rain 49%");
  });
  it("after the amount, as production writes it", () => {
    const amount = String(H.weatherWords({ lo: 75, hi: 91, rain: 49, inches: 0.2 } as never)).replace("75–91°F · rain ", "");
    expect(amount.length).toBeGreaterThan(0);
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, inches: 0.2, models: "dry" } as never)).toBe("75–91°F · rain 0.20\u00a0in, 49% chance");
  });
  it("only where production writes one: the forecasts agree, or the chance is under 30%: no caveat", () => {
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, models: "wet" } as never)).toBe("75–91°F · rain 49%");
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 20, models: "dry" } as never)).toBe("75–91°F · rain 20%");
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 0, models: "dry" } as never)).toBe("75–91°F · no rain forecast");
  });
  it("a day with two cities: each city's caveat beside its own rain", () => {
    const lines = H.bandWeather({ lo: 60, hi: 70, rain: 55, models: "split", town: "Example North",
      also: { place: "Example South", when: "morning", lo: 75, hi: 91, rain: 49, models: "dry" } } as never, { left: false, noonPassed: true });
    expect(lines).toEqual(["Example South: 75–91°F · rain 49%", "Example North: 60–70°F · rain 55%"]);
  });
  it("the band keeps a caveat's words together on one line", () => {
    const cw = first.slice(first.indexOf("function CardWeather"), first.indexOf("/** A line of today's card"));
    // (Batch 236 round four, the lead's ruling after reader 236-c 9: no note, so nothing to keep together: each line as it is)
    expect(cw).toContain('return <span key={l} className="block" data-weather-line>{l}</span>;');
    expect(cw).not.toContain("RAIN_CAVEAT");
  });
  it("the words are production's own, every caveat its line can write", () => {
    for (const w of [" (other forecasts drier)", " (forecasts differ)"]) expect(todayWeather).toContain(`> ${w.trim()}</span>`);
    expect((todayWeather.match(/<span className="text-\[#6b5d4a\]"> \(/g) || []).length).toBe(2);
  });
});

describe("2. Ken on his second night in Hanoi, at a curb after dinner: the Tonight box gives the address every night", () => {
  it("the card draws the address whenever tonight's hotel has one (the driver's button has the same hotel)", () => {
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    const box = card.slice(card.indexOf('data-card-part="tonight"'), card.indexOf("{!tomorrowFirst && othersPart}"));
    expect(box).toContain("{driver && <p");
    expect(box).toContain("data-tonight-address");
    expect(box.indexOf("data-tonight-address")).toBeLessThan(box.indexOf("{driverButton}"));
  });
  it("no rule keeps it to the day the stay begins any more", () => {
    expect(card).not.toContain("tonightAddress");
    expect(branch).not.toContain("tonightAddress");
    expect(branch).not.toContain("checkinDayAddress");
    expect(fn("checkinDayAddress")).toBeUndefined();
  });
});

describe("3. Ken, Sat Dec 26 9:00 AM: \"and 1 more ›\" is a row of its own", () => {
  type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean };
  const line = (key: string, title = key): L => ({ key, time: null, title, place: null, mine: true });
  const seven = ["out", "shuttle", "fly", "fit", "ride", "walk", "dinner"].map((k) => line(k));
  it("the words, since 232m-5: \"and N more today ›\"", () => {
    expect(fn("moreTodayWords")?.(2)).toBe("and 2 more today ›");
  });
  it("it knows the first of those lines, to open the day page at it", () => {
    const r = fn("ownLinesToday")?.(seven, 7) as { rest: { first: L; n: number } };
    expect(r.rest.first.key).toBe("walk");
    expect(r.rest.n).toBe(2);
  });
  it("the card draws it as its own row, the rows' colour and size and 44 pt to tap (LineRow)", () => {
    expect(first).toContain("moreToday?: { words: string; open: () => void } | null;");
    const at = card.indexOf("data-more-today");
    expect(card.slice(at, at + 200)).toContain("<LineRow l={{ key: \"more-today\", time: null, title: moreToday.words, place: null, mine: true }} open={moreToday.open}");
  });
  it("TripGlance opens the day page at the first of those lines", () => {
    expect(branch).toContain("open: () => openToday(nextLines.rest!.first)");
  });
});
