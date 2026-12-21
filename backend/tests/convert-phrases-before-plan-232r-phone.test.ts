/**
 * Batch 232r, reader-16, a person whose plan had not reached the phone: with the plan refused and no copy on the phone, Convert offered "Japan"
 * and Phrases "Japanese" to a joining traveler who skips Japan (the trip's whole list: lib/cityFor ownCitiesOf keeps every
 * city when the phone holds no copy). Fixed means: until the plan is on the phone, both name only the country the phone
 * is in now, by its clock's zone, when that is one of the trip's countries (the tool works there with no plan: money and
 * words where you stand); a phone in none of them is offered neither until the plan comes. With the plan in hand, the
 * person's own countries, as before (Batch 157).
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const C: any = await import(`${SRC}/lib/cityFor.ts`);
const CITIES = [{ name: "Hanoi", country: "Vietnam" }, { name: "Hoi An", country: "Vietnam" }, { name: "Siem Reap", country: "Cambodia" }, { name: "Tokyo", country: "Japan" }];

describe("before the plan is on the phone", () => {
  it("only the trip's cities in the country the phone is in now", () => {
    expect(C.citiesWherePhoneIs(CITIES, "Asia/Ho_Chi_Minh").map((c: any) => c.name)).toEqual(["Hanoi", "Hoi An"]);
    expect(C.citiesWherePhoneIs(CITIES, "Asia/Saigon").map((c: any) => c.name)).toEqual(["Hanoi", "Hoi An"]);
    expect(C.citiesWherePhoneIs(CITIES, "Asia/Phnom_Penh").map((c: any) => c.name)).toEqual(["Siem Reap"]);
    expect(C.citiesWherePhoneIs(CITIES, "Asia/Tokyo").map((c: any) => c.name)).toEqual(["Tokyo"]);
  });
  it("a phone in none of the trip's countries (still at home): none", () => {
    expect(C.citiesWherePhoneIs(CITIES, "America/Los_Angeles")).toEqual([]);
    expect(C.citiesWherePhoneIs(CITIES, "Asia/Bangkok")).toEqual([]);
  });
  it("Convert asks it while the plan isn't on the phone; its own countries once it is", () => {
    expect(read("components/ConvertCard.tsx")).toMatch(/isPlanTrip\(idRef\.current\) && !planInHand\(idRef\.current\) \? citiesWherePhoneIs\(read\.cities\) : ownCitiesOf\(savedGuideData\(idRef\.current\), me, read\.cities\)/);
  });
  it("Phrases asks it while the plan isn't on the phone, and never falls back to the trip's name", () => {
    const p = read("components/PhraseCard.tsx");
    expect(p).toMatch(/const before = t\?\.plan === true && !copy;/);
    expect(p).toMatch(/cities: before \? citiesWherePhoneIs\(t\?\.cities \|\| \[\]\) : ownCitiesOf\(copy, user\?\.displayName, t\?\.cities \|\| \[\]\)/);
    expect(p).toMatch(/const countries = visited\.length \? visited : before \? \[\] : detectCountries\(/);
  });
});
