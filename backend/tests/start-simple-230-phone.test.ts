/**
 * Batch 230, the second judge's findings (behind the start-simple switch). From the lead's sentences:
 * - Nothing floats over content: the welcome card, a WanderMint and the tour offer sit in the page's flow.
 * - Convert and Phrases join the bar on the person's first day abroad, not before.
 * - After a note is saved, its words are in sight where the person is. No "Show the saved words".
 * - A person's own lines come before other people's on their day page.
 * - "Recent activity" shows its line once.
 * - One name per thing: "What changed"; "Phrases" on the sheet as on the bar; whose-it-is said one way on
 *   Home and the day page; the tour's step 2 names the button by its words; plain words for "+ Add entry" and
 *   "Edit/Reorder"; the forecast line gives no brand name and no stale time.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const S = await import("../../frontend/src/lib/firstSteps.ts");
const B = await import("../../frontend/src/lib/barFor.ts");
const F = "../frontend/src";
const src = (p: string) => fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8");

describe("A WanderMint does not use up a visit's one offer; the phrases tip comes by the third visit abroad (S5)", () => {
  it("a tip that is due comes before the day's mint, even on a visit handed to the mint", () => {
    expect(S.mintGivesWay({ tourOwed: false, nudgeDue: false, tipDue: true, mintsVisit: true })).toBe(true);
    expect(S.mintGivesWay({ tourOwed: false, nudgeDue: true, tipDue: false, mintsVisit: true })).toBe(false);
  });
  it("the tip takes a visit the mint holds; Scout's ask keeps its own, one card at a time", () => {
    const t = src("components/ScoutTip.tsx");
    expect(t).toMatch(/const NOT_AN_OFFER = \["egg"\]/);
    expect(t).toContain(`[data-floating-ask]:not([data-floating-ask='egg'])"`);
    expect(t).toMatch(/if \(held && NOT_AN_OFFER\.includes\(held\)\) passVisitAsk\(held, "tip"\);/);
  });
});

describe("Convert and Phrases join the bar on the person's first day abroad, not before", () => {
  const traveler = { planner: false, following: null, hasNote: false };
  const days = { first: "2026-12-21", last: "2027-01-01" };
  it("not the day before", () => {
    expect(B.barOnFirstDay(traveler, {}, "2026-12-20", days)).toEqual(["home", "today", "scout"]);
  });
  it("on the first day, and until the trip ends", () => {
    expect(B.barOnFirstDay(traveler, {}, "2026-12-21", days)).toEqual(["home", "today", "scout", "convert", "phrases"]);
    expect(B.barOnFirstDay(traveler, {}, "2027-01-01", days)).toEqual(["home", "today", "scout", "convert", "phrases"]);
  });
});

describe("nothing floats over content", () => {
  it("the tour's offer is in the page's flow under the switch", () => {
    const w = src("components/WelcomeOnce.tsx");
    expect(w).toMatch(/data-floating-ask="tour"\s+className=\{START_SIMPLE \? "mb-3" :/);
    expect(w).toMatch(/data-floating-ask="tour-resume" className="mb-3"/);
  });
  // (Batch 232 moved the spot: the visit's one offer sits under Scout's card, which sits under today's card; the
  // spot is components/HomeFirst OfferSpot, data-ask-slot)
  it("Scout's tip is in the page's flow, in Home's one spot for the visit's offer, under Scout's card", () => {
    expect(src("components/ScoutTip.tsx")).toMatch(/data-floating-ask="tip" data-scout-tip=\{shown\.key\} className="mb-3"/);
    // (Batch 236 B: Scout's one card is at the top, above today's card; the offer's spot follows today's card at once)
    expect(src("pages/TripOverview.tsx")).toMatch(/<ScoutUnit tripId=\{trip!\.id\} \/>[\s\S]{0,200}<TripGlance [^\n]*\/>\n[\s\S]{0,1200}\{simple && <OfferSpot tripId=\{trip!\.id\}>[\s\S]{0,1600}<\/OfferSpot>\}/);
    // (Batch 236 round two, the lead's ruling after reader 236-A 12: the new Home's offer spot draws no Scout tip: Scout's one card is at its top)
    expect(src("pages/TripOverview.tsx")).not.toContain("<ScoutTip");
    expect(src("pages/TripOverview.tsx")).not.toMatch(/<ScoutAsk tripId/);
    expect(src("components/HomeFirst.tsx")).toMatch(/return <div data-ask-slot>\{children\}<\/div>;/);
  });
  // (Batch 232 took this back: Ken, Dec 19 2026, on WanderMints, "their original concept as a quick Easter egg you can
  // enjoy and ignore. actually taking a permanent screen real estate is insane.")
  it("a WanderMint floats again, as with the switch off; no slot in Home's flow", () => {
    const e = src("components/EggCard.tsx");
    expect(e).toMatch(/const flow: boolean = false;/);
    expect(e).not.toMatch(/createPortal\(<EggCard \/>, slot\)/);
    expect(src("App.tsx")).toMatch(/\n\s+<EggCard \/>\n/);
    expect(src("pages/TripOverview.tsx")).not.toMatch(/data-mint-slot/);
  });
});

describe("a saved note's words are in sight", () => {
  it("no \"Show the saved words\" under the switch", () => {
    const n = src("pages/NotesPage.tsx");
    expect(n).toMatch(/\{START_SIMPLE \? null : <button onClick=\{\(\) => setShowSaved/);
    expect(n).toMatch(/\{\(START_SIMPLE \|\| showSaved\) && <p className/);
  });
});

describe("a person's own lines come first on their day page", () => {
  it("the others' lines fold under one row, after the person's own", () => {
    expect(S.othersDayWords("today", 6)).toBe("What the others do today (6)");
    expect(S.othersDayWords("this day", 1)).toBe("What the others do this day (1)");
  });
});

describe("one name per thing", () => {
  it("\"What changed\" for History and Recent activity", () => {
    const h = src("components/HomeLinks.tsx");
    // (Batch 236 A: one row of that name on the new Home's list, a planner's too, where "Recent activity" was)
    expect(h).toMatch(/if \(k === "history"\) return \{ key: "history", title: "What changed",/);
    expect(h).not.toMatch(/title: [^,]*"Recent activity"/);
    expect(src("pages/TripOverview.tsx")).toMatch(/\{START_SIMPLE \? "What changed" : "History"\}/);
    expect(src("pages/HistoryPage.tsx")).toMatch(/START_SIMPLE \? "What changed" : "What's changed in Wander"/);
  });
  it("\"Recent activity\" shows its line once: under the planner's one \"What changed\" row, the newest line", () => {
    // (Batch 236 A: the row opens What changed, so there is no list opened in place to say the line a second time)
    // (Batch 241 E3: everyone's row, not a planner's only)
    expect(src("components/HomeLinks.tsx")).toMatch(/START_SIMPLE && feed\[0\] \? oneLine\(activityWords\(feed\[0\]\)\)/);
    expect(src("components/HomeLinks.tsx")).not.toMatch(/ActivityFeed tripId=\{props\.tripId\} inPlace/);
  });
  it("Phrases, on the sheet as on the bar; Edit, the iPhone's own word", () => {
    const p = src("components/PhraseCard.tsx");
    expect(p).toMatch(/\{START_SIMPLE \? "Phrases" : "Quick Phrases"\}/);
    expect(p).toMatch(/START_SIMPLE \? "Edit" : "Edit\/Reorder"/);
  });
  it("Budget's button says what it adds", () => {
    expect(src("pages/FamilyBudget.tsx")).toMatch(/\{START_SIMPLE \? "\+ Add a payment" : "\+ Add entry"\}/);
  });
  it("the tour's step 2 names the Next button by its words, not its colour", () => {
    for (const st of ["before", "during"] as const) {
      const w = S.tourWords(st).today;
      expect(w).not.toMatch(/maroon/i);
      expect(w).toMatch(/the “Next” button just above the bar/);
    }
  });
  it("the forecast line gives no brand name and no stale time", () => {
    const d = src("components/DayForecast.tsx");
    expect(d).toMatch(/START_SIMPLE \? \(Date\.now\(\) - new Date\(f\.at\)\.getTime\(\) > STALE_MS \? <span[^>]*>Forecast from \{fetched\}<\/span> : null\) : <span[^>]*>Open-Meteo, \{fetched\}<\/span>/);
  });
  it("whose it is, one way: Home names them once, as the day page's line does", () => {
    expect(src("components/TripGlance.tsx")).toMatch(/\{START_SIMPLE && !followingNow\(\) \? other && !landingTitle\(i, me, itemTitle\(i, stays, date\)\)\.startsWith\(other\) && <span[^>]*>For \{other\}<\/span>\n\s*: other && <span/);
  });
  it("with the others' lines folded, whose it is is decided from the person's own; each of the others' says whose", async () => {
    const D = await import("../../frontend/src/lib/daySimple.ts");
    const kl = { forWhom: "Ken & Larisa", mine: true };
    const julie = { forWhom: "Julie", mine: false };
    expect(D.closedWhoseShowsMine([kl, kl, kl, julie], false, true)).toBe(false);
    expect(D.closedWhoseShowsMine([kl, kl, kl, julie], false, false)).toBe(true);
    expect(D.closedWhoseShowsMine([kl, { forWhom: "Everyone", mine: true }, julie], false, true)).toBe(true);
    expect(src("pages/DayPage.tsx")).toContain("value={whoseShows || (!!v.plan && !fromHome && !isFor(i, me))}");
  });
  it("the mint looks again when something is marked used (a tip it gave way to may no longer be due)", () => {
    const e = src("components/EggCard.tsx");
    expect(e).toMatch(/START_SIMPLE && useEffect\(\(\) => \{\n\s*const again = \(\) => \{ if \(flow && path\.current === "\/"\) look\(\); \};\n\s*window\.addEventListener\(USED_CHANGED, again\);/);
  });
  it("someone following from home keeps every name, on Home and on the day page", () => {
    // (Batch 232r PART TWO: the names go through whoShown, which says "Everyone" for every person on the trip that day,
    // never for someone following from home: they keep every name, as this test has always asked)
    // (after reader 20 a "(Join CODE?)" line's own row comes first, joinRow, which also never says "you" from home)
    expect(src("pages/DayPage.tsx")).toContain("whoseShows && (fromHome || !lineTitle.startsWith(String(i.forWhom))) && (joinRow ?? closedWhose(whoShown, isFor(i, me), fromHome))");
    expect(src("pages/DayPage.tsx")).toContain("const joinRow = joinAt ? joinWhose(joinAt, fromHome ? null : me) : null;");
    expect(src("pages/DayPage.tsx")).toContain("const whoShown = fromHome ? i.forWhom : everyoneWho(");
  });
});
