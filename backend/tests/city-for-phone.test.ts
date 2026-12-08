/**
 * A person's city on a day, on the phone (frontend lib/cityFor.ts) and on the server (services/eggs.ts cityFor): one rule,
 * the same answer (Batch 155, Dec 7 2026; Fable's plan A1). Made-up people in December's shape: Ken and Larisa in Ho Chi Minh
 * City the nights of Dec 19–21 while their Hanoi booking still covers them; Andy and Julie fly out Dec 20 and land in Hanoi.
 * And the screens that read it: the day's title, Home's headline and Today band, the calendar, the map, the night card.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { cityFor as serverCity, type EggPerson, type EggPlace } from "../src/services/eggs.js";
const phone = await import("../../frontend/src/lib/cityFor.ts");

const place: EggPlace = {
  start: "2026-12-07", before: "vietnam",
  stays: [
    { city: "Hanoi", forWhom: "Ken & Larisa", from: "2026-12-15", to: "2026-12-20" },
    { city: "Hanoi", forWhom: "Ken & Larisa", from: "2026-12-20", to: "2026-12-25" },
    { city: "Hanoi", forWhom: "Andy & Julie", from: "2026-12-21", to: "2026-12-25" },
    { city: "Hanoi", forWhom: "Everyone", from: "2026-12-25", to: "2026-12-26" },
    { city: "Hué", forWhom: "Everyone", from: "2026-12-26", to: "2026-12-28" },
  ],
  openNights: [{ city: "Ho Chi Minh City", who: "Ken & Larisa", from: "2026-12-19", to: "2026-12-22" }],
  dayCity: { "2026-12-18": "Hanoi", "2026-12-19": "Ho Chi Minh City", "2026-12-20": "Ho Chi Minh City", "2026-12-21": "Ho Chi Minh City", "2026-12-22": "Hanoi", "2026-12-23": "Hanoi", "2026-12-24": "Hanoi", "2026-12-25": "Hanoi", "2026-12-26": "Hué", "2026-12-27": "Hué" },
};
const people: EggPerson[] = [
  { name: "Ken", from: "2026-12-14", to: "2026-12-27", lane: null },
  { name: "Larisa", from: "2026-12-14", to: "2026-12-27", lane: null },
  { name: "Andy", from: "2026-12-20", to: "2026-12-27", lane: null },
  { name: "Julie", from: "2026-12-20", to: "2026-12-27", lane: null },
  { name: "Pat", from: "2026-12-25", to: "2026-12-27", lane: null },
];
const facts = (p: EggPerson) => ({
  dayCity: (d: string) => place.dayCity[d] ?? null,
  stays: place.stays, open: place.openNights, mine: { from: p.from, to: p.to },
});
const read = (p: string) => fs.readFileSync(path.resolve(__dirname, p), "utf-8");

describe("one rule, phone and server", () => {
  it("the same city for every person on every day", () => {
    for (const p of people) for (const d of Object.keys(place.dayCity)) expect(phone.cityFor(p.name, d, facts(p)), `${p.name} ${d}`).toBe(serverCity(p, d, place));
  });
  it("Andy and Julie: Hanoi on Dec 20 and 21; Ken: Ho Chi Minh City Dec 19–21", () => {
    expect(phone.cityFor("Andy", "2026-12-20", facts(people[2]))).toBe("Hanoi");
    expect(phone.cityFor("Julie", "2026-12-21", facts(people[3]))).toBe("Hanoi");
    expect(["2026-12-19", "2026-12-20", "2026-12-21"].map((d) => phone.cityFor("Ken", d, facts(people[0])))).toEqual(["Ho Chi Minh City", "Ho Chi Minh City", "Ho Chi Minh City"]);
  });
  it("a day in the air: the night before when it is theirs (4a), only otherwise the next night (4b), phone and server alike", () => {
    // Jan 1's shape: they woke in Siem Reap, spend the day at Angkor Wat and fly that night; Shiga Kogen is tomorrow night
    const jan: EggPlace = { start: "2026-12-07", before: "vietnam", openNights: [],
      stays: [{ city: "Siem Reap", forWhom: "Everyone", from: "2026-12-30", to: "2027-01-01" }, { city: "Shiga Kogen", forWhom: "Ken & Larisa", from: "2027-01-02", to: "2027-01-07" }],
      dayCity: { "2026-12-30": "Siem Reap", "2026-12-31": "Siem Reap", "2027-01-01": "Shiga Kogen", "2027-01-02": "Shiga Kogen" } };
    const ken: EggPerson = { name: "Ken", from: "2026-12-30", to: "2027-01-07", lane: null };
    const janFacts = { dayCity: (d: string) => jan.dayCity[d] ?? null, stays: jan.stays, open: [], mine: { from: ken.from, to: ken.to } };
    expect(phone.cityFor("Ken", "2027-01-01", janFacts)).toBe("Siem Reap");
    expect(serverCity(ken, "2027-01-01", jan)).toBe("Siem Reap");
    // their first day with nothing of theirs the night before: arriving, so their next night (Andy, Dec 20 → Hanoi above)
    expect(phone.cityFor("Andy", "2026-12-20", facts(people[2]))).toBe(serverCity(people[2], "2026-12-20", place));
  });
  it("no person or no days known: the day's city", () => {
    expect(phone.cityFor(null, "2026-12-21", facts(people[2]))).toBe("Ho Chi Minh City");
    expect(phone.cityFor("Andy", "2026-12-21", { ...facts(people[2]), mine: null })).toBe("Ho Chi Minh City");
  });
});

describe("the screens read it (Batch 155)", () => {
  it("the day: title, band and forecast follow the person's city; Play tomorrow too", () => {
    const day = read("../../frontend/src/pages/DayPage.tsx");
    expect(day).toMatch(/const ownCity = cityRowFor\(data, me, date\);/);
    expect(day).toMatch(/const cityName = ownCity\?\.name \|\| day\?\.city\?\.name/);
    expect(day).toMatch(/const bandCity = trip\?\.cities\.find\(\(c\) => c\.id === \(ownCity\?\.id \|\| day\?\.cityId/);
    expect(day).toMatch(/const cityId = ownCity\?\.id \|\| day\?\.cityId/);
    expect(day).toMatch(/const city = cityOnDay\(tomorrowDate\);/);
  });
  it("the night card: the reader's own night first (a plan trip; her Guide's trip keeps its order)", () => {
    const day = read("../../frontend/src/pages/DayPage.tsx");
    expect(day).toMatch(/const mine = \(who: string \| null\) => !v\.plan \|\| isFor\(\{ forWhom: who \}, me\);/);
    expect(day).toMatch(/return \[\.\.\.night\.away\.filter\(\(a\) => mine\(a\.who\)\)\.map\(awayLi\), \.\.\.night\.stays\.filter\(\(x\) => mine\(x\.who\)\)\.map\(stayLi\),/);
  });
  it("Home: the headline's city, Today's band and tomorrow's place", () => {
    const g = read("../../frontend/src/components/TripGlance.tsx");
    expect(g).toMatch(/const firstCity = cityRowFor\(data, me, myFirst\) \|\|/);
    expect(g).toMatch(/const todayCity = cityRowFor\(data, me, today\) \|\|/);
    expect(g).toMatch(/const where = cityRowFor\(data, me, tomorrow\)\?\.name \|\| d\?\.city\?\.name;/);
  });
  it("the calendar: each square's city and colour; Ho Chi Minh City reads HCMC there only", () => {
    const o = read("../../frontend/src/pages/TripOverview.tsx");
    expect(o).toMatch(/cityRowFor\(copy, user\?\.displayName, date\)/);
    expect(o).toMatch(/const cityId = cityOfDay\?\.\(/);
    expect(o).toMatch(/const cityColor = plain \? PLAIN_SQUARE : getCityPastel\(cities, cityId\);/);
    expect(o).toMatch(/"ho chi minh city": \["HCMC"\]/);
  });
  it("the calendar's date is never pushed out of its square: at large text the town gives way", () => {
    const o = read("../../frontend/src/pages/TripOverview.tsx");
    expect(o).toMatch(/className=\{`cal-square aspect-\[3\/4\]/);
    expect(o).toMatch(/className="shrink-0 text-xs font-bold/);
    expect(o).toMatch(/className="cal-name min-h-0 overflow-hidden/);
    const css = read("../../frontend/src/index.css");
    expect(css).toMatch(/\.cal-square \{ container-type: size; \}/);
    expect(css).toMatch(/@container \(max-height: 50px\) \{\s*\.cal-name \{ display: none; \}/);
  });
  it("the map: stops from the person's own days, each with their own city (a plan trip only), so a marker's date is theirs", () => {
    const m = read("../../frontend/src/components/HomeTripMap.tsx");
    const lib = read("../../frontend/src/lib/cityFor.ts");
    // one copy of the rule, in lib: their own days, each with their own city
    expect(lib).toMatch(/if \(!data \|\| !isPlanTrip\(data\.trip\.id\) \|\| !own\?\.from \|\| !own\?\.to\) return null;/);
    expect(lib).toMatch(/if \(date < own\.from \|\| date > own\.to\) continue;\s*const c = cityRowFor\(data, me, date\)\?\.id \|\| d\.cityId;/);
    expect(m).toMatch(/const list = ownCityDays\(savedGuideData\(tripId\), me, days\);/);
    expect(m).toMatch(/const sorted: \{ date: string; cityId: string \| null \}\[\] = mineDays \? JSON\.parse\(mineDays\)\s*: \[\.\.\.days\]\.filter\(\(d\) => d\.cityId\)/);
  });
  it("the calendar: outside their days, a city never theirs is not named (the same set as the map's)", () => {
    const o = read("../../frontend/src/pages/TripOverview.tsx");
    expect(o).toMatch(/cities: ownCityIds\(copy, user\?\.displayName, days\)/);
    expect(o).toMatch(/const plain = outside && !!ownDays\?\.cities && !ownDays\.cities\.has\(cityId\);/);
    expect(o).toMatch(/const city = plain \? undefined : cities\.find/);
    expect(o).toMatch(/aria-label=\{plain \? dateWords :/);
    expect(o).toMatch(/const wx = !plain &&/);
    expect(o).toMatch(/const PLAIN_SQUARE = "#f5f3f0";/);
    expect(o).toMatch(/<div key=\{di\} className="aspect-\[3\/4\] rounded-lg bg-\[#f5f3f0\]" \/>/);
  });
  it("her Guide's trip (Japan) gets no rule on the phone: every caller keeps its old answer", () => {
    expect(read("../../frontend/src/lib/cityFor.ts")).toMatch(/if \(!data \|\| !isPlanTrip\(data\.trip\.id\)\) return null;/);
  });
});
