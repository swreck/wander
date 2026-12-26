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
/** a line with its kind (Wander's "Check out · …" and "Check in · …" are the plan's check-out and check-in) */
const kl = (key: string, time: string | null, title: string, kind: string): L & { kind: string } => ({ ...line(key, time, title), kind });

describe("4. tomorrow's preview: the same lines whether or not the person has a line today", () => {
  // A move day tomorrow, in the order lived: out of one hotel, into the next before the meeting, then the meeting
  const move = [kl("out", null, "Check out · Riverside Inn", "checkout"), kl("in", null, "Check in · Lakeview Hotel", "checkin"),
    line("meet", "10:30 AM", "Meet the guides · Lakeview Hotel"), line("walk", "11:30 AM", "Walk through the old town"), line("lunch", "1:00 PM", "Lunch")];
  const preview = (lines: L[]) => H.tomorrowPreview?.({ date: "2027-03-11" }, "2027-03-10", lines) as { lines: L[]; more: boolean } | null | undefined;
  it("Pat, with a plan today, and Robin, with none: the check-out, the check-in, then the 10:30 AM meeting", () => {
    expect(keys(preview(move))).toEqual(["out", "in", "meet"]);
    expect(preview(move)!.more).toBe(true);
  });
  it("Home asks one rule for every card: whether the person has a line today is not a question it asks", () => {
    expect(branch).toContain("tomorrowPreview(nextOwnDay, today, tomorrowOwn");
    expect(branch).not.toMatch(/tomorrowGroup\(later, today, cardLines\.length === 0/);
  });
  it("the check-out is never the row cut when it is tomorrow's first thing (three untimed lines, then the first timed)", () => {
    const untimed = [kl("out", null, "Check out · Riverside Inn", "checkout"), kl("in", null, "Check in · Lakeview Hotel", "checkin"), line("bags", null, "Bags to the van"),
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
  it("at 2:59 PM it is next; at 3:00 PM itself it has begun (round two); at 5:00 PM, two hours on, Home has let it go", () => {
    expect(underWay(15 * 60, 14 * 60 + 59)).toBe(false);
    expect(underWay(15 * 60, 15 * 60)).toBe(true);
    expect(underWay(15 * 60, 17 * 60)).toBe(false);
    expect(underWay(15 * 60, 16 * 60 + 59)).toBe(true);
  });
  it("a plan with no time is never under way", () => {
    expect(underWay(null, 16 * 60)).toBe(false);
  });
  it("Home's \"Started\" over an added plan and the day page's mark ask the one rule; the day page keeps no copy of it", () => {
    expect(branch).toContain("started: addedPlanUnderWay(r.choice.time ? toMin(r.choice.time) : null, tripNow)");
    // (Batch 254 round two: every added plan is a line of the reader's day, whoever added it)
    expect(day).toContain("timedOwn.filter((c) => addedPlanUnderWay(toMin(c.time!), tripNow))");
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
  // (Batch 254 round two: no added plan is one of the others' rows any more; every one stands in Home's own rows)
  it("Home's own rows ask the one rule; no added plan is placed among the others' rows", () => {
    expect(branch).not.toMatch(/theirRows\.splice\(/);
    expect(glance).toMatch(/out\.splice\(addedPlanSlot\(/);
    expect(branch).toMatch(/const theirTail = theirLines\[planTailIndex\(theirLines\)\];/);
  });
});

// The lead's answers (Wed Dec 23 2026): Fix 1 as recommended, with Batch 165's mornings reading as on b4238b6; Fix 2, the
// day page follows what Home shows for a line whose two rules (Home's two hours, doneThrough's three) disagree.
const P: Record<string, any> = await import(`${SRC}/lib/planTrip.ts`);
const VN = "Asia/Ho_Chi_Minh";
let seq = 0;
const item = (date: string, kind: string, title: string, o: Record<string, unknown> = {}): any =>
  ({ id: `b${seq++}`, kind, title, detail: null, time: null, endTime: null, timeZone: VN, forWhom: "Pat", source: "Larisa's sheet", sortOrder: seq, date: `${date}T00:00:00.000Z`, ...o });
const hm = (h: number, m = 0) => h * 60 + m;
const OPTS = { tripZone: VN, staysTonight: true };
const plan = () => { store.clear(); P.forgetPlanTripsInMemory?.(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip?.("t1", true, ["Larisa's sheet"], []); };
/** The day page's word over its next plan line, as DayPage's thenOrNext asks it for a plan line (`item-…`) */
const pageWord = (sorted: any[], now: number) => {
  const done = G.doneThrough(sorted, "Pat", now, OPTS);
  const T = G.todayInOrder(sorted, "Pat", now, OPTS);
  const under = D.underWayOnDay?.(sorted.filter((i) => G.isFor(i, "Pat")), done, (i: any) => G.tripClockMinutes(i, VN), now) ?? [];
  return { now: D.nextWord?.({ underWay: under.length > 0, untimedAhead: T.lines.length > 0 }), was: T.lines.length > 0 ? "Then" : "Next", next: T.nextTimed?.title,
    // (the page chooses a word only over a line still ahead; a begun next line reads "Started", nowWords(0))
    ahead: !!T.nextTimed && G.tripClockMinutes(T.nextTimed, VN) > now };
};

describe("1, the lead's answer: Batch 165's mornings read as on b4238b6", () => {
  it("Dec 26 from 5:45 to 9:29 AM: the untimed flight above the 9:30 AM arrival, \"Then\" as before", () => {
    plan();
    const day = G.sortDay([
      item("2026-12-26", "meal", "Breakfast boxes and coffee in the lobby", { time: "05:30" }),
      item("2026-12-26", "travel", "Leave the hotel for the airport", { time: "05:45" }),
      item("2026-12-26", "flight", "Flight to the coast"),
      item("2026-12-26", "plan", "Arrive on the coast", { time: "09:30" }),
      item("2026-12-26", "tour", "Safety talk and bike fitting, then the ride", { time: "12:00" }),
      item("2026-12-26", "meal", "Dinner at your leisure"),
    ], VN, true, "Pat");
    // (while the leaving is still the page's next line it reads "Started" (nowWords(0)), with no "Next" or "Then" to
    // choose; once it is behind, the arrival is next, and its word is the word b4238b6 chose. The real plan's 7:00 AM
    // "Then" under the untimed flight is checked on the real day page by the walk: As built, "the lead's answers")
    const seen: string[] = [];
    for (const t of [hm(5, 45), hm(5, 46), hm(6, 30), hm(6, 45), hm(7), hm(8), hm(9), hm(9, 29)]) {
      const w = pageWord(day, t);
      if (!w.ahead) { expect(w.next, `${t}`).toBe("Leave the hotel for the airport"); continue; }
      expect(w.next, `${t}`).toBe("Arrive on the coast");
      expect(w.now, `${t}`).toBe(w.was);
      seen.push(`${t}`);
    }
    expect(seen).toContain(`${hm(7)}`);
  });
  it("Dec 21 at 8:00 AM: the untimed tour and the morning above the 6:00 PM food tour, \"Then\" as before", () => {
    plan();
    const day = G.sortDay([
      item("2026-12-21", "tour", "Bike and ceramics tour"),
      item("2026-12-21", "plan", "Morning: the silk street and the market"),
      item("2026-12-21", "tour", "Food tour and train station", { time: "18:00" }),
    ], VN, true, "Pat");
    const w = pageWord(day, hm(8));
    expect(w.next).toBe("Food tour and train station");
    expect(w.was).toBe("Then");
    expect(w.now).toBe("Then");
  });
});

describe("2, the lead's answer: the day page marks \"Started\" only while Home still says it", () => {
  const under = (sorted: any[], now: number) =>
    (D.underWayOnDay(sorted.filter((i: any) => G.isFor(i, "Pat")), G.doneThrough(sorted, "Pat", now, OPTS), (i: any) => G.tripClockMinutes(i, VN), now) as any[]).map((i) => i.title);
  const evening = () => G.sortDay([
    item("2026-12-22", "plan", "City walk and coffee"),
    item("2026-12-22", "tour", "Cooking class", { time: "16:00" }),
  ], VN, true, "Pat");
  it("the 4:00 PM class, the day's last timed line: \"Started\" to 5:59 PM, on both", () => {
    plan();
    expect(under(evening(), hm(17, 59))).toEqual(["Cooking class"]);
    expect(H.leadsUntil(hm(16), null)).toBe(hm(18));
  });
  it("at 6:00 PM Home lets it go though doneThrough holds it to 7:00 PM; the day page lets it go too", () => {
    plan();
    const e = evening();
    const cls = e.find((i: any) => i.title === "Cooking class");
    expect(G.doneThrough(e, "Pat", hm(18, 15), OPTS).has(cls.id)).toBe(false);
    expect(G.doneThrough(e, "Pat", hm(19), OPTS).has(cls.id)).toBe(true);
    expect(under(evening(), hm(18))).toEqual([]);
    expect(under(evening(), hm(18, 45))).toEqual([]);
  });
  it("an earlier line keeps its hour as before; the day's last timed line, two hours", () => {
    plan();
    const two = G.sortDay([
      item("2026-12-23", "tour", "Aquarium", { time: "10:00" }),
      item("2026-12-23", "tour", "Foodie tour", { time: "17:00" }),
    ], VN, true, "Pat");
    expect(under(two, hm(10, 30))).toEqual(["Aquarium"]);
    expect(under(two, hm(18, 59))).toEqual(["Foodie tour"]);
    expect(under(two, hm(19, 0))).toEqual([]);
  });
});

// Round two (the lead, Wed Dec 23 2026, after the fresh reader of commit 85e0d36). Written before the change and shown
// failing on 3283499.
describe("R2-1. tomorrow's preview never loses what a person cannot get wrong tomorrow", () => {
  // A last morning with a hotel to leave and a flight out in the evening, in the order the day page draws it: the
  // check-out and the guides' closing sentence first (untimed), then the day by the clock
  const last = [kl("out", null, "Check out · Riverside Inn", "checkout"), kl("ends", null, "The tour ends at 11 am at the inn, or 12:30 pm at the airport.", "note"),
    kl("bite", "5:00 AM", "Meet in the lobby for a quick bite", "meal"), kl("brunch", "9:00 AM", "Brunch at the inn", "meal"),
    kl("bye", "10:30 AM", "Farewell in the lobby", "plan"), kl("fly", "7:25 PM", "XX908 · Lakeside → Capital City", "flight")];
  const pick = (lines: L[], keep: string[]) => H.tomorrowPreview?.({ date: "2027-03-11" }, "2027-03-10", lines, keep) as { lines: L[]; more: boolean } | null | undefined;
  it("Pat at 7:00 AM the day before: the flight the bottom row showed stays, with the check-out and the 5:00 AM start", () => {
    expect(keys(pick(last, ["fly"]))).toEqual(["out", "bite", "fly"]);
    expect(pick(last, ["fly"])!.more).toBe(true);
  });
  it("a sentence with no time and a line marked optional take a row only when no timed line is left for it", () => {
    const day = [kl("ends", null, "Dinner at your leisure at the resort", "meal"), kl("ride", "8:00 AM", "Meet in the parking lot", "tour"),
      kl("opt", "4:00 PM", "Optional: shuttle to the old citadel", "tour"), kl("dinner", "7:00 PM", "Dinner at the family's home", "meal"),
      kl("talk", "9:00 PM", "Talk on the terrace", "plan")];
    expect(keys(pick(day, ["ride"]))).toEqual(["ride", "dinner", "talk"]);
    const thin = [kl("ends", null, "Dinner at your leisure at the resort", "meal"), kl("ride", "8:00 AM", "Meet in the parking lot", "tour")];
    expect(keys(pick(thin, ["ride"]))).toEqual(["ends", "ride"]);
    expect(keys(pick([day[1], day[2]], ["ride"]))).toEqual(["ride", "opt"]);
  });
  it("the move day keeps the check-out, the check-in before the meeting and the meeting (Batch 243 R1)", () => {
    const move = [kl("out", null, "Check out · Riverside Inn", "checkout"), kl("in", null, "Check in · Lakeview Hotel", "checkin"),
      kl("meet", "10:30 AM", "Meet the guides", "plan"), kl("walk", "11:30 AM", "Walk", "tour")];
    expect(keys(pick(move, ["meet", "in"]))).toEqual(["out", "in", "meet"]);
  });
  it("the rows keep the day page's order, whichever were chosen", () => {
    const k = keys(pick(last, ["fly"]))!;
    expect(k).toEqual(last.map((l) => l.key).filter((x) => k.includes(x)));
  });
  it("Home passes the row the bottom Tomorrow row shows (and a check-in before it) to the preview, one choice for both", () => {
    expect(branch).toContain("tomorrowPreview(nextOwnDay, today, tomorrowOwn, tomorrowKeep)");
    expect(branch).toMatch(/const tomorrowKeep = /);
    expect(branch).toMatch(/before: tomorrowBefore,/);
  });
});

// (Batch 254 round two, Dec 27 2026: a plan anyone adds is everyone's, so there is no "another person's plan" part of the
// day page any more; every added plan under way is marked and may be lit by the one rule, as Home's row for it is)
describe("R2-2. an added plan Home shows as \"Started\" is marked on the day page too, whoever added it", () => {
  it("the day page asks the one rule for every added plan", () => {
    expect(day).toMatch(/const begunMark = !focus && choicesUnderWay\.includes\(c\);/);
    expect(day).not.toMatch(/theirsUnderWay/);
  });
  it("the lit \"Started\" chooses among the day's own lines and its added plans", () => {
    expect(day).toMatch(/\.\.\.choicesUnderWay\.map\(\(c\) => \(\{ key: `added-\$\{c\.id\}`/);
  });
});

describe("R2-3. at a line's own minute both pages call it started, and Home draws a begun line above a later one", () => {
  it("a plan line and an added plan at their own minute have begun; a minute before, not yet", () => {
    expect(H.timedLinePassed("tour", hm(17), hm(17))).toBe(true);
    expect(H.timedLinePassed("tour", hm(17), hm(16, 59))).toBe(false);
    expect(H.addedPlanUnderWay(hm(17), hm(17))).toBe(true);
    expect(H.addedPlanUnderWay(hm(17), hm(16, 59))).toBe(false);
    expect(H.startedLine({ passed: H.timedLinePassed("tour", hm(17), hm(17)), endTime: null, kind: "tour", title: "Nail salon" })).toBe(true);
  });
  it("a check-in's hour and a to-do's still never pass", () => {
    expect(H.timedLinePassed("checkin", hm(15), hm(15))).toBe(false);
    expect(H.timedLinePassed("deadline", hm(9), hm(9))).toBe(false);
  });
  it("Robin at 4:45 PM: the drinks begun at 4:30 sit above the 5:00 PM nail salon; at 5:00 both begun, in clock order", () => {
    const o = (key: string, at: number | null, passed: boolean) => ({ line: { ...line(key, null), passed }, at });
    const order = (rows: ReturnType<typeof o>[], pinned = 0) => (H.begunFirst?.(rows.map((r) => r.line), (l: L) => rows.find((r) => r.line === l)!.at, pinned) as L[] | undefined)?.map((l) => l.key);
    expect(order([o("nails", hm(17), false), o("drinks", hm(16, 30), true), o("night", null, false)])).toEqual(["drinks", "nails", "night"]);
    expect(order([o("nails", hm(17), true), o("drinks", hm(16, 30), true), o("night", null, false)])).toEqual(["drinks", "nails", "night"]);
    expect(order([o("out", null, false), o("nails", hm(17), false), o("drinks", hm(16, 30), true)], 1)).toEqual(["out", "drinks", "nails"]);
  });
  it("Home orders its card's lines by it, the check-outs and a check-in before a line still first", () => {
    expect(branch).toMatch(/begunFirst\(/);
  });
});

// R2-5 (the lead, Wed Dec 23 2026, after the fresh reader of 3283499; the same on b4238b6). Written before the change
// and shown failing on 83a7e40.
describe("R2-5. a deadline is never under way: never lit \"Started\", never \"Started\" over its time", () => {
  // The last night in one country: dinner, and a hotel's free cancellation that ends at 11:59 PM in the next country's
  // time (two hours ahead), 9:59 PM on this day's clock
  const night = () => G.sortDay([
    item("2026-12-31", "meal", "Last dinner together", { time: "18:30" }),
    item("2026-12-31", "deadline", "Free cancellation ends · Snowfield Hotel", { time: "23:59", timeZone: "Asia/Tokyo" }),
  ], VN, true, "Pat");
  const under = (sorted: any[], now: number) =>
    (D.underWayOnDay(sorted.filter((i: any) => G.isFor(i, "Pat")), G.doneThrough(sorted, "Pat", now, OPTS), (i: any) => G.tripClockMinutes(i, VN), now) as any[]).map((i) => i.title);
  it("its time on the day's clock is 9:59 PM", () => {
    plan();
    const d = night().find((i: any) => i.kind === "deadline");
    expect(G.tripClockMinutes(d, VN)).toBe(hm(21, 59));
  });
  it("Pat at 9:58, 9:59, 10:00 and 10:15 PM, and an hour later: the to-do is never among the lines under way", () => {
    plan();
    for (const t of [hm(21, 58), hm(21, 59), hm(22), hm(22, 15), hm(23)]) expect(under(night(), t), `${t}`).toEqual([]);
  });
  it("Home's own rule says the same at each of those minutes: a to-do's hour never passes", () => {
    for (const t of [hm(21, 58), hm(21, 59), hm(22), hm(22, 15)]) expect(H.timedLinePassed("deadline", hm(21, 59), t), `${t}`).toBe(false);
  });
  it("a to-do between two lines: the lit \"Started\" goes to the dinner that really is under way", () => {
    plan();
    const day = G.sortDay([
      item("2026-12-30", "meal", "Dinner by the river", { time: "18:30" }),
      item("2026-12-30", "deadline", "Free cancellation ends · Old Town Inn", { time: "19:00" }),
    ], VN, true, "Pat");
    const u = D.underWayOnDay(day.filter((i: any) => G.isFor(i, "Pat")), G.doneThrough(day, "Pat", hm(19, 15), OPTS), (i: any) => G.tripClockMinutes(i, VN), hm(19, 15)) as any[];
    expect(D.startedLitOf(u, (i: any) => G.tripClockMinutes(i, VN), false)?.title).toBe("Dinner by the river");
  });
  it("a to-do passed with nothing under way: the next line's word is \"Next\", never \"Then\"", () => {
    plan();
    const day = G.sortDay([
      item("2026-12-17", "deadline", "Free cancellation ends · Harbour Hotel", { time: "18:00" }),
      item("2026-12-17", "tour", "Night market walk", { time: "19:30" }),
    ], VN, true, "Pat");
    for (const t of [hm(18), hm(18, 15)]) expect(D.nextWord({ underWay: under(day, t).length > 0, untimedAhead: false }), `${t}`).toBe("Next");
  });
});

// Round three (the lead, Wed Dec 23 2026, after the second fresh reader of b239f52). Written before the change and shown
// failing on b239f52.
describe("R3-1. a check-in is never under way on the day page, as Home never calls one started", () => {
  const under = (sorted: any[], now: number) =>
    (D.underWayOnDay(sorted.filter((i: any) => G.isFor(i, "Pat")), G.doneThrough(sorted, "Pat", now, OPTS), (i: any) => G.tripClockMinutes(i, VN), now) as any[]).map((i) => i.title);
  // The last day in the mountains: check out, a bus at 4:10 PM and a train at 7:05 PM to the city, and the city hotel's
  // check-in "on arrival", its rooms ready from 3:00 PM (drawn after the train, the day's last ride)
  const travelDay = () => G.sortDay([
    item("2027-01-07", "checkout", "Check out · Snowfield Hotel", { time: "11:00" }),
    item("2027-01-07", "travel", "Bus · Snowfield Hotel → Valley Station", { time: "16:10" }),
    item("2027-01-07", "train", "Express 514 · Valley → City", { time: "19:05" }),
    item("2027-01-07", "checkin", "Check in · City Hotel", { time: "15:00", detail: "On arrival" }),
  ], VN, true, "Pat");
  it("the check-in is drawn below the bus and the train", () => {
    plan();
    expect(travelDay().map((i: any) => i.title)).toEqual(["Check out · Snowfield Hotel", "Bus · Snowfield Hotel → Valley Station",
      "Express 514 · Valley → City", "Check in · City Hotel"]);
  });
  it("at 3:00, 4:00 and 7:00 PM nothing is under way, and the bus and the train read \"Next\"", () => {
    plan();
    for (const t of [hm(15), hm(16), hm(19)]) {
      expect(under(travelDay(), t), `${t}`).toEqual([]);
      expect(pageWord(travelDay(), t).now, `${t}`).toBe("Next");
    }
  });
  it("a check-in with a clock hour: never under way at its hour, an hour after, four hours after, or late at night", () => {
    plan();
    const arrival = () => G.sortDay([
      item("2027-01-02", "train", "Express · City → Valley", { time: "11:00" }),
      item("2027-01-02", "checkin", "Check in · Snowfield Hotel", { time: "15:00" }),
    ], VN, true, "Pat");
    for (const t of [hm(15), hm(16), hm(19), hm(22)]) expect(under(arrival(), t), `${t}`).toEqual([]);
  });
  it("Home's own rule says the same: a check-in's hour opens a window and never passes", () => {
    for (const t of [hm(15), hm(16), hm(19), hm(22)]) expect(H.timedLinePassed("checkin", hm(15), t), `${t}`).toBe(false);
  });
  it("a check-in beside a line really under way: only that line is under way, and it alone can be lit", () => {
    plan();
    const day = G.sortDay([
      item("2026-12-18", "checkin", "Check in · Harbour Hotel", { time: "15:00" }),
      item("2026-12-18", "tour", "Night market walk", { time: "18:00" }),
    ], VN, true, "Pat");
    const u = D.underWayOnDay(day.filter((i: any) => G.isFor(i, "Pat")), G.doneThrough(day, "Pat", hm(18, 30), OPTS), (i: any) => G.tripClockMinutes(i, VN), hm(18, 30)) as any[];
    expect(u.map((i) => i.title)).toEqual(["Night market walk"]);
    expect(D.startedLitOf(u, (i: any) => G.tripClockMinutes(i, VN), false)?.title).toBe("Night market walk");
  });
});

describe("R3-2. the lit card says \"Started\" once", () => {
  it("a line under way that is lit carries no small \"Started\"; one under way and not lit keeps it", () => {
    expect(D.smallStarted?.({ underWay: true, lit: true })).toBe(false);
    expect(D.smallStarted?.({ underWay: true, lit: false })).toBe(true);
    expect(D.smallStarted?.({ underWay: false, lit: false })).toBe(false);
  });
  it("the day page counts as lit both the line lit \"Started\" and the line lit at its own minute (the next line)", () => {
    expect(day).toMatch(/started=\{smallStarted\(\{ underWay: underWay\.includes\(i\), lit: i === startedLit \|\| \(isToday && nowLine\?\.key === `item-\$\{i\.id\}`\) \}\)\}/);
  });
  it("at a line's own minute it is under way and also the day page's next line: so it is lit, and only lit", () => {
    plan();
    const morning = G.sortDay([
      item("2026-12-27", "travel", "Shuttle to the old town", { time: "08:00" }),
      item("2026-12-27", "travel", "Optional: shuttle to the citadel", { time: "16:00" }),
    ], VN, true, "Pat");
    const u = D.underWayOnDay(morning.filter((i: any) => G.isFor(i, "Pat")), G.doneThrough(morning, "Pat", hm(8), OPTS), (i: any) => G.tripClockMinutes(i, VN), hm(8)) as any[];
    expect(u.map((i) => i.title)).toEqual(["Shuttle to the old town"]);
  });
});
