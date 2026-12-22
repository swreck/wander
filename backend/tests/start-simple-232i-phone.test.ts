/**
 * Batch 232i: the fourth reader's two counts (a fact said twice; a day's afternoon missing) and five smaller things, on
 * Home's first card behind the start-simple switch (lib/homeFirst, components/HomeFirst, components/TripGlance,
 * components/CityPhotoBand). Each test starts from a person's moment.
 * 1. Own lines today: all of them when few enough remain; else the first ones and one row for the rest (since 232m-5,
 *    "and N more today ›").
 * 2. A Backroads day: production's own sentence in the band, under the weather.
 * 3. Each fact once on a flight row: "Lands <time>" alone when the row names the airport; an untimed flight carries the
 *    plan's carrier field only, the long note left to the day page.
 * 4. Evening order: today first, then tomorrow's label and lines at the card's foot.
 * 5. One left edge per list.
 * 6. A flight that has left reads as it does in the air until the day ends.
 * 7. The band's label at the same top on every day.
 * Names are Ken, Larisa, Andy, Julie or made up; hotels, airports and flights are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const bandSrc = src("components/CityPhotoBand.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const row = first.slice(first.indexOf("function LineRow"), first.indexOf("function DriverSheet"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean; passed?: boolean; lands?: string | null };
const at = (iso: string) => new Date(iso);

// A made-up flight on Ken's Sunday, Dec 20: 7:00 PM from the south, landing 9:10 PM at the capital, the same clock
const flight = { kind: "flight", title: "XX 258 · Example South (EXS), Terminal 3 → Example Capital (EXA), Terminal 1", date: "2026-12-20T00:00:00.000Z",
  time: "19:00", timeZone: "Asia/Ho_Chi_Minh", detail: "Economy · XX 258, Example Air\nLands at Example Capital (EXA), Terminal 1 Sun, Dec 20, 9:10 PM Vietnam time" };
const departLine: L = { key: "f1", time: "7:00 PM", title: flight.title, place: null, mine: true };
const ends = () => fn("flightEnds")?.(flight, "Asia/Ho_Chi_Minh", "2026-12-20") as Record<string, unknown> | null;

const line = (key: string, mine: boolean, time: string | null, title = key): L => ({ key, time, title, place: null, mine });
type O = { lines: L[]; empty: string | null; rest: { first: L; n: number } | null };
const own = (ahead: L[], n: number) => fn("ownLinesToday")?.(ahead, n) as O | undefined;
// Ken's Saturday, Dec 26 at 9:00 AM, his own lines left in the order lived (made-up hotels; tonight's check-in is said by
// the Tonight box): seven
const dec26 = [line("out", true, null, "Check out · Example Grand"), line("shuttle", true, null, "Shuttle to the airport, 45 minutes"),
  line("fly", true, null, "Flight to Example City, 1 hour (the time can change)"), line("fit", true, null, "Bike fitting and safety talk"),
  line("ride", true, null, "Biking, 29 miles (600 ft of climbing), ending at the hotel"), line("walk", true, null, "Optional: guided walk of the citadel, 1 hour"),
  line("dinner", true, null, "Dinner on your own at the hotel's restaurant")];

describe("1. Ken, Sat Dec 26 9:00 AM: his own lines today, the afternoon's ride among them", () => {
  it("check out, shuttle, flight, bike fitting and the 29-mile ride all on the card, in the order lived", () => {
    const r = own(dec26, 7)!;
    expect(r.lines.map((l) => l.key)).toEqual(["out", "shuttle", "fly", "fit", "ride"]);
  });
  it("then one row, \"and N more today ›\", opening the day page at the first of them (232m-5)", () => {
    const r = own(dec26, 7)!;
    expect(r.rest!.first.key).toBe("walk");
    expect(r.rest!.n).toBe(2);
    expect(fn("moreTodayWords")?.(r.rest!.n)).toBe("and 2 more today ›");
    expect(card).toContain("data-more-today");
    expect(branch).toContain("moreToday={nextLines.rest ? { words: moreTodayWords(nextLines.rest.n), open: () => openToday(nextLines.rest!.first) } : null}");
  });
  it("five or fewer left: all of them, no row for the rest", () => {
    const r = own(dec26.slice(2), 5)!;
    expect(r.lines.map((l) => l.key)).toEqual(["fly", "fit", "ride", "walk", "dinner"]);
    expect(r.rest).toBeNull();
  });
  it("more than five, none of the first five timed: the next timed one takes the fifth place (232g's rule 1)", () => {
    const r = own([...dec26.slice(0, 6), line("t", true, "7:00 PM", "Dinner")], 7)!;
    expect(r.lines.map((l) => l.key)).toEqual(["out", "shuttle", "fly", "fit", "t"]);
    expect(r.rest!.first.key).toBe("ride");
    expect(r.rest!.n).toBe(2);
  });
  it("others' lines are never counted or drawn among his", () => {
    const r = own([line("x", false, "8:00 AM"), ...dec26.slice(0, 3)], 3)!;
    expect(r.lines.map((l) => l.key)).toEqual(["out", "shuttle", "fly"]);
  });
  it("nothing left: \"Nothing more …\" as before", () => {
    expect(own([], 4)!.empty).toBe("Nothing more on the plan for you today.");
  });
});

describe("2. Ken, Sat Dec 26 9:00 AM, a Backroads day: production's sentence in the band, under the weather", () => {
  // (232m-8: a comma where production's dash is, the new card's copy only)
  const sentence = "With Backroads today, day {guidedDays.indexOf(today) + 1} of {guidedDays.length}. Their guides lead the day.";
  it("the band carries production's words, a comma for its dash, on a guided day, after the weather's line(s), with a photo and without", () => {
    expect(glance.slice(glance.indexOf("return (\n    <section className={card}>"))).toContain(sentence.replace("today, day", "today — day"));
    const bandFn = branch.slice(branch.indexOf("band={(weatherLine, fit)"), branch.indexOf("forecast={{ tripId"));
    expect(bandFn).toContain("{backroadsLine}");
    expect(bandFn.indexOf("{weatherLine}{backroadsLine}")).toBeGreaterThan(0);
    expect(bandFn.split("{backroadsLine}").length - 1).toBe(2);
    const def = branch.slice(branch.indexOf("const backroadsLine"), branch.indexOf("const backroadsLine") + 400);
    expect(def).toContain("guidedToday &&");
    expect(def).toContain(sentence);
  });
});

describe("3a. Ken, Sun Dec 20 6:00 PM, before his flight: the airport and terminal said once", () => {
  it("the row already names where it lands: \"Lands 9:10 PM\" alone under it", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T11:00:00Z")) as L;
    expect(l.title).toBe(flight.title);
    expect(l.lands).toBe("Lands 9:10 PM");
  });
  it("a row that does not name the landing airport keeps it under the row", () => {
    const short = { ...departLine, title: "XX 258 · Example South → Example Capital" };
    const l = fn("withFlightEnds")?.(short, ends(), at("2026-12-20T11:00:00Z")) as L;
    expect(l.lands).toBe("Lands 9:10 PM · Example Capital (EXA), Terminal 1");
  });
});

describe("3b. Ken, Sat Dec 26 9:00 AM, the flight with no time: each fact once, the plan's fields whole", () => {
  // the plan's leg: its carrier field, then its note (trip-data's plan-lib writes the detail so, one field a line)
  const detail = "Example Air (Backroads books it)\nA morning flight, about 1 hour, after a 45-minute shuttle. Backroads says the airline often changes the time.";
  const item = { kind: "travel", title: "Flight to Example City, 1 hour (the time can change)", time: null, detail };
  it("under the row: the carrier field alone, whole", () => {
    expect(fn("untimedFlightNote")?.(item)).toBe("Example Air (Backroads books it)");
  });
  it("\"1 hour\", the 45-minute shuttle and the time change are each said once (the long note waits on the day page)", () => {
    const shown = `${item.title}\n${fn("untimedFlightNote")?.(item)}`;
    expect(shown.match(/1 hour/g)?.length).toBe(1);
    expect(shown).not.toMatch(/45-minute/);
    expect(shown.match(/time can change|changes the time/g)?.length).toBe(1);
    expect(shown).toContain("Backroads books it");
  });
  it("a plan line with one field under it: that field, whole", () => {
    expect(fn("untimedFlightNote")?.({ ...item, detail: "Backroads books it" })).toBe("Backroads books it");
  });
});

describe("4. Ken, Mon Dec 21 9:00 PM: today first, tomorrow at the foot", () => {
  it("\"Nothing more …\" and \"See all of today ›\", Tonight, the others, the deadlines, then tomorrow's label and lines (Batch 232m-7)", () => {
    const empty = card.indexOf("data-next-empty");
    const tonight = card.indexOf('data-card-part="tonight"');
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    const others = card.indexOf("{!tomorrowFirst && othersPart}");
    // (232m-7: "See all of today ›" is the own part's last row; what stands between the others and tomorrow is the deadlines)
    expect(card.indexOf("data-see-all-today", empty)).toBeLessThan(tonight);
    const links = card.indexOf('data-card-part="deadlines-soon"');
    const grp = card.indexOf("data-tomorrow-ahead");
    const fresh = card.indexOf("{fresh}");
    expect(empty).toBeGreaterThan(0);
    expect(empty).toBeLessThan(tonight);
    // (Batch 236 round four, the lead's ruling after reader 236-c 8: own today, Tonight, Tomorrow, the person's deadlines, then the others)
    expect(tonight).toBeLessThan(grp);
    expect(grp).toBeLessThan(links);
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow)
    expect(tonight).toBeLessThan(others);
    expect(others).toBeLessThan(grp);
    expect(links).toBeLessThan(fresh);
  });
  it("the group stands where the bottom Tomorrow row stands on other days, never both", () => {
    expect(card).toMatch(/\{tomorrowAhead \? \(/);
    const grp = card.indexOf("data-tomorrow-ahead");
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: the bottom Tomorrow in the card's one form for Tomorrow)
    expect(card.indexOf("data-tomorrow-first")).toBeGreaterThan(grp);
    expect(branch).toMatch(/tomorrow=\{tomorrowAhead \? null : tomorrowFirst\}/);
  });
  it("the own part keeps the \"Next for you: <day> · … ›\" row for a later day, and ends one line's 44 pt under its words", () => {
    const own = card.slice(card.indexOf('data-card-part="own"'), card.indexOf('data-card-part="tonight"'));
    expect(own).toContain("data-next-later");
    expect(own).not.toContain("data-tomorrow-ahead");
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: the own list always ends with its one-line last row, "See all of today ›" or "and N more today ›")
    // (Batch 236 round five, the lead after reader 236-d: the own list ends with its own hairline when a part follows it)
    expect(card).toContain("const ownClosed = !!tonight || tomorrowShown || !!deadlinesSoon || othersShown;");
  });
});

describe("5. One left edge per list", () => {
  it("a row with no time in a list where some row has one: an empty time column, its words at the words column", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: no time column: the words at the card's inner edge, the time on its own line above them)
    expect(row).not.toContain("timed");
    expect(row.indexOf("data-line-time")).toBeLessThan(row.indexOf("{l.title}"));
  });
  it("each list says whether any of its rows has a time: the own lines, the others', tomorrow's", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one left edge needs no list to say whether it has a time)
    expect(card).not.toMatch(/const (own|others|tomorrow)Timed/);
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: tomorrow at other hours is a list of rows too)
    // (Batch 236 round five, the lead after reader 236-d: a list another part follows also ends with its own hairline)
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow): the others' list closes when Tomorrow or the deadlines follow it
    expect((card.match(/<ul className=\{DIVIDED\}/g)?.length ?? 0) + (card.match(/<ul className=\{(own|tomorrow|others)Closed \? `\$\{DIVIDED\} \$\{CLOSED\}` : DIVIDED\}/g)?.length ?? 0)).toBe(4);
  });
});

describe("6. Ken, Sun Dec 20 9:40 PM, landed half an hour ago: the row reads as it did in the air", () => {
  it("\"9:10 PM XX 258 was due to land · <airport, terminal>\", its time passed, never \"Landed\" (Batch 232l: the number first)", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T14:40:00Z")) as L;
    expect(l.time).toBe("9:10 PM");
    expect(l.title).toBe("XX 258 was due to land · Example Capital (EXA), Terminal 1");
    expect(l.passed).toBe(true);
    expect(l.key).toBe("f1");
  });
  it("in the air at 9:00 PM: the same row, not yet passed", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T14:00:00Z")) as L;
    expect(l.title).toBe("You land at Example Capital (EXA), Terminal 1 · XX 258");
    expect(l.passed).toBe(false);
  });
  it("at 11:50 PM the same day: still so", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T16:50:00Z")) as L;
    expect(l.title).toBe("XX 258 was due to land · Example Capital (EXA), Terminal 1");
  });
});

describe("7. The band's label at the same top on every day", () => {
  it("the first card's band starts its words a fixed distance from its top, and grows down for more lines", () => {
    expect(bandSrc).toContain('START_SIMPLE && !plain && height !== undefined ? "relative overflow-hidden -mx-4 -mt-4 mb-3 rounded-t-[11px]"');
    expect(bandSrc).toMatch(/START_SIMPLE && !plain && height !== undefined \? \{ paddingTop: 30, minHeight: height \}/);
  });
  it("the first card passes its height (104, or 0 with no forecast to be had)", () => {
    expect(branch).toContain("height={fit ? 0 : 104}");
  });
  it("production's bands are untouched: 104 tall, words at the foot", () => {
    expect(bandSrc).toContain('"relative overflow-hidden -mx-4 -mt-4 mb-3 h-[104px] rounded-t-[11px] flex items-end"');
  });
});
