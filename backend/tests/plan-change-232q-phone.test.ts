/**
 * Batch 232q, P2: a plan that changed reaches an open Wander.
 * A reader walking as a traveler (Dec 20 2026): the 5:00 PM tour moved to 6:00 PM; his open Wander read 5:00 PM on the
 * day page and Home half an hour later. The phone kept the first copy of the plan for the life of the page; coming back
 * to the front redrew the date and the weather, never the plan.
 * The lead's ruling: Wander asks the plan's status when it comes back to the front (if it last asked more than 60 seconds
 * ago) and every 5 minutes while it stays in front. A newer import: fetch the plan, replace the kept copy, and say
 * PLAN_ARRIVED so the screens redraw where the person is. Offline or refused: keep what is shown, try again next turn.
 * The phone's own loader, lib/guideData, read straight from frontend/src, with fetch, storage, window and document as
 * stand-ins; one fake clock for the whole file (the loader starts its watch once per page). Each case has a trip of its
 * own. B232Q_SRC points it at 01ab646's copy, to see it fail.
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

// ── the server: each trip's plan, its import time and the tour's start ──
const plans = new Map<string, { imported: string; tourAt: string }>();
let offline = false;
let itemsRefused = false;
const asked: string[] = [];
(globalThis as any).fetch = vi.fn(async (u: any) => {
  const url = String(u).replace(/\?.*$/, "");
  asked.push(url);
  if (offline) throw new TypeError("Failed to fetch");
  const trip = url.split("/").pop()!;
  const plan = plans.get(trip) ?? { imported: "2026-12-23T01:00:00.000Z", tourAt: "17:00" };
  let body: unknown = [];
  if (url === `/api/trips/${trip}`) body = { id: trip, name: "A trip", cities: [], days: [] };
  else if (url.startsWith("/api/guide/status/")) body = { current: { sourceName: "plan", importedAt: plan.imported, plan: true }, mine: null };
  else if (url.startsWith("/api/guide/items/")) {
    if (itemsRefused) throw new TypeError("Failed to fetch");
    body = [{ id: "tour", date: "2026-12-23", time: plan.tourAt, title: "Food tour", kind: "activity" }];
  }
  return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
});

vi.useFakeTimers();
const GD: any = await import(`${SRC}/lib/guideData.ts`);
const EVENT = "wander:plan-arrived";
const heard: string[] = [];
win.addEventListener(EVENT, (e) => heard.push((e as CustomEvent).detail?.tripId));
afterAll(() => { vi.useRealTimers(); });

let T = "";
let n = 0;
const tourTime = async () => (await GD.guideData(T)).items.find((i: any) => i.id === "tour")?.time;
const statusAsks = () => asked.filter((u) => u === `/api/guide/status/${T}`).length;
const goAway = () => { doc.visibilityState = "hidden"; doc.dispatchEvent(new Event("visibilitychange")); };
const comeBack = () => { doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange")); };
const settle = () => vi.advanceTimersByTimeAsync(50);
const movePlan = () => { const p = plans.get(T)!; plans.set(T, { imported: new Date(Date.parse(p.imported) + 60_000).toISOString(), tourAt: "18:00" }); };
const heardHere = () => heard.filter((t) => t === T);

beforeEach(async () => {
  n += 1;
  T = `trip-${n}`;
  plans.set(T, { imported: "2026-12-23T01:00:00.000Z", tourAt: "17:00" });
  offline = false; itemsRefused = false; doc.visibilityState = "visible";
  expect(await tourTime()).toBe("17:00");
  asked.length = 0; heard.length = 0;
});

describe("an open Wander hears that the plan changed", () => {
  it("back to the front after more than a minute away: the newer plan replaces the copy, and the screens are told", async () => {
    goAway();
    movePlan();
    await vi.advanceTimersByTimeAsync(61_000);
    comeBack();
    await settle();
    expect(heardHere()).toHaveLength(1);
    expect(await tourTime()).toBe("18:00");
  });

  it("staying in front: within 5 minutes it asks, and the change arrives with no tap", async () => {
    movePlan();
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 100);
    await settle();
    expect(statusAsks()).toBeGreaterThanOrEqual(1);
    expect(heardHere()).toHaveLength(1);
    expect(await tourTime()).toBe("18:00");
  });

  it("nothing changed on the server: the plan is not fetched again and nothing is said", async () => {
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 100);
    await settle();
    expect(statusAsks()).toBeGreaterThanOrEqual(1);
    expect(asked.filter((u) => u === `/api/guide/items/${T}`)).toHaveLength(0);
    expect(heardHere()).toHaveLength(0);
  });
});

describe("it asks only as often as the ruling says", () => {
  it("back to the front within a minute of the last ask: it does not ask", async () => {
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 100);
    await settle();
    const before = statusAsks();
    expect(before).toBeGreaterThanOrEqual(1);
    goAway();
    await vi.advanceTimersByTimeAsync(20_000);
    comeBack();
    await settle();
    expect(statusAsks()).toBe(before);
  });

  it("in the background it does not ask", async () => {
    goAway();
    movePlan();
    await vi.advanceTimersByTimeAsync(11 * 60_000);
    expect(statusAsks()).toBe(0);
    expect(heardHere()).toHaveLength(0);
    comeBack();
    await settle();
    expect(heardHere()).toHaveLength(1);
  });
});

describe("offline or refused: what is shown stays, and the next turn tries again", () => {
  it("offline when it comes back to the front: nothing changes and nothing is said; online again, the next turn brings it", async () => {
    goAway();
    movePlan();
    offline = true;
    await vi.advanceTimersByTimeAsync(61_000);
    comeBack();
    await settle();
    expect(heardHere()).toHaveLength(0);
    offline = false;
    expect(await tourTime()).toBe("17:00");
    await vi.advanceTimersByTimeAsync(5 * 60_000 + 100);
    await settle();
    expect(heardHere()).toHaveLength(1);
    expect(await tourTime()).toBe("18:00");
  });

  it("the status says newer but the plan itself is refused: the copy shown stays, nothing is said", async () => {
    goAway();
    movePlan();
    itemsRefused = true;
    await vi.advanceTimersByTimeAsync(61_000);
    comeBack();
    await settle();
    expect(heardHere()).toHaveLength(0);
    itemsRefused = false;
    expect(await tourTime()).toBe("17:00");
  });
});
