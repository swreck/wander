/**
 * Batch 232r, reader-16's stops in Scout's panel (components/ChatBubble alone).
 *  For a person whose plan had not reached the phone: with the plan refused and no copy on the phone, the page said "Your plan hasn't reached this phone yet" and
 *  Scout's welcome above it "I've read the plan". Fixed means: on a trip built from a plan, the welcome claims the plan
 *  only once it is on this phone ("I can look things up online. Ask me anything about the trip." until then), and the
 *  four questions about the plan wait with it, coming when it arrives. Her Guide's trip (Japan) is as it was.
 *  q2 7 and 9: "What's the plan today?" sat half under the "Tell Ken" tip with a question half typed. Fixed means: a
 *  suggested question is whole or absent: none while words wait in the box, and only those that fit whole in the
 *  conversation's space, measured again as it changes.
 * The panel's source, read from frontend/src (B232Q_SRC points at the commit before, to see it fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const c = fs.readFileSync(`${SRC}/components/ChatBubble.tsx`, "utf-8");

describe("Scout's welcome before the plan is on the phone", () => {
  it("says what it can do without claiming the plan; the plan's questions wait and come when it arrives", () => {
    expect(c).toMatch(/const planHere = !isPlanTrip\(\) \|\| \(!!context\?\.tripId && planInHand\(context\.tripId\)\);/);
    expect(c).toMatch(/\{!planHere \? "I can look things up online" : <>I've read \{isPlanTrip\(\) \? "the plan" : /);
    expect(c).toMatch(/window\.addEventListener\(PLAN_ARRIVED, came\);/);
    // (Batch 241 round four: the questions are drawn by askChips, shared by the first-time welcome and welcomeBack)
    expect(c).toMatch(/const askChips = \(qs: string\[\]\) => planHere && !typing && <div ref=\{chipsRef\}/);
  });
  it("a suggested question is whole or absent: none while words wait in the box; one that doesn't fit whole is not drawn", () => {
    expect(c).toMatch(/const typing = input\.trim\(\)\.length > 0;/);
    expect(c).toMatch(/style=\{i < chipsFit \? undefined : \{ display: "none" \}\}/);
    expect(c).toMatch(/const whole = chips\.filter\(\(c\) => c\.getBoundingClientRect\(\)\.bottom <= bottom \+ 0\.5\)\.length;/);
    // (round two, the lead's ruling: Scout's opening words first, whole, then as many questions as fit whole; they had
    // sat above the opening paragraph, which the box's edge then cut)
    // (Batch 241 round four: the questions are drawn where askChips is called, so the order is read at the calls)
    const first = c.slice(c.indexOf("<p>I'm Scout, your travel companion.</p>"));
    expect(first.indexOf("{askChips(ASK_CHIPS)}")).toBeGreaterThan(first.indexOf("data-scout-opening"));
    expect(first.indexOf("data-scout-opening")).toBeGreaterThan(0);
    expect(first.indexOf('"I can look things up online"')).toBeGreaterThan(first.indexOf("data-scout-opening"));
    // (Batch 242 G2: the how-to is one quiet line under the questions, b242-scout-open-phone)
    expect(first.indexOf("data-scout-howto")).toBeGreaterThan(first.indexOf("{askChips(ASK_CHIPS)}"));
    const back = c.slice(c.indexOf("data-scout-welcome-back"));
    expect(back.indexOf("{askChips(")).toBeGreaterThan(back.indexOf("<p data-scout-opening>Ask me anything about the trip.</p>"));
  });
  it("its hooks sit above the panel's early return; nothing listens to touches or scrolling outside the panel", () => {
    expect(c.indexOf("const planHere = ")).toBeLessThan(c.indexOf("  if (!open) {"));
    expect(c.indexOf("const [chipsFit, setChipsFit]")).toBeLessThan(c.indexOf("  if (!open) {"));
    const added = c.slice(c.indexOf("const [, planCame]"), c.indexOf("  if (!open) {"));
    expect(added).not.toMatch(/addEventListener\("(touch|scroll|wheel|pointer)/);
    expect(added).not.toMatch(/document\.(body|documentElement)/);
  });
});
