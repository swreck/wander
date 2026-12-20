/**
 * Batch 232m-4: the new Home's card, three things the sixth reader found (behind the start-simple switch; lib/homeFirst,
 * components/HomeFirst, components/TripGlance):
 * 1. The rain caveat. Production's weather line (components/TodayWeather) writes "(other forecasts drier)" or "(forecasts
 *    differ)" beside a city's rain when the other forecasts don't share it (lib/forecastWords rainDisputed). The card's
 *    band carries the same words for the same city, beside its rain. Ken (Oct 13): "If it is real, use it."
 * 2. The Tonight box looks the same every night: the hotel's address under the row on every night the plan holds it,
 *    not only on the day the stay begins (this replaces 232e's rule).
 * 3. "and 1 more" under the "Later today" row reads "and 1 more ›", in the row's own colour and size, a row of its own
 *    44 pt to tap, opening the day page at the first of those lines.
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
  it("the other forecasts drier: \"(other forecasts drier)\" beside the rain, as production's line has it", () => {
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, models: "dry" } as never)).toBe("75–91°F · rain 49% (other forecasts drier)");
  });
  it("the forecasts split: \"(forecasts differ)\"", () => {
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, models: "split" } as never)).toBe("75–91°F · rain 49% (forecasts differ)");
  });
  it("after the amount, as production writes it", () => {
    const amount = String(H.weatherWords({ lo: 75, hi: 91, rain: 49, inches: 0.2 } as never)).replace("75–91°F · rain 49%", "");
    expect(amount.length).toBeGreaterThan(0);
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, inches: 0.2, models: "dry" } as never)).toBe(`75–91°F · rain 49%${amount} (other forecasts drier)`);
  });
  it("only where production writes one: the forecasts agree, or the chance is under 30%: no caveat", () => {
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 49, models: "wet" } as never)).toBe("75–91°F · rain 49%");
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 20, models: "dry" } as never)).toBe("75–91°F · rain 20%");
    expect(H.weatherWords({ lo: 75, hi: 91, rain: 0, models: "dry" } as never)).toBe("75–91°F · no rain forecast");
  });
  it("a day with two cities: each city's caveat beside its own rain", () => {
    const lines = H.bandWeather({ lo: 60, hi: 70, rain: 55, models: "split", town: "Example North",
      also: { place: "Example South", when: "morning", lo: 75, hi: 91, rain: 49, models: "dry" } } as never, { left: false, noonPassed: true });
    expect(lines).toEqual(["Example South: 75–91°F · rain 49% (other forecasts drier)", "Example North: 60–70°F · rain 55% (forecasts differ)"]);
  });
  it("the band keeps a caveat's words together on one line", () => {
    const cw = first.slice(first.indexOf("function CardWeather"), first.indexOf("/** A line of today's card"));
    expect(cw).toContain("Object.values(RAIN_CAVEAT).find((w) => l.endsWith(w))");
    expect(cw).toContain('<span className="whitespace-nowrap">{c.trim()}</span>');
  });
  it("the words are production's own, every caveat its line can write", () => {
    for (const w of [" (other forecasts drier)", " (forecasts differ)"]) expect(todayWeather).toContain(`> ${w.trim()}</span>`);
    expect((todayWeather.match(/<span className="text-\[#6b5d4a\]"> \(/g) || []).length).toBe(2);
  });
});

describe("2. Ken on his second night in Hanoi, at a curb after dinner: the Tonight box gives the address every night", () => {
  it("the card draws the address whenever tonight's hotel has one (the driver's button has the same hotel)", () => {
    const box = card.slice(card.indexOf('data-card-part="tonight"'), card.indexOf('data-card-part="others"'));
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
  it("the words: \"and 1 more ›\"", () => {
    expect(fn("laterTodayMore")?.({ line: line("walk"), more: 1 })).toBe("and 1 more ›");
    expect(fn("laterTodayMore")?.({ line: line("walk"), more: 3 })).toBe("and 3 more ›");
    expect(fn("laterTodayMore")?.({ line: line("walk"), more: 0 })).toBeNull();
  });
  it("it knows the first of those lines, to open the day page at it", () => {
    const r = fn("ownLinesToday")?.(seven, 7) as { rest: { line: L; more: number; after: L | null } };
    expect(r.rest.line.key).toBe("walk");
    expect(r.rest.after?.key).toBe("dinner");
  });
  it("the card draws it as its own row, the row above's colour and size and 44 pt to tap (LineRow), under \"Later today\"", () => {
    expect(first).toContain("laterToday?: { words: string; open: () => void; more: { words: string; open: () => void } | null } | null;");
    const at = card.indexOf("data-later-more");
    expect(at).toBeGreaterThan(card.indexOf("data-later-today"));
    expect(card.slice(at, at + 260)).toContain("<LineRow l={{ key: \"later-more\", time: null, title: laterToday.more.words, place: null, mine: true }} open={laterToday.more.open}");
    expect(card).not.toContain("place: laterToday.more");
  });
  it("TripGlance opens the day page at the line for each row", () => {
    expect(branch).toContain("more: nextLines.rest.after ? { words: laterTodayMore(nextLines.rest)!, open: () => openToday(nextLines.rest!.after!) } : null");
    expect(branch).toContain("open: () => openToday(nextLines.rest!.line)");
  });
});
