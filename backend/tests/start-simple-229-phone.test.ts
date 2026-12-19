/**
 * Batch 229, a new person's first visits (behind the start-simple switch). Ken (Dec 19 2026): "Make sure it can orient a
 * new user to capabilities and guide early use." From the first judge's findings and the lead's sentences:
 * - A person who joins during the trip is offered the tour on their FIRST visit, in words true for someone already
 *   travelling (never "before the trip" once the trip has begun for them).
 * - A tour left midway is offered again where it stopped, once.
 * - One offer a visit: the tour, then Scout's notification ask, then tips, in that order across visits. A new person's
 *   first three visits reach the phrases tip.
 * - A person whose hotel the plan does not name: Home and the day page say the same true thing, once.
 */
import { describe, it, expect } from "vitest";

const S = await import("../../frontend/src/lib/firstSteps.ts");
const T = await import("../../frontend/src/lib/scoutTips.ts");

describe("the tour comes first", () => {
  it("is owed until its offer has been made once, or answered anywhere", () => {
    expect(S.tourOwed(null)).toBe(true);
    expect(S.tourOwed({ offers: 0 })).toBe(true);
    expect(S.tourOwed({ offers: 1, lastAt: "2026-12-21T13:00:00Z" })).toBe(false);
    expect(S.tourOwed({ offers: 0, status: "declined" })).toBe(false);
  });
  it("Scout's ask waits while the tour is owed", () => {
    expect(S.nudgeMayShow({ canOffer: true, tourOwed: true, shownOn: null, today: "2026-12-21", heldByIt: false })).toBe(false);
    expect(S.nudgeMayShow({ canOffer: true, tourOwed: false, shownOn: null, today: "2026-12-21", heldByIt: false })).toBe(true);
  });
  it("the mint waits while the tour is owed, even on a visit handed to it", () => {
    expect(S.mintGivesWay({ tourOwed: true, nudgeDue: false, tipDue: false, mintsVisit: true })).toBe(true);
  });
});

describe("the tour's words are true for where the person is", () => {
  it("during their own days, never 'before the trip'", () => {
    const w = S.tourWords(S.stageOf("2026-12-22", "2026-12-21"));
    expect(w.home).not.toMatch(/before the trip|until your trip begins/i);
    expect(w.today).not.toMatch(/before the trip|until your trip begins|first day/i);
    expect(w.home).toMatch(/^Home opens on today/);
  });
  it("on their first day it is already 'during'", () => {
    expect(S.stageOf("2026-12-21", "2026-12-21")).toBe("during");
  });
  it("before their own days, Home opens on their first day", () => {
    const w = S.tourWords(S.stageOf("2026-12-19", "2026-12-21"));
    expect(w.home).toMatch(/Until your trip begins, Home opens on your first day/);
  });
});

describe("a tour left midway", () => {
  const s = { who: "c1", step: 3, of: 7, tab: "Scout" };
  it("says where it stopped, in plain words", () => {
    expect(S.resumeWords(s)).toBe("You stopped the quick look at the buttons on step 4 of 7, Scout. Want to pick up there?");
  });
  it("picks up at the same button, or the same step when that button has left the bar", () => {
    expect(S.resumeAt(s, ["Home", "Today", "Notes", "Scout", "Budget", "More"])).toBe(3);
    expect(S.resumeAt(s, ["Home", "Today", "Scout", "More"])).toBe(2);
    expect(S.resumeAt({ ...s, tab: "Convert", step: 5 }, ["Home", "Today", "Scout", "More"])).toBe(3);
  });
});

describe("one offer a visit, in order: the tour, Scout's ask, then a tip", () => {
  it("Scout's ask left unanswered stays for its visit, and is not back until the next day", () => {
    const base = { canOffer: true, tourOwed: false, today: "2026-12-22" };
    expect(S.nudgeMayShow({ ...base, shownOn: "2026-12-22", heldByIt: true })).toBe(true); // the same visit, reloaded
    expect(S.nudgeMayShow({ ...base, shownOn: "2026-12-22", heldByIt: false })).toBe(false); // a later visit that day
    expect(S.nudgeMayShow({ ...base, shownOn: "2026-12-21", heldByIt: false })).toBe(true); // the next day
  });
  it("the mint gives way to Scout's ask or a tip on a visit that is theirs, and follows their answer", () => {
    expect(S.mintGivesWay({ tourOwed: false, nudgeDue: true, tipDue: false, mintsVisit: false })).toBe(true);
    expect(S.mintGivesWay({ tourOwed: false, nudgeDue: false, tipDue: true, mintsVisit: false })).toBe(true);
    expect(S.mintGivesWay({ tourOwed: false, nudgeDue: true, tipDue: false, mintsVisit: true })).toBe(false);
    // (a tip that is due comes first even then: Batch 230, start-simple-230-phone.test.ts)
    expect(S.mintGivesWay({ tourOwed: false, nudgeDue: true, tipDue: true, mintsVisit: true })).toBe(true);
    expect(S.mintGivesWay({ tourOwed: false, nudgeDue: false, tipDue: false, mintsVisit: false })).toBe(false);
  });

  // The first judge's new person: her own days from Mon Dec 21, opening Wander at noon, 12:30 and 5 PM on Tue Dec 22
  // (her second day), answering nothing.
  it("a new person's first three visits reach the phrases tip", () => {
    let tour: { offers: number; lastAt?: string } | null = null;
    let nudgeShownOn: string | null = null;
    const used: Record<string, any> = {};
    const day = { n: 2, date: "2026-12-22", landsAt: null, currency: "Vietnamese dong", language: "Vietnamese" };
    const seen: string[] = [];
    for (const now of [12 * 60, 12 * 60 + 30, 17 * 60]) {
      const owed = S.tourOwed(tour);
      // the visit's one offer, in the order the cards ask for it
      if (owed) { tour = { offers: 1, lastAt: "x" }; seen.push("tour"); continue; }
      if (S.nudgeMayShow({ canOffer: true, tourOwed: owed, shownOn: nudgeShownOn, today: day.date, heldByIt: false })) {
        nudgeShownOn = day.date; seen.push("nudge"); continue;
      }
      const tip = T.tipDue({ askedScout: false }, used, now, day);
      if (tip) { used.tip = { ...(used.tip || {}), [tip.key]: day.date }; seen.push(`tip:${tip.key}`); continue; }
      seen.push("none");
    }
    expect(seen).toEqual(["tour", "nudge", "tip:phrases"]);
  });
});

describe("no hotel of your own that night", () => {
  it("Home and the day page say the same thing", () => {
    expect(S.HOME_NO_HOTEL).toBe("The plan doesn't name your hotel yet.");
    expect(S.noOwnHotelWords("tonight", null)).toBe("The plan doesn't name your hotel for tonight yet.");
    expect(S.noOwnHotelWords("that night", { name: "Hotel Lotus Garden", from: "Fri, Dec 25" }))
      .toBe("The plan doesn't name your hotel for that night yet. Your next hotel in it is Hotel Lotus Garden, from Fri, Dec 25.");
  });
  it("the others' hotels fold under one row", () => {
    expect(S.othersNightWords("tonight")).toBe("Where the others sleep tonight");
  });
});
