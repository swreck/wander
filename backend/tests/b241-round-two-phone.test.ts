/**
 * BATCH 241 ROUND TWO (the lead, Tue Dec 22 2026, from the code review of 8fb3ec9: review-241.md). Written before the
 * code, and run failing on 8fb3ec9.
 *
 * 1. Japan's Sources exactly as before 241: hiding an empty "From her Guide:" heading under "Worked out by Scout" is the
 *    plan trip's only.
 * 2. The sheet never grows when Scout is opened again: an answer that lands while the panel is closed can't grow it.
 * 3. An answer that moves the screen (Scout's "Open Budget", a day the answer opens) never grows the sheet first.
 * 4. Scout's take-off tool finds the asker by the signed-in person's id, the same one the day page's route uses.
 * 5. Budget's tab on the new Home: the "$" always only on the plan trip; Japan's trip, which counts in yen, as before.
 * 6. The pinned day mark sits at the list's very top edge: no strip above it where message text slides past.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const BACK = new URL("../src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");

describe("1. Japan's Sources exactly as before 241", () => {
  it("the empty heading is hidden on the plan trip only; Japan's test as it was", () => {
    const c = read("components/ScoutSources.tsx");
    expect(c).toContain("{(v.plan ? s.from.some((f) => (f.cells?.length ?? 0) > 0) : s.from.length > 0) && (");
    expect(c).not.toContain("{s.from.some((f) => f.cells.length > 0) && (");
  });
});

describe("2. the sheet never grows when Scout is opened again", () => {
  it("an answer that lands with the panel closed is not live any more", () => {
    const c = read("components/ChatBubble.tsx");
    const at = c.indexOf('if (!open && last?.role === "assistant") answeredLive.current = false;');
    expect(at).toBeGreaterThan(0);
    // (before the effect's own bail-out on !open)
    expect(at).toBeLessThan(c.indexOf('if (!open || sending || !last || last.role !== "assistant" || last.error || last.quiet || !answeredLive.current) return;'));
  });
});

describe("3. an answer that moves the screen never grows the sheet first", () => {
  it("live only when it has no screen to go to", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("answeredLive.current = !goTo;");
    expect(c).not.toContain("answeredLive.current = true;");
    // (goTo is the answer's own "go" show, found before it)
    expect(c.indexOf("const goTo = shows?.find((s) => s.go);")).toBeLessThan(c.indexOf("answeredLive.current = !goTo;"));
  });
});

describe("4. Scout's take-off tool: the signed-in person's id", () => {
  it("the same id the day page's route uses, never a lookup by name", () => {
    const chat = fs.readFileSync(`${BACK}/routes/chat.ts`, "utf-8");
    const tool = chat.slice(chat.indexOf('case "remove_same_day_plan": {'), chat.indexOf('case "get_same_day_plans": {'));
    expect(tool).toContain("removeDayChoice(input.tripId, input.choiceId, user.travelerId ?? null)");
    expect(tool).not.toContain("displayName");
    const route = fs.readFileSync(`${BACK}/routes/dayChoices.ts`, "utf-8");
    expect(route).toContain("removeDayChoice(tripId, req.params.id as string, req.user?.travelerId ?? null)");
  });
});

describe("5. Budget's tab: the \"$\" always on the plan trip only", () => {
  it("Japan's trip keeps its mark as before 241 (its own coin, or who pays next)", () => {
    const n = read("components/BottomNav.tsx");
    expect(n).toContain('import { isPlanTrip } from "../lib/planTrip";');
    expect(n).toContain("const dollarsAlways = START_SIMPLE && isPlanTrip();");
    expect(n).not.toContain("(dollarTrip || START_SIMPLE)");
    expect(n).not.toContain("payNext && !START_SIMPLE ? (");
  });
});

describe("6. the pinned day mark at the list's very top edge", () => {
  it("pinned 12 px up, the list's own top padding, so nothing slides past above it", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain('<div ref={scrollRef} role="log" aria-live="polite" className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 min-h-0">');
    expect(c).toContain('{marks[i] && <p data-day-mark className="sticky -top-3 z-[1] bg-[#faf8f5]');
    expect(c).not.toContain('data-day-mark className="sticky top-0');
  });
});
