/**
 * Batch 232p: "Anything earlier on this day is the others' plan." only when it is certainly true. Reader-13 (Batch 232o's
 * report, 3c) found a day where it was false: the reader's own check-out and morning carry no time in the plan, their
 * GrabCar to the airport and their flight do, and another family has a 2:00 PM tour. The rule dropped every line with no
 * time, counted the GrabCar and the flight as the journey that lands, saw the other family's tour, and the card said it
 * over the reader's own check-out. And a change of planes: only lines before the first landing were weighed, so a meal of
 * the reader's own at the connecting airport did not stop it.
 * The lead's ruling (Dec 20 2026): a line of the reader's own on that date with no time means it is not said; a change
 * of planes weighs every line up to the last landing, and one of the reader's own in the layover means it is not said.
 * Tonight's check-in, which her plan gives no time and which is reached from the landing, is not weighed (the day a
 * family lands with the others already there keeps its sentence: others-plan-232o-phone.test.ts).
 * Pure functions read straight from frontend/src. B232P_SRC points the test at another copy (the build before this batch,
 * to see it fail there). Made-up families: "Pat, Sam & Lee", "Jo, Kim, Max & Eli".
 */
import { describe, it, expect, beforeEach } from "vitest";

const SRC = process.env.B232P_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const P: any = await import(`${SRC}/lib/planTrip.ts`);
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);

const VN = "Asia/Ho_Chi_Minh", KR = "Asia/Seoul";
let n = 0;
const line = (date: string, time: string | null, kind: string, title: string, forWhom: string | null, o: any = {}): any =>
  ({ id: `p${n++}`, kind, title, detail: null, time, endTime: null, timeZone: VN, forWhom, source: "Larisa's plan", sortOrder: n, date: `${date}T00:00:00.000Z`, ...o });
const PSL = "Pat, Sam & Lee", JKME = "Jo, Kim, Max & Eli";
const D = "2026-12-24";
// Both families on the trip since Dec 21 (a check-in naming each)
const earlier = [
  line("2026-12-21", null, "checkin", "Check in · Hanoi Solis Hotel", PSL),
  line("2026-12-21", null, "checkin", "Check in · Hanoi Solis Hotel", JKME),
];
const moment = (date: string, time: string, zone: string) => G.zonedMoment(date, Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5)), zone).getTime();

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's plan"], []); });

describe("reader-13's day: the reader's own check-out and morning have no time; their GrabCar and flight do; another family's 2:00 PM tour", () => {
  const land = line(D, "18:10", "flight", "Land at Hué (HUI)", PSL);
  const day = [
    line(D, null, "checkout", "Check out · Hanoi Solis Hotel", PSL),
    line(D, null, "tour", "Morning at leisure in the Old Quarter", PSL),
    line(D, "14:00", "tour", "Cooking class", JKME),
    line(D, "15:00", "travel", "GrabCar to airport", PSL),
    line(D, "17:00", "flight", "VN 1543 · Hanoi Noi Bai (HAN) → Hué (HUI)", PSL),
    land,
  ];
  const all = [...earlier, ...day];
  it("Pat's landing card does not say the earlier lines are the others' plan", () => {
    expect(G.earlierIsOthers(day, land, "Pat", D, VN, all)).toBe(false);
  });
  it("nor with only the check-out of theirs, no time", () => {
    const d = day.filter((i) => !/^Morning/.test(i.title));
    expect(G.earlierIsOthers(d, land, "Pat", D, VN, [...earlier, ...d])).toBe(false);
  });
  it("nor with only the morning of theirs, no time", () => {
    const d = day.filter((i) => !/^Check out/.test(i.title));
    expect(G.earlierIsOthers(d, land, "Pat", D, VN, [...earlier, ...d])).toBe(false);
  });
  it("a line for everyone with no time, once they are on the trip, is theirs too: not said", () => {
    const d = [...day.filter((i) => !/^(Check out|Morning)/.test(i.title)), line(D, null, "meal", "Breakfast together", "Everyone")];
    expect(G.earlierIsOthers(d, land, "Pat", D, VN, [...earlier, ...d])).toBe(false);
  });
  it("guard: with neither, only the journey of theirs before the landing, the sentence is true and said", () => {
    const d = day.filter((i) => !/^(Check out|Morning)/.test(i.title));
    expect(G.earlierIsOthers(d, land, "Pat", D, VN, [...earlier, ...d])).toBe(true);
  });
  it("guard: tonight's check-in of theirs, with no time, is reached from the landing and not weighed", () => {
    const d = [...day.filter((i) => !/^(Check out|Morning)/.test(i.title)), line(D, null, "checkin", "Check in · Azerai La Résidence Hué", PSL)];
    expect(G.earlierIsOthers(d, land, "Pat", D, VN, [...earlier, ...d])).toBe(true);
  });
});

describe("a change of planes: weighed up to the last landing", () => {
  // Pat's family flies Hanoi → Seoul → (lunch at Incheon) → Tokyo; Jo's family has a 7:00 AM walk in Hanoi
  const first = line(D, "13:30", "flight", "Land at Seoul Incheon (ICN)", PSL, { timeZone: KR });
  const lastAt = moment(D, "20:00", "Asia/Tokyo");
  const base = [
    line(D, "07:00", "tour", "Early walk round Hoan Kiem Lake", JKME),
    line(D, "08:00", "flight", "KE 440 · Hanoi Noi Bai (HAN) → Seoul Incheon (ICN)", PSL),
    first,
    line(D, "16:00", "flight", "KE 705 · Seoul Incheon (ICN) → Tokyo Narita (NRT)", PSL, { timeZone: KR }),
  ];
  const lunch = line(D, "14:30", "meal", "Lunch at the airport's food court", PSL, { timeZone: KR });
  it("a meal of their own at the connecting airport: not said", () => {
    const day = [...base, lunch];
    expect(G.earlierIsOthers(day, first, "Pat", D, VN, [...earlier, ...day], lastAt)).toBe(false);
  });
  it("…and when the last flight lands on a later date (weighed to the end of the day)", () => {
    const day = [...base, lunch];
    expect(G.earlierIsOthers(day, first, "Pat", D, VN, [...earlier, ...day], Infinity)).toBe(false);
  });
  it("guard: with only their flights in the layover, the sentence is said", () => {
    expect(G.earlierIsOthers(base, first, "Pat", D, VN, [...earlier, ...base], lastAt)).toBe(true);
  });
  it("guard: someone else's line only in the layover, nothing of theirs before the first landing: not said (it is not earlier)", () => {
    const day = [base[1], first, base[3], line(D, "15:00", "tour", "Lotte Tower", JKME)];
    expect(G.earlierIsOthers(day, first, "Pat", D, VN, [...earlier, ...day], lastAt)).toBe(false);
  });
});
