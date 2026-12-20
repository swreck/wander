// Batch 224 (Dec 19 2026; trip-data/december-plan/start-simple-plan.md): Home shows what's next first, and the bar grows.
// The phone's pure rules, behind the start-simple switch: who gets which button on the bar and what More lists, the one
// line said when a button arrives, Scout's three tips, and Home's list rows. Made-up people throughout.
import { describe, it, expect } from "vitest";
import { barFor, moreFor, arrivalLine, mergeUsed, usedAhead, dayBefore, heldInWander, moreStepWords, MORE_ROWS, type BarPerson } from "../../frontend/src/lib/barFor";
import { tipDue, type TipDay } from "../../frontend/src/lib/scoutTips";
import { homeRows, tomorrowShows, oneLine, NEXT_LINES } from "../../frontend/src/lib/homeSimple";

const traveler: BarPerson = { planner: false, following: null, hasNote: false };
const planner: BarPerson = { planner: true, following: null, hasNote: true };
// Mireille's own days start Dec 23; the trip ends Jan 8
const days = { first: "2026-12-23", last: "2027-01-08" };

describe("the bar: who has which button", () => {
  it("a new traveler two days before their first day has Home, Today, Scout, and More lists the four others", () => {
    const bar = barFor(traveler, {}, "2026-12-21", days);
    expect(bar).toEqual(["home", "today", "scout"]);
    expect(moreFor(traveler, bar)).toEqual(["notes", "budget", "convert", "phrases"]);
  });
  // (barFor's own rule; the bar drawn behind the switch asks barOnFirstDay, from Batch 230: start-simple-230-phone.test.ts)
  it("Convert and Phrases join by themselves the day before the person's own first day, and stay until the trip ends", () => {
    expect(dayBefore("2026-12-23")).toBe("2026-12-22");
    expect(dayBefore("2027-01-01")).toBe("2026-12-31");
    expect(barFor(traveler, {}, "2026-12-22", days)).toEqual(["home", "today", "scout", "convert", "phrases"]);
    expect(barFor(traveler, {}, "2026-12-30", days)).toEqual(["home", "today", "scout", "convert", "phrases"]);
    expect(barFor(traveler, {}, "2027-01-08", days)).toEqual(["home", "today", "scout", "convert", "phrases"]);
    expect(barFor(traveler, {}, "2027-01-09", days)).toEqual(["home", "today", "scout"]);
  });
  it("a phone that doesn't know the person's days yet puts nothing on the bar by date", () => {
    expect(barFor(traveler, {}, "2026-12-30", { first: null, last: null })).toEqual(["home", "today", "scout"]);
  });
  it("a thing used is on the bar for good, whatever the date", () => {
    const used = { convert: "2026-12-20", phrases: "2026-12-20", budget: "2026-12-20", notes: "2026-12-20" };
    expect(barFor(traveler, used, "2026-12-01", days)).toEqual(["home", "today", "notes", "scout", "budget", "convert", "phrases"]);
  });
  it("Notes joins once the person has written a note; Budget for a planner always", () => {
    expect(barFor({ ...traveler, hasNote: true }, {}, "2026-12-01", days)).toEqual(["home", "today", "notes", "scout"]);
    expect(barFor({ planner: true, following: null, hasNote: false }, {}, "2026-12-01", days)).toEqual(["home", "today", "scout", "budget"]);
  });
  it("a planner with notes on the trip has Ken's whole bar, in his order, and no More", () => {
    const bar = barFor(planner, {}, "2026-12-19", { first: "2026-12-14", last: "2027-01-08" });
    expect(bar).toEqual(["home", "today", "notes", "scout", "budget", "convert", "phrases"]);
    expect(moreFor(planner, bar)).toEqual([]);
  });
  it("More lists only what's off the bar, and is gone when the fourth thing joins", () => {
    const used: Record<string, string> = {};
    let bar = barFor(traveler, used, "2026-12-21", days);
    expect(moreFor(traveler, bar)).toHaveLength(4);
    for (const k of ["budget", "notes", "convert"]) {
      used[k] = "2026-12-21";
      bar = barFor(traveler, used, "2026-12-21", days);
      expect(moreFor(traveler, bar)).not.toContain(k);
    }
    expect(moreFor(traveler, bar)).toEqual(["phrases"]);
    used.phrases = "2026-12-21";
    expect(moreFor(traveler, barFor(traveler, used, "2026-12-21", days))).toEqual([]);
  });
  it("a trip that offers no Convert or no Phrases puts neither on the bar nor on More", () => {
    const offered = { convert: false, phrases: true };
    const bar = barFor(traveler, { convert: "2026-12-20" }, "2026-12-22", days, offered);
    expect(bar).toEqual(["home", "today", "scout", "phrases"]);
    expect(moreFor(traveler, bar, offered)).toEqual(["notes", "budget"]);
  });
  it("someone following from home keeps Batch 220's bar and has no More", () => {
    const andy: BarPerson = { planner: false, following: { scout: false }, hasNote: true };
    expect(barFor(andy, { budget: "2026-12-01" }, "2026-12-22", days)).toEqual(["home", "today"]);
    expect(barFor({ ...andy, following: { scout: true } }, {}, "2026-12-22", days)).toEqual(["home", "today", "scout"]);
    expect(moreFor(andy, ["home", "today"])).toEqual([]);
  });
  it("More's rows say what each is, in the plan's words", () => {
    expect(MORE_ROWS.notes).toEqual({ name: "Notes", line: "A line about your day, written or spoken" });
    expect(MORE_ROWS.budget).toEqual({ name: "Budget", line: "Who pays next" });
    expect(MORE_ROWS.convert).toEqual({ name: "Convert", line: "Turn a price into dollars" });
    expect(MORE_ROWS.phrases).toEqual({ name: "Phrases", line: "Everyday lines to show someone" });
  });
});

describe("the one line when a button arrives", () => {
  it("Convert and Phrases together, for the person's first country", () => {
    expect(arrivalLine(["convert", "phrases"], {}, "Vietnam")).toEqual({ keys: ["convert", "phrases"], words: "Convert and Phrases are on the bar now, for Vietnam." });
  });
  it("notes and Budget each in their own words", () => {
    expect(arrivalLine(["notes"], {}, "Vietnam")?.words).toBe("Your notes are on the bar now.");
    expect(arrivalLine(["budget"], {}, null)?.words).toBe("Budget is on the bar now.");
  });
  it("one of Convert or Phrases alone", () => {
    expect(arrivalLine(["phrases"], { convert: "2026-12-20" }, "Cambodia")?.words).toBe("Phrases is on the bar now, for Cambodia.");
    expect(arrivalLine(["convert"], {}, "Japan")?.words).toBe("Convert is on the bar now, for Japan.");
  });
  it("said once ever: nothing when it has been said, or when nothing new arrived", () => {
    expect(arrivalLine(["convert", "phrases"], { convert: "2026-12-22", phrases: "2026-12-22" }, "Vietnam")).toBeNull();
    expect(arrivalLine([], {}, "Vietnam")).toBeNull();
    expect(arrivalLine(["home", "today", "scout"], {}, "Vietnam")).toBeNull();
  });
});

describe("what a person has used, kept on the phone and on Wander", () => {
  it("the two copies together keep the earliest date of each and every line said", () => {
    const phone = { budget: "2026-12-21", told: { budget: "2026-12-21" } };
    const server = { budget: "2026-12-22", convert: "2026-12-20", tip: { convert: "2026-12-23" } };
    expect(mergeUsed(phone, server)).toEqual({ budget: "2026-12-21", convert: "2026-12-20", told: { budget: "2026-12-21" }, tip: { convert: "2026-12-23" } });
    expect(mergeUsed(null, null)).toEqual({});
  });
  it("the phone's copy is sent only when it holds something Wander lacks", () => {
    expect(usedAhead({ budget: "2026-12-21" }, {})).toBe(true);
    expect(usedAhead({ budget: "2026-12-21" }, { budget: "2026-12-21" })).toBe(false);
    expect(usedAhead({ budget: "2026-12-22" }, { budget: "2026-12-21" })).toBe(false);
    expect(usedAhead({ tip: { ask: "2026-12-24" } }, { tip: { convert: "2026-12-23" } })).toBe(true);
  });
});

describe("what a person already has in Wander counts as used (Q1)", () => {
  const couples = { items: [{ addedByName: "Odile" }, { addedByName: "Mireille" }] };
  const families = { items: [], family: { items: [{ addedByName: "Mireille" }] } };
  it("a payment they added, on a couples' trip or a families' trip, counts as Budget used", () => {
    expect(heldInWander([{ ledger: couples }], "Mireille").budget).toBe(true);
    expect(heldInWander([{ ledger: families }], "mireille ").budget).toBe(true);
    expect(heldInWander([{ ledger: couples }], "Bastien").budget).toBe(false);
  });
  it("a note of their own on any trip counts as Notes used; someone else's does not", () => {
    expect(heldInWander([{ notes: [{ mine: false }] }, { notes: [{ mine: true }] }], "Mireille").notes).toBe(true);
    expect(heldInWander([{ notes: [{ mine: false }, null] }], "Mireille").notes).toBe(false);
  });
  it("nothing read, nothing found: no name, empty or missing lists, and a Budget not set up", () => {
    expect(heldInWander([], "Mireille")).toEqual({ notes: false, budget: false });
    expect(heldInWander([null, undefined, { notes: null, ledger: null }], "Mireille")).toEqual({ notes: false, budget: false });
    expect(heldInWander([{ ledger: { items: [{ addedByName: "" }] } }], "")).toEqual({ notes: false, budget: false });
    expect(heldInWander([{ ledger: { items: [], family: null } }], "Mireille").budget).toBe(false);
  });
  it("once found and kept as used, the bar holds the button on every open after", () => {
    const found = heldInWander([{ ledger: couples, notes: [{ mine: true }] }], "Mireille");
    const used = { ...(found.budget ? { budget: "2026-12-21" } : {}), ...(found.notes ? { notes: "2026-12-21" } : {}) };
    expect(barFor(traveler, used, "2026-12-10", days)).toEqual(["home", "today", "notes", "scout", "budget"]);
  });
});

describe("the tour's More step names what More holds (Q3)", () => {
  it("one, two, three and four, in Ken's bar order", () => {
    expect(moreStepWords(["budget"])).toBe("Budget is under More. Open it and it stays on the bar.");
    expect(moreStepWords(["budget", "notes"])).toBe("Notes and Budget are under More. Open either and it stays on the bar.");
    expect(moreStepWords(["phrases", "notes", "budget"])).toBe("Notes, Budget and Phrases are under More. Open any of them and it stays on the bar.");
    expect(moreStepWords(["notes", "budget", "convert", "phrases"])).toBe("Notes, Budget, Convert and Phrases are under More. Open any of them and it stays on the bar.");
  });
  it("Notes alone reads as the person's notes, as the arrival line does", () => {
    expect(moreStepWords(["notes"])).toBe("Your notes are under More. Open them and they stay on the bar.");
  });
  it("no More, no step", () => {
    expect(moreStepWords([])).toBeNull();
  });
});

describe("Scout's three tips", () => {
  const day1: TipDay = { n: 1, date: "2026-12-23", landsAt: 13 * 60 + 25, currency: "Vietnamese dong", language: "Vietnamese" };
  const fresh = { askedScout: false };
  it("Convert's tip on the first day, once the landing has passed, in the plan's words", () => {
    expect(tipDue(fresh, {}, 13 * 60, day1)).toBeNull();
    const t = tipDue(fresh, {}, 13 * 60 + 25, day1);
    expect(t).toEqual({ key: "convert", words: "Prices here are in Vietnamese dong. Convert, on the bar, turns a price into dollars.", yes: "Show me", no: "Not now" });
  });
  it("on the first day nothing before the landing, even Phrases' tip in its hours", () => {
    expect(tipDue(fresh, { convert: "2026-12-20" }, 12 * 60, day1)).toBeNull();
    expect(tipDue(fresh, { convert: "2026-12-20" }, 13 * 60 + 25, day1)?.key).toBe("phrases");
  });
  it("no landing in the plan: from 9:00 AM", () => {
    const d = { ...day1, landsAt: null };
    expect(tipDue(fresh, {}, 8 * 60 + 59, d)).toBeNull();
    expect(tipDue(fresh, {}, 9 * 60, d)?.key).toBe("convert");
  });
  it("Convert already used: Phrases' tip between 11 AM and 8 PM on the first or second day", () => {
    const used = { convert: "2026-12-23" };
    const early = { ...day1, landsAt: 7 * 60 };
    expect(tipDue(fresh, used, 10 * 60 + 59, early)).toBeNull();
    expect(tipDue(fresh, used, 11 * 60, early)).toEqual({ key: "phrases", words: "Phrases, on the bar, has the everyday lines in Vietnamese. Each one can fill the screen to show someone.", yes: "Show me", no: "Not now" });
    expect(tipDue(fresh, used, 19 * 60 + 59, { ...day1, n: 2, date: "2026-12-24" })?.key).toBe("phrases");
    expect(tipDue(fresh, used, 20 * 60, day1)).toBeNull();
    expect(tipDue(fresh, used, 12 * 60, { ...day1, n: 3, date: "2026-12-25" })?.key).toBe("ask");
  });
  it("one tip a day: after Convert's today, Phrases waits for tomorrow", () => {
    const used = { tip: { convert: "2026-12-23" } };
    expect(tipDue(fresh, used, 15 * 60, day1)).toBeNull();
    expect(tipDue(fresh, used, 15 * 60, { ...day1, n: 2, date: "2026-12-24" })?.key).toBe("phrases");
  });
  it("each once ever, and never for a thing already used", () => {
    const used = { tip: { convert: "2026-12-23", phrases: "2026-12-24" } };
    expect(tipDue(fresh, used, 15 * 60, { ...day1, n: 2, date: "2026-12-25" })?.key).toBe("ask");
    expect(tipDue(fresh, { ...used, tip: { ...used.tip, ask: "2026-12-25" } }, 15 * 60, { ...day1, n: 4, date: "2026-12-26" })).toBeNull();
    expect(tipDue(fresh, { phrases: "2026-12-23", convert: "2026-12-23" }, 15 * 60, day1)).toBeNull();
  });
  it("Scout's own tip from the second day, only for someone who has never asked Scout anything", () => {
    const d2 = { ...day1, n: 2, date: "2026-12-24" };
    const used = { convert: "2026-12-23", phrases: "2026-12-23" };
    expect(tipDue(fresh, used, 9 * 60, d2)).toEqual({ key: "ask", words: "Ask me anything about the plan. A start: what's the plan for tomorrow?", yes: "Ask that", no: "Not now" });
    expect(tipDue({ askedScout: true }, used, 9 * 60, d2)).toBeNull();
    expect(tipDue(fresh, { ...used, scout: "2026-12-23" }, 9 * 60, d2)).toBeNull();
    expect(tipDue(fresh, used, 9 * 60, day1)).toBeNull();
  });
  it("a country where the card has nothing gets no tip, and no tip outside the person's days", () => {
    expect(tipDue(fresh, {}, 15 * 60, { ...day1, currency: null, language: null })).toBeNull();
    expect(tipDue(fresh, {}, 15 * 60, { ...day1, n: null })).toBeNull();
  });
});

describe("Home's list and Today's card", () => {
  const show = { weather: true, wholeTrip: true, story: true };
  it("a new traveler with a border ahead and nothing kept: the papers row under People, no to-dos row, What changed last", () => {
    expect(homeRows({ planner: false, openTodos: 0, papersOwed: true, mints: false, activity: false }, show))
      .toEqual(["weather", "whole", "story", "people", "papers", "history"]);
  });
  it("a planner with papers owed: the papers row under People, above the WanderMints row", () => {
    expect(homeRows({ planner: true, openTodos: 0, papersOwed: true, mints: true, activity: true }, show))
      .toEqual(["todos", "weather", "whole", "story", "people", "papers", "mints", "activity"]);
  });
  it("a traveler's to-dos row shows only with one or more open to-dos", () => {
    expect(homeRows({ planner: false, openTodos: 2, papersOwed: false, mints: false, activity: false }, show)).toContain("todos");
    expect(homeRows({ planner: false, openTodos: null, papersOwed: false, mints: false, activity: false }, show)).not.toContain("todos");
  });
  it("a planner: to-dos always, Recent activity last, and History stays in the row of controls instead", () => {
    expect(homeRows({ planner: true, openTodos: 0, papersOwed: false, mints: true, activity: true }, show))
      .toEqual(["todos", "weather", "whole", "story", "people", "mints", "activity"]);
  });
  it("rows Home already holds back stay held back", () => {
    expect(homeRows({ planner: false, openTodos: 0, papersOwed: false, mints: false, activity: false }, { weather: false, wholeTrip: false, story: false }))
      .toEqual(["people", "history"]);
  });
  it("TOMORROW from 5:00 PM on the trip's clock, and NEXT holds two lines", () => {
    expect(tomorrowShows(16 * 60 + 59)).toBe(false);
    expect(tomorrowShows(17 * 60)).toBe(true);
    expect(NEXT_LINES).toBe(2);
  });
  it("Recent activity's line is the newest entry cut to one line", () => {
    expect(oneLine("Mireille added a to-do: \"Start the malaria tablets\"")).toBe("Mireille added a to-do: \"Start the malaria tablets\"");
    const long = oneLine("Mireille ticked off \"Book the morning train to the mountains, three people, the first class car\"");
    expect(long.length).toBeLessThanOrEqual(60);
    expect(long.endsWith("…")).toBe(true);
  });
});
