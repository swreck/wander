/**
 * Batch 256: Home on the last three days of a guided tour. In the afternoon and evening, Home's list starts with
 * something still ahead or under way, never the morning ride or lunch. A line the plan names for a part of the day
 * ("Morning:", "Morning ride:", "Lunch:", "Afternoon:", "Afternoon ride:") leaves Home's rows once that part is over:
 * morning at 12:00 PM, lunch at 3:00 PM, afternoon at 5:00 PM. One word may stand between the part's name and the colon.
 * Lines are made up in the form of a tour's; names are Ken, Larisa, Andy, Julie.
 * Rules from frontend/src (B256_SRC points at Batch 256's starting head to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B256_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  get length() { return store.size; }, key: (k: number) => [...store.keys()][k] ?? null,
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const glance = read("components/TripGlance.tsx");
const at = (h: number, m = 0) => h * 60 + m;

describe("Batch 256: a part of the day that is over leaves Home", () => {
  it("\"Morning ride:\" leaves at noon", () => {
    expect(H.partOfDayOver("Morning ride: Cam Kim to Aroi", at(11, 59))).toBe(false);
    expect(H.partOfDayOver("Morning ride: Cam Kim to Aroi", at(12))).toBe(true);
  });
  it("\"Lunch:\" leaves at 3:00 PM", () => {
    expect(H.partOfDayOver("Lunch: fresh seafood, a local favorite", at(14, 59))).toBe(false);
    expect(H.partOfDayOver("Lunch: fresh seafood, a local favorite", at(15))).toBe(true);
    expect(H.partOfDayOver("Lunch: a hands-on cooking class with Lulu at Vy's Market", at(16, 30))).toBe(true);
    expect(H.partOfDayOver("Lunch: a Khmer meal at a friend's home", at(16, 30))).toBe(true);
  });
  it("\"Afternoon ride:\" leaves at 5:00 PM", () => {
    expect(H.partOfDayOver("Afternoon ride: the General's House to Bayon", at(16, 59))).toBe(false);
    expect(H.partOfDayOver("Afternoon ride: the General's House to Bayon", at(17))).toBe(true);
  });
  it("never, even at 11:00 PM: a line that does not open with a part of the day and a colon", () => {
    for (const t of [
      "The rest of the afternoon is yours",
      "Afterwards, your choice",
      "Shuttle from reception to lunch",
      "Lunch at the hotel",
      "Dinner at your leisure at the Nam Hai",
      "Morning market walk in town: x",
    ]) expect(H.partOfDayOver(t, at(23)), t).toBe(false);
  });
  it("the old cases still hold", () => {
    expect(H.partOfDayOver("Morning: Hang Gai and Dong Xuan Market", at(11, 59))).toBe(false);
    expect(H.partOfDayOver("Morning: Hang Gai and Dong Xuan Market", at(12))).toBe(true);
    expect(H.partOfDayOver("Afternoon: Temple of Literature", at(16, 59))).toBe(false);
    expect(H.partOfDayOver("Afternoon: Temple of Literature", at(17))).toBe(true);
  });
  it("Home's rows only: both call sites in the day card are as they were", () => {
    expect(glance).toContain("!partOfDayOver(l.title, tripNow))");
    expect(glance).toContain("todays.filter((i) => theirs(i) && !partOfDayOver(i.title, tripNow)");
  });
});
