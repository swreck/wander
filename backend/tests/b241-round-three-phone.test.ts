/**
 * BATCH 241 ROUND THREE (the lead, Tue Dec 22 2026, from three fresh readers of the paid walk of 96f45b5). Written before
 * the code, and run failing on 22e5605. Invented people and places only.
 *
 * 1. Home the day before a person's first flight: "You leave tomorrow" over the city read as leaving it. Over the city's
 *    band it reads "You leave tomorrow for".
 * 2. A landing's under-line never says the row's own time again ("11:05 PM … You land at …" over "Due to land at 11:05 PM").
 * 3. Scout's small bar draws no "↩ Back" on a screen whose own Back goes to the same place (Budget had two, both to Home).
 * 4. Scout opened on a later day than its newest exchange opens on today: a "Today" mark, the opening words and the
 *    suggested questions, the older exchange above. The same day, as before. Japan as before.
 * 5. Two Maps buttons that search for the same words: "Maps will search for …" once, under the last of them.
 * 6. Home's row for a plan someone added carries the day page's own "Added by …".
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const mod = async (p: string): Promise<any> => import(`${SRC}/${p}`);

describe("1. the day before the first flight: \"You leave tomorrow for\" over the city", () => {
  it("the heading's words", async () => {
    const hf = await mod("lib/homeFirst.ts");
    expect(typeof hf.leaveHeading).toBe("function");
    expect(hf.leaveHeading(1, false, true)).toBe("You leave tomorrow for");
    expect(hf.leaveHeading(3, true, true)).toBe("They leave in 3 days for");
    // (no city under it: as before)
    expect(hf.leaveHeading(1, false, false)).toBe("You leave tomorrow");
    expect(hf.leaveHeading(4, false, false)).toBe("You leave in 4 days");
  });
  it("Home says it with \"for\" only when the city's band is drawn under it", () => {
    const c = read("components/TripGlance.tsx");
    expect(c).toContain("leaveHeading(n, followingNow(), banded)");
    expect(c).not.toContain('(n === 1 ? `${followingNow() ? "They" : "You"} leave tomorrow` : `${followingNow() ? "They" : "You"} leave in ${n} days`)');
  });
});

describe("2. a landing's under-line never repeats the row's time", () => {
  const gd = () => mod("lib/guideDisplay.ts");
  const HERE = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const item = (o: Record<string, unknown>): any => ({
    id: `i-${Math.random()}`, date: null, time: null, endTime: null, timeZone: null, kind: "plan", title: "A line", detail: null, forWhom: null,
    place: null, confirmation: null, link: null, source: "the plan", sortOrder: 0, ...o,
  });
  const landingIn = (zone: string) => item({ kind: "flight", date: "2026-12-23T00:00:00.000Z", time: "23:05", timeZone: zone, title: "Land at Example Capital (EXA) · XX 897", forWhom: "Pat" });
  it("on the phone's own clock, before the landing: no under-line at all", async () => {
    const { landingStatus, zonedMoment } = await gd();
    const l = landingIn(HERE);
    const before = new Date(zonedMoment("2026-12-23", 20 * 60, HERE).getTime());
    expect(landingStatus(l, [l], HERE, before)).toBeNull();
  });
  it("in the air or past it, on the phone's own clock: the words that add something, never the time again", async () => {
    const { landingStatus, zonedMoment } = await gd();
    const l = landingIn(HERE);
    const takeoff = item({ kind: "flight", date: "2026-12-23T00:00:00.000Z", time: "19:00", timeZone: HERE, title: "Flight · Example South → Example Capital", detail: "Lands at Example Capital (EXA)", forWhom: "Pat" });
    const inAir = landingStatus(l, [l, takeoff], HERE, new Date(zonedMoment("2026-12-23", 21 * 60, HERE).getTime()));
    expect(inAir).toBe("Should be in the air now, by the schedule");
    const past = landingStatus(l, [l, takeoff], HERE, new Date(zonedMoment("2026-12-23", 23 * 60 + 30, HERE).getTime()));
    expect(past).toBe("A delay wouldn't show here");
    for (const s of [inAir, past]) expect(s).not.toMatch(/11:05/);
  });
  it("a phone on another clock still reads the landing on the trip's clock and its own: a different time, kept", async () => {
    const { landingStatus, zonedMoment } = await gd();
    const clockIn = (z: string) => new Date().toLocaleString("en-US", { timeZone: z, hour: "numeric", minute: "2-digit", day: "numeric" });
    const other = ["Asia/Ho_Chi_Minh", "America/Los_Angeles"].find((z) => clockIn(z) !== clockIn(HERE))!;
    const l = landingIn(other);
    const s = landingStatus(l, [l], other, new Date(zonedMoment("2026-12-23", 20 * 60, other).getTime()));
    expect(s).toMatch(/^Due to land at 11:05 PM .+your time\)$/);
  });
});

describe("3. Scout's bar draws no \"↩ Back\" where the screen's own Back goes to the same place", () => {
  it("which screens", async () => {
    const b = await mod("lib/backTo.ts");
    expect(typeof b.ownBackGoesThere).toBe("function");
    // (a screen whose own "‹ Back" steps back one, as the bar's does: always the same place)
    for (const here of ["/money", "/history", "/notes", "/people", "/settings", "/guide", "/profile", "/story", "/day/2026-12-22", "/city/abc", "/checklist/s1/Packing"]) {
      expect(b.ownBackGoesThere(here, "/"), here).toBe(true);
      expect(b.ownBackGoesThere(here, "/day/2026-12-22"), here).toBe(true);
    }
    // (Weather and the whole trip: their "‹ Home" always goes Home, so the bar's Back is dropped only when it goes Home too)
    expect(b.ownBackGoesThere("/weather", "/")).toBe(true);
    expect(b.ownBackGoesThere("/whole-trip", "/")).toBe(true);
    expect(b.ownBackGoesThere("/weather", "/day/2026-12-22")).toBe(false);
    // (Home has no Back of its own)
    expect(b.ownBackGoesThere("/", "/money")).toBe(false);
  });
  it("the bar asks it, on the plan trip only (Japan's bar as before)", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("{returnTo && !(isPlanTrip() && ownBackGoesThere(location.pathname, pathAt.current[historyIdx() - 1])) && (");
  });
});

describe("4. Scout opened on a later day opens on today", () => {
  const at = (iso: string) => new Date(iso);
  it("when its newest exchange is from an earlier day", async () => {
    const m = await mod("lib/scoutDayMarks.ts");
    expect(typeof m.startsAfresh).toBe("function");
    const now = at("2026-12-24T19:00:00");
    const tue = [{ at: "2026-12-22T18:00:00" }, { at: "2026-12-22T18:00:20" }];
    expect(m.startsAfresh(tue, now)).toBe(true);
    // (the same day: as now)
    expect(m.startsAfresh([...tue, { at: "2026-12-24T08:00:00" }], now)).toBe(false);
    // (nothing said, or the newest with no time: as now)
    expect(m.startsAfresh([], now)).toBe(false);
    expect(m.startsAfresh([...tue, {}], now)).toBe(false);
  });
  it("the panel draws today's mark, the opening words and the questions under the older exchange, and opens on it; plan trip only", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("const freshDay = isPlanTrip() && !sending && startsAfresh(messages);");
    expect(c).toContain("data-scout-today");
    // (the opening words and questions are the same block the empty conversation shows)
    expect(c).toContain("{messages.length === 0 && welcome}");
    // (round four: with the earlier days folded no height is kept, and a returning person's opening is welcomeBack)
    expect(c).toContain('{freshDay && <div data-scout-today style={hidden ? undefined : { minHeight: Math.max(0, logH - 12) }}><p data-day-mark data-today-mark className="sticky -top-3 z-[1] bg-[#faf8f5] py-1 text-center text-[12px] font-medium text-[#7a6b55]">Today</p>{welcomeBack}</div>}');
    // (Scout's first word sits in that block on such a day, never again below it)
    expect(c).toContain("{messages.length > 0 && !sending && !freshDay && helloBlock}");
    // (opened: today's mark at the top of the view)
    expect(c).toContain('const todayBlock = box.querySelector<HTMLElement>("[data-scout-today]");');
  });
});

describe("5. two Maps buttons that search for the same words: the caption once", () => {
  it("under the last of them", async () => {
    const d = await mod("lib/directionLabels.ts");
    expect(typeof d.searchSaidHere).toBe("function");
    const same = [{ search: "Train Street, Hanoi" }, { search: "Train Street, Hanoi" }];
    expect([0, 1].map((k) => d.searchSaidHere(same, k))).toEqual([false, true]);
    const two = [{ search: "Cafe A" }, { search: "Cafe B" }];
    expect([0, 1].map((k) => d.searchSaidHere(two, k))).toEqual([true, true]);
    expect(d.searchSaidHere([{}, { search: "Cafe B" }], 0)).toBe(false);
  });
  it("Scout's answer asks it on the plan trip (Japan's answers as before)", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("{w.search && (!isPlanTrip() || searchSaidHere(msg.routes!, k)) && <p");
  });
});

describe("6. Home's row for a plan someone added: the day page's own \"Added by …\"", () => {
  it("the words, one helper for both screens", async () => {
    const a = await mod("lib/addedBy.ts");
    expect(a.addedByWords({ addedBy: "Pat" }, "Sam", "Lee")).toBe("Added by Pat");
    expect(a.addedByWords({ addedBy: "Sam" }, "Sam", "Lee")).toBe("Added by you");
    expect(a.addedByWords({ addedBy: "Pat", fromGuideIdea: true }, "Sam", "Lee")).toBe("Put on this day by Pat · one of Lee's ideas");
    expect(a.addedByWords({ addedBy: "Pat", _pending: true }, "Sam", "Lee")).toBe("Saved on this phone — waiting for signal");
    const day = read("pages/DayPage.tsx");
    expect(day).toContain('{addedByWords(c, me, owner || "Larisa")}');
  });
  it("Home's row carries it, small, under its words, on the plan trip", () => {
    const g = read("components/TripGlance.tsx");
    expect(g).toContain('added: isPlanTrip(tripId) ? addedByWords(r.choice, me, owner || "Larisa") : null');
    const h = read("components/HomeFirst.tsx");
    expect(h).toContain("{l.added && <span className=\"block text-xs leading-4 text-[#6b5d4a] mt-0.5\" data-line-added>{l.added}</span>}");
  });
});
