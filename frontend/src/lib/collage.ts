/**
 * A collage from trip photos (Batch 247, Dec 2026): the layouts, how photos go into frames, how a photo moves inside its
 * frame, the day's line, and the day's collage Wander makes for the person. components/CollageMaker.tsx draws it;
 * backend/tests/collage-phone.test.ts checks it. Ken (Dec 24 2026): "Yes on collage" and "make photos impress me."
 * Pure: no screen, no storage, no request.
 */
import { dayHeading, type PagePhoto } from "./photosPage";

/** A frame, as parts of the collage's square of photos: left, top, width, height, each 0 to 1 */
export type Frame = { x: number; y: number; w: number; h: number };
export type Layout = { id: string; frames: Frame[] };

/** The most photos one collage holds */
export const MOST = 9;
/** The gap between frames, and around them, as a part of the collage's width */
export const GAP = 0.01;
/** The band under the photos that holds the day and city, as a part of the width; its words' size likewise */
export const BAND = 0.075, BAND_TYPE = 0.031;
/** The light colour of the gaps and the band */
export const PAPER = "#fbfaf7";
/** The saved picture's longest side */
export const LONGEST = 2048;

// (rows of frames, each row as tall as the others or as `heights` say; frames in a row equally wide. Frames are listed
// left to right, top to bottom: the order they are read in, and filled in)
function rows(counts: number[], heights?: number[]): Frame[] {
  const hs = heights || counts.map(() => 1 / counts.length);
  const out: Frame[] = [];
  let y = 0;
  counts.forEach((n, r) => { for (let i = 0; i < n; i++) out.push({ x: i / n, y, w: 1 / n, h: hs[r] }); y += hs[r]; });
  return out;
}
function cols(counts: number[], widths?: number[]): Frame[] {
  const ws = widths || counts.map(() => 1 / counts.length);
  const out: Frame[] = [];
  let x = 0;
  counts.forEach((n, c) => { for (let i = 0; i < n; i++) out.push({ x, y: i / n, w: ws[c], h: 1 / n }); x += ws[c]; });
  return reading(out);
}
const reading = (fs: Frame[]) => [...fs].sort((a, b) => (Math.abs(a.y - b.y) > 1e-9 ? a.y - b.y : a.x - b.x));
const T = 1 / 3, TT = 2 / 3;

/** For each count from 2 to 9, its layouts, the most pleasing first */
export const LAYOUTS: Record<number, Layout[]> = {
  2: [
    { id: "2-side", frames: cols([1, 1]) },
    { id: "2-stack", frames: rows([1, 1]) },
  ],
  3: [
    { id: "3-big-left", frames: cols([1, 2], [TT, T]) },
    { id: "3-big-top", frames: rows([1, 2], [0.6, 0.4]) },
    { id: "3-columns", frames: cols([1, 1, 1]) },
    { id: "3-rows", frames: rows([1, 1, 1]) },
  ],
  4: [
    { id: "4-grid", frames: rows([2, 2]) },
    { id: "4-big-top", frames: rows([1, 3], [TT, T]) },
    { id: "4-big-left", frames: cols([1, 3], [TT, T]) },
  ],
  5: [
    { id: "5-two-three", frames: rows([2, 3]) },
    { id: "5-big-left", frames: cols([1, 2, 2], [0.5, 0.25, 0.25]) },
    { id: "5-big-top", frames: rows([1, 4], [0.6, 0.4]) },
  ],
  6: [
    { id: "6-big-corner", frames: reading([{ x: 0, y: 0, w: TT, h: TT }, { x: TT, y: 0, w: T, h: T }, { x: TT, y: T, w: T, h: T }, { x: 0, y: TT, w: T, h: T }, { x: T, y: TT, w: T, h: T }, { x: TT, y: TT, w: T, h: T }]) },
    { id: "6-three-two", frames: rows([3, 3]) },
    { id: "6-two-three", frames: rows([2, 2, 2]) },
  ],
  7: [
    { id: "7-big-top", frames: rows([1, 3, 3], [0.5, 0.25, 0.25]) },
    { id: "7-two-three-two", frames: rows([2, 3, 2]) },
    { id: "7-three-four", frames: rows([3, 4]) },
  ],
  8: [
    { id: "8-three-two-three", frames: rows([3, 2, 3]) },
    { id: "8-four-four", frames: rows([4, 4]) },
    { id: "8-two-four-two", frames: rows([2, 4, 2]) },
  ],
  9: [
    { id: "9-grid", frames: rows([3, 3, 3]) },
    { id: "9-four-one-four", frames: rows([4, 1, 4]) },
  ],
};
export const layoutsFor = (n: number): Layout[] => LAYOUTS[n] || [];

const area = (f: Frame) => f.w * f.h;
/** The one frame larger than every other, or null when none is */
export function largestFrame(l: Layout): number | null {
  let best = 0;
  for (let i = 1; i < l.frames.length; i++) if (area(l.frames[i]) > area(l.frames[best])) best = i;
  return l.frames.some((f, i) => i !== best && area(f) >= area(l.frames[best]) - 1e-9) ? null : best;
}

/** How much of a photo (width ÷ height) a frame cuts away when the photo fills it: 0 nothing, toward 1 nearly all */
export function cutOf(aspect: number, f: Frame): number {
  const fa = f.w / f.h, a = aspect > 0 && Number.isFinite(aspect) ? aspect : 4 / 3;
  return 1 - Math.min(a, fa) / Math.max(a, fa);
}

/** What the time order may cost before a photo goes elsewhere: two photos of nearly one shape keep their order */
const TOLERANCE = 0.01;

/**
 * The photos (by their place in the order taken, each by its width ÷ height) in a layout's frames so that the least is
 * cut: tall photos to tall frames. Where moving a photo would save nothing, the order taken stands. `pin` puts one photo
 * in one frame (the day's top pick in the largest). `order[frame]` is the photo there.
 */
export function arrange(l: Layout, aspects: number[], pin?: { frame: number; photo: number }): { order: number[]; cut: number } {
  const n = l.frames.length;
  if (aspects.length !== n) throw new Error("one photo for each frame");
  const ok = (i: number, j: number) => !pin || (i === pin.frame ? j === pin.photo : j !== pin.photo);
  const memo = new Map<number, number>();
  // (the least cut for the frames still empty, frame by frame, given the photos already placed)
  const rest = (mask: number, i: number): number => {
    if (i === n) return 0;
    const had = memo.get(mask);
    if (had !== undefined) return had;
    let best = Infinity;
    for (let j = 0; j < n; j++) if (!(mask & (1 << j)) && ok(i, j)) best = Math.min(best, cutOf(aspects[j], l.frames[i]) + rest(mask | (1 << j), i + 1));
    memo.set(mask, best);
    return best;
  };
  const least = rest(0, 0);
  const order: number[] = [];
  let mask = 0, spent = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (mask & (1 << j) || !ok(i, j)) continue;
      const c = cutOf(aspects[j], l.frames[i]);
      if (spent + c + rest(mask | (1 << j), i + 1) <= least + TOLERANCE + 1e-12) { order.push(j); mask |= 1 << j; spent += c; break; }
    }
  }
  return { order, cut: spent };
}

/**
 * Wander's first layout for these photos: of the count's layouts, the one that cuts least (the first listed on a tie).
 * `top`: the photo that takes the largest frame (the day's collage), so only layouts with one largest frame are weighed.
 */
export function firstLayout(aspects: number[], top?: number): { layout: number; order: number[] } {
  const ls = layoutsFor(aspects.length);
  let best = { layout: 0, order: [] as number[], cut: Infinity };
  const heroes = ls.some((l) => largestFrame(l) !== null);
  ls.forEach((l, k) => {
    const big = largestFrame(l);
    if (top !== undefined && heroes && big === null) return;
    const r = arrange(l, aspects, top !== undefined ? { frame: big ?? 0, photo: top } : undefined);
    if (r.cut < best.cut - TOLERANCE) best = { layout: k, order: r.order, cut: r.cut };
  });
  return { layout: best.layout, order: best.order };
}
/** The photos in another layout, fitted the same way (the top pick still in its largest frame) */
export function refit(layout: Layout, aspects: number[], top?: number): number[] {
  const big = largestFrame(layout);
  return arrange(layout, aspects, top !== undefined ? { frame: big ?? 0, photo: top } : undefined).order;
}

/** Shuffle: the photos change places, never into the order already showing. `rand` gives 0 to 1. */
export function shuffled(order: number[], rand: () => number = Math.random): number[] {
  if (order.length < 2) return [...order];
  for (let tries = 0; tries < 20; tries++) {
    const o = [...order];
    for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
    if (o.some((v, i) => v !== order[i])) return o;
  }
  return [...order.slice(1), order[0]];
}

/** Where a photo sits in its frame: 0 to 1 across what the frame cannot show (0.5, 0.5 is the middle) */
export type Focus = { x: number; y: number };
export const MIDDLE: Focus = { x: 0.5, y: 0.5 };
/** The part of the photo (pw × ph) a frame (fw × fh) shows, the photo filling it, at `focus` */
export function coverRect(pw: number, ph: number, fw: number, fh: number, focus: Focus = MIDDLE): { sx: number; sy: number; sw: number; sh: number; scale: number } {
  const scale = Math.max(fw / pw, fh / ph);
  const sw = fw / scale, sh = fh / scale;
  const c = (v: number) => Math.max(0, Math.min(1, v));
  return { sx: (pw - sw) * c(focus.x), sy: (ph - sh) * c(focus.y), sw, sh, scale };
}
/** A finger's move (dx, dy, on screen) on a photo in its frame (both on screen): the photo follows it, never so far that
 *  an edge of the frame shows empty */
export function dragFocus(from: Focus, dx: number, dy: number, pw: number, ph: number, fw: number, fh: number): Focus {
  const scale = Math.max(fw / pw, fh / ph);
  const spareX = pw * scale - fw, spareY = ph * scale - fh;
  const c = (v: number) => Math.max(0, Math.min(1, v));
  return { x: spareX > 0.5 ? c(from.x - dx / spareX) : 0.5, y: spareY > 0.5 ? c(from.y - dy / spareY) : 0.5 };
}

/** The collage's size: its width, its height, and the band's height when the day's line is on */
export function collageSize(line: boolean, longest = LONGEST): { w: number; h: number; band: number } {
  if (!line) return { w: longest, h: longest, band: 0 };
  const w = Math.round(longest / (1 + BAND));
  return { w, h: longest, band: longest - w };
}
/** Each frame on a collage `w` wide: the photos' square with a gap around and between them */
export function frameRects(l: Layout, w: number): { x: number; y: number; w: number; h: number }[] {
  const g = w * GAP, e = 1e-6;
  return l.frames.map((f) => {
    const left = f.x * w + (f.x < e ? g : g / 2), right = (f.x + f.w) * w - (f.x + f.w > 1 - e ? g : g / 2);
    const top = f.y * w + (f.y < e ? g : g / 2), bottom = (f.y + f.h) * w - (f.y + f.h > 1 - e ? g : g / 2);
    return { x: left, y: top, w: right - left, h: bottom - top };
  });
}

/** The day and city, as the Photos page heads that day, when every photo is of one day; null for photos of several */
export function dayLine(photos: { dayDate: string }[], cityOf: (date: string) => string | null | undefined): string | null {
  if (!photos.length || photos.some((p) => p.dayDate !== photos[0].dayDate)) return null;
  return dayHeading(photos[0].dayDate, cityOf(photos[0].dayDate));
}
/** The day a collage is kept on: the newest photo's */
export const collageDay = (photos: { dayDate: string }[]) => photos.map((p) => p.dayDate).sort().pop() || "";

export const TOO_MANY = `A collage holds up to ${MOST} photos.`;
/** The select bar: "Make a collage" with 2 to 9 photos chosen; over 9, its small line instead. Never for someone
 *  following from home (they choose nothing). */
export function collageOffer(chosen: number, following: boolean): { button: boolean; line: string | null } {
  if (following) return { button: false, line: null };
  return { button: chosen >= 2 && chosen <= MOST, line: chosen > MOST ? TOO_MANY : null };
}

// ── The day's collage, made for the person ──────────────────────────────────────────────────────────────────────────

export type PickPhoto = PagePhoto & { width: number | null; height: number | null; caption?: string | null;
  reactions?: { name: string; mine: boolean }[]; words?: unknown[] };

/** A collage Wander saved: no clock of its own, and exactly a collage's shape (square, or square with the band). Wander's
 *  picks leave it out, so a collage never lands inside the next one. */
export function looksLikeCollage(p: PickPhoto): boolean {
  if (p.takenAt || !p.width || !p.height) return false;
  const r = p.width / p.height, banded = 1 / (1 + BAND);
  return Math.abs(r - 1) < 0.004 || Math.abs(r - banded) < 0.004;
}
/** What a day's collage can use: what this person may see of that day (the server's list already is that), collages left out */
export const dayCandidates = <T extends PickPhoto>(photos: T[], date: string): T[] =>
  photos.filter((p) => p.dayDate === date && (p.mine || p.shared) && !looksLikeCollage(p));

/** The link at the right of a day's heading: a day with four or more, once it is over or after 6 PM on the trip's clock;
 *  never while choosing, never for someone following from home */
export function dayCollageShown(a: { count: number; date: string; today: string; hour: number; selecting: boolean; following: boolean }): boolean {
  if (a.selecting || a.following || a.count < 4) return false;
  return a.date < a.today || (a.date === a.today && a.hour >= 18);
}
export const DAY_LINK = "This day as a collage";

const clockKey = (p: PagePhoto) => (p.takenAt ? `0${p.takenAt}` : `1${p.createdAt}`);
/** The order photos were taken in, day by day: the order a collage fills its frames in */
export const takenOrder = (a: PagePhoto, b: PagePhoto) => a.dayDate.localeCompare(b.dayDate) || clockKey(a).localeCompare(clockKey(b));
const minutes = (t: string) => Date.parse(`${t.slice(0, 16)}:00Z`) / 60_000;
const people = (p: PickPhoto) => new Set((p.reactions || []).map((r) => (r.mine ? "\u0000me" : r.name))).size;
const hasWords = (p: PickPhoto) => (Array.isArray(p.words) && p.words.length > 0) || !!p.caption?.trim();
const taker = (p: PickPhoto) => (p.mine ? "\u0000me" : p.authorName);

/**
 * Wander's picks for a day (4 → 4, 5 → 5, 6 or more → 6), the same each time for the same photos, or null under four.
 * Most reactions from different people first, then photos with words under them, then the rest by the clock. Of two
 * taken within two minutes of each other, the one with more reactions (else the first) goes ahead and the other waits
 * until nothing else is left. With two or more takers, no more than half the picks from one person while others remain.
 * `ids` in the order taken; `top`, the first pick, takes the largest frame.
 */
export function dayPicks<T extends PickPhoto>(photos: T[], date: string): { ids: string[]; top: string } | null {
  const all = dayCandidates(photos, date).sort((a, b) => clockKey(a).localeCompare(clockKey(b)));
  if (all.length < 4) return null;
  const k = Math.min(6, all.length);
  // (a photo waits when one taken within two minutes beats it: more reactions, or as many and taken first)
  const beats = (a: T, b: T) => people(a) > people(b) || (people(a) === people(b) && clockKey(a) < clockKey(b));
  const waits = (p: T) => !!p.takenAt && all.some((q) => q !== p && !!q.takenAt && Math.abs(minutes(q.takenAt) - minutes(p.takenAt!)) <= 2 && beats(q, p));
  const rank = (a: T, b: T) => people(b) - people(a) || Number(hasWords(b)) - Number(hasWords(a)) || clockKey(a).localeCompare(clockKey(b));
  const ahead = all.filter((p) => !waits(p)).sort(rank), behind = all.filter(waits).sort(rank);
  const many = new Set(all.map(taker)).size >= 2, cap = Math.floor(k / 2);
  const picked: T[] = [], count = new Map<string, number>();
  for (const pool of [ahead, behind]) {
    const left = [...pool];
    while (picked.length < k && left.length) {
      const i = left.findIndex((p) => !many || (count.get(taker(p)) || 0) < cap || !left.some((q) => taker(q) !== taker(p)));
      const p = left.splice(i < 0 ? 0 : i, 1)[0];
      picked.push(p); count.set(taker(p), (count.get(taker(p)) || 0) + 1);
    }
  }
  const top = picked[0].id;
  return { ids: picked.sort((a, b) => clockKey(a).localeCompare(clockKey(b))).map((p) => p.id), top };
}
