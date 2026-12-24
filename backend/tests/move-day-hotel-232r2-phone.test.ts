/**
 * Batch 232r PART TWO, the new Home's hotel box on a move day. Met: Larisa, Dec 30, 9:00 AM, still in Hoi An, tapped
 * "Show a driver the address" and got the Siem Reap hotel. The lead's ruling: on a day the person changes hotels, the
 * box holds "Until you leave · {the hotel they woke in}" above "Tonight", with its own Maps link and its own driver
 * sheet for that hotel, until the person's first timed flight, train or transfer line of the day begins; with none,
 * until noon. After that the box is as before. Pictures: larisa-dec30-and-ken-dec25-move-day-hotel-box-all-part-two.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const H: any = await import(`${SRC}/lib/homeFirst.ts`);
const at = (h: number, m = 0) => h * 60 + m;

describe("the hotel the person woke in, until they leave", () => {
  it("the words", () => {
    expect(H.UNTIL_YOU_LEAVE).toBe("Until you leave");
    expect(read("components/HomeFirst.tsx")).toMatch(/\{UNTIL_YOU_LEAVE\} · <\/span>\{wokeIn\.name\}/);
  });
  // (Batch 245 A: the rule is lib/homeFirst wokeHotelGoneAt, which reads the person's own lines; a flight takes the hotel
  // at its minute, as here. Its other cases: b245-phone.test.ts)
  const still = (flights: number[], now: number) => now < H.wokeHotelGoneAt(flights.map((t) => ({ kind: "flight", title: "XY 1", at: t })));
  it("no timed flight, train or transfer: until noon", () => {
    expect(still([], at(9))).toBe(true);
    expect(still([], at(11, 59))).toBe(true);
    expect(still([], at(12))).toBe(false);
    expect(still([], at(15))).toBe(false);
  });
  it("with one: until the first begins, earlier or later than noon", () => {
    expect(still([at(10, 30)], at(10, 29))).toBe(true);
    expect(still([at(10, 30)], at(10, 30))).toBe(false);
    expect(still([at(14), at(16)], at(13))).toBe(true);
    expect(still([at(16), at(14)], at(14, 5))).toBe(false);
  });
  it("only on a day the hotel changes, and only with the morning's hotel's address", () => {
    const g = read("components/TripGlance.tsx");
    expect(g).toMatch(/const lastNight = myNight\(nightOf\(addDays\(today, -1\), data\.stays, data\.items, tripWide, true\), me\);/);
    expect(g).toMatch(/woke && woke\.address && night && night\.stays\.length > 0 && !night\.stays\.some\(\(s\) => s\.stay\.id === woke\.id \|\| s\.stay\.name === woke\.name\)/);
    expect(g).toMatch(/landing: isLanding\(i\)/);
    expect(g).toMatch(/&& tripNow < wokeHotelGoneAt\(wokeLines\)/);
  });
  it("its own driver sheet and its own Maps link, for that hotel", () => {
    const c = read("components/HomeFirst.tsx");
    expect(c).toMatch(/onClick=\{\(\) => setSheet\("woke"\)\} data-woke-driver-button/);
    expect(c).toMatch(/\{wokeIn && sheet === "woke" && <DriverSheet name=\{wokeIn\.name\} address=\{wokeIn\.address\}/);
    expect(c).toMatch(/<a href=\{wokeIn\.directionsHref\}[^>]*data-woke-directions/);
    expect(c).toMatch(/\{driver && sheet === "tonight" && <DriverSheet \{\.\.\.driver\}/);
  });
  it("above tonight's line, inside the one box", () => {
    const c = read("components/HomeFirst.tsx");
    const box = c.slice(c.indexOf("data-tonight-box"), c.indexOf("{tonightLinks}", c.indexOf("data-tonight-box")));
    expect(box.indexOf("data-until-you-leave")).toBeGreaterThan(0);
    expect(box.indexOf("data-until-you-leave")).toBeLessThan(box.indexOf("{tonight}"));
  });
});
