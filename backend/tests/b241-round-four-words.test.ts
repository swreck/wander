/**
 * Batch 241 round four (the lead, Dec 22 2026): on the plan trip Scout's answers repeated Wander's own word "line" for
 * something on the plan. A fresh reader of the paid walk (moment 5, "Where should everyone be now?", 10:30 AM) read:
 * "…are on lines the plan gives no time, so they may be out now" and "… have no line today". A newcomer reads "lines"
 * as a spreadsheet's rows. RIGHT NOW's "Where the others are by the plan" handed Scout those words with "say this as
 * given", and Scout did. Fixed means: every sentence Wander hands Scout about where the others are reads, said aloud
 * word for word, as a guide speaking. Nothing on the plan is a line, a row, an entry or an item: it is named, or it is
 * "the plan". Every fact and honesty guard stays: a plan with no time is never said to be on or not on, "the plan
 * holds no address for it", the Maps search for a place its own words name, the people as given. The plan trip's
 * prompt says the same in one sentence, and the other words a plan trip hands Scout lose the same leak.
 * The people here are invented.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const U: any = await import("../src/services/planUnderWay.js");
const P: any = await import("../src/services/planTrip.js");
const ctx = fs.readFileSync(new URL("../src/services/guide/scoutContext.ts", import.meta.url).pathname, "utf-8");

const ZONE = "Asia/Ho_Chi_Minh";
const DAY = "2026-12-22";
const FOUR = /\b(line|lines|row|rows|entry|entries|item|items)\b/i;
let n = 0;
const line = (o: Record<string, any>) => ({ id: `r4-${++n}`, date: `${DAY}T00:00:00.000Z`, time: null, endTime: null, timeZone: null, kind: "plan", title: "", detail: null, forWhom: null, place: null, source: "Plan · Dec 22", sourceRef: null, ...o });
const hm = (h: number, m = 0) => h * 60 + m;
const one = (s: string) => s.replace(/\n  /g, " ");

// A free day in town
const free = [
  line({ kind: "checkout", title: "Check out · Riverside Hotel", forWhom: "Everyone" }),
  line({ title: "Cooking class", time: "09:00", endTime: "11:30", forWhom: "Quinn & Rae", place: "Ben Thanh Market" }),
  line({ kind: "meal", title: "Lunch at Bun Cha 34", time: "13:00", forWhom: "Everyone", place: "34 Hang Than" }),
  line({ title: "Lantern walk", time: "15:00", forWhom: "Sam & Tess" }),
  line({ title: "Tailor fitting", time: "15:00", forWhom: "Quinn & Rae", place: "Yaly Couture" }),
  line({ title: "Food tour", time: "18:00", forWhom: "Everyone", place: "Hoi An Old Town" }),
  line({ kind: "checkin", title: "Check in · Old Town Inn", forWhom: "Everyone" }),
];
// A guided day: nothing has a time
const guided = [
  line({ title: "Bike to the rice fields", forWhom: "Everyone", source: "Backroads · Day 4" }),
  line({ title: "Lunch with a farming family", forWhom: "Everyone", source: "Backroads · Day 4" }),
  line({ title: "Afternoon at leisure", forWhom: "Everyone", source: "Backroads · Day 4" }),
];
// A tour from a meeting, on plans with no time, then dinner
const meeting = [
  line({ kind: "meeting", title: "Meet the guide in the lobby", time: "10:30", forWhom: "Everyone", source: "Backroads · Day 1" }),
  line({ title: "Orientation walk", forWhom: "Everyone", source: "Backroads · Day 1" }),
  line({ title: "Temple of Literature", forWhom: "Everyone", source: "Backroads · Day 1" }),
  line({ kind: "meal", title: "Welcome dinner", time: "19:00", forWhom: "Everyone", place: "Home Restaurant" }),
];
// Moment 5's day, Tue Dec 22 in Hanoi, with invented people: three families, one family with nothing today
const dec22 = [
  line({ title: "City exploration, coffee on Train Street", forWhom: "Quinn, Rae, Sam, Tess, Uma & Vic" }),
  line({ title: "Cooking class", time: "16:00", forWhom: "Quinn, Rae, Sam, Tess, Uma & Vic" }),
  line({ kind: "flight", title: "Land at Hanoi Noi Bai (HAN) · Vietnam Airlines VN 123", time: "22:25", forWhom: "Wes" }),
];
const plain = ["Quinn", "Rae", "Sam", "Tess"].map((name) => ({ name, from: "2026-12-14", to: "2027-01-03", staysTonight: true }));
const families = [
  ["Quinn", 1], ["Rae", 1], ["Wes", 2], ["Xan", 2], ["Yul", 2], ["Sam", 3], ["Tess", 3], ["Uma", 3], ["Vic", 3],
].map(([name, family]) => ({ name: name as string, family: family as number, from: "2026-12-14", to: "2027-01-03", staysTonight: true }));

// (round four, second ask: each fact its own short sentence, a plan's name with no quotation marks round it, and a
// place said once, where it helps someone get there)
describe("each sentence Wander hands Scout, as a guide says it", () => {
  it("something with no time: they may be out on it now, and the plan sets no time for it", () => {
    const w = U.othersNowWords(guided, plain, "Quinn", DAY, ZONE, hm(11));
    expect(w).toContain("Rae, Sam and Tess may be out now on one of three plans. The plan sets no time for them. One is Bike to the rice fields. Another is Lunch with a farming family. Another is Afternoon at leisure. The plan holds no address for any of them.");
    expect(w).not.toMatch(/nothing.{0,20}under way|untimed/i);
    const d = U.othersNowWords(dec22, families, "Vic", DAY, ZONE, hm(10, 30));
    // (as the subject, the aside "with Quinn and Rae" closes with a comma)
    expect(d).toContain("The rest of your family (Sam, Tess and Uma), with Quinn and Rae, may be out now on City exploration, coffee on Train Street. The plan sets no time for it. Its own words name the place: Train Street. The plan holds no address for it, so directions to Train Street are a Maps search for those words.");
  });
  it("nothing today: the plan has nothing today for them", () => {
    const d = U.othersNowWords(dec22.slice(0, 2), families, "Vic", DAY, ZONE, hm(10, 30));
    expect(d).toContain("The plan has nothing today for Wes, Xan and Yul.");
  });
  it("under way: who is on it, when it began and until when, its place", () => {
    const w = U.othersNowWords(free, plain, "Quinn", DAY, ZONE, hm(15, 30));
    expect(w).toContain("Rae is on Tailor fitting. It began at 3:00 PM. It is at Yaly Couture. Next for them is Food tour. It is set for 6:00 PM. It is at Hoi An Old Town.");
    expect(w).toContain("Sam and Tess are on Lantern walk. It began at 3:00 PM. The plan holds no address for it. Next for them is");
    expect(U.othersNowWords(free, plain, "Sam", DAY, ZONE, hm(10))).toContain("Quinn and Rae are on Cooking class. It began at 9:00 AM and runs until 11:30 AM. It is at Ben Thanh Market.");
  });
  it("what began last: nothing under way, then what began last", () => {
    const w = U.othersNowWords(free, plain, "Sam", DAY, ZONE, hm(12));
    expect(w).toContain("Nothing on the plan is under way for Quinn and Rae. The last to begin was Cooking class. It began at 9:00 AM. It is at Ben Thanh Market. Next for them is Lunch at Bun Cha 34. It is set for 1:00 PM. It is at 34 Hang Than.");
    const m = U.othersNowWords(meeting, plain, "Quinn", DAY, ZONE, hm(11));
    expect(m).toContain("For Rae, Sam and Tess, the last plan with a time to begin was Meet the guide in the lobby. It began at 10:30 AM. The plan holds no address for it. They may be out now on one of two plans. The plan sets no time for them. One is Orientation walk. Another is Temple of Literature. The plan holds no address for either of them.");
  });
  it("nothing begun yet: nothing on today's plan has begun", () => {
    expect(U.othersNowWords(free, plain, "Quinn", DAY, ZONE, hm(8))).toContain("Nothing on today's plan has begun yet for Sam and Tess. Next for them is Lunch at Bun Cha 34. It is set for 1:00 PM. It is at 34 Hang Than.");
  });
  it("no more today: nothing else on their plan today has a time", () => {
    expect(U.othersNowWords(free, plain, "Quinn", DAY, ZONE, hm(19, 5))).toContain("Rae, Sam and Tess are on Food tour. It began at 6:00 PM. It is at Hoi An Old Town. Nothing else on their plan today has a time.");
  });
  it("the words to Scout after them: facts as given, names in the flow, the Maps caution left to the buttons", () => {
    expect(U.OTHERS_NOW_TAIL).toBe("Asked where anyone is, give these facts as they are, the people as it names them and a plan's name in the flow of your own sentence. Never work out for yourself what is under way. When directions are a Maps search, the buttons under your answer say so themselves: never say it.");
  });
});

describe("round four, second ask: the Maps caution once, and a plan's name in the flow of the sentence", () => {
  // Moment 5 on round four's first build, word for word in part: "The buttons below just search Maps for "Train
  // Street, Hanoi" — check the spot Maps finds before setting off." beside the buttons' own caption saying the same,
  // and "may be out now on "City exploration, coffee on Train Street" — the plan sets no time for it, and no address,
  // though its own words name Train Street".
  it("the others-now words still give the place in its own words, and the Maps search, for Scout's reasoning", () => {
    const d = U.othersNowWords(dec22, families, "Vic", DAY, ZONE, hm(10, 30));
    expect(d).toContain("Its own words name the place: Train Street.");
    expect(d).toContain("directions to Train Street are a Maps search for those words.");
    // ("no address" once for it, where it helps them get there)
    expect(d.split("City exploration")[1].split("Next for them")[0].match(/no address/g)).toHaveLength(1);
  });
  it("no quotation marks and no dash between clauses, every half hour of four days, asked by each person", () => {
    for (const [day, ppl] of [[free, plain], [guided, plain], [meeting, plain], [dec22, families]] as const) {
      for (let t = 0; t < 24 * 60; t += 30) {
        for (const asker of [...ppl.map((p: any) => p.name), null]) {
          const w = U.othersNowWords(day, ppl, asker, DAY, ZONE, t);
          expect(w, w).not.toMatch(/["“”]/);
          expect(w, w).not.toMatch(/ [—–-] /);
        }
      }
    }
  });
  it("the plan trip's prompt: the buttons carry the caution, a plan's name in the flow, no dashes", () => {
    const b = one(P.PLAN_BLOCK);
    expect(b).not.toContain("say the button searches Maps for those words");
    expect(b).toContain("The buttons under your answer carry the caution that Maps searches those words, so never say it yourself.");
    expect(b).toContain(`Say a plan's name in the flow of the sentence ("they may be out exploring the city now, with coffee on Train Street"), never in quotation marks, and never join two clauses with a dash.`);
  });
  it("the directions tool's words to Scout on a plan trip: the button says it; Japan's words as they were", () => {
    const chat = fs.readFileSync(new URL("../src/routes/chat.ts", import.meta.url).pathname, "utf-8");
    expect(chat).toContain(`"The button carries its own caution that Maps only searches for this, so never say it yourself. Say the plan has no address for it only when it's a place in the plan; a place you found online is never the plan's. Say nothing of where it sits or how far it is."`);
    expect(chat).not.toContain(`"Tell them plainly that the button searches Maps for this, so they should check the place Maps finds is the right one before setting off. Say the plan has no address`);
    expect(chat).toContain(`"Tell them plainly that the button searches Maps for this, so they should check the place Maps finds is the right one before setting off. Say her Guide has no address for it only when it's one of her places; a place you found online is never hers."`);
  });
});

describe("the whole sentence, across a day: none of the four words", () => {
  it("Moment 5's day at 10:30 AM, asked by each person, and by someone following from home", () => {
    for (const asker of [...families.map((p) => p.name), null]) {
      const w = U.othersNowWords(dec22, families, asker, DAY, ZONE, hm(10, 30));
      expect(w.length).toBeGreaterThan(0);
      expect(w, `${asker}: ${w}`).not.toMatch(FOUR);
    }
  });
  it("every half hour of four days, asked by each person", () => {
    let said = 0;
    for (const [day, ppl] of [[free, plain], [guided, plain], [meeting, plain], [dec22, families]] as const) {
      for (let t = 0; t < 24 * 60; t += 30) {
        for (const asker of [...ppl.map((p: any) => p.name), null]) {
          const w = U.othersNowWords(day, ppl, asker, DAY, ZONE, t);
          if (!w) continue;
          said++;
          expect(w, w).not.toMatch(FOUR);
          expect(U.OTHERS_NOW_TAIL).not.toMatch(FOUR);
        }
      }
    }
    expect(said).toBeGreaterThan(500);
  });
});

describe("the plan trip's other words to Scout", () => {
  it("the prompt: never call something in the plan a line, a row, an entry or an item", () => {
    expect(one(P.PLAN_BLOCK)).toContain(`Never call something in the plan a line, a row, an entry or an item: name it ("the coffee on Train Street"), or say "plan" ("the plan has nothing for them today").`);
  });
  it("the same-day list, empty: everything in the plan itself is in DAY BY DAY", () => {
    expect(P.PLAN_SAME_DAY_NONE).not.toMatch(FOUR);
  });
  it("DAY BY DAY's notes on a plan trip: a move, and a time the plan names no one for", () => {
    expect(ctx).toContain("Only what is marked MOVED has moved]");
    expect(ctx).not.toContain("Only a line marked MOVED has moved");
    expect(ctx).toContain(`plan ? "The group is split at this time, and the plan names no one for this"`);
    expect(ctx).toContain(`: plan ? "[WHOSE: NOT STATED. The group is split at this time and the plan names no one for this.`);
  });
});
