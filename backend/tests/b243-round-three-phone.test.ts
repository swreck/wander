/**
 * Batch 243, round three (the fresh reader's findings 1 and 2). Made-up names and days throughout.
 *
 * 1. The day page treats a plan someone added the way Home does: lib/addedBy choiceIsFor, in one place. A plan that is not
 *    the reader's is folded with the others' lines and is never "Next"; "Nothing on the plan for you today." never stands
 *    above one that is.
 * 2. A time is labelled only when the phone's clock reads differently from the line's own clock, and then in the words of
 *    the line's own clock (lib/guideDisplay lineClockWords). On a day lived on one country's clock that starts in another
 *    with the same hours (a morning in Vietnam, the night in Cambodia), the morning's lines say nothing on a phone in
 *    either country, and "Vietnam time" on a phone in California. Japan's trip keeps its old rule.
 * Fix 3 (the heading over one row) was not built: the code's reason is in the round's notes.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B243_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const A: any = await import(`${SRC}/lib/addedBy.ts`);
const H: any = await import(`${SRC}/lib/homeFirst.ts`);

const VN = "Asia/Ho_Chi_Minh", KH = "Asia/Phnom_Penh", JP = "Asia/Tokyo", CA = "America/Los_Angeles";
/** a morning line of a day lived on Cambodia's clock that starts in Vietnam: the plan tool gives it Vietnam's clock */
const breakfast = { date: "2027-03-10T00:00:00.000Z", time: "07:00", timeZone: VN };
/** that day's line after the flight: Cambodia's clock */
const dinner = { date: "2027-03-10T00:00:00.000Z", time: "19:00", timeZone: KH };
/** a line in Japan */
const train = { date: "2027-03-14T00:00:00.000Z", time: "08:33", timeZone: JP };

describe("2. a time's clock words, one rule for Home and the day page", () => {
  it("the line's clock and the phone's read the same: no words, whatever the zones are called", () => {
    expect(G.lineClockWords?.(breakfast, KH, true, VN)).toBeNull();
    expect(G.lineClockWords?.(breakfast, KH, true, KH)).toBeNull();
    expect(G.lineClockWords?.(dinner, KH, true, VN)).toBeNull();
    expect(G.lineClockWords?.(breakfast, VN, true, "Asia/Bangkok")).toBeNull();
  });
  it("they differ: the words of the line's own clock, the country it happens in", () => {
    expect(G.lineClockWords?.(breakfast, KH, true, CA)).toBe("Vietnam time");
    expect(G.lineClockWords?.(dinner, KH, true, CA)).toBe("Cambodia time");
    expect(G.lineClockWords?.(train, JP, true, VN)).toBe("Japan time");
    expect(G.lineClockWords?.(train, VN, true, VN)).toBe("Japan time");
  });
  it("a line with no zone of its own is on the day's clock", () => {
    expect(G.lineClockWords?.({ ...breakfast, timeZone: null }, KH, true, CA)).toBe("Cambodia time");
    expect(G.lineClockWords?.({ ...breakfast, timeZone: null }, KH, true, VN)).toBeNull();
  });
  it("no time, no words; a phone that will not say its zone gets the words", () => {
    expect(G.lineClockWords?.({ ...breakfast, time: null }, KH, true, CA)).toBeNull();
    expect(G.lineClockWords?.(breakfast, KH, true, null)).toBe("Vietnam time");
  });
  it("Japan's trip keeps its rule: another zone's words always", () => {
    expect(G.lineClockWords?.({ date: "2026-10-05T00:00:00.000Z", time: "11:45", timeZone: CA }, JP, false, CA)).toBe("California time");
  });
  it("Home's tomorrow and rows, and the day page's cards, samples and tomorrow line all take it", () => {
    const glance = read("components/TripGlance.tsx"), day = read("pages/DayPage.tsx");
    expect(glance).toMatch(/const zoneTag = \(i: GuideItem\) => \{ const w = lineClockWords\(/);
    expect(glance).not.toMatch(/i\.timeZone !== tz\s*\n\s*\? <span/);
    expect(glance).not.toContain("i.timeZone !== tz ? ` ${zoneWords(i.timeZone)}`");
    // (Batch 244: only beside a clock time, through clockWordsBeside, which gives lineClockWords' words unchanged)
    expect(day).toContain("const zone = clockWordsBeside(timeLabel(i, day), i, tripZone, !!v.plan);");
    expect(day).toContain("const zone = timed ? lineClockWords({ time, timeZone: own, date }, tripZone) : null;");
    expect(day.match(/clockWordsBeside\(timeLabel\(tomorrowFirst\), tomorrowFirst, tripZone, !!v\.plan\)/g)?.length).toBe(2);
    expect(day).not.toMatch(/tomorrowFirst\.timeZone && tomorrowFirst\.timeZone !== tripZone/);
  });
  it("Home's card says it on today's lines and tomorrow's too, only after a time with the clock's digits", () => {
    const glance = read("components/TripGlance.tsx");
    // (Batch 244: the same rule through clockWordsBeside, which asks for the clock's digits itself)
    expect(glance).toContain("const withClock = (i: GuideItem, words: string | null): string | null => { const w = isPlanTrip(tripId) ? clockWordsBeside(words, i, tz, true) : null; return words && w ? `${words} ${w}` : words; };");
    expect(glance).toContain("time: withClock(r.guide, timeLabel(r.guide, dayWithPlan) || null)");
    expect(glance).toContain("time: i.time ? withClock(i, timeLabel(i, tomorrowDay) || null) : null");
    expect(glance).toContain("time: withClock(b, timeLabel(b, tomorrowDay) || null)");
  });
});

describe("1. the day page: whose an added plan is, by Home's rule", () => {
  // three plans on one made-up day: one for everyone, one naming two people, one naming nobody
  const drinks = { addedBy: "Teo", text: "Drinks for everyone at the rooftop bar" };
  const nails = { addedBy: "Rina", text: "Mira and Rina: nail salon" };
  const coffee = { addedBy: "Sol", text: "Coffee at the egg coffee café" };
  it("the rule itself, as Home has it", () => {
    expect([drinks, nails, coffee].map((c) => A.choiceIsFor(c, "Pim"))).toEqual([true, false, false]);
    expect([drinks, nails, coffee].map((c) => A.choiceIsFor(c, "Mira"))).toEqual([true, true, false]);
    expect([drinks, nails, coffee].map((c) => A.choiceIsFor(c, "Sol"))).toEqual([true, false, true]);
  });
  // (Batch 254 round two, Dec 27 2026: a plan anyone adds is everyone's. Home and this page both draw it in each person's
  // own day at its time, with "Added by Teo · come along if you like" under it; neither folds it with the others' lines.
  // The rule above now chooses only those words, lib/addedBy addedByWords. b254-round-two-phone holds the placement.)
  it("the day page keeps no rule of its own for whose an added plan is", () => {
    const day = read("pages/DayPage.tsx");
    expect(day).toMatch(/import \{ addedByWords \} from "\.\.\/lib\/addedBy";/);
    expect(day).not.toMatch(/theirPlan/);
    expect(day).not.toMatch(/everyone\|everybody/);
  });
  it("the next added plan is the day's next, whoever added it", () => {
    expect(read("pages/DayPage.tsx")).toMatch(/const upcomingChoice = isToday\s*\n\s*\? ownPlans\.filter\(\(c\) => c\.time && toMin\(c\.time\) >= tripNow\)/);
  });
  it("\"Nothing on the plan for you today.\" never stands above an added plan on a plan trip", () => {
    const day = read("pages/DayPage.tsx");
    expect(day).toContain("addedByMe: ownPlans.filter((c) => !!me && (v.plan || c.addedBy === me)).length })");
    expect(day).not.toContain("addedByMe: ownPlans.filter((c) => !!me && c.addedBy === me).length })");
  });
  it("no added plan folds with the others' lines", () => {
    expect(read("pages/DayPage.tsx")).not.toContain("timedOwn.filter(theirPlan)");
  });
});

describe("3. the heading over one row (the lead: \"For you today\" when the one row has no clock time)", () => {
  it("one row with no clock time sits under \"For you today\"", () => {
    expect(H.cardHeading([{ time: null }])).toBe("For you today");
    expect(H.cardHeading([{ time: "Evening" }])).toBe("For you today");
    expect(H.cardHeading([{ time: "After landing" }])).toBe("For you today");
  });
  it("one row with a clock time stays \"Next for you\", and \"For you today\" once it has passed", () => {
    expect(H.cardHeading([{ time: "7:00 PM" }])).toBe("Next for you");
    expect(H.cardHeading([{ time: "7:00 PM", passed: true }])).toBe("For you today");
  });
  it("two or more rows read as before", () => {
    expect(H.cardHeading([{ time: null }, { time: null }])).toBe("Your day, in order");
    expect(H.cardHeading([{ time: "9:00 AM" }, { time: null }])).toBe("Your day, in order");
    expect(H.cardHeading([{ time: "9:00 AM" }, { time: "3:00 PM" }])).toBe("Next for you");
    expect(H.cardHeading([{ time: "9:00 AM" }, { time: null }], true)).toBe("For you today");
  });
});
