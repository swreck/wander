/**
 * A flight's card names the same people's next flight out of the airport it lands at (Batch 188, Dec 12 2026). Ken, on
 * Dec 14's SFO → Seoul card: "this does not show me the flight number of the continuing flight? Ironically, I need that
 * for my pre-arrival submission to Vietnam." Invented lines in the plan's own shapes (plan-lib.mts: "<flight> · from → to",
 * "Lands at <to> <Day>, <Mon D>, <h:mm AM> <zone> time").
 */
import { describe, it, expect } from "vitest";

const { connectingFlight } = await import("../../frontend/src/lib/guideDisplay.ts");

let n = 0;
const flight = (date: string, time: string, zone: string, title: string, detail: string | null, forWhom = "Ken & Larisa") =>
  ({ id: `f${++n}`, date: `${date}T00:00:00.000Z`, time, timeZone: zone, kind: "flight", title, detail, forWhom } as any);

const out = flight("2026-12-14", "11:45", "America/Los_Angeles", "DL 7861 · San Francisco (SFO) → Seoul Incheon (ICN)",
  "Delta One · DL 7861, operated by Korean Air\nLands at Seoul Incheon (ICN) Tue, Dec 15, 5:40 PM Korea time");
const on = flight("2026-12-15", "18:45", "Asia/Seoul", "DL 7807 · Seoul Incheon (ICN) → Hanoi (HAN)",
  "Lands at Hanoi (HAN) Tue, Dec 15, 9:45 PM Vietnam time");

describe("the next flight from where this one lands", () => {
  it("names the Seoul → Hanoi flight on the SFO → Seoul card, with its time on Seoul's clock", () => {
    const c = connectingFlight(out, [out, on]);
    expect(c?.item.id).toBe(on.id);
    expect(c?.words).toBe("Then DL 7807 to Hanoi (HAN), 6:45 PM Korea time");
  });
  it("is nothing for the last leg, for other people's flight, or from another airport", () => {
    expect(connectingFlight(on, [out, on])).toBeNull();
    const theirs = { ...on, id: "x1", forWhom: "Kyler" };
    expect(connectingFlight(out, [out, theirs])).toBeNull();
    const elsewhere = flight("2026-12-15", "18:45", "Asia/Seoul", "KE 1 · Seoul Gimpo (GMP) → Hanoi (HAN)", null);
    expect(connectingFlight(out, [out, elsewhere])).toBeNull();
  });
  it("is nothing when the next flight leaves more than a day after the landing, or before it", () => {
    const later = flight("2026-12-17", "09:00", "Asia/Seoul", "DL 1 · Seoul Incheon (ICN) → Hanoi (HAN)", null);
    const before = flight("2026-12-15", "16:00", "Asia/Seoul", "DL 2 · Seoul Incheon (ICN) → Hanoi (HAN)", null);
    expect(connectingFlight(out, [out, later, before])).toBeNull();
  });
  it("says the weekday when the next flight leaves on another day than the landing", () => {
    const overnight = flight("2026-12-16", "08:10", "Asia/Seoul", "DL 9 · Seoul Incheon (ICN) → Hanoi (HAN)", null);
    expect(connectingFlight(out, [out, overnight])?.words).toBe("Then DL 9 to Hanoi (HAN), Wed 8:10 AM Korea time");
  });
  it("takes the first of two, and never a landing line", () => {
    const land = { ...on, id: "x2", title: "Land at Hanoi (HAN)" };
    const second = flight("2026-12-15", "21:00", "Asia/Seoul", "DL 8 · Seoul Incheon (ICN) → Hanoi (HAN)", null);
    expect(connectingFlight(out, [out, second, land, on])?.item.id).toBe(on.id);
  });
  it("is nothing for a flight whose card gives no landing time", () => {
    const bare = { ...out, id: "x3", detail: "Delta One" };
    expect(connectingFlight(bare, [bare, on])).toBeNull();
  });
});
