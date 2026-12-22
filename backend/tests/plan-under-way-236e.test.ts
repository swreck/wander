/**
 * Batch 236 E2 (the lead's ruling, Dec 21 2026): Wander works out "under way", not Scout. Asked "where is everyone?",
 * Scout was told to find the line under way itself, by words in its prompt. Fixed means: RIGHT NOW carries, for a plan
 * trip, a line worked out by Wander giving for each of the others the line under way (or, with none, the one that began
 * last) and their next line, people on the same lines said together; and the line under way is the one Home marks
 * "Started" at the same minute, never another, and never none when Home marks one. Home's rule is the measure: the
 * phone's own code (frontend/src/lib/guideDisplay.ts sortDay and doneThrough, lib/homeFirst.ts timedLinePassed and
 * startedLine) is run beside the server's copy (services/planUnderWay.ts) on the same day at the same minute.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const S: any = await import("../src/services/planUnderWay.js");
const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const H: any = await import(`${SRC}/lib/homeFirst.ts`);
const chat = fs.readFileSync(new URL("../src/routes/chat.ts", import.meta.url).pathname, "utf-8");

const ZONE = "Asia/Ho_Chi_Minh";
const DAY = "2026-12-22";
let n = 0;
/** A line of the plan as the phone is given it */
const line = (o: Partial<Record<string, any>>) => ({
  id: `l${++n}`, date: `${DAY}T00:00:00.000Z`, time: null, endTime: null, timeZone: null, kind: "plan", title: "", detail: null,
  forWhom: null, place: null, source: "Plan · Dec 22", sourceRef: null, ...o,
});
const hm = (h: number, m = 0) => h * 60 + m;

// A free day in town: a morning class with an end, lunch together, two afternoons apart, the evening's food tour last
const free = [
  line({ kind: "checkout", title: "Check out · Riverside Hotel", forWhom: "Everyone" }),
  line({ title: "Cooking class", time: "09:00", endTime: "11:30", forWhom: "Quinn & Rae", place: "Ben Thanh Market", sourceRef: "plan:day:2026-12-22:line:1" }),
  line({ kind: "meal", title: "Lunch at Bun Cha 34", time: "13:00", forWhom: "Everyone", place: "34 Hang Than", sourceRef: "plan:day:2026-12-22:line:2" }),
  line({ title: "Lantern walk", time: "15:00", forWhom: "Sam & Tess", sourceRef: "plan:day:2026-12-22:line:3" }),
  line({ title: "Tailor fitting", time: "15:00", forWhom: "Quinn & Rae", place: "Yaly Couture", sourceRef: "plan:day:2026-12-22:line:4" }),
  line({ title: "Food tour", time: "18:00", forWhom: "Everyone", place: "Hoi An Old Town", sourceRef: "plan:day:2026-12-22:line:5" }),
  line({ kind: "checkin", title: "Check in · Old Town Inn", forWhom: "Everyone" }),
];
// A guided day: no line has a time
const guided = [
  line({ title: "Bike to the rice fields", forWhom: "Everyone", source: "Backroads · Day 4" }),
  line({ title: "Lunch with a farming family", forWhom: "Everyone", source: "Backroads · Day 4" }),
  line({ title: "Afternoon at leisure", forWhom: "Everyone", source: "Backroads · Day 4" }),
];
// A tour that starts at a meeting and runs on lines with no time, then dinner, then a late check-in
const meeting = [
  line({ kind: "meeting", title: "Meet the guide in the lobby", time: "10:30", forWhom: "Everyone", source: "Backroads · Day 1" }),
  line({ title: "Orientation walk", forWhom: "Everyone", source: "Backroads · Day 1" }),
  line({ title: "Temple of Literature", forWhom: "Everyone", source: "Backroads · Day 1" }),
  line({ title: "Water puppet show", time: "16:00", forWhom: "Sam & Tess", place: "Thang Long Theatre" }),
  line({ kind: "meal", title: "Welcome dinner", time: "19:00", forWhom: "Everyone", place: "Home Restaurant" }),
  line({ kind: "checkin", title: "Check in · Hanoi Hotel", time: "20:00", forWhom: "Everyone" }),
];
const PEOPLE = ["Quinn", "Rae", "Sam", "Tess"];

/** What Home marks "Started" for a person at a minute: the phone's own code, over the lines Home lists */
function homeStarted(items: any[], me: string, nowMin: number, staysTonight = true) {
  const day = items.filter((i) => G.ymd(i.date) === DAY && !["deadline", "stop", "weather", "block"].includes(i.kind) && !G.isPlanningNote(i) && !G.isFragmentTitle(i));
  const sorted = G.sortDay(day, ZONE, true, null);
  const opts = { tripZone: ZONE, staysTonight, arrivalUnknown: G.arrivalHourUnknown(items, me, DAY) };
  const done: Set<string> = G.doneThrough(sorted, me, nowMin, opts);
  const rows = sorted.filter((i: any) => G.isFor(i, me) && i.kind !== "deadline" && !done.has(i.id));
  const passed = (i: any) => H.timedLinePassed(i.kind, i.time ? G.tripClockMinutes(i, ZONE) : null, nowMin);
  return {
    started: rows.filter((i: any) => H.startedLine({ passed: passed(i), endTime: i.endTime, kind: i.kind, title: i.title })).map((i: any) => i.id),
    // (a line with an end: kept on Home by its hours until that end, never "Started")
    withEnd: rows.filter((i: any) => passed(i) && !!i.endTime && i.kind !== "checkout" && !H.ownTravelLine(i)).map((i: any) => i.id),
  };
}
/** What the server says is under way for the same person at the same minute */
function serverWhere(items: any[], me: string, nowMin: number, staysTonight = true) {
  const sorted = S.homeDay(items, DAY, ZONE, me, null);
  return S.whereByPlan(sorted, me, nowMin, { tripZone: ZONE, staysTonight, arrivalUnknown: S.arrivalHourUnknown(items, me, DAY) });
}
const underWayId = (items: any[], me: string, nowMin: number, staysTonight = true) => serverWhere(items, me, nowMin, staysTonight).underWay?.id ?? null;

describe("the line under way is the one Home marks \"Started\", at the lead's minutes", () => {
  const cases: [string, any[], string, number, string | null][] = [
    ["before the first line", free, "Sam", hm(8), null],
    ["inside a line (lunch, begun 20 minutes)", free, "Sam", hm(13, 20), "Lunch at Bun Cha 34"],
    ["inside a line with an end (the class, until 11:30)", free, "Quinn", hm(10), "Cooking class"],
    ["between two lines (the class ended, lunch at 1)", free, "Quinn", hm(12), null],
    ["between two lines (an hour after lunch began, the walk at 3)", free, "Sam", hm(14, 30), null],
    ["2 hr 59 min after the last line began", free, "Tess", hm(20, 59), "Food tour"],
    ["3 hr 01 min after the last line began", free, "Tess", hm(21, 1), null],
    ["a day with no timed line", guided, "Rae", hm(11), null],
  ];
  for (const [what, items, me, at, title] of cases) {
    it(what, () => {
      const w = serverWhere(items, me, at);
      expect(w.underWay?.title ?? null).toBe(title);
      const home = homeStarted(items, me, at);
      const homeSays = w.underWay?.endTime ? home.withEnd : home.started;
      expect(w.underWay ? [w.underWay.id] : []).toEqual(homeSays);
      if (!w.underWay) expect(home.started).toEqual([]);
    });
  }
});

describe("every minute of three days, for each person, the server and Home agree", () => {
  for (const [name, items] of [["a free day", free], ["a guided day", guided], ["a tour from a meeting", meeting]] as const) {
    for (const stays of [true, false]) {
      it(`${name}${stays ? "" : ", no bed tonight"}`, () => {
        const off: string[] = [];
        for (const me of PEOPLE) {
          for (let m = 0; m < 24 * 60; m++) {
            const home = homeStarted(items as any[], me, m, stays);
            const w = serverWhere(items as any[], me, m, stays);
            const server = w.underWay ? [w.underWay.id] : [];
            const want = w.underWay?.endTime ? home.withEnd : [...home.started, ...home.withEnd];
            if (server.join() !== want.join()) off.push(`${me} ${m}: server ${server} home ${want}`);
          }
        }
        expect(off.slice(0, 5)).toEqual([]);
      });
    }
  }
});

describe("the rest of each person's line: what began last, lines with no time, what is next", () => {
  it("between the class and lunch: the class began last, lunch is next with its place", () => {
    const w = serverWhere(free, "Quinn", hm(12));
    expect(w.lastBegun?.title).toBe("Cooking class");
    expect(w.next?.title).toBe("Lunch at Bun Cha 34");
  });
  it("on the guided day: nothing timed, the plan's lines with no time", () => {
    const w = serverWhere(guided, "Rae", hm(11));
    expect(w.lastBegun).toBeNull();
    expect(w.next).toBeNull();
    expect(w.noTime.map((i: any) => i.title)).toEqual(["Bike to the rice fields", "Lunch with a farming family", "Afternoon at leisure"]);
  });
  it("after the meeting: the tour's lines with no time follow it, so the meeting is not under way", () => {
    const w = serverWhere(meeting, "Rae", hm(11));
    expect(w.underWay).toBeNull();
    expect(w.lastBegun?.title).toBe("Meet the guide in the lobby");
    expect(w.noTime.map((i: any) => i.title)).toEqual(["Orientation walk", "Temple of Literature"]);
    expect(w.next?.title).toBe("Welcome dinner");
  });
  it("before the first line: nothing has begun, the next is the first timed line", () => {
    const w = serverWhere(free, "Sam", hm(8));
    expect(w.lastBegun).toBeNull();
    expect(w.next?.title).toBe("Lunch at Bun Cha 34");
  });
});

describe("RIGHT NOW's words for the others", () => {
  const people = PEOPLE.map((name) => ({ name, from: "2026-12-14", to: "2027-01-03", staysTonight: true }));
  it("3:30 PM, asked by Quinn: Rae at the fitting with its place; Sam and Tess on the walk, which has no place", () => {
    const words = S.othersNowWords(free, people, "Quinn", DAY, ZONE, hm(15, 30));
    expect(words.startsWith(`${S.OTHERS_NOW_HEAD}, at 3:30 PM on Tue, Dec 22: `)).toBe(true);
    expect(words).toContain("Rae is on Tailor fitting. It began at 3:00 PM. It is at Yaly Couture. Next for them is Food tour. It is set for 6:00 PM. It is at Hoi An Old Town.");
    expect(words).toContain("Sam and Tess are on Lantern walk. It began at 3:00 PM. The plan holds no address for it. Next for them is Food tour. It is set for 6:00 PM. It is at Hoi An Old Town.");
    expect(words).not.toContain("Quinn");
    expect(words.endsWith(S.OTHERS_NOW_TAIL)).toBe(true);
  });
  it("7:05 PM: one line for all of them, the food tour under way", () => {
    const words = S.othersNowWords(free, people, "Quinn", DAY, ZONE, hm(19, 5));
    expect(words).toContain("Rae, Sam and Tess are on Food tour. It began at 6:00 PM. It is at Hoi An Old Town. Nothing else on their plan today has a time.");
  });
  it("a line with an end says until when", () => {
    expect(S.othersNowWords(free, people, "Sam", DAY, ZONE, hm(10))).toContain("Quinn and Rae are on Cooking class. It began at 9:00 AM and runs until 11:30 AM. It is at Ben Thanh Market.");
  });
  it("a landing names its own airport: never \"no place\" for a flight, a train or a ride", () => {
    const flying = [...free, line({ kind: "flight", title: "Land at Hanoi Noi Bai (HAN) · Vietnam Airlines VN 123", time: "22:25", forWhom: "Sam & Tess" })];
    const words = S.othersNowWords(flying, people, "Quinn", DAY, ZONE, hm(21, 30));
    expect(words).toContain("Next for them is Land at Hanoi Noi Bai (HAN) · Vietnam Airlines VN 123. It is set for 10:25 PM.");
  });
  it("someone not on the trip today is not said; following from home, everyone is", () => {
    const later = [...people.slice(0, 3), { name: "Tess", from: "2026-12-25", to: "2027-01-03", staysTonight: true }];
    expect(S.othersNowWords(free, later, "Quinn", DAY, ZONE, hm(15, 30))).not.toContain("Tess");
    expect(S.othersNowWords(free, people, null, DAY, ZONE, hm(15, 30))).toContain("Quinn and Rae are on");
  });
});

describe("where it is used", () => {
  it("RIGHT NOW carries the line on a plan trip, after the asker's own", () => {
    expect(chat).toContain("planOthersNowLine(");
  });
});
