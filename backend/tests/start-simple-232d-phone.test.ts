/**
 * Batch 232d: the first screen of Home after the second fresh reader (behind the start-simple switch; lib/homeFirst,
 * lib/whatChanged, components/HomeFirst, components/TripGlance, pages/HistoryPage). From the lead's list:
 * 1. Each fact once: on any day, when tonight's row names a hotel, the card has no separate check-in line for it.
 * 2. Spacing: tonight's two links as one close pair (one row where they fit, two close rows where they do not); the
 *    card's lines evenly spaced, one line or two.
 * 3. An untimed flight (kind "travel", no time): the plan's own note for it shows under it, in the plan's words.
 * 4. A person's last day with no flight home in the plan: the card says "Your flight home isn't in Wander." (it offered
 *    "Ask Scout" under it until Batch 232e).
 * 5. "What changed": another person's to-do only when it is for them or for everyone; no line about maybes; the same line
 *    repeated on one to-do with nothing between, once.
 * Names are Ken, Larisa, Andy, Julie or made up; hotels and flights are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const W = await import("../../frontend/src/lib/whatChanged.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const history = src("pages/HistoryPage.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;

describe("1. Each fact once: tonight's hotel is not also a check-in line, on any day", () => {
  it("the card leaves out the check-in at tonight's one hotel whenever tonight's row names it, not only on a landing day", () => {
    expect(branch).toContain("!(one && checkinAt(");
    expect(branch).not.toContain("!(landingDay && checkinAt(");
  });
  it("a check-in at another hotel stays (two hotels: tonight's row says both, the card keeps its lines)", () => {
    expect(H.checkinAt({ kind: "checkin", title: "Check in · Another Hotel" }, "Hotel Example Hue")).toBe(false);
  });
});

describe("2. Spacing", () => {
  it("the two links fit on one row when their widths and the gap fit the box (measured: 134 and 172.7 pt; inner 312 at 402, 350 at 440)", () => {
    const fits = fn("linksFit");
    expect(fits).toBeTypeOf("function");
    expect(fits!([134, 172.7], 16, 350)).toBe(true);
    expect(fits!([134, 172.7], 16, 312)).toBe(false);
    expect(fits!([134, 172.7], 16, 303)).toBe(false);
  });
  it("tonight's link in the box, a full 44 pt to tap (Batch 232l: one link; the way from the airport has its own sentence and link)", () => {
    // (Batch 232f: the links are `tonightLinks`, drawn in the box. Until Batch 232l two links shared the row and went to two
    // close rows when they did not fit; since then the box's one link is "Directions in Maps ↗", and the airport's "Ask
    // Scout the ways to go ›" sits under its own sentence)
    const box = card.slice(card.indexOf("data-tonight-box"), card.indexOf("{others && <button"));
    expect(box).toContain("{tonightLinks}");
    const links = card.slice(card.indexOf("const tonightLinks"), card.indexOf("// The way from the airport (Batch 232l"));
    expect(links).toContain("data-tonight-links");
    // (Batch 236 round two, the lead's ruling after reader 236-A 4: a small bordered button, 44 pt tall)
    expect(links).toContain("className={SMALL_BUTTON}");
    expect(first).toContain('const SMALL_BUTTON = "inline-flex items-center justify-center min-h-[44px] ');
    expect(links).not.toContain("Ask Scout");
    expect(first).not.toContain("useLinksOneRow");
  });
  it("each of the card's lines has the same space above and below its words, one line or two (11 pt each side, 44 pt or more)", () => {
    // (Batch 232f: a line is drawn by LineRow, the person's own and the others' alike)
    const row = first.slice(first.indexOf("function LineRow"), first.indexOf("export function FirstCard"));
    // (Batch 232g: ROW_PAD above and below, no 44 pt floor, which had left a one-line line with more space under it)
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one left edge, the time on its own line above the words; 11 pt above and below, 44 pt or more to tap)
    expect(row).toContain('{ "data-next-for-you": true })} className="w-full text-left flex flex-col justify-center"');
    // (Batch 236 round three, the lead's ruling after reader 236-b 4: a row whose "Directions ↗" stands at its address line's end keeps room under that line for it)
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: the row keeps its 11 pt; directions take room at its right)
    expect(row).toContain("style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN, ...(l.directions ? { paddingRight: DIR_ROOM } : {}) }}");
    // (Batch 232i: each list tells its rows whether any of them has a time)
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one left edge, so no list tells its rows whether any has a time)
    expect(card).toContain("<LineRow l={l} open={() => openLine(l)} />");
    expect(first).not.toContain("py-1.5 min-h-[44px]");
  });
});

describe("3. An untimed flight: the plan's own note under it", () => {
  const note = "Backroads books it\nAn evening flight, about 2 hours; a shuttle to the airport. The time can change.";
  it("a line of kind \"travel\" that names a flight and has no time: its first field, whole, in the plan's words", () => {
    const f = fn("untimedFlightNote");
    expect(f).toBeTypeOf("function");
    // (Batch 232i: the carrier field alone; the note says again what the line says, and waits on the day page)
    expect(f!({ kind: "travel", title: "Flight to Example City, 2 hours (the time can change)", time: null, detail: note })).toBe("Backroads books it");
  });
  it("not for a timed one, a numbered flight, a shuttle, or one with no note", () => {
    const f = fn("untimedFlightNote")!;
    expect(f({ kind: "travel", title: "Flight to Example City", time: "19:00", detail: note })).toBe(null);
    expect(f({ kind: "flight", title: "XX 7 · Example (EXA) → Other (OTH)", time: null, detail: note })).toBe(null);
    expect(f({ kind: "travel", title: "Shuttle to the airport, 45 minutes", time: null, detail: note })).toBe(null);
    expect(f({ kind: "travel", title: "Flight to Example City", time: null, detail: null })).toBe(null);
    expect(f({ kind: "travel", title: "Flight to Example City", time: null, detail: "  " })).toBe(null);
  });
  it("the card draws it under the line, its line breaks kept, never cut", () => {
    expect(branch).toContain("note: untimedFlightNote(");
    const line = first.slice(first.indexOf("function LineRow"), first.indexOf("export function FirstCard"));
    const noteSpan = line.slice(line.indexOf("{l.note && "), line.indexOf("</span>}", line.indexOf("{l.note && ")));
    expect(noteSpan).toContain("data-line-note");
    expect(noteSpan).toContain("whitespace-pre-line");
    expect(noteSpan).toContain("{l.note}");
    expect(noteSpan).not.toContain("truncate");
    expect(line.indexOf("{l.title}")).toBeLessThan(line.indexOf("{l.note && "));
  });
});

describe("4. A last day with no flight home in the plan", () => {
  it("the words are the ones Home and the day page already use", () => {
    expect(H.NO_FLIGHT_HOME).toBe("Your flight home isn't in Wander.");
    expect(glance).toContain("Your flight home isn't in Wander.");
  });
  it("on the person's own last day, when the plan holds no flight of theirs leaving: the line (its \"Ask Scout ›\" gone in Batch 232e)", () => {
    expect(branch).toContain("noFlightHome={isPlanTrip(tripId) && today === last && flightHomeMissing(data.items, me, last)}");
    expect(card).toContain("data-no-flight-home");
    expect(card).toContain("{NO_FLIGHT_HOME}");
  });
  it("after the card's lines (or its \"Nothing more\"), before the others' row", () => {
    expect(card.indexOf("data-next-empty")).toBeLessThan(card.indexOf("data-no-flight-home"));
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    expect(card.indexOf("data-no-flight-home")).toBeLessThan(card.indexOf("{!tomorrowFirst && othersPart}"));
  });
});

describe("5. \"What changed\": another person's to-dos only when for them or everyone; no maybes; no repeats", () => {
  type Log = { id: string; entityType: string; entityId: string; actionType: string; userDisplayName: string; description: string };
  const log = (id: string, entityType: string, entityId: string, actionType: string, who: string, description: string): Log =>
    ({ id, entityType, entityId, actionType, userDisplayName: who, description });
  const known = {
    todos: [
      { id: "td-ken", owner: "Ken", sheetRowRef: null },
      { id: "td-group", owner: "Both", sheetRowRef: null },
      { id: "td-all", owner: "Everyone", sheetRowRef: null },
      { id: "td-julie", owner: "Julie", sheetRowRef: null },
    ],
    deadlines: [
      { title: "Book the train", date: "2027-01-07", forWhom: "Ken & Larisa" },
      { title: "Pay the guide", date: "2026-12-24", forWhom: "Everyone" },
    ],
  };
  const logs: Log[] = [
    log("a1", "planning_action", "td-ken", "action_done", "Ken", "ticked off \"Mobile check-in\""),
    log("a2", "planning_action", "td-ken", "action_done", "Ken", "ticked off \"Mobile check-in\""),
    log("a3", "planning_action", "td-group", "action_added", "Ken", "added a to-do: \"Buy water\""),
    log("a4", "planning_action", "td-all", "action_reminder", "Larisa", "set a reminder on \"Passports\""),
    log("a5", "planning_action", "td-gone", "action_added", "Ken", "added a to-do: \"Pack\""),
    log("a6", "planning_action", "td-julie", "action_done", "Ken", "ticked off \"Julie's visa\""),
    log("m1", "action_mark", "deadline:Book the train|2027-01-07", "action_marked_done", "Ken", "marked \"Book the train\" done"),
    log("m2", "action_mark", "deadline:Pay the guide|2026-12-24", "action_marked_done", "Ken", "marked \"Pay the guide\" done"),
    log("m3", "action_mark", "deadline:Book a gone train|2027-01-07", "action_marked_done", "Ken", "marked \"Book a gone train\" done"),
    log("e1", "experience", "x1", "maybe_added", "Andy", "Andy: maybe — \"Egg coffee\" (Hanoi)"),
    log("e2", "experience", "x1", "maybe_removed", "Andy", "Andy took \"Egg coffee\" off Hanoi's maybes"),
    log("e3", "experience", "x2", "maybe_in", "Julie", "Julie is in on \"A bike tour\""),
    log("p1", "day_choice", "c1", "plan_added", "Larisa", "added a plan for Dec 22: Coffee"),
  ];
  it("for Julie: her to-do, the group's and everyone's; everyone's deadline; the plan; none of Ken's own; no maybes", () => {
    expect(W.whatChangedFor(logs, "Julie", known).map((l: Log) => l.id)).toEqual(["p1", "a3", "a4", "a6", "m2"]);
  });
  it("for Andy, whose maybes they were: still no line about a maybe", () => {
    expect(W.whatChangedFor(logs, "Andy", known).map((l: Log) => l.id)).not.toContain("e1");
    expect(W.whatChangedFor(logs, "Andy", known).map((l: Log) => l.id)).not.toContain("e2");
  });
  it("for Ken: his own to-dos and marks, a deleted to-do he wrote, and the repeated tick once", () => {
    const ken = W.whatChangedFor(logs, "Ken", known).map((l: Log) => l.id);
    expect(ken).toEqual(["p1", "a1", "a3", "a4", "a5", "a6", "m1", "m2", "m3"]);
  });
  it("a tick, a \"not done\", then a tick again: all three stay", () => {
    const three = [
      log("b1", "planning_action", "td-ken", "action_done", "Ken", "ticked off \"Mobile check-in\""),
      log("b2", "planning_action", "td-ken", "action_reopened", "Ken", "marked \"Mobile check-in\" not done"),
      log("b3", "planning_action", "td-ken", "action_done", "Ken", "ticked off \"Mobile check-in\""),
    ];
    expect(W.whatChangedFor(three, "Ken", known).map((l: Log) => l.id)).toEqual(["b1", "b2", "b3"]);
  });
  it("History reads the trip's to-dos and its deadlines behind the switch only, and hands them over", () => {
    expect(history).toMatch(/START_SIMPLE \? useWhoseTodos\(/);
    expect(history).toMatch(/whatChangedFor\([^;]*, user\?\.displayName, whose/);
  });
});
