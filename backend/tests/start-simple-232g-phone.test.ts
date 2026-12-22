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
    // (Batch 236 round three, the lead's ruling after reader 236-b 5: under "Nothing on the plan for you today." the same row reads "See everyone's day ›")
    expect(card).toContain("title: seeAllWords(seeAll.words, next)");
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
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    expect(at('data-card-part="tonight"')).toBeLessThan(at("{!tomorrowFirst && othersPart}"));
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: tomorrow at other hours is a part of its own, in the form of tomorrow's lines)
    // (Batch 236 round four, the lead's ruling after reader 236-c 8: Tomorrow before the others)
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow)
    expect(at("{!tomorrowFirst && othersPart}")).toBeLessThan(at("data-tomorrow-first"));
    expect(card).not.toContain('data-card-part="links"');
  });
  it("the others' count row (three or more) sits in the others' place, under no label", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 8: the others' part is the card's last before its foot)
    const others = card.slice(at('data-card-part="others"'), at("{fresh}"));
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
    const box = card.slice(card.indexOf('data-card-part="tonight"'), card.indexOf("{!tomorrowFirst && othersPart}"));
    expect(box).toContain("data-tonight-box");
    expect(box).toContain("bg-[#f6f1e8]");
    expect(box).toContain("{tonight}");
    expect(box).toContain("{tonightLinks}");
  });
  it("the address under the row: every night the plan holds it (232m-4; it was a landing day's and the stay's first, 232e)", () => {
    const box = card.slice(card.indexOf('data-card-part="tonight"'), card.indexOf("{!tomorrowFirst && othersPart}"));
    expect(box).toContain("{driver && <p");
  });
});

describe("5. Spacing: one gap between rows, one larger gap between parts", () => {
  it("every row has the same space above and below its words, and is 44 pt or more to tap", () => {
    const pad = (H as Record<string, unknown>).ROW_PAD as number;
    expect(pad).toBeGreaterThan(0);
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: about 11 pt above and below the words, and a 44 pt floor, the words centred in it)
    expect(pad).toBe(11);
    expect((H as Record<string, unknown>).ROW_MIN).toBe(44);
    // (Batch 236 round three, the lead's ruling after reader 236-b 4: room under the address line for "Directions ↗" at its end)
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: the row keeps its 11 pt; directions take room at its right)
    expect(row).toContain("paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN, ...(l.directions ? { paddingRight: DIR_ROOM } : {})");
    // (the floor is ROW_MIN in the row's style; the directions under a line under way are the card's small button)
    const button = row.slice(row.indexOf("<button"), row.indexOf("</button>"));
    expect(button).not.toContain("min-h-[44px]");
    // (Batch 236 round four, the lead's ruling after reader 236-c 3: the directions' compact outline, the card's small button's look in 32 pt)
    expect(row).toContain("DIR_OUTLINE");
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: the time on its own small line above the words, the words in their own size)
    expect(row).toMatch(/text-xs leading-4 text-\[#6b5d4a\] tabular-nums" data-line-time/);
    expect(row).toMatch(/<span className="block text-sm text-\[#3a3128\] leading-snug">/);
  });
  it("Ken, Mon Dec 21 9:00 PM: \"Next for you: Tue, Dec 22 · …\" on two lines keeps the row's space, so the gap to Tonight holds", () => {
    // (a 44 pt floor centred two lines with 2 pt above and below them: the part gap fell from 32 to 24 in the picture)
    for (const attr of ["data-next-later", "data-others-row"]) {
      const tag = card.slice(card.lastIndexOf("<button", card.indexOf(attr)), card.indexOf(">", card.indexOf(attr)) + 200);
      // (Batch 236 round two, the lead's ruling after reader 236-A 1: ROW_PAD above and below the words, two lines or one, and a 44 pt floor under that)
      expect(tag).toContain("style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN }}");
      expect(tag.slice(0, tag.indexOf("}}>") + 3)).not.toContain("min-h-[44px]");
    }
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: the own part ends with its one-line last row, ONE_LINE_PAD under its words; Batch 232i: tomorrow's group is
    // at the card's foot, not in it)
    // (Batch 236 round five, the lead after reader 236-d: the own list ends with its own hairline when a part follows it, and the part above takes the one section step)
    expect(card).toContain("const ownClosed = !!tonight || tomorrowShown || !!deadlinesSoon || othersShown;");
  });
  it("rows are parted by a hairline; parts by 22 pt and their own heading or box, the same between every two parts", () => {
    const pad = (H as Record<string, unknown>).ROW_PAD as number;
    const gap = (H as Record<string, unknown>).PART_GAP as number;
    // (Batch 236 round two, the lead's ruling after reader 236-A 1 and 13. Ken, Dec 21 2026: "A lot of extra space". The rule in force: rows of a list are parted by a hairline;
    // parts are 22 pt apart and marked by their own heading, box or rule, so no band of 24 pt or more holds nothing. It was
    // 32, then 24)
    expect(gap).toBe(22);
    expect(first).toContain('const DIVIDED = "[&>li+li]:border-t [&>li+li]:border-[#efe9df]";');
    expect(src("lib/homeFirst.ts")).toContain("Rows\n * of a list are parted by a hairline");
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
