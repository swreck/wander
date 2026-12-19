/**
 * Batch 215d (Dec 19 2026): a traveler whose first flight in Wander is ONE landing row (a leg with a landing time and no
 * take-off time, Batch 214), from an airport far from home. Before this batch his Home read "You leave in 2 days" with
 * the landing's day, a day after the day he really leaves home on a flight Wander does not hold. He now reads what the
 * Batch 165 person reads (a first flight that leaves from far away): the day he lands, and "Your flight to <airport>
 * isn't in Wander."
 * Pure functions read straight from frontend/src, as batch-165-phone.test.ts does. Made-up people and flights only: Andy
 * lands on a landing row alone; Julie flies the same flight held as a take-off row.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const G: any = await import("../../frontend/src/lib/guideDisplay.ts");
const B: any = await import("../../frontend/src/lib/borders.ts");

const VN = "Asia/Ho_Chi_Minh", JP = "Asia/Tokyo", LA = "America/Los_Angeles";
let n = 0;
const item = (date: string, time: string | null, zone: string, title: string, detail: string | null, forWhom: string) =>
  ({ id: `f${++n}`, date: `${date}T00:00:00.000Z`, time, timeZone: zone, kind: "flight", title, detail, forWhom, place: null, confirmation: null, link: null, source: "Wander's plan", sourceRef: `p!${n}`, endTime: null } as any);

const ANDY_LANDS = item("2026-12-23", "23:05", VN, "Land at Hanoi Noi Bai (HAN) · XA 101", "From Tokyo Narita (NRT)", "Andy");
const ANDY_LATER = item("2027-01-01", "19:25", "Asia/Phnom_Penh", "PG908 · Siem Reap–Angkor (SAI) → Bangkok Suvarnabhumi (BKK)", "Lands at Bangkok Suvarnabhumi (BKK) Fri, Jan 1, 8:50 PM Thailand time", "Ken, Larisa & Andy");
const JULIE_LEAVES = item("2026-12-23", "18:15", JP, "XA 101 · Tokyo Narita (NRT) → Hanoi Noi Bai (HAN)", "Lands at Hanoi Noi Bai (HAN) Wed, Dec 23, 11:05 PM Vietnam time", "Julie");
const JULIE_LANDS = item("2026-12-23", "23:05", VN, "Land at Hanoi Noi Bai (HAN) · XA 101", "Takes off from Tokyo Narita (NRT) Wed, Dec 23, 6:15 PM Japan time", "Julie");
const ALL = [ANDY_LANDS, ANDY_LATER, JULIE_LEAVES, JULIE_LANDS];
const FIRST = "2026-12-23";
const AFAR = { from: "Tokyo Narita", lands: "Wed, Dec 23" };

beforeEach(() => { store.clear(); });
afterEach(() => { vi.useRealTimers(); });

describe("Andy, whose first flight is one landing row from Tokyo Narita", () => {
  it("with his phone in California two days before, the day before and on the day: the day he lands and where his flight leaves from", () => {
    for (const now of ["2026-12-21T08:00:00-08:00", "2026-12-22T08:00:00-08:00", "2026-12-23T06:00:00-08:00"]) {
      vi.useFakeTimers({ now: new Date(now) });
      expect(G.firstFlightFromAfar(ALL, "Andy", FIRST, LA), now).toEqual(AFAR);
      vi.useRealTimers();
    }
  });
  it("the words beside it are the Batch 165 person's, with his airport", () => {
    expect(G.flightBeforeWords(G.firstFlightFromAfar(ALL, "Andy", FIRST, LA).from)).toBe("Your flight to Tokyo Narita isn't in Wander.");
  });
  it("with his phone in Tokyo or in Hanoi: nothing, as for the Batch 165 person once they are there", () => {
    expect(G.firstFlightFromAfar(ALL, "Andy", FIRST, JP)).toBeNull();
    expect(G.firstFlightFromAfar(ALL, "Andy", FIRST, VN)).toBeNull();
  });
  it("a landing row with no \"From …\" line: the day he lands, and where it leaves from unknown", () => {
    for (const detail of [null, "The time is from Ken."]) {
      const items = [{ ...ANDY_LANDS, detail }, ANDY_LATER];
      expect(G.firstFlightFromAfar(items, "Andy", FIRST, LA)).toEqual({ from: null, lands: "Wed, Dec 23" });
    }
    expect(G.flightBeforeWords(null)).toBe("The flight before it isn't in Wander.");
  });
  it("several people on one landing row with no flight number each read it", () => {
    const four = item("2026-12-21", "22:25", VN, "Land at Hanoi Noi Bai (HAN)", null, "Pat, Sam, Lee & Kim");
    expect(G.firstFlightFromAfar([four], "Sam", "2026-12-21", LA)).toEqual({ from: null, lands: "Mon, Dec 21" });
    expect(G.firstFlightFromAfar([four], "Sam", "2026-12-21", VN)).toBeNull();
  });
  it("never from a landing row that is everyone's, another person's, on another day, without a time, or with a phone whose zone can't be read", () => {
    expect(G.firstFlightFromAfar([{ ...ANDY_LANDS, forWhom: "Everyone" }], "Andy", FIRST, LA)).toBeNull();
    expect(G.firstFlightFromAfar([ANDY_LANDS], "Mira", FIRST, LA)).toBeNull();
    expect(G.firstFlightFromAfar([ANDY_LANDS], "Andy", "2026-12-24", LA)).toBeNull();
    expect(G.firstFlightFromAfar([{ ...ANDY_LANDS, time: null }], "Andy", FIRST, LA)).toBeNull();
    expect(G.firstFlightFromAfar([ANDY_LANDS], "Andy", FIRST, null)).toBeNull();
  });
});

describe("Julie, whose same flight is a take-off row, reads exactly as before", () => {
  it("her take-off row alone, and with its landing row beside it: the same answer at every phone", () => {
    for (const items of [[JULIE_LEAVES], [JULIE_LEAVES, JULIE_LANDS], ALL]) {
      expect(G.firstFlightFromAfar(items, "Julie", FIRST, LA)).toEqual(AFAR);
      expect(G.firstFlightFromAfar(items, "Julie", FIRST, JP)).toBeNull();
      expect(G.firstFlightFromAfar(items, "Julie", FIRST, VN)).toBeNull();
    }
  });
  it("a landing row whose take-off row is also held is never read as the first flight (it is that flight's other end)", () => {
    // her phone in Tokyo at take-off: the take-off row answers null, and its landing row must not answer instead
    expect(G.firstFlightFromAfar([JULIE_LEAVES, JULIE_LANDS], "Julie", FIRST, JP)).toBeNull();
    // the take-off row the day before (a flight over midnight), and the landing row the day it lands
    const before = { ...JULIE_LEAVES, date: "2026-12-22T00:00:00.000Z", time: "23:30" };
    expect(G.firstFlightFromAfar([before, JULIE_LANDS], "Julie", FIRST, LA)).toBeNull();
  });
});

describe("one rule for \"has a take-off row\", shared with the papers card", () => {
  it("Andy's landing row still makes his Vietnam crossing; Julie's still crosses once, by her take-off row", () => {
    const DAYS = [{ date: `${FIRST}T00:00:00.000Z`, cityId: "han" }];
    const data = { items: ALL, days: DAYS, trip: { cities: [{ id: "han", country: "Vietnam" }] } } as any;
    const andy = B.bordersFor(data, "Andy", VN).filter((b: any) => b.country === "Vietnam");
    const julie = B.bordersFor(data, "Julie", VN).filter((b: any) => b.country === "Vietnam");
    expect(andy.map((b: any) => [b.date, b.lands?.toISOString(), b.flight?.number, b.flight?.from])).toEqual([[FIRST, "2026-12-23T16:05:00.000Z", "XA 101", "Tokyo Narita (NRT)"]]);
    expect(julie.map((b: any) => [b.date, b.lands?.toISOString(), b.flight?.number, b.flight?.from])).toEqual([[FIRST, "2026-12-23T16:05:00.000Z", "XA 101", "Tokyo Narita (NRT)"]]);
    expect(G.landingHasTakeOff(ANDY_LANDS, [ANDY_LATER])).toBe(false);
    expect(G.landingHasTakeOff(JULIE_LANDS, [JULIE_LEAVES])).toBe(true);
  });
});

// The landing card someone following from home reads (DayPage) names the travelers: one of them "lands", as the day's
// landing line does (landingTitle); several, "You" and "They" keep "land". One rule in one place, landVerb, for both.
describe("who lands: one traveler or several", () => {
  it("one named traveler lands, and was due to land", () => {
    expect(G.landVerb("Andy")).toBe("lands");
    expect(G.landVerb("Andy", true)).toBe("was due to land");
  });
  it("several, You and They land, and were due to land", () => {
    for (const who of ["Andy & Julie", "Pat, Sam, Lee & Kim", "Pat and Sam", "You", "They"]) {
      expect(G.landVerb(who), who).toBe("land");
      expect(G.landVerb(who, true), who).toBe("were due to land");
    }
  });
  it("the day's landing line keeps its words", () => {
    const both = { ...ANDY_LANDS, forWhom: "Andy & Julie" };
    vi.useFakeTimers({ now: new Date("2026-12-20T00:00:00Z") });
    expect(G.landingTitle(ANDY_LANDS, "Julie", ANDY_LANDS.title, VN)).toBe("Andy lands at Hanoi Noi Bai (HAN) · XA 101");
    expect(G.landingTitle(ANDY_LANDS, "Andy", ANDY_LANDS.title, VN)).toBe("You land at Hanoi Noi Bai (HAN) · XA 101");
    expect(G.landingTitle(both, "Pat", both.title, VN)).toBe("Andy & Julie land at Hanoi Noi Bai (HAN) · XA 101");
    vi.useRealTimers();
    vi.useFakeTimers({ now: new Date("2026-12-24T00:00:00Z") });
    expect(G.landingTitle(ANDY_LANDS, "Julie", ANDY_LANDS.title, VN)).toBe("Andy was due to land at Hanoi Noi Bai (HAN) · XA 101");
    expect(G.landingTitle(ANDY_LANDS, "Andy", ANDY_LANDS.title, VN)).toBe("You were due to land at Hanoi Noi Bai (HAN) · XA 101");
    expect(G.landingTitle(both, "Pat", both.title, VN)).toBe("Andy & Julie were due to land at Hanoi Noi Bai (HAN) · XA 101");
  });
});
