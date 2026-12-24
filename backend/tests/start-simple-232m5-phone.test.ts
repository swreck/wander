/**
 * Batch 232m-5: the new Home's card, what the seventh reader and the lead found (behind the start-simple switch;
 * lib/borders, lib/homeFirst, components/BorderPapers, components/HomeFirst, components/TripGlance):
 * 1. The border day with nothing kept. Larisa, Wed Dec 30, in the immigration line at Siem Reap, asked where she is
 *    staying and when she leaves. On a day the person crosses a border, with no paper kept for it and at least one answer
 *    from the plan for the desk, today's card carries one row, "Entering Cambodia today · If the officer asks ›", opening
 *    those answers alone. Inside the border's landing window (production's: two hours before the landing to three after;
 *    with no time known, noon that day to 3 AM the next) that row, and the kept-papers row with a paper kept, is the
 *    card's first row. Ken (Dec 13 2026): "the arrival at a desk in front of a person who's going to ask certain
 *    questions… make sure that all of the information is available at a tap".
 * 2. The rain caveat is its city's: each city's weather line a block with a hanging indent.
 * 3. One row to the rest of today: "and N more today ›" replaces "Later today · … ›" and "and N more ›".
 * 4. Tomorrow's count: the row opens tomorrow's page, so its "and N more" reads "and N more ›" in the rows' style.
 * Hotels, lines and flights are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const H = await import("../../frontend/src/lib/homeFirst.ts");
const B: any = await import("../../frontend/src/lib/borders.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
const papers = src("components/BorderPapers.tsx");
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const offCard = glance.slice(glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
const today = papers.slice(papers.indexOf("export function BorderPapersToday"), papers.indexOf("function DeskSheet"));
const deskSheet = papers.slice(papers.indexOf("function DeskSheet"), papers.indexOf("export function NearBorderPapers"));

describe("1. Larisa, Wed Dec 30, at the desk in Siem Reap with nothing kept: one row, the answers one tap away", () => {
  // (Wander holds no flight for that crossing: the border is her first day in Cambodia, no landing time)
  const dec30 = { country: "Cambodia", airport: null, lands: null, zone: "Asia/Phnom_Penh", date: "2026-12-30" };
  it("the words: \"Entering Cambodia today · If the officer asks ›\", the country from the border", () => {
    expect(B.deskRowWords?.("Cambodia")).toBe("Entering Cambodia today · If the officer asks ›");
    expect(B.deskRowWords?.("Vietnam")).toBe("Entering Vietnam today · If the officer asks ›");
  });
  it("production's landing window with no clock time: noon Dec 30 to 3 AM Dec 31 on Cambodia's clock", () => {
    const at = (iso: string) => B.inLandingWindow?.(dec30, new Date(iso));
    expect(at("2026-12-30T02:00:00Z")).toBe(false); // 9:00 AM
    expect(at("2026-12-30T04:59:00Z")).toBe(false); // 11:59 AM
    expect(at("2026-12-30T05:00:00Z")).toBe(true); // noon
    expect(at("2026-12-30T06:00:00Z")).toBe(true); // 1:00 PM
    expect(at("2026-12-30T19:59:00Z")).toBe(true); // 2:59 AM Dec 31
    expect(at("2026-12-30T20:00:00Z")).toBe(false); // 3:00 AM Dec 31
  });
  it("with a landing time: two hours before it to three after, as production's papers card", () => {
    const lands = new Date("2026-12-23T16:05:00Z");
    const b = { country: "Vietnam", airport: "Example Airport (EXA)", lands, zone: "Asia/Ho_Chi_Minh", date: "2026-12-23" };
    expect(B.inLandingWindow?.(b, new Date("2026-12-23T14:04:00Z"))).toBe(false);
    expect(B.inLandingWindow?.(b, new Date("2026-12-23T14:05:00Z"))).toBe(true);
    expect(B.inLandingWindow?.(b, new Date("2026-12-23T19:04:00Z"))).toBe(true);
    expect(B.inLandingWindow?.(b, new Date("2026-12-23T19:05:00Z"))).toBe(false);
  });
  it("the row only on that border's day, only with nothing kept and an answer from the plan; with a paper kept, the papers row as before", () => {
    expect(today).toContain("const border = borders.find((b) => b.date === date) || null;");
    expect(today).toContain("const desk = !!border && !!copies && copies.length === 0 && answers.length > 0;");
    expect(today).toContain("{deskRowWords(border!.country)}</button>");
    expect(today).toContain("{GUIDE_TITLE} ›</button>");
    expect(today.indexOf("data-desk-today")).toBeGreaterThan(-1);
  });
  it("it opens the answers production's \"If the officer asks\" opens, and nothing that asks for a paper", () => {
    expect(today).toContain("{open && desk && <DeskSheet border={border!} answers={answers} onClose={() => setOpen(false)} />}");
    expect(deskSheet).toContain("<OfficerCard answers={answers} />");
    expect(deskSheet).not.toMatch(/KeepForBorder|VisaPictures|PaperLine|Add a photo|Paste/);
    expect(deskSheet).toContain("useBackToClose(true, onClose);");
  });
  it("inside the window it is the card's first row, above a deadline and \"Next for you\"; outside it, above \"See all of today ›\"", () => {
    expect(today).toContain("const first = !!row && inLandingWindow(border!);");
    expect(branch).toContain("papers={border.first || ridesDone ? null : border.row}" /* Batch 245 C: and not once every ride of the day has ended */);
    expect(branch).toContain("papersFirst={border.first && !ridesDone ? border.row : null}" /* Batch 245 C: and not once every ride of the day has ended */);
    const top = card.indexOf('{papersFirst && <div data-card-part="papers-first">{papersFirst}</div>}');
    expect(top).toBeGreaterThan(card.indexOf("{band("));
    expect(top).toBeLessThan(card.indexOf('data-card-part="deadlines-today"'));
    expect(top).toBeLessThan(card.indexOf('data-card-part="own"'));
    // (232m-9: directly above it, among her lines; it was after it)
    expect(card.lastIndexOf("{papersRow}")).toBeGreaterThan(card.indexOf("{papersFirst && "));
    expect(card.lastIndexOf("{papersRow}")).toBeLessThan(card.lastIndexOf("data-see-all-today"));
  });
  it("the switch-off Home's papers card is as it was", () => {
    expect(offCard).toContain('<BorderPapers tripId={tripId} data={data} me={me} tz={data.trip.timeZone || "Asia/Tokyo"} className="mt-2" simple={simple} />');
    expect(papers).toContain('{n === 0 && answers.length > 0 && <button onClick={() => setOpen("answers")} className="min-h-[44px] mt-1 text-[15px] text-[#3a3128] underline underline-offset-2" data-officer-open>If the officer asks ›</button>}');
  });
});

describe("2. Ken at his gate, Dec 20 6:00 PM: the rain caveat sits under its own city", () => {
  const cw = first.slice(first.indexOf("function CardWeather"), first.indexOf("/** A line of today's card"));
  it("each city's line is a block; what wraps starts at the band's own edge", () => {
    // (Batch 236 round three, the lead's ruling after reader 236-b 2: the hanging indent put the wrapped caveat 15 pt in from every other edge on the screen; a wrapped band
    // line starts at the same 33 pt edge as every other)
    expect(cw).toContain('<span key={l} className="block" data-weather-line>');
    expect(first).not.toContain("WEATHER_HANG");
  });
  it("the words unchanged, the caveat's still together on one line", () => {
    // (Batch 236 round four, the lead's ruling after reader 236-c 9: no forecast note on the band)
    expect(cw).not.toContain("{c.trim()}");
    const lines = H.bandWeather({ lo: 60, hi: 70, rain: 55, town: "Example North",
      also: { place: "Example South", when: "morning", lo: 75, hi: 91, rain: 49, models: "dry" } } as never, { left: false, noonPassed: true });
    // (Batch 236 round three, the lead's ruling after reader 236-b 2: Wander's caveat in plain words, a sentence of its own)
    // (Batch 236 round four, the lead's ruling after reader 236-c 9: no note; each city's numbers alone)
    expect(lines).toEqual(["Example South: 75–91°F · rain 49%", "Example North: 60–70°F · rain 55%"]);
  });
});

describe("3. Ken, Sat Dec 26 9:00 AM: one row to the rest of today", () => {
  type L = { key: string; time: string | null; title: string; place: string | null; mine: boolean };
  const line = (key: string, time: string | null = null, mine = true): L => ({ key, time, title: key, place: null, mine });
  const seven = ["out", "shuttle", "fly", "fit", "ride", "walk", "dinner"].map((k) => line(k));
  it("the words: \"and N more today ›\", N every own line left today that is not listed", () => {
    expect(fn("moreTodayWords")?.(1)).toBe("and 1 more today ›");
    expect(fn("moreTodayWords")?.(2)).toBe("and 2 more today ›");
    const r = fn("ownLinesToday")?.(seven, 7) as { lines: L[]; rest: { first: L; n: number } | null };
    expect(r.lines.map((l) => l.key)).toEqual(["out", "shuttle", "fly", "fit", "ride"]);
    expect(r.rest).toEqual({ first: seven[5], n: 2 });
  });
  it("the next timed line among the five: the count is every one not listed, the first of them where it opens", () => {
    const r = fn("ownLinesToday")?.([...seven.slice(0, 6), line("t", "7:00 PM")], 7) as { lines: L[]; rest: { first: L; n: number } | null };
    expect(r.lines.map((l) => l.key)).toEqual(["out", "shuttle", "fly", "fit", "t"]);
    expect(r.rest?.first.key).toBe("ride");
    expect(r.rest?.n).toBe(2);
  });
  it("others' lines never counted; five or fewer of his: no row", () => {
    const r = fn("ownLinesToday")?.([line("x", "8:00 AM", false), ...seven.slice(0, 5)], 5) as { rest: unknown };
    expect(r.rest).toBeNull();
  });
  it("the card draws one row, in the rows' colour and size, 44 pt to tap (LineRow), opening the day page at the first of them", () => {
    // (Batch 232m-7: the row is one arm of the end-of-lines row, "See all of today ›" the other when every line is listed)
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: the list's last row; no time column, so no 'timed')
    expect(card).toContain('? <li data-more-today><LineRow l={{ key: "more-today", time: null, title: moreToday.words, place: null, mine: true }} open={moreToday.open} /></li>');
    expect(card).toMatch(/\{moreToday\s*\n\s*\? <li data-more-today>/);
    expect(branch).toContain("moreToday={nextLines.rest ? { words: moreTodayWords(nextLines.rest.n), open: () => openToday(nextLines.rest!.first) } : null}");
  });
  it("\"Later today · … ›\" and the \"and N more ›\" under it are gone", () => {
    expect(card).not.toMatch(/data-later-today|data-later-more|laterToday/);
    expect(branch).not.toMatch(/laterToday/);
    expect(fn("laterTodayWords")).toBeUndefined();
    expect(fn("laterTodayMore")).toBeUndefined();
  });
});

describe("4. Tomorrow's count, under \"See all of today ›\": the row opens tomorrow's page, so it reads \"and N more ›\"", () => {
  // (Batch 236 round three, the lead's ruling after reader 236-b 9: tomorrow's first line and "and N more ›" are rows of the card's one form for Tomorrow, each opening
  // tomorrow's page; 8: "and N more ›" at the card's edge, as "See all of today ›")
  const row = branch.slice(branch.indexOf("const tomorrowFirst = tomorrow <= last ? (() => {"), branch.indexOf("const backroadsLine"));
  const part = first.slice(first.indexOf("data-tomorrow-first"), first.indexOf("{fresh}"));
  it("the line and its count each open tomorrow's page", () => {
      expect(row).toContain("open: () => openDay(tomorrow)");
      expect(part).toContain("<li><LineRow l={tomorrow.line} open={tomorrow.open} /></li>");
      expect(part).toContain("open={tomorrow.open} /></li>}");
    });
    it("its count in the rows' colour and size with a chevron, as \"and N more today ›\"", () => {
      expect(part).toContain("{tomorrow.more > 0 && <li data-tomorrow-more><LineRow l={{ key: \"tomorrow-more\", time: null, title: `and ${tomorrow.more} more ›`, place: null, mine: true }}");
      expect(part).not.toContain('<span className="text-xs text-[#6b5d4a]"> and {more} more</span>');
    });
  it("the switch-off card's own row is as it was", () => {
    expect(offCard).toContain('<span className="text-xs text-[#6b5d4a]"> and {more} more</span>');
  });
});
