/**
 * Batch 267, a second piece (plan trip-data/december-plan/batch-267-resting.md): the rule for a page nobody is looking
 * at, frontend/src/lib/resting.ts, on a fake clock. A page RESTS when it has been hidden for 2 minutes without a break,
 * or when nobody has touched it for 60 minutes; it leaves rest the moment it is shown again or touched. Its listeners
 * only note the time: passive, on window, in capture, never stopping or changing an event.
 */
import { describe, it, expect, afterEach, vi } from "vitest";

class FakeDoc extends EventTarget { visibilityState: "visible" | "hidden" = "visible"; }
const INPUTS = ["pointerdown", "keydown", "wheel", "touchstart", "scroll"];
let win: EventTarget & { calls?: any[] }, doc: FakeDoc;
const said: string[] = [];

async function fresh() {
  vi.resetModules();
  vi.useFakeTimers({ now: new Date("2027-01-02T05:00:00Z") });
  win = new EventTarget();
  const add = win.addEventListener.bind(win);
  win.calls = [];
  win.addEventListener = (type: string, fn: any, o?: any) => { win.calls!.push({ type, o }); add(type, fn, o); };
  doc = new FakeDoc();
  said.length = 0;
  win.addEventListener("wander:resting", () => said.push("resting"));
  win.addEventListener("wander:awake", () => said.push("awake"));
  (globalThis as any).window = win;
  (globalThis as any).document = doc;
  const R = await import("../../frontend/src/lib/resting.js");
  R.startResting();
  return R;
}
const hide = () => { doc.visibilityState = "hidden"; doc.dispatchEvent(new Event("visibilitychange")); };
const show = () => { doc.visibilityState = "visible"; doc.dispatchEvent(new Event("visibilitychange")); };
const touch = (type = "pointerdown") => { const e = new Event(type, { cancelable: true }); win.dispatchEvent(e); return e; };
const min = (n: number) => n * 60_000;

afterEach(() => {
  vi.useRealTimers();
  delete (globalThis as any).window;
  delete (globalThis as any).document;
});

describe("a page nobody is looking at rests", () => {
  it("hidden for 2 minutes without a break: resting, said once on the window", async () => {
    const R = await fresh();
    expect(R.resting()).toBe(false);
    hide();
    vi.advanceTimersByTime(119_000);
    expect(R.resting()).toBe(false);
    vi.advanceTimersByTime(1_000);
    expect(R.resting()).toBe(true);
    vi.advanceTimersByTime(min(90));
    expect(said).toEqual(["resting"]);
  });

  it("hidden 90 seconds, shown, hidden 90 seconds again: never resting (the 2 minutes are without a break)", async () => {
    const R = await fresh();
    hide(); vi.advanceTimersByTime(90_000);
    show(); vi.advanceTimersByTime(1_000);
    hide(); vi.advanceTimersByTime(90_000);
    expect(R.resting()).toBe(false);
    expect(said).toEqual([]);
  });

  it("shown and untouched for 60 minutes: resting; 59 is not enough", async () => {
    const R = await fresh();
    vi.advanceTimersByTime(min(59));
    expect(R.resting()).toBe(false);
    vi.advanceTimersByTime(min(1) + 30_000);
    expect(R.resting()).toBe(true);
    expect(said).toEqual(["resting"]);
  });

  it("each of the five inputs counts as a touch and moves the 60 minutes", async () => {
    for (const type of INPUTS) {
      const R = await fresh();
      vi.advanceTimersByTime(min(45));
      touch(type);
      vi.advanceTimersByTime(min(45));
      expect(R.resting(), type).toBe(false);
      vi.advanceTimersByTime(min(15) + 30_000);
      expect(R.resting(), type).toBe(true);
    }
  });
});

describe("leaving rest", () => {
  it("shown again: awake at once, said once, and each onAwake runs once", async () => {
    const R = await fresh();
    const ran: string[] = [];
    R.onAwake(() => ran.push("a"));
    R.onAwake(() => ran.push("b"));
    hide(); vi.advanceTimersByTime(min(3));
    expect(R.resting()).toBe(true);
    show();
    expect(R.resting()).toBe(false);
    expect(said).toEqual(["resting", "awake"]);
    expect(ran).toEqual(["a", "b"]);
    show();
    expect(ran).toEqual(["a", "b"]);
  });

  it("a touch ends the silence of a page shown and untouched; a second touch says nothing more", async () => {
    const R = await fresh();
    let ran = 0;
    R.onAwake(() => { ran++; });
    vi.advanceTimersByTime(min(61));
    expect(R.resting()).toBe(true);
    touch("keydown");
    touch("pointerdown");
    expect(R.resting()).toBe(false);
    expect(ran).toBe(1);
    expect(said).toEqual(["resting", "awake"]);
  });

  it("shown after a long rest counts as the person back: it does not rest again a moment later", async () => {
    const R = await fresh();
    hide(); vi.advanceTimersByTime(min(90));
    show();
    vi.advanceTimersByTime(min(59));
    expect(R.resting()).toBe(false);
  });

  it("onAwake's stop: it runs no more", async () => {
    const R = await fresh();
    let ran = 0;
    const stop = R.onAwake(() => { ran++; });
    hide(); vi.advanceTimersByTime(min(3)); show();
    stop();
    hide(); vi.advanceTimersByTime(min(3)); show();
    expect(ran).toBe(1);
  });

  it("one onAwake that throws does not stop the others", async () => {
    const R = await fresh();
    let ran = 0;
    R.onAwake(() => { throw new Error("a screen's own trouble"); });
    R.onAwake(() => { ran++; });
    hide(); vi.advanceTimersByTime(min(3)); show();
    expect(ran).toBe(1);
  });
});

describe("the listeners only note the time", () => {
  it("passive, in capture, on window, for the five inputs, and no event is stopped or changed", async () => {
    await fresh();
    const mine = win.calls!.filter((c) => INPUTS.includes(c.type));
    expect(mine.map((c) => c.type).sort()).toEqual([...INPUTS].sort());
    for (const c of mine) expect(c.o).toEqual({ passive: true, capture: true });
    for (const type of INPUTS) expect(touch(type).defaultPrevented).toBe(false);
  });

  it("started twice, it listens once", async () => {
    const R = await fresh();
    R.startResting();
    R.resting();
    expect(win.calls!.filter((c) => c.type === "keydown").length).toBe(1);
  });
});
