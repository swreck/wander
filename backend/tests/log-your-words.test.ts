/**
 * The Log shows the reader's own rows under "You". A row is stored about a named person ("Pat is in on …"), so the
 * words after "You" take the verb "You" takes (Dec 8 2026: production read 'You is in on "A cooking class"').
 * No database and no model: the phone's own wording file, and the page's line that uses it.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
const { changeRest, yourRest } = await import("../../frontend/src/lib/changeWords.ts");

describe("the Log's words for the reader's own rows", () => {
  it("a maybe the reader is in on reads 'are in on'", () => {
    const rest = changeRest("Pat", 'Pat is in on "A cooking class"');
    expect(rest).toBe('is in on "A cooking class"');
    expect(yourRest(rest)).toBe('are in on "A cooking class"');
    expect(yourRest(changeRest("Pat", 'Pat is no longer in on "A cooking class" (via Scout)'))).toBe('are no longer in on "A cooking class"');
  });

  it("the other verbs a sentence about one person can open with", () => {
    expect(yourRest("was in on it")).toBe("were in on it");
    expect(yourRest("has a note here")).toBe("have a note here");
    expect(yourRest("isn't going")).toBe("aren't going");
  });

  it("a row that already reads right after 'You' is left alone", () => {
    for (const s of ["added Bat Trang pottery village to Hanoi", "marked a deadline done", "added a maybe — tea", "island hopping is on", "wasabi farm added", "history changed"]) expect(yourRest(s)).toBe(s);
  });

  it("the Log uses it for the reader's rows only", () => {
    const page = fs.readFileSync(path.join(__dirname, "../../frontend/src/pages/HistoryPage.tsx"), "utf-8");
    expect(page).toMatch(/\{mine \? yourRest\(rest\) : rest\}/);
    expect(page).toMatch(/\{mine \? "You" : log\.userDisplayName\}/);
  });
});
