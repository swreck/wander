/**
 * Batch 219 (Dec 2026): the phone's side of a trip photo's crop, read straight from the phone's own files. Ken (Dec 17
 * 2026): "Can you add simple crops function to all photos to pull in from sides and corners instead of just each corner
 * individually."
 * Written before the code, from Ken in Hanoi cropping a photo, then opening Crop on it again:
 * - the box he saved is kept as parts of the whole photo, so it comes back where he left it on the first picture;
 * - a box pulled back out to the photo's edges is the whole photo (then the first picture is put back, nothing re-made);
 * - after a crop the photo's address changes only by its version, so a photo already on someone's screen stays on it
 *   while the new picture comes (it must never drop out of the list and close their viewer).
 */
import { describe, it, expect } from "vitest";

const { toFrac, fromFrac, isWhole, sameFrac } = await import("../../frontend/src/lib/cropBox.ts");
const { showKey } = await import("../../frontend/src/lib/tripPhotos.ts");

const W = 1800, H = 1350;

describe("the box, as parts of the whole photo", () => {
  it("goes there and back on the first picture, at any size", () => {
    const cs = [{ x: 0, y: 135 }, { x: 1260, y: 135 }, { x: 1260, y: 1080 }, { x: 0, y: 1080 }];
    const f = toFrac(cs, W, H);
    expect(f).toEqual({ l: 0, t: 0.1, r: 0.7, b: 0.8 });
    expect(fromFrac(f, W, H)).toEqual(cs);
    // (the crop screen works on the picture at its own size: half as big, the same box)
    expect(fromFrac(f, 900, 675)).toEqual(cs.map((p) => ({ x: p.x / 2, y: p.y / 2 })));
  });
  it("never leaves the photo, and keeps four places after the point", () => {
    const f = toFrac([{ x: -5, y: -5 }, { x: 1900, y: -5 }, { x: 1900, y: 1400 }, { x: -5, y: 1400 }], W, H);
    expect(f).toEqual({ l: 0, t: 0, r: 1, b: 1 });
    const g = toFrac([{ x: 1, y: 1 }, { x: 1199, y: 1 }, { x: 1199, y: 899 }, { x: 1, y: 899 }], W, H);
    for (const v of Object.values(g)) expect(String(v).replace(/^0\.|^1$|^0$/, "").length).toBeLessThanOrEqual(4);
  });
  it("a box on the photo's edges, or within a hair of them, is the whole photo; one pulled in is not", () => {
    expect(isWhole({ l: 0, t: 0, r: 1, b: 1 })).toBe(true);
    expect(isWhole({ l: 0.0004, t: 0, r: 0.9995, b: 1 })).toBe(true);
    expect(isWhole({ l: 0, t: 0, r: 0.97, b: 1 })).toBe(false);
    expect(isWhole(null)).toBe(true);
  });
  it("the same box saved again is the same box", () => {
    expect(sameFrac({ l: 0, t: 0.1, r: 0.7, b: 0.8 }, { l: 0, t: 0.1, r: 0.7001, b: 0.8 })).toBe(true);
    expect(sameFrac({ l: 0, t: 0.1, r: 0.7, b: 0.8 }, { l: 0, t: 0.1, r: 0.6, b: 0.8 })).toBe(false);
    expect(sameFrac(null, { l: 0, t: 0, r: 1, b: 1 })).toBe(true);
  });
});

describe("a photo already on someone's screen stays on it while its new picture comes", () => {
  it("the address before and after a crop counts as the same photo; another day's or person's link does not", () => {
    const before = "/api/trip-photos/image/cabc/thumb?t=aaa.bbb.ccc";
    expect(showKey(`${before}&v=1766400000000`)).toBe(showKey(before));
    expect(showKey(`${before}&v=1766400000000`)).toBe(showKey(`${before}&v=1766400999999`));
    expect(showKey("/api/trip-photos/image/cabc/thumb?t=ddd.eee.fff")).not.toBe(showKey(before));
  });
});
