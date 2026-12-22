/**
 * Batch 232c: the first screen of Home after the fresh reader's report (behind the start-simple switch; lib/homeFirst,
 * lib/whatChanged, components/HomeFirst, components/TripGlance, pages/HistoryPage). From the lead's list:
 * 1. "NEXT FOR YOU" only while the card's first line is still ahead; once it has passed (a landed flight), "FOR YOU TODAY".
 * 2. A day the person lands, with a hotel tonight: the landing line, the plan's ride line when it names one, then ONE box:
 *    "Tonight · <hotel>", its address whole, "Show a driver the address", then "Directions in Maps" and "Ask Scout the ways
 *    to go" as two links. No "the plan doesn't say" in the card, no separate check-in line for that hotel, no second
 *    "Tonight" row. Then "What the others do today (n) ›" and "See all of today ›".
 * 3. An untimed line counts as passed the way the day's page orders it: a check-out after noon; any untimed line that sits
 *    before a timed line that has passed; on a last evening nothing of the morning.
 * 4. After the trip, Scout's card has no question buttons, and the same gap above it as between any two cards.
 * 5. The border day: a flight of the person's own in the plan stays on the card from the morning, whatever its kind
 *    ("Flight to Siem Reap, 2 hours (the time can change)" is kind "travel").
 * 6. "What changed": the plan's own lines first; another person's documents are not there at all.
 * Names are Ken, Larisa, Andy, Julie or made up; hotels and flight numbers are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
// (lib/whatChanged is new in 232c: on the code before it, every test that needs it fails, the others still run)
const W = await import("../../frontend/src/lib/whatChanged.ts").catch(() => null);
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
// (Batch 236 B: Scout's one card, ScoutUnit)
const scoutCard = first.slice(first.indexOf("export function ScoutUnit"), first.indexOf("/** Today's weather where the person sleeps"));

describe("1. The heading: \"Next for you\" while the first line is ahead, \"For you today\" once it has passed", () => {
  it("a landed flight first in the card: \"For you today\"", () => {
    expect(H.cardHeading([{ passed: true, time: "9:10 PM" }, { passed: false, time: "10:00 PM" }])).toBe("For you today");
  });
  it("a first line still ahead: \"Next for you\"", () => {
    expect(H.cardHeading([{ passed: false, time: "9:00 AM" }, { passed: true, time: "8:00 AM" }])).toBe("Next for you");
    expect(H.cardHeading([{ time: "7:00 PM" }])).toBe("Next for you");
  });
  it("a timed line has passed once its time is behind the clock; a check-in's hour or a to-do's never passes here", () => {
    expect(H.timedLinePassed("flight", 23 * 60 + 5, 23 * 60 + 20)).toBe(true);
    expect(H.timedLinePassed("flight", 23 * 60 + 5, 22 * 60)).toBe(false);
    expect(H.timedLinePassed("checkin", 15 * 60, 16 * 60)).toBe(false);
    expect(H.timedLinePassed("deadline", 9 * 60, 16 * 60)).toBe(false);
    expect(H.timedLinePassed("tour", null, 16 * 60)).toBe(false);
  });
  it("the card draws the heading from its lines, and each line says whether it has passed", () => {
    expect(card).toContain("{cardHeading(next.lines, next.outOfOrder)}");
    expect(card).not.toContain(">Next for you</h3>");
    expect(branch).toContain("passed: timedLinePassed(");
  });
});

describe("2. A landing day: the landing, the plan's ride, then ONE box for tonight", () => {
  it("no \"the plan doesn't say\" in the first screen's card but the switch-off card's own sentence at the curb (Batch 232l)", () => {
    // (Batch 232l, reader 5's one fact: at the curb the card had lost "Getting from <airport> to <hotel>: the plan doesn't
    // say." It is handed the switch-off card's sentence, and says nothing else of the kind)
    const code = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code(first)).not.toMatch(/doesn't say/);
    expect(code(branch).match(/doesn't say/g) || []).toHaveLength(1);
    expect(branch).toContain("`Getting from ${airport} to ${hotel.name}: ${v.herGuide} doesn't say.`");
    expect(branch).not.toMatch(/AirportWay/);
  });
  it("the box: \"Tonight · <hotel>\", the address whole (it wraps, never cut), the driver button, then the two links", () => {
    // (Batch 232g: the box on every day; the driver's button is `driverButton`, in the box)
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    const box = card.slice(card.indexOf("data-tonight-box"), card.indexOf("{othersPart}"));
    expect(box).toContain("{tonight}");
    expect(box).toContain("data-tonight-address");
    expect(box).toContain("[overflow-wrap:anywhere]");
    expect(box).not.toContain("truncate");
    expect(box).toContain("{driverButton}");
    expect(card.slice(card.indexOf("const driverButton"), card.indexOf("return ("))).toContain("{DRIVER_BUTTON}</button>");
    // (Batch 232f: the links are `tonightLinks`, drawn in the box after the driver's button)
    const links = card.slice(card.indexOf("const tonightLinks"), card.indexOf("return (\n    <section"));
    // (Batch 236 C: "Directions ↗" beside the driver's button, one row)
    expect(links).toContain("{DIRECTIONS_WORDS}</a>");
    expect(links).toContain("Ask Scout the ways to go ›</button>");
    expect(box.indexOf("{tonight}")).toBeLessThan(box.indexOf("data-tonight-address"));
    expect(box.indexOf("data-tonight-address")).toBeLessThan(box.indexOf("{driverButton}"));
    expect(box.indexOf("{driverButton}")).toBeLessThan(box.indexOf("{tonightLinks}"));
    expect(links.indexOf("{DIRECTIONS_WORDS}</a>")).toBeLessThan(links.indexOf("Ask Scout the ways to go ›</button>"));
  });
  it("Scout is asked what the switch-off card asks, and says so when there is no signal", () => {
    expect(card).toContain('new CustomEvent("wander:ask-scout", { detail: { question: `How do I get from ${way.airport} to ${way.hotel}?` } })');
    expect(card).toContain("const way = landing?.way || null;");
    expect(card).toContain("Scout can answer once you have signal");
  });
  it("in the card's order: the lines and \"See all of today\" (232m-7), the box, the others' row; tonight's row and button only once", () => {
    expect(card.indexOf("data-see-all-today")).toBeLessThan(card.indexOf("data-tonight-box"));
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    expect(card.indexOf("data-tonight-box")).toBeLessThan(card.indexOf("{othersPart}"));
    // (Batch 232g: one box on every day, so tonight's row and the button are drawn once, inside it)
    expect(card.split("{tonight}").length - 1).toBe(1);
    expect(card.split("{driverButton}").length - 1).toBe(1);
  });
  it("the box on a day this person lands with one hotel tonight; the two links while the switch-off card would show its way", () => {
    expect(branch).toContain("const landingDay = !!landedToday && !!one;");
    // (Batch 232l: with the switch-off card's words for the way, `say`)
    expect(branch).toContain("landing={landingDay ? { way: way ? { airport: way.airport, hotel: one!.name, mapsHref: way.mapsHref, say: way.say } : null } : null}");
    for (const rule of [
      "if (!landedToday || nowFor(landedToday) < toMin(landedToday.time!)) return null;",
      "if (fin && !fin.left) return null;",
      "if (fin ? !fin.sameDay || (!!fin.lands && Date.now() > fin.lands.at.getTime() + 240 * 60_000) : nowFor(landedToday) > toMin(landedToday.time!) + 240) return null;",
      "if (!hotel || myRail.length) return null;",
    ]) expect(branch).toContain(rule);
  });
  it("no separate check-in line for tonight's same hotel on that day", () => {
    expect(H.checkinAt({ kind: "checkin", title: "Check in · Hotel Example Hanoi" }, "Hotel Example Hanoi")).toBe(true);
    expect(H.checkinAt({ kind: "checkin", title: "Check in · Another Hotel" }, "Hotel Example Hanoi")).toBe(false);
    expect(H.checkinAt({ kind: "tour", title: "Walk past Hotel Example Hanoi" }, "Hotel Example Hanoi")).toBe(false);
    // (Batch 232d: on any day with one hotel tonight, not only a landing day; start-simple-232d-phone.test.ts item 1)
    expect(branch).toContain("!(one && checkinAt(");
  });
});

describe("3. Untimed lines behind, the way the day's page orders them", () => {
  type D = { key: string; kind: string; at: number | null; evening: boolean };
  const d = (key: string, kind: string, at: number | null = null, evening = false): D => ({ key, kind, at, evening });
  it("a last evening (6:00 PM, a family whose flights are not in the plan): nothing of the morning", () => {
    const day = [d("f1", "flight", 19 * 60 + 25), d("f2", "flight", 22 * 60 + 5), d("out", "checkout"), d("walk", "tour"), d("bike", "tour"),
      d("brunch", "meal"), d("shuttle", "travel"), d("ends", "plan")];
    const behind = H.untimedBehind(day, 18 * 60, true);
    expect([...behind].sort()).toEqual(["brunch", "bike", "ends", "out", "shuttle", "walk"].sort());
  });
  it("…but an evening line of that last evening stays", () => {
    expect(H.untimedBehind([d("out", "checkout"), d("dinner", "meal", null, true)], 18 * 60, true).has("dinner")).toBe(false);
  });
  it("a check-out with no time is behind from noon", () => {
    expect(H.untimedBehind([d("out", "checkout"), d("bike", "tour")], 12 * 60 + 30, false).has("out")).toBe(true);
    expect(H.untimedBehind([d("out", "checkout"), d("bike", "tour")], 11 * 60, false).has("out")).toBe(false);
  });
  it("an untimed line before a timed line that has passed is behind; one after it is not", () => {
    const day = [d("a", "tour"), d("ten", "tour", 10 * 60), d("c", "tour")];
    expect([...H.untimedBehind(day, 10 * 60 + 30, false)]).toEqual(["a"]);
    expect([...H.untimedBehind(day, 9 * 60, false)]).toEqual([]);
  });
  it("a to-do is never behind; a check-in's hour is not a line that has passed", () => {
    expect(H.untimedBehind([d("todo", "deadline"), d("x", "tour"), d("in", "checkin", 14 * 60)], 18 * 60, true).has("todo")).toBe(false);
    expect(H.untimedBehind([d("x", "tour"), d("in", "checkin", 14 * 60)], 15 * 60, false).has("x")).toBe(false);
  });
  it("the card leaves out what is behind, from the day page's order, the last evening from 5:00 PM", () => {
    expect(branch).toContain("untimedBehind(");
    expect(branch).toContain("today === last && tripNow >= EVENING_FROM");
    expect(branch).toContain("!behindNow.has(l.key)");
  });
});

describe("4. After the trip: Scout's card", () => {
  it("no question buttons, \"Ask Scout\" and its line only", () => {
    expect(H.scoutQuestions(10 * 60, false, false, true)).toEqual([]);
    expect(H.scoutQuestions(18 * 60, true, true, true)).toEqual([]);
    expect(H.scoutQuestions(10 * 60, false, false, false)).toEqual(["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?", "What are we doing tomorrow?"]);
  });
  it("Scout's card reads \"after the trip\" from the phone's copy by the Welcome home card's own rule", () => {
    expect(scoutCard).toContain("!!copy && welcomeHomeShows(copy, viewerOf(user)));");
    expect(scoutCard).toContain("{ASK_SCOUT_ROW}");
  });
  it("the same gap above it as between today's card and Scout's (12 pt), behind the switch only", () => {
    // (Batch 236 round six, the lead after reader 236-e: the card's foot one size, CARD_FOOT under its last row, 16 to 20 pt under its last words)
    expect(card).toContain('className="mb-3 rounded-xl bg-white border border-[#e0d8cc] px-4 pt-4" style={{ paddingBottom: cardFoot }}');
    expect(glance).toContain('<section className={START_SIMPLE && simple ? "mb-3 rounded-2xl overflow-hidden border border-[#e0d8cc] bg-white" : "rounded-2xl overflow-hidden border border-[#e0d8cc] bg-white"}>');
  });
});

describe("5. The border day: the plan's flight of the person's own stays on the card from the morning", () => {
  it("a flight, a train, or a line of the plan's own that names a flight", () => {
    expect(H.ownTravelLine({ kind: "flight", title: "XX 7 · Tokyo Haneda (HND) → Los Angeles (LAX)" })).toBe(true);
    expect(H.ownTravelLine({ kind: "train", title: "Train to Nagano" })).toBe(true);
    expect(H.ownTravelLine({ kind: "travel", title: "Flight to Siem Reap, 2 hours (the time can change)" })).toBe(true);
  });
  it("a shuttle or a tour is not one", () => {
    expect(H.ownTravelLine({ kind: "travel", title: "Shuttle to Danang airport, 45 minutes" })).toBe(false);
    expect(H.ownTravelLine({ kind: "tour", title: "Flight of lanterns on the river" })).toBe(false);
  });
  it("the card keeps them, in the day's order", () => {
    // (Batch 242 E: lib/homeFirst travelAllDay, the same with a clock time; an untimed one goes by untimedBehind)
    expect(branch).toContain("mineToday.filter((i) => travelAllDay(i) && !theirs(i))");
    expect(branch).toContain("withOwnTravel(nextLines.lines, travel, placeOf)");
  });
});

describe("6. \"What changed\": the plan's lines first, another person's documents not at all", () => {
  type Log = { id: string; entityType: string; actionType: string; userDisplayName: string; description: string };
  const log = (id: string, entityType: string, who: string, description: string, actionType = "x"): Log => ({ id, entityType, actionType, userDisplayName: who, description });
  const logs = [
    log("d1", "traveler_document", "Ken", "Ken deleted a custom document"),
    log("d2", "traveler_document", "Ken", "Ken added a ticket document for Larisa"),
    log("t1", "planning_action", "Ken", "added a to-do: \"Pack\""),
    log("p1", "day_choice", "Larisa", "added a plan for Dec 22: Coffee"),
    log("n1", "experience_note", "Andy", "wrote a note"),
    log("p2", "accommodation", "Ken", "Ken deleted accommodation \"Hotel Example\""),
    log("p3", "trip", "Ken", "Ken changed the trip's dates", "trip_edited"),
    log("c1", "trip", "Ken", "Ken created the trip", "trip_created"),
  ];
  it("for Andy: Ken's documents are gone; the plan's lines come first, each part newest first as the server sends it", () => {
    // (Batch 232d: Ken's to-do "Pack", whose owner is not known here, shows only to Ken; start-simple-232d-phone.test.ts item 5)
    expect(W!.whatChangedFor(logs, "Andy").map((l: Log) => l.id)).toEqual(["p1", "p2", "p3", "n1", "c1"]);
  });
  it("for Ken, his own documents stay; for Larisa, the one written for her", () => {
    expect(W!.whatChangedFor(logs, "Ken").map((l: Log) => l.id)).toContain("d1");
    const larisa = W!.whatChangedFor(logs, "Larisa").map((l: Log) => l.id);
    expect(larisa).toContain("d2");
    expect(larisa).not.toContain("d1");
  });
  it("History uses it behind the switch, and asks for enough lines", () => {
    const page = src("pages/HistoryPage.tsx");
    expect(page).toMatch(/START_SIMPLE\s*\?\s*whatChangedFor\(/);
    expect(page).toContain('limit: START_SIMPLE ? "200" : "50"');
  });
});
