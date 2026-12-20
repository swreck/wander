/**
 * Batch 232p: the plan refused at a first open. Reader-13 (Batch 232o's report, 2a and 3d): a phone with no copy of the
 * plan whose request for it failed showed the whole group's trip as the person's own, said nothing, and asked for the plan
 * again only when something else redrew a screen; refused at sign-in and served seconds later, Home kept the wrong map
 * and bar with no tap. The lead's ruling (Dec 20 2026): it asks again without a tap, after about 2, 5 and 15 seconds,
 * then when the phone comes back online or Wander comes back to the front, and when the plan arrives every screen hears
 * it (lib/guideData PLAN_ARRIVED; the map, today's card, the calendar and the bar listen). A phone that holds a kept copy
 * is unchanged: it draws from the copy, as before.
 * The phone's own loader, lib/guideData, read straight from frontend/src with fetch, storage, window and document as
 * stand-ins; the clock is vitest's. B232P_SRC points it at another copy (the build before this batch, to see it fail).
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

const SRC = process.env.B232P_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const store = new Map<string, string>();
(globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); }, removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; } };
// (a phone's window and document: real event targets, so what the loader says and listens for is heard)
const win = new EventTarget();
const doc = Object.assign(new EventTarget(), { visibilityState: "visible" as "visible" | "hidden" });
(globalThis as any).window = win;
(globalThis as any).document = doc;
vi.stubGlobal("navigator", { onLine: true });

let refuse = true;
const asked: string[] = [];
const answer = (url: string, trip: string): unknown => {
  if (url === `/api/trips/${trip}`) return { id: trip, name: "A trip", cities: [], days: [] };
  if (url.startsWith("/api/guide/status/")) return { current: null, mine: { from: "2027-03-03", to: "2027-03-06" } };
  return [];
};
(globalThis as any).fetch = vi.fn(async (u: any) => {
  const url = String(u);
  const trip = url.split("/").pop()!.split("?")[0];
  if (url.startsWith("/api/guide/items/")) { asked.push(trip); if (refuse) throw new TypeError("Failed to fetch"); }
  return new Response(JSON.stringify(answer(url, trip)), { status: 200, headers: { "content-type": "application/json" } });
});

const GD: any = await import(`${SRC}/lib/guideData.ts`);
const EVENT = "wander:plan-arrived";
const heard: string[] = [];
win.addEventListener(EVENT, (e) => heard.push((e as CustomEvent).detail?.tripId));
const asks = (trip: string) => asked.filter((t) => t === trip).length;

beforeEach(() => { vi.useFakeTimers(); refuse = true; asked.length = 0; heard.length = 0; doc.visibilityState = "visible"; });
afterEach(() => { vi.useRealTimers(); });

describe("no copy on the phone, the plan refused, then served: Wander asks again with no tap", () => {
  it("asks again at about 2 s and 5 s; served at 5 s, the screens hear that the plan is here, and it stops asking", async () => {
    const T = "trip-a";
    await expect(GD.guideData(T)).rejects.toBeTruthy();
    expect(asks(T)).toBe(1);
    await vi.advanceTimersByTimeAsync(2100);
    expect(asks(T)).toBe(2);
    refuse = false;
    await vi.advanceTimersByTimeAsync(3000);
    expect(asks(T)).toBe(3);
    expect(heard).toEqual([T]);
    // (every screen that asks now gets the plan, with no request)
    const d = await GD.guideData(T);
    expect(d.status?.mine).toEqual({ from: "2027-03-03", to: "2027-03-06" });
    await vi.advanceTimersByTimeAsync(120_000);
    expect(asks(T)).toBe(3);
  });
  it("still refused: about 2, 5 and 15 seconds, then every half minute while Wander is in front", async () => {
    const T = "trip-b";
    await GD.guideData(T).catch(() => {});
    await vi.advanceTimersByTimeAsync(15_100);
    expect(asks(T)).toBe(4);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(asks(T)).toBeGreaterThanOrEqual(5);
    expect(heard).toEqual([]);
  });
  it("the phone comes back online: asked at once", async () => {
    const T = "trip-c";
    await GD.guideData(T).catch(() => {});
    await vi.advanceTimersByTimeAsync(16_000);
    const before = asks(T);
    refuse = false;
    win.dispatchEvent(new Event("online"));
    await vi.advanceTimersByTimeAsync(10);
    expect(asks(T)).toBe(before + 1);
    // (and every other trip still waiting: the one above, refused throughout, arrives too)
    expect(heard).toContain(T);
  });
  it("Wander comes back to the front: asked at once", async () => {
    const T = "trip-d";
    await GD.guideData(T).catch(() => {});
    await vi.advanceTimersByTimeAsync(16_000);
    const before = asks(T);
    doc.visibilityState = "hidden";
    doc.dispatchEvent(new Event("visibilitychange"));
    refuse = false;
    doc.visibilityState = "visible";
    doc.dispatchEvent(new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(10);
    expect(asks(T)).toBe(before + 1);
    expect(heard).toContain(T);
  });
});

describe("a phone that holds a kept copy: unchanged", () => {
  it("refused, it draws from the copy at once, says nothing new, and asks no more than before", async () => {
    const T = "trip-e";
    store.set(`wander:guide-copy:${T}`, JSON.stringify({ trip: { id: T, name: "A trip", cities: [], days: [] }, days: [], items: [], stays: [], status: { current: null, mine: { from: "2027-03-04", to: "2027-03-05" } }, savedAt: "2027-03-01T00:00:00.000Z" }));
    const d = await GD.guideData(T);
    expect(d.fromSavedCopy).toBe(true);
    expect(d.status.mine).toEqual({ from: "2027-03-04", to: "2027-03-05" });
    await vi.advanceTimersByTimeAsync(60_000);
    expect(asks(T)).toBe(1);
    expect(heard).toEqual([]);
  });
});
