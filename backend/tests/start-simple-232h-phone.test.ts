/**
 * Batch 232h: tomorrow said once on the evening card (behind the start-simple switch; lib/homeFirst,
 * components/HomeFirst, components/TripGlance). Each test starts from a person's moment.
 * When the person has no own line left on today's card and their next own line is tomorrow, the card reads, under
 * "Nothing more on the plan for you today.", a label "Tomorrow · <the day>" and tomorrow's own lines as rows (up to three
 * in the order lived, the first timed line always one of them), each opening tomorrow's day page; "See all of tomorrow ›"
 * only when more remain. The bottom "Tomorrow · …" row is then not drawn. A later day than tomorrow keeps the "Next for
 * you: <day> · … ›" row. (Batch 244: a card with own lines today shows tomorrow's same lines; lib/homeFirst
 * tomorrowPreview, which no longer asks whether the card is empty. The third argument below is that old question, kept
 * so each case reads as it did.)
 * Names are Ken, Larisa, Andy, Julie or made up; hotels, airports and flights are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean; note?: string | null };
const line = (key: string, mine: boolean, time: string | null, title = key): L => ({ key, time, title, place: null, mine });
type G = { date: string; label: string; lines: L[]; more: boolean } | null;
const group = (later: unknown, today: unknown, _cardEmpty: boolean, lines: unknown) => fn("tomorrowPreview")?.(later, today, lines) as G | undefined;

// Ken's Tuesday, Dec 22 in the plan's order: the morning's city walk with coffee on Train Street, then the 4:00 PM cooking class
const dec22 = [line("city", true, null, "City exploration, coffee on Train Street"), line("cook", true, "4:00 PM", "Cooking class")];

describe("Ken, Mon Dec 21 9:00 PM, back at the hotel with nothing left today", () => {
  it("one label for tomorrow, in the form the Today label uses, and tomorrow's two lines under it", () => {
    const g = group({ date: "2026-12-22" }, "2026-12-21", true, dec22);
    expect(g).toBeTruthy();
    expect(g!.label).toBe("Tomorrow · Tuesday, Dec 22");
    expect(g!.lines.map((l) => l.title)).toEqual(["City exploration, coffee on Train Street", "Cooking class"]);
    expect(g!.lines[1].time).toBe("4:00 PM");
    expect(g!.more).toBe(false);
  });
  it("the label is the Today label's form: \"Today · \" over the long day, the same day words", () => {
    expect(branch + glance).toContain("Today · {dayLabel(today)}");
    expect(glance).toContain('weekday: "long", month: "short", day: "numeric"');
    expect(fn("tomorrowLabel")?.("2026-12-22")).toBe("Tomorrow · Tuesday, Dec 22");
  });
  it("\"Cooking class\" once on the card: the bottom Tomorrow row is not passed while tomorrow's group shows", () => {
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: the bottom Tomorrow is drawn in the card's one form for Tomorrow: tomorrowFirst)
    expect(branch).toMatch(/tomorrow=\{tomorrowAhead \? null : tomorrowFirst\}/);
  });
  it("the \"Next for you: Tue, Dec 22 · … ›\" row is not drawn with the group (Batch 232i: the group stands at the card's foot)", () => {
    const empty = card.indexOf("data-next-empty");
    const grp = card.indexOf("data-tomorrow-ahead");
    expect(empty).toBeGreaterThan(0);
    // (Batch 236 round four, the lead's ruling after reader 236-c 8: Tomorrow right after Tonight, before the deadlines and the others)
    expect(grp).toBeLessThan(card.indexOf('data-card-part="deadlines-soon"'));
    expect(grp).toBeGreaterThan(card.indexOf('data-card-part="tonight"'));
    expect(card).toMatch(/tomorrowAhead \? \(/);
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: the row in the own list, parted by hairlines)
    expect(card).toContain("{next.lines.length === 0 && !tomorrowAhead && later && <li><button");
  });
  it("its label in the \"Next for you\" heading's style, and its rows laid out as today's rows are", () => {
    const at = card.indexOf("data-tomorrow-label");
    expect(at).toBeGreaterThan(0);
    expect(card.slice(card.lastIndexOf("<h3", at), at)).toContain('className="text-xs uppercase tracking-wide text-[#6b5d4a]"');
    const grp = card.slice(card.indexOf("data-tomorrow-ahead"), card.indexOf("{tomorrow}"));
    expect(grp).toContain("<LineRow");
  });
  it("each row opens tomorrow's day page", () => {
    expect(branch).toMatch(/tomorrowAhead=\{[\s\S]*?open: \(l\) => navigate\(l\.key\.startsWith\("train-"\) \? `\/day\/\$\{tomorrow\}#trains` : lineHref\(tomorrow, l\.key, /);
  });
});

describe("tomorrow's lines by 232g's rule 1", () => {
  it("up to three, in the order lived", () => {
    const ahead = ["a", "b", "c", "d"].map((k, n) => line(k, true, `${8 + n}:00 AM`));
    expect(group({ date: "2026-12-22" }, "2026-12-21", true, ahead)!.lines.map((l) => l.key)).toEqual(["a", "b", "c"]);
  });
  it("the first timed line always among them: three untimed, then a timed one, which takes the third place", () => {
    const ahead = [line("a", true, null), line("b", true, null), line("c", true, null), line("d", true, "7:30 PM")];
    expect(group({ date: "2026-12-22" }, "2026-12-21", true, ahead)!.lines.map((l) => l.key)).toEqual(["a", "b", "d"]);
  });
  it("more lines tomorrow than the three: \"See all of tomorrow ›\", and only then", () => {
    const ahead = ["a", "b", "c", "d"].map((k) => line(k, true, null));
    expect(group({ date: "2026-12-22" }, "2026-12-21", true, ahead)!.more).toBe(true);
    expect(group({ date: "2026-12-22" }, "2026-12-21", true, dec22)!.more).toBe(false);
    expect((H as Record<string, unknown>).SEE_ALL_TOMORROW).toBe("See all of tomorrow ›");
    expect(card).toMatch(/tomorrowAhead\.more && /);
  });
});

describe("the cards that do not change", () => {
  it("Ken, Mon Dec 21 9:00 AM, his own lines still ahead today: tomorrow's same lines (Batch 244)", () => {
    expect(group({ date: "2026-12-22" }, "2026-12-21", false, dec22)).toEqual(group({ date: "2026-12-22" }, "2026-12-21", true, dec22));
    expect(group({ date: "2026-12-22" }, "2026-12-21", false, dec22)!.lines.map((l) => l.title)).toEqual(["City exploration, coffee on Train Street", "Cooking class"]);
  });
  it("a person whose next own line is two days off keeps the \"Next for you: <day> · … ›\" row", () => {
    expect(group({ date: "2026-12-23" }, "2026-12-21", true, dec22)).toBeNull();
    expect(card).toContain("{later.words}");
  });
  it("no own line ahead at all: no group", () => {
    expect(group(null, "2026-12-21", true, dec22)).toBeNull();
  });
  it("the month's end: Dec 31 to Jan 1 is tomorrow", () => {
    expect(group({ date: "2027-01-01" }, "2026-12-31", true, dec22)!.label).toBe("Tomorrow · Friday, Jan 1");
  });
});

describe("a flight tomorrow: Wander's leave time, said once", () => {
  it("the bottom row's \"Leave about … (Wander's estimate)\" goes under the flight's row", () => {
    expect(fn("tomorrowLeaveNote")?.(". Leave about 7:45 AM (Wander's estimate)", [line("f", true, "10:30 AM", "VN 1541 · Hanoi to Hue")]))
      .toBe("Leave about 7:45 AM (Wander's estimate)");
  });
  it("the plan's own ride to the airport, already a row of the group: not said again", () => {
    expect(fn("tomorrowLeaveNote")?.(". Transfer to the airport at 7:30 AM", [line("t", true, "7:30 AM", "Transfer to the airport"), line("f", true, "10:30 AM")])).toBeNull();
  });
  it("the plan's ride beyond the three rows: said under the flight", () => {
    expect(fn("tomorrowLeaveNote")?.(". Transfer to the airport at 7:30 AM", [line("f", true, "10:30 AM")])).toBe("Transfer to the airport at 7:30 AM");
  });
  it("no leave words: nothing", () => {
    expect(fn("tomorrowLeaveNote")?.("", [line("f", true, "10:30 AM")])).toBeNull();
  });
});
