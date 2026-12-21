/**
 * Batch 232r PART TWO, after reader 19, two small ones (the lead's ruling 7).
 * (a) Met: on a move day "Until you leave · Hanoi Solis Hotel" named the hotel the person woke in, with its driver's
 *     button and directions, and never said its address in words, while "Tonight" says its own. Fixed means: the
 *     address the stay holds, under the name, as "Tonight" shows its own (Home's buttons are not moved or restyled).
 * (b) Met: "Earlier today: Bat Trang bike and ceramics tour and 1 / more ›", "more ›" alone on the row's second line at
 *     402 pt. Fixed means: the row's last words and its mark never part ("and 1 more ›" together; with one line, its
 *     last word and the mark).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const D: any = await import(`${SRC}/lib/daySimple.ts`);
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");

describe("(a) the hotel woke in, on a move day: its address under its name", () => {
  it("Home's \"Until you leave\" says the address the stay holds, in Tonight's look", () => {
    const home = read("components/HomeFirst.tsx");
    const part = home.slice(home.indexOf("data-until-you-leave"), home.indexOf("data-woke-driver-button"));
    expect(part).toContain('<p className="text-sm text-[#514636] mt-0.5 [overflow-wrap:anywhere]" data-woke-address>{wokeIn.address}</p>');
    expect(part.indexOf("{wokeIn.name}")).toBeLessThan(part.indexOf("data-woke-address"));
  });
});

describe("(b) \"Earlier today\": the last words and the mark together", () => {
  it("\"and 1 more\" is kept whole", () => {
    expect(D.earlierTodayTail("Bat Trang bike and ceramics tour and 1 more")).toEqual(["Bat Trang bike and ceramics tour", "and 1 more"]);
    expect(D.earlierTodayTail("Breakfast and 12 more")).toEqual(["Breakfast", "and 12 more"]);
  });
  it("one line: its last word", () => {
    expect(D.earlierTodayTail("Bat Trang bike and ceramics tour")).toEqual(["Bat Trang bike and ceramics", "tour"]);
    expect(D.earlierTodayTail("Breakfast")).toEqual(["", "Breakfast"]);
  });
  it("the day page's row keeps the tail and its mark on one line", () => {
    const day = read("pages/DayPage.tsx");
    expect(day).toContain('Earlier today: {tail[0]}{tail[0] ? " " : ""}<span className="whitespace-nowrap">{tail[1]} {showEarlier ? "‹" : "›"}</span>');
  });
});
