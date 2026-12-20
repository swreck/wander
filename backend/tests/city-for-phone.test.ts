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
    // (Batch 213: one hotel with several bookings is one card; a hotel is the reader's own when any of its bookings is)
    expect(day).toMatch(/const mineH = \(h: typeof night\.stays\) => h\.some\(\(x\) => mine\(x\.who\)\);/);
    expect(day).toMatch(/return \[\.\.\.night\.away\.filter\(\(a\) => mine\(a\.who\)\)\.map\(awayLi\), \.\.\.hotels\.filter\(mineH\)\.map\(stayLi\),/);
  });
  it("Home: the headline's city, Today's band and tomorrow's place", () => {
    const g = read("../../frontend/src/components/TripGlance.tsx");
    expect(g).toMatch(/const firstCity = cityRowFor\(data, me, myFirst\) \|\|/);
    expect(g).toMatch(/const todayCity = cityRowFor\(data, me, today\) \|\|/);
    expect(g).toMatch(/const where = cityRowFor\(data, me, tomorrow\)\?\.name \|\| d\?\.city\?\.name;/);
  });
  it("the calendar: each square's city and colour; Ho Chi Minh City reads HCMC there only", () => {
    const o = read("../../frontend/src/pages/TripOverview.tsx");
    expect(o).toMatch(/cityRowFor\(copy, viewerOf\(user\), date\)/);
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
    // (Batch 232o: from the plan as it arrives, else the phone's copy; worked out again when it arrives)
    expect(m).toMatch(/const list = ownCityDays\(planNow\(\), me, days\);/);
    expect(m).toMatch(/const planNow = \(\): TripGuideData \| null => \(arrived && arrived\.tripId === tripId \? arrived\.data : null\) \|\| savedGuideData\(tripId\);/);
    expect(m).toMatch(/const sorted: \{ date: string; cityId: string \| null \}\[\] = mineDays \? JSON\.parse\(mineDays\)\s*: \[\.\.\.days\]\.filter\(\(d\) => d\.cityId\)/);
  });
  it("the calendar: outside their days, a city never theirs is not named (the same set as the map's)", () => {
    const o = read("../../frontend/src/pages/TripOverview.tsx");
    expect(o).toMatch(/cities: ownCityIds\(copy, viewerOf\(user\), days\)/);
    expect(o).toMatch(/const plain = outside && !!ownDays\?\.cities && !ownDays\.cities\.has\(cityId\);/);
    expect(o).toMatch(/const city = plain \? undefined : cities\.find/);
    expect(o).toMatch(/aria-label=\{plain \? dateWords :/);
    // (since Batch 168 the square's number, forecast or average, is worked out once per day: a plain square gets none)
    expect(o).toMatch(/return t\.plain \|\| t\.away \? null : squareNumber\(/);
    expect(o).toMatch(/const wx = foot\?\.forecast;/);
    expect(o).toMatch(/const PLAIN_SQUARE = "#f5f3f0";/);
    expect(o).toMatch(/<div key=\{di\} className="aspect-\[3\/4\] rounded-lg bg-\[#f5f3f0\]" \/>/);
  });
  it("her Guide's trip (Japan) gets no rule on the phone: every caller keeps its old answer", () => {
    expect(read("../../frontend/src/lib/cityFor.ts")).toMatch(/if \(!data \|\| !isPlanTrip\(data\.trip\.id\)\) return null;/);
  });
});

// Batch 157 (Dec 8 2026): Convert's money, the phrase card's languages, Maybes' lists and the help page's words follow the
// person's own cities. Three people in their first ten minutes were offered Japan and Ho Chi Minh City, where they never go.
describe("a list of the trip's cities, narrowed to the person's own (Batch 157)", async () => {
  const plan = await import("../../frontend/src/lib/planTrip.ts");
  const cities = [
    { id: "c-hcmc", name: "Ho Chi Minh City", country: "Vietnam" }, { id: "c-hanoi", name: "Hanoi", country: "Vietnam" },
    { id: "c-hue", name: "Hué", country: "Vietnam" }, { id: "c-tokyo", name: "Tokyo", country: "Japan" },
  ];
  const idOf = (name: string) => cities.find((c) => c.name === name)!.id;
  const dayCity: Record<string, string> = { ...place.dayCity, "2026-12-28": "Tokyo", "2026-12-29": "Tokyo" };
  const copy = (tripId: string, mine: { from: string; to: string } | null) => ({
    trip: { id: tripId, cities },
    days: Object.entries(dayCity).map(([date, name]) => ({ date: `${date}T00:00:00.000Z`, cityId: idOf(name), city: { name } })),
    stays: [...place.stays, { city: "Tokyo", forWhom: "Ken & Larisa", from: "2026-12-28", to: "2026-12-30" }]
      .map((s) => ({ cityId: idOf(s.city), forWhom: s.forWhom, checkInDate: `${s.from}T00:00:00.000Z`, checkOutDate: `${s.to}T00:00:00.000Z` })),
    items: [], status: mine ? { mine } : {},
  }) as any;
  plan.notePlanTrip("trip-plan", true, [], place.openNights);
  const names = (list: { name: string }[]) => list.map((c) => c.name);

  it("someone who joins on Dec 20 and flies home before Japan: no Ho Chi Minh City, no Tokyo", () => {
    const andy = copy("trip-plan", { from: "2026-12-20", to: "2026-12-27" });
    expect(names(phone.ownCitiesOf(andy, "Andy", cities))).toEqual(["Hanoi", "Hué"]);
    expect(phone.goesToJapan(andy, "Andy")).toBe(false);
  });
  it("the two who go everywhere keep every city", () => {
    const ken = copy("trip-plan", { from: "2026-12-14", to: "2026-12-29" });
    expect(names(phone.ownCitiesOf(ken, "Ken", cities))).toEqual(["Ho Chi Minh City", "Hanoi", "Hué", "Tokyo"]);
    expect(phone.goesToJapan(ken, "Ken")).toBe(true);
  });
  it("a list with no ids (the trip's answer for Convert) is matched by name", () => {
    const andy = copy("trip-plan", { from: "2026-12-20", to: "2026-12-27" });
    const bare = cities.map((c) => ({ name: c.name, country: c.country }));
    expect(names(phone.ownCitiesOf(andy, "Andy", bare))).toEqual(["Hanoi", "Hué"]);
  });
  it("the whole list back: her Guide's trip, no copy on the phone, days not known, nothing left", () => {
    expect(phone.ownCitiesOf(copy("trip-japan", { from: "2026-12-20", to: "2026-12-27" }), "Andy", cities)).toBe(cities);
    expect(phone.ownCitiesOf(null, "Andy", cities)).toBe(cities);
    expect(phone.ownCitiesOf(copy("trip-plan", null), "Andy", cities)).toBe(cities);
    const elsewhere = [{ id: "c-osaka", name: "Osaka" }];
    expect(phone.ownCitiesOf(copy("trip-plan", { from: "2026-12-20", to: "2026-12-27" }), "Andy", elsewhere)).toBe(elsewhere);
    expect(phone.goesToJapan(null, "Andy")).toBe(true);
    expect(phone.goesToJapan(copy("trip-japan", { from: "2026-12-20", to: "2026-12-27" }), "Andy")).toBe(true);
  });
  // Batch 162 (Dec 9 2026), the learning walk's plan, item 4. Ken (Dec 8): "only countries the person visits". The
  // headings that named the whole trip say the person's own countries and days. The answers were written from
  // `ownTrip`'s sentence before running. This trip's days run Dec 18 to Dec 29: Vietnam, then Japan on Dec 28 and 29.
  describe("the person's own trip, for the headings that named the whole trip (Batch 162)", () => {
    it("someone who joins on Dec 20 and flies home before Japan: Vietnam, Dec 20 to 27", () => {
      expect(phone.ownTrip(copy("trip-plan", { from: "2026-12-20", to: "2026-12-27" }), "Andy")).toEqual({ countries: ["Vietnam"], dates: { from: "2026-12-20", to: "2026-12-27" } });
    });
    it("the two who go everywhere: nothing of their own, so the heading keeps the trip's name and dates", () => {
      expect(phone.ownTrip(copy("trip-plan", { from: "2026-12-14", to: "2026-12-29" }), "Ken")).toEqual({ countries: null, dates: null });
    });
    it("someone who reaches every country on part of the days: the trip's name, their own dates", () => {
      expect(phone.ownTrip(copy("trip-plan", { from: "2026-12-26", to: "2026-12-29" }), "Ken")).toEqual({ countries: null, dates: { from: "2026-12-26", to: "2026-12-29" } });
    });
    it("someone there for Japan only: Japan, Dec 28 and 29", () => {
      expect(phone.ownTrip(copy("trip-plan", { from: "2026-12-28", to: "2026-12-29" }), "Larisa")).toEqual({ countries: ["Japan"], dates: { from: "2026-12-28", to: "2026-12-29" } });
    });
    it("two countries of three, named in the order the person reaches them, whatever order the trip lists its cities in", () => {
      const c = copy("trip-plan", { from: "2026-12-28", to: "2026-12-31" });
      c.trip.cities = [{ id: "c-siem", name: "Siem Reap", country: "Cambodia" }, ...cities];
      for (const date of ["2026-12-30", "2026-12-31"]) c.days.push({ date: `${date}T00:00:00.000Z`, cityId: "c-siem", city: { name: "Siem Reap" } });
      expect(phone.ownTrip(c, "Larisa")).toEqual({ countries: ["Japan", "Cambodia"], dates: { from: "2026-12-28", to: "2026-12-31" } });
    });
    it("a trip in one country: no countries of their own to say, their own dates still", () => {
      const c = copy("trip-plan", { from: "2026-12-20", to: "2026-12-27" });
      c.days = c.days.filter((d: { date: string }) => d.date < "2026-12-28");
      c.stays = c.stays.filter((s: { checkInDate: string }) => s.checkInDate < "2026-12-28");
      expect(phone.ownTrip(c, "Andy")).toEqual({ countries: null, dates: { from: "2026-12-20", to: "2026-12-27" } });
    });
    it("their days as the plan gives them run past the trip's: the dates stop at the trip's own first and last day", () => {
      expect(phone.ownTrip(copy("trip-plan", { from: "2026-12-20", to: "2027-01-05" }), "Andy")?.dates).toEqual({ from: "2026-12-20", to: "2026-12-29" });
      expect(phone.ownTrip(copy("trip-plan", { from: "2026-12-01", to: "2026-12-27" }), "Andy")?.dates).toEqual({ from: "2026-12-18", to: "2026-12-27" });
    });
    it("nothing of their own, and the caller keeps the trip's name and dates: her Guide's trip, no copy on the phone, days not known", () => {
      expect(phone.ownTrip(copy("trip-japan", { from: "2026-12-20", to: "2026-12-27" }), "Andy")).toBeNull();
      expect(phone.ownTrip(null, "Andy")).toBeNull();
      expect(phone.ownTrip(undefined, "Andy")).toBeNull();
      expect(phone.ownTrip(copy("trip-plan", null), "Andy")).toBeNull();
    });
    it("the sign-in screen names Japan only on a phone whose last open trip was Japan's: a Home Screen app's first open keeps no trip", () => {
      expect(read("../../frontend/src/pages/LoginPage.tsx")).toMatch(/isPlanTrip\(\) \|\| !phoneHasOpenedATrip\(\) \? "The plan, on your phone" : "Larisa's Japan Guide, on your phone"/);
      expect(read("../../frontend/src/lib/planTrip.ts")).toMatch(/export const phoneHasOpenedATrip = \(\): boolean => !!openTrip\(\);/);
    });
    it("the screens read it: Home's title and dates in both layouts, People, Budget's moneys; the story keeps the trip's name", () => {
      const home = read("../../frontend/src/pages/TripOverview.tsx");
      expect(home).toMatch(/const ownHeading = trip \? ownTrip\(savedGuideData\(trip\.id\), viewerOf\(user\)\) : null;/);
      expect(home).toMatch(/const tripTitle = ownHeading\?\.countries \? namesInWords\(ownHeading\.countries\) : trip\?\.name;/);
      // (Batch 232q, A: both layouts show the person's own title once their plan is on the phone, and no title before it)
      expect(home).toMatch(/const headingTitle = planHere \? tripTitle : null;/);
      expect(home.match(/\{headingTitle \?\? "\\u00a0"\}/g)).toHaveLength(2);
      expect(home).not.toMatch(/\{trip\.name\}/);
      expect(home).toMatch(/formatDate\(ownHeading\?\.dates\?\.from \|\| trip\.startDate\)\} — \{formatDate\(ownHeading\?\.dates\?\.to \|\| trip\.endDate\)\}/);
      expect(home).toMatch(/shortRange\(ownHeading\?\.dates\?\.from \|\| trip\.startDate, ownHeading\?\.dates\?\.to \|\| trip\.endDate\)/);
      expect(read("../../frontend/src/pages/PeoplePage.tsx")).toMatch(/const own = tripId \? ownTrip\(savedGuideData\(tripId\), myName\)\?\.countries : null; return own \? namesInWords\(own\) : planHere \? tripName : "\\u00a0";/);
      // (Batch 232q-2: the trip's name only once the plan is on the phone, as Home's title)
      expect(read("../../frontend/src/pages/PeoplePage.tsx")).toMatch(/const planHere = !!tripId && planInHand\(tripId\);/);
      // (the story holds every day lived, whoever was there: its heading is the trip's name and the trip's days)
      const story = read("../../frontend/src/pages/TripStoryPage.tsx");
      expect(story).toMatch(/<h1 className="[^"]+">\{data\.trip\.name\}<\/h1>/);
      expect(story).not.toMatch(/ownTrip/);
      const budget = read("../../frontend/src/pages/FamilyBudget.tsx");
      expect(budget).toMatch(/const own = ownTrip\(savedGuideData\(tripId\), me\)\?\.dates;/);
      expect(budget).toMatch(/const mine = own \? met\(f\.days\.filter\(\(d\) => d\.date >= own\.from && d\.date <= own\.to\)\) : \[\];/);
      expect(budget).toMatch(/return mine\.length \? \{ monies: mine, narrowed: true \} : \{ monies: met\(f\.days\), narrowed: false \};/);
    });
    it("the invitation's \"Let's go\" waits a moment for the trip's copy, so Home's first heading is the person's own", () => {
      const join = read("../../frontend/src/pages/JoinPage.tsx");
      expect(join).toMatch(/if \(tripInfo\?\.plan && tripInfo\.tripId\) await Promise\.race\(\[guideData\(tripInfo\.tripId\), new Promise\(\(r\) => setTimeout\(r, 2000\)\)\]\);/);
      expect(join).toMatch(/if \(ownLinkHere && !joining\) navigate\("\/", \{ replace: true \}\);/);
    });
  });
  it("the screens read it: Convert, the phrase card, the help page (Maybes left Wander, Dec 17 2026)", () => {
    // (Batch 232r: with the plan in hand, as before; until then, the country the phone is in: lib/cityFor citiesWherePhoneIs)
    expect(read("../../frontend/src/components/ConvertCard.tsx")).toMatch(/cities: isPlanTrip\(idRef\.current\) && !planInHand\(idRef\.current\) \? citiesWherePhoneIs\(read\.cities\) : ownCitiesOf\(savedGuideData\(idRef\.current\), me, read\.cities\)/);
    expect(read("../../frontend/src/components/PhraseCard.tsx")).toMatch(/cities: before \? citiesWherePhoneIs\(t\?\.cities \|\| \[\]\) : ownCitiesOf\(copy, user\?\.displayName, t\?\.cities \|\| \[\]\)/);
    expect(read("../../frontend/src/pages/GuidePage.tsx")).toMatch(/sectionsFor\(voiceFor\(me\)\.mine, me \|\| "", isPlanTrip\(\), planSourcesOf\(\), goesToJapan\(copy, me\)\)/);
  });
  it("History leaves out another family's ticked deadline, and counts what it shows", () => {
    const h = read("../../frontend/src/pages/HistoryPage.tsx");
    expect(h).toMatch(/items\.filter\(\(i\) => deadlineNotMyParty\(i, items, user\?\.displayName\)\)\.map\(\(i\) => deadlineKey\(i\)\)/);
    // (Batch 232c: behind the start-simple switch the same list goes through lib/whatChanged, with whose each to-do is
    // since Batch 232d; with it off, as before)
    expect(h).toMatch(/const shown = START_SIMPLE\s*\?\s*whatChangedFor\(logs\.filter\(\(l\) => !\(l\.entityType === "action_mark" && othersMarks\.has\(l\.entityId\)\)\), user\?\.displayName, whose\)\s*: logs\.filter\(\(l\) => !\(l\.entityType === "action_mark" && othersMarks\.has\(l\.entityId\)\)\);/);
    expect(h).toMatch(/\{shown\.map\(\(log\) =>/);
  });
});
