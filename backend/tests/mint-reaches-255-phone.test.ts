/**
 * Batch 255: the day's WanderMint reaches the person on Home. Met (production's own record, Dec 21 to 28 2026): since
 * Batch 232r a mint waited for a still minute on Home, and Larisa was shown none on five of those days. Read on the walk
 * copy as her, at 8 AM: none at 65 seconds either. The mint gave way on every visit to Scout's nightly ask
 * (lib/firstStepsHere nudgeDueHere), which on the new Home shows in Scout's card only from 5 PM on the phone's clock
 * (lib/homeFirst nightlyAskHourCome, Batch 240): an ask that would not come held the mint, Face ID's card and the tour's
 * later offers back all morning and afternoon.
 * Fixed means, in Ken's Dec 5 words for a WanderMint ("a quick Easter egg you can enjoy and ignore"): a person who stops
 * on Home sees it come up within a few seconds, can ignore it, and it never comes over what they are scrolling, typing
 * or reading on a day page. And the cards that give way to Scout's nightly ask give way only when it will show.
 * Rules read straight from frontend/src (B232Q_SRC points at the commit before, to see them fail). Names are Ken, Larisa,
 * Andy, Julie or made up.
 */
import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
(globalThis as any).sessionStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
// (a phone that can still be asked about notifications: the Home Screen app, permission not yet given or refused)
(globalThis as any).Notification = { permission: "default" };
(globalThis as any).PushManager = function PushManager() {};
Object.assign(globalThis, { addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => true });
(globalThis as any).window = globalThis;
Object.defineProperty(globalThis.navigator, "serviceWorker", { value: {}, configurable: true });
// (the new Home: the start-simple switch on for everybody, as production builds it)
vi.stubEnv("VITE_START_SIMPLE", "all");
// (Scout's tips: none due here; ScoutTip is a screen, and a tip's own rules are tested in their batches)
vi.doMock(`${SRC}/components/ScoutTip.tsx`, () => ({ tipNow: () => null }));

const E: any = await import(`${SRC}/lib/eggs.ts`);
const F: any = await import(`${SRC}/lib/firstStepsHere.ts`);
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");

const T = Date.parse("2026-12-28T01:00:00Z"); // 8:00 AM in Hanoi
const quiet = (o: Record<string, unknown> = {}) => ({ path: "/", screenSince: T, lastScroll: 0, lastKey: 0, typing: false, wordsWaiting: false, ...o });

describe("the mint comes up within a few seconds on a still Home, and never over what the person is doing", () => {
  it("six seconds on Home: not at 5.999, yes at 6", () => {
    expect(E.QUIET_SCREEN_MS).toBe(6_000);
    expect(E.mintMayRise(quiet(), T + 4_000)).toBe(false);
    expect(E.mintMayRise(quiet(), T + 5_999)).toBe(false);
    expect(E.mintMayRise(quiet(), T + 6_000)).toBe(true);
  });
  it("a scroll at 5 seconds holds it until 2 seconds after the scroll", () => {
    const s = quiet({ lastScroll: T + 5_000 });
    expect(E.mintMayRise(s, T + 6_000)).toBe(false);
    expect(E.mintMayRise(s, T + 6_999)).toBe(false);
    expect(E.mintMayRise(s, T + 7_000)).toBe(true);
  });
  it("a day page never, typing never, words waiting in a box never, however long", () => {
    expect(E.mintMayRise(quiet({ path: "/day/2026-12-28" }), T + 10 * 60_000)).toBe(false);
    expect(E.mintMayRise(quiet({ typing: true }), T + 10 * 60_000)).toBe(false);
    expect(E.mintMayRise(quiet({ wordsWaiting: true }), T + 10 * 60_000)).toBe(false);
  });
  it("the comments say six seconds, not a minute", () => {
    const eggs = read("lib/eggs.ts");
    expect(eggs).not.toMatch(/never in a screen's first minute/);
    expect(eggs).toContain("Batch 255: six seconds; the minute reached no one, production's record Dec 21 to 28");
  });
});

// Larisa's phone on the December trip: its copy of the plan, her own days all of them, the tour already offered
const TRIP = "trip-a";
const ME = "p-larisa";
const days = ["2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01"]
  .map((date) => ({ date, timeZone: "Asia/Ho_Chi_Minh" }));
const phone = () => {
  store.clear();
  store.set("wander:last-trip-id", TRIP);
  store.set(`wander:guide-copy:${TRIP}`, JSON.stringify({ trip: { id: TRIP, timeZone: "Asia/Ho_Chi_Minh" }, days, items: [], status: { mine: { from: null, to: null } } }));
  store.set("wander:welcome-seen", "1");
};
const TZ = process.env.TZ;
beforeEach(() => { phone(); vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(T); });
afterAll(() => { vi.useRealTimers(); if (TZ === undefined) delete process.env.TZ; else process.env.TZ = TZ; });

describe("Scout's nightly ask holds the other cards back only when it will show (from 5 PM on the new Home)", () => {
  it("on one of her own days, on a phone that can still be asked: 8 AM no, 4 PM no, 5 PM yes", () => {
    expect(F.nudgeDueHere(ME, TRIP, 8)).toBe(false);
    expect(F.nudgeDueHere(ME, TRIP, 16)).toBe(false);
    expect(F.nudgeDueHere(ME, TRIP, 17)).toBe(true);
    expect(F.nudgeDueHere(ME, TRIP, 21)).toBe(true);
    // (and the rest of what it asked before is kept: shown today already, no; "Ask me again tomorrow", no)
    store.set("wander:nudge-shown-on", "2026-12-28");
    expect(F.nudgeDueHere(ME, TRIP, 17)).toBe(false);
    store.delete("wander:nudge-shown-on");
    store.set("wander:nudge-later", "2026-12-28");
    expect(F.nudgeDueHere(ME, TRIP, 17)).toBe(false);
  });
  it("Face ID's card and the tour's later offers: not held back at 8 AM with nothing else owed; held by the ask at 6 PM", () => {
    process.env.TZ = "Asia/Ho_Chi_Minh"; // (the phone's clock: 8 AM)
    expect(new Date().getHours()).toBe(8);
    expect(F.nudgeDueHere(ME)).toBe(false);
    expect(F.firstStepDueHere("Larisa", ME)).toBe(false);
    expect(F.askOrTipDueHere("Larisa", ME)).toBe(false);
    vi.setSystemTime(Date.parse("2026-12-28T11:00:00Z")); // 6 PM in Hanoi
    expect(new Date().getHours()).toBe(18);
    expect(F.firstStepDueHere("Larisa", ME)).toBe(true);
    expect(F.askOrTipDueHere("Larisa", ME)).toBe(true);
  });
  it("the ask and the gate read the hour through the one function, so they cannot drift apart again", () => {
    const here = read("lib/firstStepsHere.ts");
    const offer = read("components/EveningNudgeOffer.tsx");
    expect(here).toContain('import { nightlyAskHourCome } from "./homeFirst";');
    expect(here).toContain("hour: number = new Date().getHours()");
    expect(here).toContain("if (START_SIMPLE && !nightlyAskHourCome(hour)) return false;");
    expect(offer).toContain('import { nightlyAskHourCome } from "../lib/homeFirst";');
    expect(offer).toContain("const askHourCome = !inScout || nightlyAskHourCome(new Date().getHours());");
    // (and the new Home draws the ask only in Scout's card, so the gate's START_SIMPLE is the ask's inScout)
    expect(read("pages/TripOverview.tsx")).toContain('<EveningNudgeOffer className="mb-3" inScout today=');
    for (const s of [here, offer]) expect(s).not.toMatch(/NIGHTLY_ASK_FROM_HOUR|getHours\(\) >= 17/);
  });
});
