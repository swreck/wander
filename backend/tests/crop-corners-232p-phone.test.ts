/**
 * Batch 232p: the photo editor's corners under a finger. Ken (Sun Dec 20 2026, about 11:05 PM Vietnam): "Small detail:
 * the paper cropping lines are good. Thank you. But note the corners no longer work. Please make both work. Not urgent.
 * Can add to other work when convenient." Each corner was a circle 28 pt across and each side a strip that started 28 pt
 * from the corner, so a fingertip landing 30 or 50 pt from a corner along its edge took the side, and only that side moved
 * (the browser walk at 402 pt: b232p/crop). The lead's rule: a touch nearer a corner than a side's middle moves the corner
 * (two sides at once); a touch along a side moves that side. lib/cropBox pickHandle decides, on screen points.
 * The walk is the before-and-after; this is the rule itself (it does not exist before the batch).
 */
import { describe, it, expect } from "vitest";

const SRC = process.env.B232P_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const C: any = await import(`${SRC}/lib/cropBox.ts`);

// Ken's 402 pt editor, a phone photo held upright: the box on the photo's edges, 374 × 561 pt from (14, 157)
const box = [{ x: 14, y: 157 }, { x: 388, y: 157 }, { x: 388, y: 718 }, { x: 14, y: 718 }];
const NAMES = ["top-left", "top-right", "bottom-right", "bottom-left", "top side", "right side", "bottom side", "left side"];
const pick = (x: number, y: number, cs = box) => { const h = C.pickHandle(cs, { x, y }); return h === null ? "nothing" : NAMES[h]; };

describe("a fingertip near a corner takes the corner", () => {
  it.each([
    [17, 160, "top-left"], [44, 157, "top-left"], [64, 160, "top-left"], [14, 207, "top-left"], [36, 179, "top-left"], [2, 145, "top-left"],
    [358, 157, "top-right"], [388, 200, "top-right"], [400, 150, "top-right"],
    [388, 680, "bottom-right"], [340, 718, "bottom-right"],
    [14, 690, "bottom-left"], [60, 715, "bottom-left"],
  ])("(%i, %i) → %s", (x, y, want) => { expect(pick(x, y)).toBe(want); });
});

describe("a fingertip along a side, nearer its middle than either corner, takes the side", () => {
  it.each([
    [201, 160, "top side"], [150, 150, "top side"], [260, 170, "top side"],
    [388, 437, "right side"], [380, 360, "right side"],
    [201, 720, "bottom side"],
    [14, 437, "left side"], [30, 520, "left side"],
  ])("(%i, %i) → %s", (x, y, want) => { expect(pick(x, y)).toBe(want); });
});

describe("far from the box's outline: nothing", () => {
  it.each([[201, 437], [120, 300], [300, 600]])("(%i, %i) → nothing", (x, y) => { expect(pick(x, y)).toBe("nothing"); });
});

describe("the box at its smallest (88 pt): each corner and each side's middle is still its own", () => {
  const s = [{ x: 100, y: 300 }, { x: 188, y: 300 }, { x: 188, y: 388 }, { x: 100, y: 388 }];
  it("corners", () => { expect(s.map((p) => pick(p.x, p.y, s))).toEqual(NAMES.slice(0, 4)); });
  it("sides' middles", () => { expect([[144, 300], [188, 344], [144, 388], [100, 344]].map(([x, y]) => pick(x, y, s))).toEqual(NAMES.slice(4)); });
});

describe("a page shot at an angle (free corners): the same rule on its slanted sides", () => {
  const q = [{ x: 60, y: 200 }, { x: 350, y: 170 }, { x: 370, y: 700 }, { x: 30, y: 680 }];
  it("near a corner: the corner; at a side's middle: the side", () => {
    expect(pick(75, 205, q)).toBe("top-left");
    expect(pick(205, 186, q)).toBe("top side");
    expect(pick(360, 435, q)).toBe("right side");
  });
});
