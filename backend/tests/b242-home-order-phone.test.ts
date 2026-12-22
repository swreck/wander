/**
 * BATCH 242 Part A on the phone (the lead's brief, Wed Dec 23 2026; CLAUDE.md section 6, "Next goes by the clock"). A
 * fresh reader on Dec 22 saw one traveler's Home at 10:30 AM read, top to bottom: his own 3:00 PM coffee, Tonight,
 * "Tomorrow · 5:30 PM · was 5:00 PM · Foodie tour", and only then "The others today · 4:00 PM · Cooking class". He read
 * tomorrow, then back to this afternoon.
 * The measure, written before the look: nothing of tomorrow stands above anything still ahead today. Every line under
 * "The others today" is still ahead or under way (lib/homeFirst othersOver takes out the ones that are over), so
 * Tomorrow always comes after them, a moved time included.
 * The cause: Batch 241 E2 (components/HomeFirst tomorrowFirst) drew Tomorrow above the others' plans whenever tomorrow
 * held a moved time, at any hour.
 * Home's card (components/HomeFirst FirstCard) is drawn here as the phone draws it. B242_SRC points the test at another
 * copy (the build before this batch, to see it fail there). Names are made up.
 */
import { describe, it, expect } from "vitest";
import { createElement } from "../../frontend/node_modules/react/index.js";
import { renderToStaticMarkup } from "../../frontend/node_modules/react-dom/server.js";

const SRC = process.env.B242_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
(globalThis as any).window ??= { addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) };
(globalThis as any).document ??= { addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };

const HF: any = await import(`${SRC}/components/HomeFirst.tsx`);

const VN = "Asia/Ho_Chi_Minh";
const noop = () => {};
// Pat's Wed Dec 22 at 10:30 AM: Pat's own 3:00 PM coffee, Tonight's hotel, the others' 4:00 PM class, and tomorrow's tour
// that the plan moved from 5:00 PM to 5:30 PM
const coffee = { key: "coffee", time: "3:00 PM", title: "Coffee at a cafe", place: null, mine: true };
const classLine = { key: "class", time: "4:00 PM", title: "Ren & Tove · Cooking class", place: null, mine: false };
const tour = { key: "tour", time: "5:30 PM", title: "Food tour", place: null, mine: true, was: "5:00 PM" };
const base = {
  band: () => createElement("div", { "data-band": true }, "band"),
  forecast: { tripId: "trip-b242", date: "2026-12-22", japanToday: "2026-12-22", away: false, zone: VN, leaves: null },
  next: { lines: [coffee], empty: null },
  landing: null, papers: null, openLine: noop, later: null, others: null, othersLines: null,
  tonight: createElement("p", { "data-tonight": true }, "Tonight · A Hotel"),
  driver: null, seeAll: { words: "See all of Today ›", open: noop }, fresh: null,
};
const draw = (o: Record<string, unknown>) => renderToStaticMarkup(createElement(HF.FirstCard, { ...base, ...o }));
/** the card's parts, top to bottom, by their data-card-part names */
const parts = (html: string) => [...html.matchAll(/data-card-part="([a-z-]+)"/g)].map((m) => m[1]);
/** the class of the list inside a part (the hairline under a list another part follows) */
const listClassIn = (html: string, part: string) => {
  const at = html.indexOf(`data-card-part="${part}"`);
  return at < 0 ? null : (/<ul class="([^"]*)"/.exec(html.slice(at)) || [])[1] ?? null;
};
const HAIRLINE = "border-b border-[#efe9df]";

describe("A1. nothing of tomorrow stands above anything still ahead today", () => {
  it("a moved time tomorrow (the card's Tomorrow row) comes after the others' lines today", () => {
    const html = draw({ othersLines: [classLine], tomorrow: { label: "Tomorrow · Wednesday, Dec 23", line: tour, more: 0, open: noop } });
    expect(parts(html)).toEqual(["own", "tonight", "others", "tomorrow"]);
    expect(html).toContain("was 5:00 PM");
  });
  it("a moved time tomorrow with no own line left today (tomorrow's lines) comes after the others' lines today", () => {
    const html = draw({ next: { lines: [], empty: "Nothing more on the plan for you today." }, othersLines: [classLine],
      tomorrowAhead: { label: "Tomorrow · Wednesday, Dec 23", lines: [tour], open: noop, more: false, openAll: noop } });
    expect(parts(html)).toEqual(["own", "tonight", "others", "tomorrow"]);
  });
  it("with three or more of the others' lines (their count row), the row comes before a moved time tomorrow", () => {
    const html = draw({ others: { words: "What the others do today (3) ›", open: noop }, tomorrow: { label: "Tomorrow · Wednesday, Dec 23", line: tour, more: 0, open: noop } });
    expect(parts(html)).toEqual(["own", "tonight", "others", "tomorrow"]);
  });
  it("the others' list then ends with its hairline (Tomorrow follows it), and Tomorrow's list ends the card", () => {
    const html = draw({ othersLines: [classLine], tomorrow: { label: "Tomorrow · Wednesday, Dec 23", line: tour, more: 0, open: noop } });
    expect(listClassIn(html, "others")).toContain(HAIRLINE);
    expect(listClassIn(html, "tomorrow")).not.toContain(HAIRLINE);
  });
});

describe("unchanged: the card's order with no moved time, and with no others", () => {
  it("tomorrow with no moved time: the others' lines, then Tomorrow (Batch 240)", () => {
    const html = draw({ othersLines: [classLine], tomorrow: { label: "Tomorrow · Wednesday, Dec 23", line: { ...tour, was: null }, more: 0, open: noop } });
    expect(parts(html)).toEqual(["own", "tonight", "others", "tomorrow"]);
  });
  it("no others today: a moved time tomorrow follows Tonight", () => {
    const html = draw({ tomorrow: { label: "Tomorrow · Wednesday, Dec 23", line: tour, more: 0, open: noop } });
    expect(parts(html)).toEqual(["own", "tonight", "tomorrow"]);
    expect(listClassIn(html, "tomorrow")).not.toContain(HAIRLINE);
  });
  it("the deadlines of the next few days still close the card after Tomorrow", () => {
    const html = draw({ othersLines: [classLine], tomorrow: { label: "Tomorrow · Wednesday, Dec 23", line: tour, more: 0, open: noop },
      deadlinesSoon: createElement("div", null, "a deadline") });
    expect(parts(html)).toEqual(["own", "tonight", "others", "tomorrow", "deadlines-soon"]);
    expect(listClassIn(html, "tomorrow")).toContain(HAIRLINE);
  });
});
