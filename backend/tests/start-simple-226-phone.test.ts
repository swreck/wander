/**
 * Batch 226, "Scout opens calm, and Notes folds" (trip-data/december-plan/start-simple-plan.md; behind the start-simple
 * switch). Ken (Dec 18 2026): "start simple, see value, then see more." The rules, pure, from the plan's words:
 * Scout (lib/answerTools):
 * - Sources, Copy, Select and Read aloud show under the LATEST answer (every bubble of it: an answer can come in two);
 *   an older answer shows them when it is tapped, one open at a time; a tap on the open one closes it.
 * - A tap is a tap: words chosen on the screen, or a finger on a link or button, never opens or closes one.
 * Notes (lib/notesFold):
 * - The two sentences under "Trip notes" show until the person's first note is saved, then never.
 * - The two newest days with notes are open; each older day is one row, "{weekday, date} · {city} · {n} notes",
 *   that opens in place. A search opens every day.
 */
import { describe, it, expect } from "vitest";

const A = await import("../../frontend/src/lib/answerTools.ts");
const F = await import("../../frontend/src/lib/notesFold.ts");

type Role = "user" | "assistant";
const R = (s: string): Role[] => s.split("").map((c) => (c === "u" ? "user" : "assistant"));

describe("Scout: the four under the latest answer only", () => {
  it("the latest answer is the run of answers after the last question", () => {
    expect(A.latestAnswer(R("uaua"))).toBe(3);
    expect(A.latestAnswer(R("uauaa"))).toBe(3);
    expect(A.latestAnswer(R("aa"))).toBe(0);
    expect(A.latestAnswer(R("uau"))).toBe(-1); // a question waiting: no answer is the latest yet
    expect(A.latestAnswer([])).toBe(-1);
  });
  it("each bubble belongs to its answer's first bubble", () => {
    expect(A.answerStart(4, R("uauaa"))).toBe(3);
    expect(A.answerStart(3, R("uauaa"))).toBe(3);
    expect(A.answerStart(1, R("uauaa"))).toBe(1);
    expect(A.answerStart(2, R("uauaa"))).toBe(-1);
  });
  it("under the latest answer, every bubble of it shows them; under older ones, none", () => {
    const roles = R("uauaua");
    expect([0, 1, 2, 3, 4, 5].map((i) => A.toolsShow(i, roles, null))).toEqual([false, false, false, false, false, true]);
    const two = R("uauaa");
    expect([0, 1, 2, 3, 4].map((i) => A.toolsShow(i, two, null))).toEqual([false, false, false, true, true]);
  });
  it("an older answer tapped shows them, and only that one", () => {
    const roles = R("uauaua");
    expect([0, 1, 2, 3, 4, 5].map((i) => A.toolsShow(i, roles, 1))).toEqual([false, true, false, false, false, true]);
    expect([0, 1, 2, 3, 4, 5].map((i) => A.toolsShow(i, roles, 3))).toEqual([false, false, false, true, false, true]);
  });
  it("a tap opens an older answer, closes the open one, moves from one to another, and does nothing on the latest", () => {
    const roles = R("uauaua");
    expect(A.tapAnswer(1, roles, null)).toBe(1);
    expect(A.tapAnswer(1, roles, 1)).toBe(null);
    expect(A.tapAnswer(3, roles, 1)).toBe(3);
    expect(A.tapAnswer(5, roles, 1)).toBe(1);
    expect(A.tapAnswer(5, roles, null)).toBe(null);
    // (the second bubble of an older answer opens that answer)
    expect(A.tapAnswer(2, R("uaau"), null)).toBe(1);
  });
  it("a question's bubble is no answer: a tap on it changes nothing", () => {
    expect(A.tapAnswer(0, R("uaua"), 1)).toBe(1);
  });
  it("a tap is a tap: chosen words or a finger on a link or button never count", () => {
    expect(A.countsAsTap({ chosen: 0, onControl: false })).toBe(true);
    expect(A.countsAsTap({ chosen: 12, onControl: false })).toBe(false);
    expect(A.countsAsTap({ chosen: 0, onControl: true })).toBe(false);
  });
});

describe("Notes: the two sentences until the first note", () => {
  it("show with no note of theirs and nothing written before", () => {
    expect(F.introShows(0, false)).toBe(true);
  });
  it("never once a note of theirs is saved, or once they have written one anywhere (even if it was removed)", () => {
    expect(F.introShows(1, false)).toBe(false);
    expect(F.introShows(0, true)).toBe(false);
  });
});

describe("Notes: the two newest days open, older days one row each", () => {
  const local = (iso: string) => iso.slice(0, 10);
  it("a note sits under its trip day; a note with none, under the day it was written", () => {
    expect(F.dayOfNote({ dayDate: "2026-12-17", createdAt: "2026-12-19T03:00:00Z" }, local)).toBe("2026-12-17");
    expect(F.dayOfNote({ dayDate: null, createdAt: "2026-12-11T20:00:00Z" }, local)).toBe("2026-12-11");
  });
  it("the two newest days with notes are open, and any day asked for besides", () => {
    const days = ["2026-12-11", "2026-12-19", "2026-12-17", "2026-12-19", "2026-12-18", "2026-12-14"];
    expect([...(F.openDays(days, [], false, "2026-12-19") as Set<string>)].sort()).toEqual(["2026-12-18", "2026-12-19"]);
    expect([...(F.openDays(days, ["2026-12-14", null, undefined], false, "2026-12-19") as Set<string>)].sort()).toEqual(["2026-12-14", "2026-12-18", "2026-12-19"]);
    expect([...(F.openDays(["2026-12-11"], [], false, "2026-12-19") as Set<string>)]).toEqual(["2026-12-11"]);
  });
  it("newest by the clock: a note about a day still ahead never pushes today's and yesterday's notes into rows", () => {
    const days = ["2026-12-17", "2026-12-18", "2026-12-19", "2026-12-26", "2027-01-01"];
    expect([...(F.openDays(days, [], false, "2026-12-19") as Set<string>)].sort()).toEqual(["2026-12-18", "2026-12-19"]);
    // (before any day with a note has come: the two nearest days ahead)
    expect([...(F.openDays(["2027-01-01", "2026-12-26", "2026-12-28"], [], false, "2026-12-10") as Set<string>)].sort()).toEqual(["2026-12-26", "2026-12-28"]);
  });
  it("a search opens every day", () => {
    expect(F.openDays(["2026-12-11", "2026-12-19"], [], true, "2026-12-19")).toBe("all");
  });
  it("Newest first: days newest first, and within a day the newest note first", () => {
    const n = (id: string, day: string, at: string) => ({ id, dayDate: day, createdAt: at });
    const list = [n("a", "2026-12-17", "2026-12-19T05:00:00Z"), n("b", "2026-12-19", "2026-12-19T04:00:00Z"), n("c", "2026-12-17", "2026-12-17T10:00:00Z"), n("d", "2026-12-19", "2026-12-19T09:00:00Z")];
    expect(F.newestByDay(list, local).map((x) => x.id)).toEqual(["d", "b", "a", "c"]);
  });
  it("a closed day draws one row at its first note and nothing for the rest; an open day draws every note", () => {
    const keyOf = (x: { d: string }) => x.d;
    const list = [{ id: "1", d: "2026-12-19" }, { id: "2", d: "2026-12-19" }, { id: "3", d: "2026-12-14" }, { id: "4", d: "2026-12-14" }, { id: "5", d: "2026-12-14" }, { id: "6", d: "2026-12-11" }];
    const open = new Set(["2026-12-19"]);
    expect(list.map((x) => F.foldRow(x, list, keyOf, open))).toEqual([
      { kind: "show" }, { kind: "show" }, { kind: "row", day: "2026-12-14", count: 3 }, { kind: "hide" }, { kind: "hide" }, { kind: "row", day: "2026-12-11", count: 1 },
    ]);
    expect(list.map((x) => F.foldRow(x, list, keyOf, "all").kind)).toEqual(["show", "show", "show", "show", "show", "show"]);
  });
  it("a day's notes that are not side by side still make one row, with all of them counted", () => {
    const keyOf = (x: { d: string }) => x.d;
    const list = [{ id: "1", d: "2026-12-17" }, { id: "2", d: "2026-12-18" }, { id: "3", d: "2026-12-17" }];
    expect(list.map((x) => F.foldRow(x, list, keyOf, new Set<string>()))).toEqual([{ kind: "row", day: "2026-12-17", count: 2 }, { kind: "row", day: "2026-12-18", count: 1 }, { kind: "hide" }]);
  });
  it("the row's words: day, city, how many notes", () => {
    expect(F.dayRowWords("Thu, Dec 17", "Ho Chi Minh City", 3)).toBe("Thu, Dec 17 · Ho Chi Minh City · 3 notes");
    expect(F.dayRowWords("Thu, Dec 17", "Hanoi", 1)).toBe("Thu, Dec 17 · Hanoi · 1 note");
    // (under its place's heading in Trip order the place is not said twice, as each note's own heading leaves it out)
    expect(F.dayRowWords("Thu, Dec 17", null, 2)).toBe("Thu, Dec 17 · 2 notes");
  });
});
