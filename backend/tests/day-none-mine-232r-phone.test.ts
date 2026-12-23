/**
 * Batch 232r, Q4: a day with nothing for this person. Met (a fresh reader, a joining traveler, a test phone): his
 * Tuesday read "The day's plan" over a big "Play the day" with no plan of his under it; the others' plan, once opened,
 * sat under "The day's plan" and read as his. At 6:30 PM, Home read "For you today · 6:00 PM · Food tour" as if ahead.
 * Fixed means:
 *  (a) no line of theirs that day: one plain sentence where the list would be, no button that plays the day, and the
 *      others' lines under a heading that says they are the others' (both Homes' day pages);
 *  (b) "Play the day" keeps Ken's name (Oct 15 2026: "'Play the day' feels right") on every screen that names it;
 *  (c) on Home's card, a timed line whose start has passed and that has no end time says "Started" over its time, for
 *      as long as the day page keeps it as the line under way (lib/guideDisplay doneThrough: an hour, or to its end).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const D: any = await import(`${SRC}/lib/daySimple.ts`);
// (what a person reads: a file's words with its comments taken out)
const shown = (f: string) => read(f).replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");

describe("(a) a day with no line of this person's", () => {
  const line = (mine: boolean) => ({ mine });
  it("none of the day's lines are theirs, and they added nothing: the page says so", () => {
    expect(D.noneMineThisDay({ plan: true, following: false, lines: [line(false), line(false)], addedByMe: 0 })).toBe(true);
    expect(D.nothingForYouWords("this day")).toBe("Nothing on the plan for you this day.");
    expect(D.nothingForYouWords("today")).toBe("Nothing on the plan for you today.");
  });
  it("one line of theirs, or a plan they added, or a day with no lines at all, or someone following from home: no", () => {
    expect(D.noneMineThisDay({ plan: true, following: false, lines: [line(false), line(true)], addedByMe: 0 })).toBe(false);
    expect(D.noneMineThisDay({ plan: true, following: false, lines: [line(false)], addedByMe: 1 })).toBe(false);
    expect(D.noneMineThisDay({ plan: true, following: false, lines: [], addedByMe: 0 })).toBe(false);
    expect(D.noneMineThisDay({ plan: true, following: true, lines: [line(false)], addedByMe: 0 })).toBe(false);
    // (a day of Larisa's Japan Guide, where every line is the group's: as before)
    expect(D.noneMineThisDay({ plan: false, following: false, lines: [line(false)], addedByMe: 0 })).toBe(false);
  });
  it("the day page: no button to play the day, the sentence where the list starts, the others under their own heading", () => {
    const p = read("pages/DayPage.tsx");
    expect(p).toMatch(/const noneMine = noneMineThisDay\(\{ plan: !!v\.plan, following: fromHome, lines: listItems\.map\(\(i\) => \(\{ mine: isFor\(i, me\) \}\)\), addedByMe: ownPlans\.filter\(\(c\) => !!me && \(v\.plan \? !theirPlan\(c\) : c\.addedBy === me\)\)\.length \}\) && !planBlocks\.length;/);
    // (Batch 243 round three: a plan trip counts every added plan that is the reader's by Home's rule, lib/addedBy choiceIsFor)
    expect(p).toMatch(/\{!planBlocks\.length && docAsked && dayPlay\.moments\.length > 0 && !noneMine && \(/);
    expect(p).toMatch(/\{noneMine && <p data-none-mine[^>]*>\{nothingForYouWords\(isToday \? "today" : "this day"\)\}<\/p>\}/);
    // (with the switch off nothing folds the others' lines: a heading over them says whose they are)
    expect(p).toMatch(/\{noneMine && !START_SIMPLE && <h2 data-others-heading[^>]*>\{othersDayHeading\(isToday \? "today" : "this day"\)\}<\/h2>\}/);
    expect(D.othersDayHeading("this day")).toBe("What the others do this day");
  });
});

describe("(b) \"Play the day\" keeps Ken's name", () => {
  it("on the day page, the day's photos, the trip's story, the full screen itself, the tour and the help", () => {
    expect(read("pages/DayPage.tsx")).toMatch(/<\/svg>\n\s+Play the day\n\s+<\/button>/);
    expect(read("components/PlaceGallery.tsx")).toMatch(/<span aria-hidden className="text-xs">▶<\/span>Play the day/);
    expect(read("pages/TripStoryPage.tsx")).toMatch(/>▶ Play the day<\/button>/);
    expect(read("components/PlayTheDay.tsx")).toMatch(/aria-label=\{`Play the day: \$\{dayWords\}`\}/);
    expect(read("lib/helpSections.ts")).toMatch(/its places, Play the day, and a maroon button/);
  });
  it("no screen, tour or help page says \"Step through the day\"", () => {
    for (const f of ["pages/DayPage.tsx", "components/PlaceGallery.tsx", "pages/TripStoryPage.tsx", "components/PlayTheDay.tsx", "components/ShowMeAround.tsx", "lib/firstSteps.ts", "lib/helpSections.ts", "components/DayPlacePhotos.tsx"]) {
      expect(shown(f), f).not.toMatch(/Step through the day/i);
    }
  });
});

describe("(c) Home's card: a line under way says it started", () => {
  it("a passed timed line with no end time: started. Not before its time, not one with an end, not a flight, train, landing or check-out", async () => {
    const H: any = await import(`${SRC}/lib/homeFirst.ts`);
    const tour = { kind: "tour", title: "Food tour and train station" };
    expect(H.startedLine({ passed: true, endTime: null, ...tour })).toBe(true);
    expect(H.startedLine({ passed: true, endTime: null, kind: "plan", title: "Egg coffee at Cafe Giang" })).toBe(true);
    expect(H.startedLine({ passed: false, endTime: null, ...tour })).toBe(false);
    expect(H.startedLine({ passed: true, endTime: "21:00", ...tour })).toBe(false);
    for (const l of [{ kind: "flight", title: "VN 123 · Hanoi → Hue" }, { kind: "flight", title: "Land at Hanoi Noi Bai (HAN)" }, { kind: "train", title: "SE1" }, { kind: "travel", title: "Flight to Siem Reap" }, { kind: "checkout", title: "Check out" }]) {
      expect(H.startedLine({ passed: true, endTime: null, ...l }), l.title).toBe(false);
    }
  });
  it("TripGlance marks it; the card's row says \"Started\" over the time, as it says \"was\" under a moved one", () => {
    const g = read("components/TripGlance.tsx");
    // (Batch 236 D: the plan's line names its passing once, then its start, then its directions when under way)
    expect(g).toMatch(/const passed = timedLinePassed\(r\.guide\.kind, r\.guide\.time \? tripClockMinutes\(r\.guide, tz\) : null, tripNow\);/);
    expect(g).toMatch(/const started = startedLine\(\{ passed, endTime: r\.guide\.endTime, kind: r\.guide\.kind, title: r\.guide\.title \}\);/);
    expect(g).toMatch(/passed, note: untimedFlightNote\(r\.guide\), started,/);
    // (Batch 244: an added plan by the one rule the day page also marks it by, lib/homeFirst addedPlanUnderWay)
    expect(g).toContain("started: addedPlanUnderWay(r.choice.time ? toMin(r.choice.time) : null, tripNow) };");
    const h = read("components/HomeFirst.tsx");
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: "Started 4:00 PM" on the small line above the words, in that grey)
    expect(h).toMatch(/data-line-time>\n\s*\{l\.started && <span data-started>Started <\/span>\}\{l\.time\}/);
    expect(read("lib/homeFirst.ts")).toMatch(/started\?: boolean/);
  });
});
