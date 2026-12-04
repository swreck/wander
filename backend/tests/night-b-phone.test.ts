/**
 * Deploy B, a day with no clock (Nov 29 2026). A tour's itinerary gives a day's lines in order and no start times, so
 * "Next" had nothing to say all day ("Nothing more with a time today." at 7 AM). On a plan trip the day is put in the
 * order it is lived, and a line with no time is behind you only when something after it is known to be behind you.
 * Nothing is guessed from the hour alone, except the evening cut Ken set on Oct 10 ("given the time of day that you
 * know… you would know that I was already in Hakata at the hotel").
 * The lines are the itinerary's own, as the plan holds them. People from another family are the made-up "Mira";
 * the third person on the flights home is the made-up "Kai". Rows are given in the server's order: lines with a
 * time first, by the clock, then the lines with no time in the plan's order.
 */
import { describe, it, expect } from "vitest";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const G: any = await import("../../frontend/src/lib/guideDisplay.ts");

const VN = "Asia/Ho_Chi_Minh", KH = "Asia/Phnom_Penh", JP = "Asia/Tokyo";
const ALL = "Everyone", KL = "Ken & Larisa", KLK = "Ken, Larisa & Kai";
const TOUR = "Backroads' itinerary", HERS = "Larisa's notes";
let n = 0;
const mk = (date: string, zone: string) => (kind: string, title: string, o: any = {}): any =>
  ({ id: `b${n++}`, kind, title, detail: null, time: null, endTime: null, timeZone: zone, forWhom: ALL, source: TOUR, sortOrder: n, date: `${date}T00:00:00.000Z`, ...o });
const titles = (l: any[]) => l.map((i) => i.title);
const at = (h: number, m = 0) => h * 60 + m;
const view = (rows: any[], zone: string, me: string, now: number, staysTonight: boolean) => {
  const sorted = G.sortDay(rows, zone, true);
  const t = G.todayInOrder(sorted, me, now, { tripZone: zone, staysTonight });
  const done = G.doneThrough(sorted, me, now, { tripZone: zone, staysTonight });
  return { sorted, done: sorted.filter((i: any) => done.has(i.id)).map((i: any) => i.title), lines: titles(t.lines), next: t.nextTimed ? t.nextTimed.title : null };
};

// Dec 26: Hanoi to Hué, a morning flight
const d26 = mk("2026-12-26", VN);
const DEC26 = [
  d26("checkout", "Check out · Sofitel Legend Metropole Hanoi"),
  d26("travel", "Shuttle to Hanoi airport, 45 minutes"),
  d26("travel", "Flight to Hué, 1 hour (the time can change)", { detail: "Vietnam Airlines (Backroads books it)\nA morning flight, about 1 hour, after a 45-minute shuttle. Backroads says the airline often changes the time." }),
  d26("tour", "Bike fitting and safety talk"),
  d26("tour", "Biking, 29 miles (600 ft of climbing), ending at Azerai La Résidence"),
  d26("checkin", "Check in · Azerai La Résidence Hué"),
  d26("tour", "Optional: guided walk of the Royal Citadel, 1 hour"),
  d26("meal", "Dinner on your own at the hotel's restaurant"),
];
// Dec 27: a second day in Hué, no hotel change
const d27 = mk("2026-12-27", VN);
const DEC27 = [
  d27("tour", "Biking, 19 miles (700 ft of climbing) or 37 miles (900 ft); the Perfume River crossing is by dragon boat"),
  d27("tour", "Khai Dinh Mausoleum guided walk, 30 minutes"),
  d27("meal", "Lunch, then ride back to the hotel; pool or spa (spa not included)"),
  d27("meal", "Dinner together"),
];
// Dec 30: Hoi An to Siem Reap, an evening flight
const d30 = mk("2026-12-30", VN);
const DEC30 = [
  d30("checkout", "Check out · Four Seasons Resort The Nam Hai"),
  d30("tour", "Biking, 13 miles (300 ft of climbing) or 19 miles (400 ft)"),
  d30("tour", "Hoi An cooking class, 1 hour, which is also lunch"),
  d30("travel", "Shuttle to Danang airport, 45 minutes"),
  d30("travel", "Flight to Siem Reap, 2 hours (the time can change)", { detail: "Backroads books it\nAn evening flight, about 2 hours; 45-minute shuttle to Danang airport, 1½ hours from Siem Reap airport to Raffles. The time can change." }),
  d30("travel", "Shuttle to Raffles Grand Hotel d'Angkor, 1½ hours"),
  d30("checkin", "Check in · Raffles Grand Hotel d'Angkor"),
  d30("meal", "Dinner"),
];
// Jan 1: the tour ends; three people fly on in the evening
const j1 = mk("2027-01-01", KH);
const JAN1 = [
  j1("flight", "PG908 · Siem Reap–Angkor (SAI) → Bangkok Suvarnabhumi (BKK)", { time: "19:25", forWhom: KLK, source: HERS }),
  j1("flight", "JL034 · Bangkok Suvarnabhumi (BKK) → Tokyo Haneda (HND), Terminal 3", { time: "22:05", timeZone: "Asia/Bangkok", forWhom: KLK, source: HERS }),
  j1("checkout", "Check out · Raffles Grand Hotel d'Angkor"),
  j1("tour", "Early shuttle to Angkor Wat; guided walk, 1½ hours"),
  j1("tour", "Biking, 13 miles, back to Raffles"),
  j1("meal", "Farewell brunch"),
  j1("travel", "Shuttle to Siem Reap airport, 1½ hours"),
  j1("plan", "Backroads ends at 11 am at Raffles, or 12:30 pm at Siem Reap–Angkor airport."),
];
// Dec 25: the tour begins at a 10:30 meeting; two people leave their own hotel first
const d25 = mk("2026-12-25", VN);
const DEC25 = [
  d25("meeting", "Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi", { time: "10:30" }),
  d25("checkout", "Check out · Hanoi Solis Hotel", { forWhom: KL, source: HERS }),
  d25("tour", "Trip orientation"),
  d25("tour", "Walk through the Old Quarter, with lunch at a local restaurant"),
  d25("tour", "Cyclo ride through the Old Quarter, 30 minutes"),
  d25("tour", "Trúc Bach walk, 1.5 miles, ending at Quán Thánh Temple"),
  d25("tour", "Optional: Hoa Lo Prison with the local guide, or a shuttle back to the hotel"),
  d25("checkin", "Check in · Sofitel Legend Metropole Hanoi"),
  d25("tour", "Free time, then dinner together"),
];
// Jan 7: the mountain hotel to Tokyo by bus and train; the rooms in Tokyo open at 3 PM, hours before anyone can be there
const j7 = mk("2027-01-07", JP);
const JAN7 = [
  j7("checkout", "Check out · Shigakogen Prince Hotel", { time: "11:00", forWhom: KLK, source: HERS }),
  j7("checkin", "Check in · Marunouchi Hotel", { time: "15:00", forWhom: KL, source: HERS }),
  j7("travel", "Prince Hotel East → Nagano Station", { time: "16:10", endTime: "17:59", forWhom: KLK, source: HERS }),
  j7("train", "Kagayaki 514 · Nagano → Tokyo Station", { time: "19:05", endTime: "20:23", forWhom: KLK, source: HERS }),
  j7("checkin", "Check in · Marunouchi Hotel (Kai)", { forWhom: "Kai", source: HERS }),
];
// Dec 15: land in Seoul, fly on to Hanoi; the room has been open since 3 PM
const d15 = mk("2026-12-15", VN);
const DEC15 = [
  d15("checkin", "Check in · InterContinental Hanoi Westlake", { time: "15:00", forWhom: KL, source: HERS }),
  d15("flight", "Land at Seoul Incheon (ICN) · DL 7861", { time: "17:40", timeZone: "Asia/Seoul", forWhom: KL, source: HERS }),
  d15("flight", "DL 7807 · Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "18:45", timeZone: "Asia/Seoul", forWhom: KL, source: HERS }),
];
// Jan 2: land at 5:40 AM; the ride into the city has no time
const j2 = mk("2027-01-02", JP);
const JAN2 = [
  j2("flight", "Land at Tokyo Haneda (HND), Terminal 3 · JL034", { time: "05:40", forWhom: KLK, source: HERS }),
  j2("train", "Kagayaki 507 · Tokyo Station → Nagano", { time: "09:20", endTime: "10:44", forWhom: KLK, source: HERS }),
  j2("travel", "Nagano Station East Exit, bus stop 23 → Shigakogen Prince Hotel East Building", { time: "11:15", endTime: "12:51", forWhom: KLK, source: HERS }),
  j2("checkin", "Check in · Shigakogen Prince Hotel", { time: "15:00", forWhom: KLK, source: HERS }),
  j2("train", "Haneda → Tokyo Station", { forWhom: KLK, source: HERS }),
];

describe("B/A4. a plan trip's day in the order it is lived", () => {
  it("Dec 25: the tour's lines follow the 10:30 meeting; a check-out still comes first", () => {
    expect(titles(G.sortDay(DEC25, VN, true))).toEqual([
      "Check out · Hanoi Solis Hotel", "Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi", "Trip orientation",
      "Walk through the Old Quarter, with lunch at a local restaurant", "Cyclo ride through the Old Quarter, 30 minutes",
      "Trúc Bach walk, 1.5 miles, ending at Quán Thánh Temple", "Optional: Hoa Lo Prison with the local guide, or a shuttle back to the hotel",
      "Check in · Sofitel Legend Metropole Hanoi", "Free time, then dinner together",
    ]);
  });
  it("a trip read from a sheet keeps the order it had (the plan rule is never applied to it)", () => {
    expect(titles(G.sortDay(DEC25, VN, false))).toEqual([
      "Check out · Hanoi Solis Hotel", "Trip orientation", "Walk through the Old Quarter, with lunch at a local restaurant",
      "Cyclo ride through the Old Quarter, 30 minutes", "Trúc Bach walk, 1.5 miles, ending at Quán Thánh Temple",
      "Optional: Hoa Lo Prison with the local guide, or a shuttle back to the hotel", "Check in · Sofitel Legend Metropole Hanoi",
      "Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi", "Free time, then dinner together",
    ]);
    expect(titles(G.sortDay(JAN7, JP, false)).slice(0, 3)).toEqual(["Check out · Shigakogen Prince Hotel", "Check in · Marunouchi Hotel (Kai)", "Check in · Marunouchi Hotel"]);
  });
  it("Jan 7: both check-ins come after the train that brings them to Tokyo", () => {
    expect(titles(G.sortDay(JAN7, JP, true))).toEqual([
      "Check out · Shigakogen Prince Hotel", "Prince Hotel East → Nagano Station", "Kagayaki 514 · Nagano → Tokyo Station",
      "Check in · Marunouchi Hotel", "Check in · Marunouchi Hotel (Kai)",
    ]);
  });
  it("Dec 15: the check-in comes after the flight to Hanoi, never between the two flights", () => {
    expect(titles(G.sortDay(DEC15, VN, true))).toEqual([
      "Land at Seoul Incheon (ICN) · DL 7861", "DL 7807 · Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", "Check in · InterContinental Hanoi Westlake",
    ]);
  });
  it("Jan 2: the ride with no time follows the landing; a check-in whose hour comes after the rides keeps its hour", () => {
    expect(titles(G.sortDay(JAN2, JP, true))).toEqual([
      "Land at Tokyo Haneda (HND), Terminal 3 · JL034", "Haneda → Tokyo Station", "Kagayaki 507 · Tokyo Station → Nagano",
      "Nagano Station East Exit, bus stop 23 → Shigakogen Prince Hotel East Building", "Check in · Shigakogen Prince Hotel",
    ]);
  });
  it("days with no times at all keep the plan's own order", () => {
    expect(titles(G.sortDay(DEC26, VN, true))).toEqual(titles(DEC26));
    expect(titles(G.sortDay(DEC30, VN, true))).toEqual(titles(DEC30));
    expect(titles(G.sortDay(JAN1, KH, true))).toEqual([...titles(JAN1).slice(2), ...titles(JAN1).slice(0, 2)]);
  });
});

describe("B/C1. what is behind you, and what today still holds, on a day with no clock", () => {
  for (const me of ["Ken", "Mira"]) {
    it(`Dec 26, ${me}: at 7 AM and 1 PM nothing is behind you and the whole day is listed`, () => {
      for (const now of [at(7), at(13)]) {
        const v = view(DEC26, VN, me, now, true);
        expect(v.done).toEqual([]);
        expect(v.lines).toEqual(titles(DEC26));
        expect(v.next).toBeNull();
      }
    });
    it(`Dec 26, ${me}: at 6 PM and 9:30 PM the day through the check-in is behind you; the walk and dinner remain`, () => {
      for (const now of [at(18), at(21, 30)]) {
        const v = view(DEC26, VN, me, now, true);
        expect(v.done).toEqual(titles(DEC26).slice(0, 6));
        expect(v.lines).toEqual(["Optional: guided walk of the Royal Citadel, 1 hour", "Dinner on your own at the hotel's restaurant"]);
      }
    });
    it(`Dec 30, ${me}: an evening flight is ahead of the check-in, so nothing is ever marked behind you`, () => {
      for (const now of [at(7), at(13), at(18), at(21, 30)]) {
        const v = view(DEC30, VN, me, now, true);
        expect(v.done).toEqual([]);
        expect(v.lines).toEqual(titles(DEC30));
      }
    });
    it(`Dec 27, ${me}: a second day at the same hotel; by 6 PM only dinner remains`, () => {
      expect(view(DEC27, VN, me, at(13), true).done).toEqual([]);
      const v = view(DEC27, VN, me, at(18), true);
      expect(v.done).toEqual(titles(DEC27).slice(0, 3));
      expect(v.lines).toEqual(["Dinner together"]);
      // (with no bed here tonight, the hour alone says nothing)
      expect(view(DEC27, VN, me, at(18), false).done).toEqual([]);
    });
  }
  it("Jan 1, Ken: the day's lines come before the 7:25 PM flight; once it has left they are all behind him", () => {
    const untimed = titles(JAN1).slice(2);
    for (const now of [at(7), at(13), at(18)]) {
      const v = view(JAN1, KH, "Ken", now, false);
      expect(v.done).toEqual([]);
      expect(v.lines).toEqual(untimed);
      expect(v.next).toBe("PG908 · Siem Reap–Angkor (SAI) → Bangkok Suvarnabhumi (BKK)");
    }
    const late = view(JAN1, KH, "Ken", at(21, 30), false);
    expect(late.done).toEqual([...untimed, "PG908 · Siem Reap–Angkor (SAI) → Bangkok Suvarnabhumi (BKK)"]);
    expect(late.lines).toEqual([]);
    expect(late.next).toBe("JL034 · Bangkok Suvarnabhumi (BKK) → Tokyo Haneda (HND), Terminal 3");
  });
  it("Jan 1, Mira: the flights are not hers; her day is the tour's lines, and nothing says they are over", () => {
    for (const now of [at(7), at(13), at(18), at(21, 30)]) {
      const v = view(JAN1, KH, "Mira", now, false);
      expect(v.done).toEqual([]);
      expect(v.lines).toEqual(titles(JAN1).slice(2));
      expect(v.next).toBeNull();
    }
  });
  it("Dec 25: before the meeting, the meeting is next (a check-out alone is no list); after it, the tour's lines", () => {
    const early = view(DEC25, VN, "Ken", at(9), true);
    expect(early.done).toEqual([]);
    expect(early.lines).toEqual([]);
    expect(early.next).toBe("Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi");
    expect(view(DEC25, VN, "Mira", at(9), true).next).toBe("Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi");
    const after = view(DEC25, VN, "Ken", at(11), true);
    expect(after.done).toEqual(["Check out · Hanoi Solis Hotel", "Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi"]);
    expect(after.lines).toEqual(titles(DEC25).slice(2));
    expect(after.next).toBeNull();
    // (Mira has no check-out that morning)
    expect(view(DEC25, VN, "Mira", at(11), true).done).toEqual(["Meet the Backroads leaders · Bamboo Bar, Sofitel Legend Metropole Hanoi"]);
    const evening = view(DEC25, VN, "Ken", at(18, 30), true);
    expect(evening.lines).toEqual(["Free time, then dinner together"]);
  });
  it("Jan 2, Ken at 7 AM: landed; the ride into the city is listed, then the 9:20 train is next", () => {
    const v = view(JAN2, JP, "Ken", at(7), true);
    expect(v.done).toEqual(["Land at Tokyo Haneda (HND), Terminal 3 · JL034"]);
    expect(v.lines).toEqual(["Haneda → Tokyo Station"]);
    expect(v.next).toBe("Kagayaki 507 · Tokyo Station → Nagano");
  });
  it("Jan 2 at 1 PM: only the check-in is left; a hotel line alone is no list", () => {
    const v = view(JAN2, JP, "Ken", at(13), true);
    expect(v.lines).toEqual([]);
    expect(v.next).toBeNull();
  });
  it("a check-in is never behind you while a ride before it is still running, or after a flight that day", () => {
    // Jan 7 at 6:30 PM: the bus is in, the 7:05 PM train has not left
    const v = view(JAN7, JP, "Ken", at(18, 30), true);
    expect(v.done).toEqual(["Check out · Shigakogen Prince Hotel", "Prince Hotel East → Nagano Station"]);
    // …at 8 PM the train has left and is still running: the check-in is ahead
    expect(view(JAN7, JP, "Ken", at(20), true).done).not.toContain("Check in · Marunouchi Hotel");
    // …at 8:30 PM it is in
    expect(view(JAN7, JP, "Ken", at(20, 30), true).done).toContain("Check in · Marunouchi Hotel");
    // Dec 15 at 8 PM Vietnam time: in the air to Hanoi; the check-in is ahead
    const d = view(DEC15, VN, "Ken", at(20), true);
    expect(d.done).toEqual(["Land at Seoul Incheon (ICN) · DL 7861", "DL 7807 · Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)"]);
  });
  it("a to-do with a last day is never the start of the evening, and never behind you", () => {
    // (deploy C's importer writes "last day to cancel" rows on the day they fall due; one in the middle of a tour's
    // lines must not carry the lines after it to the end of the day, and a passed hour must never fold it away)
    const d = mk("2026-12-27", VN);
    const rows = [
      d("deadline", "Last day to change the Jan 2 train seats", { time: "09:00", source: HERS }),
      d("tour", "Morning ride"), d("deadline", "Last day to cancel the Tokyo hotel free", { source: HERS }),
      d("tour", "Afternoon walk"), d("meal", "Dinner together"),
    ];
    const sorted = G.sortDay(rows, VN, true);
    expect(titles(sorted)).toEqual(["Morning ride", "Afternoon walk", "Last day to change the Jan 2 train seats", "Dinner together", "Last day to cancel the Tokyo hotel free"]);
    const v = view(rows, VN, "Ken", at(18), true);
    expect(v.done).toEqual(["Morning ride", "Afternoon walk"]);
    expect(v.lines).toEqual(["Dinner together"]);
  });
});

// (Dec 4 2026, Batch 141) A day written by hand gives its lines in order and some of them a time: "City exploration…, 4p
// cooking class" · "1pm Tam Vi, Christmas Shopping Night". The importer writes each line with its place in that order
// (sourceRef "plan:day:<date>:line:<n>"). A line with no time follows the timed line written before it; one written
// before every timed line still opens the day. Rows are given in the server's order, as above.
describe("B/141. a day whose own lines carry a time keeps the order they were written in", () => {
  const SHEET = "Larisa's sheet";
  const ln = (date: string, n: number) => ({ source: SHEET, forWhom: null, sourceRef: `plan:day:${date}:line:${n}` });
  it("Dec 24: the line with no time comes after the 1:00 PM line it was written after", () => {
    const d = mk("2026-12-24", VN);
    const rows = [d("tour", "Tầm Vị", { time: "13:00", ...ln("2026-12-24", 1) }), d("tour", "Christmas shopping night", ln("2026-12-24", 2))];
    expect(titles(G.sortDay(rows, VN, true))).toEqual(["Tầm Vị", "Christmas shopping night"]);
    // at 10 AM the 1:00 PM line is next; at 3 PM it is behind you and the line after it is what the day still holds
    expect(view(rows, VN, "Ken", at(10), true).next).toBe("Tầm Vị");
    const v = view(rows, VN, "Ken", at(15), true);
    expect(v.done).not.toContain("Christmas shopping night");
    expect(v.lines).toContain("Christmas shopping night");
  });
  it("Dec 22: a line written before the 4:00 PM line still opens the day", () => {
    const d = mk("2026-12-22", VN);
    const rows = [d("tour", "Cooking class", { time: "16:00", ...ln("2026-12-22", 2) }), d("tour", "City exploration, coffee on Train Street", ln("2026-12-22", 1))];
    expect(titles(G.sortDay(rows, VN, true))).toEqual(["City exploration, coffee on Train Street", "Cooking class"]);
    expect(view(rows, VN, "Ken", at(15, 30), true).next).toBe("Cooking class");
  });
  it("Dec 23: someone else's flight that morning moves neither line", () => {
    const d = mk("2026-12-23", VN);
    const rows = [
      d("flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "09:10", timeZone: "Asia/Seoul", forWhom: "Kai", source: SHEET, sourceRef: "plan:leg:in-kai" }),
      d("tour", "Foodie tour", { time: "17:00", ...ln("2026-12-23", 2) }),
      d("tour", "Aquarium and shopping", ln("2026-12-23", 1)),
    ];
    expect(titles(G.sortDay(rows, VN, true))).toEqual(["Aquarium and shopping", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", "Foodie tour"]);
  });
  it("five lines, two with a time: each line with none sits after the timed line before it, a dinner too", () => {
    const d = mk("2026-12-21", VN), on = (n: number) => ln("2026-12-21", n);
    const rows = [
      d("tour", "Silk street", { time: "09:00", ...on(1) }), d("tour", "Food tour and the train street", { time: "18:00", ...on(4) }),
      d("tour", "Market", on(2)), d("tour", "Silver street", on(3)), d("meal", "Dinner by the lake", on(5)),
      d("checkin", "Check in · Hanoi Solis Hotel", { forWhom: "Mira", source: SHEET, sourceRef: "plan:stay:solis-mira:in" }),
    ];
    const sorted = titles(G.sortDay(rows, VN, true));
    expect(sorted.filter((t: string) => !/^Check in/.test(t))).toEqual(["Silk street", "Market", "Silver street", "Food tour and the train street", "Dinner by the lake"]);
    const v = view(rows, VN, "Ken", at(19), true);
    expect(v.done).toEqual(expect.arrayContaining(["Silk street", "Market", "Silver street"]));
    expect(v.done).not.toContain("Dinner by the lake");
  });
  it("a tour day is untouched: its lines have their numbers and none has a time", () => {
    const withRefs = (rows: any[], date: string) => { let k = 0; return rows.map((r) => (["tour", "meal", "travel"].includes(r.kind) && !r.time ? { ...r, sourceRef: `plan:day:${date}:line:${++k}` } : r)); };
    expect(titles(G.sortDay(withRefs(DEC25, "2026-12-25"), VN, true))).toEqual(titles(G.sortDay(DEC25, VN, true)));
    expect(titles(G.sortDay(withRefs(DEC26, "2026-12-26"), VN, true))).toEqual(titles(DEC26));
    expect(titles(G.sortDay(withRefs(DEC30, "2026-12-30"), VN, true))).toEqual(titles(DEC30));
  });
  it("a trip read from a sheet is never put in this order", () => {
    const d = mk("2026-12-24", VN);
    const rows = [d("tour", "Tầm Vị", { time: "13:00", ...ln("2026-12-24", 1) }), d("tour", "Christmas shopping night", ln("2026-12-24", 2))];
    expect(titles(G.sortDay(rows, VN, false))).toEqual(["Christmas shopping night", "Tầm Vị"]);
  });
});
