/**
 * The weather page's rows (Ken, Dec 11 2026: "a single tap somewhere off of the overview that gives detailed high and
 * low temperatures… The notes should be simply what is happening that day in brief form"). Read straight from the
 * phone's own file, as usual-highs-phone.test.ts does. The rows below copy the titles Wander writes for the plan's own
 * flights, trains and day lines; the lows are written here from Backroads's printed table and the station tables, not
 * from the file under test.
 */
import { describe, it, expect } from "vitest";

const { dayMove, dayFirstLine, dayNote, placeTown, rowWeather, weatherStays } = await import("../../frontend/src/lib/weatherDays.ts");
const { usualLow, usualHigh } = await import("../../frontend/src/lib/usualHighs.ts");

const TOWNS = ["Hanoi", "Ho Chi Minh City", "Hué", "Hoi An", "Siem Reap", "Shiga Kogen", "Tokyo"];
let n = 0;
const item = (date: string, kind: string, title: string, o: Record<string, unknown> = {}) =>
  ({ id: `i${++n}`, date: `${date}T00:00:00.000Z`, time: null, endTime: null, timeZone: null, kind, title, detail: null, forWhom: "Everyone", place: null, confirmation: null, link: null, source: "Wander's plan", sourceRef: null, ...o }) as any;
const line = (date: string, k: number, title: string, kind = "plan", o: Record<string, unknown> = {}) => item(date, kind, title, { sourceRef: `plan:day:${date}:line:${k}`, ...o });
const KL = "Ken & Larisa";

const ITEMS = [
  item("2026-12-14", "flight", "DL 7861 · San Francisco (SFO) → Seoul Incheon (ICN)", { time: "11:45", forWhom: KL }),
  item("2026-12-15", "flight", "Land at Seoul Incheon (ICN) · DL 7861", { time: "17:40", forWhom: KL }),
  item("2026-12-15", "flight", "DL 7807 · Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "18:45", forWhom: KL }),
  line("2026-12-16", 1, "Explore Hanoi, Hoàn Kiếm Lake, Old Quarter"),
  item("2026-12-18", "flight", "VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3", { time: "10:00", forWhom: KL }),
  line("2026-12-18", 1, "Michelin food tour, booked on Viator", "tour", { time: "18:00" }),
  line("2026-12-20", 1, "Leisurely breakfast at Hôtel des Arts", "meal", { time: "08:00" }),
  line("2026-12-20", 8, "GrabCar to airport", "travel", { time: "16:00" }),
  item("2026-12-20", "flight", "VN 258 · Ho Chi Minh City (SGN), Terminal 3 → Hanoi Noi Bai (HAN), Terminal 1", { time: "19:00", forWhom: KL }),
  item("2026-12-23", "flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "09:10", forWhom: "Sam" }),
  line("2026-12-23", 1, "Aquarium and shopping at Lotte Mall West Lake", "plan", { forWhom: "Sam" }),
  line("2026-12-26", 1, "Shuttle to Hanoi airport, 45 minutes", "travel"),
  line("2026-12-26", 2, "Flight to Hué, 1 hour (the time can change)", "travel"),
  line("2026-12-26", 3, "Bike fitting and safety talk"),
  item("2027-01-01", "flight", "PG908 · Siem Reap–Angkor (SAI) → Bangkok Suvarnabhumi (BKK)", { time: "19:25", forWhom: "Ken, Larisa & Sam" }),
  item("2027-01-01", "flight", "JL034 · Bangkok Suvarnabhumi (BKK) → Tokyo Haneda (HND), Terminal 3", { time: "22:05", forWhom: "Ken, Larisa & Sam" }),
  line("2027-01-01", 1, "Early shuttle to Angkor Wat; guided walk, 1½ hours", "travel"),
  line("2027-01-01", 3, "Farewell brunch"),
  item("2027-01-02", "train", "Haneda → Tokyo Station", { forWhom: "Ken, Larisa & Sam" }),
  item("2027-01-02", "flight", "Land at Tokyo Haneda (HND), Terminal 3 · JL034", { time: "05:40", forWhom: "Ken, Larisa & Sam" }),
  item("2027-01-02", "train", "Kagayaki 525 · Tokyo Station → Nagano", { time: "08:33", forWhom: "Ken, Larisa & Sam" }),
  item("2027-01-02", "travel", "Nagano Station East Exit, bus stop 23 → Shigakogen Prince Hotel East Building", { time: "11:15", forWhom: "Ken, Larisa & Sam" }),
  item("2027-01-04", "checkin", "Check in · Nowhere", { forWhom: "Nobody Here" }),
];

describe("where the day goes", () => {
  it("a flight of yours is said 'Fly to' its town, with no clock time", () => {
    expect(dayMove(ITEMS, "2026-12-18", "Ken", TOWNS)).toBe("Fly to Ho Chi Minh City");
    expect(dayMove(ITEMS, "2026-12-15", "Larisa", TOWNS)).toBe("Fly to Hanoi");
    expect(dayMove(ITEMS, "2026-12-14", "Ken", TOWNS)).toBe("Fly to Seoul Incheon");
  });
  it("two flights in a day are one move, to the last place", () => {
    expect(dayMove(ITEMS, "2027-01-01", "Sam", TOWNS)).toBe("Fly to Tokyo");
  });
  it("a named train is 'Train to'; the ride from the airport and the bus are not moves; a landing is not a move", () => {
    expect(dayMove(ITEMS, "2027-01-02", "Ken", TOWNS)).toBe("Train to Nagano");
  });
  it("a flight that is someone else's is not yours", () => {
    expect(dayMove(ITEMS, "2026-12-18", "Julie", TOWNS)).toBeNull();
    expect(dayMove(ITEMS, "2026-12-23", "Ken", TOWNS)).toBeNull();
    expect(dayMove(ITEMS, "2026-12-23", "Sam", TOWNS)).toBe("Fly to Hanoi");
  });
  it("her line that is itself a flight is said up to its first comma", () => {
    expect(dayMove(ITEMS, "2026-12-26", "Andy", TOWNS)).toBe("Flight to Hué");
  });
  it("a place's code and terminal go; a trip town it begins with is used", () => {
    expect(placeTown("Hanoi Noi Bai (HAN), Terminal 1", TOWNS)).toBe("Hanoi");
    expect(placeTown("San Francisco (SFO)", TOWNS)).toBe("San Francisco");
    expect(placeTown("Tokyo Station", TOWNS)).toBe("Tokyo");
    expect(placeTown("Hanoians Café", TOWNS)).toBe("Hanoians Café");
  });
});

describe("the day's first thing", () => {
  it("the first plan line that is yours and not a ride, as written", () => {
    expect(dayFirstLine(ITEMS, "2026-12-16", "Ken")).toBe("Explore Hanoi, Hoàn Kiếm Lake, Old Quarter");
    expect(dayFirstLine(ITEMS, "2026-12-26", "Ken")).toBe("Bike fitting and safety talk");
    expect(dayFirstLine(ITEMS, "2027-01-01", "Ken")).toBe("Farewell brunch");
    expect(dayFirstLine(ITEMS, "2026-12-20", "Ken")).toBe("8:00 AM Leisurely breakfast at Hôtel des Arts");
  });
  it("a line that is someone else's is not yours; a day with no line has none", () => {
    expect(dayFirstLine(ITEMS, "2026-12-23", "Ken")).toBeNull();
    expect(dayFirstLine(ITEMS, "2027-01-04", "Ken")).toBeNull();
  });
});

describe("the note", () => {
  it("where the day goes, then its first thing", () => {
    expect(dayNote(ITEMS, "2026-12-18", "Ken", TOWNS)).toBe("Fly to Ho Chi Minh City · 6:00 PM Michelin food tour, booked on Viator");
    expect(dayNote(ITEMS, "2026-12-26", "Julie", TOWNS)).toBe("Flight to Hué · Bike fitting and safety talk");
    expect(dayNote(ITEMS, "2027-01-02", "Sam", TOWNS)).toBe("Train to Nagano");
  });
  it("a day with nothing of yours has an empty note", () => {
    expect(dayNote(ITEMS, "2027-01-04", "Ken", TOWNS)).toBe("");
  });
});

describe("the average lows", () => {
  it("Backroads's three towns read as its table prints them (Dec / Jan)", () => {
    expect([usualLow("Hanoi", "2026-12-16"), usualLow("Hanoi", "2027-01-01")]).toEqual([60, 58]);
    expect([usualLow("Da Nang", "2026-12-28"), usualLow("Hoi An", "2027-01-01")]).toEqual([68, 67]);
    expect([usualLow("Siem Reap", "2026-12-30"), usualLow("Siem Reap", "2027-01-01")]).toEqual([69, 68]);
  });
  it("the others from their stations: Hué, Ho Chi Minh City, Tokyo", () => {
    expect([usualLow("Huế", "2026-12-27"), usualLow("HCMC", "2026-12-19"), usualLow("Tokyo", "2027-01-07")]).toEqual([66, 75, 34]);
  });
  it("Shiga Kogen from the archive at the trip's own point (no station): 15 in December, 9 in January", () => {
    expect([usualLow("Shiga Kogen", "2026-12-31"), usualLow("Shiga Kogen", "2027-01-03")]).toEqual([15, 9]);
  });
  it("each low sits below its town's high; a month or town Wander holds none for has none", () => {
    for (const t of ["Hanoi", "Hoi An", "Siem Reap", "Hué", "Ho Chi Minh City", "Tokyo", "Shiga Kogen"])
      for (const d of ["2026-12-20", "2027-01-05"]) { const lo = usualLow(t, d); if (lo != null) expect(lo).toBeLessThan(usualHigh(t, d)!); }
    expect(usualLow("Hanoi", "2026-11-30")).toBeNull();
    expect(usualLow("Bangkok", "2026-12-20")).toBeNull();
    expect(usualLow(null, "2026-12-20")).toBeNull();
  });
});

describe("a row's numbers are the calendar square's", () => {
  const fc = { hi: 72, lo: 63, rain: 40, code: 61, at: "x" } as any;
  it("a forecast gives its high, low and chance of rain", () => {
    expect(rowWeather({ date: "2026-12-16", today: "2026-12-11", forecast: fc, settled: true, town: "Hanoi" })).toMatchObject({ kind: "forecast", hi: 72, lo: 63, rain: 40 });
  });
  it("past the forecast's reach: the average high and low", () => {
    expect(rowWeather({ date: "2027-01-01", today: "2026-12-11", settled: false, town: "Siem Reap" })).toEqual({ kind: "usual", hi: 90, lo: 68 });
  });
  it("a near day with no forecast waits until the forecast has answered, as a square does", () => {
    expect(rowWeather({ date: "2026-12-16", today: "2026-12-11", settled: false, town: "Hanoi" })).toBeNull();
    expect(rowWeather({ date: "2026-12-16", today: "2026-12-11", settled: true, town: "Hanoi" })).toEqual({ kind: "usual", hi: 71, lo: 60 });
  });
  it("a day that is past has none", () => {
    expect(rowWeather({ date: "2026-12-10", today: "2026-12-11", forecast: fc, settled: true, town: "Hanoi" })).toBeNull();
  });
});

describe("the page's stays and lines (Batch 175: the whole trip at a glance)", () => {
  const hanoi = { id: "h" }, hcmc = { id: "s" }, shiga = { id: "k" };
  const f = (hi: number, lo: number, rain: number) => ({ kind: "forecast", hi, lo, rain, forecast: {} }) as any;
  const u = (hi: number, lo: number) => ({ kind: "usual", hi, lo }) as any;
  const day = (date: string, city: any, w: any, away = false) => ({ date, city, w, note: "", guided: false, away });
  const trip = [
    day("2026-12-14", hanoi, null, true),
    day("2026-12-15", hanoi, f(73, 67, 76)), day("2026-12-16", hanoi, f(71, 61, 39)),
    day("2026-12-18", hcmc, f(93, 78, 33)), day("2026-12-19", hcmc, f(94, 78, 31)),
    day("2026-12-20", hanoi, f(62, 55, 27)),
    day("2027-01-02", shiga, u(22, 9)), day("2027-01-03", shiga, u(22, 9)), day("2027-01-04", shiga, u(22, 9)),
  ];
  const stays = weatherStays(trip);
  it("a stay is the nights in one town in a row; a town met again is a new stay", () => {
    expect(stays.map((s) => [s.travelling ? "travelling" : s.city?.id, s.first, s.last])).toEqual([
      ["travelling", "2026-12-14", "2026-12-14"], ["h", "2026-12-15", "2026-12-16"], ["s", "2026-12-18", "2026-12-19"],
      ["h", "2026-12-20", "2026-12-20"], ["k", "2027-01-02", "2027-01-04"],
    ]);
  });
  it("forecast days are a line each; days showing the same monthly average are one line that keeps each day", () => {
    expect(stays[1].lines.map((l) => l.days.length)).toEqual([1, 1]);
    expect(stays[4].lines.length).toBe(1);
    expect(stays[4].lines[0].days.map((d) => d.date)).toEqual(["2027-01-02", "2027-01-03", "2027-01-04"]);
  });
  it("averages that differ are separate lines; a forecast never joins an average", () => {
    const s = weatherStays([day("2026-12-26", hanoi, f(78, 63, 82)), day("2026-12-27", hanoi, u(75, 66)), day("2026-12-28", hanoi, u(75, 68))]);
    expect(s[0].lines.map((l) => l.days.length)).toEqual([1, 1, 1]);
  });
  it("a day whose forecast has not answered yet stays in its town, never 'Travelling'", () => {
    const s = weatherStays([day("2026-12-15", hanoi, null), day("2026-12-16", hanoi, f(71, 61, 39))]);
    expect(s.length).toBe(1);
    expect(s[0].travelling).toBe(false);
  });
});
