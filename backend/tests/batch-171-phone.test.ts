/**
 * Batch 171 (Dec 10 2026): what the fresh re-check of Batch 169 found, as the phone's own rules. Pure functions read
 * straight from frontend/src, as batch-169-phone.test.ts does. Made-up people ("Kai") and made-up hotels.
 *  (1) the line I'm on stays current for an hour after it begins (a traveler's 5:00 PM food tour was "Earlier today" at 5:30)
 *  (2) a calendar square's spoken words say the sky it draws ("clear, 20% chance of rain" under a partly cloudy picture)
 *  (3) an airport is named as an airport ("Getting from Ho Chi Minh City to …")
 *  (4) a Vietnamese number is spaced the way it is said, and dialable ("842462708888" had no "+")
 */
import { describe, it, expect, beforeEach } from "vitest";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const P: any = await import("../../frontend/src/lib/planTrip.ts");
const G: any = await import("../../frontend/src/lib/guideDisplay.ts");
const W: any = await import("../../frontend/src/lib/forecastWords.ts");
const WB: any = await import("../src/services/forecastWords.ts");

const VN = "Asia/Ho_Chi_Minh", KR = "Asia/Seoul";
const day = (d: string) => `${d}T00:00:00.000Z`;
let n = 0;
const mk = (date: string, zone: string) => (kind: string, title: string, o: any = {}): any =>
  ({ id: `x${n++}`, kind, title, detail: null, time: null, endTime: null, timeZone: zone, forWhom: "Everyone", source: "Larisa's sheet", sortOrder: n, date: day(date), ...o });
const at = (h: number, m = 0) => h * 60 + m;
const O = { tripZone: VN, staysTonight: false };

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's sheet"], []); });

describe("(1) the line I'm on stays current for its first hour", () => {
  const d23 = mk("2026-12-23", VN);
  const flight = d23("flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "09:10", timeZone: KR, forWhom: "Kai" });
  const aquarium = d23("plan", "Aquarium and shopping at the mall", { forWhom: null, sourceRef: "plan:day:2026-12-23:line:1" });
  const tour = d23("tour", "Foodie tour", { time: "17:00", forWhom: null, sourceRef: "plan:day:2026-12-23:line:2" });
  const sorted = () => G.sortDay([aquarium, flight, tour], VN, true, "Kai");
  it("at 5:30 PM the tour is not behind him; the flight and the aquarium are", () => {
    const done = G.doneThrough(sorted(), "Kai", at(17, 30), O);
    expect(done.has(tour.id)).toBe(false);
    expect(done.has(aquarium.id)).toBe(true);
    expect(done.has(flight.id)).toBe(true);
  });
  it("at 5:30 PM the today list's timed line is the tour (Home says it as now)", () => {
    expect(G.todayInOrder(sorted(), "Kai", at(17, 30), O).nextTimed?.id).toBe(tour.id);
  });
  // (the tour is his last timed line of the day: it stays three hours, Batch 232r round two, the lead's ruling; a line
  // with a later one keeps its hour, below)
  it("at 6:00 PM, an hour on, the tour (his last line today) is still current; at 8:00 PM, three hours on, behind him", () => {
    expect(G.doneThrough(sorted(), "Kai", at(18, 0), O).has(tour.id)).toBe(false);
    expect(G.doneThrough(sorted(), "Kai", at(20, 0), O).has(tour.id)).toBe(true);
  });
  it("a line with its own end stays current until it", () => {
    const long = { ...tour, id: "long", endTime: "20:00" };
    const s = G.sortDay([aquarium, flight, long], VN, true, "Kai");
    expect(G.doneThrough(s, "Kai", at(19, 30), O).has("long")).toBe(false);
    expect(G.doneThrough(s, "Kai", at(20, 0), O).has("long")).toBe(true);
  });
  it("a later line of mine that has begun puts the earlier one behind me at once", () => {
    const drinks = d23("plan", "Drinks on the roof", { time: "17:20", forWhom: null, sourceRef: "plan:day:2026-12-23:line:3" });
    const s = G.sortDay([aquarium, flight, tour, drinks], VN, true, "Kai");
    const done = G.doneThrough(s, "Kai", at(17, 30), O);
    expect(done.has(tour.id)).toBe(true);
    expect(done.has(drinks.id)).toBe(false);
  });
  it("a line the day's untimed lines follow stays under way thirty minutes, then is behind me (Batch 250; Dec 25: the meeting, then the tour)", () => {
    const d25 = mk("2026-12-25", VN);
    const meet = d25("meeting", "Meet the leaders", { time: "10:30", sourceRef: "plan:day:2026-12-25:line:1" });
    const orient = d25("tour", "Trip orientation", { sourceRef: "plan:day:2026-12-25:line:2" });
    const s = G.sortDay([meet, orient], VN, true);
    // (a person running late at 10:45 still reads where to meet; at 11:00 people are in the orientation)
    expect(G.doneThrough(s, "Kai", at(10, 45), { tripZone: VN, staysTonight: true }).has(meet.id)).toBe(false);
    expect(G.doneThrough(s, "Kai", at(10, 59), { tripZone: VN, staysTonight: true }).has(meet.id)).toBe(false);
    expect(G.doneThrough(s, "Kai", at(11), { tripZone: VN, staysTonight: true }).has(meet.id)).toBe(true);
    expect(G.todayInOrder(s, "Kai", at(11), { tripZone: VN, staysTonight: true }).lines.map((i: any) => i.title)).toEqual(["Trip orientation"]);
  });
  it("a check-in after the line does not stop it being current (Dec 18: the 6:00 PM tour, check-in from 3:00 PM)", () => {
    const d18 = mk("2026-12-18", VN);
    const tour = d18("tour", "Michelin food tour", { time: "18:00", sourceRef: "plan:day:2026-12-18:line:1" });
    const ci = d18("checkin", "Check in · Saigon Hotel", { time: "15:00" });
    const s = G.sortDay([tour, ci], VN, true);
    expect(G.doneThrough(s, "Kai", at(18, 20), { tripZone: VN, staysTonight: true }).has(tour.id)).toBe(false);
  });
  it("a flight is behind me once it leaves, as before", () => {
    const d1 = mk("2027-01-01", VN);
    const out = d1("flight", "Siem Reap (SAI) → Tokyo Narita (NRT)", { time: "19:25", forWhom: "Kai" });
    expect(G.doneThrough([out], "Kai", at(19, 40), O).has(out.id)).toBe(true);
  });
});

describe("(2) a square's spoken words say the sky it draws", () => {
  const SAID: Record<string, string> = { sun: "clear", part: "partly cloudy", cloud: "cloudy", fog: "fog", rain: "rain likely", snow: "snow", storm: "thunderstorms" };
  const cases = [
    { code: 0, rain: 20, models: "unknown" }, { code: 0, rain: 20 }, { code: 0, rain: 5 }, { code: 3, rain: 60 },
    { code: 2, rain: 10 }, { code: 61, rain: 15 }, { code: 71, rain: 30 }, { code: 95, rain: 80 },
  ];
  it("there is a case where the chance of rain changes the picture (so this checks something)", () => {
    expect(cases.some((f) => W.skyFor(f) !== W.skyOf(f.code))).toBe(true);
  });
  for (const [name, M] of [["phone", W], ["server", WB]] as const) {
    it(`(${name}) when the picture differs from the code's, the words begin with the picture's word`, () => {
      for (const f of cases) {
        const sky = M.skyFor(f);
        if (sky === M.skyOf(f.code)) continue;
        expect(M.skyWordsFor(f).split(",")[0], JSON.stringify(f)).toBe(SAID[sky]);
      }
    });
    it(`(${name}) when the picture is the code's, the words are as before`, () => {
      for (const f of cases) if (M.skyFor(f) === M.skyOf(f.code)) expect(M.skyWordsFor(f)).toBe(M.skyWords(f.code));
    });
  }
});

describe("(3) an airport is named as an airport", () => {
  it("a bare city gets 'airport'; an airport's own name stays", () => {
    expect(G.airportWords("Ho Chi Minh City (SGN)")).toBe("Ho Chi Minh City airport");
    expect(G.airportWords("Siem Reap")).toBe("Siem Reap airport");
    expect(G.airportWords("Hanoi Noi Bai (HAN)")).toBe("Hanoi Noi Bai");
    expect(G.airportWords("Narita")).toBe("Narita");
    expect(G.airportWords("Seoul Incheon")).toBe("Seoul Incheon");
  });
});

describe("(4) a Vietnamese number, spaced and dialable", () => {
  it("one run of digits is spaced the way it is said, with its +", () => {
    expect(G.phoneShown("+84983888556")).toBe("+84 983 888 556");
    expect(G.phoneShown("842462708888")).toBe("+84 24 6270 8888");
  });
  it("a number already written with spaces, or not Vietnamese, is left as written", () => {
    expect(G.phoneShown("+84 28 3989 8888")).toBe("+84 28 3989 8888");
    expect(G.phoneShown("075-585-2420")).toBe("075-585-2420");
    expect(G.phoneShown("+81355555555")).toBe("+81355555555");
  });
  it("the shown number is a tap to call, to the right number", () => {
    const tel = (s: string) => G.withPhoneLinks(`Call the hotel: ${s}`).find((p: any) => p.tel)?.tel;
    expect(tel(G.phoneShown("842462708888"))).toBe("+842462708888");
    expect(tel(G.phoneShown("+84983888556"))).toBe("+84983888556");
  });
  it("the hotel card's number comes through phoneShown", () => {
    const stay = { planKey: "k" } as any;
    const items = [{ sourceRef: "plan:stay:k:in", detail: "Phone: 842462708888" }] as any;
    expect(G.stayPhone(stay, items)).toBe("+84 24 6270 8888");
  });
});
