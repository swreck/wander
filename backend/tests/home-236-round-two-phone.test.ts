/**
 * Batch 236, round two: the lead's rulings after the fresh reader (reader 236-A failed the first round on empty bands
 * and homemade marks). The new Home only (behind the start-simple switch). Names are Ken, Larisa, Andy, Julie; places
 * are made up.
 *  1. The day's rows: one left edge, the time on its own small line above the words, rows parted by hairlines, 44 pt to
 *     tap, "See all of today ›" the list's last row; parts 22 pt apart, so no band of 24 pt holds nothing.
 *  2. No plan on the phone: row 2 holds its height only while the plan's answer is awaited.
 *  3. One name for directions on Home: "Directions ↗"; a screen reader hears the whole phrase.
 *  4. One control style in a box: "Directions ↗" is a small bordered button like "Show a driver the address"; no
 *     underlined link on the card.
 *  5. One inner edge: Scout's card on the cards' 16 pt.
 *  6. The slept-in moment: with nothing of the person's own left today, the others' lines under way stand under
 *     "Nothing on the plan for you today.", not again under "The others today".
 *  8. A city whose answer was "no photo" is remembered on the phone: its band never jumps on a later open.
 *  9. "N to review": a quiet chip at row 2's right end, its reach downward only; the greeting is never cut.
 * 10. Row 2's chevron, and the name's reach: 8 pt up (under the greeting's words) and 16 down.
 * 11. "Ideas for Wander" has a light bulb, nothing like the WanderMints' sparkle.
 * 12. No Scout tip in the offer's spot on the new Home.
 * 14. A follower never reads the help's sentence about the gear: the help is the travelers' only.
 * Rules from frontend/src (B236_SRC points at round one's head, 0ce7a9d, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B236_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  get length() { return store.size; }, key: (k: number) => [...store.keys()][k] ?? null,
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const first = read("components/HomeFirst.tsx");
const glance = read("components/TripGlance.tsx");
const page = read("pages/TripOverview.tsx");
const links = read("components/HomeLinks.tsx");
const arrival = read("components/CityArrival.tsx");
const app = read("App.tsx");
const settings = read("pages/SettingsPage.tsx");
const slice = (s: string, from: string, to: string) => { const a = s.indexOf(from); if (a < 0) return ""; const b = s.indexOf(to, a + from.length); return s.slice(a, b < 0 ? undefined : b); };
const row = slice(first, "function LineRow(", "/** The sheet \"Show a driver the address\"");
const card = slice(first, "export function FirstCard", "\n}\n");
const top = slice(first, "export function HomeTop(", "\nexport ");
const line = (key: string, started: boolean) => ({ key, time: "4:00 PM", title: `Line ${key}`, place: null, mine: false, started });

describe("1. Ken at 9:30 AM: the day's rows on one left edge, parted by hairlines", () => {
  it("no time column: the time is a small line of its own above the words, in the grey of \"Started\", tabular", () => {
    expect(first).not.toContain("w-[4.75rem]");
    expect(row).toMatch(/<span className="block text-xs leading-4 text-\[#6b5d4a\] tabular-nums" data-line-time>/);
    // ("Started 4:00 PM" on that one line; a moved time "6:00 PM · was 5:30 PM", "was …" in its own colour)
    expect(row).toMatch(/\{l\.started && <span data-started>Started <\/span>\}\{l\.time\}/);
    expect(row).toMatch(/\{l\.was && <> · <span className="text-\[#8a3a1a\]" data-was>was \{l\.was\}<\/span><\/>\}/);
    expect(row.indexOf("data-line-time")).toBeLessThan(row.indexOf("{l.title}"));
  });
  it("each row is 44 pt or more to tap, about 11 pt above and below its words", () => {
    expect(H.ROW_PAD).toBe(11);
    expect(H.ROW_MIN).toBe(44);
    // (round three: a row whose "Directions ↗" stands at its address line's end keeps room under that line for it)
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: the row keeps its 11 pt; a row with directions leaves the button its room at the right)
    expect(row).toContain("style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN, ...(l.directions ? { paddingRight: DIR_ROOM } : {}) }}");
  });
  it("rows are parted by a hairline, none above a list's first row or under its last", () => {
    expect(first).toContain('const DIVIDED = "[&>li+li]:border-t [&>li+li]:border-[#efe9df]";');
    // (round three: tomorrow at other hours is a list of rows too, its fourth)
    // (Batch 236 round five, the lead after reader 236-d: a list another part follows also ends with its own hairline, so the section step never depends on a line's letters)
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow): the others' list closes when Tomorrow or the deadlines follow it
    expect((card.match(/<ul className=\{DIVIDED\}/g)?.length ?? 0) + (card.match(/<ul className=\{(own|tomorrow|others)Closed \? `\$\{DIVIDED\} \$\{CLOSED\}` : DIVIDED\}/g)?.length ?? 0)).toBe(4);
  });
  it("\"See all of today ›\" or \"and N more today ›\" is the own list's last row", () => {
    const own = slice(card, "data-own-list>", "</ul>");
    const last = Math.max(own.lastIndexOf("data-see-all-today"), own.lastIndexOf("data-more-today"));
    for (const k of ["data-next-empty", "data-begun-others", "data-next-later", "{papersRow &&", "data-no-flight-home"]) expect(own.indexOf(k)).toBeLessThan(last);
  });
  it("no band of 24 pt or more with nothing in it between parts: parts 22 pt apart", () => {
    expect(H.PART_GAP).toBe(22);
    // (under the own list's one-line last row, then the part's margin, to Tonight's box)
    expect(H.ONE_LINE_PAD + H.partMargin(H.ONE_LINE_PAD, 0)).toBeLessThan(24);
    // (under the others' last row, two lines or one, to the next part's heading)
    expect(H.ONE_LINE_PAD + H.partMargin(H.ROW_PAD, 0)).toBeLessThan(24);
  });
});

describe("2. Andy's plan has not reached the phone", () => {
  it("row 2 holds its height only while the plan's answer is awaited; then Scout's card is one gap under the greeting", () => {
    expect(top).toContain("const row2 = !!title || !planRefused(tripId);");
    // (round three: row 2 sits 1 pt under a row 1 of 40 pt, Scout's card 84 pt from the map's foot)
    // (Batch 236 round four, the lead's ruling after reader 236-c 1: Scout's card 10 pt under row 2's line box)
    expect(top).toMatch(/\{row2 && \(\n\s*<div ref=\{line\} className="relative z-\[1\] flex items-center min-w-0 text-sm text-\[#6b5d4a\]" data-home-top-line>/);
    // (Batch 236 round four-B, the lead: Scout's card 11 pt under row 2's line box, no strip)
    // (Batch 236 round five, the lead after reader 236-d: a planner's Scout card 13 pt under the row)
    expect(top).toContain('<div className={!row2 ? "mb-px" : review > 0 ? "mb-[13px]" : "mb-[11px]"} data-home-top>');
  });
  it("its list stands 20 pt under the card that says the plan is on its way: no 24 pt band with nothing in it", () => {
    // (Batch 236 round five, the lead after reader 236-d: between two cards 12 to 16 pt: the no-plan card to the list measured 21)
    expect(links).toContain('data-home-links="list" data-home-links-simple className="mt-[13px] mb-6"');
  });
});

describe("3 and 4. Directions: one name, one control style", () => {
  it("\"Directions ↗\" wherever Home says it; the whole phrase for a screen reader", () => {
    expect(H.DIRECTIONS_WORDS).toBe("Directions ↗");
    expect(first).not.toContain("Directions in Maps ↗");
    // (round three: at the end of the address line when the row has one, under the words when it has none)
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: centred on its row at the right, a compact outline in a 44 pt reach)
    expect(row).toMatch(/data-line-directions aria-label=\{`Directions in Maps to \$\{l\.place \|\| l\.title\}`\}\n\s+className="absolute right-0 top-1\/2 -translate-y-1\/2 h-\[44px\] flex items-center">\n\s+<span className=\{DIR_OUTLINE\}>\{DIRECTIONS_WORDS\}<\/span>/);
  });
  it("a small bordered button beside \"Show a driver the address\", the same style and height, tonight and in the box for the hotel woke in", () => {
    expect(first).toContain('const SMALL_BUTTON = "inline-flex items-center justify-center min-h-[44px] px-2.5 rounded-lg border border-[#e0d8cc] bg-white text-sm text-[#514636] whitespace-nowrap";');
    // (round three: the same two buttons, each growing in proportion to its words to fill the box)
    expect(card).toMatch(/data-driver-button className=\{SMALL_BUTTON\} style=\{growBy\(DRIVER_BUTTON\)\}>\{DRIVER_BUTTON\}<\/button>/);
    expect(card).toMatch(/data-tonight-links aria-label=[^\n]*\n\s+className=\{SMALL_BUTTON\} style=\{growBy\(DIRECTIONS_WORDS\)\}>\{DIRECTIONS_WORDS\}<\/a>/);
    expect(card).toMatch(/data-woke-driver-button className=\{SMALL_BUTTON\} style=\{growBy\(DRIVER_BUTTON\)\}>\{DRIVER_BUTTON\}<\/button>/);
    expect(card).toMatch(/data-woke-directions aria-label=[^\n]*\n\s+className=\{SMALL_BUTTON\} style=\{growBy\(DIRECTIONS_WORDS\)\}>\{DIRECTIONS_WORDS\}<\/a>/);
  });
  it("no underlined link on the card", () => {
    expect(card).not.toContain("underline");
    expect(row).not.toContain("underline");
  });
});

describe("5. One inner edge: Scout's glyph and chips, the band's words and the day's words", () => {
  it("Scout's card keeps the cards' 16 pt inside its edge, as today's card does", () => {
    // (round three: the row's class also carries the hairline it has under an ask)
    // (Batch 236 round four, the lead's ruling after reader 236-c 10: the card's first line at every hour, with its glyph)
    // (Batch 241 A2: the row shares its line with the mic at its right end; its words keep the 16 pt inside the edge)
    expect(first).toMatch(/data-scout-ask-row\n\s+className="flex-1 min-w-0 flex items-center gap-2\.5 min-h-\[44px\] pl-4 /);
    // (Batch 236 round four-B, the lead: the chips' row 2 pt above and below: 8 pt of card each side of a chip)
    expect(first).toMatch(/data-scout-chips className="flex gap-2 overflow-x-auto py-0\.5 pl-4 /);
    // (Batch 236 round six, the lead after reader 236-e: the card's foot one size, CARD_FOOT under its last row, 16 to 20 pt under its last words)
    expect(card).toContain('className="mb-3 rounded-xl bg-white border border-[#e0d8cc] px-4 pt-4" style={{ paddingBottom: cardFoot }} data-home-first');
  });
});

describe("6. Julie slept in: the others' lines under way come first", () => {
  it("with nothing of her own left, the lines begun stand first, in the order begun; the rest stay", () => {
    const r = H.begunOthersFirst?.(0, [{ line: line("b", false), at: 600 }, { line: line("c", true), at: 960 }, { line: line("a", true), at: 900 }]);
    expect(r?.begun.map((l: { key: string }) => l.key)).toEqual(["a", "c"]);
    expect(r?.rest.map((l: { key: string }) => l.key)).toEqual(["b"]);
  });
  it("with a line of her own left, nothing moves", () => {
    const r = H.begunOthersFirst?.(2, [{ line: line("a", true), at: 900 }]);
    expect(r?.begun).toEqual([]);
    expect(r?.rest.map((l: { key: string }) => l.key)).toEqual(["a"]);
  });
  it("a line of theirs is under way by the day page's own rule for its people, never from where anyone is", () => {
    expect(glance).toMatch(/return !!who && !doneThrough\(todays, who, tripNow, \{ tripZone: tz \}\)\.has\(i\.id\);/);
    expect(glance).toContain("const { begun: begunOthers, rest: othersRest } = begunOthersFirst(cardLines.length, theirRows);");
    expect(glance).toContain("const othersLines = othersAsLines(othersRest.length) ? othersRest : null;");
    expect(glance).toContain("begunOthers={begunOthers}");
  });
  it("drawn directly under \"Nothing on the plan for you today.\", above Tonight", () => {
    const own = slice(card, "data-own-list>", "</ul>");
    expect(own.indexOf("data-next-empty")).toBeLessThan(own.indexOf("data-begun-others"));
    expect(card.indexOf("data-begun-others")).toBeLessThan(card.indexOf("data-tonight-box"));
  });
});

describe("8. A city with no photo is remembered on the phone", () => {
  it("the answer \"no photo\" is kept, and forgotten when an answer has one", () => {
    expect(arrival).toMatch(/try \{ localStorage\.setItem\(noneKey\(cityId\), "1"\); \}/);
    expect(arrival).toMatch(/localStorage\.removeItem\(`wander:city-photo-none:\$\{cityId\}`\)/);
  });
  it("a later open draws the band closed from the first frame", async () => {
    const C: Record<string, any> = await import(`${SRC}/components/CityArrival.tsx`);
    store.clear();
    expect(C.bandPhotoNone("city-x")).toBe(false);
    store.set("wander:city-photo-none:city-x", "1");
    expect(C.bandPhotoNone("city-x")).toBe(true);
    // (a photo kept on the phone wins: the band is a photo band)
    store.set("wander:city-photo-info:city-x", JSON.stringify({ image: "/photo.jpg", at: Date.now() }));
    expect(C.bandPhotoNone("city-x")).toBe(false);
  });
});

describe("9 and 10. The top's two rows", () => {
  const row1 = slice(top, "data-home-top-row", "{row2 && (");
  it("row 1 is the greeting, search and the gear; the greeting is never cut", () => {
    expect(row1).not.toContain("data-review");
    // (round three: its line box its words' 24 pt, 4 pt of margin under it so it centres on the icons' line)
    expect(row1).toMatch(/<p className="flex-1 min-w-0 mb-1 text-xl leading-6 font-light text-\[#3a3128\]" data-home-greeting>/);
    expect(row1).not.toContain("truncate text-xl");
  });
  it("\"N to review\" is a quiet chip at row 2's right end, its 44 pt reach downward only", () => {
    // (round three: its 22 pt chip takes the row's own 20 pt, 1 pt above and below; its reach from row 1's foot down)
    // (Batch 236 round four, the lead's ruling after reader 236-c 1: row 2 one point higher; the chip's reach still starts at row 1's foot)
    // (Batch 236 round five, the lead after reader 236-d: the chip is the row's 20 pt)
    // (Batch 236 round six, the lead after reader 236-e: the chip's reach ran 12 pt into Scout's card; now 32 pt, from the gear's foot to the card's top edge, 8 pt past the chip at each side)
    expect(top).toMatch(/data-review className="ml-auto shrink-0 pl-2 pr-2 -mr-2 pb-\[12px\] -mb-\[12px\] flex items-start">/);
    expect(top).toMatch(/<span className="block h-\[20px\] px-2 rounded-full border border-\[#e0d8cc\] bg-white text-xs leading-\[18px\] text-\[#514636\] whitespace-nowrap">\{review\} to review ›<\/span>/);
    expect(top).not.toContain("bg-[#514636]");
  });
  it("the trip's name: a chevron after a clear space; its reach 1 pt above its line and 23 below, 10 pt clear of the greeting's words", () => {
    // (a real tap 1 pt inside the greeting's lower edge opened the picker while its reach came within 8 pt of the greeting's
    // line: a touch snaps to a control up to 8 pt away, measured; at 10 pt, nothing. Row 2 sits 3 pt lower for it)
    // (Batch 236 round four, the lead's ruling after reader 236-c 1: the same reach, over a strip at the top of Scout's card)
    // (Batch 236 round four-B, the lead: the reach centred on the words, 11 pt above and 13 below; a tap on the greeting's words still opens nothing (measured))
    // (Batch 236 round six, the lead after reader 236-e: no control's reach covers Scout's card; the name's reach 12 pt above its line and 11 below (43 pt), ending on the card's top edge and 10 pt under the greeting's middle, where a tap snapped to it at 9)
    expect(top).toMatch(/data-trip-picker aria-label=\{title!\} className="min-w-0 pt-\[12px\] pb-\[11px\] -mt-\[12px\] -mb-\[11px\] flex items-center text-left">/);
    expect(page).toContain("max-w-2xl mx-auto px-4 pt-0 ${FOOT_ROOM}");
    // (round three: one chevron for the picker, in row 2 and after the trip in row 1: TripCaret)
    expect(first).toMatch(/<svg data-trip-caret width=\{large \? 14 : 12\} height=\{large \? 14 : 12\} viewBox="0 0 12 12" className="ml-1\.5 shrink-0/);
    expect(top).toContain("<TripCaret />");
  });
});

describe("11, 12 and 14", () => {
  it("11. Ideas for Wander has a light bulb", () => {
    const icon = (k: string) => (links.match(new RegExp(`\\n  ${k}: (<I>.*</I>),`)) || [])[1] || "";
    expect(icon("ideas")).toContain('d="M9 18h6M10 21h4"');
    expect(icon("ideas")).not.toEqual(icon("mints"));
    expect(icon("ideas")).not.toMatch(/M12 3l1\.8/);
  });
  it("12. the offer's spot on the new Home draws no Scout tip", () => {
    const spot = slice(page, "{simple && <OfferSpot tripId={trip!.id}>", "</OfferSpot>}");
    expect(spot.length).toBeGreaterThan(100);
    expect(spot).not.toContain("<ScoutTip");
  });
  it("14. a follower never reads the help's sentence about the gear: the help, and Settings' way to it, are the travelers'", async () => {
    expect(app).toMatch(/<Route path="\/guide" element=\{<ProtectedRoute travelers><GuidePage \/><\/ProtectedRoute>\} \/>/);
    expect(app).toContain("if (travelers && user.follows) return <Navigate to=\"/\" replace />;");
    expect(settings).toMatch(/\{!fromHome && \(<>[\s\S]*navigate\("\/guide"\)[\s\S]*<\/>\)\}/);
    // (the gear's sentence only where Settings has "Your profile": a traveler on the new Home)
    expect(settings).toContain("{START_SIMPLE && !fromHome && <section>");
    expect(read("lib/helpSections.ts")).toContain('${START_SIMPLE ? "Tap the gear at the top of Home, then **Your profile**." : "Tap your name at the top of Home for your Profile."}');
    // (the older Home, switch off: its readers are told to tap their name, and their name opens the profile)
    const S: Record<string, any> = await import(`${SRC}/lib/helpSections.ts`);
    const info = S.sectionsFor(false, "Andy", true, [], false).find((x: { id: string }) => x.id === "travel-info");
    expect(info.body.startsWith("Tap your name at the top of Home for your Profile.")).toBe(true);
    expect(page).toContain('onClick={() => navigate(fromHome ? "/settings" : "/profile")}');
  });
});
