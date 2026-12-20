/**
 * Batch 232r, the 2d notes: a Ho Chi Minh City museum in Hanoi's band. The rows, as the walk copy of the plan holds them
 * (Dec 20, Ken & Larisa): breakfast at their Saigon hotel 8:00 AM, "War Remnants Museum" 10:30 AM, the post office 12:00,
 * "Collect luggage at hotel" 3:30 PM, "GrabCar to airport" 4:00 PM, the flight to Hanoi 7:00 PM, then Hanoi's hotel. The
 * plan's day is Hanoi's (the day's city); the morning is lived in Ho Chi Minh City. Cause: the band's reader
 * (lib/cityGallery) took each line's city from the plan's day. Fixed means: on a day the person moves, a line before they
 * leave the morning's town is that town's; the rest are tonight's; a line with no time stays tonight's.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect, beforeEach } from "vitest";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const P: any = await import(`${SRC}/lib/planTrip.ts`);
const G: any = await import(`${SRC}/lib/cityGallery.ts`);

const VN = "Asia/Ho_Chi_Minh";
let n = 0;
const line = (date: string, time: string | null, kind: string, title: string, forWhom = "Ken & Larisa") =>
  ({ id: `l${n++}`, date: `${date}T00:00:00.000Z`, time, endTime: null, timeZone: VN, kind, title, detail: null, forWhom, place: null, source: "the plan", sortOrder: n });
const DATA: any = {
  trip: { id: "t1", timeZone: VN, cities: [{ id: "hcm", name: "Ho Chi Minh City", country: "Vietnam" }, { id: "han", name: "Hanoi", country: "Vietnam" }] },
  days: [["2026-12-18", "hcm"], ["2026-12-19", "hcm"], ["2026-12-20", "han"], ["2026-12-21", "han"], ["2026-12-22", "han"]]
    .map(([d, c]) => ({ date: `${d}T00:00:00.000Z`, cityId: c, city: { name: c === "hcm" ? "Ho Chi Minh City" : "Hanoi" } })),
  stays: [
    { id: "s1", name: "Hôtel des Arts Saigon", cityId: "hcm", forWhom: "Ken & Larisa", checkInDate: "2026-12-18T00:00:00.000Z", checkOutDate: "2026-12-20T00:00:00.000Z" },
    { id: "s2", name: "Hanoi Solis Hotel", cityId: "han", forWhom: "Ken & Larisa", checkInDate: "2026-12-20T00:00:00.000Z", checkOutDate: "2026-12-25T00:00:00.000Z" },
  ],
  status: { mine: { from: "2026-12-14", to: "2027-01-08" } },
  items: [
    line("2026-12-19", "13:30", "tour", "Saigon Guided Bicycle Tour: Hidden Alleys, Local Markets & Coffee"),
    line("2026-12-20", "08:00", "meal", "Leisurely breakfast at Hôtel des Arts"),
    line("2026-12-20", "10:30", "tour", "War Remnants Museum"),
    line("2026-12-20", "12:00", "tour", "Central Post Office, cathedral and Book Street"),
    line("2026-12-20", "15:30", "tour", "Collect luggage at hotel"),
    line("2026-12-20", "16:00", "travel", "GrabCar to airport"),
    line("2026-12-20", "19:00", "flight", "VN 258 · Ho Chi Minh City (SGN), Terminal 3 → Hanoi Noi Bai (HAN), Terminal 1"),
    line("2026-12-20", null, "checkin", "Check in · Hanoi Solis Hotel"),
    line("2026-12-21", "18:00", "tour", "Food tour and train station", "Ken, Larisa, Andy & Julie"),
  ],
};
const byTitle = (t: string) => DATA.items.find((i: any) => i.title.startsWith(t));
beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["the plan"], []); });

describe("a line's city on the day Ken and Larisa fly from Ho Chi Minh City to Hanoi", () => {
  it("the museum at 10:30 AM, the post office at noon and the luggage at 3:30 PM are Ho Chi Minh City's", () => {
    for (const t of ["War Remnants Museum", "Leisurely breakfast", "Central Post Office", "Collect luggage"]) expect(G.lineCityId(DATA, "Ken", byTitle(t)), t).toBe("hcm");
  });
  it("tonight's check-in (no time) and the next day's food tour are Hanoi's; the day before is Ho Chi Minh City's", () => {
    expect(G.lineCityId(DATA, "Ken", byTitle("Check in · Hanoi"))).toBe("han");
    expect(G.lineCityId(DATA, "Ken", byTitle("Food tour"))).toBe("han");
    expect(G.lineCityId(DATA, "Larisa", byTitle("Saigon Guided"))).toBe("hcm");
  });
  it("the bands: the museum in Ho Chi Minh City's, never Hanoi's; the food tour in Hanoi's", () => {
    // (the phone holds a photo for each, as after the day pages were opened)
    const kept: Record<string, unknown> = {};
    for (const t of ["War Remnants Museum", "Food tour and train station"]) kept[`${t}\n${t}`] = { hit: { id: `p-${t}`, name: t, photos: [{ src: `/x/${t}.jpg`, credit: "A" }] }, at: Date.now() };
    store.set("wander:place-photos:4", JSON.stringify(kept));
    const titles = (city: string) => G.cityGalleryStops(DATA, "Ken", city).map((s: any) => s.title);
    expect(titles("han")).toEqual(["Food tour and train station"]);
    expect(titles("hcm")).toEqual(["War Remnants Museum"]);
  });
  it("a move the plan gives no hour for: every line stays tonight's, as before", () => {
    const noHour = { ...DATA, items: DATA.items.map((i: any) => (i.kind === "flight" ? { ...i, time: null } : i)) };
    expect(G.lineCityId(noHour, "Ken", byTitle("War Remnants Museum"))).toBe("han");
  });
});
