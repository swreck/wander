/**
 * Batch 244: small true things on Home and the day page (Dec 23 2026; the three fresh readers of Batch 243).
 * Each section is one fix, written before its change and shown failing on b4238b6 (B244_SRC points at that commit's
 * frontend/src). Pure rules are read straight from frontend/src; where a screen draws them, its source is read.
 * Made-up people, hotels and places only.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const SRC = process.env.B244_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => { try { return fs.readFileSync(`${SRC}/${p}`, "utf-8"); } catch { return ""; } };
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const G: Record<string, any> = await import(`${SRC}/lib/guideDisplay.ts`);
const D: Record<string, any> = await import(`${SRC}/lib/daySimple.ts`);
const glance = read("components/TripGlance.tsx");
const day = read("pages/DayPage.tsx");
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

describe("1. \"Then\" only when something above it is under way or still to come first", () => {
  const word =(underWay: boolean, untimedAhead: boolean) => D.nextWord?.({ underWay, untimedAhead });
  it("Pat at 2:00 PM: lunch over, an untimed night line below the 4:30 PM plan, nothing under way: \"Next\"", () => {
    expect(word(false, false)).toBe("Next");
  });
  it("Robin at 4:00 PM, her 3:00 PM coffee under way above the 4:30 PM plan: \"Then\"", () => {
    expect(word(true, false)).toBe("Then");
  });
  it("a morning tour with no time still ahead above the evening's timed line (Batch 165): \"Then\"", () => {
    expect(word(false, true)).toBe("Then");
  });
  it("the day page asks it for the plan's lines and the added plans; an untimed line counts only if drawn above", () => {
    expect(day).not.toContain('T.lines.length > 0 ? "Then" : "Next")');
    expect(day).toContain("nowWords(nowLine!.at - tripNow).replace(/^Next/, thenOrNext(`added-${c.id}`))");
    expect(day).toContain("nowWords(nowLine.at - tripNow).replace(/^Next/, thenOrNext(`item-${i.id}`))");
    expect(day).toMatch(/const thenOrNext = \(key: string\) => nextWord\(\{ underWay: begunLines\.length > 0,\s*untimedAhead: key\.startsWith\("added-"\) \? T\.lines\.some\(\(l\) => listItems\.indexOf\(l\) < planTailIndex\(listItems\)\) : T\.lines\.length > 0 \}\);/);
  });
});

describe("2. a plan added in Wander that Home says has started is marked under way on the day page too", () => {
  const underWay = (at: number | null, now: number) => H.addedPlanUnderWay?.(at, now) as boolean | undefined;
  it("Robin's own 3:00 PM coffee at 4:00 PM: under way", () => {
    expect(underWay(15 * 60, 16 * 60)).toBe(true);
  });
  it("at 3:00 PM itself it is next, not under way; at 5:00 PM, two hours on, Home has let it go and so has the day page", () => {
    expect(underWay(15 * 60, 15 * 60)).toBe(false);
    expect(underWay(15 * 60, 17 * 60)).toBe(false);
    expect(underWay(15 * 60, 16 * 60 + 59)).toBe(true);
  });
  it("a plan with no time is never under way", () => {
    expect(underWay(null, 16 * 60)).toBe(false);
  });
  it("Home's \"Started\" over an added plan and the day page's mark ask the one rule; the day page keeps no copy of it", () => {
    expect(branch).toContain("started: addedPlanUnderWay(r.choice.time ? toMin(r.choice.time) : null, tripNow)");
    expect(day).toContain("timedOwn.filter((c) => !theirPlan(c) && addedPlanUnderWay(toMin(c.time!), tripNow))");
    expect(day).not.toMatch(/leadsUntil|STARTED_LEADS_MIN/);
  });
  it("on the day page: lit \"Started\" when nothing ahead is lit, else \"Started\" over its time, as the plan's own lines", () => {
    expect(day).toMatch(/const startedLitKey = startedLitOf\(begunLines, \(b\) => b\.at, !!nowLine\)\?\.key \?\? null;/);
    expect(day).toContain("startedLitKey === `added-${c.id}` ? nowWords(0) : null");
    expect(day).toMatch(/begunMark && <span className="block text-xs font-normal text-\[#6b5d4a\]" data-started>Started<\/span>/);
  });
});

describe("3. a country's clock words go only with a clock time", () => {
  const JP = "Asia/Tokyo", VN = "Asia/Ho_Chi_Minh", CA = "America/Los_Angeles";
  // A made-up hotel in Tokyo: its check-in drawn "On arrival" after a train, and a dinner at a clock time the same day
  const checkin = { date: "2027-03-07T00:00:00.000Z", time: "15:00", timeZone: JP };
  const beside = (label: string, i: object, phone: string) => G.clockWordsBeside?.(label, i, JP, true, phone);
  it("Pat's phone in Vietnam: \"On arrival\", \"After landing\" and \"Morning\" carry no country", () => {
    expect(beside("On arrival", checkin, VN)).toBeNull();
    expect(beside("After landing", checkin, VN)).toBeNull();
    expect(beside("Morning", checkin, VN)).toBeNull();
  });
  it("the same with the phone in California", () => {
    expect(beside("On arrival", checkin, CA)).toBeNull();
    expect(beside("Morning", checkin, CA)).toBeNull();
  });
  it("a clock time keeps the words it had (lineClockWords, Batch 243)", () => {
    expect(beside("from 3:00 PM", checkin, VN)).toBe(G.lineClockWords(checkin, JP, true, VN));
    expect(beside("from 3:00 PM", checkin, VN)).toBeTruthy();
    expect(beside("7:00 PM", { ...checkin, time: "19:00" }, CA)).toBe(G.lineClockWords({ ...checkin, time: "19:00" }, JP, true, CA));
    expect(beside("7:00 PM", { ...checkin, time: "19:00", timeZone: VN }, VN)).toBeNull();
  });
  it("the day page's line card, its Tomorrow line and Home's rows ask it with the time as drawn", () => {
    expect(day).toContain("const zone = clockWordsBeside(timeLabel(i, day), i, tripZone, !!v.plan);");
    expect(day.split("clockWordsBeside(timeLabel(tomorrowFirst), tomorrowFirst, tripZone, !!v.plan)").length - 1).toBe(2);
    expect(day).not.toMatch(/lineClockWords\(tomorrowFirst|const zone = lineClockWords\(i,/);
    expect(glance).toContain("clockWordsBeside(timeLabel(i, day), i, tz)");
    expect(glance).toContain("clockWordsBeside(words, i, tz, true)");
  });
});

describe("7. after \"See everyone's day\", nothing above the others' row is cut by the top bar", () => {
  const branch7 = day.slice(day.indexOf('if (START_SIMPLE && location.hash === "#others") {'), day.indexOf('if (location.hash === "#plan") {'));
  it("the day page finds what the bar's edge cuts above the others' row", () => {
    expect(day).toMatch(/function cutByBar\(el: HTMLElement\): HTMLElement \| null \{/);
  });
  it("Robin taps the link: the row lands, then what the bar cuts goes fully off the screen (at the page's end, fully on)", () => {
    expect(branch7).toContain("const cut = cutByBar(el);");
    expect(branch7).toMatch(/window\.scrollBy\(0, Math\.ceil\(cut\.getBoundingClientRect\(\)\.bottom - bar\)\)/);
    expect(branch7).toMatch(/if \(cutByBar\(el\) === cut\) window\.scrollBy\(0, Math\.floor\(cut\.getBoundingClientRect\(\)\.top - bar\)\)/);
  });
  it("again as the day above fills in, and never once the person has touched the page", () => {
    expect(branch7).toMatch(/setTimeout\(land, 700\);\s*setTimeout\(land, 1600\);/);
    expect(branch7).toContain("if (!el || touched) return;");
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
