/**
 * Batch 232p: Home's weather on a day that moves goes by the clock. The lead, Sun Dec 20 2026: at 9:53 PM, two hours
 * after Ken's flight left Ho Chi Minh City, Home's line still gave that city's weather above Hanoi's ("Next goes by the
 * clock (CLAUDE.md §6), and so does this"). Once the journey that leaves the morning's town has left, by the plan's own
 * time for it, the line gives the weather only where the person is going. Before that, both, as now. A day trip's second
 * place is unchanged. With no time for leaving, both stay.
 * Home's line (components/TodayWeather) drawn from this phone's kept forecast, as on Home's first drawing; the moment of
 * leaving from the plan's own lines (lib/guideDisplay leavesMorningTownAt), on Ken's Dec 20 and Everyone's Dec 26 as the
 * plan has them. B232P_SRC points the test at another copy (the build before this batch, to see it fail there).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createElement } from "../../frontend/node_modules/react/index.js";
import { renderToStaticMarkup } from "../../frontend/node_modules/react-dom/server.js";

const SRC = process.env.B232P_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
(globalThis as any).window = { addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true };
(globalThis as any).document = { addEventListener() {}, removeEventListener() {}, visibilityState: "visible" };

const TW: any = await import(`${SRC}/components/TodayWeather.tsx`);
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);
const H: any = await import(`${SRC}/lib/homeFirst.ts`);

const VN = "Asia/Ho_Chi_Minh";
const TRIP = "trip-dec";
const DEC20 = "2026-12-20";
// Ken's Dec 20 as the server sends it: tonight in Hanoi, the morning in Ho Chi Minh City
const moving = { lo: 61, hi: 70, rain: 20, inches: 0.02, code: 3, at: new Date().toISOString(), v: 2, place: "Hanoi Solis Hotel", atHotel: true, town: "Hanoi",
  also: { place: "Ho Chi Minh City", when: "morning", lo: 76, hi: 91, rain: 10, inches: 0, code: 1 } };
const dayTrip = { ...moving, also: { ...moving.also, place: "Ninh Binh", when: "day" } };
const keep = (f: unknown) => store.set("wander:forecast", JSON.stringify({ [`trip:${TRIP}|${DEC20}`]: f }));
const draw = (o: Record<string, unknown> = {}) => renderToStaticMarkup(createElement(TW.default, { tripId: TRIP, date: DEC20, japanToday: DEC20, zone: VN, ...o }))
  .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
// 7:00 PM in Ho Chi Minh City on Dec 20, the plan's time for VN 258 (12:00 UTC)
const VN258 = Date.parse("2026-12-20T12:00:00Z");

let n = 0;
const line = (date: string, time: string | null, kind: string, title: string, forWhom: string | null): any =>
  ({ id: `w${n++}`, kind, title, detail: null, time, endTime: null, timeZone: VN, forWhom, source: "Larisa's plan", sortOrder: n, date: `${date}T00:00:00.000Z` });
const KL = "Ken & Larisa";
const plan = [
  line(DEC20, "12:00", "checkout", "Check out · Hôtel des Arts Saigon", KL),
  line(DEC20, "15:30", "tour", "Collect luggage at hotel", KL),
  line(DEC20, "16:00", "travel", "GrabCar to airport", KL),
  line(DEC20, "19:00", "flight", "VN 258 · Ho Chi Minh City (SGN), Terminal 3 → Hanoi Noi Bai (HAN), Terminal 1", KL),
  line(DEC20, "22:25", "flight", "Land at Hanoi Noi Bai (HAN)", "Pat, Sam & Lee"),
  line(DEC20, null, "checkin", "Check in · Hanoi Solis Hotel", KL),
  line("2026-12-26", null, "checkout", "Check out · Sofitel Legend Metropole Hanoi", "Everyone"),
  line("2026-12-26", null, "travel", "Shuttle to Hanoi airport, 45 minutes", "Everyone"),
  line("2026-12-26", null, "travel", "Flight to Hué, 1 hour (the time can change)", "Everyone"),
];

beforeEach(() => { store.clear(); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

describe("Ken's Dec 20, Ho Chi Minh City to Hanoi on VN 258 at 7:00 PM", () => {
  it("9:53 PM, two hours after the flight left: only Hanoi's weather", () => {
    vi.setSystemTime(Date.parse("2026-12-20T14:53:00Z"));
    keep(moving);
    const words = draw({ leavesAt: VN258 });
    expect(words).toContain("Hanoi: 61‑70°F");
    expect(words).not.toContain("Ho Chi Minh City");
  });
  it("one minute after 7:00 PM: only Hanoi's", () => {
    vi.setSystemTime(VN258 + 60_000);
    keep(moving);
    expect(draw({ leavesAt: VN258 })).not.toContain("Ho Chi Minh City");
  });
  it("guard: 6:30 PM, still in the city (at the airport): both, tonight's town first as after noon", () => {
    vi.setSystemTime(Date.parse("2026-12-20T11:30:00Z"));
    keep(moving);
    const words = draw({ leavesAt: VN258 });
    expect(words.indexOf("Hanoi: 61‑70°F")).toBeGreaterThanOrEqual(0);
    expect(words.indexOf("Ho Chi Minh City: 76‑91°F")).toBeGreaterThan(words.indexOf("Hanoi"));
  });
  it("guard: 9:00 AM, both, the morning's town first", () => {
    vi.setSystemTime(Date.parse("2026-12-20T02:00:00Z"));
    keep(moving);
    const words = draw({ leavesAt: VN258 });
    expect(words.indexOf("Ho Chi Minh City: 76‑91°F")).toBeLessThan(words.indexOf("Hanoi: 61‑70°F"));
  });
  it("guard: no time for leaving: both stay, at 9:53 PM too", () => {
    vi.setSystemTime(Date.parse("2026-12-20T14:53:00Z"));
    keep(moving);
    expect(draw({ leavesAt: null })).toContain("Ho Chi Minh City: 76‑91°F");
  });
  it("guard: a day trip's second place is unchanged at 9:53 PM", () => {
    vi.setSystemTime(Date.parse("2026-12-20T14:53:00Z"));
    keep(dayTrip);
    expect(draw({ leavesAt: VN258 })).toContain("Ninh Binh: 76‑91°F");
  });
});

describe("the new Home's card (lib/homeFirst bandWeather): the same rule", () => {
  const f = { lo: 54, hi: 63, rain: 20, inches: 0, town: "Hanoi", also: { place: "Ho Chi Minh City", when: "morning", lo: 79, hi: 93, rain: 55, inches: 0.1 } };
  it("his flight gone: Hanoi alone", () => {
    const lines = H.bandWeather(f, { left: true, noonPassed: true });
    expect(lines).toHaveLength(1);
    expect(lines[0]).toMatch(/^Hanoi: 54–63°F/);
  });
  it("guard: before it leaves, both, Ho Chi Minh City first", () => {
    expect(H.bandWeather(f, { left: false, noonPassed: true }).map((l: string) => l.split(":")[0])).toEqual(["Ho Chi Minh City", "Hanoi"]);
  });
  it("guard: no time for leaving: both", () => {
    expect(H.bandWeather(f, { left: null, noonPassed: true })).toHaveLength(2);
  });
});

describe("the moment of leaving, from the plan's own lines", () => {
  it("Ken's Dec 20: the flight at 7:00 PM leaves; the GrabCar to the airport at 4:00 PM is still in the city", () => {
    expect(G.leavesMorningTownAt(plan, "Ken", DEC20, VN)).toBe(VN258);
  });
  it("Dec 26 (Hanoi to Hué): the plan gives the flight no time, so nothing is known", () => {
    expect(G.leavesMorningTownAt(plan, "Ken", "2026-12-26", VN)).toBeNull();
  });
  it("a person with no journey that day: nothing", () => {
    expect(G.leavesMorningTownAt(plan, "Pat", DEC20, VN)).toBeNull();
  });
});
