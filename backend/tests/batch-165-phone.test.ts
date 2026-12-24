/**
 * Batch 165 (Dec 10 2026): what a fresh walk of the December trip found, as the phone's own rules. Pure functions read
 * straight from frontend/src, as night-b-phone.test.ts does. Made-up people ("Kai", "Mira", "Pat & Sam", "Lee & Kim")
 * and made-up hotels.
 *  (a) a person whose first flight in the plan starts abroad is told when they land, and that the flight before it and
 *      the flight home aren't in Wander
 *  (b) a meal whose hour is only suggested is not "booked for"
 *  (c) the day's mint stays long enough to read
 *  (d) a day that leaves one town and reaches another says both; "hotel" alone is no place for Maps
 *  (g2) a check-out with no hour is not behind you because breakfast's hour came
 */
import { describe, it, expect, beforeEach } from "vitest";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const P: any = await import("../../frontend/src/lib/planTrip.ts");
const G: any = await import("../../frontend/src/lib/guideDisplay.ts");
const E: any = await import("../../frontend/src/lib/eggs.ts");

const VN = "Asia/Ho_Chi_Minh", KR = "Asia/Seoul";
const day = (d: string) => `${d}T00:00:00.000Z`;
let n = 0;
const mk = (date: string, zone: string) => (kind: string, title: string, o: any = {}): any =>
  ({ id: `x${n++}`, kind, title, detail: null, time: null, endTime: null, timeZone: zone, forWhom: "Everyone", source: "Larisa's sheet", sortOrder: n, date: day(date), ...o });
const at = (h: number, m = 0) => h * 60 + m;

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's sheet"], []); });

describe("(a) a first flight that starts abroad", () => {
  const d23 = mk("2026-12-23", KR);
  const kai = d23("flight", "KE 441 · Seoul Incheon (ICN) → Hanoi (HAN)", { time: "09:05", forWhom: "Kai", detail: `Lands at Hanoi (HAN) Dec 23, 12:10 PM ${G.zoneWords(VN)} time` });
  it("on a phone in California: where it starts and the day it lands; on a phone in Seoul or Hanoi: nothing, the flight is the leaving", () => {
    expect(G.firstFlightFromAfar([kai], "Kai", "2026-12-23", "America/Los_Angeles")).toEqual({ from: "Seoul Incheon", lands: "Wed, Dec 23" });
    expect(G.firstFlightFromAfar([kai], "Kai", "2026-12-23", KR)).toBeNull();
    expect(G.firstFlightFromAfar([kai], "Kai", "2026-12-23", VN)).toBeNull();
  });
  it("never from a flight that is everyone's, another person's, on another day, or with a phone whose zone can't be read", () => {
    expect(G.firstFlightFromAfar([{ ...kai, forWhom: "Everyone" }], "Kai", "2026-12-23", "America/Los_Angeles")).toBeNull();
    expect(G.firstFlightFromAfar([kai], "Mira", "2026-12-23", "America/Los_Angeles")).toBeNull();
    expect(G.firstFlightFromAfar([kai], "Kai", "2026-12-24", "America/Los_Angeles")).toBeNull();
    expect(G.firstFlightFromAfar([kai], "Kai", "2026-12-23", null)).toBeNull();
  });
  it("a flight with no landing line still names where it starts", () => {
    expect(G.firstFlightFromAfar([{ ...kai, detail: null }], "Kai", "2026-12-23", "America/Los_Angeles")).toEqual({ from: "Seoul Incheon", lands: null });
  });
  it("the words beside it", () => {
    expect(G.flightBeforeWords("Seoul Incheon")).toBe("Your flight to Seoul Incheon isn't in Wander.");
    expect(G.flightBeforeWords(null)).toBe("The flight before it isn't in Wander.");
  });
  it("the flight home is missing when no flight of theirs leaves on their last day or after it", () => {
    const d1 = mk("2027-01-01", "Asia/Phnom_Penh");
    const out = d1("flight", "Siem Reap (SAI) → Bangkok (BKK)", { time: "19:25", forWhom: "Ken, Larisa & Kai" });
    expect(G.flightHomeMissing([out], "Kai", "2027-01-01")).toBe(false);
    expect(G.flightHomeMissing([out], "Mira", "2027-01-01")).toBe(true);
    expect(G.flightHomeMissing([out], "Kai", "2027-01-02")).toBe(true);
    expect(G.flightHomeMissing([kai], "Kai", "2027-01-01")).toBe(true);
    expect(G.flightHomeMissing([out], "Kai", "")).toBe(false);
  });
});

describe("(b) a meal's hour", () => {
  it("a line of the day's plan with no confirmation is the hour alone; a confirmed one, or a meal from a bookings tab, is booked", () => {
    expect(G.mealTimeWords({ time: "08:00", sourceRef: "plan:day:2026-12-20:line:1", confirmation: null })).toBe(", 8:00 AM");
    expect(G.mealTimeWords({ time: "08:00", sourceRef: "plan:day:2026-12-20:line:1", confirmation: " " })).toBe(", 8:00 AM");
    expect(G.mealTimeWords({ time: "19:30", sourceRef: "plan:day:2026-12-20:line:1", confirmation: "AB12" })).toBe(", booked for 7:30 PM");
    expect(G.mealTimeWords({ time: "19:30", sourceRef: null })).toBe(", booked for 7:30 PM");
  });
});

describe("(c) how long the day's mint stays", () => {
  const words = (k: number) => Array.from({ length: k }, () => "word").join(" ");
  it("never under 8 seconds; past twelve words, 3 seconds and 0.4 of a second a word; the kept line counts as nine more", () => {
    expect(E.fadeAfterMs("", false)).toBe(8000);
    expect(E.fadeAfterMs(words(12), false)).toBe(8000);
    expect(E.fadeAfterMs(words(13), false)).toBe(8200);
    expect(E.fadeAfterMs(`  ${words(40)}  `, false)).toBe(19000);
    expect(E.fadeAfterMs(words(40), true)).toBe(22600);
  });
});

describe("(d) a day that leaves one town and reaches another", () => {
  const cities = [{ id: "c1", name: "Ho Chi Minh City" }, { id: "c2", name: "Hanoi" }];
  const days = ["2026-12-18", "2026-12-19"].map((d) => ({ date: day(d), cityId: "c1", city: { name: "Ho Chi Minh City" } }))
    .concat(["2026-12-20", "2026-12-21"].map((d) => ({ date: day(d), cityId: "c2", city: { name: "Hanoi" } })));
  const stay = (o: any): any => ({ id: `${o.name}|${o.forWhom}`, cityId: o.city, address: null, name: o.name, forWhom: o.forWhom, tentative: false, checkInDate: day(o.in), checkOutDate: day(o.out) });
  const stays = [
    stay({ name: "Saigon Hotel", city: "c1", forWhom: "Pat & Sam", in: "2026-12-18", out: "2026-12-20" }),
    stay({ name: "Hanoi Hotel", city: "c2", forWhom: "Pat & Sam", in: "2026-12-20", out: "2026-12-25" }),
    stay({ name: "Hanoi Inn", city: "c2", forWhom: "Lee & Kim", in: "2026-12-21", out: "2026-12-25" }),
  ];
  const route = (d: string, me: string, city: string, plan = true) => G.routeOfDay(d, me, city, stays, [], days, cities, VN, plan);
  it("the day they check out of one town's hotel and reach another: both towns, for the people who moved", () => {
    expect(route("2026-12-20", "Pat", "Hanoi")).toBe("Ho Chi Minh City → Hanoi");
    expect(route("2026-12-20", "Sam", "Hanoi")).toBe("Ho Chi Minh City → Hanoi");
  });
  it("a day inside one town, and the day after the move: the town alone", () => {
    expect(route("2026-12-19", "Pat", "Ho Chi Minh City")).toBe("Ho Chi Minh City");
    expect(route("2026-12-21", "Pat", "Hanoi")).toBe("Hanoi");
  });
  it("on Wander's own plan, a person who slept in neither hotel is not told of someone else's move", () => {
    expect(route("2026-12-20", "Lee", "Hanoi")).toBe("Hanoi");
  });
  it("on a sheet trip the day's check-out is everyone's", () => {
    expect(route("2026-12-20", "Lee", "Hanoi", false)).toBe("Ho Chi Minh City → Hanoi");
  });
  it("'hotel' alone names no place for Maps; a named hotel does", () => {
    const d20 = mk("2026-12-20", VN);
    expect(G.mapsQueryFor(d20("meeting", "Collect luggage at hotel"))).toBeNull();
    expect(G.mapsQueryFor(d20("meeting", "Meet at the hotel"))).toBeNull();
    expect(G.mapsQueryFor(d20("meeting", "Meet at our ryokan"))).toBeNull();
    expect(G.mapsQueryFor(d20("meeting", "Meet at Hotel Granvia Okayama"))).toBe("Hotel Granvia Okayama");
    expect(G.mapsQueryFor(d20("meeting", "Collect luggage at hotel", { place: "Saigon Hotel, 1 Some Street" }))).toBe("Saigon Hotel, 1 Some Street");
  });
});

describe("(g2) a check-out with no hour, on a day whose first line has one", () => {
  const d20 = mk("2026-12-20", VN);
  const DEC20 = [
    d20("meal", "Leisurely breakfast at the hotel", { time: "08:00" }),
    d20("tour", "Walk to Independence Palace", { time: "09:00" }),
    d20("tour", "Collect luggage at hotel", { time: "15:30" }),
    d20("travel", "Car to airport", { time: "16:00" }),
    d20("flight", "Ho Chi Minh City (SGN) → Hanoi (HAN)", { time: "19:00" }),
    d20("checkout", "Check out · Saigon Hotel"),
    d20("checkin", "Check in · Hanoi Hotel"),
  ];
  const view = (now: number) => {
    const sorted = G.sortDay(DEC20, VN, true);
    const done = G.doneThrough(sorted, "Pat", now, { tripZone: VN, staysTonight: true });
    const t = G.todayInOrder(sorted, "Pat", now, { tripZone: VN, staysTonight: true });
    return { first: sorted[0].kind, done: sorted.filter((i: any) => done.has(i.id)).map((i: any) => i.title), lines: t.lines.map((i: any) => i.title), next: t.nextTimed?.title ?? null };
  };
  // (Batch 171: a line you're on stays current for its first hour, until your next timed line begins, so at 8:30
  // breakfast is under way, not behind you; the point here is unchanged: the check-out is not behind you for it)
  it("at 8:30 AM breakfast is under way and the check-out is not behind you; with no list of its own", () => {
    const v = view(at(8, 30));
    expect(v.first).toBe("checkout");
    expect(v.done).toEqual([]);
    expect(v.next).toBe("Leisurely breakfast at the hotel");
    expect(v.lines).toEqual([]);
  });
  it("at 9:05 AM, the walk begun, breakfast and the check-out are behind you; the walk is under way", () => {
    const v = view(at(9, 5));
    expect(v.done).toEqual(["Check out · Saigon Hotel", "Leisurely breakfast at the hotel"]);
    expect(v.next).toBe("Walk to Independence Palace");
  });
  it("still ahead at 8:59 AM; behind you once the walk has begun, and for the rest of the day", () => {
    expect(view(at(8, 59)).done).not.toContain("Check out · Saigon Hotel");
    for (const now of [at(9, 5), at(12), at(16, 5), at(18)]) expect(view(now).done).toContain("Check out · Saigon Hotel");
  });
  const doneOf = (rows: any[], now: number) => { const sorted = G.sortDay(rows, VN, true); const s = G.doneThrough(sorted, "Pat", now, { tripZone: VN, staysTonight: true }); return sorted.filter((i: any) => s.has(i.id)).map((i: any) => i.title); };
  it("a day whose only hours are meals: the check-out is behind you at noon", () => {
    const rows = [d20("meal", "Breakfast", { time: "08:00" }), d20("meal", "Lunch by the river", { time: "12:30" }), d20("checkout", "Check out · Saigon Hotel")];
    expect(doneOf(rows, at(11, 30))).toEqual(["Breakfast"]);
    expect(doneOf(rows, at(12, 5))).toEqual(["Check out · Saigon Hotel", "Breakfast"]);
  });
  it("a check-out with an hour of its own: behind you at that hour, or once the day has moved on, never for breakfast", () => {
    const late = [d20("meal", "Breakfast", { time: "08:00" }), d20("meal", "Lunch by the river", { time: "12:30" }), d20("checkout", "Check out · Saigon Hotel", { time: "13:00" })];
    expect(doneOf(late, at(8, 30))).toEqual([]);
    expect(doneOf(late, at(9, 5))).toEqual(["Breakfast"]);
    expect(doneOf(late, at(12, 45))).not.toContain("Check out · Saigon Hotel");
    expect(doneOf(late, at(13, 5))).toContain("Check out · Saigon Hotel");
    const walk = [...DEC20.slice(0, 5), d20("checkout", "Check out · Saigon Hotel", { time: "11:00" })];
    expect(doneOf(walk, at(8, 30))).toEqual([]);
    expect(doneOf(walk, at(9, 5))).not.toContain("Walk to Independence Palace");
    expect(doneOf(walk, at(9, 5))).toContain("Check out · Saigon Hotel");
  });
  it("a line she named for the night is not behind you in the evening, and keeps its place after the lunch it follows", () => {
    const d24 = mk("2026-12-24", VN);
    const rows = [d24("tour", "Christmas shopping night", { sourceRef: "plan:day:2026-12-24:line:2" }), d24("meal", "Tầm Vị", { time: "13:00", sourceRef: "plan:day:2026-12-24:line:1" })];
    expect(G.sortDay(rows, VN, true).map((i: any) => i.title)).toEqual(["Tầm Vị", "Christmas shopping night"]);
    // (Batch 250: a timed line that a line with no time follows stays under way its first thirty minutes)
    expect(doneOf(rows, at(13, 5))).toEqual([]);
    for (const now of [at(13, 30), at(18), at(19, 15), at(23)]) expect(doneOf(rows, now)).toEqual(["Tầm Vị"]);
    // (a line with no such word, on a day with no check-in, is behind you at 6:00 PM as before)
    const plain = [d24("tour", "Christmas shopping", { sourceRef: "plan:day:2026-12-24:line:2" }), d24("meal", "Tầm Vị", { time: "13:00", sourceRef: "plan:day:2026-12-24:line:1" })];
    expect(doneOf(plain, at(17, 55))).toEqual(["Tầm Vị"]);
    expect(doneOf(plain, at(18))).toEqual(["Tầm Vị", "Christmas shopping"]);
    // (a hotel whose name has the word is no evening line: its check-in still closes the day's lines)
    expect(G.planTailIndex(G.sortDay([d24("checkin", "Check in · Night Owl Inn"), d24("tour", "Old town walk")], VN, true))).toBe(2);
  });
});
