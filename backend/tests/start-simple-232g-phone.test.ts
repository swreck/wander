/**
 * Batch 232g: today's card puts the person's own day first (behind the start-simple switch; lib/homeFirst,
 * components/HomeFirst, components/TripGlance). Each test starts from a person's moment.
 * 1. Own lines: the person's next three own lines, in the order lived; the next timed one today is always among them.
 * 2. Order, the same on every day: own lines, Tonight, the others' lines, "See all of today ›", Tomorrow.
 * 3. The others' lines under their own label, "The others today", one row each, names first, no address, no "For …".
 * 4. Tonight is one look on every day: the tinted box.
 * 5. Spacing: one gap between rows, one larger gap between the card's parts.
 * Names are Ken, Larisa, Andy, Julie or made up; hotels, airports and flights are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const row = first.slice(first.indexOf("function LineRow"), first.indexOf("function DriverSheet"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean; passed?: boolean; forWho?: string | null; note?: string | null; lands?: string | null };
const line = (key: string, mine: boolean, time: string | null, title = key): L => ({ key, time, title, place: null, mine });
const keys = (r: unknown) => (r as { lines: L[] }).lines.map((l) => l.key);

describe("1. Own lines: three, the next timed one always among them", () => {
  it("Ken, Mon Dec 21 9:00 AM: the card holds his 6:00 PM food tour under the two untimed lines of the day", () => {
    // his day in the plan's order: two untimed lines, then the evening's food tour; the others' two lines are not his
    const ahead = [
      line("bike", true, null, "Bike and ceramics tour"),
      line("walk", true, null, "Join Andy & Julie? Morning: the old quarter's silk streets"),
      line("food", true, "6:00 PM", "Food tour and train station"),
      line("land", false, "10:25 PM", "Andy & Julie land at Example Capital (EXA) · XX 733"),
      line("in", false, null, "Check in · Example Hotel (tentative)"),
    ];
    const r = H.nextForYou(ahead, 3);
    expect(keys(r)).toEqual(["bike", "walk", "food"]);
    expect((r as { lines: L[] }).lines[2]).toMatchObject({ time: "6:00 PM", title: "Food tour and train station" });
  });
  it("a day with five own lines ahead: three on the card, and the way to the rest of today at the end of them (232m-7)", () => {
    const ahead = ["a", "b", "c", "d", "e"].map((k, n) => line(k, true, `${9 + n}:00 AM`));
    expect(keys(H.nextForYou(ahead, 5))).toEqual(["a", "b", "c"]);
    expect((H as Record<string, unknown>).FIRST_CARD_LINES).toBe(3);
    expect(card).toContain("title: seeAll.words");
  });
  it("a day whose first three own lines have no time and the fourth has one: the timed one takes the third place", () => {
    const ahead = [line("a", true, null), line("b", true, null), line("c", true, null), line("x", false, "2:00 PM"), line("d", true, "7:30 PM"), line("e", true, "9:00 PM")];
    expect(keys(H.nextForYou(ahead, 5))).toEqual(["a", "b", "d"]);
  });
  it("a timed line among the first three already: nothing moves", () => {
    const ahead = [line("a", true, null), line("b", true, "11:00 AM"), line("c", true, null), line("d", true, "7:30 PM")];
    expect(keys(H.nextForYou(ahead, 4))).toEqual(["a", "b", "c"]);
  });
  it("no timed line of their own later today: the first three, untimed", () => {
    const ahead = [line("a", true, null), line("b", true, null), line("c", true, null), line("d", true, null)];
    expect(keys(H.nextForYou(ahead, 4))).toEqual(["a", "b", "c"]);
  });
  it("the others' lines never count toward the three", () => {
    const ahead = [line("x", false, "8:00 AM"), line("a", true, null), line("y", false, null), line("b", true, "1:00 PM")];
    expect(keys(H.nextForYou(ahead, 2))).toEqual(["a", "b"]);
  });
});

describe("2. Order, the same on every day", () => {
  const at = (s: string) => card.indexOf(s);
  it("own lines with \"See all of today ›\" at their end (232m-7), then Tonight, then the others, then Tomorrow", () => {
    for (const p of ['data-card-part="own"', 'data-card-part="tonight"', 'data-card-part="others"', "data-see-all-today"]) expect(card).toContain(p);
    expect(at('data-card-part="own"')).toBeLessThan(at("data-see-all-today"));
    expect(at("data-see-all-today")).toBeLessThan(at('data-card-part="tonight"'));
    expect(at('data-card-part="tonight"')).toBeLessThan(at('data-card-part="others"'));
    expect(at('data-card-part="others"')).toBeLessThan(at("{tomorrow}"));
    expect(card).not.toContain('data-card-part="links"');
  });
  it("the others' count row (three or more) sits in the others' place, under no label", () => {
    const others = card.slice(at('data-card-part="others"'), at('data-card-part="deadlines-soon"'));
    expect(others).toContain("data-others-row");
  });
});

describe("3. The others' lines: their own label, one row each, names first", () => {
  it("the label is \"The others today\", in the \"Next for you\" heading's style", () => {
    expect((H as Record<string, unknown>).THE_OTHERS_TODAY).toBe("The others today");
    expect(card).toContain("{THE_OTHERS_TODAY}");
    const heading = card.match(/<h3 className="([^"]+)">\{cardHeading/)?.[1];
    expect(heading).toBeTruthy();
    expect(card).toContain(`<h3 className="${heading}" data-others-label>{THE_OTHERS_TODAY}</h3>`);
  });
  it("Andy & Julie's landing: names first already, one row, time in the time column, nothing under it", () => {
    const l = { ...line("land", false, "10:25 PM", "Andy & Julie land at Example Capital (EXA) · XX 733"), place: "Example Capital" };
    const r = fn("othersRow")?.(l, "Andy & Julie") as L;
    expect(r).toMatchObject({ key: "land", time: "10:25 PM", title: "Andy & Julie land at Example Capital (EXA) · XX 733", place: null, mine: false });
    expect(r.forWho ?? null).toBeNull();
    expect(r.note ?? null).toBeNull();
    expect(r.lands ?? null).toBeNull();
  });
  it("Andy & Julie's check-in: the names move to the front, the plan's words kept, no address, no \"For …\"", () => {
    const l = { ...line("in", false, null, "Check in · Example Hotel (tentative)"), place: "53 Example Street, Old Quarter", forWho: "For Andy & Julie" };
    const r = fn("othersRow")?.(l, "Andy & Julie") as L;
    expect(r.title).toBe("Andy & Julie check in · Example Hotel (tentative)");
    expect(r.time).toBeNull();
    expect(r.place).toBeNull();
    expect(r.forWho ?? null).toBeNull();
  });
  it("a check-out reads the same way", () => {
    const r = fn("othersRow")?.(line("out", false, null, "Check out · Example Hotel"), "Andy") as L;
    expect(r.title).toBe("Andy check out · Example Hotel");
  });
  it("the branch hands the card the others' rows through othersRow, with no \"For …\" line", () => {
    expect(branch).toContain("othersRow(");
    expect(branch).not.toMatch(/forWho: i\.forWhom/);
  });
});

describe("4. Tonight: one look on every day", () => {
  it("the tinted box whenever the card names tonight, a landing day or not", () => {
    expect(card).not.toContain("{!landing && tonight}");
    expect(card).not.toContain("driverButton(false)");
    const box = card.slice(card.indexOf('data-card-part="tonight"'), card.indexOf('data-card-part="others"'));
    expect(box).toContain("data-tonight-box");
    expect(box).toContain("bg-[#f6f1e8]");
    expect(box).toContain("{tonight}");
    expect(box).toContain("{tonightLinks}");
  });
  it("the address under the row: every night the plan holds it (232m-4; it was a landing day's and the stay's first, 232e)", () => {
    const box = card.slice(card.indexOf('data-card-part="tonight"'), card.indexOf('data-card-part="others"'));
    expect(box).toContain("{driver && <p");
  });
});

describe("5. Spacing: one gap between rows, one larger gap between parts", () => {
  it("every row has the same space above and below its words, and one line is 44 pt to tap", () => {
    const pad = (H as Record<string, unknown>).ROW_PAD as number;
    expect(pad).toBeGreaterThan(0);
    expect(19.25 + 2 * pad).toBeGreaterThanOrEqual(44);
    // (Batch 236 D: a line under way with its directions under it: its words, then the link's own 44 pt)
    expect(row).toContain("paddingTop: ROW_PAD, paddingBottom: l.directions ? 0 : ROW_PAD, minHeight: l.directions ? 44 : undefined");
    // (no 44 pt floor on the line's own button: only the link under a line under way has its 44 pt)
    const button = row.slice(row.indexOf("<button"), row.indexOf("</button>"));
    expect(button).not.toContain("min-h-[44px]");
    expect(row.split("min-h-[44px]").length - 1).toBe(1);
    // (the time and the words on one line height, so a timed row is no taller than an untimed one)
    expect(row).toMatch(/w-\[4\.75rem\][^"]*leading-snug/);
  });
  it("Ken, Mon Dec 21 9:00 PM: \"Next for you: Tue, Dec 22 · …\" on two lines keeps the row's space, so the gap to Tonight holds", () => {
    // (a 44 pt floor centred two lines with 2 pt above and below them: the part gap fell from 32 to 24 in the picture)
    for (const attr of ["data-next-later", "data-others-row"]) {
      const tag = card.slice(card.lastIndexOf("<button", card.indexOf(attr)), card.indexOf(">", card.indexOf(attr)) + 200);
      expect(tag).toContain("style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD }}");
      expect(tag.slice(0, tag.indexOf("}}>") + 3)).not.toContain("min-h-[44px]");
    }
    // (the own part ends ROW_PAD under its last words; Batch 232i: tomorrow's group is at the card's foot, not in it)
    expect(card).toContain("const ownBelow = ROW_PAD;");
  });
  it("the gap between parts is larger than the gap between rows, and the same between every two parts", () => {
    const pad = (H as Record<string, unknown>).ROW_PAD as number;
    const gap = (H as Record<string, unknown>).PART_GAP as number;
    // (Batch 236 C; Ken, Dec 21 2026: "A lot of extra space". The gap between parts is 24 pt, a point under the space between
    // two rows' words (25): every part is marked by its own heading, its box or its rule, so space alone no longer has to
    // tell them apart. It was 32)
    expect(gap).toBe(24);
    expect(gap).toBeGreaterThanOrEqual(2 * pad - 1);
    // the margin above a part: the part gap less what the part before leaves under its last words and what this part
    // has above its first
    expect(fn("partMargin")?.(pad, 0)).toBe(gap - pad);
    expect(fn("partMargin")?.(pad, 11)).toBe(gap - pad - 11);
    // (and never below nothing: at 24 pt, a part with 12 pt of its own above sits right under the one before)
    expect(fn("partMargin")?.(pad, 12)).toBe(0);
    expect(fn("partMargin")?.(0, 0)).toBe(gap);
    expect(fn("partMargin")?.(40, 0)).toBe(0);
  });
});
