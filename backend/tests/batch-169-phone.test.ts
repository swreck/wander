/**
 * Batch 169 (Dec 10 2026): what Batch 167's and 168's fresh walks found, as the phone's own rules. Pure functions read
 * straight from frontend/src, as batch-165-phone.test.ts does. Made-up people ("Kai", "Pat & Sam") and made-up hotels.
 *  (F1) a person's own first day: a line with no hour that opens the day is lived after the flight that brings them
 *  (F2) the night a family arrives with no flight of theirs in Wander: nothing assumes they are there
 *  (S1) one sky for a day's calendar square and its own screen
 */
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const P: any = await import("../../frontend/src/lib/planTrip.ts");
const G: any = await import("../../frontend/src/lib/guideDisplay.ts");
const W: any = await import("../../frontend/src/lib/forecastWords.ts");

const VN = "Asia/Ho_Chi_Minh", KR = "Asia/Seoul";
const day = (d: string) => `${d}T00:00:00.000Z`;
let n = 0;
const mk = (date: string, zone: string) => (kind: string, title: string, o: any = {}): any =>
  ({ id: `x${n++}`, kind, title, detail: null, time: null, endTime: null, timeZone: zone, forWhom: "Everyone", source: "Larisa's sheet", sortOrder: n, date: day(date), ...o });
const at = (h: number, m = 0) => h * 60 + m;
const titles = (l: any[]) => l.map((i) => i.title);

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's sheet"], []); });

describe("(F1) a person's own first day: the untimed line that opens the day comes after the flight that brings them", () => {
  const d23 = mk("2026-12-23", VN);
  const flight = d23("flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "09:10", timeZone: KR, forWhom: "Kai" });
  const aquarium = d23("plan", "Aquarium and shopping at the mall", { forWhom: null, sourceRef: "plan:day:2026-12-23:line:1" });
  const tour = d23("tour", "Foodie tour", { time: "17:00", forWhom: null, sourceRef: "plan:day:2026-12-23:line:2" });
  const list = [aquarium, flight, tour];
  it("as Kai on his first day: the flight, then the aquarium, then the tour", () => {
    expect(titles(G.sortDay(list, VN, true, "Kai"))).toEqual([flight.title, aquarium.title, tour.title]);
  });
  it("at 12:40 PM, half an hour after landing, only the flight is behind him; Next lists the aquarium ahead of the tour", () => {
    const sorted = G.sortDay(list, VN, true, "Kai");
    expect([...G.doneThrough(sorted, "Kai", at(12, 40), { tripZone: VN, staysTonight: false })]).toEqual([flight.id]);
    const T = G.todayInOrder(sorted, "Kai", at(12, 40), { tripZone: VN, staysTonight: false });
    expect(titles(T.lines)).toEqual([aquarium.title]);
    expect(T.nextTimed?.title).toBe(tour.title);
  });
  it("at 5:30 PM the aquarium is behind him", () => {
    const sorted = G.sortDay(list, VN, true, "Kai");
    expect(G.doneThrough(sorted, "Kai", at(17, 30), { tripZone: VN, staysTonight: false }).has(aquarium.id)).toBe(true);
  });
  it("as someone who woke in Hanoi (no wayInOf): the aquarium still opens the day, as before", () => {
    expect(titles(G.sortDay(list, VN, true, null))).toEqual([aquarium.title, flight.title, tour.title]);
    expect(titles(G.sortDay(list, VN, true))).toEqual([aquarium.title, flight.title, tour.title]);
  });
  it("a person who woke in the trip, morning lines and an evening flight of theirs: after take-off the morning is behind them", () => {
    const j1 = mk("2027-01-01", VN);
    const temple = j1("tour", "Sunrise at the temple", { forWhom: null, sourceRef: "plan:day:2027-01-01:line:1" });
    const brunch = j1("meal", "Brunch", { forWhom: null, sourceRef: "plan:day:2027-01-01:line:2" });
    const out = j1("flight", "Siem Reap (SAI) → Tokyo Narita (NRT)", { time: "19:25", forWhom: "Kai" });
    const sorted = G.sortDay([temple, brunch, out], VN, true, null);
    expect(titles(sorted)).toEqual([temple.title, brunch.title, out.title]);
    const done = G.doneThrough(sorted, "Kai", at(19, 40), { tripZone: VN, staysTonight: false });
    expect(done.has(temple.id) && done.has(brunch.id) && done.has(out.id)).toBe(true);
  });
  it("a check-in with no hour is never moved by this rule: it keeps its place after the last ride", () => {
    const inn = d23("checkin", "Check in · Lakeside Inn", { forWhom: "Kai" });
    const sorted = G.sortDay([aquarium, inn, flight, tour], VN, true, "Kai");
    expect(titles(sorted)).toEqual([flight.title, aquarium.title, inn.title, tour.title]);
  });
});

describe("(F2) the night a family arrives with no flight of theirs in Wander", () => {
  const d21 = mk("2026-12-21", VN);
  const tour = d21("tour", "Food tour", { time: "18:00", forWhom: "Ken & Larisa" });
  const inn = d21("checkin", "Check in · Lakeside Inn (tentative)", { forWhom: "Pat & Sam" });
  const kenFlight = mk("2026-12-14", VN)("flight", "San Francisco (SFO) → Hanoi Noi Bai (HAN)", { time: "01:00", forWhom: "Ken & Larisa" });
  const kenInn = mk("2026-12-15", VN)("checkin", "Check in · River Hotel", { forWhom: "Ken & Larisa" });
  const kaiFlight = mk("2026-12-23", KR)("flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "09:10", forWhom: "Kai" });
  const allInn = mk("2026-12-25", VN)("checkin", "Check in · Old Town Hotel", { forWhom: "Everyone" });
  const items = [tour, inn, kenFlight, kenInn, kaiFlight, allInn];
  it("the hour they arrive isn't known on their first night and the day before it, and only for them", () => {
    expect(G.arrivalHourUnknown(items, "Pat", "2026-12-21")).toBe(true);
    expect(G.arrivalHourUnknown(items, "Sam", "2026-12-20")).toBe(true);
    expect(G.arrivalHourUnknown(items, "Pat", "2026-12-22")).toBe(false);
    expect(G.arrivalHourUnknown(items, "Ken", "2026-12-15")).toBe(false);
    expect(G.arrivalHourUnknown(items, "Kai", "2026-12-23")).toBe(false);
  });
  it("at 11:30 PM their check-in is not under \"Earlier today\"", () => {
    const sorted = G.sortDay([tour, inn], VN, true);
    const done = G.doneThrough(sorted, "Pat", at(23, 30), { tripZone: VN, staysTonight: true, arrivalUnknown: true });
    expect(done.has(inn.id)).toBe(false);
    const T = G.todayInOrder(sorted, "Pat", at(23, 30), { tripZone: VN, staysTonight: true, arrivalUnknown: true });
    expect(T.lines).toEqual([]);
  });
  it("for someone whose arrival is known, tonight's check-in is behind them in the evening, as before", () => {
    const sorted = G.sortDay([tour, inn], VN, true);
    expect(G.doneThrough(sorted, "Pat", at(23, 30), { tripZone: VN, staysTonight: true }).has(inn.id)).toBe(true);
  });
  it("the evening question waits on that night (the component reads the helper)", () => {
    const src = readFileSync(new URL("../../frontend/src/components/EveningQuestion.tsx", import.meta.url), "utf8");
    expect(src).toMatch(/const notHereYet = arrivalHourUnknown\(g\.items/);
    expect(src).toMatch(/&& !notHereYet \? today : null/);
  });
});

describe("(F4) a flight that lands the day it leaves is a landing to the cards that wait for one", () => {
  const d18 = mk("2026-12-18", VN);
  const hop = d18("flight", "VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3",
    { time: "10:00", endTime: "12:15", forWhom: "Ken & Larisa", sourceRef: "plan:leg:hop", detail: "Economy · VN 247\nLands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:15 PM Vietnam time" });
  it("its landing, on the landing's clock, named as a landing line", () => {
    const l = G.sameDayLanding([hop], "Ken", "2026-12-18", true);
    expect(l?.title).toBe("Land at Ho Chi Minh City (SGN) · VN 247");
    expect(l?.time).toBe("12:15");
    expect(l?.timeZone).toBe(VN);
    expect(G.isLanding(l)).toBe(true);
  });
  it("never for someone else, everyone, a flight landing on a later date, a flight with no route, or a sheet trip", () => {
    expect(G.sameDayLanding([hop], "Pat", "2026-12-18", true)).toBeNull();
    expect(G.sameDayLanding([{ ...hop, forWhom: "Everyone" }], "Ken", "2026-12-18", true)).toBeNull();
    const overnight = { ...hop, detail: "Lands at Seoul Incheon (ICN) Sat, Dec 19, 5:40 AM Korea time" };
    expect(G.sameDayLanding([overnight], "Ken", "2026-12-18", true)).toBeNull();
    const noRoute = mk("2026-12-23", KR)("flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "09:10", forWhom: "Kai", detail: "Lands at Hanoi Noi Bai (HAN) Wed, Dec 23, 12:10 PM Vietnam time" });
    expect(G.sameDayLanding([noRoute], "Kai", "2026-12-23", true)).toBeNull();
    expect(G.sameDayLanding([hop], "Ken", "2026-12-18", false)).toBeNull();
  });
  it("Home and the day's landing card read it", () => {
    const home = readFileSync(new URL("../../frontend/src/components/TripGlance.tsx", import.meta.url), "utf8");
    expect(home).toMatch(/\|\| \(v\.plan \? sameDayLanding\(data\.items, me, today\) : null\)/);
    const dayPage = readFileSync(new URL("../../frontend/src/pages/DayPage.tsx", import.meta.url), "utf8");
    expect(dayPage).toMatch(/const land = myLanding \|\| \(v\.plan \? sameDayLanding\(items, me, date\) : null\);/);
  });
});

describe("(S1) one sky for a day's calendar square and its own screen", () => {
  const cases: [string, any, string][] = [
    ["clear code, 20% rain", { lo: 60, hi: 74, rain: 20, code: 0 }, "part"],
    ["cloudy code, 60% rain", { lo: 60, hi: 70, rain: 60, code: 3 }, "rain"],
    ["snow code, 30%", { lo: 18, hi: 26, rain: 30, code: 73 }, "snow"],
    ["clear code, 5%", { lo: 60, hi: 80, rain: 5, code: 0 }, "sun"],
    ["fog code, 10%", { lo: 55, hi: 66, rain: 10, code: 45 }, "fog"],
  ];
  for (const [name, f, sky] of cases) it(`${name}: the square and the day draw "${sky}"`, () => {
    expect(W.skyFor(f)).toBe(sky);
    const lines = W.forecastLines(f, "2026-12-16", "Hanoi", new Date("2026-12-15T00:00:00Z"), VN);
    expect(lines[lines.length - 1].icon).toBe(sky);
  });
  it("the screen reader's words for a square say the chance of rain when it changed the picture", () => {
    // (Batch 171: the words say the picture, so a sun behind a cloud is not read "clear")
    expect(W.skyWordsFor({ rain: 20, code: 0 })).toBe(`${W.skyFor({ rain: 20, code: 0 }) === "part" ? "partly cloudy" : "clear"}, 20% chance of rain`);
    expect(W.skyWordsFor({ rain: 5, code: 0 })).toBe("clear");
    expect(W.skyWordsFor({ rain: 60, code: 3 })).toBe("rain likely, 60% chance");
    expect(W.skyWordsFor({ rain: 30, code: 73 })).toBe("snow");
    expect(W.skyWordsFor({ rain: 30, code: null })).toBeNull();
  });
  it("the calendar square draws from skyFor, and the day's own line draws SkyIcon", () => {
    const sq = readFileSync(new URL("../../frontend/src/pages/TripOverview.tsx", import.meta.url), "utf8");
    expect(sq).toMatch(/skyFor\(wx\)/);
    expect(sq).not.toMatch(/skyOf\(wx\.code\)/);
    const dayLine = readFileSync(new URL("../../frontend/src/components/DayForecast.tsx", import.meta.url), "utf8");
    expect(dayLine).toMatch(/<SkyIcon /);
  });
});
