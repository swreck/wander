/**
 * Batch 232: a traveler's first screen of Home, behind the start-simple switch (lib/homeFirst, components/HomeFirst).
 * From the plan's words: a greeting by the phone's clock; on the first two visits one line under it; today's card with
 * the weather where the person sleeps, up to two of the person's own lines still ahead, never a line only for others,
 * one row for the others' plans; Scout's card with three questions by the trip's clock; nothing offered on a first visit
 * and one offer a visit after; a WanderMint that waits for the third visit and floats again.
 * Names are Ken, Larisa, Andy, Julie or made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8");

const line = (key: string, mine: boolean, time: string | null = null, place: string | null = null) => ({ key, time, title: `Line ${key}`, place, mine });

describe("The greeting, by the phone's own clock", () => {
  it("morning from 5:00 to 11:59 AM", () => {
    expect(H.greetingWords("Andy", 5)).toBe("Good morning, Andy.");
    expect(H.greetingWords("Andy", 11)).toBe("Good morning, Andy.");
  });
  it("afternoon from noon to 4:59 PM: the noon edge", () => {
    expect(H.greetingWords("Julie", 12)).toBe("Good afternoon, Julie.");
    expect(H.greetingWords("Julie", 16)).toBe("Good afternoon, Julie.");
  });
  it("evening from 5:00 PM to 4:59 AM: the midnight edge", () => {
    expect(H.greetingWords("Ken", 17)).toBe("Good evening, Ken.");
    expect(H.greetingWords("Ken", 23)).toBe("Good evening, Ken.");
    expect(H.greetingWords("Ken", 0)).toBe("Good evening, Ken.");
    expect(H.greetingWords("Ken", 4)).toBe("Good evening, Ken.");
  });
  it("no name: the greeting alone", () => {
    expect(H.greetingWords(null, 9)).toBe("Good morning.");
  });
});

describe("The first two visits", () => {
  it("the line under the greeting shows on visits one and two, and is gone from the third", () => {
    expect(H.HOME_INTRO).toBe("This is your trip, day by day. Ask Scout anything about it.");
    expect(H.introShows(1)).toBe(true);
    expect(H.introShows(2)).toBe(true);
    expect(H.introShows(3)).toBe(false);
  });
  it("a visit is Home seen again after 20 minutes away; within them it is the same visit", () => {
    const t0 = Date.parse("2026-12-21T05:00:00Z");
    const v1 = H.nextVisit(null, t0);
    expect(v1.n).toBe(1);
    expect(H.nextVisit(v1, t0 + 5 * 60_000).n).toBe(1);
    const still = H.nextVisit(H.nextVisit(v1, t0 + 15 * 60_000), t0 + 30 * 60_000);
    expect(still.n).toBe(1);
    expect(H.nextVisit(v1, t0 + 25 * 60_000).n).toBe(2);
  });
  it("a clock set back counts a new visit rather than holding the old one forever", () => {
    const v = { n: 2, last: Date.parse("2026-12-22T05:00:00Z") };
    expect(H.nextVisit(v, Date.parse("2026-12-21T05:00:00Z")).n).toBe(3);
  });
});

describe("Today's weather in the card", () => {
  it("a 0% chance: no rain forecast", () => {
    expect(H.weatherWords({ lo: 49, hi: 62, rain: 0, inches: 0 })).toBe("49–62°F · no rain forecast");
  });
  // (Batch 232f: the amount as production writes it, in brackets after the chance, lib/forecastWords rainInches)
  it("a chance with an amount", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 9: a rain amount reads "rain 0.22 in": its leading zero and its unit word)
    expect(H.weatherWords({ lo: 71, hi: 75, rain: 60, inches: 0.3 })).toBe("71–75°F · rain 0.30\u00a0in, 60% chance");
  });
  it("a chance with no amount: the chance alone; an amount that rounds to nothing, as production says it", () => {
    expect(H.weatherWords({ lo: 71, hi: 75, rain: 20, inches: null })).toBe("71–75°F · rain 20%");
    expect(H.weatherWords({ lo: 71, hi: 75, rain: 20, inches: 0 })).toBe("71–75°F · rain under 0.01\u00a0in, 20% chance");
  });
  it("no forecast: no line; a forecast with no chance given: the range alone", () => {
    expect(H.weatherWords(null)).toBeNull();
    expect(H.weatherWords({ lo: 60, hi: 70, rain: null })).toBe("60–70°F");
  });
});

describe("Next for you: the person's own lines only", () => {
  it("a line for others never counts, and never fills a place", () => {
    const r = H.nextForYou([line("a", false, "9:00 AM"), line("b", true, "10:00 AM"), line("c", false), line("d", true, "6:00 PM")], 2);
    expect(r.lines.map((l: { key: string }) => l.key)).toEqual(["b", "d"]);
    expect(r.empty).toBeNull();
  });
  it("three lines at most (Batch 232g; it was two)", () => {
    const r = H.nextForYou([line("a", true, "9:00 AM"), line("b", true), line("c", true, "1:00 PM"), line("d", true, "3:00 PM")], 4);
    expect(r.lines).toHaveLength(3);
  });
  it("an all-day or untimed line of their own counts, with no time", () => {
    const r = H.nextForYou([line("free", true, null)], 1);
    expect(r.lines[0]).toMatchObject({ key: "free", time: null });
  });
  it("none of their own today", () => {
    expect(H.nextForYou([line("a", false, "9:00 AM")], 0)).toEqual({ lines: [], empty: "Nothing on the plan for you today." });
    expect(H.nextForYou([], 0).empty).toBe("Nothing on the plan for you today.");
  });
  it("all of theirs past", () => {
    expect(H.nextForYou([line("a", false, "9:00 PM")], 3).empty).toBe("Nothing more on the plan for you today.");
  });
  it("the next later day of their own, and its first line of theirs", () => {
    const days = [
      { date: "2026-12-22", lines: [line("x", false, "8:00 AM")] },
      { date: "2026-12-24", lines: [line("y", false, "9:00 AM"), line("z", true, "6:00 PM")] },
      { date: "2026-12-25", lines: [line("w", true, "7:00 AM")] },
    ];
    const later = H.firstLaterDay(days, "2026-12-21", "2027-01-01");
    expect(later?.date).toBe("2026-12-24");
    expect(H.laterWords(later!.date, { ...later!.line, title: "Welcome dinner" })).toBe("Next for you: Thu, Dec 24 · 6:00 PM · Welcome dinner ›");
    expect(H.laterWords("2026-12-25", { ...line("w", true), title: "Free day" })).toBe("Next for you: Fri, Dec 25 · Free day ›");
  });
  it("the trip's last day: no later day to point to", () => {
    expect(H.firstLaterDay([{ date: "2027-01-02", lines: [line("a", true)] }], "2027-01-01", "2027-01-01")).toBeNull();
  });
});

describe("The others' row", () => {
  it("in the day page's own words and count; none when nobody else has a line", () => {
    expect(H.othersRowWords(2)).toBe("What the others do today (2) ›");
    expect(H.othersRowWords(0)).toBeNull();
  });
});

describe("Scout's three questions, by the trip's clock", () => {
  it("until 5:00 PM", () => {
    // (Batch 236 B: four by day, "Where is everyone right now?" second)
    expect(H.scoutQuestions(16 * 60 + 59, false)).toEqual(["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?", "What are we doing tomorrow?"]);
  });
  it("from 5:00 PM: the edge", () => {
    expect(H.scoutQuestions(17 * 60, false)).toEqual(["What are we doing tomorrow?", "What time do we start tomorrow?", "What should I wear tomorrow?"]);
  });
  it("the last day abroad: the questions about tomorrow are left out", () => {
    expect(H.scoutQuestions(10 * 60, true)).toEqual(["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?"]);
    expect(H.scoutQuestions(18 * 60, true).some((q: string) => /tomorrow/.test(q))).toBe(false);
  });
  it("the card's words", () => {
    // (Batch 236 B: one card, its first line "Ask Scout anything about the trip", its questions under it; no heading)
    expect(H.ASK_SCOUT_ROW).toBe("Ask Scout anything about the trip");
    expect(H.TRY_ASKING_SCOUT).toBeUndefined();
    expect(H.DRIVER_BUTTON).toBe("Show a driver the address");
  });
});

describe("One offer a visit, none on the first; the WanderMint waits for the third visit", () => {
  it("offers from the second visit", () => {
    expect(H.offersMayShow(1)).toBe(false);
    expect(H.offersMayShow(2)).toBe(true);
  });
  it("a WanderMint from the third visit", () => {
    expect(H.mintMayShow(1)).toBe(false);
    expect(H.mintMayShow(2)).toBe(false);
    expect(H.mintMayShow(3)).toBe(true);
  });
  it("Home draws every offer in one spot under Scout's card, and only from the second visit", () => {
    const t = src("pages/TripOverview.tsx");
    const at = (s: string) => t.indexOf(s);
    // (Batch 236 B: Scout's one card is above today's card; the offer's spot is under today's card)
    expect(at("<ScoutUnit tripId")).toBeGreaterThan(0);
    expect(at("<ScoutUnit tripId")).toBeLessThan(at("<TripGlance tripId={trip.id} simple={simple} />"));
    expect(at("<OfferSpot")).toBeGreaterThan(at("<TripGlance tripId={trip.id} simple={simple} />"));
    const spot = t.slice(at("<OfferSpot"), at("</OfferSpot>"));
    for (const c of ["<WelcomeOnce", "<FaceIdSetup", "<EveningNudgeOffer", "<EveningQuestion"]) expect(spot).toContain(c);
    // (Batch 236 round two, the lead's ruling after reader 236-A 12: no Scout tip in the spot; Scout's one card is at the top)
    expect(spot).not.toContain("<ScoutTip");
    expect(src("components/HomeFirst.tsx")).toMatch(/offersMayShow\(visit\)/);
  });
  it("the WanderMint floats again and waits for a person's third visit to Home", () => {
    const e = src("components/EggCard.tsx");
    expect(e).toMatch(/mintMayShow\(homeVisitsSeen\(/);
    expect(src("App.tsx")).not.toMatch(/MintPlace/);
  });
  it("the tour's offer, under the switch, has no 'Hi' line of its own (the greeting says it)", () => {
    expect(src("components/WelcomeOnce.tsx")).toMatch(/START_SIMPLE \? null : <p className="text-base text-\[#3a3128\]">Hi \{me\}\.<\/p>/);
  });
});

describe("Chaos", () => {
  it("an empty plan: nothing of their own, no later day, no others' row", () => {
    expect(H.nextForYou([], 0)).toEqual({ lines: [], empty: H.NOTHING_TODAY });
    expect(H.firstLaterDay([], "2026-12-21", "2027-01-01")).toBeNull();
    expect(H.othersRowWords(0)).toBeNull();
  });
  it("a person with no days on the trip: no later day falls inside their days", () => {
    expect(H.firstLaterDay([{ date: "2026-12-24", lines: [line("a", true)] }], "2026-12-21", "")).toBeNull();
  });
  it("a deleted line's id in the address: the day opens at its top", () => {
    expect(H.lineHref("2026-12-22", "gone", ["a", "b"])).toBe("/day/2026-12-22");
    expect(H.lineHref("2026-12-22", "a", ["a", "b"])).toBe("/day/2026-12-22#item-a");
    expect(H.lineHref("2026-12-22", null, [])).toBe("/day/2026-12-22");
  });
  it("a day with twenty lines: three of the person's own (Batch 232g), and the others counted once each", () => {
    const many = Array.from({ length: 20 }, (_, k) => line(`l${k}`, k % 3 === 0, `${(k % 12) + 1}:00 PM`));
    const r = H.nextForYou(many, 7);
    expect(r.lines.map((l: { key: string }) => l.key)).toEqual(["l0", "l3", "l6"]);
    expect(H.othersRowWords(many.filter((l) => !l.mine).length)).toBe("What the others do today (13) ›");
  });
  it("weather numbers that are not numbers: no line", () => {
    expect(H.weatherWords({ lo: Number.NaN, hi: 60, rain: 0 })).toBeNull();
  });
});
