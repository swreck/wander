/**
 * Batch 232b: the first screen of Home after the lead looked at Batch 232's pictures (behind the start-simple switch;
 * lib/homeFirst, components/HomeFirst, components/TripGlance). From the lead's words:
 * 1. A person's own flight or train today stays in the card, in the day page's words for it (its number in them), until
 *    the day ends, in clock order, passed or not.
 * 2. Under that flight line, the way from the airport to tonight's hotel, the switch-off card's same words and tap; the
 *    plan's own line for it when the plan names one.
 * 3. With no forecast to be had, the photo band is no taller than its words.
 * 5a. A person's last day after 5:00 PM: no question names tomorrow; the flight home's two while a flight of theirs is
 *     still ahead, else no question buttons.
 * 5b. Someone who has kept a paper, on a day they cross a border: one plain row in the card, above "See all of today ›",
 *     in the papers row's words, opening their kept papers; nobody else sees it.
 * 5c. After the trip, when "Welcome home, Ken." shows, the greeting above it does not.
 * Names are Ken, Larisa, Andy, Julie or made up; the flight numbers are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8");
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));

type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean };
const line = (key: string, time: string | null, title = `Line ${key}`): L => ({ key, time, title, place: null, mine: true });

describe("1. A person's own flight or train today stays in the card, passed or not", () => {
  // the day's order and clock, as TripGlance gives them (pos: the line's place in the day; at: minutes on the trip's clock)
  const places: Record<string, { pos: number; at: number | null }> = {
    land: { pos: 0, at: 23 * 60 + 5 }, checkin: { pos: 1, at: null },
    am: { pos: 0, at: 9 * 60 }, train: { pos: -1, at: 10 * 60 }, noon: { pos: 1, at: 11 * 60 },
  };
  const place = (l: L) => places[l.key];
  it("Andy at 11:20 PM, landed at 11:05: the landing, with its number, sits before tonight's check-in", () => {
    const landing = line("land", "11:05 PM", "Land at Narita (NRT) · JL 5");
    const out = H.withOwnTravel([line("checkin", null, "Check in · Hotel")], [landing], place);
    expect(out.map((l: L) => l.key)).toEqual(["land", "checkin"]);
    expect(out[0].title).toContain("JL 5");
  });
  it("with nothing else left today, the passed flight is still there", () => {
    expect(H.withOwnTravel([], [line("land", "11:05 PM")], place).map((l: L) => l.key)).toEqual(["land"]);
  });
  it("a flight still ahead is not drawn twice", () => {
    expect(H.withOwnTravel([line("land", "11:05 PM"), line("checkin", null)], [line("land", "11:05 PM")], place).map((l: L) => l.key)).toEqual(["land", "checkin"]);
  });
  it("a train with no place in the day's list goes where its clock puts it", () => {
    expect(H.withOwnTravel([line("am", "9:00 AM"), line("noon", "11:00 AM")], [line("train", "10:00 AM")], place).map((l: L) => l.key)).toEqual(["am", "train", "noon"]);
  });
  it("the card's lines are the person's own flights and trains today, the rail sheet's trains, and the lines still ahead", () => {
    // (Batch 232c: lib/homeFirst ownTravelLine, a flight or a train, and a line of the plan's own that names a flight)
    // (Batch 242 E: lib/homeFirst travelAllDay, the same with a clock time; an untimed one goes by untimedBehind)
    expect(branch).toContain("mineToday.filter((i) => travelAllDay(i) && !theirs(i))");
    expect(branch).toContain("...trainsOn(today).map(");
    expect(branch).toContain("withOwnTravel(nextLines.lines, travel, placeOf)");
    // (Batch 236 round four-B, the lead: the card also says when a lifted row put its lines out of order)
    // (Batch 236 round six: the card's lines carry the label over the lines a lifted flight or train jumped)
    expect(branch).toContain("next={cardLines.length ? { lines: cardLines, empty: null, outOfOrder, before: beforeTravel } : nextLines}");
  });
  it("in the day page's words: the same title rule as the day page's list (landingTitle over itemTitle; a passed own landing keeps its words from before, Batch 232e)", () => {
    // (Batch 232l: through ownLandingLine, which leads with the flight's number once its time has passed)
    expect(branch).toContain("const title = ownLandingLine(landingTitle(r.guide, me, itemTitle(r.guide, data.stays, today)));");
    expect(src("pages/DayPage.tsx")).toContain("const t = landingTitle(i, me, own)");
  });
});

describe("2. The way from the airport to tonight's hotel comes back, under the flight line", () => {
  // (Batch 232c replaced 232b's box under the flight line with ONE box for tonight that holds the two ways on, with no
  // "the plan doesn't say": its tests are start-simple-232c-phone.test.ts, item 2. What stays from 232b: the same tap and
  // the same rule for when, and the plan's own line among the card's lines.)
  const offBox = glance.slice(glance.indexOf("// Her own hotel notes, quoted with their tab"), glance.indexOf("{showLeave && leave && ("));
  it("the same tap as the switch-off card", () => {
    for (const words of ["Ask Scout the ways to go ›</button>", "Scout can answer once you have signal"]) {
      expect(offBox).toContain(words);
      expect(first).toContain(words);
    }
    // (Batch 236 C: in the new card's box the link stands beside the driver's button, "Directions ↗", to fit one row)
    expect(offBox).toContain("Directions in Maps ↗</a>");
    expect(first).toContain("{DIRECTIONS_WORDS}</a>");
    expect(offBox).toContain("question: `How do I get from ${airport} to ${hotel.name}?`");
    expect(first).toContain("question: `How do I get from ${way.airport} to ${way.hotel}?`");
  });
  it("when the switch-off card would say it: the same rule, from the landing until four hours after, not before a connection has left", () => {
    for (const rule of [
      "if (!landedToday || nowFor(landedToday) < toMin(landedToday.time!)) return null;",
      "if (fin && !fin.left) return null;",
      "if (fin ? !fin.sameDay || (!!fin.lands && Date.now() > fin.lands.at.getTime() + 240 * 60_000) : nowFor(landedToday) > toMin(landedToday.time!) + 240) return null;",
      "if (!hotel || myRail.length) return null;",
    ]) {
      expect(branch).toContain(rule);
      expect(glance.slice(glance.indexOf("return (\n    <section className={card}>"))).toContain(rule);
    }
  });
  it("the plan's own line for it, when it names one, among the card's lines", () => {
    expect(branch).toContain("...(way?.how ? [{ key: way.how.id, time: rowTime(way.how), guide: way.how } as Row] : [])");
  });
});

describe("3. No forecast to be had: the band is no taller than its words", () => {
  it("the band across the card's top drops its fixed height under the switch when told", () => {
    const band = src("components/CityPhotoBand.tsx");
    // (Batch 232i: the first card's band always starts its words 30 pt from its top, at least `height` tall: 0 here)
    expect(band).toContain('START_SIMPLE && !plain && height !== undefined ? "relative overflow-hidden -mx-4 -mt-4 mb-3 rounded-t-[11px]"');
    expect(band).toContain("{ paddingTop: 30, minHeight: height }");
    expect(branch).toContain("height={fit ? 0 : 104}");
  });
  it("only once it is known there is none: the day is over where the trip is, or the ask came back empty", () => {
    expect(first).toContain("return { f, none: !weatherWords(f) && (over || asked) };");
    expect(first).toContain("band(weatherLines.length ? <CardWeather lines={weatherLines} /> : null, weather.none)");
  });
});

describe("5a. A person's last day after 5:00 PM", () => {
  it("a flight of theirs still ahead: the flight home's two questions, none about tomorrow", () => {
    // (Batch 240, the lead after three fresh readers: from 6 PM to 11 PM "Who pays next?" first)
    expect(H.scoutQuestions(18 * 60, true, true)).toEqual(["Who pays next?", "When is my flight home?", "How do I get to the airport?"]);
    expect(H.scoutQuestions(17 * 60, true, true)).toEqual(["When is my flight home?", "How do I get to the airport?"]);
  });
  it("no flight ahead: no question buttons", () => {
    expect(H.scoutQuestions(17 * 60, true, false)).toEqual([]);
    // (Batch 236 B: with no question, Scout's one card is its first line alone, no hairline and no empty row)
    // (Batch 236 round three, the lead's ruling after reader 236-b 3: no question chips while the evening question or the nightly ask stands in the card)
    // (Batch 236 round four, the lead's ruling after reader 236-c 10: the questions stay at every hour)
    expect(first).toMatch(/\{offered\.length > 0 && \(\n\s*<div className="border-t border-\[#efe9df\]">/);
  });
  it("by day on the last day, and on other evenings, as before", () => {
    // (Batch 236 B: by day, "Where is everyone right now?" too; nothing that names tomorrow)
    expect(H.scoutQuestions(10 * 60, true, true)).toEqual(["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?"]);
    // (Batch 240, the lead after three fresh readers: from 6 PM to 11 PM "Who pays next?" first)
    expect(H.scoutQuestions(18 * 60, false, true)).toEqual(["Who pays next?", "What are we doing tomorrow?", "What time do we start tomorrow?", "What should I wear tomorrow?"]);
  });
  const items = [
    { id: "a", date: "2027-01-08T00:00:00.000Z", time: "21:25", timeZone: "Asia/Tokyo", kind: "flight", title: "XX 26 · Tokyo Narita (NRT) → San Francisco (SFO)", forWhom: "Ken & Larisa" },
    { id: "b", date: "2027-01-08T00:00:00.000Z", time: "23:30", timeZone: "Asia/Tokyo", kind: "flight", title: "Land at Tokyo Narita (NRT) · XX 9", forWhom: "Ken & Larisa" },
    { id: "c", date: "2027-01-08T00:00:00.000Z", time: "22:00", timeZone: "Asia/Tokyo", kind: "flight", title: "XX 7 · Tokyo Haneda (HND) → Los Angeles (LAX)", forWhom: "Andy" },
  ];
  it("a flight still ahead is one of theirs that has not taken off, by its own clock; a landing line is not one", () => {
    expect(H.flightStillAhead(items as any, "Ken", "Asia/Tokyo", new Date("2027-01-08T18:00:00+09:00"))).toBe(true);
    expect(H.flightStillAhead(items as any, "Ken", "Asia/Tokyo", new Date("2027-01-08T21:30:00+09:00"))).toBe(false);
    // (Andy's 10:00 PM flight is not Ken's, and Ken's 11:30 PM line is a landing)
    expect(H.flightStillAhead(items.slice(1) as any, "Ken", "Asia/Tokyo", new Date("2027-01-08T21:30:00+09:00"))).toBe(false);
    expect(H.flightStillAhead(items as any, "Andy", "Asia/Tokyo", new Date("2027-01-08T21:30:00+09:00"))).toBe(true);
  });
  it("Scout's card reads it from the phone's copy, for the person", () => {
    expect(first).toContain("flightStillAhead(copy.items, viewerOf(user), zone)");
  });
});

describe("5b. A kept paper, on the day of a border: one plain row in the card", () => {
  const papers = src("components/BorderPapers.tsx");
  // (since 232m-5 the row is BorderPapersToday's, which also gives the border day with nothing kept its own row)
  const row = papers.slice(papers.indexOf("export function BorderPapersToday"), papers.indexOf("function DeskSheet"));
  it("in the papers row's own words, opening the papers kept", () => {
    const title = src("components/HomeLinks.tsx").match(/key: "papers", title: "([^"]+)"/)![1];
    expect(papers).toContain(`const GUIDE_TITLE = "${title}";`);
    expect(row).toContain("{GUIDE_TITLE} ›</button>");
    expect(row).toContain("{open && kept && <BorderSheet ");
  });
  it("only on that border's day, and only with a paper kept: nobody else sees it", () => {
    expect(row).toContain("borders.find((b) => b.date === date)");
    expect(row).toContain("const kept = !!border && !!copies && copies.length > 0;");
    expect(row).toContain("const row = kept\n");
    expect(row).not.toMatch(/rounded|border-2|bg-white/);
  });
  it("directly above the row at the end of today's lines, for today (232m-6, 232m-7; 232m-9 put it above)", () => {
    expect(first.indexOf("{papers}")).toBeGreaterThan(0);
    expect(first.indexOf("{papersRow && <li>{papersRow}</li>}")).toBeLessThan(first.indexOf("<li data-more-today>"));
    expect(first.lastIndexOf("{papersRow}")).toBeLessThan(first.lastIndexOf("data-see-all-today"));
    expect(branch).toContain("<BorderPapersToday tripId={tripId} data={data} me={me} tz={data.trip.timeZone || \"Asia/Tokyo\"} date={today}>");
    expect(branch).toContain("papers={border.first || ridesDone ? null : border.row}" /* Batch 245 C: and not once every ride of the day has ended */);
  });
});

describe("5c. After the trip: no greeting above \"Welcome home\"", () => {
  const data = (mine = { from: "2026-12-14", to: "2027-01-08" }) => ({
    trip: { id: "t", startDate: "2026-12-14T00:00:00.000Z", endDate: "2027-01-08T00:00:00.000Z", timeZone: "Asia/Ho_Chi_Minh", cities: [] },
    days: [], stays: [], status: { mine },
    items: [
      { id: "l", date: "2026-12-15T00:00:00.000Z", time: "22:45", timeZone: "Asia/Ho_Chi_Minh", kind: "flight", title: "Land at Hanoi Noi Bai (HAN) · XX 1", forWhom: "Ken & Larisa" },
      { id: "h", date: "2027-01-08T00:00:00.000Z", time: "21:25", timeZone: "Asia/Tokyo", kind: "flight", title: "XX 26 · Tokyo Narita (NRT) → San Francisco (SFO)", forWhom: "Ken & Larisa",
        detail: "Lands at San Francisco (SFO) Fri, Jan 8, 3:00 PM California time" },
    ],
  }) as any;
  it("during the trip: the greeting shows", () => {
    expect(H.welcomeHomeShows(data(), "Ken", new Date("2027-01-05T03:00:00Z"))).toBe(false);
  });
  it("the flight home in the air: the card says so, and the greeting shows", () => {
    expect(H.welcomeHomeShows(data(), "Ken", new Date("2027-01-08T16:00:00Z"))).toBe(false);
  });
  it("landed home on the last day, and the days after: \"Welcome home\", no greeting", () => {
    expect(H.welcomeHomeShows(data(), "Ken", new Date("2027-01-09T01:00:00Z"))).toBe(true);
    expect(H.welcomeHomeShows(data(), "Ken", new Date("2027-01-10T12:00:00Z"))).toBe(true);
  });
  it("the greeting reads it from the phone's copy, after every hook", () => {
    // (Batch 236 A: the greeting is row 1 of the top, HomeTop; above "Welcome home" the trip's name stands there instead)
    const g = first.slice(first.indexOf("export function HomeTop"), first.indexOf("export function NewHomeNote"));
    expect(g).toContain("const home = !!copy && welcomeHomeShows(copy, viewerOf(user));");
    expect(g).toMatch(/\{home \? nameInRow1 : <p [^>]*data-home-greeting>/);
    expect(g.indexOf("useGuideCopy(tripId)")).toBeLessThan(g.indexOf("const home ="));
    expect(g).not.toMatch(/return null/);
  });
});
