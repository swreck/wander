// Batch 225 (Dec 19 2026; trip-data/december-plan/start-simple-plan.md, "Batch 225. The day page, each thing once"). The
// day page's pure rules behind the start-simple switch: which line opens by itself, what a closed line keeps and what
// waits for the tap, when "Notes and photos from the day" is drawn and when the two links under the summary are the way
// in, and when the floating "Next · in …" strip may show. Made-up people throughout.
import { describe, it, expect } from "vitest";
import { stripMinutes, stripShows, STRIP_WITHIN_MIN, opensItself, underWayOpens, closedWhose, closedWhoseShows, ON_OPEN_ONLY, notesSectionShows, addLinksShow } from "../../frontend/src/lib/daySimple";

describe("the floating strip shows only when the next thing is within two hours or under way", () => {
  it("reads the minutes from the words the day page lights", () => {
    expect(stripMinutes("Now")).toBe(0);
    expect(stripMinutes("Next · in 25 min")).toBe(25);
    expect(stripMinutes("Next · in 1 min")).toBe(1);
    expect(stripMinutes("Next · in 1 hr")).toBe(60);
    expect(stripMinutes("Next · in 1 hr 30 min")).toBe(90);
    expect(stripMinutes("Then · in 1 hr 59 min")).toBe(119);
    expect(stripMinutes("Next · in 12 hr 39 min")).toBe(759);
  });
  it("is two hours", () => {
    expect(STRIP_WITHIN_MIN).toBe(120);
  });
  it("shows for a line under way, and for one starting within two hours", () => {
    expect(stripShows("Now")).toBe(true);
    expect(stripShows("Next · in 25 min")).toBe(true);
    expect(stripShows("Then · in 1 hr 30 min")).toBe(true);
    expect(stripShows("Next · in 2 hr")).toBe(true);
  });
  it("does not show past two hours: Saturday's bicycle tour at 12 hours 39 minutes out", () => {
    expect(stripShows("Next · in 2 hr 1 min")).toBe(false);
    expect(stripShows("Next · in 12 hr 39 min")).toBe(false);
  });
  it("does not show with no line to go to (the evening, a day Backroads times), nor for words it cannot read", () => {
    expect(stripShows(null)).toBe(false);
    expect(stripShows("")).toBe(false);
    expect(stripShows("Tonight and tomorrow")).toBe(false);
    expect(stripMinutes("Soon")).toBe(null);
    expect(stripShows("Soon")).toBe(false);
  });
});

describe("which line opens by itself", () => {
  it("today, the line under way or next opens itself", () => {
    expect(opensItself({ isToday: true, isNowLine: true })).toBe(true);
  });
  it("today, every other line starts closed", () => {
    expect(opensItself({ isToday: true, isNowLine: false })).toBe(false);
  });
  it("on every other day all lines start closed, the first timed one too", () => {
    expect(opensItself({ isToday: false, isNowLine: true })).toBe(false);
    expect(opensItself({ isToday: false, isNowLine: false })).toBe(false);
  });
  // Batch 249, the day at its moments: at 9:40 AM in an airport, the 9:30 AM line said "Started" and stood closed over
  // "Change into your biking clothes at the airport. Then a 1½-hour shuttle…", while the open card was noon's.
  it("a line under way that is not the lit one opens too when the plan gives it words of its own", () => {
    expect(underWayOpens({ underWay: true, words: "Change into your biking clothes at the airport." })).toBe(true);
  });
  it("a line under way with no words of its own stays closed: opening it would show nothing new", () => {
    expect(underWayOpens({ underWay: true, words: null })).toBe(false);
    expect(underWayOpens({ underWay: true, words: "  \n " })).toBe(false);
  });
  it("a line not under way is left to the rule above", () => {
    expect(underWayOpens({ underWay: false, words: "Lunch at the family temple." })).toBe(false);
  });
});

describe("a closed line", () => {
  it("says whose it is when it is a few people's", () => {
    expect(closedWhose("Ken & Larisa", true, false)).toBe("Yours · Ken & Larisa");
    expect(closedWhose("Andy & Julie", true, false)).toBe("Yours · Andy & Julie");
  });
  it("says nothing of whose it is when it is everyone's or names no one", () => {
    expect(closedWhose("Everyone", true, false)).toBe(null);
    expect(closedWhose("everyone", true, false)).toBe(null);
    expect(closedWhose(null, true, false)).toBe(null);
    expect(closedWhose("", true, false)).toBe(null);
  });
  it("to someone following from home, the names alone, as the open line says it", () => {
    expect(closedWhose("Ken & Larisa", true, true)).toBe("Ken & Larisa");
  });
  it("keeps Walk, Taxi, Maps, Share and the source for the open line", () => {
    expect([...ON_OPEN_ONLY].sort()).toEqual(["maps", "share", "source", "walk-taxi"]);
  });
});

// Batch 225b (Fable, Dec 19 2026): a fact on every line tells nobody anything. Worked out once per day page from the
// lines it draws for this person: whose it is shows on the closed lines only when those lines are not all the same.
describe("whose it is, said on the closed lines only when the day's lines differ", () => {
  const ken = (forWhom: string | null) => ({ forWhom, mine: true });
  it("all the same people's: no closed line says it", () => {
    expect(closedWhoseShows(Array.from({ length: 6 }, () => ken("Ken & Larisa")), false)).toBe(false);
  });
  it("all everyone's: nothing to say", () => {
    expect(closedWhoseShows([ken("Everyone"), ken(null), ken("everyone")], false)).toBe(false);
  });
  it("different people's: each says its own", () => {
    expect(closedWhoseShows([ken("Ken & Larisa"), { forWhom: "Andy & Julie", mine: false }], false)).toBe(true);
    expect(closedWhoseShows([ken("Ken & Larisa"), ken("Ken, Larisa, Andy & Julie")], false)).toBe(true);
  });
  it("some everyone's and some a few people's: each says its own", () => {
    expect(closedWhoseShows([ken("Everyone"), ken("Ken & Larisa"), ken("Ken & Larisa")], false)).toBe(true);
    expect(closedWhoseShows([ken(null), ken("Ken & Larisa")], false)).toBe(true);
  });
  it("one line only, or none: no closed line says it", () => {
    expect(closedWhoseShows([ken("Ken & Larisa")], false)).toBe(false);
    expect(closedWhoseShows([], false)).toBe(false);
  });
  it("following from home: the same rule on the names alone", () => {
    expect(closedWhoseShows([ken("Ken & Larisa"), ken("Ken & Larisa")], true)).toBe(false);
    expect(closedWhoseShows([ken("Ken & Larisa"), ken("Everyone")], true)).toBe(true);
  });
});

describe("Notes and photos from the day", () => {
  const none = { notes: 0, photos: 0, sample: false, adding: false };
  it("is not drawn on a day with no note and no photo this person may see", () => {
    expect(notesSectionShows(none)).toBe(false);
  });
  it("is drawn once the day has a note, or a photo, or while photos are being added", () => {
    expect(notesSectionShows({ ...none, notes: 1 })).toBe(true);
    expect(notesSectionShows({ ...none, photos: 2 })).toBe(true);
    expect(notesSectionShows({ ...none, adding: true })).toBe(true);
    expect(notesSectionShows({ ...none, sample: true })).toBe(true);
  });
});

describe("the two links under the summary", () => {
  const base = { now: false, fromHome: false, today: "2026-12-19" };
  it("are on today's page, as before", () => {
    expect(addLinksShow({ ...base, date: "2026-12-19", sectionShows: false })).toBe(true);
    expect(addLinksShow({ ...base, date: "2026-12-19", sectionShows: true })).toBe(true);
  });
  it("are the way in on a past day with nothing in its section", () => {
    expect(addLinksShow({ ...base, date: "2026-12-17", sectionShows: false })).toBe(true);
  });
  it("are not on a past day whose section is drawn: its own box and button are there", () => {
    expect(addLinksShow({ ...base, date: "2026-12-17", sectionShows: true })).toBe(false);
  });
  it("are not on a day ahead, nor for someone following from home, nor on the old Now page", () => {
    expect(addLinksShow({ ...base, date: "2026-12-21", sectionShows: false })).toBe(false);
    expect(addLinksShow({ ...base, date: "2026-12-19", sectionShows: false, fromHome: true })).toBe(false);
    expect(addLinksShow({ ...base, date: "2026-12-19", sectionShows: false, now: true })).toBe(false);
  });
});
