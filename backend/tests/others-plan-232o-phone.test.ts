/**
 * Batch 232o: the day page's landing card says "Anything earlier on this day is the others' plan." only when it is true for
 * the person reading. Ken, Sun Dec 20 2026, 9:55 PM in Hanoi, read it under his own Saigon morning, his check-out and his
 * 7:00 PM flight; the only other family's line that day, their 10:25 PM landing, came later. The sentence was written for
 * the day a person lands from home with the others already there. Days modelled on the plan's own lines (times, kinds,
 * titles, zones); the other families are made-up names ("Pat, Sam & Lee", "Jo, Kim, Max & Eli", "Ray").
 * Pure functions read straight from frontend/src, as landed-flight-phone.test.ts does. B232O_SRC points the test at
 * another copy of frontend/src (the build before this batch, to see it fail there).
 */
import { describe, it, expect, beforeEach } from "vitest";
import { readFileSync } from "node:fs";

const SRC = process.env.B232O_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const P: any = await import(`${SRC}/lib/planTrip.ts`);
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const dayPage = readFileSync(`${SRC}/pages/DayPage.tsx`, "utf8");
const glance = readFileSync(`${SRC}/components/TripGlance.tsx`, "utf8");

const VN = "Asia/Ho_Chi_Minh", JP = "Asia/Tokyo";
let n = 0;
const line = (date: string, time: string | null, kind: string, title: string, forWhom: string | null, o: any = {}): any =>
  ({ id: `x${n++}`, kind, title, detail: null, time, endTime: null, timeZone: VN, forWhom, source: "Larisa's plan", sortOrder: n, date: `${date}T00:00:00.000Z`, ...o });
const KL = "Ken & Larisa", PSL = "Pat, Sam & Lee";

// The days before: Ken and Larisa have been on the trip since Dec 15; Pat's family has nothing before Dec 20
const before = [
  line("2026-12-14", "11:45", "flight", "DL 7861 · San Francisco (SFO) → Seoul Incheon (ICN)", KL, { timeZone: "America/Los_Angeles" }),
  line("2026-12-14", "18:00", "deadline", "Free cancellation ends · InterContinental Hanoi Westlake", KL),
  line("2026-12-15", "15:00", "checkin", "Check in · InterContinental Hanoi Westlake", KL),
  line("2026-12-18", "10:30", "flight", "VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3", KL,
    { detail: "Economy · VN 247\nLands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:45 PM Vietnam time" }),
  line("2026-12-18", "12:00", "checkout", "Check out · InterContinental Hanoi Westlake", KL),
  line("2026-12-18", "15:00", "checkin", "Check in · Hôtel des Arts Saigon", KL),
  line("2026-12-18", "18:00", "tour", "Michelin food tour, booked on Viator, pick-up at the Hôtel des Arts", KL),
];
const vn258 = line("2026-12-20", "19:00", "flight", "VN 258 · Ho Chi Minh City (SGN), Terminal 3 → Hanoi Noi Bai (HAN), Terminal 1", KL,
  { detail: "Economy Lite · VN 258, Vietnam Airlines\nLands at Hanoi Noi Bai (HAN), Terminal 1 Sun, Dec 20, 9:10 PM Vietnam time" });
const patLands = line("2026-12-20", "22:25", "flight", "Land at Hanoi Noi Bai (HAN)", PSL);
const dec20 = [
  line("2026-12-20", "08:00", "meal", "Leisurely breakfast at Hôtel des Arts", KL),
  line("2026-12-20", "09:00", "tour", "Walk to Independence Palace", KL),
  line("2026-12-20", "10:30", "tour", "War Remnants Museum", KL),
  line("2026-12-20", "12:00", "checkout", "Check out · Hôtel des Arts Saigon", KL),
  line("2026-12-20", "12:00", "tour", "Central Post Office, cathedral and Book Street", KL),
  line("2026-12-20", "12:30", "meal", "Lunch at a café or Vietnamese restaurant", KL),
  line("2026-12-20", "13:30", "tour", "Optional Fine Arts Museum, galleries, boutiques or hotel rooftop pool", KL),
  line("2026-12-20", "15:30", "tour", "Collect luggage at hotel", KL),
  line("2026-12-20", "16:00", "travel", "GrabCar to airport", KL),
  vn258,
  patLands,
  line("2026-12-20", null, "checkin", "Check in · Hanoi Solis Hotel", KL),
  line("2026-12-20", null, "checkin", "Check in · Hanoi Solis Hotel", PSL),
];
const dec21 = [
  line("2026-12-21", "18:00", "tour", "Food tour and train station", "Ken, Larisa, Pat, Sam & Lee"),
  line("2026-12-21", "22:25", "flight", "Land at Hanoi Noi Bai (HAN) · Asiana OZ 733", "Jo, Kim, Max & Eli"),
  line("2026-12-21", null, "tour", "Bat Trang bike and ceramics tour", KL),
  line("2026-12-21", null, "checkin", "Check in · Hanoi Solis Hotel", "Jo, Kim, Max & Eli"),
];
const dec23 = [
  line("2026-12-23", "17:00", "tour", "Foodie tour", "Ken, Larisa, Pat, Sam, Lee, Jo, Kim, Max & Eli"),
  line("2026-12-23", "23:05", "flight", "Land at Hanoi Noi Bai (HAN) · ANA NH 897", "Ray"),
  line("2026-12-23", null, "tour", "Aquarium and shopping at Lotte Mall West Lake", KL),
  line("2026-12-23", null, "checkin", "Check in · Hanoi Solis Hotel", "Ray"),
];
const jan2 = [
  line("2027-01-02", "05:45", "flight", "Land at Tokyo Haneda (HND), Terminal 3 · JL034", "Ken, Larisa & Ray", { timeZone: JP }),
  line("2027-01-02", "08:33", "train", "Kagayaki 525 · Tokyo Station → Nagano", "Ken, Larisa & Ray", { timeZone: JP }),
  line("2027-01-02", null, "train", "Haneda → Tokyo Station", "Ken, Larisa & Ray", { timeZone: JP }),
];
const all = [...before, ...dec20, ...dec21, ...dec23, ...jan2];
const on = (d: string) => all.filter((i) => i.date.slice(0, 10) === d);
const says = (day: any[], land: any, me: string, date: string) => G.earlierIsOthers(day, land, me, date, VN, all);

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's plan"], []); });

describe("Ken, Sun Dec 20, 9:55 PM, just landed in Hanoi: his own morning, check-out and flight came earlier", () => {
  it("Ken's landing card does not say the earlier lines are the others' plan", () => {
    const land = G.sameDayLanding(all, "Ken", "2026-12-20", true);
    expect(land.title).toBe("Land at Hanoi Noi Bai (HAN) · VN 258");
    expect(says(on("2026-12-20"), land, "Ken", "2026-12-20")).toBe(false);
  });
  it("nor Larisa's", () => {
    expect(says(on("2026-12-20"), G.sameDayLanding(all, "Larisa", "2026-12-20", true), "Larisa", "2026-12-20")).toBe(false);
  });
});

describe("the day a person lands from home, with the others already there: the sentence shows", () => {
  it("Pat, landing at 10:25 PM on Dec 20: everything earlier is Ken and Larisa's", () => {
    expect(says(on("2026-12-20"), patLands, "Pat", "2026-12-20")).toBe(true);
  });
  it("Jo, landing at 10:25 PM on Dec 21: the 6:00 PM food tour is the others'", () => {
    const land = on("2026-12-21").find((i) => i.title.startsWith("Land at"));
    expect(says(on("2026-12-21"), land, "Jo", "2026-12-21")).toBe(true);
  });
  it("Ray, landing at 11:05 PM on Dec 23: the 5:00 PM foodie tour is the others'", () => {
    const land = on("2026-12-23").find((i) => i.title.startsWith("Land at"));
    expect(says(on("2026-12-23"), land, "Ray", "2026-12-23")).toBe(true);
  });
  it("a line for everyone, earlier on the day a person arrives from home, is the others'", () => {
    const day = [line("2026-12-20", "18:00", "meal", "Dinner together", "Everyone"), patLands];
    expect(says(day, patLands, "Pat", "2026-12-20")).toBe(true);
  });
  it("their own way to the airport and their flight are the journey that lands, not a plan of theirs", () => {
    const own = [line("2026-12-20", "09:00", "tour", "Walk to Independence Palace", PSL), line("2026-12-20", "16:00", "travel", "GrabCar to airport", KL), vn258];
    const land = G.sameDayLanding(all, "Ken", "2026-12-20", true);
    expect(says(own, land, "Ken", "2026-12-20")).toBe(true);
  });
});

describe("guards", () => {
  it("Ken and Larisa on a day with no one else (round r1): Dec 18, landing in Ho Chi Minh City", () => {
    const land = G.sameDayLanding(all, "Ken", "2026-12-18", true);
    expect(says(on("2026-12-18"), land, "Ken", "2026-12-18")).toBe(false);
  });
  it("nothing earlier at all: Ken landing at Haneda at 5:45 AM on Jan 2", () => {
    const land = on("2027-01-02")[0];
    expect(G.earlierIsOthers(on("2027-01-02"), land, "Ken", "2027-01-02", VN, all)).toBe(false);
  });
  it("a line with no time is never said to be earlier", () => {
    const day = [line("2026-12-20", null, "tour", "Morning walk", KL), patLands];
    expect(says(day, patLands, "Pat", "2026-12-20")).toBe(false);
  });
  it("a line for everyone, earlier, is the person's own once they are on the trip", () => {
    const land = G.sameDayLanding(all, "Ken", "2026-12-20", true);
    const day = [line("2026-12-20", "10:00", "tour", "Walking tour", "Everyone"), line("2026-12-20", "11:00", "tour", "Museum", PSL), vn258];
    expect(says(day, land, "Ken", "2026-12-20")).toBe(false);
  });
  it("a line names a person only by name: never for everyone, never with no names", () => {
    expect(G.lineNamesMe({ forWhom: KL }, "Ken")).toBe(true);
    expect(G.lineNamesMe({ forWhom: "Everyone" }, "Ken")).toBe(false);
    expect(G.lineNamesMe({ forWhom: null }, "Ken")).toBe(false);
    expect(G.lineNamesMe({ forWhom: PSL }, "Ken")).toBe(false);
  });
});

describe("the screens say it", () => {
  it("the day page's landing card asks the rule for both of its sentences", () => {
    // (and, Batch 232p, the last landing of a change of planes: others-plan-232p-phone.test.ts)
    expect(dayPage).toContain("const others = earlierIsOthers(dayItems, land, me, date, tripZone, items, fin ? (fin.lands?.at.getTime() ?? Infinity) : undefined);");
    expect(dayPage.match(/\{others \? " Anything earlier on this day is the others' plan\." : ""\}/g)?.length).toBe(2);
  });
  it("still at home: \"The rest of this day is the others' plan.\" never over a line that names them", () => {
    expect(dayPage).toContain("&& !dayItems.some((x) => x !== out && lineNamesMe(x, me)) ? \" The rest of this day is the others' plan.\" : \"\";");
  });
  it("Home, still at home: \"The rest is the others' plan.\" never over a row of theirs (a line that names them, a train of theirs)", () => {
    expect(glance).toContain("const mineToo = rows.some((r) => !!r.train || (!!r.guide && lineNamesMe(r.guide, me)));");
    expect(glance).toContain("{mineToo ? \"\" : \"The rest is the others' plan. \"}");
  });
});
