/**
 * Batch 263: Scout tells the truth about no signal, on the families' (plan) trip only. Its rule sits in PLAN_BLOCK, the
 * part of the prompt that says how Wander works for that trip, word for word as the plan gave it; its button
 * ("With no signal ›") comes from a plan trip's own tool, after trip_summary. Japan's prompt and tools are untouched
 * (scout-japan-unchanged.test.ts holds their hashes); someone following from home is never sent the tool. Every other
 * paper is said to open with no signal too, as a paper for the border already was. No model is called.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";

process.env.JWT_SECRET = "test-secret-no-signal-263";
const { executeTool, scoutTools } = await import("../src/routes/chat.js");
const { planTools, PLAN_BLOCK, PLAN_NO_SIGNAL_RULE, WITH_NO_SIGNAL } = await import("../src/services/planTrip.js");
const { FOLLOWER_TOOLS } = await import("../src/services/follower.js");
const one = (s: string) => s.replace(/\n  /g, " ");

describe("Scout's rule for no signal", () => {
  it("is in the families' trip prompt, whole, in the part that says how Wander works", () => {
    expect(PLAN_BLOCK).toContain(PLAN_NO_SIGNAL_RULE);
    const r = one(PLAN_NO_SIGNAL_RULE);
    expect(r).toBe("- No signal. With nothing to set up, the phone keeps: the plan for every day from today on, the person's Trip notes, every paper they kept or that is shared with them, papers for immigration, and the phrase card. Wander brings them up to date whenever it is open with signal, so say: open Wander once before you go. It does not keep your answers, passport or visa details from Profile, maps, or most photos; say so when asked, and never promise them. When someone wants something with them where there is no signal (a booking code, an address, a door code): if it is on a paper they can see, say that paper opens with no signal and where it is; otherwise offer to keep it as a Trip note now, in their words, and say Notes shows it with no signal. Never send them to a screenshot or another app first. End with the button 'With no signal ›'.");
    // (after the summary's rule, before "Past, now and ahead")
    const all = one(PLAN_BLOCK);
    expect(all.indexOf("You can't make the file yourself.")).toBeLessThan(all.indexOf("- No signal. With nothing to set up"));
    expect(all.indexOf("- No signal. With nothing to set up")).toBeLessThan(all.indexOf("- Past, now and ahead come from RIGHT NOW."));
  });
});

describe("the button's tool, where it is sent", () => {
  it("a plan trip is sent with_no_signal right after trip_summary; Japan's shared list and a follower's never hold it", () => {
    const names = (planTools(scoutTools as any[]) as any[]).map((t) => t.name);
    expect(names.filter((n) => n === "with_no_signal")).toHaveLength(1);
    expect(names[names.indexOf("trip_summary") + 1]).toBe("with_no_signal");
    expect(names[names.indexOf("get_my_notes") + 1]).toBe("trip_summary");
    expect((scoutTools as any[]).map((t) => t.name)).not.toContain("with_no_signal");
    expect(FOLLOWER_TOOLS.has("with_no_signal")).toBe(false);
    expect(WITH_NO_SIGNAL.input_schema.required).toEqual([]);
  });
  it("gives the button that opens the sheet on the phone, and changes nothing", async () => {
    const r: any = await executeTool("with_no_signal", {}, { code: "Ken", displayName: "Ken", travelerId: "made-up" } as any);
    expect(r.navigate).toEqual({ path: "with-no-signal", label: "With no signal", go: false });
    expect(r.actionDescription).toBeUndefined();
    expect(r.result.error).toBeUndefined();
  });
  it("the phone opens the sheet for that button (it is not an address)", () => {
    const keeper = readFileSync(new URL("../../frontend/src/lib/phoneKeeper.ts", import.meta.url), "utf-8");
    expect(keeper).toContain('export const PHONE_HOLDS_PATH = "with-no-signal";');
    const bubble = readFileSync(new URL("../../frontend/src/components/ChatBubble.tsx", import.meta.url), "utf-8");
    expect(bubble).toContain("if (path === PHONE_HOLDS_PATH) { openPhoneHolds(); return; }");
  });
});

describe("Scout's lines for papers", () => {
  it("a paper not for a border is said to open with no signal, in as few words as the border's", () => {
    const src = readFileSync(new URL("../src/services/papers.ts", import.meta.url), "utf-8");
    expect(src).toContain("` (in Notes and on its day; it opens with no signal)${words(p.text)}`");
    expect(src).toContain("(for immigration in ${p.border}: Home shows it on the way there, and it opens with no signal)");
  });
});

describe("Scout's panel with no signal", () => {
  it("says it can't answer and offers what the phone has, one tap", () => {
    const bubble = readFileSync(new URL("../../frontend/src/components/ChatBubble.tsx", import.meta.url), "utf-8");
    expect(bubble).not.toContain("so I can't answer yet.");
    expect((bubble.match(/See what this phone has ›/g) || []).length).toBe(3);
    expect(bubble).toContain('msg.text.startsWith("No signal right now, so I can\'t answer.")');
  });
});
