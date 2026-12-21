/**
 * Batch 232m-3: the line under the greeting, for a person who opened Wander before the new Home (behind the start-simple
 * switch). Names are Ken, Larisa, Andy, Julie or made up.
 * "This is your trip, day by day." is for a person who has never seen Wander. Larisa, who has used it for months, never
 * gets it: not on her first open of the new Home (the note is up then) and not on her next visit. She gets what a later
 * visit shows, the greeting alone. "Opened before" is the note's own test (lib/homeFirst firstOpenOfNewHome: production's
 * to-dos copy kept on the phone, no visit of the new Home's), kept on the phone once it is true, so the next page load
 * still knows. A new person keeps the line on their first two visits, as before.
 */
import { describe, it, expect, vi } from "vitest";
import fs from "node:fs";

const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  get length() { return store.size; },
  key: (k: number) => [...store.keys()][k] ?? null,
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
type Fn = (...a: unknown[]) => unknown;
/** A fresh page load of Wander on this phone: lib/homeFirst read again, its once-a-load answer not yet decided */
async function pageLoad() {
  vi.resetModules();
  const H = (await import("../../frontend/src/lib/homeFirst.ts")) as Record<string, unknown>;
  return (name: string) => H[name] as Fn | undefined;
}
const read = (p: string) => fs.readFileSync(new URL(`../../frontend/src/${p}`, import.meta.url), "utf-8");
const MIN = 60_000;
const T0 = Date.UTC(2026, 11, 26, 2, 0); // Dec 26, 9:00 AM Vietnam

describe("E. Larisa: she opened Wander before the new Home", () => {
  it("her first open of the new Home: the note, and no \"This is your trip, day by day.\"", async () => {
    store.clear();
    store.set("wander:actions-copy:trip-a", "{\"list\":[]}");
    const fn = await pageLoad();
    const visit = fn("homeVisitNow")!("trip-a", "larisa", T0) as number;
    expect(visit).toBe(1);
    expect(fn("newHomeNoteDue")!()).toBe(true);
    expect(fn("knewOldHome")!()).toBe(true);
    expect(fn("introShows")!(visit, fn("knewOldHome")!())).toBe(false);
  });
  it("her next visit, on a later page load (the new Home's visits now kept): still no line", async () => {
    const fn = await pageLoad();
    expect(fn("newHomeFirstOpen")!()).toBe(false);
    const visit = fn("homeVisitNow")!("trip-a", "larisa", T0 + 30 * MIN) as number;
    expect(visit).toBe(2);
    expect(fn("knewOldHome")!()).toBe(true);
    expect(fn("introShows")!(visit, fn("knewOldHome")!())).toBe(false);
  });
  it("and from the third visit, the greeting alone, as for everyone", async () => {
    const fn = await pageLoad();
    const visit = fn("homeVisitNow")!("trip-a", "larisa", T0 + 60 * MIN) as number;
    expect(visit).toBe(3);
    expect(fn("introShows")!(visit, fn("knewOldHome")!())).toBe(false);
  });
});

describe("F. A new person (made up: Quinn), opened from the invitation: the line as before", () => {
  it("first and second visits: \"This is your trip, day by day.\"; from the third: none", async () => {
    store.clear();
    store.set("wander:guide-copy:trip-a", "{}");
    let fn = await pageLoad();
    const v1 = fn("homeVisitNow")!("trip-a", "quinn", T0) as number;
    expect(v1).toBe(1);
    expect(fn("knewOldHome")!()).toBe(false);
    expect(fn("introShows")!(v1, fn("knewOldHome")!())).toBe(true);
    fn = await pageLoad();
    const v2 = fn("homeVisitNow")!("trip-a", "quinn", T0 + 30 * MIN) as number;
    expect(v2).toBe(2);
    expect(fn("knewOldHome")!()).toBe(false);
    expect(fn("introShows")!(v2, fn("knewOldHome")!())).toBe(true);
    fn = await pageLoad();
    const v3 = fn("homeVisitNow")!("trip-a", "quinn", T0 + 60 * MIN) as number;
    expect(fn("introShows")!(v3, fn("knewOldHome")!())).toBe(false);
  });
  it("a phone that can keep nothing (a private window): the line, as before", async () => {
    const was = (globalThis as Record<string, unknown>).localStorage;
    (globalThis as Record<string, unknown>).localStorage = { get length(): number { throw new Error("blocked"); }, getItem() { throw new Error("blocked"); } };
    try {
      const fn = await pageLoad();
      expect(fn("knewOldHome")!()).toBe(false);
      expect(fn("introShows")!(1, fn("knewOldHome")!())).toBe(true);
    } finally { (globalThis as Record<string, unknown>).localStorage = was; }
  });
});

describe("G. The greeting asks it", () => {
  it("HomeGreeting shows the line only where introShows says so, with whether this phone knew the old Home", () => {
    // (Batch 236 A: the line is gone from the new Home for everyone, Larisa and a new person alike; the greeting is row 1
    // of the top, HomeTop, and draws no line under it. The rules above stay true of the line's own test)
    const first = read("components/HomeFirst.tsx");
    const top = first.slice(first.indexOf("export function HomeTop("), first.indexOf("/** The note for a person who knew the old Home"));
    expect(top).toContain("data-home-greeting");
    expect(first).not.toContain("data-home-intro");
    expect(first).not.toMatch(/introShows\(|homeIntro\(/);
  });
});
