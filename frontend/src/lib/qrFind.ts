/**
 * Where a QR code sits on a paper, so the border papers can show it large on white (Ken, Dec 12 2026: "including showing
 * the QR code in case they scan that at immigration"). It only finds the code; it never reads it, so what is shown is the
 * paper's own code, cut out of the paper itself.
 *
 * How: a QR code has three corner squares, each a dark ring, a light ring and a dark centre, which any line through the
 * middle crosses as dark, light, dark, light, dark in widths 1 : 1 : 3 : 1 : 1. Rows are scanned for that, each find is
 * checked down its column and across again, finds close together are merged, and three that make the corner of a square
 * (two sides alike, the third about 1.41 times as long) are the code. The box returned holds the whole code and the
 * light margin a scanner needs around it.
 */

export interface QrBox { x: number; y: number; w: number; h: number }
interface Centre { x: number; y: number; m: number; n: number }

/** Dark or light, by each pixel against the light around it (a photo's shadow doesn't turn a whole corner dark) */
function binarize(gray: Uint8ClampedArray | Uint8Array, w: number, h: number, offset: number): Uint8Array {
  const sum = new Float64Array((w + 1) * (h + 1));
  for (let y = 0; y < h; y++) {
    let row = 0;
    for (let x = 0; x < w; x++) {
      row += gray[y * w + x];
      sum[(y + 1) * (w + 1) + x + 1] = sum[y * (w + 1) + x + 1] + row;
    }
  }
  const r = Math.max(8, Math.round(Math.min(w, h) / 16));
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
      const area = (x1 - x0) * (y1 - y0);
      const mean = (sum[y1 * (w + 1) + x1] - sum[y0 * (w + 1) + x1] - sum[y1 * (w + 1) + x0] + sum[y0 * (w + 1) + x0]) / area;
      const v = gray[y * w + x];
      // (dark: clearly below what's around it, or plain dark; a page's flat white stays light)
      out[y * w + x] = v < 70 || v < mean - offset ? 1 : 0;
    }
  }
  return out;
}

/** Five widths in the 1 : 1 : 3 : 1 : 1 of a corner square */
function looksLikeCorner(c: number[], tol = 0.5): boolean {
  const total = c[0] + c[1] + c[2] + c[3] + c[4];
  if (total < 7) return false;
  const m = total / 7, v = m * tol;
  return Math.abs(m - c[0]) < v && Math.abs(m - c[1]) < v && Math.abs(3 * m - c[2]) < 3 * v && Math.abs(m - c[3]) < v && Math.abs(m - c[4]) < v;
}

/** The five widths along a line through (x, y), stepping (dx, dy); its centre along the line, or null */
function crossCheck(b: Uint8Array, w: number, h: number, x: number, y: number, dx: number, dy: number, limit: number, tol: number): { c: number; total: number } | null {
  const at = (k: number) => { const px = x + dx * k, py = y + dy * k; return px < 0 || py < 0 || px >= w || py >= h ? -1 : b[py * w + px]; };
  if (at(0) !== 1) return null;
  const c = [0, 0, 0, 0, 0];
  let k = 0;
  // (back from the centre: the dark centre, the light ring, the dark ring)
  while (at(k) === 1) { c[2]++; k--; }
  while (at(k) === 0 && c[1] <= limit) { c[1]++; k--; }
  if (at(k) !== 1) return null;
  while (at(k) === 1 && c[0] <= limit) { c[0]++; k--; }
  const start = k + 1;
  k = 1;
  while (at(k) === 1) { c[2]++; k++; }
  while (at(k) === 0 && c[3] <= limit) { c[3]++; k++; }
  if (at(k) !== 1) return null;
  while (at(k) === 1 && c[4] <= limit) { c[4]++; k++; }
  if (!looksLikeCorner(c, tol)) return null;
  const total = c[0] + c[1] + c[2] + c[3] + c[4];
  // (where the centre is on the picture: along the column for a check down it, along the row for one across)
  return { c: (dy ? y : x) + start + c[0] + c[1] + c[2] / 2, total };
}

/** How forgiving a look is: the widths' play around 1 : 1 : 3 : 1 : 1, and how much darker than around it is dark */
export interface QrLook { tol?: number; offset?: number }

/** The QR code on a picture (grey values, one per pixel), or null when there's none to find */
export function findQr(gray: Uint8ClampedArray | Uint8Array, w: number, h: number, look: QrLook = {}): QrBox | null {
  const tol = look.tol ?? 0.5;
  const b = binarize(gray, w, h, look.offset ?? 12);
  const found: Centre[] = [];
  const step = Math.max(1, Math.floor(Math.min(w, h) / 1200));
  for (let y = 0; y < h; y += step) {
    // runs along the row: widths and where each starts
    const widths: number[] = [], starts: number[] = [], dark: number[] = [];
    let x = 0;
    while (x < w) {
      const v = b[y * w + x], s = x;
      while (x < w && b[y * w + x] === v) x++;
      widths.push(x - s); starts.push(s); dark.push(v);
    }
    for (let i = 0; i + 4 < widths.length; i++) {
      if (dark[i] !== 1) continue;
      const c = widths.slice(i, i + 5);
      if (!looksLikeCorner(c, tol)) continue;
      const total = c[0] + c[1] + c[2] + c[3] + c[4];
      const cx = Math.round(starts[i + 2] + c[2] / 2);
      const v = crossCheck(b, w, h, cx, y, 0, 1, total, tol);
      if (!v || Math.abs(v.total - total) > total * 0.4) continue;
      const cy = Math.round(v.c);
      const again = crossCheck(b, w, h, cx, cy, 1, 0, total, tol);
      if (!again) continue;
      const m = (total + v.total + again.total) / 21;
      const px = again.c, py = cy;
      const near = found.find((f) => Math.abs(f.x - px) < f.m * 2.5 && Math.abs(f.y - py) < f.m * 2.5 && Math.abs(f.m - m) < Math.max(f.m, m) * 0.5);
      if (near) { near.x = (near.x * near.n + px) / (near.n + 1); near.y = (near.y * near.n + py) / (near.n + 1); near.m = (near.m * near.n + m) / (near.n + 1); near.n++; }
      else found.push({ x: px, y: py, m, n: 1 });
    }
  }
  // (a real corner square is crossed by many rows; a stray find in printed words, by one or two)
  const strong = found.filter((f) => f.n >= Math.max(2, Math.round(f.m / step))).sort((a, b) => b.n - a.n).slice(0, 12);
  let best: { box: QrBox; score: number } | null = null;
  for (let i = 0; i < strong.length; i++) for (let j = i + 1; j < strong.length; j++) for (let k = j + 1; k < strong.length; k++) {
    const t = [strong[i], strong[j], strong[k]];
    const ms = t.map((p) => p.m), mMax = Math.max(...ms), mMin = Math.min(...ms);
    if (mMax > mMin * 1.4) continue;
    const m = (ms[0] + ms[1] + ms[2]) / 3;
    const d = (p: Centre, q: Centre) => Math.hypot(p.x - q.x, p.y - q.y);
    // the corner where the right angle is: the point opposite the longest side
    const sides = [d(t[1], t[2]), d(t[0], t[2]), d(t[0], t[1])];
    const long = sides.indexOf(Math.max(...sides));
    const corner = t[long], a = t[(long + 1) % 3], c = t[(long + 2) % 3];
    const s1 = d(corner, a), s2 = d(corner, c), hyp = sides[long];
    if (Math.abs(s1 - s2) > Math.max(s1, s2) * 0.2) continue;
    if (Math.abs(hyp - Math.SQRT2 * (s1 + s2) / 2) > hyp * 0.12) continue;
    // (the smallest code's corner squares are 14 modules apart; the largest, 170)
    const span = (s1 + s2) / 2 / m;
    if (span < 12 || span > 175) continue;
    const fourth = { x: a.x + c.x - corner.x, y: a.y + c.y - corner.y };
    const xs = [corner.x, a.x, c.x, fourth.x], ys = [corner.y, a.y, c.y, fourth.y];
    // (each corner square's centre is 3.5 modules in from the code's edge — farther on a tilted photo — and a scanner
    // wants 4 modules of light margin)
    const pad = m * (3.5 * 1.45 + 4);
    const x0 = Math.max(0, Math.floor(Math.min(...xs) - pad)), y0 = Math.max(0, Math.floor(Math.min(...ys) - pad));
    const x1 = Math.min(w, Math.ceil(Math.max(...xs) + pad)), y1 = Math.min(h, Math.ceil(Math.max(...ys) + pad));
    const score = t[0].n + t[1].n + t[2].n;
    if (!best || score > best.score) best = { box: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, score };
  }
  return best?.box ?? null;
}

/** Grey values of an RGBA picture */
export function grayOf(rgba: Uint8ClampedArray): Uint8ClampedArray {
  const g = new Uint8ClampedArray(rgba.length / 4);
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) g[j] = (rgba[i] * 299 + rgba[i + 1] * 587 + rgba[i + 2] * 114) / 1000;
  return g;
}
