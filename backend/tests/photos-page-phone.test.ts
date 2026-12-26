/**
 * Batch 221 (Dec 2026): the Photos page's rules (frontend/src/lib/photosPage.ts). Ken (Dec 18 2026): "Make sharing a
 * flexible feature: one, all, or select in a way similar to iPhone photo app selection from all available photos".
 * Ken (Dec 19 2026): "I might want to download other people's photos that are made visible to me into my own photo
 * library. I want to look with joy at what someone else posted about their trip".
 */
import { describe, it, expect } from "vitest";
import {
  byDay, pageOrder, newestFirst, canSave, tileMark, chosenWords, doneWords, barState, alreadyWords, seenFromHome, dayHeading, firstName, mineOfDay, sheetWords,
  deleteChoice, deletedWords, countsAsGone, daysSoFar, pageDays, stripCells, sendChoice, SEND_MAX, TOO_MANY_TO_SEND,
} from "../../frontend/src/lib/photosPage.ts";

type P = { id: string; dayDate: string; takenAt: string | null; createdAt: string; mine: boolean; shared: boolean; authorName: string };
const p = (id: string, dayDate: string, o: Partial<P> = {}): P => ({ id, dayDate, takenAt: null, createdAt: `${dayDate}T10:00:00.000Z`, mine: true, shared: false, authorName: "Ken", ...o });
// (the server's order: by day, then by the photo's own clock, as a day's row shows them)
const list: P[] = [
  p("a1", "2026-12-18", { takenAt: "2026-12-18T09:00" }),
  p("a2", "2026-12-18", { takenAt: "2026-12-18T17:30", mine: false, shared: true, authorName: "Larisa" }),
  p("b1", "2026-12-19", { takenAt: "2026-12-19T08:10", shared: true }),
  p("b2", "2026-12-19", { takenAt: "2026-12-19T12:00", mine: false, shared: true, authorName: "Larisa Rosen" }),
  p("b3", "2026-12-19", { takenAt: "2026-12-19T19:45" }),
  p("c1", "2026-12-20", { takenAt: null, createdAt: "2026-12-20T03:00:00.000Z" }),
];

describe("the Photos page, by day", () => {
  it("groups newest day first, and inside a day keeps the day row's order", () => {
    const g = byDay(list);
    expect(g.map((d) => d.date)).toEqual(["2026-12-20", "2026-12-19", "2026-12-18"]);
    expect(g[1].photos.map((x) => x.id)).toEqual(["b1", "b2", "b3"]);
    expect(byDay([])).toEqual([]);
  });
  it("a day is headed as the day page heads it", () => {
    expect(dayHeading("2026-12-19", "Ho Chi Minh City")).toBe("Sat, Dec 19 · Ho Chi Minh City");
    expect(dayHeading("2026-12-19", null)).toBe("Sat, Dec 19");
  });
  it("another person's photo carries their first name; my own just-me one says so; my own shared one says nothing", () => {
    expect(tileMark(list[1])).toBe("Larisa");
    expect(tileMark(list[3])).toBe("Larisa");
    expect(tileMark(list[0])).toBe("Just me");
    expect(tileMark(list[2])).toBe(null);
    expect(firstName("  Larisa Rosen ")).toBe("Larisa");
  });
});

describe("the viewer's swipe across a day's end", () => {
  it("carries on from one day's last photo to the next day's first, in the page's order", () => {
    const order = pageOrder(byDay(list)).map((x) => x.id);
    expect(order).toEqual(["c1", "b1", "b2", "b3", "a1", "a2"]);
    const end = order.indexOf("b3");
    expect(order[end + 1]).toBe("a1");
    expect(order[order.indexOf("c1") + 1]).toBe("b1");
  });
});

describe("Save to my Photos", () => {
  it("is offered only on a shared photo that someone else added", () => {
    expect(canSave(list[1])).toBe(true);
    expect(canSave(list[0])).toBe(false);
    expect(canSave(list[2])).toBe(false);
    expect(canSave({ ...list[1], shared: false })).toBe(false);
  });
  it("a photo kept back afterwards leaves the list, so it no longer offers it", () => {
    const after = list.filter((x) => x.id !== "a2");
    expect(after.filter(canSave).map((x) => x.id)).toEqual(["b2"]);
  });
});

// Batch 247: sending a collage home is its point, and a collage or a cropped photo is in no iPhone's Photos.
describe("Send or save, the share sheet on one's own photo", () => {
  it("my own photo says Send or save, shared with the trip or just mine", () => {
    expect(sheetWords(list[0], false)).toBe("Send or save");
    expect(sheetWords(list[2], false)).toBe("Send or save");
  });
  it("someone else's shared photo still says Save to my Photos, a follower's view included", () => {
    expect(sheetWords(list[1], false)).toBe("Save to my Photos");
    expect(sheetWords(list[1], true)).toBe("Save to my Photos");
  });
  it("someone else's photo not shared offers nothing", () => {
    expect(sheetWords({ ...list[1], shared: false }, false)).toBe(null);
  });
  it("someone following from home is never offered it on a photo of their own", () => {
    expect(sheetWords(list[0], true)).toBe(null);
    expect(sheetWords(list[2], true)).toBe(null);
  });
});

describe("Home's Photos row", () => {
  it("shows the four newest photos this person may see, newest first", () => {
    expect(newestFirst(list).map((x) => x.id)).toEqual(["c1", "b3", "b2", "b1"]);
    expect(newestFirst(list, 2).map((x) => x.id)).toEqual(["c1", "b3"]);
  });
  it("is absent while there are none", () => {
    expect(newestFirst([])).toEqual([]);
  });
});

describe("choosing many", () => {
  it("says how many are chosen, and what to do with none", () => {
    expect(chosenWords(0)).toBe("Tap photos to choose them");
    expect(chosenWords(1)).toBe("1 photo chosen");
    expect(chosenWords(12)).toBe("12 photos chosen");
  });
  it("says what happened, in the singular too", () => {
    expect(doneWords(12, true)).toBe("12 photos shared with the trip.");
    expect(doneWords(1, true)).toBe("1 photo shared with the trip.");
    expect(doneWords(12, false)).toBe("12 photos are just yours again.");
    expect(doneWords(1, false)).toBe("1 photo is just yours again.");
  });
  it("Share and Keep act on my own chosen photos only; each is off when every one of them is already that way", () => {
    const none = barState(list, new Set());
    expect([none.canShare, none.canKeep, none.saveCount]).toEqual([false, false, 0]);
    const justMe = barState(list, new Set(["a1", "b3"]));
    expect([justMe.canShare, justMe.canKeep]).toEqual([true, false]);
    const mixed = barState(list, new Set(["a1", "b1"]));
    expect([mixed.canShare, mixed.canKeep]).toEqual([true, true]);
    const others = barState(list, new Set(["a2", "b2"]));
    expect([others.canShare, others.canKeep, others.saveCount]).toEqual([false, false, 2]);
    expect(others.mine).toEqual([]);
    const both = barState(list, new Set(["a1", "a2"]));
    expect(both.mine).toEqual(["a1"]);
    expect(both.others).toEqual(["a2"]);
  });
  it("a grey Share or Keep says why: the chosen photos are already that way", () => {
    expect(alreadyWords(barState(list, new Set(["b1"])))).toBe("The photo you chose is already shared with the trip.");
    expect(alreadyWords(barState(list, new Set(["a1", "b3"])))).toBe("The photos you chose are just for you now.");
    expect(alreadyWords(barState(list, new Set(["a1", "b1"])))).toBeNull();
    expect(alreadyWords(barState(list, new Set()))).toBeNull();
    expect(alreadyWords(barState(list, new Set(["a2", "b2"])))).toBeNull();
  });
  it("Select all chooses my own photos; it reads Select none once every one of mine is chosen", () => {
    const all = barState(list, new Set(["a1", "b1", "b3", "c1"]));
    expect(all.allMine).toBe(true);
    expect(barState(list, new Set(["a1", "b1", "b3"])).allMine).toBe(false);
    expect(barState([list[1]], new Set()).allMine).toBe(false);
  });
  it("Select this day chooses that day's own photos only", () => {
    expect(mineOfDay(list, "2026-12-19")).toEqual(["b1", "b3"]);
    expect(mineOfDay(list, "2026-12-17")).toEqual([]);
  });
});

describe("who sees what Ken and Larisa share, from home", () => {
  it("names them, one or two, and says nothing when no one follows", () => {
    expect(seenFromHome(["Andy", "Julie"])).toBe("Andy and Julie see what you share, from home.");
    expect(seenFromHome(["Andy"])).toBe("Andy sees what you share, from home.");
    expect(seenFromHome(["Andy", "Julie", "Pat"])).toBe("Andy, Julie and Pat see what you share, from home.");
    expect(seenFromHome([])).toBe(null);
  });
});

// Batch 248 (Dec 24 2026). Ken, with Photos in Select and one of his own photos chosen: "From this spot, can a user delete
// from wander? There should be a way. Perhaps next to "share," with confirmation." Ken in Hanoi after dinner chooses the
// blurred near-duplicates and wants them gone in one go, sure that nothing goes by accident.
describe("Batch 248: Delete on the select bar", () => {
  // (list: a1, b1, b3, c1 are mine; a2 and b2 are Larisa's shared)
  it("shows nothing while nothing is chosen", () => {
    const d = deleteChoice(list, new Set(), false);
    expect(d.shows).toBe(false);
    expect(d.own).toEqual([]);
    expect(d.question).toBeNull();
  });
  it("one of my own: asks about this photo", () => {
    const d = deleteChoice(list, new Set(["a1"]), false);
    expect(d.shows).toBe(true);
    expect(d.own).toEqual(["a1"]);
    expect(d.question).toBe("Delete this photo from Wander for good?");
  });
  it("several of my own: asks with the count", () => {
    const d = deleteChoice(list, new Set(["a1", "b1", "b3"]), false);
    expect(d.own).toEqual(["a1", "b1", "b3"]);
    expect(d.question).toBe("Delete 3 photos from Wander for good?");
  });
  it("mine and someone else's: only mine go, and the question says the other stays", () => {
    const two = deleteChoice(list, new Set(["a1", "b3", "a2"]), false);
    expect(two.shows).toBe(true);
    expect(two.own).toEqual(["a1", "b3"]);
    expect(two.others).toBe(1);
    expect(two.question).toBe("Delete your 2 photos from Wander for good? The other 1 is not yours and stays.");
    const one = deleteChoice(list, new Set(["c1", "a2", "b2"]), false);
    expect(one.own).toEqual(["c1"]);
    expect(one.question).toBe("Delete your photo from Wander for good? The other 2 are not yours and stay.");
  });
  it("only someone else's photos chosen: no Delete", () => {
    const d = deleteChoice(list, new Set(["a2", "b2"]), false);
    expect(d.shows).toBe(false);
    expect(d.own).toEqual([]);
    expect(d.question).toBeNull();
  });
  it("someone following from home never sees Delete", () => {
    const d = deleteChoice(list, new Set(["a1", "b1"]), true);
    expect(d.shows).toBe(false);
    expect(d.own).toEqual([]);
    expect(d.question).toBeNull();
  });
  it("the line after: how many went, and what did not", () => {
    expect(deletedWords(3, 0)).toEqual({ words: "3 photos deleted.", bad: false });
    expect(deletedWords(1, 0)).toEqual({ words: "Photo deleted.", bad: false });
    expect(deletedWords(2, 1)).toEqual({ words: "2 photos deleted. 1 didn't go through. Try again when you have signal.", bad: true });
    expect(deletedWords(1, 2)).toEqual({ words: "1 photo deleted. 2 didn't go through. Try again when you have signal.", bad: true });
    expect(deletedWords(0, 3)).toEqual({ words: "That didn't go through. Try again when you have signal.", bad: true });
    expect(deletedWords(0, 1)).toEqual({ words: "That didn't go through. Try again when you have signal.", bad: true });
  });
  it("a photo already gone (the server's 404) counts as deleted; no answer at all does not", () => {
    expect(countsAsGone(true)).toBe(true);
    expect(countsAsGone(false, 404)).toBe(true);
    expect(countsAsGone(false, 500)).toBe(false);
    expect(countsAsGone(false, 403)).toBe(false);
    expect(countsAsGone(false, undefined)).toBe(false);
  });
});

// Batch 252 (Dec 26 2026). Ken, whole on this: "Ensure I can review the set of saved photos in UI like Apple iPhone photo
// list, with standard "send" button and dates x subtle but visible (e.g., to quickly tell me if a date gap exists in case I
// forget to save anything from a particular location/date)". Ken in Hué in the evening: which day of the trip so far has
// no photos, add them there; four photos to his kids in Messages with the button every iPhone app uses.
describe("Batch 252: the days of the trip so far", () => {
  const trip = { tripFirst: "2026-12-14", tripLast: "2027-01-08", following: false };
  it("none before the trip begins", () => {
    expect(daysSoFar({ ...trip, myFirst: null, today: "2026-12-10" })).toEqual([]);
    expect(daysSoFar({ ...trip, myFirst: null, today: "2026-12-13" })).toEqual([]);
  });
  it("on the first day, that day alone", () => {
    expect(daysSoFar({ ...trip, myFirst: null, today: "2026-12-14" })).toEqual(["2026-12-14"]);
  });
  it("mid-trip: every day from the first to today, oldest first", () => {
    const d = daysSoFar({ ...trip, myFirst: "2026-12-14", today: "2026-12-26" });
    expect(d.length).toBe(13);
    expect(d[0]).toBe("2026-12-14");
    expect(d[12]).toBe("2026-12-26");
  });
  it("after the trip's last day, never past it, across the new year", () => {
    const d = daysSoFar({ ...trip, myFirst: null, today: "2027-01-20" });
    expect(d.length).toBe(26);
    expect(d.slice(16, 20)).toEqual(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"]);
    expect(d[25]).toBe("2027-01-08");
  });
  it("someone who joined late counts from their own first day", () => {
    expect(daysSoFar({ ...trip, myFirst: "2026-12-20", today: "2026-12-22" })).toEqual(["2026-12-20", "2026-12-21", "2026-12-22"]);
    expect(daysSoFar({ ...trip, myFirst: "2026-12-30", today: "2026-12-26" })).toEqual([]);
  });
  it("a first day outside the trip counts as the trip's first", () => {
    expect(daysSoFar({ ...trip, myFirst: "2026-11-01", today: "2026-12-15" })).toEqual(["2026-12-14", "2026-12-15"]);
  });
  it("someone following from home gets none", () => {
    expect(daysSoFar({ ...trip, following: true, myFirst: null, today: "2026-12-26" })).toEqual([]);
  });
});

describe("Batch 252: the rows of the page, newest first", () => {
  // (list: Dec 18 a1 mine + a2 Larisa's; Dec 19 b1, b3 mine + b2 Larisa's; Dec 20 c1 mine)
  const larisas = p("d1", "2026-12-21", { mine: false, shared: true, authorName: "Larisa" });
  const before = p("e1", "2026-12-15", { mine: false, shared: true, authorName: "Larisa" });
  const soFar = ["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"];
  it("a day of the trip so far with no photo gets its own row, in its place between the days with photos", () => {
    const rows = pageDays([...list, larisas], soFar);
    expect(rows.map((r) => `${r.date.slice(8)}:${r.kind}`)).toEqual(["22:empty", "21:photos", "20:photos", "19:photos", "18:photos", "17:empty", "16:empty"]);
    expect(rows.find((r) => r.date === "2026-12-19")!.photos.map((x) => x.id)).toEqual(["b1", "b2", "b3"]);
    expect(rows.find((r) => r.date === "2026-12-22")!.photos).toEqual([]);
  });
  it("a day with only other people's photos says none of yours; a day with one of mine does not", () => {
    const rows = pageDays([...list, larisas], soFar);
    expect(rows.filter((r) => r.noneOfMine).map((r) => r.date)).toEqual(["2026-12-21"]);
    expect(rows.find((r) => r.date === "2026-12-18")!.noneOfMine).toBe(false);
  });
  it("a day with photos before this person's first day is shown, with no empty row and no none-of-yours", () => {
    const rows = pageDays([...list, before], soFar);
    const e = rows.find((r) => r.date === "2026-12-15")!;
    expect(e.kind).toBe("photos");
    expect(e.noneOfMine).toBe(false);
    expect(rows.at(-1)!.date).toBe("2026-12-15");
  });
  it("someone following from home, or before the trip: the photo days only, as before", () => {
    const rows = pageDays([...list, larisas], []);
    expect(rows.map((r) => r.date)).toEqual(byDay([...list, larisas]).map((g) => g.date));
    expect(rows.filter((r) => r.kind !== "photos" || r.noneOfMine)).toEqual([]);
  });
  it("no photos at all: a row for each day so far", () => {
    expect(pageDays([], ["2026-12-14", "2026-12-15"]).map((r) => `${r.date}:${r.kind}`)).toEqual(["2026-12-15:empty", "2026-12-14:empty"]);
  });
});

describe("Batch 252: the strip of days under the title", () => {
  // (Ken, Dec 26 2026: "to quickly tell me if a date gap exists in case I forget to save anything". The gap he looks for is
  // his own: a day that carries only what someone else shared is still a day he added nothing to, so it stays pale)
  it("the day numbers oldest first, a month word where a month starts, dark only where this person has a photo of their own", () => {
    const cells = stripCells(["2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02"], [p("x", "2026-12-31"), p("y", "2027-01-02", { mine: false, shared: true })]);
    expect(cells).toEqual([
      { date: "2026-12-30", day: "30", month: "Dec", has: false },
      { date: "2026-12-31", day: "31", month: null, has: true },
      { date: "2027-01-01", day: "1", month: "Jan", has: false },
      { date: "2027-01-02", day: "2", month: null, has: false },
    ]);
  });
  it("starts on this person's own first day: someone who joined late sees the others' earlier days on the page, not on the strip", () => {
    const cells = stripCells(["2026-12-20", "2026-12-21"], [p("x", "2026-12-18", { mine: false, shared: true }), p("y", "2026-12-21")]);
    expect(cells.map((c) => `${c.month ?? ""}${c.day}${c.has ? "+" : "-"}`)).toEqual(["Dec20-", "21+"]);
  });
  it("none for someone following from home or before the trip (no days so far)", () => {
    expect(stripCells([], list)).toEqual([]);
  });
});

describe("Batch 252: the send button on the select bar", () => {
  const theirsKept = p("z1", "2026-12-19", { mine: false, shared: false, authorName: "Larisa" });
  const all = [...list, theirsKept];
  it("nothing chosen: nothing to send", () => {
    expect(sendChoice(all, new Set(), false)).toMatchObject({ ids: [], count: 0, tooMany: false });
  });
  it("takes my own, shared or just mine", () => {
    expect(sendChoice(all, new Set(["a1", "b1"]), false).ids).toEqual(["a1", "b1"]);
    expect(sendChoice(all, new Set(["a1"]), false).count).toBe(1);
  });
  it("takes other people's shared photos", () => {
    expect(sendChoice(all, new Set(["a2", "b2"]), false).ids).toEqual(["a2", "b2"]);
  });
  it("takes mine and theirs together, in the page's order", () => {
    expect(sendChoice(all, new Set(["b2", "a1", "c1"]), false).ids).toEqual(["a1", "b2", "c1"]);
  });
  it("never someone else's photo that is not shared", () => {
    expect(sendChoice(all, new Set(["z1", "a2"]), false).ids).toEqual(["a2"]);
    expect(sendChoice(all, new Set(["z1"]), false).count).toBe(0);
  });
  it("someone following from home: other people's shared photos only", () => {
    expect(sendChoice(all, new Set(["a1", "a2"]), true).ids).toEqual(["a2"]);
  });
  it("more than 20: says to choose 20 or fewer, and the phone fetches none ahead of the tap", () => {
    const many = Array.from({ length: 21 }, (_, i) => p(`m${i}`, "2026-12-20"));
    const c = sendChoice(many, new Set(many.map((x) => x.id)), false);
    expect(c.count).toBe(21);
    expect(c.tooMany).toBe(true);
    expect(c.fetch.length).toBe(0);
    expect(SEND_MAX).toBe(20);
    expect(TOO_MANY_TO_SEND).toBe("Choose 20 or fewer to send at once.");
    const twenty = sendChoice(many.slice(0, 20), new Set(many.map((x) => x.id)), false);
    expect([twenty.count, twenty.tooMany, twenty.fetch.length]).toEqual([20, false, 20]);
  });
});
