/**
 * Batch 244: small true things on Home and the day page (Dec 23 2026; the three fresh readers of Batch 243).
 * Each section is one fix, written before its change and shown failing on b4238b6 (B244_SRC points at that commit's
 * frontend/src). Pure rules are read straight from frontend/src; where a screen draws them, its source is read.
 * Made-up people, hotels and places only.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B244_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => { try { return fs.readFileSync(`${SRC}/${p}`, "utf-8"); } catch { return ""; } };
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const glance = read("components/TripGlance.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean };
const line = (key: string, time: string | null, title = key): L => ({ key, time, title, place: null, mine: true });
const keys = (g: { lines: L[] } | null | undefined) => (g ? g.lines.map((l) => l.key) : null);

describe("4. tomorrow's preview: the same lines whether or not the person has a line today", () => {
  // A move day tomorrow, in the order lived: out of one hotel, into the next before the meeting, then the meeting
  const move = [line("out", null, "Check out · Riverside Inn"), line("in", null, "Check in · Lakeview Hotel"),
    line("meet", "10:30 AM", "Meet the guides · Lakeview Hotel"), line("walk", "11:30 AM", "Walk through the old town"), line("lunch", "1:00 PM", "Lunch")];
  const preview = (lines: L[]) => H.tomorrowPreview?.({ date: "2027-03-11" }, "2027-03-10", lines) as { lines: L[]; more: boolean } | null | undefined;
  it("Pat, with a plan today, and Robin, with none: the check-out, the check-in, then the 10:30 AM meeting", () => {
    expect(keys(preview(move))).toEqual(["out", "in", "meet"]);
    expect(preview(move)!.more).toBe(true);
  });
  it("Home asks one rule for every card: whether the person has a line today is not a question it asks", () => {
    expect(branch).toContain("tomorrowPreview(nextOwnDay, today, tomorrowOwn)");
    expect(branch).not.toMatch(/tomorrowGroup\(later, today, cardLines\.length === 0/);
  });
  it("the check-out is never the row cut when it is tomorrow's first thing (three untimed lines, then the first timed)", () => {
    const untimed = [line("out", null, "Check out · Riverside Inn"), line("in", null, "Check in · Lakeview Hotel"), line("bags", null, "Bags to the van"),
      line("meet", "10:30 AM", "Meet the guides")];
    expect(keys(preview(untimed))).toEqual(["out", "in", "meet"]);
  });
  it("the next own day is worked out whatever today's card holds, so the bottom row gives way to the same preview", () => {
    expect(branch).toMatch(/const nextOwnDay = firstLaterDay\(laterDays, today, last\);/);
    expect(branch).toMatch(/tomorrow=\{tomorrowAhead \? null : tomorrowFirst\}/);
  });
});

describe("6. under \"The others today\", a plan added in Wander goes where the day page puts it", () => {
  const slot = (lines: { at: number | null; tail?: boolean }[], at: number | null) => H.addedPlanSlot?.(lines, at) as number | undefined;
  it("Robin's Home at 2:00 PM: the others' untimed evening line and a 3:00 PM coffee someone added: the coffee first", () => {
    expect(slot([{ at: null, tail: true }], 15 * 60)).toBe(0);
  });
  it("a later timed line of theirs: the coffee goes before it, after their untimed morning line", () => {
    expect(slot([{ at: null }, { at: 18 * 60 }, { at: null, tail: true }], 15 * 60)).toBe(1);
  });
  it("nothing later and no evening line: at the end", () => {
    expect(slot([{ at: 13 * 60 }, { at: null }], 15 * 60)).toBe(2);
  });
  it("Home's own rows and the others' rows ask the one rule; one with no time still goes last among the others", () => {
    expect(branch).toMatch(/theirRows\.splice\(row\.at === null \? theirRows\.length : addedPlanSlot\(theirRows, row\.at\), 0, row\)/);
    expect(glance).toMatch(/out\.splice\(addedPlanSlot\(/);
    expect(branch).toMatch(/const theirTail = theirLines\[planTailIndex\(theirLines\)\];/);
  });
});
