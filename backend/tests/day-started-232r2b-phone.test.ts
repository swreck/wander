/**
 * Batch 232r PART TWO, after reader 19 (finding 2). Met: at 6:30 PM on Mon Dec 21 Home said "Started" over Ken's 6:00 PM
 * food tour, and the day page's line for it carried no word (ken-dec21-evening-earlier-today-and-countdown-ken-part-two,
 * 2b): the day page lit only the line ahead, so a line once begun lost its word. Fixed means (the lead's ruling): the
 * day page's line under way says "Started" where "Now" used to be (the lit line's word, over its title, the line open),
 * when nothing ahead is lit; while a line ahead is lit ("Then · in 2 hr"), the line under way says "Started" over its
 * time, as Home does. Under way is Home's own rule: the person's timed line that has begun and that doneThrough has not
 * put behind them (an hour, or three for the day's last), with no end the plan gives, never a flight, a train, a landing
 * or a check-out (homeFirst startedLine).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const D: any = await import(`${SRC}/lib/daySimple.ts`);
const day = fs.readFileSync(`${SRC}/pages/DayPage.tsx`, "utf-8");

const line = (id: string, time: string | null, o: Record<string, unknown> = {}) => ({ id, time, endTime: null, kind: "tour", title: id, ...o });
const at = (l: { time: string | null }) => { const [h, m] = l.time!.split(":").map(Number); return h * 60 + m; };

describe("the day page's line under way", () => {
  it("a timed line that has begun and is not behind the person: under way", () => {
    const tour = line("Food tour", "18:00");
    expect(D.underWayOnDay([tour], new Set(), at, 18 * 60 + 30)).toEqual([tour]);
  });
  it("not yet begun, behind the person, untimed, or with an end of its own: not", () => {
    expect(D.underWayOnDay([line("Food tour", "18:00")], new Set(), at, 17 * 60 + 55)).toEqual([]);
    expect(D.underWayOnDay([line("Food tour", "18:00")], new Set(["Food tour"]), at, 21 * 60 + 5)).toEqual([]);
    expect(D.underWayOnDay([line("Walk", null)], new Set(), at, 18 * 60)).toEqual([]);
    expect(D.underWayOnDay([line("Class", "16:00", { endTime: "19:00" })], new Set(), at, 18 * 60)).toEqual([]);
  });
  it("never a flight, a landing or a check-out", () => {
    expect(D.underWayOnDay([line("VN 123", "18:00", { kind: "flight" })], new Set(), at, 18 * 60 + 30)).toEqual([]);
    expect(D.underWayOnDay([line("Check out", "11:00", { kind: "checkout" })], new Set(), at, 11 * 60 + 30)).toEqual([]);
  });
  it("lit when nothing ahead is lit; the latest begun of the person's; nothing lit while a line ahead is", () => {
    const a = line("Market", "09:00"), b = line("Food tour", "18:00");
    expect(D.startedLitOf([a, b], at, false)).toBe(b);
    expect(D.startedLitOf([b], at, true)).toBeNull();
    expect(D.startedLitOf([], at, false)).toBeNull();
  });
  it("the day page: the person's own lines; lit as \"Started\", open; otherwise \"Started\" over the time", () => {
    expect(day).toContain("const underWay = v.plan && isToday ? underWayOnDay(listItems.filter((i) => isFor(i, me)), done, (i) => tripClockMinutes(i, tripZone), tripNow) : [];");
    // (Batch 244: the lit one is chosen over the plan's lines under way and the person's added plans under way together)
    expect(day).toContain("...underWay.map((i) => ({ key: `item-${i.id}`, at: tripClockMinutes(i, tripZone) }))");
    expect(day).toContain("const startedLitKey = startedLitOf(begunLines, (b) => b.at, !!nowLine)?.key ?? null;");
    expect(day).toContain("const startedLit = underWay.find((i) => `item-${i.id}` === startedLitKey) ?? null;");
    expect(day).toContain(": i === startedLit ? nowWords(0) : null}");
    expect(day).toContain("isNowLine: nowLine?.key === `item-${i.id}` || i === startedLit");
    // (Batch 244 round three: and never on the line lit at its own minute; lib/daySimple smallStarted)
    expect(day).toContain("started={smallStarted({ underWay: underWay.includes(i), lit: i === startedLit || (isToday && nowLine?.key === `item-${i.id}`) })}");
    // (over its time in the closed row and in the open one, in Home's words and look)
    expect(day.match(/\{started && <span className="block text-xs text-\[#6b5d4a\]" data-started>Started<\/span>\}/g)?.length).toBe(1);
    expect(day.match(/\{started && <div className="text-xs text-\[#6b5d4a\]" data-started>Started<\/div>\}/g)?.length).toBe(1);
  });
});
