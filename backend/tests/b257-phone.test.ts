/**
 * Batch 257: the crop's corners under a real finger. Ken (Tue Dec 29 2026, about 7:50 AM Vietnam): "A detail: corners
 * don't work on the paper photo". Batch 232p had changed which handle a finger takes and proved it with made-up touches;
 * his real finger still failed. Two reasons a real finger can fail where a made-up one passes are closed here, and the
 * phone now says what each finger did (the browser's part: crop-touch-232q-phone, its Batch 257 cases).
 *
 * This file, written before the code:
 * 1. Reach. A real fingertip lands deeper inside the box than the 22 pt the test used: 34 pt in on a corner's diagonal, or
 *    30 pt inside a side, took nothing. Now they take the corner and the side. A small box's middle, and the photo's
 *    middle, still take nothing.
 * 2. The "crop" phone report: what the finger took, how it ended, and its distances, as numbers and short words in the
 *    server's log; a field in the wrong shape is left out. Pcrop is a made-up traveler with no row in the test copy.
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import request from "supertest";

const SRC = process.env.B257_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const C: any = await import(`${SRC}/lib/cropBox.ts`);

// A 402 pt screen, a phone photo held upright: the box on the photo's edges
const box = [{ x: 28, y: 157 }, { x: 374, y: 157 }, { x: 374, y: 676 }, { x: 28, y: 676 }];
const NAMES = ["top-left", "top-right", "bottom-right", "bottom-left", "top side", "right side", "bottom side", "left side"];
const pick = (x: number, y: number, cs = box) => { const h = C.pickHandle(cs, { x, y }); return h === null ? "nothing" : NAMES[h]; };

describe("a fingertip that lands inside the corner, off its ring, takes the corner", () => {
  it.each([
    [62, 191, "top-left"], [68, 197, "top-left"], [50, 205, "top-left"],
    [340, 191, "top-right"], [334, 197, "top-right"],
    [340, 642, "bottom-right"], [334, 636, "bottom-right"],
    [62, 642, "bottom-left"], [68, 636, "bottom-left"],
  ])("(%i, %i) → %s", (x, y, want) => { expect(pick(x, y)).toBe(want); });
});

describe("a fingertip 30 pt inside a side, at its middle, takes the side", () => {
  it.each([[201, 187, "top side"], [344, 416, "right side"], [201, 646, "bottom side"], [58, 416, "left side"]])("(%i, %i) → %s", (x, y, want) => { expect(pick(x, y)).toBe(want); });
});

describe("deeper in than a finger aiming at a handle lands: nothing", () => {
  it.each([[201, 416], [120, 300], [300, 600], [84, 215], [201, 200]])("(%i, %i) → nothing", (x, y) => { expect(pick(x, y)).toBe("nothing"); });
});

describe("the box at its smallest (88 pt)", () => {
  const s = [{ x: 100, y: 300 }, { x: 188, y: 300 }, { x: 188, y: 388 }, { x: 100, y: 388 }];
  it("its middle takes nothing", () => { expect(pick(144, 344, s)).toBe("nothing"); });
  it("each corner and each side's middle is still its own", () => {
    expect(s.map((p) => pick(p.x, p.y, s))).toEqual(NAMES.slice(0, 4));
    expect([[144, 300], [188, 344], [144, 388], [100, 344]].map(([x, y]) => pick(x, y, s))).toEqual(NAMES.slice(4));
  });
});

process.env.JWT_SECRET = "test-secret-crop-report";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const token = signToken({ code: "pcrop", displayName: "Pcrop" });
const send = async (body: Record<string, unknown>) => {
  const lines: string[] = [];
  const spy = vi.spyOn(console, "log").mockImplementation((...a: unknown[]) => { lines.push(a.map(String).join(" ")); });
  const res = await request(app).post("/api/phone-reports").set("Authorization", `Bearer ${token}`).send(body);
  spy.mockRestore();
  return { status: res.status, line: lines.find((l) => l.startsWith("[phone] ")) || "" };
};
afterEach(() => vi.restoreAllMocks());

describe("the \"crop\" phone report", () => {
  it("says what a finger took, how it ended and its distances", async () => {
    const { status, line } = await send({ what: "crop", kind: "paper", took: "corner", end: "cancel", edge: 9, off: 12, depth: 6, moved: 3, ms: 140, straight: true, n: 1, w: 402 });
    expect(status).toBe(204);
    expect(line).toBe("[phone] Pcrop crop kind=paper took=corner end=cancel edge=9 off=12 depth=6 moved=3 ms=140 straight=true n=1 w=402");
  });
  it("a finger that took nothing", async () => {
    const { line } = await send({ what: "crop", kind: "photo", took: "none", end: "nothing", edge: 60, off: 71, depth: 48, moved: 0, ms: 0, straight: true, n: 2, w: 402 });
    expect(line).toBe("[phone] Pcrop crop kind=photo took=none end=nothing edge=60 off=71 depth=48 moved=0 ms=0 straight=true n=2 w=402");
  });
  it("leaves out a field in the wrong shape, and never logs anyone's words", async () => {
    const { status, line } = await send({ what: "crop", kind: "passport of Pcrop", took: "the top", end: 1, edge: "9", ms: -4, straight: "yes", n: 3, text: "passport number" });
    expect(status).toBe(204);
    expect(line).toBe("[phone] Pcrop crop n=3");
    expect(line).not.toContain("passport");
  });
});
