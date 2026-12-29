/**
 * The crop box of the photo editor (PaperEdit). Ken (Dec 17 2026): "Can you add simple crops function to all photos to
 * pull in from sides and corners instead of just each corner individually."
 * Four corners in order (top-left, top-right, bottom-right, bottom-left) and eight handles: 0 to 3 the corners, 4 to 7
 * the sides (top, right, bottom, left). Everything here is in the photo's own pixels; no screen, no React.
 * A paper's box (Batch 258). Ken (Dec 29 2026): "My expectation is that there are eight active points in the crop box.
 * The active points in the middle of each side move the entire side. The active points in the corner move only that
 * corner in exactly the way you originally implemented it… The idea is the points in the middle of a side are quick and
 * allow the elimination of the content outside the box, but for something that is off-centre or askew, the corners allow
 * that to be fixed." So a paper is always "not straight" below; a trip photo keeps the straight box.
 */
export type P = { x: number; y: number };

/** The two corners each side runs between: top, right, bottom, left */
export const SIDES: [number, number][] = [[0, 1], [1, 2], [2, 3], [3, 0]];

/** Where a handle sits: a corner on its corner, a side at its middle */
export function handleAt(cs: P[], h: number): P {
  if (h < 4) return cs[h];
  const [a, b] = SIDES[h - 4];
  return { x: (cs[a].x + cs[b].x) / 2, y: (cs[a].y + cs[b].y) / 2 };
}

/** Are the four corners a straight box, to half a pixel? Such a box is cut from the photo; any other shape is un-tilted */
export function isBox(cs: P[]): boolean {
  const near = (a: number, b: number) => Math.abs(a - b) <= 0.5;
  return near(cs[0].y, cs[1].y) && near(cs[2].y, cs[3].y) && near(cs[0].x, cs[3].x) && near(cs[1].x, cs[2].x);
}

/** The straight box that holds all four corners */
export function boxOf(cs: P[]): P[] {
  const l = Math.min(...cs.map((p) => p.x)), r = Math.max(...cs.map((p) => p.x));
  const t = Math.min(...cs.map((p) => p.y)), b = Math.max(...cs.map((p) => p.y));
  return [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }];
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(Math.max(lo, hi), v));

/**
 * The corners after handle `h` has moved by (dx, dy) from where `start` had them, inside a photo `w` by `ht`.
 * straight: the box stays a straight box. A corner carries its two sides; a side moves in and out only. No side comes
 *   closer than `min` to the one across from it, and none leaves the photo.
 * not straight (a paper): a corner moves by itself. A side carries its two corners square to itself, in and out only, so
 *   a finger that wanders along it bends nothing; it stops `min` short of the side across, and a corner that meets the
 *   photo's edge stays on it while the side goes on until its other corner is there too.
 */
export function dragged(start: P[], h: number, dx: number, dy: number, straight: boolean, w: number, ht: number, min: number): P[] {
  if (straight) {
    const [tl, , br] = boxOf(start);
    let l = tl.x, t = tl.y, r = br.x, b = br.y;
    const gapX = Math.min(min, r - l), gapY = Math.min(min, b - t);
    if (h === 0 || h === 3 || h === 7) l = clamp(l + dx, 0, r - gapX);
    if (h === 1 || h === 2 || h === 5) r = clamp(r + dx, l + gapX, w);
    if (h === 0 || h === 1 || h === 4) t = clamp(t + dy, 0, b - gapY);
    if (h === 2 || h === 3 || h === 6) b = clamp(b + dy, t + gapY, ht);
    return [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }];
  }
  if (h < 4) return start.map((p, i) => (i === h ? { x: clamp(p.x + dx, 0, w), y: clamp(p.y + dy, 0, ht) } : p));
  const [a, b] = SIDES[h - 4];
  const vx = start[b].x - start[a].x, vy = start[b].y - start[a].y, len = Math.hypot(vx, vy);
  if (!len) return start;
  // (across the side: for the top of a straight box this is straight down)
  const nx = -vy / len || 0, ny = vx / len || 0;
  // (how far each corner can go before it meets the photo's edge. The side goes on until BOTH have met it: a corner
  // already on the edge stays on it and slides along it. Until Dec 29 the side stopped with the first, so after one
  // corner had moved, the side beside it, its other corner on the photo's own corner, could not move at all.)
  const reach = (i: number) => {
    let l = -Infinity, u = Infinity;
    for (const [from, step, max] of [[start[i].x, nx, w], [start[i].y, ny, ht]]) {
      if (Math.abs(step) < 1e-9) continue;
      const m0 = -from / step, m1 = (max - from) / step;
      l = Math.max(l, Math.min(m0, m1)); u = Math.min(u, Math.max(m0, m1));
    }
    return [l, u];
  };
  const ra = reach(a), rb = reach(b);
  let lo = Math.min(ra[0], rb[0]), hi = Math.max(ra[1], rb[1]);
  // (how far across the two other corners are: the side stops `min` short of the nearer one)
  const across = [0, 1, 2, 3].filter((i) => i !== a && i !== b).map((i) => (start[i].x - start[a].x) * nx + (start[i].y - start[a].y) * ny);
  if (across.every((d) => d > 0)) hi = Math.min(hi, Math.max(0, Math.min(...across) - min));
  else if (across.every((d) => d < 0)) lo = Math.max(lo, Math.min(0, Math.max(...across) + min));
  const m = Math.max(Math.min(lo, 0), Math.min(Math.max(hi, 0), dx * nx + dy * ny));
  return start.map((p, i) => (i === a || i === b ? { x: clamp(p.x + m * nx, 0, w), y: clamp(p.y + m * ny, 0, ht) } : p));
}

/** How near the box's outline a finger must land to take hold of it, on screen: a side, and a corner from inside or
 *  outside it. Batch 257 (Ken, Dec 29 2026: "A detail: corners don't work on the paper photo"): 26 and 40 until then, which a
 *  made-up fingertip 22 pt in always met and a real one, landing deeper inside the box, did not. */
export const SIDE_REACH = 34, CORNER_REACH = 60;

/**
 * Which handle a finger at `p` takes hold of, the corners `cs` and `p` both on screen; null for none (Batch 232p). Ken (Sun
 * Dec 20 2026, about 11:05 PM Vietnam): "the paper cropping lines are good. Thank you. But note the corners no longer work.
 * Please make both work." Each corner was a circle 28 pt across and each side a strip starting 28 pt from the corner, so a
 * fingertip landing 30 or 50 pt from a corner along its edge took the side, and only that side moved. The lead's rule
 * then: a touch nearer a corner than the side's middle moves the corner. Batch 258 (a paper's corner now moves by itself,
 * so a corner taken by mistake bends the box): along a side, the corner is taken within CORNER_REACH of it and never
 * more than a third of that side; the rest of the side is the side's. Near means within SIDE_REACH of the side, or
 * CORNER_REACH of the corner (a finger just outside the box); a touch deeper inside the box, or farther outside it, takes
 * nothing. Off the sides a corner's reach is never more than 0.45 of the box's shorter side, so the middle of a small
 * box still takes nothing.
 */
export function pickHandle(cs: P[], p: P, sideReach = SIDE_REACH, cornerReach = CORNER_REACH): number | null {
  const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
  let side = -1, sideD = Infinity;
  for (let s = 0; s < 4; s++) {
    const q = onSide(cs, s + 4, p), d = dist(p, q);
    if (d < sideD) { side = s; sideD = d; }
  }
  let corner = 0;
  for (let i = 1; i < 4; i++) if (dist(p, cs[i]) < dist(p, cs[corner])) corner = i;
  const shorter = Math.min(...SIDES.map(([i, j]) => dist(cs[i], cs[j])));
  if (sideD > sideReach) return dist(p, cs[corner]) <= Math.min(cornerReach, shorter * 0.45) ? corner : null;
  const [a, b] = SIDES[side], end = dist(p, cs[a]) <= dist(p, cs[b]) ? a : b;
  return dist(p, cs[end]) <= Math.min(cornerReach, dist(cs[a], cs[b]) / 3) ? end : side + 4;
}

/**
 * A trip photo's box as parts of its first picture (Batch 219): left, top, right, bottom, each 0 to 1, four places after
 * the point. Kept by Wander, so the crop screen opens again with the box where it was left, whatever size the picture is
 * worked at.
 */
export type Frac = { l: number; t: number; r: number; b: number };
const four = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 10_000) / 10_000;
export function toFrac(cs: P[], w: number, h: number): Frac {
  const [tl, , br] = boxOf(cs);
  return { l: four(tl.x / w), t: four(tl.y / h), r: four(br.x / w), b: four(br.y / h) };
}
export function fromFrac(f: Frac, w: number, h: number): P[] {
  const l = f.l * w, t = f.t * h, r = f.r * w, b = f.b * h;
  return [{ x: l, y: t }, { x: r, y: t }, { x: r, y: b }, { x: l, y: b }];
}
/** The box on the photo's edges, or within a hair of them (null: no box, the whole photo) */
export function isWhole(f: Frac | null | undefined): boolean {
  return !f || (f.l <= 0.001 && f.t <= 0.001 && f.r >= 0.999 && f.b >= 0.999);
}
/** The same box, to a hair (null and the whole photo are the same) */
export function sameFrac(a: Frac | null | undefined, b: Frac | null | undefined): boolean {
  if (isWhole(a) || isWhole(b)) return isWhole(a) && isWhole(b);
  return Math.abs(a!.l - b!.l) <= 0.001 && Math.abs(a!.t - b!.t) <= 0.001 && Math.abs(a!.r - b!.r) <= 0.001 && Math.abs(a!.b - b!.b) <= 0.001;
}

/** The point of side `h` nearest to `p`: the magnifier follows the finger along the side it is moving */
export function onSide(cs: P[], h: number, p: P): P {
  const [i, j] = SIDES[h - 4], a = cs[i], b = cs[j];
  const vx = b.x - a.x, vy = b.y - a.y, len2 = vx * vx + vy * vy;
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / len2)) : 0;
  return { x: a.x + vx * t, y: a.y + vy * t };
}
