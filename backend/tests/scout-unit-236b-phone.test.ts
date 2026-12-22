/**
 * Batch 236 B: Scout on the new Home, one card (behind the start-simple switch). Ken, Dec 21 2026: "split scout that's
 * confusing even though there's no other way to do it." Met: a row "Ask Scout anything about the trip" above the day's
 * card, and a second card "Try asking Scout" with three questions far below it; the bar's Scout button made three.
 * Fixed means: one white card, directly under the top's two rows, where the row was. Line 1, 44 pt: the bar's Scout glyph
 * and "Ask Scout anything about the trip", a button that opens Scout with its box empty. A hairline, then line 2: the
 * clock's questions as chips in one row that scrolls sideways, each one line of words (never cut inside a word) and 44 pt
 * to tap; the row's right edge fades; no scrollbar; a tap asks at once. No plan on the phone, or no question for this hour:
 * line 1 alone, no hairline. By day four questions, "Where is everyone right now?" second; the evening's three and the last
 * evening's as they were. "Try asking Scout" is gone from Home.
 * Rules from frontend/src (B236_SRC points at the commit before, to see them fail). Names are Ken, Larisa, Andy, Julie.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B236_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const page = read("pages/TripOverview.tsx");
const first = read("components/HomeFirst.tsx");
const bar = read("components/BottomNav.tsx");
const unit = (() => { const a = first.indexOf("export function ScoutUnit("); if (a < 0) return ""; const b = first.indexOf("\nexport ", a + 10); return first.slice(a, b < 0 ? undefined : b); })();
const GLYPH = "M5.5 3h13A2.5 2.5 0 0 1 21 5.5v9a2.5 2.5 0 0 1-2.5 2.5H8.2l-4.4 3.8A.5.5 0 0 1 3 20.4V5.5A2.5 2.5 0 0 1 5.5 3z";

describe("Ken opens Home: Scout is in one place, the card under the top's two rows", () => {
  it("Home draws one Scout card, right under the top, above today's card; no second card further down", () => {
    const t = page.indexOf("</HomeTop>"), u = page.indexOf("<ScoutUnit tripId={trip!.id} />"), c = page.indexOf("<TripGlance");
    expect(u).toBeGreaterThan(0);
    expect(page.slice(t + "</HomeTop>".length, u).trim()).toBe("");
    expect(c).toBeGreaterThan(u);
    expect(page).not.toMatch(/<ScoutAsk tripId|<ScoutAskRow \/>/);
    expect(first).not.toMatch(/export function ScoutAsk\(|export function ScoutAskRow\(/);
  });
  it("\"Try asking Scout\" is gone from Home", () => {
    expect(first).not.toContain("TRY_ASKING_SCOUT");
    expect(H.TRY_ASKING_SCOUT).toBeUndefined();
  });
  it("line 1: the bar's Scout glyph and \"Ask Scout anything about the trip\", a button that opens Scout with its box empty", () => {
    expect(bar).toContain(GLYPH);
    // (Batch 241 H2: the one shape lives in lib/scoutBubble.ts, and Home's row leads with it)
    expect(first).toContain("SCOUT_BUBBLE_PATH");
    expect(read("lib/scoutBubble.ts")).toContain(GLYPH);
    expect(unit).toMatch(/<button type="button" onClick=\{\(\) => window\.dispatchEvent\(new CustomEvent\("wander-open-chat"\)\)\} data-scout-ask-row/);
    expect(unit).toContain("<ScoutBubble />");
    expect(unit).toContain("{ASK_SCOUT_ROW}");
    expect(unit).toMatch(/data-scout-ask-row[^>]*min-h-\[44px\]/);
    expect(unit).not.toMatch(/<input|<textarea|contentEditable|focus\(/);
  });
  it("a hairline, then the questions as chips in one row that scrolls sideways, its right edge fading, no scrollbar", () => {
    expect(unit).toMatch(/border-t border-\[#efe9df\]/);
    expect(unit).toMatch(/data-scout-chips[^>]*className="[^"]*flex[^"]*overflow-x-auto[^"]*\[scrollbar-width:none\][^"]*\[&::-webkit-scrollbar\]:hidden/);
    // (Batch 236 round six, the lead after reader 236-e: once the row has moved, its left edge fades too; at rest the right edge alone)
    expect(unit).toMatch(/maskImage: fade, WebkitMaskImage: fade/);
    expect(unit).toContain("const fade = moved ? CHIPS_FADE_BOTH : CHIPS_FADE;");
    // (Batch 240, the lead after three fresh readers: the fade ends 8 pt before the edge, at every width)
    expect(first).toMatch(/const CHIPS_FADE = "linear-gradient\(to right, #000 calc\(100% - \d+px\), transparent calc\(100% - \d+px\)\)";/);
  });
  it("each chip is one line of words, never cut, 44 pt to tap, and asks at once", () => {
    expect(unit).toMatch(/data-scout-question className="shrink-0 min-h-\[44px\]/);
    expect(unit).toMatch(/<span className="whitespace-nowrap [^"]*rounded-full[^"]*">\{q\}<\/span>/);
    expect(unit).toContain("window.dispatchEvent(new CustomEvent(\"wander:ask-scout\", { detail: { question } }))");
  });
  it("no plan on the phone, or no question for this hour: line 1 alone, no hairline", () => {
    expect(unit).toMatch(/const offered = !copy && !planInHand\(tripId\) \? \[\] : questions;/);
    // (Batch 236 round three, the lead's ruling after reader 236-b 3: no question chips while the evening question or the nightly ask stands in the card)
    // (Batch 236 round four, the lead's ruling after reader 236-c 10: the questions stay at every hour)
    expect(unit).toMatch(/\{offered\.length > 0 && \(\n\s*<div className="border-t border-\[#efe9df\]"/);
    // (the card itself is always drawn: line 1 opens Scout whether or not there is a question)
    expect(unit).not.toMatch(/return null/);
  });
});

describe("the clock's questions", () => {
  it("by day, four, in the lead's order: what to wear, where everyone is, dinner, tomorrow", () => {
    // (Batch 240, the lead after three fresh readers: "Where is everyone right now?" reads "Where should everyone be now?", Wander cannot see people)
    expect(H.scoutQuestions(9 * 60 + 30, false)).toEqual(["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?", "What are we doing tomorrow?"]);
    expect(H.scoutQuestions(16 * 60 + 59, false)).toHaveLength(4);
  });
  it("the evening's three and the last evening's, as they were", () => {
    expect(H.scoutQuestions(17 * 60, false)).toEqual(["What are we doing tomorrow?", "What time do we start tomorrow?", "What should I wear tomorrow?"]);
    // (Batch 240, the lead after three fresh readers: from 6 PM to 11 PM "Who pays next?" first)
    expect(H.scoutQuestions(18 * 60, true, true)).toEqual(["Who pays next?", "When is my flight home?", "How do I get to the airport?"]);
    expect(H.scoutQuestions(18 * 60, true, false)).toEqual(["Who pays next?"]);
    expect(H.scoutQuestions(17 * 60 + 30, true, false)).toEqual([]);
  });
  it("a last day by day: nothing that names tomorrow, \"Where should everyone be now?\" kept", () => {
    expect(H.scoutQuestions(10 * 60, true)).toEqual(["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?"]);
  });
  it("after the trip, none", () => {
    expect(H.scoutQuestions(10 * 60, false, false, true)).toEqual([]);
  });
});
