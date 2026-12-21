/**
 * Batch 236 D: where the others are right now, Home's part (behind the start-simple switch). The moment: a traveler wakes
 * late and opens Home. Wander never knows where anyone is (a new kind of personal data is Ken's to allow); the plan knows
 * what is under way and where.
 * Fixed means: a line of the person's own, or of "The others today", that is under way now ("Started") and whose place the
 * plan holds shows, under its words, the place as today and one link "Directions in Maps ↗" to that place. No place in the
 * plan: no link, nothing invented. The others' line says "Started" too. By day, "Where is everyone right now?" is among
 * Scout's questions (Scout's answer is the other builder's part).
 * Rules from frontend/src (B236_SRC points at the commit before, to see them fail). Names are Ken, Larisa, Andy, Julie;
 * places are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B236_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const first = read("components/HomeFirst.tsx");
const glance = read("components/TripGlance.tsx");
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const row = first.slice(first.indexOf("function LineRow("), first.indexOf("/** The sheet \"Show a driver the address\""));
const PLACE = "Example Bar, Example Hotel Hanoi, 15 Example Street";

describe("Julie slept in: a line under way whose place the plan holds", () => {
  it("a started line with a place: directions to that place, from where the phone is", () => {
    const d = H.startedDirections?.({ started: true }, PLACE);
    expect(d).toBe(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(PLACE)}`);
  });
  it("not under way, or no place in the plan: no link, nothing invented", () => {
    expect(H.startedDirections).toBeTypeOf("function");
    expect(H.startedDirections({ started: false }, PLACE)).toBeNull();
    expect(H.startedDirections({}, PLACE)).toBeNull();
    expect(H.startedDirections({ started: true }, null)).toBeNull();
    expect(H.startedDirections({ started: true }, "   ")).toBeNull();
  });
  it("Home's card gives each of the plan's lines its link by that rule, from the plan's own place", () => {
    expect(branch).toMatch(/const started = startedLine\(\{ passed, endTime: r\.guide\.endTime, kind: r\.guide\.kind, title: r\.guide\.title \}\);/);
    expect(branch).toMatch(/directions: startedDirections\(\{ started \}, r\.guide\.place\)/);
  });
  it("under the line's words and place: one \"Directions ↗\", outside the line's own button, 44 pt to tap", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 3 and 4: Home's one name for directions, on the card's small bordered button; the rubric's R4 amended)
    // (Batch 236 round three, the lead's ruling after reader 236-b 4: at the end of the address line when the row has one; under the words when it has none)
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: centred on its row at the right, a compact outline in a 44 pt reach)
    expect(row).toMatch(/<a href=\{l\.directions\} target="_blank" rel="noreferrer" data-line-directions[^>]*\n\s+className="absolute right-0 top-1\/2 -translate-y-1\/2 h-\[44px\] flex items-center">/);
    expect(row).toContain("<span className={DIR_OUTLINE}>{DIRECTIONS_WORDS}</span>");
    // (the link is not inside the button: a link in a button is neither)
    const button = row.slice(row.indexOf("<button"), row.indexOf("</button>"));
    expect(button).not.toContain("data-line-directions");
    // (the row with the link keeps 44 pt to tap)
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: every row has the 44 pt floor)
    expect(row).toMatch(/minHeight: ROW_MIN/);
  });
  it("the link sits in the words' column, under the words", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one left edge: the button at the words' edge, right under the line's button)
    // (Batch 236 round three, the lead's ruling after reader 236-b 4: over the row at its address line's end, its left the address's room; with no address, under the words)
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: over the row at its right, the row's words wrapping at one width that leaves it room)
    expect(row).toMatch(/\{row\}\n\s+\{\/\* \(centred on the row/);
    expect(row).toContain("...(l.directions ? { paddingRight: DIR_ROOM } : {})");
    expect(row).not.toContain("w-[4.75rem]");
  });
});

describe("the others' lines", () => {
  const theirs = { key: "a", time: "10:00 AM", title: "Bat Trang bike tour", place: "Example Street", mine: true, passed: true, started: true, directions: "https://www.google.com/maps/dir/?api=1&destination=x" };
  it("a line of theirs under way says \"Started\", with its place and its link", () => {
    const r = H.othersRow(theirs, "Andy & Julie");
    expect(r.title).toBe("Andy & Julie · Bat Trang bike tour");
    expect(r.started).toBe(true);
    expect(r.place).toBe("Example Street");
    expect(r.directions).toBe(theirs.directions);
    expect(r.mine).toBe(false);
  });
  it("a line of theirs not under way: no address under it, as before (Batch 232g), and no link", () => {
    const r = H.othersRow({ ...theirs, started: false, passed: false }, "Andy & Julie");
    expect(r.place).toBeNull();
    expect(r.directions ?? null).toBeNull();
  });
});

describe("Scout is asked, never Home guessing", () => {
  it("by day \"Where should everyone be now?\" is among Scout's questions", () => {
    // (Batch 240, the lead after three fresh readers: "Where is everyone right now?" reads "Where should everyone be now?", Wander cannot see people)
    expect(H.scoutQuestions(10 * 60 + 30, false)).toContain("Where should everyone be now?");
  });
  it("nothing on Home claims to know where a person is", () => {
    for (const s of [first, branch]) expect(s).not.toMatch(/navigator\.geolocation|is now at|is at the|You are at/);
  });
});
