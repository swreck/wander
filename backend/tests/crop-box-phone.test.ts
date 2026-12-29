/**
 * The photo editor's crop box (Batch 218), read straight from the phone's own file.
 * Ken (Dec 17 2026): "Can you add simple crops function to all photos to pull in from sides and corners instead of just
 * each corner individually."
 * What a person does, written before the box was drawn: a photo 1000 wide and 2000 tall opens with the box on its edges.
 * - pull the right side in: only the right side moves, and the box is still a straight box
 * - pull a corner in: its two sides come with it, the other two stay
 * - push a side past the one across from it, or off the photo: it stops
 * - a page shot at an angle: one corner moves by itself; a side carries its two corners
 */
import { describe, it, expect } from "vitest";

const { dragged, boxOf, handleAt, onSide } = await import("../../frontend/src/lib/cropBox.ts");

type P = { x: number; y: number };
const W = 1000, H = 2000, MIN = 150;
const whole: P[] = [{ x: 0, y: 0 }, { x: W, y: 0 }, { x: W, y: H }, { x: 0, y: H }];
const TL = 0, TR = 1, BR = 2, BL = 3, TOP = 4, RIGHT = 5, BOTTOM = 6, LEFT = 7;
const sides = (cs: P[]) => ({ left: cs[0].x, top: cs[0].y, right: cs[2].x, bottom: cs[2].y });
const isBox = (cs: P[]) => cs[0].x === cs[3].x && cs[1].x === cs[2].x && cs[0].y === cs[1].y && cs[2].y === cs[3].y;
const pull = (start: P[], h: number, dx: number, dy: number) => dragged(start, h, dx, dy, true, W, H, MIN);

describe("a simple crop: the box stays straight", () => {
  it("a side moves in and out, and only that side", () => {
    expect(sides(pull(whole, RIGHT, -300, 0))).toEqual({ left: 0, top: 0, right: 700, bottom: H });
    expect(sides(pull(whole, LEFT, 200, 0))).toEqual({ left: 200, top: 0, right: W, bottom: H });
    expect(sides(pull(whole, TOP, 0, 450))).toEqual({ left: 0, top: 450, right: W, bottom: H });
    expect(sides(pull(whole, BOTTOM, 0, -600))).toEqual({ left: 0, top: 0, right: W, bottom: 1400 });
  });
  it("a finger that wanders along a side doesn't move the other sides", () => {
    expect(sides(pull(whole, RIGHT, -300, 480))).toEqual({ left: 0, top: 0, right: 700, bottom: H });
    expect(sides(pull(whole, TOP, -260, 450))).toEqual({ left: 0, top: 450, right: W, bottom: H });
  });
  it("a corner carries its two sides; the other two stay", () => {
    expect(sides(pull(whole, TL, 120, 340))).toEqual({ left: 120, top: 340, right: W, bottom: H });
    expect(sides(pull(whole, TR, -120, 340))).toEqual({ left: 0, top: 340, right: 880, bottom: H });
    expect(sides(pull(whole, BR, -120, -340))).toEqual({ left: 0, top: 0, right: 880, bottom: 1660 });
    expect(sides(pull(whole, BL, 120, -340))).toEqual({ left: 120, top: 0, right: W, bottom: 1660 });
  });
  it("is a straight box after every pull, of every handle", () => {
    let cs = whole;
    for (const [h, dx, dy] of [[TL, 90, 70], [RIGHT, -210, 33], [BOTTOM, 14, -400], [BL, 50, -75], [TOP, -9, 120], [TR, -40, 60], [LEFT, 30, 900], [BR, -65, -20]] as const) {
      cs = pull(cs, h, dx, dy);
      expect(isBox(cs)).toBe(true);
    }
    expect(sides(cs)).toEqual({ left: 170, top: 250, right: 685, bottom: 1505 });
  });
  it("a side stops at the photo's edge", () => {
    const inside = pull(pull(whole, TL, 200, 200), BR, -200, -200);
    expect(sides(pull(inside, RIGHT, 5000, 0)).right).toBe(W);
    expect(sides(pull(inside, LEFT, -5000, 0)).left).toBe(0);
    expect(sides(pull(inside, TOP, 0, -5000)).top).toBe(0);
    expect(sides(pull(inside, BOTTOM, 0, 5000)).bottom).toBe(H);
    expect(sides(pull(inside, TL, -5000, -5000))).toEqual({ left: 0, top: 0, right: 800, bottom: 1800 });
  });
  it("a side stops short of the one across from it, never past it", () => {
    expect(sides(pull(whole, RIGHT, -5000, 0))).toEqual({ left: 0, top: 0, right: MIN, bottom: H });
    expect(sides(pull(whole, LEFT, 5000, 0))).toEqual({ left: W - MIN, top: 0, right: W, bottom: H });
    expect(sides(pull(whole, TOP, 0, 5000))).toEqual({ left: 0, top: H - MIN, right: W, bottom: H });
    expect(sides(pull(whole, BR, -5000, -5000))).toEqual({ left: 0, top: 0, right: MIN, bottom: MIN });
  });
  it("a photo smaller than the least box is still a box, and doesn't grow", () => {
    const tiny: P[] = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 80 }, { x: 0, y: 80 }];
    const cs = dragged(tiny, 5, -60, 0, true, 100, 80, MIN);
    expect(sides(cs)).toEqual({ left: 0, top: 0, right: 100, bottom: 80 });
  });
  it("untouched, the box is the whole photo: Save loses nothing", () => {
    expect(pull(whole, RIGHT, 0, 0)).toEqual(whole);
  });
});

describe("a page shot at an angle: the corners are free", () => {
  const free = (start: P[], h: number, dx: number, dy: number) => dragged(start, h, dx, dy, false, W, H, MIN);
  it("a corner moves by itself", () => {
    const cs = free(whole, TL, 140, 90);
    expect(cs).toEqual([{ x: 140, y: 90 }, whole[1], whole[2], whole[3]]);
  });
  it("a corner stops at the photo's edge", () => {
    expect(free(whole, BR, 400, 400)[2]).toEqual({ x: W, y: H });
    expect(free(whole, TL, -400, -400)[0]).toEqual({ x: 0, y: 0 });
  });
  // (Batch 258: a side moves square to itself, in and out only; until then it went wherever the finger went. Its own
  // cases: b258-phone)
  it("a side carries its two corners, the slant between them kept", () => {
    const page: P[] = [{ x: 200, y: 300 }, { x: 800, y: 240 }, { x: 860, y: 1700 }, { x: 140, y: 1760 }];
    const cs = free(page, TOP, 30, 100);
    expect(cs[1].x - cs[0].x).toBeCloseTo(600, 6);
    expect(cs[1].y - cs[0].y).toBeCloseTo(-60, 6);
    expect(cs[0].y).toBeGreaterThan(390);
    expect(cs.slice(2)).toEqual(page.slice(2));
  });
  it("a side stops when either of its corners reaches the photo's edge, and keeps its slant", () => {
    const page: P[] = [{ x: 200, y: 300 }, { x: 800, y: 240 }, { x: 860, y: 1700 }, { x: 140, y: 1760 }];
    const cs = free(page, TOP, 0, -5000);
    expect(cs[0].y).toBeCloseTo(60, 6);
    expect(cs[1].y).toBeCloseTo(0, 6);
  });
});

describe("where the handles sit, and going back to a simple crop", () => {
  it("a corner's handle is on its corner; a side's is at its middle", () => {
    const cs = pull(whole, TL, 200, 400);
    expect(handleAt(cs, TL)).toEqual({ x: 200, y: 400 });
    expect(handleAt(cs, TOP)).toEqual({ x: 600, y: 400 });
    expect(handleAt(cs, RIGHT)).toEqual({ x: W, y: 1200 });
    expect(handleAt(cs, BOTTOM)).toEqual({ x: 600, y: H });
    expect(handleAt(cs, LEFT)).toEqual({ x: 200, y: 1200 });
  });
  it("the magnifier follows the finger along a side, and stops at the side's ends", () => {
    const cs = pull(whole, TL, 200, 400);
    expect(onSide(cs, TOP, { x: 730, y: 415 })).toEqual({ x: 730, y: 400 });
    expect(onSide(cs, RIGHT, { x: 990, y: 1810 })).toEqual({ x: W, y: 1810 });
    expect(onSide(cs, TOP, { x: 50, y: 380 })).toEqual({ x: 200, y: 400 });
    expect(onSide(cs, LEFT, { x: 190, y: 5000 })).toEqual({ x: 200, y: H });
  });
  it("back to a simple crop is the straight box around the four corners", () => {
    const page: P[] = [{ x: 200, y: 300 }, { x: 800, y: 240 }, { x: 860, y: 1700 }, { x: 140, y: 1760 }];
    expect(sides(boxOf(page))).toEqual({ left: 140, top: 240, right: 860, bottom: 1760 });
    expect(isBox(boxOf(page))).toBe(true);
  });
});
