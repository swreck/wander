/**
 * Batch 232q, P2b: a line whose time moved says so for a day.
 * A reader walking as a traveler (Dec 20 2026): the 5:00 PM tour moved to 6:00 PM. With P2 the open Wander now shows
 * 6:00 PM; the lead's ruling: for 24 hours the line says "6:00 PM · was 5:00 PM" in its own time place, on the day page
 * and Home. Worked out on the phone at the moment a newer plan replaces the copy it kept, and only when certain: the
 * same day, the same title character for character, the same people, exactly one such line in the old copy and one in
 * the new, and a different time. Anything less certain says nothing. A phone that never held the old time sees nothing.
 * The phone's own loader, lib/guideData, read straight from frontend/src, with fetch, storage, window and document as
 * stand-ins; one fake clock for the file. Each case has a trip of its own. B232Q_SRC points it at the build before this
 * part (the batch without P2b), to see it fail.
 */
import { describe, it, expect, beforeEach, afterAll, vi } from "vitest";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
const win = new EventTarget();
const doc = Object.assign(new EventTarget(), { visibilityState: "visible" as "visible" | "hidden" });
(globalThis as any).window = win;
(globalThis as any).document = doc;
vi.stubGlobal("navigator", { onLine: true });

type Line = { id: string; date: string; time: string | null; title: string; forWhom: string | null; kind: string };
const plans = new Map<string, { imported: string; lines: Line[] }>();
(globalThis as any).fetch = vi.fn(async (u: any) => {
  const url = String(u).replace(/\?.*$/, "");
  const trip = url.split("/").pop()!;
  const plan = plans.get(trip)!;
  let body: unknown = [];
  if (url === `/api/trips/${trip}`) body = { id: trip, name: "A trip", cities: [], days: [] };
  else if (url.startsWith("/api/guide/status/")) body = { current: { sourceName: "plan", importedAt: plan.imported, plan: true }, mine: null };
  else if (url.startsWith("/api/guide/items/")) body = plan.lines;
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
});

vi.useFakeTimers();
const GD: any = await import(`${SRC}/lib/guideData.ts`);
afterAll(() => { vi.useRealTimers(); });

let T = "";
let n = 0;
const tour = (time: string, over: Partial<Line> = {}): Line => ({ id: "tour", date: "2026-12-23T00:00:00.000Z", time, title: "Foodie tour", forWhom: "Andy & Julie", kind: "tour", ...over });
const setPlan = (lines: Line[]) => { const p = plans.get(T); plans.set(T, { imported: new Date(Date.parse(p?.imported ?? "2026-12-23T01:00:00.000Z") + 60_000).toISOString(), lines }); };
/** What the screens say under the line's time: the time it was, or nothing */
const wasSaid = (line: Line): string | null => (typeof GD.movedFrom === "function" ? GD.movedFrom(T, line) : null);
const lineNow = async (title = "Foodie tour") => (await GD.guideData(T)).items.find((i: Line) => i.title === title) as Line;
// (a minute and more after the page fetched its copy, as the check comes on a phone: reads within 3 s share one answer)
const newerArrives = async () => { await vi.advanceTimersByTimeAsync(61_000); await GD.checkForNewerPlan(); };

beforeEach(() => { n += 1; T = `moved-${n}`; plans.delete(T); });

describe("a line whose time moved says what it was, for a day", () => {
  it("moved: the same day, title and people, one line before and one after, a new time: \"was 5:00 PM\" under 6:00 PM", async () => {
    setPlan([tour("17:00")]);
    await GD.guideData(T);
    setPlan([tour("18:00")]);
    await newerArrives();
    const l = await lineNow();
    expect(l.time).toBe("18:00");
    expect(wasSaid(l)).toBe("17:00");
  });

  it("25 hours later: nothing is said", async () => {
    setPlan([tour("17:00")]);
    await GD.guideData(T);
    setPlan([tour("18:00")]);
    await newerArrives();
    const l = await lineNow();
    expect(wasSaid(l)).toBe("17:00");
    await vi.advanceTimersByTimeAsync(25 * 3_600_000);
    expect(wasSaid(l)).toBeNull();
  });
});

describe("anything less certain says nothing", () => {
  it("renamed and moved: silent", async () => {
    setPlan([tour("17:00")]);
    await GD.guideData(T);
    setPlan([tour("18:00", { title: "Foodie tour of the Old Quarter" })]);
    await newerArrives();
    expect(wasSaid(await lineNow("Foodie tour of the Old Quarter"))).toBeNull();
  });

  it("two lines with one title that day: silent", async () => {
    setPlan([tour("17:00"), tour("20:00", { id: "tour-2" })]);
    await GD.guideData(T);
    setPlan([tour("18:00"), tour("20:00", { id: "tour-2" })]);
    await newerArrives();
    expect(wasSaid(await lineNow())).toBeNull();
  });

  it("the people changed with the time: silent", async () => {
    setPlan([tour("17:00")]);
    await GD.guideData(T);
    setPlan([tour("18:00", { forWhom: "Andy" })]);
    await newerArrives();
    expect(wasSaid(await lineNow())).toBeNull();
  });

  it("a phone that never held the old time (its first copy is the new plan): nothing", async () => {
    setPlan([tour("18:00")]);
    await GD.guideData(T);
    expect(wasSaid(await lineNow())).toBeNull();
  });

  it("a newer plan that moves nothing: nothing", async () => {
    setPlan([tour("17:00")]);
    await GD.guideData(T);
    setPlan([tour("17:00")]);
    await newerArrives();
    expect(wasSaid(await lineNow())).toBeNull();
  });
});
