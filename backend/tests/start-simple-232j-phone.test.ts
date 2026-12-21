/**
 * Batch 232j: the map back at the top of Home, and Scout one tap from the first screen (behind the start-simple switch;
 * pages/TripOverview, components/HomeFirst, components/TripGlance, lib/homeFirst). Each test starts from a person's moment.
 * Ken (Dec 20 2026), on the trip's map: "such a beautiful trip overview. It's hard for me to do anything that makes it
 * secondary." And on a new person who will not be trained: "Agent first in Wander means Scout speaks first".
 * 1. The map is the first thing on Home, at the very top, 180 pt tall, its taps as production's. One map on the page.
 * 2. The rest follows in its order: the trip's name and dates, the row of controls, the greeting, the card.
 * 3. "Later today · <the next hidden line> ›", with "and N more" small and grey under it (the lead's look at 232i);
 *    replaced by 232m-5's one row, "and N more today ›" (start-simple-232m5-phone).
 * 4. One row under the greeting: "Ask Scout anything about the trip", a button that opens Scout as the card did.
 * Names are Ken, Larisa, Andy, Julie or made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const home = src("pages/TripOverview.tsx");
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean };
const line = (key: string, title: string): L => ({ key, time: null, title, place: null, mine: true });

/** Home's page from the hero map's block to the end of its JSX */
const page = home.slice(home.indexOf("{/* Hero map */}"));
const heroMap = page.slice(0, page.indexOf("{/* The trip's name, below the map"));

describe("1. Ken, Mon Dec 21 9:00 AM, opening Home: the trip's map is the first thing he sees", () => {
  it("the map at the top is drawn for a traveler under the switch, on the default design, 180 pt tall", () => {
    // (it was drawn there only with the switch off, or on design B at 150 pt)
    expect(heroMap).not.toContain("(!simple || SIMPLE_HOME === \"B\") && <HomeTripMap");
    expect(heroMap).toContain("<HomeTripMap tripId={trip.id} cities={mapCities} allCities={cities} days={days}");
    expect(heroMap).toContain("capHeight={simple ? (SIMPLE_HOME === \"B\" ? 150 : 180) : undefined}");
  });
  it("its taps are production's: a city opens its first day", () => {
    expect(heroMap).toContain("onOpenDay={(d) => navigate(`/day/${d}`)}");
  });
  it("one map on the page: the map under today's card is gone", () => {
    expect(home).not.toContain("data-home-map-under-today");
    expect(home.split("<HomeTripMap").length - 1).toBe(1);
  });
});

describe("2. Under the map, the rest in its order: the trip's name and dates as production sets them, then the greeting and the card", () => {
  it("the trip's name sits under the map with production's space above it (no 20 pt of a map-less top)", () => {
    // (Batch 236 A: that name and its dates are the older Home's; the new Home's top, HomeTop, starts 4 pt under the map,
    // its 44 pt row leaving 8 more above the greeting's words)
    const title = page.slice(page.indexOf("{/* The trip's name, below the map"), page.indexOf("{tripTitle}"));
    expect(title).toContain("{simple ? null : <div className=\"px-4 pt-3\">");
    expect(title).not.toContain("paddingTop: 20");
    // (round two: the top's first row starts at the map's foot; its 44 pt leave 8 pt above the greeting's words)
    expect(page).toContain("max-w-2xl mx-auto px-4 pt-0 ${FOOT_ROOM}");
  });
  it("the greeting, then today's card, then Scout's card", () => {
    // (Batch 236 B: Scout's one card stands between the top and today's card; none under today's card)
    const g = page.indexOf("<HomeTop"), c = page.indexOf("<TripGlance"), s = page.indexOf("<ScoutUnit tripId");
    expect(g).toBeGreaterThan(0);
    expect(s).toBeGreaterThan(g);
    expect(c).toBeGreaterThan(s);
    expect(page).not.toMatch(/<ScoutAsk tripId/);
  });
});

describe("3. Ken, Sat Dec 26 9:00 AM: one row to the rest of today (232m-5 replaced \"Later today\")", () => {
  it("the row reads \"and N more today ›\" and opens the day page at the first of them (start-simple-232m5-phone)", () => {
    expect(fn("moreTodayWords")?.(1)).toBe("and 1 more today ›");
    expect(glance).toContain("moreToday={nextLines.rest ? { words: moreTodayWords(nextLines.rest.n), open: () => openToday(nextLines.rest!.first) } : null}");
    expect(first).toContain("<LineRow l={{ key: \"more-today\", time: null, title: moreToday.words, place: null, mine: true }}");
    expect(first).not.toContain("later-today");
  });
});

describe("4. A new person told \"ask it anything\": Scout is one tap from the first screen, under the greeting", () => {
  // (Batch 236 B: the row and the card are one card, ScoutUnit: the row is its first line, the questions under it)
  const rowFn = first.slice(first.indexOf("export function ScoutUnit("), first.indexOf("/** Today's weather where the person sleeps"));
  const cardFn = rowFn;
  it("the row's words and the card's new heading", () => {
    expect((H as Record<string, unknown>).ASK_SCOUT_ROW).toBe("Ask Scout anything about the trip");
    // (no heading over the questions: the first line says what they are for)
    expect((H as Record<string, unknown>).TRY_ASKING_SCOUT).toBeUndefined();
  });
  it("the row is a button, never a text field (no keyboard on Home), with Scout's mark, opening what the card's \"Ask Scout\" opened", () => {
    expect(rowFn).toContain("<button type=\"button\"");
    expect(rowFn).toContain("data-scout-ask-row");
    expect(rowFn).toContain("<ScoutBubble />");
    expect(rowFn).toContain("{ASK_SCOUT_ROW}");
    expect(rowFn).toContain("window.dispatchEvent(new CustomEvent(\"wander-open-chat\"))");
    expect(rowFn).not.toMatch(/<input|<textarea|contentEditable|focus\(/);
  });
  it("on Home it sits straight under the greeting (and so under the first-open line) and above today's card and its band", () => {
    // (Batch 236 A: the greeting is row 1 of the top, HomeTop, and the first-open line is gone; the row comes right after)
    const G = "</HomeTop>";
    const g = page.indexOf(G), r = page.indexOf("<ScoutUnit tripId={trip!.id} />"), c = page.indexOf("<TripGlance");
    expect(g).toBeGreaterThan(0);
    expect(page.slice(g + G.length, r).trim()).toBe("");
    expect(c).toBeGreaterThan(r);
  });
  it("Scout's card keeps its three questions under \"Try asking Scout\" and loses its \"Ask Scout\" button and its line", () => {
    // (Batch 236 B: the questions sit under the card's first line, which is the one thing that opens Scout empty)
    expect(cardFn).not.toContain("TRY_ASKING_SCOUT");
    expect(cardFn).not.toContain("{ASK_SCOUT}");
    expect(cardFn).not.toContain("ASK_SCOUT_LINE");
    expect(cardFn.split("wander-open-chat").length - 1).toBe(1);
    expect(cardFn.indexOf("{ASK_SCOUT_ROW}")).toBeLessThan(cardFn.indexOf("data-scout-question"));
    expect(first).not.toContain("Anything about the trip. Type it or say it.");
  });
  it("a card with no question to ask (after the trip) is not drawn: a heading alone is never shown", () => {
    // (Batch 236 B: with no question, the card is its first line alone; no hairline, no empty row of questions)
    // (Batch 236 round three, the lead's ruling after reader 236-b 3: no question chips while the evening question or the nightly ask stands in the card)
    // (Batch 236 round four, the lead's ruling after reader 236-c 10: the questions stay at every hour)
    expect(cardFn).toMatch(/\{offered\.length > 0 && \(\n\s*<div className="border-t border-\[#efe9df\]">/);
  });
  it("232f's rule holds: Scout's \"ask\" tip never shows on this Home", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 12: no Scout tip on the new Home at all)
    expect(page).not.toContain("<ScoutTip");
  });
});
