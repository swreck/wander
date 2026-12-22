/**
 * Batch 236, round six: the lead's rulings after reader 236-e (the new Home only, behind the start-simple switch). Names are
 * Ken, Larisa, Andy, Julie; places are made up. The drawn steps, the box's padding and the card's foot are measured in the
 * walks (scratchpad steps6 check, which also fails on two hairlines with nothing drawn between them); these hold the rules
 * that make them.
 *  1. One hairline above the deadlines: the hairline that ends the list above is their one line, one section step to their
 *     heading's words.
 *  2. Tonight's box padded evenly, 12 pt above its first words, at each side and under its last buttons; a one-line box
 *     centred; on a move day the divider 12 pt under the first buttons and 12 pt above "Tonight".
 *  3. No control's reach covers Scout's card: a planner's chip reaches 32 pt, from the gear's foot to the card's top edge,
 *     8 pt past the chip at each side; the trip's name's 44 pt reach ends on the card's top edge.
 *  4. The day card's foot, 16 to 20 pt under its last words; a list that ends the card ends with no hairline.
 *  5. "Before your flight" (or train) over the lines a lifted flight or train jumped, one section step above it.
 *  6. The questions' row fades at its left edge once scrolled, as at its right.
 * Rules from frontend/src (B236_SRC points at 2.0's b4db77b to see them fail).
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
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };
const card = between(first, "export function FirstCard(", "\n}\n");
const top = between(first, "export function HomeTop(", "export function NewHomeNote(");
const scout = between(first, "export function ScoutUnit(", "\n}\n");
const px = (cls: string, name: string) => { const m = cls.match(new RegExp(`(?:^|\\s)(-?)${name}-\\[(\\d+(?:\\.\\d+)?)px\\]`)); return m ? (m[1] ? -1 : 1) * Number(m[2]) : NaN; };

describe("1. one hairline above the deadlines", () => {
  it("the deadlines' own top line is not drawn on the new Home: the list above ends with the one hairline", () => {
    const part = between(card, 'data-card-part="deadlines-soon"', "</div>}");
    const one = between(card, "const DEADLINES_ONE_LINE = ", "\n");
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow): nothing follows the deadlines, so they close with no line
    expect(part).toContain("className={DEADLINES_ONE_LINE}");
    expect(one).toContain("[&>div:first-child]:mt-0 [&>div:first-child]:pt-0 [&>div:first-child]:border-t-0");
    expect(part).toContain("style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}");
    expect(H.SECTION_TOP.deadlines).toBeUndefined();
  });
  it("a second list in the deadlines (just passed, now in effect) has one hairline at its rows' foot and the one step to its heading", () => {
    const one = between(card, "const DEADLINES_ONE_LINE = ", "\n");
    expect(one).toContain("[&>div+div]:mt-0");
    expect(one).toContain("[&>div+div]:pt-[16.5px]");
    expect(H.SECTION_STEP - H.SECTION_TOP.heading).toBe(16.5);
  });
  it("the switch-off card's deadline lists keep their own line (TripGlance's DeadlineList unchanged)", () => {
    expect(glance).toContain('const DeadlineList = ({ list, title }: { list: GuideItem[]; title: string }) => list.length === 0 ? null : (\n    <div className="mt-2 pt-3 border-t border-[#efe9df]">');
  });
});

describe("2. Tonight's box padded evenly", () => {
  it("12 pt: above the first words, at each side, under the last buttons; a box ending in words, 12 under them", () => {
    expect(H.BOX_PAD).toBe(12);
    expect(H.boxTop).toBe(H.BOX_PAD - H.WORDS_TOP);
    expect(H.boxFoot("buttons")).toBe(12);
    expect(H.boxFoot("words")).toBe(H.BOX_PAD - H.WORDS_FOOT);
    // (a one-line box: as much under its words as above them, so they stand centred)
    expect(H.boxTop + H.WORDS_TOP).toBe(H.boxFoot("words") + H.WORDS_FOOT);
    const box = between(card, 'data-card-part="tonight"', "{curb}");
    expect(box).toContain('className="rounded-lg bg-[#f6f1e8] px-3"');
    expect(box).toContain("paddingTop: boxTop, paddingBottom: boxFoot(boxEnd)");
    expect(box).not.toContain("pt-1 pb-2");
  });
  it("the first words carry no margin of their own (the box's padding says where they stand)", () => {
    expect(card).toContain('<div data-tonight-words className="[&>p]:mt-0 [&>a]:-my-3">{tonight}</div>');
    expect(card).toContain('<p className="text-sm text-[#3a3128]"><span className="text-[#6b5d4a]">{UNTIL_YOU_LEAVE} · </span>{wokeIn.name}</p>');
  });
  it("on a move day the divider stands 12 pt under the first buttons and 12 pt above Tonight's words", () => {
    expect(card).toContain('<div data-until-you-leave className="pb-3 border-b border-[#e6dccb]" style={{ marginBottom: boxTop }}>');
    expect(card).not.toContain('className="pb-1 mb-1 border-b border-[#e6dccb]"');
  });
});

describe("3. no control's reach covers Scout's card", () => {
  const ROW2 = 220, LINE = 20, GEAR_FOOT = 220, CARD = 251, CARD_PLANNER = 253;
  it("a planner's chip: 32 pt from the gear's foot to the card's top edge, 8 pt past the chip at each side", () => {
    const b = between(top, "data-review className=", ">");
    expect(b).toContain("pl-2 pr-2 -mr-2");
    const below = px(b, "pb"), back = px(b, "mb");
    expect(below).toBe(12);
    expect(back).toBe(-12);
    const reachTop = ROW2, reachFoot = ROW2 + LINE + below;
    expect(reachTop).toBeGreaterThanOrEqual(GEAR_FOOT);
    expect(reachFoot - reachTop).toBe(32);
    expect(reachFoot).toBeLessThan(CARD_PLANNER);
  });
  it("the trip's name: its reach ends on Scout's card's top edge, never over it, and starts 10 pt under the greeting's middle", () => {
    // (with 13 pt above, 44 in all, a tap on the greeting's middle, 9 pt above the reach, opened the trip picker in the walk:
    // a touch snaps to a control that near; 12 above keeps round two's rule that the greeting's words open nothing)
    const b = between(top, "data-trip-picker aria-label={title!} className=", ">");
    const above = px(b, "pt"), below = px(b, "pb");
    expect(above + LINE + below).toBe(43);
    expect(ROW2 - above - 198).toBe(10);
    expect(ROW2 + LINE + below).toBeLessThanOrEqual(CARD);
    expect(b).toContain("-mt-[12px] -mb-[11px]");
  });
  it("row 2 is fitted to the chip's room as it stands in the row (its margin taken back)", () => {
    expect(top).toContain("const room = row.clientWidth - (chip ? chip.offsetWidth + parseFloat(getComputedStyle(chip).marginRight || \"0\") : 0) - CARET_ROOM;");
  });
});

describe("4. the day card's foot", () => {
  it("the padding under the card's last row by what it is: 16 to 20 pt under its last words, a descender or not", () => {
    // (a day's row: 12 under its words with a tail, 16.5 with none, measured; a deadline's row, 7.5; Tonight's box, its own edge)
    expect(H.CARD_FOOT).toEqual({ rows: 4, rowsNoTail: 3.5, deadlines: 10, box: 16 });
    expect(H.hasTail("See everyone's day ›")).toBe(true);
    expect(H.hasTail("and 3 more ›")).toBe(false);
    expect(H.hasTail("Example Food Tours, 8 Example Lane")).toBe(true);
    for (const under of [12 + H.CARD_FOOT.rows, 16.5 + H.CARD_FOOT.rowsNoTail, 7.5 + H.CARD_FOOT.deadlines, H.CARD_FOOT.box]) {
      expect(under).toBeGreaterThanOrEqual(16);
      expect(under).toBeLessThanOrEqual(20);
    }
    expect(card).toContain('<section className="mb-3 rounded-xl bg-white border border-[#e0d8cc] px-4 pt-4" style={{ paddingBottom: cardFoot }} data-home-first>');
    expect(card).toContain('const cardFoot = cardEnd === "rows" ? (hasTail(words(endWords)) ? CARD_FOOT.rows : CARD_FOOT.rowsNoTail) : CARD_FOOT[cardEnd];');
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow)
    expect(card).toContain('const cardEnd = deadlinesSoon ? "deadlines" : tomorrowShown ? "rows" : othersShown ? "rows" : tonight ? "box" : "rows";');
  });
  it("a list ends with a hairline only when another part follows it", () => {
    expect(card).toContain("const ownClosed = !!tonight || tomorrowShown || !!deadlinesSoon || othersShown;");
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow)
    // (Batch 241 E2: with Tomorrow first, the others follow it)
    expect(card).toContain("const tomorrowClosed = tomorrowFirst ? othersShown || !!deadlinesSoon : !!deadlinesSoon;");
    expect(card).toContain('<div data-card-part="deadlines-soon" className={DEADLINES_ONE_LINE}');
  });
});

describe("5. before your flight", () => {
  type L = { k: string; fly?: boolean; train?: boolean };
  const go = (l: L) => !!l.fly || !!l.train, way = (l: L) => H.waysToTravel(l.k);
  const ks = (ls: L[]) => ls.map((l) => l.k);
  it("Jan 1 at 1 PM: the shuttle, PG908, JL034; then the lines they jumped, under their label", () => {
    const ls: L[] = [{ k: "Early shuttle to the temple" }, { k: "Biking" }, { k: "Farewell brunch" }, { k: "Shuttle to Example airport, 1½ hours" },
      { k: "PG908", fly: true }, { k: "JL034", fly: true }];
    const s = H.travelSections(ls, go, way);
    expect(ks(s.first)).toEqual(["Shuttle to Example airport, 1½ hours", "PG908", "JL034"]);
    expect(ks(s.before)).toEqual(["Early shuttle to the temple", "Biking", "Farewell brunch"]);
    expect(s.travel.k).toBe("PG908");
    // (the order is round five's, the flight's way with it)
    expect([...ks(s.first), ...ks(s.before)]).toEqual(ks(H.travelFirst(ls, go, way)));
  });
  it("nothing jumped: no label", () => {
    const s = H.travelSections([{ k: "XX 1", fly: true }, { k: "Lunch" }], go, way);
    expect(ks(s.first)).toEqual(["XX 1", "Lunch"]);
    expect(s.before).toEqual([]);
  });
  it("a line after the train is not under \"Before your train\": it follows the train", () => {
    const s = H.travelSections([{ k: "Morning walk" }, { k: "Train 1", train: true }, { k: "Dinner" }], go, way);
    expect(ks(s.first)).toEqual(["Train 1", "Dinner"]);
    expect(ks(s.before)).toEqual(["Morning walk"]);
    expect(s.travel.k).toBe("Train 1");
  });
  it("the label's words, and the card draws it in Tomorrow's small capitals with one section step above it", () => {
    expect(H.BEFORE_YOUR_FLIGHT).toBe("Before your flight");
    expect(H.BEFORE_YOUR_TRAIN).toBe("Before your train");
    // (a row of today's list before the first jumped line: the hairline over it ends the lines above, one section step to
    // its letters, none under it, and the row under it as close as under "TOMORROW")
    expect(card).toContain('<li data-card-part="before-travel" data-before-travel style={{ paddingTop: sectionMargin(SECTION_TOP.heading), marginBottom: 6 - ROW_PAD }}>');
    expect(card).toContain('<h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]">{jumpedFrom.label}</h3>');
    expect(card).toContain('<h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]" data-tomorrow-label>');
    expect(card).toContain('const UNDER_LABEL = "!border-t-0";');
    expect(card).toContain("next.lines.map((l) => <Fragment key={l.key}>{l.key === jumpedFrom?.key && beforeLabel}<li className={l.key === jumpedFrom?.key ? UNDER_LABEL : undefined}><LineRow l={l} open={() => openLine(l)} /></li></Fragment>)");
    // (the own list's class unchanged: the label is one of its rows)
    expect(card).toContain("<ul className={ownClosed ? `${DIVIDED} ${CLOSED}` : DIVIDED} style={next.lines.length > 0 ? { marginTop: 6 - ROW_PAD } : undefined} data-own-list>");
    expect(glance).toContain("const sections = travelSections(unlifted, travelAhead, (l) => waysToTravel(l.title));");
    expect(glance).toContain("before: beforeTravel");
  });
});

describe("6. the questions' row fades at its left edge once scrolled", () => {
  it("at rest the right edge alone; once moved, both", () => {
    // (Batch 240, the lead after three fresh readers: the fade ends 8 pt before the edge, over 40 pt, at every width)
    expect(first).toContain('const CHIPS_FADE = "linear-gradient(to right, #000 calc(100% - 48px), transparent calc(100% - 8px))";');
    expect(first).toContain('const CHIPS_FADE_BOTH = "linear-gradient(to right, transparent 8px, #000 48px, #000 calc(100% - 48px), transparent calc(100% - 8px))";');
    expect(scout).toContain("const [moved, setMoved] = useState(false);");
    expect(scout).toContain("onScroll={(e) => setMoved(e.currentTarget.scrollLeft > 0.5)}");
    expect(scout).toContain("const fade = moved ? CHIPS_FADE_BOTH : CHIPS_FADE;");
    // (the hook stands above the component's one return)
    expect(scout.indexOf("useState(false)")).toBeLessThan(scout.indexOf("return ("));
  });
});
