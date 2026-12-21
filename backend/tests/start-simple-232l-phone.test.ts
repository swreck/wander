/**
 * Batch 232l: what the curb, the belt and an invitation say (items 1, 2, 4 and 5 behind the start-simple switch; item 6
 * in production's own path). Each test starts from a person's moment. Names are Ken, Larisa, Andy, Julie or made up.
 * 1. At the curb, the card says what the switch-off card says of the way to the hotel ("Getting from <airport> to
 *    <hotel>: the plan doesn't say."), with "Ask Scout the ways to go ›" right under it as its one link; never the link
 *    alone. A fresh reader failed 232j on this one fact.
 * 2. After its scheduled landing a person's own flight reads "<landing time>  <flight number> was due to land ·
 *    <airport, terminal>". Ken (Dec 17 2026), at Saigon's belts: "If you had simply put the flight number instead of the
 *    phrase your flight, I would know where to find my luggage by looking at the board." Never "landed".
 * 4. Where the "Ask Scout anything about the trip" row is on the same Home, a first open reads "This is your trip, day by
 *    day." and no more.
 * 5. With the switch on, the invite sheet and the invitation say only what happens next: no Face ID promise.
 * 6. "+ Add someone" with the name of a person on the trip who has never opened Wander goes straight to that person's
 *    invite; the new-phone question is only for someone who has signed in before.
 * (Item 3, the dates beside the controls, is held: "What changed" does not fit beside them at 402 pt.)
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const A = await import("../../frontend/src/lib/addSomeone.ts").catch(() => ({}));
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const home = src("pages/TripOverview.tsx");
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const sheet = src("components/InviteSheet.tsx");
const join = src("pages/JoinPage.tsx");
const people = src("pages/PeoplePage.tsx");
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const production = glance.slice(glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean; passed?: boolean; lands?: string | null };
const at = (iso: string) => new Date(iso);

describe("1. Ken at the curb, Sun Dec 20 9:40 PM, half an hour after landing: the card says what today's card says of the way to the hotel", () => {
  const SENTENCES = [
    "`Getting from ${airport} to ${hotel.name} — ${v.her} hotel notes say:`",
    "`Getting from ${airport} to ${hotel.name}: ${v.herGuide} doesn't say.`",
    "`Getting from ${airport} to ${hotel.name}:`",
  ];
  it("the switch-off card's three sentences, in its words, are what the proposed card is handed", () => {
    // (the switch-off card writes them as JSX; the same words, by the same rule: her hotel notes, else "doesn't say" once
    // her notes are known on this phone, else the head alone)
    expect(production).toContain("<p className=\"text-sm text-[#3a3128]\">Getting from {airport} to {hotel.name}: {v.herGuide} doesn't say.</p>");
    for (const s of SENTENCES) expect(branch).toContain(s);
    expect(branch).toContain("const ways = notesByTab ? airportWaysTo(notesByTab, hotel.name) : [];");
    expect(branch).toContain("landing={landingDay ? { way: way ? { airport: way.airport, hotel: one!.name, mapsHref: way.mapsHref, say: way.say } : null } : null}");
  });
  it("when the plan has its own line for the way (a booked car, a shuttle), that line says it, and no sentence is drawn", () => {
    expect(branch).toContain("const say: CurbWords | null = how ? null : {");
    expect(branch).toContain("...(way?.how ? [{ key: way.how.id, time: rowTime(way.how), guide: way.how } as Row] : []),");
  });
  it("\"Ask Scout the ways to go ›\" sits right under the sentence, as its one link, and never without it", () => {
    const curb = card.slice(card.indexOf("const curb = way?.say && ("), card.indexOf("// The card's parts"));
    expect(curb).toContain("data-curb-words>{way.say.head}</p>");
    expect(curb.indexOf("data-curb-words")).toBeLessThan(curb.indexOf("Ask Scout the ways to go ›</button>"));
    // (the only place the card draws the link)
    expect(card.split("Ask Scout the ways to go ›").length - 1).toBe(1);
    expect(curb.split("Ask Scout the ways to go ›").length - 1).toBe(1);
    // (no other link between the sentence and its link)
    const between = curb.slice(curb.indexOf("data-curb-words"), curb.indexOf("Ask Scout the ways to go ›"));
    expect(between).not.toMatch(/<a |Directions in Maps/);
  });
  it("with no signal, the switch-off card's own words in the link's place", () => {
    const curb = card.slice(card.indexOf("const curb = way?.say && ("), card.indexOf("// The card's parts"));
    expect(curb).toContain("Scout can answer once you have signal");
  });
  it("in tonight's box: the hotel, its address, the driver's button, then the sentence and its link, then Directions in Maps", () => {
    const box = card.slice(card.indexOf("data-tonight-box"), card.indexOf("{driver && sheet && <DriverSheet"));
    // (Batch 236 C: the driver's button and Directions on one row, then the sentence and its link)
    const order = ["{tonight}", "data-tonight-address", "{driverButton}", "{tonightLinks}", "{curb}"].map((k) => box.indexOf(k));
    for (const n of order) expect(n).toBeGreaterThan(0);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
  it("tonight's one link is \"Directions in Maps ↗\", from the airport while the way on is shown", () => {
    const links = card.slice(card.indexOf("const tonightLinks = directionsHref && ("), card.indexOf("// The way from the airport (Batch 232l"));
    // (Batch 236 C: "Directions ↗", beside the driver's button; the full words are what a screen reader says)
    expect(links).toContain("{BOX_DIRECTIONS}</a>");
    expect(links).toContain("in Maps`}");
    expect(links).not.toContain("Ask Scout");
    expect(card).toContain("const directionsHref = way ? way.mapsHref : hotelDirections || null;");
  });
});

describe("2. Ken at the belts, Sun Dec 20 9:30 PM: his flight's number leads, so he can find the belt on the board", () => {
  // A made-up flight on Ken's Sunday: 7:00 PM from the south, due to land 9:10 PM at the capital, the same clock
  const flight = { kind: "flight", title: "XX 258 · Example South (EXS), Terminal 3 → Example Capital (EXA), Terminal 1", date: "2026-12-20T00:00:00.000Z",
    time: "19:00", timeZone: "Asia/Ho_Chi_Minh", detail: "Economy · XX 258, Example Air\nLands at Example Capital (EXA), Terminal 1 Sun, Dec 20, 9:10 PM Vietnam time" };
  const departLine: L = { key: "f1", time: "7:00 PM", title: flight.title, place: null, mine: true };
  const ends = () => fn("flightEnds")?.(flight, "Asia/Ho_Chi_Minh", "2026-12-20") as Record<string, unknown> | null;
  it("after 9:10 PM: \"9:10 PM  XX 258 was due to land · Example Capital (EXA), Terminal 1\", passed", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T14:30:00Z")) as L;
    expect(l.time).toBe("9:10 PM");
    expect(l.title).toBe("XX 258 was due to land · Example Capital (EXA), Terminal 1");
    expect(l.passed).toBe(true);
  });
  it("in the air it still reads \"You land at …\", by the clock, not yet passed", () => {
    const l = fn("withFlightEnds")?.(departLine, ends(), at("2026-12-20T13:30:00Z")) as L;
    expect(l.title).toBe("You land at Example Capital (EXA), Terminal 1 · XX 258");
    expect(l.passed).toBe(false);
  });
  it("never \"landed\": Wander does not know that it did", () => {
    for (const iso of ["2026-12-20T14:11:00Z", "2026-12-20T16:50:00Z"]) {
      const l = fn("withFlightEnds")?.(departLine, ends(), at(iso)) as L;
      expect(l.title).not.toMatch(/\blanded\b/i);
      expect(l.title).not.toMatch(/^You land at/);
    }
  });
  it("a landing line of the plan's with a number, past its time: the number first (\"XX 123 was due to land · Example Airport (EXA)\")", () => {
    const own = fn("ownLandingLine")!;
    expect(own("You were due to land at Example Airport (EXA) · XX 123")).toBe("XX 123 was due to land · Example Airport (EXA)");
    // (no number in the plan: "Landing at …", the lead's words, Batch 232l-2: start-simple-232l2-phone.test.ts)
    expect(own("You were due to land at Example Airport (EXA)")).toBe("Landing at Example Airport (EXA)");
    // (another person's landing, one ahead, and every other line, as they are)
    for (const t of ["Julie & Andy were due to land at Example Airport (EXA) · XX 9", "You land at Example Airport (EXA) · XX 123", "Check in · Hotel Example"]) expect(own(t)).toBe(t);
  });
  it("Home's card reads every landing line of the person's through it", () => {
    expect(branch).toContain("const title = ownLandingLine(landingTitle(r.guide, me, itemTitle(r.guide, data.stays, today)));");
  });
});

describe("4. A new person's first open: \"This is your trip, day by day.\" and the row under it, Scout said once", () => {
  it("with the ask row on the same Home, the first sentence alone", () => {
    expect(fn("homeIntro")?.(true)).toBe("This is your trip, day by day.");
    expect(fn("homeIntro")?.(false)).toBe("This is your trip, day by day. Ask Scout anything about it.");
  });
  it("Home draws the greeting with the row, and says so to it", () => {
    // (Batch 236 A: the first-open line is gone from the new Home; the top's two rows, then the row, Scout said once)
    // (Batch 236 B: the row is the first line of Scout's one card)
    expect(home).toMatch(/<\/HomeTop>\s*<ScoutUnit tripId=\{trip!\.id\} \/>/);
    expect(first).not.toContain("data-home-intro");
    expect(first).not.toContain("homeIntro(");
  });
});

describe("5. Ken inviting a new person, switch on: nothing promised that doesn't happen next", () => {
  it("the invite sheet ends at \"taps Let's go\"", () => {
    expect(sheet).toContain("START_SIMPLE ? (isMe ? \"Then tap Let's go.\" : `Then ${name} taps Let's go.`) : ");
  });
  it("with the switch off, the sheet's words are production's", () => {
    expect(sheet).toContain("{isMe ? \"Then tap Let's go and set up Face ID\" : `Then ${name} taps Let's go and sets up Face ID`}, and Wander shows how to put it on the Home Screen. Once Face ID is set up, this link stops working.");
  });
  it("the invitation loses \"Next, you'll set up Face ID, then put Wander on your Home Screen.\" under the switch only", () => {
    expect(join).toContain("const whatsNext = START_SIMPLE ? null : settingUpHere && !tripInfo?.usesFaceId && (");
    expect(join).toContain("Next, you'll set up Face ID, then put Wander on your Home Screen.");
  });
});

describe("6. Ken adding a person who is on the trip and has never opened Wander: straight to that person's invite", () => {
  const named = (A as Record<string, unknown>).neverOpenedNamed as ((p: unknown[], t: string) => { travelerId: string } | null) | undefined;
  const row = (name: string, status: string, more: Record<string, unknown> = {}) => ({ travelerId: `t-${name}-${status}`, name, status, isMe: false, ...more });
  const list = [row("Pat", "not-yet"), row("Sam", "link"), row("Lee", "face-id"), row("Ken", "face-id", { isMe: true }), row("Robin", "not-yet", { following: true })];
  it("a person who never opened Wander: their own invite, matched whole, case and spaces ignored", () => {
    expect(named?.(list, "Pat")?.travelerId).toBe("t-Pat-not-yet");
    expect(named?.(list, "  pat ")?.travelerId).toBe("t-Pat-not-yet");
  });
  it("a person who has signed in before keeps the new-phone question", () => {
    expect(named?.(list, "Sam")).toBeNull();
    expect(named?.(list, "Lee")).toBeNull();
  });
  it("not the person adding, not someone following from home, not a name two people share, not a part of a name", () => {
    expect(named?.(list, "Ken")).toBeNull();
    expect(named?.(list, "Robin")).toBeNull();
    expect(named?.([row("Pat", "not-yet"), { ...row("Pat", "not-yet"), travelerId: "t-other" }], "Pat")).toBeNull();
    expect(named?.(list, "Pa")).toBeNull();
    expect(named?.(list, "")).toBeNull();
  });
  it("People asks it before the invite is made, on this trip and not for a follower, and opens the row's own invite", () => {
    const add = people.slice(people.indexOf("async function addSomeone("), people.indexOf("async function resetPin("));
    expect(add).toContain("const onList = !samePerson && !asFollower && target === tripId ? neverOpenedNamed(people, name) : null;");
    expect(add.indexOf("neverOpenedNamed(")).toBeLessThan(add.indexOf("api.post"));
    expect(add).toContain("await newLink(onList);");
  });
});
