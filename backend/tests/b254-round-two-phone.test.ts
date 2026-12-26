/**
 * Batch 254, round two (Dec 27 2026): a plan anyone adds is everyone's, on Home as on the day page.
 * Written before the code, and run failing on ba6c556.
 *
 * Larisa opens Home at 2:40 PM on Sunday in Hué. Ken added the salt coffee at 3:00 PM. Before this round her "Your day,
 * in order" went from the afternoon shuttle to 4:00 PM, and the coffee sat below the Tonight card under "The others
 * today": she would miss it. The form tells the one adding a plan "Everyone on the trip sees it", so it stands in every
 * person's day at its time, with "Added by Ken · come along if you like" under it. "The others today" keeps only the
 * plan's own lines for other people. The screens are walked in the browser (scratch b254/walk/final2).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => (fs.existsSync(`${SRC}/${p}`) ? fs.readFileSync(`${SRC}/${p}`, "utf-8") : "");
const lib = async (p: string): Promise<any> => (fs.existsSync(`${SRC}/${p}`) ? import(`${SRC}/${p}`) : {});

describe("Larisa's Home at 2:40 PM: Ken's 3:00 PM coffee is in her day, in order", () => {
  it("every plan added for today goes in the person's own list, timed or not; none is set aside as another's", () => {
    const home = read("components/TripGlance.tsx");
    expect(home).toContain("const todayChoices = allTodayChoices;");
    expect(home).not.toMatch(/theirChoices/);
    expect(home).not.toMatch(/choiceIsFor\(c, me\)/);
  });
  it("\"The others today\" holds only the plan's own lines for other people", () => {
    const home = read("components/TripGlance.tsx");
    expect(home).not.toMatch(/theirChoiceRows/);
    expect(home).toMatch(/othersRowWords\(theirLines\.length\)/);
  });
  it("under it, who added it and that she is welcome, in the day page's words", async () => {
    const A = await lib("lib/addedBy.ts");
    expect(A.addedByWords({ addedBy: "Ken", text: "Cà Phê Muối" }, "Larisa", "Larisa")).toBe("Added by Ken · come along if you like");
    expect(A.addedByWords({ addedBy: "Ken", text: "A walk by the river after dinner" }, "Larisa", "Larisa")).toBe("Added by Ken · come along if you like");
    expect(A.addedByWords({ addedBy: "Ken", text: "Cà Phê Muối" }, "Ken", "Larisa")).toBe("Added by you");
  });
});

describe("The day page agrees: another person's added plan is a line of the day, never folded with the others'", () => {
  it("no added plan is put under the others' row, and none is kept out of Next", () => {
    const day = read("pages/DayPage.tsx");
    expect(day).not.toMatch(/theirPlan/);
    expect(day).not.toMatch(/timedOwn\.filter\(theirPlan\)/);
    expect(day).not.toMatch(/theirsUnderWay/);
  });
});
