/**
 * Batch 142 (Dec 4 2026): nights the plan has people in a city with no hotel chosen yet. Two of the people sleep three
 * nights in another city while two bookings in the first city still cover those nights. The night says the city and
 * "hotel not chosen yet" for them, beside the bookings, which stay as booked. Pure functions of the phone's own files,
 * read straight from frontend/src as plan-s3-fix-phone.test.ts does. Made-up people, hotels and cities.
 * The shape mirrors December: Stay A out on the 6th (the first open night is the 5th), Stay B from the 6th, two other
 * people at Stay B from the 7th (the last open night).
 */
import { describe, it, expect, beforeEach } from "vitest";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};

const P = await import("../../frontend/src/lib/planTrip.ts");
const G = await import("../../frontend/src/lib/guideDisplay.ts");

const VN = "Asia/Ho_Chi_Minh";
const day = (d: string) => `${d}T00:00:00.000Z`;
const stay = (o: any): any => ({ id: `${o.name}|${o.forWhom}`, cityId: "c1", address: null, name: o.name, forWhom: o.forWhom, tentative: !!o.tentative, checkInDate: day(o.in), checkOutDate: day(o.out) });
const A = stay({ name: "Stay A Hotel", forWhom: "Pat & Sam", in: "2027-03-01", out: "2027-03-06" });
const B = stay({ name: "Stay B Inn", forWhom: "Pat & Sam", in: "2027-03-06", out: "2027-03-10" });
const B2 = stay({ name: "Stay B Inn", forWhom: "Lee & Kim", in: "2027-03-07", out: "2027-03-10", tentative: true });
const stays = [A, B, B2];
const OPEN = [{ city: "City B", who: "Pat & Sam", from: "2027-03-05", to: "2027-03-08" }];
const SAID = { who: "Pat & Sam", text: "City B, hotel not chosen yet", open: true };
const night = (d: string, open: any[] = OPEN, list = stays) => G.nightOf(d, list, [], VN, false, true, open);

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); });
const asPlanTrip = (open?: any) => { store.set("wander:last-trip-id", "t1"); P.forgetPlanTripsInMemory(); P.notePlanTrip("t1", true, ["Larisa's sheet"], open); };

describe("1. the phone keeps a plan trip's open nights, with or without signal", () => {
  it("kept for the trip the server named, read back for the open trip, and still there after the app restarts", () => {
    asPlanTrip(OPEN);
    expect(P.openNightsOf()).toEqual(OPEN);
    expect(P.openNightsOf("t1")).toEqual(OPEN);
    expect(P.openNightsOf("another-trip")).toEqual([]);
    P.forgetPlanTripsInMemory();
    expect(P.openNightsOf()).toEqual(OPEN);
    // (the trip's sources are as they were)
    expect(P.planSourcesOf()).toEqual(["Larisa's sheet"]);
    expect(P.isPlanTrip()).toBe(true);
  });
  it("an answer with no list (a copy saved before this build) keeps what the phone has; an empty list clears it", () => {
    asPlanTrip(OPEN);
    P.notePlanTrip("t1", true, ["Larisa's sheet"]);
    expect(P.openNightsOf()).toEqual(OPEN);
    P.notePlanTrip("t1", true, ["Larisa's sheet"], []);
    expect(P.openNightsOf()).toEqual([]);
    P.forgetPlanTripsInMemory();
    expect(P.openNightsOf()).toEqual([]);
  });
  it("a changed list replaces the old one even when the sources did not change", () => {
    asPlanTrip(OPEN);
    const next = [{ city: "City B", who: "Pat & Sam", from: "2027-03-05", to: "2027-03-07" }];
    P.notePlanTrip("t1", true, ["Larisa's sheet"], next);
    P.forgetPlanTripsInMemory();
    expect(P.openNightsOf()).toEqual(next);
  });
  it("a trip that is no longer a plan trip keeps none", () => {
    asPlanTrip(OPEN);
    P.notePlanTrip("t1", false);
    expect(P.openNightsOf()).toEqual([]);
    P.forgetPlanTripsInMemory();
    expect(P.openNightsOf()).toEqual([]);
  });
  it("only whole entries are kept: a city, the people, a first night and the morning after the last, in order", () => {
    asPlanTrip([
      OPEN[0], null, "City B", { city: "City B", who: "Pat", from: "2027-03-05" }, { city: "", who: "Pat", from: "2027-03-05", to: "2027-03-06" },
      { city: "City B", who: 7, from: "2027-03-05", to: "2027-03-06" }, { city: "City B", who: "Pat", from: "Mar 5", to: "2027-03-06" },
      { city: "City B", who: "Pat", from: "2027-03-06", to: "2027-03-06" }, { city: " City C ", who: " Lee ", from: "2027-03-08", to: "2027-03-09", extra: "dropped" },
    ]);
    expect(P.openNightsOf()).toEqual([OPEN[0], { city: "City C", who: "Lee", from: "2027-03-08", to: "2027-03-09" }]);
  });
  it("storage that can't be read is no open nights, never an error", () => {
    store.set("wander:last-trip-id", "t1");
    store.set("wander:plan-open-nights", "{not json");
    P.forgetPlanTripsInMemory();
    expect(P.openNightsOf()).toEqual([]);
    store.set("wander:plan-open-nights", JSON.stringify({ t1: "City B" }));
    P.forgetPlanTripsInMemory();
    expect(P.openNightsOf()).toEqual([]);
  });
});

describe("2. the night says the city and 'hotel not chosen yet' for its people, beside the bookings", () => {
  it("on each of the three nights, and on no night before or after", () => {
    for (const d of ["2027-03-05", "2027-03-06", "2027-03-07"]) expect(night(d).away).toEqual([SAID]);
    for (const d of ["2027-03-04", "2027-03-08", "2027-03-09"]) expect(night(d).away).toEqual([]);
  });
  it("the bookings stay exactly as they were on every night", () => {
    for (const d of ["2027-03-04", "2027-03-05", "2027-03-06", "2027-03-07", "2027-03-08"]) expect(night(d).stays).toEqual(night(d, []).stays);
    expect(night("2027-03-05").stays.map((s: any) => s.stay.name)).toEqual(["Stay A Hotel"]);
    expect(night("2027-03-07").stays.map((s: any) => [s.stay.name, s.who])).toEqual([["Stay B Inn", "Pat & Sam"], ["Stay B Inn", "Lee & Kim"]]);
  });
  it("it is theirs alone: Pat and Sam each see it, Lee and Kim do not", () => {
    const n = night("2027-03-07");
    expect(G.myNight(n, "Pat").away).toEqual([SAID]);
    expect(G.myNight(n, "Sam").away).toEqual([SAID]);
    expect(G.myNight(n, "Lee").away).toEqual([]);
    expect(G.myNight(n, "Kim").away).toEqual([]);
    expect(G.myNight(n, "Lee").stays.map((s: any) => s.who)).toEqual(["Lee & Kim"]);
  });
  it("with nothing handed in, a plan trip's night reads the list the phone keeps; a sheet trip's night never does", () => {
    asPlanTrip(OPEN);
    expect(G.nightOf("2027-03-05", stays, [], VN).away).toEqual([SAID]);
    expect(G.nightOf("2027-03-05", stays, [], VN, false, false).away).toEqual([]);
    P.notePlanTrip("t1", false);
    expect(G.nightOf("2027-03-05", stays, [], VN).away).toEqual([]);
  });
});

describe("3. 'more than one place' is said when a night has two places for the same people", () => {
  it("an open night beside a booking for the same people: said", () => {
    expect(G.moreThanOnePlace(night("2027-03-05"))).toBe(true);
    expect(G.moreThanOnePlace(night("2027-03-06"))).toBe(true);
    expect(G.moreThanOnePlace(night("2027-03-07"))).toBe(true);
  });
  it("one booking, or two rooms for different people: not said", () => {
    expect(G.moreThanOnePlace(night("2027-03-04"))).toBe(false);
    expect(G.moreThanOnePlace(night("2027-03-08"))).toBe(false);
  });
  it("the rule as it was: two bookings for the same people on one night", () => {
    const two = [A, stay({ name: "Stay C Lodge", forWhom: "Pat & Sam", in: "2027-03-03", out: "2027-03-05" })];
    expect(G.moreThanOnePlace(night("2027-03-03", [], two))).toBe(true);
    expect(G.moreThanOnePlace(night("2027-03-02", [], two))).toBe(false);
  });
  it("an open night for people with no booking that night, or beside another family's booking only: not said", () => {
    expect(G.moreThanOnePlace(night("2027-03-07", OPEN, [B2]))).toBe(false);
    expect(G.moreThanOnePlace(night("2027-03-05", OPEN, []))).toBe(false);
  });
  it("a booking for everyone is theirs too", () => {
    expect(G.moreThanOnePlace(night("2027-03-05", OPEN, [stay({ name: "Stay A Hotel", forWhom: "Everyone", in: "2027-03-01", out: "2027-03-06" })]))).toBe(true);
  });
  it("a night on the plane beside a booking is not two places", () => {
    expect(G.moreThanOnePlace({ stays: [{ stay: A, who: "Pat & Sam" }], away: [{ who: "Pat & Sam", text: "Flying overnight" }] })).toBe(false);
  });
});

describe("4. it is said to the people whose night it is, and to no one else", () => {
  it("Pat and Sam are told; Lee and Kim, whose own night is one booking, are not", () => {
    expect(G.moreThanOnePlace(night("2027-03-07"), "Pat")).toBe(true);
    expect(G.moreThanOnePlace(night("2027-03-07"), "Sam")).toBe(true);
    expect(G.moreThanOnePlace(night("2027-03-07"), "Lee")).toBe(false);
    expect(G.moreThanOnePlace(night("2027-03-07"), "Kim")).toBe(false);
  });
  it("two bookings for the same people are said to anyone, as before", () => {
    const two = [A, stay({ name: "Stay C Lodge", forWhom: "Pat & Sam", in: "2027-03-03", out: "2027-03-04" })];
    expect(G.moreThanOnePlace(night("2027-03-03", [], two), "Lee")).toBe(true);
  });
});

describe("5. the day's arrow follows the people, around a night with no hotel chosen", () => {
  const from = (d: string, who: string, before: string | null, today: string) => {
    const prev = new Date(Date.parse(d + "T00:00:00Z") - 86400000).toISOString().slice(0, 10);
    return G.openNightFrom(G.myNight(night(d), who), G.myNight(night(prev), who), before, today);
  };
  it("the day they travel there has the arrow, though no hotel is checked out of", () => {
    expect(from("2027-03-05", "Pat", "City A", "City B")).toBe("City A");
  });
  it("the day after has none, though a booking in the city they left ends that day", () => {
    expect(from("2027-03-06", "Pat", "City B", "City B")).toBeNull();
    expect(from("2027-03-07", "Sam", "City B", "City B")).toBeNull();
  });
  it("the day they travel back has the arrow the other way", () => {
    expect(from("2027-03-08", "Pat", "City B", "City A")).toBe("City B");
  });
  it("anyone else, and any other day, is left to the check-out rule", () => {
    expect(from("2027-03-07", "Lee", "City B", "City B")).toBeUndefined();
    expect(from("2027-03-08", "Kim", "City B", "City A")).toBeUndefined();
    expect(from("2027-03-04", "Pat", "City A", "City A")).toBeUndefined();
    expect(from("2027-03-09", "Pat", "City A", "City A")).toBeUndefined();
  });
  it("a day before with no city named draws no arrow", () => {
    expect(from("2027-03-05", "Pat", null, "City B")).toBeNull();
  });
});

describe("6. a night in a city with no hotel chosen is a night in a bed", () => {
  it("with or without a booking beside it", () => {
    expect(G.sleepsSomewhere(G.myNight(night("2027-03-05"), "Pat"))).toBe(true);
    expect(G.sleepsSomewhere(G.myNight(night("2027-03-05", OPEN, []), "Pat"))).toBe(true);
  });
  it("a night in the air is not, and a night with nothing listed is not", () => {
    expect(G.sleepsSomewhere({ stays: [{ stay: A, who: "Pat & Sam" }], away: [{ who: "Pat & Sam", text: "Flying overnight" }] })).toBe(false);
    expect(G.sleepsSomewhere({ stays: [], away: [] })).toBe(false);
  });
});
