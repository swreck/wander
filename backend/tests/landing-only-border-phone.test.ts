/**
 * Batch 215c (Dec 19 2026): a traveler whose flight into Vietnam is held as ONE landing row, with no take-off row (the
 * plan tool's rule since Batch 214: a leg with a landing time and no take-off time is one row at its landing). Before
 * this batch he got no Vietnam papers card, and everyone else read his row as "<name> land at …".
 * Each case starts from what a person sees. Pure functions read straight from frontend/src, as
 * landed-flight-phone.test.ts does. Made-up people and flights only: Andy lands on a landing row alone; Julie has a
 * take-off row for the same kind of flight; "Pat, Sam, Lee & Kim" share one landing row with no flight number.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const B: any = await import("../../frontend/src/lib/borders.ts");
const G: any = await import("../../frontend/src/lib/guideDisplay.ts");

const VN = "Asia/Ho_Chi_Minh", JP = "Asia/Tokyo", LA = "America/Los_Angeles";
let n = 0;
const item = (date: string, time: string | null, zone: string, title: string, detail: string | null, forWhom: string) =>
  ({ id: `l${++n}`, date: `${date}T00:00:00.000Z`, time, timeZone: zone, kind: "flight", title, detail, forWhom, place: null, confirmation: null, link: null, source: "Wander's plan", sourceRef: `p!${n}`, endTime: null } as any);

// Andy: his flight into Vietnam is one landing row; his later flights have take-off rows (that is why the trip's first
// day never stood in for his Vietnam crossing)
const ANDY_LANDS = item("2026-12-23", "23:05", VN, "Land at Hanoi Noi Bai (HAN) · XA 101", "From Osaka Kansai (KIX)", "Andy");
const LATER = [
  item("2027-01-01", "19:25", "Asia/Phnom_Penh", "PG908 · Siem Reap–Angkor (SAI) → Bangkok Suvarnabhumi (BKK)", "Lands at Bangkok Suvarnabhumi (BKK) Fri, Jan 1, 8:50 PM Thailand time", "Ken, Larisa & Andy"),
  item("2027-01-01", "22:05", "Asia/Bangkok", "JL034 · Bangkok Suvarnabhumi (BKK) → Tokyo Haneda (HND), Terminal 3", "Lands at Tokyo Haneda (HND), Terminal 3 Sat, Jan 2, 5:45 AM Japan time\n1 h 15 min between flights in Bangkok.", "Ken, Larisa & Andy"),
  item("2027-01-02", "05:45", JP, "Land at Tokyo Haneda (HND), Terminal 3 · JL034", "Takes off from Bangkok Suvarnabhumi (BKK) Fri, Jan 1, 10:05 PM Thailand time", "Ken, Larisa & Andy"),
];
// Julie flies the same kind of flight, held as a take-off row (and, in one case, its landing row too)
const JULIE_LEAVES = item("2026-12-23", "17:30", JP, "XA 101 · Osaka Kansai (KIX) → Hanoi Noi Bai (HAN)", "Lands at Hanoi Noi Bai (HAN) Wed, Dec 23, 11:05 PM Vietnam time", "Julie");
const JULIE_LANDS = item("2026-12-23", "23:05", VN, "Land at Hanoi Noi Bai (HAN) · XA 101", "Takes off from Osaka Kansai (KIX) Wed, Dec 23, 5:30 PM Japan time", "Julie");
const FOUR = "Pat, Sam, Lee & Kim";
const FOUR_LAND = item("2026-12-21", "22:25", VN, "Land at Hanoi Noi Bai (HAN)", "The time is from Ken.", FOUR);

const CITIES = [{ id: "han", country: "Vietnam" }, { id: "rep", country: "Cambodia" }, { id: "shiga", country: "Japan" }];
const DAYS = (() => {
  const out: { date: string; cityId: string }[] = [];
  for (let t = Date.parse("2026-12-14"); t <= Date.parse("2027-01-08"); t += 86400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    out.push({ date: `${d}T00:00:00.000Z`, cityId: d < "2026-12-30" ? "han" : d < "2027-01-02" ? "rep" : "shiga" });
  }
  return out;
})();
const trip = (items: any[], from: string | null = null, to: string | null = null) =>
  ({ items, days: DAYS, trip: { cities: CITIES }, ...(from ? { status: { mine: { from, to } } } : {}) }) as any;
const ALL = [ANDY_LANDS, ...LATER, JULIE_LEAVES, FOUR_LAND];
const crossing = (b: any) => b && { country: b.country, airport: b.airport, lands: b.lands?.toISOString() ?? null, zone: b.zone, date: b.date, flight: b.flight ?? null };
const at = (iso: string) => new Date(iso);
/** The officer's card as words on the screen: each line's ask, words and the line under it */
const shown = (answers: any[]) => answers.map((a) => [a.ask, a.words, a.more ?? "", a.copy ?? ""].join(" | ")).join("\n");

beforeEach(() => { store.clear(); });
afterEach(() => { vi.useRealTimers(); });

describe("Andy, whose flight into Vietnam is one landing row, gets the Vietnam papers card", () => {
  const andy = () => B.bordersFor(trip(ALL, "2026-12-23", "2027-01-08"), "Andy", VN);
  it("one crossing into Vietnam, at his landing's date, time and clock, at its airport, on its flight", () => {
    const b = andy();
    expect(b.map((x: any) => x.country)).toEqual(["Vietnam", "Cambodia", "Japan"]);
    expect(crossing(b[0])).toEqual({ country: "Vietnam", airport: "Hanoi Noi Bai (HAN)", lands: "2026-12-23T16:05:00.000Z", zone: VN, date: "2026-12-23",
      flight: { number: "XA 101", from: "Osaka Kansai (KIX)", operated: null } });
    expect(b[0].leaves).toEqual({ date: "2026-12-30", country: "Cambodia" });
  });
  it("the same crossing Julie gets from a take-off row for the same flight: same card, same words", () => {
    const julie = B.bordersFor(trip(ALL), "Julie", VN);
    expect(julie.length).toBeGreaterThan(0);
    expect(crossing(andy()[0])).toEqual(crossing(julie[0]));
  });
  it("the card comes on the same days before as everyone's: three days before the papers go to the top, then at the top from two hours before the landing to three after", () => {
    const b = andy();
    const near = (iso: string) => { const r = B.borderNow(b, at(iso)); return r ? `${r.border.country} ${r.phase}` : null; };
    expect(near("2026-12-19T09:00:00-08:00")).toBe(null);           // Sat Dec 19, 9 AM at home in California
    expect(near("2026-12-20T21:04:00+07:00")).toBe(null);
    expect(near("2026-12-20T21:05:00+07:00")).toBe("Vietnam soon");   // three days before 9:05 PM on Dec 23
    expect(near("2026-12-21T09:00:00-08:00")).toBe("Vietnam soon");   // Mon Dec 21, 9 AM at home
    expect(near("2026-12-23T21:04:00+07:00")).toBe("Vietnam soon");
    expect(near("2026-12-23T21:05:00+07:00")).toBe("Vietnam landing");
    expect(near("2026-12-23T23:35:00+07:00")).toBe("Vietnam landing"); // half an hour after the landing
    expect(near("2026-12-24T02:04:00+07:00")).toBe("Vietnam landing");
    expect(near("2026-12-24T02:06:00+07:00")).toBe(null);
    // (Julie, with her take-off row, at the same moments)
    const j = B.bordersFor(trip(ALL), "Julie", VN);
    for (const iso of ["2026-12-20T21:04:00+07:00", "2026-12-20T21:05:00+07:00", "2026-12-23T21:05:00+07:00", "2026-12-24T02:06:00+07:00"])
      expect(near(iso), iso).toBe(B.borderNow(j, at(iso)) ? `Vietnam ${B.borderNow(j, at(iso)).phase}` : null);
  });
  it("if the officer asks: the flight he came on and when he leaves; nothing blank, undefined or made up", () => {
    const b = andy()[0];
    const answers = B.deskAnswers({ items: ALL, stays: [] }, "Andy", b);
    expect(answers.find((x: any) => x.ask === "The flight you came on")).toEqual({ ask: "The flight you came on", words: "XA 101 from Osaka Kansai (KIX)", more: null, copy: "XA 101" });
    expect(answers.find((x: any) => x.ask === "When you leave")).toEqual({ ask: "When you leave", words: "Wed, Dec 30, for Cambodia", more: "7 nights in Vietnam" });
    expect(B.borderDay(b)).toBe("Wed, Dec 23");
    expect(shown(answers) + B.borderDay(b)).not.toMatch(/undefined|null|NaN|Invalid/);
  });
});

describe("a person with both rows for one flight crosses once, as today", () => {
  it("Julie with a take-off row and a landing row: one crossing into Vietnam, the same as with the take-off row alone", () => {
    const both = B.bordersFor(trip([JULIE_LEAVES, JULIE_LANDS]), "Julie", VN);
    const one = B.bordersFor(trip([JULIE_LEAVES]), "Julie", VN);
    expect(both.filter((x: any) => x.country === "Vietnam").length).toBe(1);
    expect(both.map(crossing)).toEqual(one.map(crossing));
  });
  it("Andy's Tokyo landing, which has its take-off row (JL034), is one crossing into Japan", () => {
    expect(B.bordersFor(trip(ALL, "2026-12-23", "2027-01-08"), "Andy", VN).filter((x: any) => x.country === "Japan").length).toBe(1);
  });
});

describe("four people on one landing row with no flight number each get the crossing", () => {
  for (const who of ["Pat", "Sam", "Lee", "Kim"]) {
    it(`${who}: Vietnam at 10:25 PM on Dec 21, at Hanoi Noi Bai, once`, () => {
      const b = B.bordersFor(trip(ALL, "2026-12-20", "2027-01-01"), who, VN);
      expect(b.filter((x: any) => x.country === "Vietnam").length).toBe(1);
      expect(crossing(b[0])).toEqual({ country: "Vietnam", airport: "Hanoi Noi Bai (HAN)", lands: "2026-12-21T15:25:00.000Z", zone: VN, date: "2026-12-21", flight: null });
      // (no flight number: the officer's card does not offer a flight; it never says "null from")
      const answers = B.deskAnswers({ items: ALL, stays: [] }, who, b[0]);
      expect(answers.find((x: any) => x.ask === "The flight you came on")).toBeUndefined();
      expect(shown(answers)).not.toMatch(/undefined|null|NaN|Invalid/);
    });
  }
});

describe("what a landing row with no take-off moment does to the rest of the journey", () => {
  it("a landing row with no time is left out, as a take-off row with no time is: the trip's days decide, as before", () => {
    const untimed = { ...ANDY_LANDS, id: "untimed", time: null };
    // (with other flights in Wander: no Vietnam crossing, exactly as with no row at all)
    expect(B.bordersFor(trip([untimed, ...LATER], "2026-12-23", "2027-01-08"), "Andy", VN).map(crossing))
      .toEqual(B.bordersFor(trip(LATER, "2026-12-23", "2027-01-08"), "Andy", VN).map(crossing));
    // (with no other flight: his first own day is the crossing, with no time)
    expect(crossing(B.bordersFor(trip([untimed], "2026-12-23", "2027-01-08"), "Andy", VN)[0]))
      .toEqual({ country: "Vietnam", airport: null, lands: null, zone: VN, date: "2026-12-23", flight: null });
  });
  it("a change of planes onto a landing row is no border: Julie lands at Kansai and lands in Hanoi eight and a half hours later", () => {
    const toKansai = item("2026-12-22", "11:00", LA, "XA 7 · San Francisco (SFO) → Osaka Kansai (KIX)", "Lands at Osaka Kansai (KIX) Wed, Dec 23, 4:30 PM Japan time", "Julie");
    const onward = { ...ANDY_LANDS, id: "onward", forWhom: "Julie" };
    const b = B.bordersFor(trip([toKansai, onward]), "Julie", VN);
    expect(b.map((x: any) => [x.country, x.date])).toEqual([["Vietnam", "2026-12-23"], ["Cambodia", "2026-12-30"], ["Japan", "2027-01-02"]]);
    expect(crossing(b[0])).toMatchObject({ airport: "Hanoi Noi Bai (HAN)", lands: "2026-12-23T16:05:00.000Z" });
  });
  it("leaving a country on a journey that starts with a landing row: the day is left unsaid, never guessed", () => {
    // Andy lands in Bangkok on a landing row from Hanoi, then flies on to Tokyo: Vietnam's "When you leave" has no
    // take-off moment to go by
    const toBangkok = item("2026-12-29", "14:00", "Asia/Bangkok", "Land at Bangkok Suvarnabhumi (BKK) · XA 55", "From Hanoi Noi Bai (HAN)", "Andy");
    const onToTokyo = item("2026-12-29", "20:00", "Asia/Bangkok", "XA 56 · Bangkok Suvarnabhumi (BKK) → Tokyo Narita (NRT)", "Lands at Tokyo Narita (NRT) Wed, Dec 30, 4:00 AM Japan time", "Andy");
    const b = B.bordersFor({ items: [ANDY_LANDS, toBangkok, onToTokyo], days: DAYS.filter((d) => d.date < "2026-12-30"), trip: { cities: CITIES } }, "Andy", VN);
    expect(b.map((x: any) => x.country)).toEqual(["Vietnam", "Japan"]);
    expect(b[0].leaves).toBeNull();
    expect(B.deskAnswers({ items: [], stays: [] }, "Andy", b[0]).find((x: any) => x.ask === "When you leave")).toBeUndefined();
  });
  it("a landing row that lands back home is no border, and gives no day for leaving", () => {
    const home = item("2027-01-08", "13:45", LA, "Land at San Francisco (SFO) · XA 9", "From Tokyo Narita (NRT)", "Andy");
    const b = B.bordersFor(trip([ANDY_LANDS, home], "2026-12-23", "2027-01-08"), "Andy", VN);
    expect(b.map((x: any) => x.country)).toEqual(["Vietnam", "Cambodia", "Japan"]);
    expect(b[2].leaves == null).toBe(true);
  });
});

describe("the landing row's title, read by someone else", () => {
  const before = () => vi.setSystemTime(new Date("2026-12-23T12:00:00+07:00"));
  const after = () => vi.setSystemTime(new Date("2026-12-23T23:10:00+07:00"));
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
  it("one person, before the landing: \"Andy lands at …\"", () => {
    before();
    expect(G.landingTitle(ANDY_LANDS, "Ken", ANDY_LANDS.title, VN)).toBe("Andy lands at Hanoi Noi Bai (HAN) · XA 101");
  });
  it("one person, after it: \"Andy was due to land at …\"", () => {
    after();
    expect(G.landingTitle(ANDY_LANDS, "Ken", ANDY_LANDS.title, VN)).toBe("Andy was due to land at Hanoi Noi Bai (HAN) · XA 101");
  });
  it("someone following Andy from home reads his name, the same way", () => {
    store.set("wander_me", JSON.stringify({ follows: "a-trip" }));
    before();
    expect(G.landingTitle(ANDY_LANDS, "Andy", ANDY_LANDS.title, VN)).toBe("Andy lands at Hanoi Noi Bai (HAN) · XA 101");
  });
  it("several people keep \"land\" and \"were due to land\"", () => {
    vi.setSystemTime(new Date("2026-12-21T12:00:00+07:00"));
    expect(G.landingTitle(FOUR_LAND, "Ken", FOUR_LAND.title, VN)).toBe("Pat, Sam, Lee & Kim land at Hanoi Noi Bai (HAN)");
    vi.setSystemTime(new Date("2026-12-21T22:30:00+07:00"));
    expect(G.landingTitle(FOUR_LAND, "Ken", FOUR_LAND.title, VN)).toBe("Pat, Sam, Lee & Kim were due to land at Hanoi Noi Bai (HAN)");
    before();
    expect(G.landingTitle({ ...JULIE_LANDS, forWhom: "Ken & Larisa" }, "Andy", JULIE_LANDS.title, VN)).toBe("Ken & Larisa land at Hanoi Noi Bai (HAN) · XA 101");
    after();
    expect(G.landingTitle({ ...JULIE_LANDS, forWhom: "Ken & Larisa" }, "Andy", JULIE_LANDS.title, VN)).toBe("Ken & Larisa were due to land at Hanoi Noi Bai (HAN) · XA 101");
  });
  it("Andy's own row is unchanged: \"You land at …\", then \"You were due to land at …\"", () => {
    before();
    expect(G.landingTitle(ANDY_LANDS, "Andy", ANDY_LANDS.title, VN)).toBe("You land at Hanoi Noi Bai (HAN) · XA 101");
    after();
    expect(G.landingTitle(ANDY_LANDS, "Andy", ANDY_LANDS.title, VN)).toBe("You were due to land at Hanoi Noi Bai (HAN) · XA 101");
  });
  it("a landing for everyone is unchanged", () => {
    before();
    expect(G.landingTitle({ ...ANDY_LANDS, forWhom: "Everyone" }, "Ken", ANDY_LANDS.title, VN)).toBe("Landing at Hanoi Noi Bai (HAN) · XA 101");
  });
});
