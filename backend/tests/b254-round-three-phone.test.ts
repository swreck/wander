/**
 * Batch 254, round three (Dec 27 2026), from the fresh reader. Written before the code, and run failing on 09a8a60.
 *
 * Larisa opens today at 2:40 PM in Hué. Ken's 3:00 PM salt coffee is on it. She reads how far it is from the hotel to
 * choose Walk or Taxi. A time outside its hours reads as "Not open at …", never as a closing time. When Ken adds a plan,
 * the plan's own line near that time is quoted, so its words read as the plan's. "That's already on this day at 3:00 PM."
 * goes once the person does something new in the form. The screens are walked in the browser (scratch b254/walk/final3).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => (fs.existsSync(`${SRC}/${p}`) ? fs.readFileSync(`${SRC}/${p}`, "utf-8") : "");
const lib = async (p: string): Promise<any> => (fs.existsSync(`${SRC}/${p}`) ? import(`${SRC}/${p}`) : {});

const SUN = "2026-12-27";
const every = (open: string, close: string) => [0, 1, 2, 3, 4, 5, 6].map((d) => ({ open: { day: d, time: open }, close: { day: d, time: close } }));
const H = (periods: any[]) => ({ weekly: periods, dated: [], status: "OPERATIONAL", at: 0 });

describe("Larisa's line: how far the café is, under its address", () => {
  it("the line takes the server's distance words and puts them under the address, nowhere when there are none", () => {
    const line = read("components/AddPlace.tsx");
    expect(line).toMatch(/howFar\?: string \| null/);
    // (the place's own line: one quiet line under the address, given to the address block)
    expect(line).toMatch(/<AddressCopy address=\{place\.address\} name=\{name\}[^>]*under=\{place\.howFar/);
    const copy = read("components/AddressCopy.tsx");
    expect(copy).toMatch(/under\?: /);
    expect(copy).toMatch(/data-address-under/);
  });
});

describe("The form's warnings, in the reader's words", () => {
  it("a time outside the hours: \"Not open at 11:30 PM on Sunday.\"; a day it never opens: \"Closed all day on Sunday.\"", async () => {
    const f = await lib("lib/placeDay.ts");
    expect(f.closedWords(H(every("0700", "2200")), SUN, "23:30")).toBe("Not open at 11:30 PM on Sunday.");
    expect(f.closedWords(H([{ open: { day: 1, time: "0700" }, close: { day: 1, time: "2200" } }]), SUN, "15:00")).toBe("Closed all day on Sunday.");
  });
  it("the plan's line near the time, in curly quotes", async () => {
    const f = await lib("lib/placeDay.ts");
    const lines = [{ time: "16:00", title: "Optional: shuttle from the lobby for a short tour of the Citadel" }];
    expect(f.formWarnings({ picked: null, date: SUN, time: "15:00", lines }))
      .toEqual(["The plan has “Optional: shuttle from the lobby for a short tour of the Citadel” at 4:00 PM."]);
  });
});

describe("\"That's already on this day at 3:00 PM.\" goes when the person does something new", () => {
  it("the words, and which notice a new step in the form clears", async () => {
    const f = await lib("lib/placeDay.ts");
    expect(f.alreadyWords?.("15:00")).toBe("That's already on this day at 3:00 PM.");
    expect(f.alreadyWords?.(null)).toBe("That's already on this day.");
    expect(f.afterFormStep?.("That's already on this day at 3:00 PM.")).toBeNull();
    // (any other notice stays: "Saved on this phone" waits for signal)
    expect(f.afterFormStep?.("Saved on this phone — I'll add it for everyone when you have signal.")).toBe("Saved on this phone — I'll add it for everyone when you have signal.");
    expect(f.afterFormStep?.(null)).toBeNull();
  });
  it("new words, a new search, a pick and a drop each tell the day page", () => {
    const form = read("components/AddPlace.tsx");
    expect(form).toMatch(/onStep\?: \(\) => void/);
    expect(form).toMatch(/setDraft\(e\.target\.value\); onStep\?\.\(\)/);
    expect(form).toMatch(/async function find\(\) \{\n\s+if \(asking\.current \|\| !findShows\(draft\)\) return;\n\s+onStep\?\.\(\);/);
    expect(form).toMatch(/onClick=\{\(\) => \{ setPicked\(m\); onStep\?\.\(\); \}\}/);
    expect(form).toMatch(/onClick=\{\(\) => \{ setPicked\(null\); setOutcome\(null\); onStep\?\.\(\); \}\}/);
  });
  it("the day page says it in the form's words and clears it on the form's step", () => {
    const day = read("pages/DayPage.tsx");
    expect(day).toMatch(/r\.already \? alreadyWords\(r\.choice\.time\) : null/);
    expect(day).toMatch(/onStep=\{\(\) => setNotice\(afterFormStep\)\}/);
  });
});
