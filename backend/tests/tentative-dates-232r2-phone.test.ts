/**
 * Batch 232r PART TWO, the "Tentative" tag in a hotel card with several bookings. Met (Ken's Dec 21 day page, 402 and
 * 375 wide): a family of four's names and the tag beside them pushed that family's dates onto a line of their own
 * (ken-dec21-hotel-card-tentative-before-5cfe249-part-two). Fixed means: the tag sits with the dates it is about, on
 * their line, as one thing; with no dates it stays beside the names. A hotel whose every booking is tentative keeps the
 * tag beside its name. Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const day = fs.readFileSync(`${SRC}/pages/DayPage.tsx`, "utf-8");
const row = day.slice(day.indexOf("data-stay-booking>"), day.indexOf("data-stay-booking>") + 900);

describe("the Tentative tag goes with its dates", () => {
  it("inside the dates' own span, which does not break", () => {
    expect(row).toMatch(/<span data-stay-dates className="whitespace-nowrap">\{stayNights\(b\)\}\{tagHere && <TentativeTag \/>\}<\/span>/);
  });
  it("beside the names only when the booking has no dates", () => {
    expect(row).toMatch(/\{tagHere && !stayNights\(b\) && <TentativeTag \/>\}/);
  });
  it("only one family's booking among several is tentative: that one's line; all of them: the hotel's name", () => {
    expect(day).toMatch(/const tagHere = several && b\.tentative && !bookings\.every\(\(x\) => x\.stay\.tentative\);/);
    expect(day).toMatch(/\{s\.name\}\{bookings\.every\(\(b\) => b\.stay\.tentative\) && <TentativeTag \/>\}/);
  });
});
