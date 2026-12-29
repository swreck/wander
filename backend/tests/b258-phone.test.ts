/**
 * Batch 258: a paper's crop box has eight points, and each does one thing. Ken (Tue Dec 29 2026, about 4:45 PM Vietnam):
 * "My expectation is that there are eight active points in the crop box. The active points in the middle of each side
 * move the entire side. The active points in the corner move only that corner in exactly the way you originally
 * implemented it. Right now, when I move the active point in the side, it moves the side appropriately. When I move the
 * corner, it moves the entire side also. The idea is the points in the middle of a side are quick and allow the
 * elimination of the content outside the box, but for something that is off-centre or askew, the corners allow that to be
 * fixed."
 * Written before the code, on a photo 1000 wide and 2000 tall, the box pulled in to (100, 200)–(900, 1800):
 * - a side's middle moves that side in and out and nothing else, however the finger wanders; the box is still a box
 * - it stops at the photo's edge, and short of the side across from it
 * - a corner moves by itself: the other three stay
 * - on a page already askew, a side moves square to itself and keeps its slant
 * - a finger well along a side, away from the corner, takes the side: a corner is taken near the corner only
 */
import { describe, it, expect } from "vitest";

const C: any = await import("../../frontend/src/lib/cropBox.ts");
type P = { x: number; y: number };
const W = 1000, H = 2000, MIN = 150;
const box: P[] = [{ x: 100, y: 200 }, { x: 900, y: 200 }, { x: 900, y: 1800 }, { x: 100, y: 1800 }];
const TL = 0, BR = 2, TOP = 4, RIGHT = 5, BOTTOM = 6, LEFT = 7;
const paper = (start: P[], h: number, dx: number, dy: number): P[] => C.dragged(start, h, dx, dy, false, W, H, MIN);
const round = (cs: P[]) => cs.map((p) => ({ x: Math.round(p.x * 100) / 100 + 0, y: Math.round(p.y * 100) / 100 + 0 }));

describe("a side's middle moves that side in and out, and nothing else", () => {
  it("the top, with a finger that wanders sideways", () => {
    expect(round(paper(box, TOP, 37, 120))).toEqual([{ x: 100, y: 320 }, { x: 900, y: 320 }, box[2], box[3]]);
  });
  it("the right, the bottom and the left", () => {
    expect(round(paper(box, RIGHT, -80, 55))).toEqual([box[0], { x: 820, y: 200 }, { x: 820, y: 1800 }, box[3]]);
    expect(round(paper(box, BOTTOM, -41, -300))).toEqual([box[0], box[1], { x: 900, y: 1500 }, { x: 100, y: 1500 }]);
    expect(round(paper(box, LEFT, 60, -77))).toEqual([{ x: 160, y: 200 }, box[1], box[2], { x: 160, y: 1800 }]);
  });
  it("the box is still a straight box after every side", () => {
    let cs = box;
    for (const [h, dx, dy] of [[TOP, 9, 40], [RIGHT, -30, 12], [BOTTOM, 5, -66], [LEFT, 22, -8]]) cs = paper(cs, h, dx, dy);
    expect(C.isBox(cs)).toBe(true);
  });
  it("stops at the photo's edge", () => {
    expect(round(paper(box, TOP, 0, -5000))[0]).toEqual({ x: 100, y: 0 });
    expect(round(paper(box, RIGHT, 5000, 0))[1]).toEqual({ x: 1000, y: 200 });
  });
  it("stops short of the side across from it", () => {
    expect(round(paper(box, TOP, 0, 5000))[0]).toEqual({ x: 100, y: 1650 });
    expect(round(paper(box, LEFT, 5000, 0))[0]).toEqual({ x: 750, y: 200 });
  });
});

describe("a corner moves by itself", () => {
  it("the other three stay where they were", () => {
    expect(paper(box, TL, 140, 90)).toEqual([{ x: 240, y: 290 }, box[1], box[2], box[3]]);
    expect(paper(box, BR, -60, -25)).toEqual([box[0], box[1], { x: 840, y: 1775 }, box[3]]);
  });
  it("and the box is then no longer a straight box", () => {
    expect(C.isBox(box)).toBe(true);
    expect(C.isBox(paper(box, TL, 140, 90))).toBe(false);
    expect(C.isBox(paper(box, TL, 0.3, -0.3))).toBe(true);
  });
});

describe("a page already askew: a side moves square to itself", () => {
  const page: P[] = [{ x: 200, y: 300 }, { x: 800, y: 240 }, { x: 860, y: 1700 }, { x: 140, y: 1760 }];
  it("both its corners go the same way, across the side, and the other two stay", () => {
    const cs = paper(page, TOP, 30, 100);
    const a = { x: cs[0].x - page[0].x, y: cs[0].y - page[0].y }, b = { x: cs[1].x - page[1].x, y: cs[1].y - page[1].y };
    expect(a.x).toBeCloseTo(b.x, 6); expect(a.y).toBeCloseTo(b.y, 6);
    expect(a.x * 600 + a.y * -60).toBeCloseTo(0, 6);
    expect(Math.hypot(a.x, a.y)).toBeCloseTo(102.49, 1);
    expect(cs.slice(2)).toEqual(page.slice(2));
  });
  it("a corner that reaches the photo's edge stays on it, and the side goes on until its other corner is there too", () => {
    const cs = paper(page, TOP, 0, -5000);
    expect(cs[0].y).toBeCloseTo(0, 6);
    expect(cs[1].y).toBeCloseTo(0, 6);
    expect(cs[1].x - cs[0].x).toBeCloseTo(600, 6);
    expect(cs[0].x).toBeGreaterThan(165);
  });
  // (found by the look at production, Dec 29: one corner moved, and the side beside it, its other corner still on the
  // photo's own corner, would not move at all: square to the slanted side was a hair off the photo for that corner)
  it("a side whose other corner sits on the photo's own corner still moves in", () => {
    const one: P[] = [{ x: 140, y: 90 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
    const top = paper(one, TOP, 0, 100);
    expect(top[0].y).toBeGreaterThan(185);
    expect(top[1].y).toBeGreaterThan(95);
    expect(top[1].x).toBe(W);
    expect(top.slice(2)).toEqual(one.slice(2));
    const left = paper(one, LEFT, 100, 0);
    expect(left[0].x).toBeGreaterThan(235);
    expect(left[3].x).toBeGreaterThan(95);
    expect(left[3].y).toBe(H);
  });
  it("and no corner ever leaves the photo", () => {
    const one: P[] = [{ x: 140, y: 90 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
    for (const h of [TOP, RIGHT, BOTTOM, LEFT]) for (const [dx, dy] of [[5000, 0], [-5000, 0], [0, 5000], [0, -5000], [700, -900]]) {
      for (const p of paper(one, h, dx, dy)) { expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(W); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(H); }
    }
  });
});

describe("which point a finger takes, on Ken's 402 pt screen", () => {
  // the box on the photo's edges: 346 by 519 pt from (28, 157)
  const s: P[] = [{ x: 28, y: 157 }, { x: 374, y: 157 }, { x: 374, y: 676 }, { x: 28, y: 676 }];
  const NAMES = ["top-left", "top-right", "bottom-right", "bottom-left", "top side", "right side", "bottom side", "left side"];
  const pick = (x: number, y: number, cs = s) => { const h = C.pickHandle(cs, { x, y }); return h === null ? "nothing" : NAMES[h]; };
  it.each([
    [128, 160, "top side"], [100, 150, "top side"], [300, 165, "top side"],
    [30, 257, "left side"], [370, 560, "right side"], [274, 670, "bottom side"],
  ])("well along a side, away from the corner: (%i, %i) → %s", (x, y, want) => { expect(pick(x, y)).toBe(want); });
  it.each([
    [78, 160, "top-left"], [30, 207, "top-left"], [324, 157, "top-right"], [370, 630, "bottom-right"], [62, 191, "top-left"],
  ])("near a corner: (%i, %i) → %s", (x, y, want) => { expect(pick(x, y)).toBe(want); });
  it("on a small box each corner keeps a third of a side, and the middle is the side's", () => {
    const small: P[] = [{ x: 100, y: 300 }, { x: 188, y: 300 }, { x: 188, y: 388 }, { x: 100, y: 388 }];
    expect(pick(120, 300, small)).toBe("top-left");
    expect(pick(134, 300, small)).toBe("top side");
    expect(pick(154, 300, small)).toBe("top side");
    expect(pick(168, 300, small)).toBe("top-right");
  });
});
