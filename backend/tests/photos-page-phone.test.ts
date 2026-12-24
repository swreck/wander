/**
 * Batch 221 (Dec 2026): the Photos page's rules (frontend/src/lib/photosPage.ts). Ken (Dec 18 2026): "Make sharing a
 * flexible feature: one, all, or select in a way similar to iPhone photo app selection from all available photos".
 * Ken (Dec 19 2026): "I might want to download other people's photos that are made visible to me into my own photo
 * library. I want to look with joy at what someone else posted about their trip".
 */
import { describe, it, expect } from "vitest";
import {
  byDay, pageOrder, newestFirst, canSave, tileMark, chosenWords, doneWords, barState, alreadyWords, seenFromHome, dayHeading, firstName, mineOfDay, sheetWords,
  deleteChoice, deletedWords, countsAsGone,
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
