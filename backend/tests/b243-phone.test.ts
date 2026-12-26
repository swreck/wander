/**
 * BATCH 243 on the phone (the lead's brief, Wed Dec 23 2026; the fresh reader of Batch 242's findings and three backlog
 * lines). Written before the code and run failing on 7676cbc. Names, hotels and lines are made up.
 *
 * A. A check-in the plan puts before a timed line ("Check in at the hotel and drop your luggage before this", the 10:30
 *    meeting) is drawn above that line: on the day page and tomorrow's preview (lib/guideDisplay sortDay) and on Home's
 *    card that morning (TripGlance: with the check-outs, above the Next line). The fact is the plan's: the plan tool
 *    writes the check-in's place in the day's order (its sortOrder, just under that line's), and the phone reads only
 *    that. No other day moves: a check-in the plan lists after every timed line keeps its old place.
 * B. Another person's check-in or check-out reads as a statement: "Bo checks in · …", "Bo & Cy check in · …".
 * C. A day's card with one of the person's own lines left says the plan's note for it under it, in small quiet type,
 *    at most three lines (the lead, round two: two lines cut Dec 29 2:00 PM and Dec 25 9:30 PM).
 * D. Scout's first-open welcome ends at "…and I can look things up online." when the questions are drawn under it.
 * E. The how-to line has a short form ("Tap the camera to show me a menu or a sign.") for when the whole line does not
 *    fit; when neither fits, nothing.
 * F. The "Tell Ken" card is whole when it first appears: the conversation goes to its end then.
 * G. A plan someone else added, whose words do not name the reader or everyone, is not drawn under "Next for you".
 * H. "the others are in <city>" from the plan alone reads "the plan has the others in <city>".
 * B243_SRC points the test at another copy of the phone's source (7676cbc, to see it fail there).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B243_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const H: any = await import(`${SRC}/lib/homeFirst.ts`);
const W: any = await import(`${SRC}/lib/scoutWelcome.ts`);
const A: any = await import(`${SRC}/lib/addedBy.ts`);

/** a plan line of Dec 25 (made up): Vietnam's clock, the plan's own order number */
const line = (id: string, kind: string, time: string | null, title: string, sortOrder: number, extra: Record<string, unknown> = {}) => ({
  id, date: "2027-03-03T00:00:00.000Z", time, endTime: null, timeZone: "Asia/Ho_Chi_Minh", kind, title, detail: null, forWhom: "Everyone",
  place: null, confirmation: null, link: null, source: "The tour company's itinerary", sortOrder, ...extra,
});
const meeting = line("meet", "meeting", "10:30", "Meet the tour leaders · The Bar, Grand Hotel", 41, { sourceRef: "plan:day:2027-03-03:need:1" });
const ride = line("ride", "tour", "11:30", "Cyclo ride", 43, { sourceRef: "plan:day:2027-03-03:line:1", source: "The tour company's app" });
const lunch = line("lunch", "meal", "13:00", "Lunch at a local restaurant", 44, { sourceRef: "plan:day:2027-03-03:line:2", source: "The tour company's app" });
const dinner = line("dinner", "meal", "19:00", "Dinner together", 45, { sourceRef: "plan:day:2027-03-03:line:3", source: "The tour company's app" });
const out1 = line("out1", "checkout", null, "Check out · Small Hotel", 46, { forWhom: "Bo & Cy", sourceRef: "plan:stay:small:out" });
const out2 = line("out2", "checkout", null, "Check out · Small Hotel", 47, { forWhom: "Di", sourceRef: "plan:stay:small-di:out" });
/** the plan says the check-in comes before the 10:30 meeting: the plan tool numbered it just under the meeting */
const inBefore = line("in", "checkin", null, "Check in · Grand Hotel", 40, { source: "The tour company's itinerary", sourceRef: "plan:stay:grand:in" });
/** the same check-in as every plan day had it before: numbered after every timed line */
const inAfter = { ...inBefore, sortOrder: 48 };
const ids = (xs: { id: string }[]) => xs.map((x) => x.id);

describe("A. a check-in the plan puts before a timed line is drawn above it", () => {
  it("the day's order: the check-outs, the check-in, then the 10:30 meeting and the rest", () => {
    const day = [meeting, ride, lunch, dinner, out1, out2, inBefore];
    expect(ids(G.sortDay(day, "Asia/Ho_Chi_Minh", true))).toEqual(["out1", "out2", "in", "meet", "ride", "lunch", "dinner"]);
  });
  it("whatever order the server lists them in (the check-outs keep theirs)", () => {
    const day = [inBefore, out2, dinner, meeting, out1, lunch, ride];
    expect(ids(G.sortDay(day, "Asia/Ho_Chi_Minh", true))).toEqual(["out2", "out1", "in", "meet", "ride", "lunch", "dinner"]);
  });
  it("a check-in the plan numbers after every timed line keeps its old place (the day as before)", () => {
    const day = [meeting, ride, lunch, dinner, out1, out2, inAfter];
    expect(ids(G.sortDay(day, "Asia/Ho_Chi_Minh", true))).toEqual(["out1", "out2", "meet", "in", "ride", "lunch", "dinner"]);
  });
  it("a check-in that follows a landing is drawn once, after it (every row once)", () => {
    const land = line("land", "flight", "23:05", "Land at Made Up Airport · XY 1", 36, { forWhom: "Di", sourceRef: "plan:leg:x:land" });
    const tour = line("tour", "tour", "17:00", "Food tour", 35, { forWhom: "Bo & Cy", sourceRef: "plan:day:2027-03-03:line:1", source: "Her sheet" });
    const ci = line("ci", "checkin", null, "Check in · Small Hotel", 38, { forWhom: "Di", sourceRef: "plan:stay:small-di:in" });
    expect(ids(G.sortDay([tour, land, ci], "Asia/Ho_Chi_Minh", true))).toEqual(["tour", "land", "ci"]);
  });
  it("checkinBefore names the line the plan puts it before, and nothing for any other row", () => {
    const day = [meeting, ride, lunch, dinner, out1, out2, inBefore];
    expect(G.checkinBefore?.(inBefore, day)?.id).toBe("meet");
    expect(G.checkinBefore?.(inAfter, [meeting, ride, inAfter])).toBeNull();
    expect(G.checkinBefore?.(out1, day)).toBeNull();
    expect(G.checkinBefore?.({ ...inBefore, time: "14:00" }, day)).toBeNull();
    // (a check-in of a sheet trip, or one with no order, is never moved)
    expect(G.checkinBefore?.({ ...inBefore, sourceRef: null }, day)).toBeNull();
    expect(G.checkinBefore?.({ ...inBefore, sortOrder: undefined }, day)).toBeNull();
  });
  it("a sheet trip's day is untouched: its order does not read the plan's numbers", () => {
    expect(ids(G.sortDay([meeting, ride, inBefore], "Asia/Ho_Chi_Minh", false))).toEqual(ids(G.sortDay([meeting, ride, inAfter], "Asia/Ho_Chi_Minh", false)));
  });
  it("tomorrow's one-line row on Home: the check-in stands above its first line, and \"and N more\" counts one fewer", () => {
    const src = read("components/TripGlance.tsx");
    expect(src).toContain("const tomorrowBefore: FirstLine | null = ");
    expect(src).toMatch(/return \{ label: tomorrowLabel\(tomorrow\), line, before: tomorrowBefore, more: Math\.max\(0, more - \(tomorrowBefore \? 1 : 0\)\)/);
    expect(read("components/HomeFirst.tsx")).toContain("{tomorrow.before && <li data-tomorrow-before><LineRow l={tomorrow.before} open={tomorrow.open} /></li>}");
  });
  it("Home's card: such a check-in stands with the check-outs, above the Next line, and the row for tonight does not take it", () => {
    const src = read("components/TripGlance.tsx");
    expect(src).toContain("const beforeNext: Row[] = ");
    expect(src).toMatch(/const outs: Row\[\] = \[[^\n]*beforeNext/);
    expect(src).toContain("!(one && checkinAt(dayWithPlanAll.find((i) => i.id === l.key) || { kind: \"\", title: \"\" }, one.name) && !beforeNext.some((b) => b.key === l.key))");
  });
});

describe("B. another person's check-in or check-out reads as a statement", () => {
  const l = (title: string) => ({ key: "k", time: null, title, place: null, mine: true });
  it("one person: checks in, checks out", () => {
    expect(H.othersRow(l("Check in · Small Hotel"), "Bo").title).toBe("Bo checks in · Small Hotel");
    expect(H.othersRow(l("Check out · Small Hotel"), "Bo").title).toBe("Bo checks out · Small Hotel");
  });
  it("two or more: check in, check out", () => {
    expect(H.othersRow(l("Check in · Small Hotel"), "Bo & Cy").title).toBe("Bo & Cy check in · Small Hotel");
    expect(H.othersRow(l("Check out · Small Hotel"), "Bo, Cy, Di & Ed").title).toBe("Bo, Cy, Di & Ed check out · Small Hotel");
    expect(H.othersRow(l("Check in · Small Hotel"), "Bo and Cy").title).toBe("Bo and Cy check in · Small Hotel");
  });
  it("any other line is as it was", () => {
    expect(H.othersRow(l("Cooking class"), "Bo").title).toBe("Bo · Cooking class");
    expect(H.othersRow(l("Bo lands at Hanoi"), "Bo").title).toBe("Bo lands at Hanoi");
  });
});

describe("C. one own line left today: the plan's note under it", () => {
  const dinnerLine = { kind: "meal", detail: "Sign \"Backroads\" on the bill: dinner is on them tonight.", sourceRef: "plan:day:2027-03-04:line:5" };
  it("a line of the plan's day with a note: its note (the first paragraph)", () => {
    expect(H.onlyLineNote?.(dinnerLine)).toBe("Sign \"Backroads\" on the bill: dinner is on them tonight.");
    expect(H.onlyLineNote?.({ ...dinnerLine, detail: "Keep what you need in your carry-on.\nYour checked bag is out of reach." })).toBe("Keep what you need in your carry-on.");
    expect(H.onlyLineNote?.({ ...dinnerLine, sourceRef: "plan:day:2027-03-04:need:1", kind: "meeting" })).toBe("Sign \"Backroads\" on the bill: dinner is on them tonight.");
  });
  it("no note, a hotel row, a flight or a train, a to-do, or a row not from the plan's day: nothing", () => {
    // (the words in brackets her line ended with are her short names for families: never on Home)
    expect(H.onlyLineNote?.({ ...dinnerLine, detail: "(ABC & DEF)" })).toBeNull();
    expect(H.onlyLineNote?.({ ...dinnerLine, detail: "(ABC & DEF)\nMeet at the north gate." })).toBe("Meet at the north gate.");
    expect(H.onlyLineNote?.({ ...dinnerLine, detail: null })).toBeNull();
    expect(H.onlyLineNote?.({ ...dinnerLine, detail: "  " })).toBeNull();
    for (const kind of ["checkin", "checkout", "flight", "train", "deadline"]) expect(H.onlyLineNote?.({ ...dinnerLine, kind })).toBeNull();
    expect(H.onlyLineNote?.({ ...dinnerLine, sourceRef: "plan:stay:grand:in" })).toBeNull();
    expect(H.onlyLineNote?.({ ...dinnerLine, sourceRef: null })).toBeNull();
  });
  it("Home gives it only when exactly one own line is left, and draws it at most three lines", () => {
    const src = read("components/TripGlance.tsx");
    expect(src).toMatch(/const soleOwn = [^\n]*\.filter\(\(l\) => l\.mine\)/);
    expect(src).toContain("onlyLineNote(");
    const home = read("components/HomeFirst.tsx");
    expect(home).toMatch(/data-line-note[^>]*line-clamp-3|line-clamp-3[^>]*data-line-note/);
    expect(home).not.toContain("line-clamp-2");
  });
});

describe("D. Scout's first-open welcome says each thing once", () => {
  it("with the questions drawn under it, the opening ends at \"…online.\"; without them, it keeps its invitation", () => {
    expect(W.openingEnd?.(true)).toBe(".");
    expect(W.openingEnd?.(false)).toBe(". Ask me anything about the trip.");
  });
  it("the panel's opening sentence takes its end from whether the questions are drawn", () => {
    const src = read("components/ChatBubble.tsx");
    expect(src).toContain("look things up online</>}{openingEnd(questionsDrawn)}</p>");
    expect(src).toMatch(/const questionsDrawn = planHere && !typing && chipsFit > 0/);
    // (the returning person's one sentence is as it was)
    expect(src).toContain("<p data-scout-opening>Ask me anything about the trip.</p>");
  });
});

describe("E. the how-to line's short form", () => {
  it("the short line's words", () => {
    expect(W.SHORT_CAMERA_WORDS).toBe("Tap the camera to show me a menu or a sign.");
  });
  it("the whole line when it fits; else the short one when it fits; else nothing; a computer has no short form", () => {
    expect(W.howToForm?.({ fullFits: true, shortFits: true, computer: false })).toBe("full");
    expect(W.howToForm?.({ fullFits: false, shortFits: true, computer: false })).toBe("short");
    expect(W.howToForm?.({ fullFits: false, shortFits: false, computer: false })).toBe("none");
    expect(W.howToForm?.({ fullFits: false, shortFits: true, computer: true })).toBe("none");
    expect(W.howToForm?.({ fullFits: true, shortFits: false, computer: true })).toBe("full");
  });
  it("once smaller in an opening, never larger again until the panel opens again", () => {
    expect(W.howToCapped?.("short", "full")).toBe("short");
    expect(W.howToCapped?.("none", "short")).toBe("none");
    expect(W.howToCapped?.("full", "short")).toBe("short");
    expect(W.howToCapped?.(null, "full")).toBe("full");
  });
  it("the panel draws one of the two lines, each whole or absent", () => {
    const src = read("components/ChatBubble.tsx");
    expect(src).toContain("data-scout-howto-short");
    expect(src).toContain("{SHORT_CAMERA_WORDS}");
  });
});

describe("F. the \"Tell Ken\" card is whole when it first appears", () => {
  it("the conversation goes to its end when the card first shows in an opening", () => {
    const src = read("components/ChatBubble.tsx");
    expect(src).toContain("const tellKenWas = useRef(false)");
    expect(src).toMatch(/if \(tellKenVisible && !tellKenWas\.current\)[^\n]*scrollHeight/);
  });
});

describe("G. a plan someone else added says who it is for, or is not drawn as the reader's", () => {
  it("whose it is: the one who added it, a plan whose words name the reader or everyone", () => {
    expect(A.choiceIsFor?.({ addedBy: "Bo", text: "Coffee at a cafe" }, "Bo")).toBe(true);
    expect(A.choiceIsFor?.({ addedBy: "Cy", text: "Coffee at a cafe" }, "Bo")).toBe(false);
    expect(A.choiceIsFor?.({ addedBy: "Cy", text: "Bo and Cy: coffee at a cafe" }, "Bo")).toBe(true);
    expect(A.choiceIsFor?.({ addedBy: "Cy", text: "Coffee at a cafe, everyone welcome" }, "Bo")).toBe(true);
    expect(A.choiceIsFor?.({ addedBy: "Cy", text: "Boat ride" }, "Bo")).toBe(false);
  });
  // (Batch 254 round two, Dec 27 2026: a plan anyone adds is everyone's, in each person's own day with "Added by Cy · come
  // along if you like" under it, never under "The others today": b254-round-two-phone)
  it("Home draws another's plan in the reader's day, with who added it", () => {
    const src = read("components/TripGlance.tsx");
    expect(src).toContain("const todayChoices = allTodayChoices;");
    expect(src).not.toMatch(/theirChoices/);
    expect(read("lib/homeFirst.ts")).toMatch(/added: l\.added \?\? null/);
  });
});

describe("H. the others' city from the plan says it is the plan's", () => {
  it("\"the plan has the others in <city>\"", () => {
    const src = read("components/TripGlance.tsx");
    expect(src).toContain("`the plan has the others in ${");
    expect(src).not.toMatch(/return `the others are in \$\{to \|\| countryOn/);
  });
});
