/**
 * Batch 231 (behind the start-simple switch). From the lead's sentence: the one name becomes "What changed",
 * everywhere "What changed in the plan" stood (the planner's top row, the row on Home, More, the History page's
 * heading), and it sits on one line in a planner's top row at 393, 402 and 440 (proved by the 224 walk's S9b).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const F = "../frontend/src";
const src = (p: string) => fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8");
const FILES = ["components/HomeLinks.tsx", "pages/TripOverview.tsx", "pages/HistoryPage.tsx"];

describe("One name that fits: \"What changed\"", () => {
  it("the old long name is gone from every screen's words under the switch (it stays only as the switch-off build's word)", () => {
    for (const f of FILES) expect(src(f).replaceAll(`START_SIMPLE ? "What changed" : "What changed in the plan"`, "")).not.toMatch(/"What changed in the plan"/);
  });
  it("the planner's top button, the row on Home and in More, and the History page's heading say \"What changed\"", () => {
    const h = src("components/HomeLinks.tsx");
    expect(h).toMatch(/key: "history", title: START_SIMPLE \? "What changed" : "What changed in the plan"|key: "history", title: "What changed"/);
    // (Batch 236 A: a planner's "Recent activity" row, which said "What changed", gave way to this same row)
    expect(h).not.toMatch(/title: [^,]*"Recent activity"/);
    expect(src("pages/TripOverview.tsx")).toMatch(/\{START_SIMPLE \? "What changed" : "History"\}/);
    expect(src("pages/HistoryPage.tsx")).toMatch(/START_SIMPLE \? "What changed" : "What's changed in Wander"/);
  });
  it("the top row's button never breaks its words over two lines", () => {
    const t = src("pages/TripOverview.tsx");
    const at = t.indexOf(`{START_SIMPLE ? "What changed" : "History"}`);
    const button = t.slice(t.lastIndexOf("<button", at), at);
    expect(button).toMatch(/whitespace-nowrap/);
  });
});
