/**
 * Batch 232j: the map back at the top of Home, and Scout one tap from the first screen (behind the start-simple switch;
 * pages/TripOverview, components/HomeFirst, components/TripGlance, lib/homeFirst). Each test starts from a person's moment.
 * Ken (Dec 20 2026), on the trip's map: "such a beautiful trip overview. It's hard for me to do anything that makes it
 * secondary." And on a new person who will not be trained: "Agent first in Wander means Scout speaks first".
 * 1. The map is the first thing on Home, at the very top, 180 pt tall, its taps as production's. One map on the page.
 * 2. The rest follows in its order: the trip's name and dates, the row of controls, the greeting, the card.
 * 3. "Later today · <the next hidden line> ›", with "and N more" small and grey under it (the lead's look at 232i).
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
    const title = page.slice(page.indexOf("{/* The trip's name, below the map"), page.indexOf("{tripTitle}"));
    expect(title).toContain("<div className=\"px-4 pt-3\" style={simple ? { paddingTop: 12 } : undefined}>");
    expect(title).not.toContain("paddingTop: 20");
  });
  it("the greeting, then today's card, then Scout's card", () => {
    const g = page.indexOf("<HomeGreeting"), c = page.indexOf("<TripGlance"), s = page.indexOf("<ScoutAsk tripId");
    expect(g).toBeGreaterThan(0);
    expect(c).toBeGreaterThan(g);
    expect(s).toBeGreaterThan(c);
  });
});

describe("3. Ken, Sat Dec 26 9:00 AM: \"Later today\" names the next line alone; the count is small and grey under it", () => {
  const rest = { line: line("walk", "Optional: guided walk of the citadel, 1 hour"), more: 1 };
  it("the row's words end at the line's own words", () => {
    expect(fn("laterTodayWords")?.(rest)).toBe("Later today · Optional: guided walk of the citadel, 1 hour ›");
    expect(fn("laterTodayWords")?.({ ...rest, more: 0 })).toBe("Later today · Optional: guided walk of the citadel, 1 hour ›");
  });
  it("\"and 1 more\" when two are hidden; nothing when one is", () => {
    expect(fn("laterTodayMore")?.(rest)).toBe("and 1 more");
    expect(fn("laterTodayMore")?.({ ...rest, more: 3 })).toBe("and 3 more");
    expect(fn("laterTodayMore")?.({ ...rest, more: 0 })).toBeNull();
  });
  it("the card draws the count in the row's small grey line under its words", () => {
    expect(glance).toContain("laterToday={nextLines.rest ? { words: laterTodayWords(nextLines.rest), more: laterTodayMore(nextLines.rest), open: () => navigate(");
    expect(first).toContain("laterToday?: { words: string; more: string | null; open: () => void } | null;");
    expect(first).toContain("<LineRow l={{ key: \"later-today\", time: null, title: laterToday.words, place: laterToday.more, mine: true }}");
  });
});

describe("4. A new person told \"ask it anything\": Scout is one tap from the first screen, under the greeting", () => {
  const rowFn = first.slice(first.indexOf("export function ScoutAskRow"), first.indexOf("/** The visit's one offer"));
  const cardFn = first.slice(first.indexOf("export function ScoutAsk("), first.indexOf("/** Today's weather where the person sleeps"));
  it("the row's words and the card's new heading", () => {
    expect((H as Record<string, unknown>).ASK_SCOUT_ROW).toBe("Ask Scout anything about the trip");
    expect((H as Record<string, unknown>).TRY_ASKING_SCOUT).toBe("Try asking Scout");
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
    // (Batch 232l: the greeting is told the row is under it, so its first-open line says Scout once)
    const G = "<HomeGreeting tripId={trip!.id} askRow />";
    const g = page.indexOf(G), r = page.indexOf("<ScoutAskRow />"), c = page.indexOf("<TripGlance");
    expect(g).toBeGreaterThan(0);
    expect(r).toBe(g + G.length);
    expect(c).toBeGreaterThan(r);
  });
  it("Scout's card keeps its three questions under \"Try asking Scout\" and loses its \"Ask Scout\" button and its line", () => {
    expect(cardFn).toContain("{TRY_ASKING_SCOUT}");
    expect(cardFn).not.toContain("{ASK_SCOUT}");
    expect(cardFn).not.toContain("ASK_SCOUT_LINE");
    expect(cardFn).not.toContain("wander-open-chat");
    expect(cardFn).toContain("data-scout-question");
    expect(first).not.toContain("Anything about the trip. Type it or say it.");
  });
  it("a card with no question to ask (after the trip) is not drawn: a heading alone is never shown", () => {
    expect(cardFn).toContain("if (questions.length === 0) return null;");
  });
  it("232f's rule holds: Scout's \"ask\" tip never shows on this Home", () => {
    expect(page).toContain("<ScoutTip tripId={trip!.id} scoutCard />");
  });
});
