/**
 * Fit a paper's photo before it's kept, or after (Ken, Oct 26: "I thought keep a paper was supposed to have crop… It
 * should, and ideally would have full editing tools to change parallax and contrast"; he said yes to: four corners to
 * drag onto the paper's corners — that crops it and straightens a sheet shot at an angle — and "Crisper" for faint print
 * or dim light). Full screen inside Wander; the result is a JPEG made on the phone (longest side 2000 px, as kept papers
 * are) and a small copy for the lists. Used by Papers.tsx: right after a photo is chosen, and from a kept paper's "Edit".
 * (Fresh check, Oct 26: the page came out ~30% too wide, each Save trimmed 4% off every edge, crossed corners kept a
 * smear, Crisper turned paper tan, the magnifier barely magnified and hid under the hand, a grabbed circle jumped, and
 * there was no Turn — each fixed below.)
 * Ken (Dec 17 2026): "Can you add simple crops function to all photos to pull in from sides and corners instead of just
 * each corner individually." So it opens as a straight box: a corner carries its two sides, a side moves in and out, and
 * what is kept is the photo's own pixels, cut and never bent. "Shot at an angle? Straighten it" frees the four corners,
 * as before, with the sides still there to carry two corners at once. The box's arithmetic: lib/cropBox.ts.
 * Ken (Dec 29 2026), on a paper: "My expectation is that there are eight active points in the crop box. The active points
 * in the middle of each side move the entire side. The active points in the corner move only that corner in exactly the
 * way you originally implemented it. Right now, when I move the active point in the side, it moves the side
 * appropriately. When I move the corner, it moves the entire side also." So a paper has ONE box and no second way to
 * crop (Batch 258): a side's middle moves that side in and out, a corner moves by itself, and what is kept is cut from
 * the photo when the box is still straight and un-tilted when it is not. A trip photo keeps the straight box.
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import useBackToClose from "../hooks/useBackToClose";
import { boxOf, dragged, handleAt, isBox, onSide, pickHandle, toFrac, fromFrac, isWhole, sameFrac, type P, type Frac } from "../lib/cropBox";
import { phoneReport } from "../lib/phoneReport";

/** A paper's: the picture and its small copy. A trip photo's crop (Batch 219) adds its size and the box on the first picture */
export type Edited = { data: string; thumb: string; width?: number; height?: number; box?: Frac };
/** A trip photo is kept as a ~1800 px picture and a ~480 px small copy, as when it was added (lib/tripPhotos shrink) */
const PHOTO_OUT = 1800, PHOTO_Q = 0.82, PHOTO_THUMB = 480, PHOTO_THUMB_Q = 0.75;
const NOT_SENT = "That didn't go through. Try again when you have signal.";

const WORK = 2400;  // (the photo is worked on at most this size — a 12-megapixel photo whole is too much for a phone's memory)
const OUT = 2000;   // (and kept at most this size, like every kept paper)
const LOUPE = 110, ZOOM = 2.5;

/** The perspective that maps one four-point shape onto another (a homography: 8 numbers, the 9th is 1) */
function homography(src: P[], dst: P[]): number[] {
  const A: number[][] = [], b: number[] = [];
  for (let i = 0; i < 4; i++) {
    const { x, y } = src[i], { x: u, y: v } = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v);
  }
  for (let c = 0; c < 8; c++) {
    let p = c;
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]]; [b[c], b[p]] = [b[p], b[c]];
    for (let r = c + 1; r < 8; r++) {
      const f = A[r][c] / A[c][c];
      for (let k = c; k < 8; k++) A[r][k] -= f * A[c][k];
      b[r] -= f * b[c];
    }
  }
  const h = new Array(8).fill(0);
  for (let r = 7; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < 8; k++) s -= A[r][k] * h[k]; h[r] = s / A[r][r]; }
  return [...h, 1];
}
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

/** The four corners in order — top-left, top-right, bottom-right, bottom-left — however they were dragged (two crossed
 *  kept a smear; two swapped kept mirror-image print) */
export function ordered(cs: P[]): P[] {
  const cx = cs.reduce((s, p) => s + p.x, 0) / 4, cy = cs.reduce((s, p) => s + p.y, 0) / 4;
  const around = [...cs].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const first = around.reduce((best, p, i) => (p.x + p.y < around[best].x + around[best].y ? i : best), 0);
  return [...around.slice(first), ...around.slice(0, first)];
}

/** The paper's true width ÷ height, worked out from where its corners fall in the photo (Zhang & He's whiteboard method:
 *  the camera's focal length is estimated from the shape, then the page is un-tilted); a flat-on photo, or a shape it
 *  can't settle, uses the average of opposite edges */
export function trueRatio(cs: P[], w: number, h: number): number {
  const [tl, tr, br, bl] = cs;
  const m1 = [tl.x, tl.y, 1], m2 = [tr.x, tr.y, 1], m3 = [bl.x, bl.y, 1], m4 = [br.x, br.y, 1];
  const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const edges = (dist(tl, tr) + dist(bl, br)) / (dist(tl, bl) + dist(tr, br));
  const k2 = dot(cross(m1, m4), m3) / dot(cross(m2, m4), m3), k3 = dot(cross(m1, m4), m2) / dot(cross(m3, m4), m2);
  const n2 = m2.map((v, i) => k2 * v - m1[i]), n3 = m3.map((v, i) => k3 * v - m1[i]);
  const u0 = w / 2, v0 = h / 2;
  const denom = n2[2] * n3[2];
  // (a phone's main camera: a focal length about ¾ of the photo's long side — used when the shape can't tell it: a sheet
  // tilted straight back, its top and bottom edges parallel in the photo, came out 6% too wide with edges averaged)
  const phone = 0.75 * Math.max(w, h);
  let f = phone;
  if (Math.abs(denom) > 1e-12) {
    const f2 = -((n2[0] * n3[0] - (n2[0] * n3[2] + n2[2] * n3[0]) * u0 + n2[2] * n3[2] * u0 * u0)
      + (n2[1] * n3[1] - (n2[1] * n3[2] + n2[2] * n3[1]) * v0 + n2[2] * n3[2] * v0 * v0)) / denom;
    if (f2 > 0 && Math.sqrt(f2) > 0.3 * Math.max(w, h) && Math.sqrt(f2) < 5 * Math.max(w, h)) f = Math.sqrt(f2);
  }
  const len = (n: number[]) => Math.hypot((n[0] - u0 * n[2]) / f, (n[1] - v0 * n[2]) / f, n[2]);
  const r = len(n2) / len(n3);
  return isFinite(r) && r > 0.2 && r < 5 ? r : edges;
}

function warp(src: ImageData, corners: P[], max = OUT): ImageData {
  const cs = ordered(corners);
  const [tl, tr, br, bl] = cs;
  const ratio = trueRatio(cs, src.width, src.height);
  // (its size: the longer of its two heights, and the true width for that height — then no larger than max)
  let h = Math.max(dist(tl, bl), dist(tr, br)), w = h * ratio;
  const k = Math.min(1, max / Math.max(w, h));
  w = Math.max(1, Math.round(w * k)); h = Math.max(1, Math.round(h * k));
  // (a hair inside the corners — on the paper's very edge a sliver of the table blended into the outer pixels)
  const cx = cs.reduce((s, p) => s + p.x, 0) / 4, cy = cs.reduce((s, p) => s + p.y, 0) / 4;
  const inside = cs.map((p) => { const d = Math.hypot(p.x - cx, p.y - cy) || 1, k2 = Math.min(1, 2.5 / d); return { x: p.x + (cx - p.x) * k2, y: p.y + (cy - p.y) * k2 }; });
  const H = homography([{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }], inside);
  const out = new ImageData(w, h);
  const S = src.data, D = out.data, sw = src.width, sh = src.height;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = H[6] * x + H[7] * y + 1;
      const fx = (H[0] * x + H[1] * y + H[2]) / d, fy = (H[3] * x + H[4] * y + H[5]) / d;
      const x0 = Math.max(0, Math.min(sw - 2, Math.floor(fx))), y0 = Math.max(0, Math.min(sh - 2, Math.floor(fy)));
      const ax = Math.max(0, Math.min(1, fx - x0)), ay = Math.max(0, Math.min(1, fy - y0));
      const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4, o = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const top = S[i00 + c] * (1 - ax) + S[i10 + c] * ax, bot = S[i01 + c] * (1 - ax) + S[i11 + c] * ax;
        D[o + c] = top * (1 - ay) + bot * ay;
      }
      D[o + 3] = 255;
    }
  }
  return out;
}

/** "Crisper", measured on the page itself: each colour stretched from the ink (its 2nd percentile) to the paper (its
 *  90th) — so the paper comes out white, not tinted (one curve for all three colours turned a beige sheet tan) */
export function crisperMaps(page: ImageData): Uint8ClampedArray[] {
  const d = page.data, n = d.length / 4;
  return [0, 1, 2].map((c) => {
    const hist = new Uint32Array(256);
    for (let i = c; i < d.length; i += 4) hist[d[i]]++;
    const at = (q: number) => { let s = 0; for (let v = 0; v < 256; v++) { s += hist[v]; if (s >= n * q) return v; } return 255; };
    const lo = at(0.02), hi = Math.max(lo + 40, at(0.9));
    const map = new Uint8ClampedArray(256);
    for (let v = 0; v < 256; v++) map[v] = Math.round(((v - lo) / (hi - lo)) * 255);
    return map;
  });
}
export function applyMaps(img: ImageData, maps: Uint8ClampedArray[]): ImageData {
  const out = new ImageData(new Uint8ClampedArray(img.data), img.width, img.height), d = out.data;
  for (let i = 0; i < d.length; i += 4) { d[i] = maps[0][d[i]]; d[i + 1] = maps[1][d[i + 1]]; d[i + 2] = maps[2][d[i + 2]]; }
  return out;
}

function toJpeg(img: ImageData, max: number, q: number): string {
  return jpegOf(img, max, q).data;
}
/** The JPEG and the size it came out (a trip photo's crop sends its size with it) */
function jpegOf(img: ImageData, max: number, q: number): { data: string; w: number; h: number } {
  const c = document.createElement("canvas");
  c.width = img.width; c.height = img.height;
  c.getContext("2d")!.putImageData(img, 0, 0);
  if (Math.max(img.width, img.height) <= max) return { data: c.toDataURL("image/jpeg", q), w: c.width, h: c.height };
  const k = max / Math.max(img.width, img.height), s = document.createElement("canvas");
  s.width = Math.max(1, Math.round(img.width * k)); s.height = Math.max(1, Math.round(img.height * k));
  const g = s.getContext("2d")!;
  g.imageSmoothingQuality = "high";
  g.drawImage(c, 0, 0, s.width, s.height);
  return { data: s.toDataURL("image/jpeg", q), w: s.width, h: s.height };
}

type Work = { canvas: HTMLCanvasElement; data: ImageData; small: ImageData; smallK: number };
function workOf(c: HTMLCanvasElement): Work {
  const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
  // (a small copy, for Crisper's preview measured on the page alone)
  const smallK = Math.min(1, 500 / Math.max(c.width, c.height)), s = document.createElement("canvas");
  s.width = Math.max(1, Math.round(c.width * smallK)); s.height = Math.max(1, Math.round(c.height * smallK));
  s.getContext("2d")!.drawImage(c, 0, 0, s.width, s.height);
  return { canvas: c, data, small: s.getContext("2d")!.getImageData(0, 0, s.width, s.height), smallK };
}
const wholePhoto = (c: HTMLCanvasElement): P[] => [{ x: 0, y: 0 }, { x: c.width, y: 0 }, { x: c.width, y: c.height }, { x: 0, y: c.height }];
/** A straight box cut out of the photo: its own pixels, none blended (a QR code stays as sharp as it was) */
function cut(src: HTMLCanvasElement, cs: P[]): ImageData {
  const [tl, , br] = boxOf(cs);
  const l = Math.max(0, Math.min(src.width - 1, Math.round(tl.x))), t = Math.max(0, Math.min(src.height - 1, Math.round(tl.y)));
  const w = Math.max(1, Math.min(src.width - l, Math.round(br.x) - l)), h = Math.max(1, Math.min(src.height - t, Math.round(br.y) - t));
  return src.getContext("2d")!.getImageData(l, t, w, h);
}
const HANDLES = ["Top-left corner", "Top-right corner", "Bottom-right corner", "Bottom-left corner", "Top side", "Right side", "Bottom side", "Left side"];
/** The least a straight box can be across, on screen: between two corners' circles a side still has room for a finger */
const LEAST = 88;
/** A side is taken hold of anywhere along it, as in the phone's own photo app: a strip this thick, short of each corner's circle */
const SIDE_THICK = 44, CORNER_ROOM = 56;

export default function PaperEdit({ src, mode, onKeep, onAsIs, onCancel, onOriginal, kind = "paper", startBox = null }: {
  /** the photo: a chosen file's object address, or a kept paper's link */
  src: string;
  /** "new": before keeping (Keep it / Keep the photo as it is); "kept": a kept paper (Save; Back to the original once edited) */
  mode: "new" | "kept";
  onKeep: (e: Edited) => void | Promise<void>;
  onAsIs?: () => void;
  onCancel: () => void;
  onOriginal?: () => void | Promise<void>;
  /** "photo" (Batch 219): a trip photo, opened from its viewer. The simple box only: no straightening, Crisper or Turn
   *  (a photo is a picture, not a page); "Crop" at the top; drawn above the viewer. `src` is its first picture, and
   *  `startBox` the box already on it; Save with the box unchanged changes nothing, and a box back on the photo's edges
   *  is "Back to the whole photo" (onOriginal) */
  kind?: "paper" | "photo";
  startBox?: Frac | null;
}) {
  useBackToClose(true, onCancel);
  const photo = kind === "photo";
  const [work, setWork] = useState<Work | null>(null);
  const [failed, setFailed] = useState(false);
  const [corners, setCorners] = useState<P[] | null>(null);   // in the work image's pixels: top-left, top-right, bottom-right, bottom-left
  // (a trip photo's box stays straight: a corner brings its two sides. A paper's corner moves by itself, Batch 258)
  const straight = photo;
  const [crisp, setCrisp] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  // (a trip photo's crop that didn't reach Wander says so above the buttons, and the box stays for another try)
  const [note, setNote] = useState<string | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);   // a handle: 0 to 3 a corner, 4 to 7 a side
  const [touch, setTouch] = useState<P | null>(null);
  // (where the finger took hold, and the corners as they were then: a handle keeps its distance from the fingertip)
  const grab = useRef<{ x: number; y: number; start: P[] }>({ x: 0, y: 0, start: [] });
  // (what each finger did, told to Wander's log: lib/phoneReport "crop", Batch 257. At most 12 an opening)
  const finger = useRef<{ took: "corner" | "side"; t0: number; edge: number; off: number; depth: number; far: number } | null>(null);
  const told = useRef(0);
  const tell = (took: "corner" | "side" | "none", end: "up" | "cancel" | "nothing", at: { edge: number; off: number; depth: number }, moved: number, ms: number) => {
    if (told.current >= 12) return;
    told.current += 1;
    phoneReport("crop", { kind: photo ? "photo" : "paper", took, end, edge: Math.round(at.edge), off: Math.round(at.off), depth: Math.round(at.depth),
      moved: Math.round(moved), ms: Math.max(0, Math.round(ms)), straight, n: told.current, w: Math.round(window.innerWidth) });
  };
  const area = useRef<HTMLDivElement>(null);
  const shown = useRef<HTMLCanvasElement>(null);
  const loupe = useRef<HTMLCanvasElement>(null);
  const [fit, setFit] = useState<{ k: number; ox: number; oy: number; w: number; h: number } | null>(null);

  // The photo, at working size; the corners start at its own corners (Keep it untouched loses nothing — starting 4%
  // inside trimmed every Save of an already fitted paper)
  useEffect(() => {
    let gone = false;
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (gone) return;
      const k = Math.min(1, WORK / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
      const g = c.getContext("2d")!;
      g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
      g.drawImage(img, 0, 0, c.width, c.height);
      // (a trip photo cropped before opens with its box where it was left, on the first picture)
      try { setWork(workOf(c)); setCorners(photo && startBox && !isWhole(startBox) ? fromFrac(startBox, c.width, c.height) : wholePhoto(c)); } catch { setFailed(true); }
    };
    img.onerror = () => { if (!gone) setFailed(true); };
    img.src = src;
    return () => { gone = true; };
  }, [src]);

  // Turn: the photo a quarter turn clockwise, the corners with it
  const turn = () => {
    if (!work || !corners) return;
    const old = work.canvas, c = document.createElement("canvas");
    c.width = old.height; c.height = old.width;
    const g = c.getContext("2d")!;
    g.translate(c.width, 0); g.rotate(Math.PI / 2); g.drawImage(old, 0, 0);
    // (put back in order: the corner that was bottom-left is top-left now, and each side keeps its name)
    setCorners(ordered(corners.map((p) => ({ x: old.height - p.y, y: p.x }))));
    setWork(workOf(c));
  };
  // How it sits on the screen, and the screen copy — with Crisper as it will be kept, measured on the page alone
  useEffect(() => {
    if (!work || !area.current || !shown.current) return;
    let was = "";
    const place = () => {
      if (!area.current || !shown.current) return;   // (the screen is closing)
      // (28 pt clear of the screen's left and right, Batch 257: at 14 every corner's ring sat where an iPhone keeps a
      // finger for its own swipe back)
      const r = area.current.getBoundingClientRect(), pad = 14, padSide = 28;
      was = `${r.width}x${r.height}`;
      const k = Math.min((r.width - padSide * 2) / work.canvas.width, (r.height - pad * 2) / work.canvas.height);
      const w = Math.round(work.canvas.width * k), h = Math.round(work.canvas.height * k);
      setFit({ k, ox: Math.round((r.width - w) / 2), oy: Math.round((r.height - h) / 2), w, h });
      const c = shown.current!, dpr = Math.min(2, window.devicePixelRatio || 1);
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      const g = c.getContext("2d")!;
      g.imageSmoothingQuality = "high";
      g.drawImage(work.canvas, 0, 0, c.width, c.height);
      if (crisp && corners) {
        const maps = crisperMaps(warp(work.small, corners.map((p) => ({ x: p.x * work.smallK, y: p.y * work.smallK })), 400));
        g.putImageData(applyMaps(g.getImageData(0, 0, c.width, c.height), maps), 0, 0);
      }
    };
    place();
    window.addEventListener("resize", place);
    // (the photo's room can change with no window resize: words above it that wrap, the phone's bars)
    const seen = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
      const r = area.current?.getBoundingClientRect();
      if (r && `${r.width}x${r.height}` !== was) place();
    }) : null;
    seen?.observe(area.current);
    return () => { window.removeEventListener("resize", place); seen?.disconnect(); };
    // (corners: only once a drag ends, so the preview isn't redrawn at every finger move)
  }, [work, crisp, dragging === null ? corners : null]); // eslint-disable-line react-hooks/exhaustive-deps

  // A finger on the photo's area is the editor's alone (Batch 257): the phone's own gestures, its swipe back from the
  // screen's edge above all, never take it. Only a listener that is not passive can refuse them, so it is set by hand.
  useEffect(() => {
    const el = area.current;
    if (!el) return;
    const mine = (e: TouchEvent) => { if (e.cancelable) e.preventDefault(); };
    el.addEventListener("touchstart", mine, { passive: false });
    return () => el.removeEventListener("touchstart", mine);
  }, []);

  // The magnifier while a handle is dragged: the photo around that corner, or that side's middle, 2.5× its size on screen
  useEffect(() => {
    if (dragging === null || !corners || !work || !loupe.current || !fit) return;
    const c = loupe.current, g = c.getContext("2d")!, s = c.width, span = LOUPE / ZOOM / 2 / fit.k;
    // (a side: the photo under the finger, along the side; and the cut itself drawn through it)
    const side = dragging >= 4;
    const p = side && touch ? onSide(corners, dragging, { x: (touch.x - fit.ox) / fit.k, y: (touch.y - fit.oy) / fit.k }) : handleAt(corners, dragging);
    g.fillStyle = "#000"; g.fillRect(0, 0, s, s);
    g.drawImage(work.canvas, p.x - span, p.y - span, span * 2, span * 2, 0, 0, s, s);
    g.strokeStyle = "#7ec8ff"; g.lineWidth = 2;
    g.beginPath();
    if (side) {
      const a = corners[dragging - 4], b = corners[(dragging - 3) % 4], len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const ux = ((b.x - a.x) / len) * s, uy = ((b.y - a.y) / len) * s;
      g.moveTo(s / 2 - ux, s / 2 - uy); g.lineTo(s / 2 + ux, s / 2 + uy);
    } else {
      g.moveTo(s / 2 - 16, s / 2); g.lineTo(s / 2 + 16, s / 2); g.moveTo(s / 2, s / 2 - 16); g.lineTo(s / 2, s / 2 + 16);
    }
    g.stroke();
  }, [dragging, corners, work, fit, touch]);

  const toScreen = (p: P) => (fit ? { x: fit.ox + p.x * fit.k, y: fit.oy + p.y * fit.k } : { x: 0, y: 0 });
  const move = (i: number, clientX: number, clientY: number) => {
    if (!fit || !work || !area.current) return;
    const r = area.current.getBoundingClientRect();
    // (the handle moves as far as the finger has, from where it was taken hold of — it used to jump to the fingertip)
    const dx = (clientX - grab.current.x) / fit.k, dy = (clientY - grab.current.y) / fit.k;
    setCorners(dragged(grab.current.start, i, dx, dy, straight, work.canvas.width, work.canvas.height, LEAST / fit.k));
    setTouch({ x: clientX - r.left, y: clientY - r.top });
    if (finger.current) finger.current.far = Math.max(finger.current.far, Math.hypot(clientX - grab.current.x, clientY - grab.current.y));
  };
  const letGo = (end: "up" | "cancel") => {
    const f = finger.current;
    if (f) { finger.current = null; tell(f.took, end, f, f.far, Date.now() - f.t0); }
    // (corners dragged past each other are put back in order, so "Top side" is still the top one)
    if (!straight) setCorners((cs) => cs && ordered(cs));
    setDragging(null); setTouch(null);
  };

  const backToWhole = async () => {
    if (!onOriginal) return;
    setNote(null);
    setBusy(photo ? "Putting the whole photo back…" : "Putting the original back…");
    try { await onOriginal(); } catch { setBusy(null); if (photo) setNote(NOT_SENT); }
  };
  const keep = async () => {
    if (!work || !corners) return;
    setNote(null);
    if (photo) {
      const box = toFrac(corners, work.canvas.width, work.canvas.height);
      // (nothing moved: nothing to save. Pulled back out to the edges: the first picture itself, never a copy of it)
      if (sameFrac(box, startBox)) { onCancel(); return; }
      if (isWhole(box)) { if (onOriginal) await backToWhole(); else onCancel(); return; }
      setBusy("Getting it ready…");
      await new Promise((ok) => setTimeout(ok, 30));
      try {
        const page = cut(work.canvas, corners);
        const full = jpegOf(page, PHOTO_OUT, PHOTO_Q);
        await onKeep({ data: full.data.split(",")[1], thumb: jpegOf(page, PHOTO_THUMB, PHOTO_THUMB_Q).data.split(",")[1], width: full.w, height: full.h, box });
      } catch {
        // (it didn't reach Wander: the box stays where it is, to try again)
        setBusy(null);
        setNote(NOT_SENT);
      }
      return;
    }
    setBusy("Getting it ready…");
    await new Promise((ok) => setTimeout(ok, 30));   // (a frame for the words, before the phone is busy for a moment)
    try {
      // (a box still straight is cut from the photo, its own pixels; one with a corner moved is un-tilted)
      let page = isBox(corners) ? cut(work.canvas, corners) : warp(work.data, corners);
      if (crisp) page = applyMaps(page, crisperMaps(page));
      await onKeep({ data: toJpeg(page, OUT, 0.85).split(",")[1], thumb: toJpeg(page, 240, 0.7) });
    } catch {
      setBusy(null);
      setFailed(true);
    }
  };

  const poly = corners && fit ? ordered(corners).map(toScreen) : null;
  // (the sides first, the corners after them: where two overlap on a small box, the corner is the one taken hold of)
  const handles = corners && fit ? [4, 5, 6, 7, 0, 1, 2, 3].map((h) => {
    const p = toScreen(handleAt(corners, h));
    if (h < 4) return { h, p, turn: 0, len: 0 };
    const a = toScreen(corners[h - 4]), b = toScreen(corners[(h - 3) % 4]);
    return { h, p, turn: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, len: Math.max(32, Math.hypot(b.x - a.x, b.y - a.y) - CORNER_ROOM) };
  }) : null;
  const areaW = area.current?.clientWidth || 400;
  // (the magnifier beside the finger, on the side away from the hand — above or below it was under the thumb)
  const loupeAt = touch ? {
    left: Math.min(Math.max(touch.x > areaW / 2 ? touch.x - LOUPE - 44 : touch.x + 44, 8), areaW - LOUPE - 8),
    top: Math.max(8, touch.y - LOUPE - 12),
  } : null;
  const title = photo ? "Crop" : mode === "new" ? "Fit it before keeping" : "Edit the photo";
  const btn = "min-h-[44px] px-4 rounded-xl text-[15px] whitespace-nowrap disabled:opacity-50";
  return createPortal(
    // (a trip photo's crop opens over its full-screen viewer, Batch 219)
    <div className={`fixed inset-0 ${photo ? "z-[330]" : "z-[95]"} bg-black flex flex-col text-white`} role="dialog" aria-modal="true" aria-label={title} data-paper-edit data-photo-crop={photo ? "" : undefined}>
      <div className="flex items-center justify-between gap-2 px-3" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <button onClick={onCancel} disabled={!!busy} className="min-h-[44px] min-w-[64px] text-left text-[15px] disabled:opacity-50">Cancel</button>
        <p className="text-[15px] font-medium truncate">{title}</p>
        <span className="min-w-[64px]" />
      </div>
      <p className="px-4 text-center text-[13px] text-white/75" data-fit-hint>{photo ? "Drag a side or a corner to crop." : "Drag a side to crop. Drag a corner to fit a page shot at an angle."}</p>
      {/* (a finger takes hold of the box here, by where it lands: lib/cropBox pickHandle. Batch 232p: each handle was its own
          small target, and a fingertip 30 pt from a corner along its edge took the side, so the corner never moved) */}
      <div ref={area} className="relative flex-1 overflow-hidden select-none" style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          if (!corners || !fit || busy || failed) return;
          const r = area.current!.getBoundingClientRect();
          const p = { x: e.clientX - r.left, y: e.clientY - r.top };
          const sc = corners.map(toScreen), h = pickHandle(sc, p);
          const from = (q: P) => Math.hypot(p.x - q.x, p.y - q.y);
          const where = { edge: Math.min(e.clientX, window.innerWidth - e.clientX), off: Math.min(...sc.map(from)), depth: Math.min(...[4, 5, 6, 7].map((s) => from(onSide(sc, s, p)))) };
          if (h === null) { tell("none", "nothing", where, 0, 0); return; }
          (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
          finger.current = { took: h < 4 ? "corner" : "side", t0: Date.now(), far: 0, ...where };
          grab.current = { x: e.clientX, y: e.clientY, start: corners };
          setDragging(h); setTouch(p);
        }}
        onPointerMove={(e) => { if (dragging !== null) move(dragging, e.clientX, e.clientY); }}
        onPointerUp={() => { if (dragging !== null) letGo("up"); }}
        onPointerCancel={() => { if (dragging !== null) letGo("cancel"); }}>
        {failed ? <p role="status" className="absolute inset-0 flex items-center justify-center px-8 text-center text-[16px] text-white/85">This photo couldn't be opened here.{mode === "new" ? " Choose it again, or take a new one." : ""}</p> : (
          <>
            <canvas ref={shown} aria-label="The photo" className="absolute" style={fit ? { left: fit.ox, top: fit.oy, width: fit.w, height: fit.h } : { visibility: "hidden" }} />
            {poly && fit && (
              <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden>
                {/* (outside the paper dimmed — it's cut away; the paper's edges drawn) */}
                <path fillRule="evenodd" fill="rgba(0,0,0,0.6)"
                  d={`M${fit.ox},${fit.oy}h${fit.w}v${fit.h}h${-fit.w}Z M${poly.map((p) => `${p.x},${p.y}`).join(" L")}Z`} />
                <polygon points={poly.map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#7ec8ff" strokeWidth={2} />
              </svg>
            )}
            {handles && corners && handles.map(({ h, p, turn: angle, len }) => (
              // (what a handle looks like; the finger is taken by the photo's area above, so these never take a touch)
              <button key={h} aria-label={HANDLES[h]} {...(h < 4 ? { "data-corner": h } : { "data-side": h - 4 })} tabIndex={-1}
                className={`absolute flex items-center justify-center pointer-events-none ${h < 4 ? "rounded-full w-14 h-14 -ml-7 -mt-7" : ""}`}
                style={h < 4 ? { left: p.x, top: p.y, touchAction: "none" }
                  : { left: p.x, top: p.y, width: len, height: SIDE_THICK, marginLeft: -len / 2, marginTop: -SIDE_THICK / 2, transform: `rotate(${angle}deg)`, touchAction: "none" }}>
                {h < 4 ? (
                  /* (a ring with a dot, so the corner itself stays in sight) */
                  <span className="relative block w-7 h-7 rounded-full border-[3px] border-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]">
                    <span className="absolute left-1/2 top-1/2 w-1.5 h-1.5 -ml-[3px] -mt-[3px] rounded-full bg-[#7ec8ff]" />
                  </span>
                ) : (
                  /* (a short bar lying along its side, at its middle) */
                  <span className="block w-8 h-[6px] rounded-full bg-white shadow-[0_0_0_1px_rgba(0,0,0,0.5)]" />
                )}
              </button>
            ))}
            {dragging !== null && loupeAt && (
              <canvas ref={loupe} width={LOUPE * 2} height={LOUPE * 2} aria-hidden data-loupe className="absolute rounded-full border-2 border-white shadow-xl pointer-events-none"
                style={{ width: LOUPE, height: LOUPE, ...loupeAt }} />
            )}
          </>
        )}
        {busy && <p role="status" className="absolute inset-x-0 bottom-3 text-center text-[15px]">{busy}</p>}
      </div>
      <div className="px-4 pt-2 flex flex-col gap-2" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 12px)" }}>
        {!photo && (
          <div className="flex items-center gap-2">
            <button onClick={() => setCrisp((c) => !c)} disabled={!work || !!busy} aria-pressed={crisp}
              className={`${btn} ${crisp ? "bg-white text-[#1d1813]" : "bg-white/10 text-white"}`}>Crisper</button>
            <button onClick={turn} disabled={!work || !!busy} aria-label="Turn the photo a quarter turn" className={`${btn} bg-white/10 text-white`}>Turn ↻</button>
            <span className="text-[13px] text-white/65 leading-tight">{crisp ? "Whiter paper, darker print" : "Crisper helps faint print"}</span>
          </div>
        )}
        {note && <p role="status" data-crop-note className="text-[14px] text-[#ffb4a0]">{note}</p>}
        <div className="flex items-center gap-2">
          {mode === "new" && onAsIs && !failed && <button onClick={onAsIs} disabled={!!busy} className="min-h-[44px] pr-2 text-left text-[15px] text-white/85 disabled:opacity-50">Keep the photo as it is</button>}
          {mode === "kept" && onOriginal && !photo && (
            <button onClick={async () => { setBusy("Putting the original back…"); try { await onOriginal(); } catch { setBusy(null); } }} disabled={!!busy}
              className="min-h-[44px] pr-2 text-left text-[15px] text-white/85 disabled:opacity-50">Back to the original</button>
          )}
          {/* (a trip photo cropped before: the whole first picture back, Batch 219) */}
          {photo && onOriginal && !failed && (
            <button onClick={() => void backToWhole()} disabled={!!busy} data-crop-whole
              className="min-h-[44px] pr-2 text-left text-[15px] text-white/85 underline underline-offset-4 decoration-white/50 disabled:opacity-50">Back to the whole photo</button>
          )}
          <button onClick={() => void keep()} disabled={!work || !corners || !!busy}
            className="ml-auto min-h-[44px] px-6 rounded-xl bg-white text-[#1d1813] text-[15px] font-medium disabled:opacity-50">
            Save
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
