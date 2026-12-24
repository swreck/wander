/**
 * Batch 245: Home never says you are somewhere you have left (Dec 24 2026; reader 2's small 4 and reader 3's findings
 * 1, 2 and 3 of Batch 244). Each section is one fix, written before its change and shown failing on f4b9ceb (B245_SRC
 * points at that commit's frontend/src). Pure rules are read straight from frontend/src; where a screen draws them, its
 * source is read. Made-up people, hotels and places only.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B245_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => { try { return fs.readFileSync(`${SRC}/${p}`, "utf-8"); } catch { return ""; } };
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const glance = read("components/TripGlance.tsx");
const dayPage = read("pages/DayPage.tsx");
const at = (h: number, m = 0) => h * 60 + m;
/** one of the person's own lines on a day they change hotels, as the rule reads it */
const ln = (kind: string, title: string, time: number | null, more: Record<string, unknown> = {}) => ({ kind, title, at: time, ...more });
/** whether Home still names the hotel the person woke in at `now`, by the rule */
const still = (lines: ReturnType<typeof ln>[], now: number) => typeof H.wokeHotelGoneAt === "function" && now < H.wokeHotelGoneAt(lines);
const gone = (lines: ReturnType<typeof ln>[], now: number) => typeof H.wokeHotelGoneAt === "function" && now >= H.wokeHotelGoneAt(lines);

describe("A. Home drops the hotel the person has left", () => {
  // Dec 26 as the plan writes it: an untimed check-out, breakfast in the lobby, the 5:45 departure, an untimed flight
  // line, the 9:30 arrival in another town, the afternoon ride
  const leaveDay = [
    ln("checkout", "Check out · Hotel Lantern", null), ln("meal", "Breakfast boxes and coffee in the lobby", at(5, 30)),
    ln("tour", "Leave the Lantern for the airport", at(5, 45)), ln("travel", "Flight to Riverton", null),
    ln("tour", "Arrive in Riverton", at(9, 30)), ln("tour", "Safety talk, then the ride", at(12)),
  ];
  it("a line that says it leaves takes the hotel away once it has begun; in its own minute the person is in the lobby", () => {
    for (const t of [at(4, 45), at(5, 30), at(5, 45)]) expect(still(leaveDay, t)).toBe(true);
    for (const t of [at(5, 46), at(7), at(8), at(9, 30), at(11), at(14)]) expect(gone(leaveDay, t)).toBe(true);
  });
  // Dec 25 as the plan writes it: an untimed check-out of last night's hotel, tonight's check-in put before the 10:30
  // meeting held at tonight's hotel
  const meetDay = [
    ln("checkin", "Check in · Hotel Harbour", null), ln("meeting", "Meet the leaders · the bar at Hotel Harbour", at(10, 30), { toTonight: true }),
    ln("tour", "Cyclo ride", at(11, 30)), ln("checkout", "Check out · Hotel Lantern", null),
  ];
  it("the line a check-in at tonight's hotel is put before: the person is at tonight's hotel by then", () => {
    for (const t of [at(8), at(10, 29)]) expect(still(meetDay, t)).toBe(true);
    for (const t of [at(10, 30), at(11, 30)]) expect(gone(meetDay, t)).toBe(true);
  });
  it("a check-out with its own hour: the hotel goes once that hour has passed, never earlier", () => {
    const day = [ln("checkout", "Check out · Hotel Lantern", at(11)), ln("travel", "Bus · Hotel Lantern → the station", at(16, 10)), ln("train", "Express 51", at(19, 5))];
    for (const t of [at(10), at(11)]) expect(still(day, t)).toBe(true);
    for (const t of [at(11, 1), at(12), at(16, 10), at(21)]) expect(gone(day, t)).toBe(true);
    // a morning outing that leaves before the check-out's hour does not take the hotel away early
    const outing = [ln("travel", "Shuttle to the ride's start", at(8)), ln("checkout", "Check out · Hotel Lantern", at(12))];
    for (const t of [at(8, 30), at(11, 59), at(12)]) expect(still(outing, t)).toBe(true);
    expect(gone(outing, at(12, 1))).toBe(true);
  });
  it("a transfer from the hotel keeps it in its own minute; a flight or a train, which start elsewhere, take it at theirs", () => {
    const shuttle = [ln("checkout", "Check out · Hotel Lantern", null), ln("meal", "Breakfast", at(6)), ln("travel", "Shuttle to the ride's start", at(7))];
    expect(still(shuttle, at(7))).toBe(true);
    expect(gone(shuttle, at(7, 1))).toBe(true);
    const flight = [ln("checkout", "Check out · Hotel Lantern", null), ln("flight", "XY 12 · Riverton → Harbour City", at(10, 30))];
    expect(still(flight, at(10, 29))).toBe(true);
    expect(gone(flight, at(10, 30))).toBe(true);
    const train = [ln("train", "Express 51", at(14)), ln("train", "Express 52", at(16))];
    expect(still(train, at(13))).toBe(true);
    expect(gone(train, at(14, 5))).toBe(true);
  });
  it("a landing never counts, and a day with nothing that moves the person keeps the hotel until noon", () => {
    const landing = [ln("flight", "Land at Harbour City · XY 12", at(5, 45), { landing: true }), ln("meal", "Lunch", at(13))];
    expect(still(landing, at(11, 59))).toBe(true);
    expect(gone(landing, at(12))).toBe(true);
    expect(still([], at(11, 59))).toBe(true);
    expect(gone([], at(12))).toBe(true);
  });
  it("Home's switched branch reads the person's own lines through that rule, tonight's check-in included", () => {
    expect(glance).toMatch(/checkinBefore\(i, todays\)/);
    expect(glance).toMatch(/toTonight: /);
    expect(glance).toMatch(/&& tripNow < wokeHotelGoneAt\(/);
    expect(glance).not.toMatch(/morningHotelStill\(/);
  });
});

describe("B. the closed check-in row: its address is the title's second line, whatever the time column holds", () => {
  // the closed row's own branch: from the short line's comment to the full card's return
  const closed = dayPage.slice(dayPage.indexOf("// A short line (day design, Oct 8"), dayPage.indexOf("day-stop mt-2 rounded-lg border p-2.5 transition-shadow"));
  const ownBranch = closed.slice(closed.indexOf("if (rowAddress && !thumbPhoto && !nested) {"), closed.indexOf("// (under her line in her plan"));
  it("a check-in row with its address has its own layout: the time column beside one column holding the title and the address", () => {
    expect(ownBranch.length).toBeGreaterThan(0);
    const col = ownBranch.slice(ownBranch.indexOf("{timeCol}"));
    expect(col.indexOf('<div className="flex-1 min-w-0">')).toBeGreaterThan(0);
    // the title, then the address, in that one column
    expect(col.indexOf("{titleCol}")).toBeGreaterThan(col.indexOf('<div className="flex-1 min-w-0">'));
    expect(col.indexOf("<AddressCopy address={rowAddress}")).toBeGreaterThan(col.indexOf("{titleCol}"));
    // a second line's spacing, as the title column's own second lines have (mt-0.5)
    expect(col).toMatch(/<AddressCopy address=\{rowAddress\} name=\{[^}]+\} className="mt-0\.5" \/>/);
  });
  it("the row still opens from its time and title, and the address's buttons stay their own taps", () => {
    expect(ownBranch).toMatch(/data-check-in-row/);
    expect(ownBranch).toMatch(/onClick=\{\(\) => setOpen\(true\)\} data-check-in-row/);
    expect(ownBranch).toMatch(/<div onClick=\{\(e\) => e\.stopPropagation\(\)\}[^>]*data-check-in-under>/);
  });
  it("every other closed row is drawn as before: the one button, and what sits under it below", () => {
    expect(closed).toMatch(/const rowBtn = \(\n\s*<button onClick=\{\(\) => setOpen\(true\)\} aria-expanded=\{false\} className=\{`w-full flex gap-3 text-left min-h-\[44px\] \$\{nested \? "px-2\.5 pt-2 pb-1\.5" : "px-3 pt-3 pb-2"\}`\}>\n\s*\{timeCol\}\n\s*\{titleCol\}/);
    expect(closed).toMatch(/\{rowAddress && <AddressCopy address=\{rowAddress\} name=\{i\.title\.replace\(\/\^\.\*Check in · \/, ""\)\} \/>\}/);
  });
});

describe("C. in the evening Home does not lead with rides that have ended", () => {
  const T = (h: number, m = 0) => Date.UTC(2027, 0, 7, h, m);
  const done = (rides: { end: number | null; flight: boolean }[]) => (typeof H.ridesDoneAt === "function" ? H.ridesDoneAt(rides) : "missing");
  const ride = (end: number | null, flight = false) => ({ end, flight });
  it("a day of a bus and a train: the rides have all ended when the train arrives", () => {
    expect(done([ride(T(17, 59)), ride(T(20, 23))])).toBe(T(20, 23));
  });
  it("a landing, an untimed transfer, a train and a bus: ended with the bus; the untimed one before them does not hold it", () => {
    expect(done([ride(T(5, 45), true), ride(null), ride(T(9, 56)), ride(T(12, 51))])).toBe(T(12, 51));
  });
  it("the day's last ride has no time (a flight the tour books): never known, so nothing leaves", () => {
    expect(done([ride(T(13, 30)), ride(null, true)])).toBeNull();
    expect(done([])).toBeNull();
  });
  it("a flight landing as the last ride keeps the day's rides an hour more, for the belt", () => {
    expect(H.LANDED_FLIGHT_HELD_MIN).toBe(60);
    expect(done([ride(T(9)), ride(T(14), true)])).toBe(T(15));
    // an earlier flight followed by a later train: the train's end
    expect(done([ride(T(8), true), ride(T(11))])).toBe(T(11));
  });
  it("Home's switched branch: once they have ended, the ride lines and the border's row leave the card, on the plan trip only", () => {
    expect(glance).toMatch(/if \(!isPlanTrip\(tripId\)\) return false;\n\s*const done = ridesDoneAt\(/);
    expect(glance).toMatch(/if \(ridesDone && rideLine\(l\.key\)\) return -1;/);
    expect(glance).toMatch(/\.filter\(\(l\): l is FirstLine => !!l && !\(ridesDone && rideLine\(l\.key\)\)\);/);
    expect(glance).toMatch(/papers=\{border\.first \|\| ridesDone \? null : border\.row\}/);
    expect(glance).toMatch(/papersFirst=\{border\.first && !ridesDone \? border\.row : null\}/);
  });
});
