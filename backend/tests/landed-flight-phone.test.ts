/**
 * Batch 215a (Dec 18 2026): the flight number on the landing cards. Ken, at the baggage belts in Ho Chi Minh City, on
 * "Your flight was due to land at Ho Chi Minh City (SGN) at 12:45 PM Vietnam time": "If you had simply put the flight
 * number instead of the phrase your flight, I would know where to find my luggage by looking at the board."
 * Each case starts from a person who has just come off a plane and is looking for their bags. Pure functions read
 * straight from frontend/src, as batch-169-phone.test.ts does. Made-up people ("Kai", "Pat & Sam").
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

const VN = "Asia/Ho_Chi_Minh", KR = "Asia/Seoul", TH = "Asia/Bangkok", JP = "Asia/Tokyo";
let n = 0;
const item = (date: string, zone: string, kind: string, title: string, o: any = {}): any =>
  ({ id: `x${n++}`, kind, title, detail: null, time: null, endTime: null, timeZone: zone, forWhom: "Pat & Sam", source: "Larisa's sheet", sortOrder: n, date: `${date}T00:00:00.000Z`, ...o });

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's sheet"], []); });

describe("just landed, looking for the baggage belt: the card names the flight by its number", () => {
  it("Pat, off the 10:30 from Hanoi to Ho Chi Minh City: VN 247", () => {
    const hop = item("2026-12-18", VN, "flight", "VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3",
      { time: "10:30", detail: "Economy · VN 247\nLands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:45 PM Vietnam time" });
    const land = G.sameDayLanding([hop], "Pat", "2026-12-18", true);
    expect(land.title).toBe("Land at Ho Chi Minh City (SGN) · VN 247");
    expect(G.landedFlightNumber(land)).toBe("VN 247");
  });
  it("a landing line of its own, the morning after an overnight flight: JL034, as the plan writes it", () => {
    const land = item("2027-01-02", JP, "flight", "Land at Tokyo Haneda (HND), Terminal 3 · JL034", { time: "05:40" });
    expect(G.landedFlightNumber(land)).toBe("JL034");
  });
  it("an airline's name before the number stays: ZIPAIR ZG026", () => {
    expect(G.landedFlightNumber(item("2027-01-08", "America/Los_Angeles", "flight", "Land at San Francisco (SFO) · ZIPAIR ZG026", { time: "13:45" }))).toBe("ZIPAIR ZG026");
  });
  it("after a change of planes, the number is the LAST flight's, with the operating airline's own when the plan gives it", () => {
    const first = item("2026-12-15", KR, "flight", "Land at Seoul Incheon (ICN) · DL 7861", { time: "17:40" });
    const second = item("2026-12-15", KR, "flight", "DL 7807 · Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)",
      { time: "18:45", detail: "Delta One · DL 7807, operated by Korean Air as KE 447\nLands at Hanoi Noi Bai (HAN) Tue, Dec 15, 9:45 PM Vietnam time" });
    expect(G.landedFlightNumber(first, second)).toBe("DL 7807 (Korean Air KE 447)");
    expect(G.landedFlightNumber(first)).toBe("DL 7861");
    // (operated under the same number: said once)
    expect(G.landedFlightNumber(first, { ...second, detail: "operated by Delta as DL 7807" })).toBe("DL 7807");
  });
  it("no number in the plan: nothing is made up, and the card keeps \"Your flight\"", () => {
    expect(G.landedFlightNumber(item("2026-10-14", JP, "flight", "Land at Narita (NRT) · United", { time: "15:00" }))).toBe("");
    expect(G.landedFlightNumber(item("2026-10-14", JP, "flight", "Land at Narita (NRT)", { time: "15:00" }))).toBe("");
    expect(G.landedFlightNumber(item("2026-10-14", TH, "flight", "Land at Bangkok · Flight 12", { time: "15:00" }))).toBe("");
  });
});

describe("the screens say it", () => {
  const dayPage = readFileSync(new URL("../../frontend/src/pages/DayPage.tsx", import.meta.url), "utf8");
  it("the day's landing card: the number where the plan gives one, on both of its past sentences", () => {
    expect(dayPage).not.toMatch(/<>Your flight was due to land/);
    // (Batch 220: someone following from home reads "Their flight"; a traveler reads "Your flight" as before)
    expect(dayPage.match(/landedFlightNumber\(land(?:, fin!\.last)?\) \|\| theFlight/g)?.length).toBe(2);
    expect(dayPage).toMatch(/const theFlight = fromHome \? "Their flight" : "Your flight";/);
  });
  it("calling a car to the airport: the next hotel's address and its car buttons wait until the plane has left", () => {
    expect(dayPage).toMatch(/const planeHasLeft = fin \? fin\.left : !ownFlight\?\.time \|\| Date\.now\(\) >= zonedMoment\(date, toMin\(ownFlight\.time\), ownFlight\.timeZone \|\| tripZone\)\.getTime\(\);/);
    expect(dayPage).toMatch(/if \(helpHome && planeHasLeft && myTonight\.stays\[0\]\?\.stay\.address\) addressOnLandingCard =/);
    expect(dayPage).toMatch(/\{planeHasLeft && myTonight\.stays\[0\]\?\.stay\.address && <AddressCopy /);
  });
  it("at the gate: an hour after the ride's time, the card's large line is the flight, never the ride", () => {
    expect(dayPage).toMatch(/const rideLeads = rideAt !== null && tripNow < rideAt \+ 60;/);
    expect(dayPage).toMatch(/\{rideLeads \? `\$\{planRide!\.title\} at /);
    expect(dayPage).toMatch(/\{rideLeads && <p className="text-sm text-white\/85 mt-1">/);
    expect(dayPage).not.toMatch(/\{rideAt !== null \? `\$\{planRide!\.title\}/);
  });
  // (Home needs nothing new: its own row two lines below the card already reads "Should have landed · VN 247 · …")
});
