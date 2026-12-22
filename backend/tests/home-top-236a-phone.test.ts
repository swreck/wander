/**
 * Batch 236 A: the new Home's top, under the map, in two rows (behind the start-simple switch). Ken, Dec 21 2026, on the
 * new Home on his phone: "Almost a half inch wasted space at the top where the name and the gear are." Met: the trip's
 * name large, its dates, a row of five controls (search, "?", "What changed", the gear, "Ken"), the greeting and a
 * first-visits sentence: about 208 pt from the map's foot to the row that opens Scout.
 * Fixed means, the same for a planner and for everyone else:
 * - Row 1, 44 pt: the greeting at the left; at the right search, then the gear, each 44 by 44. A planner with something to
 *   review keeps "N to review" (round two, the lead's ruling 9: a quiet chip at row 2's right end, never in row 1).
 * - Row 2, one line of small words: the trip's name with its ▾ (the trip picker, 44 pt to tap without making the row
 *   taller), " · ", the short dates. A long name is cut with "…"; the dates are never cut.
 * - After the trip ("Welcome home"), no greeting: the trip's name in row 1, the dates alone in row 2.
 * - Gone from the top: "?", "What changed", the person's name, the Ideas link and "This is your trip, day by day.". Each is
 *   still reached: "How Wander works" ("What each screen is for") and "What changed" are the last rows of Home's list for
 *   everyone, a planner too; the Ideas row (Ken and Andy) at the list's foot; the profile from a row in Settings.
 * - A stop the map can't show is still said, under row 2.
 * Rules from frontend/src (B236_SRC points at the commit before, to see them fail). Names are Ken, Larisa, Andy, Julie.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B236_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const page = read("pages/TripOverview.tsx");
const first = read("components/HomeFirst.tsx");
const links = read("components/HomeLinks.tsx");
const settings = read("pages/SettingsPage.tsx");
const S: Record<string, unknown> = await import(`${SRC}/lib/homeSimple.ts`);
/** HomeTop, from its export to the next export */
const top = (() => { const a = first.indexOf("export function HomeTop("); if (a < 0) return ""; const b = first.indexOf("\nexport ", a + 10); return first.slice(a, b < 0 ? undefined : b); })();

describe("Ken opens the new Home: two rows under the map, then Scout", () => {
  it("the new Home draws HomeTop, and the old row of controls only where the new Home is not drawn", () => {
    expect(page).toMatch(/<HomeTop\b/);
    // (the row of five controls is the older Home's and a follower's, unchanged)
    expect(page).toMatch(/\{simple \? null : <div className="flex items-center gap-1 mb-3">/);
    // (the trip's large name and dates under the map are the older Home's; the new Home's are in its two rows)
    expect(page).toMatch(/\{simple \? null : <div className="px-4 pt-3">/);
  });
  it("row 1: 40 pt, the greeting at its left in its size and weight as before", () => {
    // (Batch 236 round three, the lead's ruling after reader 236-b 1: 84 pt or less from the map's foot to Scout's card: row 1 is 40 pt, the greeting's line box its words'
    // 24 pt; search and the gear keep 44 by 44 by standing 4 pt over the map's foot)
    expect(top).toMatch(/data-home-top-row[^>]*className="[^"]*h-10/);
    expect(top).toMatch(/text-xl leading-6 font-light text-\[#3a3128\][^"]*" data-home-greeting/);
    expect(top).toContain("greetingWords(user?.displayName, hour)");
  });
  it("row 1's right: search, then the gear, each 44 by 44, as before; no \"?\", \"What changed\", person's name or Ideas link", () => {
    // (round two, ruling 15: HomeTop exists, and has none of what left the top; on the commit before, it fails here)
    expect(top.length).toBeGreaterThan(500);
    expect(top).not.toContain('aria-label="How Wander works"');
    expect(top).not.toContain("What changed");
    expect(top).not.toContain("navigate(\"/profile\")");
    expect(top).not.toContain("IdeasLink");
    const s = top.indexOf('aria-label="Search the trip"'), g = top.indexOf('aria-label="Settings"');
    expect(s).toBeGreaterThan(-1);
    expect(g).toBeGreaterThan(s);
    expect(top.match(/w-\[44px\] h-\[44px\]/g)?.length).toBeGreaterThanOrEqual(2);
  });
  it("a planner with something to review keeps \"N to review\": at row 2's right end (round two, ruling 9)", () => {
    const r = top.indexOf("to review ›"), d = top.indexOf("data-home-top-dates");
    expect(r).toBeGreaterThan(-1);
    expect(r).toBeGreaterThan(d);
    expect(page).toMatch(/review=\{isPlanner \? pendingApprovals : 0\}/);
  });
  it("row 2: the trip's name and its ▾ open the trip picker, 44 pt to tap without making the row taller", () => {
    expect(top).toMatch(/data-home-top-line/);
    // (round two, ruling 10: 8 pt of reach above its line, under the greeting's words, and 16 below; a drawn chevron)
    // (Batch 236 round four-B, the lead: the reach centred on its words: 11 pt above and 13 below)
    // (Batch 236 round six, the lead after reader 236-e: no control's reach covers Scout's card; the name's reach 12 pt above its line and 11 below (43 pt), ending on the card's top edge and 10 pt under the greeting's middle, where a tap snapped to it at 9)
    expect(top).toMatch(/data-trip-picker[^>]*className="[^"]*pt-\[12px\] pb-\[11px\] -mt-\[12px\] -mb-\[11px\]/);
    expect(top).toContain("data-trip-caret");
    expect(page).toMatch(/onPicker=\{\(\) => setShowTripSwitcher\(true\)\}/);
  });
  it("row 2: a long name is cut with \"…\"; the dates are never cut", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 2: the dates leave whole before the name is cut; a name cut alone ends "…" with no space)
    expect(top).toMatch(/<span className="whitespace-nowrap overflow-hidden" data-trip-name>\{fit \? fit\.name : title\}<\/span>/);
    expect(top).toMatch(/className="shrink-0 whitespace-nowrap" data-home-top-dates/);
    expect(page).toMatch(/dates=\{planHere \? \(trip\.startDate && trip\.endDate \? rowDates\(/);
  });
  it("after the trip there is no greeting: the trip's name is in row 1, the dates alone in row 2", () => {
    expect(top).toContain("const home = !!copy && welcomeHomeShows(copy, viewerOf(user));");
    // row 1: the name, in the greeting's size and weight, opening the trip picker; the greeting only when not home
    // (round three: the name's line box its words' 24 pt, as the greeting's; then the picker's one chevron)
    expect(top).toMatch(/data-trip-picker-large[^>]*>\s*<span className="truncate text-xl leading-6 font-light text-\[#3a3128\]">\{title\}<\/span>\s*<TripCaret large \/>/);
    expect(top).toMatch(/\{home \? nameInRow1 : <p [^>]*data-home-greeting>/);
    // row 2: its name and " · " only when the name is not in row 1
    // (Batch 236 round four, the lead's ruling after reader 236-c 2: named: not home, and a name)
    expect(top).toContain("const named = !home && !!title;");
    expect(top).toMatch(/\{named && <>[\s\S]{0,400}data-trip-picker /);
  });
  it("a stop the map can't show is still said, under row 2", () => {
    const t = page.indexOf("<HomeTop");
    const block = page.slice(t, page.indexOf("</HomeTop>", t));
    expect(block).toContain("isn't on the map — Wander doesn't know exactly where it is yet.");
  });
});

describe("gone from the top, and each still reached", () => {
  it("\"This is your trip, day by day.\" is no longer drawn on the new Home", () => {
    expect(first).not.toContain("data-home-intro");
    expect(first).not.toContain("homeIntro(");
  });
  it("Home's list ends with \"How Wander works\" then \"What changed\", for a planner too; the Ideas row at its foot", () => {
    const rows = S.newHomeRows as ((r: string[], p: { ideas: boolean }) => string[]) | undefined;
    expect(rows).toBeTypeOf("function");
    // a traveler's list, as homeRows gives it, and a planner's (who had "Recent activity" there, under the same name)
    expect(rows!(["todos", "weather", "whole", "people", "history"], { ideas: false })).toEqual(["todos", "weather", "whole", "people", "help", "history"]);
    expect(rows!(["todos", "weather", "whole", "people", "activity"], { ideas: false })).toEqual(["todos", "weather", "whole", "people", "help", "history"]);
    expect(rows!(["todos", "people"], { ideas: true })).toEqual(["todos", "people", "help", "history", "ideas"]);
  });
  it("the help row's words: \"How Wander works\", under it \"What each screen is for\"; it opens How Wander works", () => {
    expect(links).toMatch(/title: "How Wander works", sub: "What each screen is for", onOpen: \(\) => navigate\("\/guide"\)/);
  });
  it("a planner's \"What changed\" row opens What changed, its newest line under it", () => {
    // (Batch 241 E3: everyone's row names the newest change, a moved time still to come first)
    expect(links).toMatch(/k === "history"\) return \{ key: "history", title: "What changed", sub: START_SIMPLE && moved \? moved\.words : START_SIMPLE && feed\[0\] \? oneLine\(activityWords\(feed\[0\]\)\)/);
  });
  it("the Ideas row is Ideas for Wander's members' only, at the list's foot", () => {
    expect(links).toMatch(/Ideas for Wander/);
    expect(links).toMatch(/ideasUnseen\(/);
  });
  it("the profile opens from a row in Settings, \"Your profile\"", () => {
    expect(settings).toMatch(/START_SIMPLE && !fromHome && <section>[\s\S]{0,400}navigate\("\/profile"\)[\s\S]{0,400}Your profile/);
  });
  it("How Wander works says where the profile is on the new Home, and keeps its words on the older one", () => {
    expect(read("lib/helpSections.ts")).toContain('${START_SIMPLE ? "Tap the gear at the top of Home, then **Your profile**." : "Tap your name at the top of Home for your Profile."}');
  });
});
