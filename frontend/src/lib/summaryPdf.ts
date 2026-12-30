/**
 * Batch 261: a written summary as a PDF with the person's own photos, at the length they are reading, made on the phone
 * (plan trip-data/december-plan/batch-261-notes.md, section 3). Loaded only when someone asks for a PDF: pdf-lib, its
 * fontkit and this file are their own part of the build, and the two Inter fonts (public/fonts, SIL Open Font Licence
 * beside them) are fetched only then.
 *
 * The words come from summaryLength's pdfSections, cut from the same sentences as the screen and Send, so the three never
 * differ. The page: 396 by 612 pt (5.5 by 8.5 in), one column of 324 pt, the name, whose notes and when, and whose words
 * are whose at the top of page one, a day under a hairline (a day that runs on to a new page has its heading again there,
 * small, "…, continued"), his words in the page's ink and Scout's in the screen's lighter tone, the photos in the screen's
 * shape at that length. What Inter cannot write (emoji, kanji, Khmer) is drawn by the phone itself on a small canvas at 4x
 * and set into the line as a picture, so nothing is dropped and no empty box shows.
 */
import * as pdfLib from "pdf-lib";
import type { PDFDocument, PDFFont, PDFPage, PDFImage } from "pdf-lib";
import * as fontkitNs from "@pdf-lib/fontkit";
import { pdfSections, type PdfSection, type PdfRun, type LengthView } from "./summaryLength";
import { aloneRatio, photoLayout } from "./tripSummaries";
import type { TripPhoto } from "./tripPhotos";

const { rgb, pushGraphicsState, popGraphicsState, moveTo, lineTo, appendBezierCurve, closePath, clip, endPath } = pdfLib;
// (the ES build's only export is its default; the types name `create` alone)
const fontkit: any = (fontkitNs as any).default || fontkitNs;

// ── The page (plan 3 C) ──
const PAGE_W = 396, PAGE_H = 612, ML = 36, MT = 40, MB = 46;
const CW = PAGE_W - 2 * ML;
const TOP = PAGE_H - MT;
const hex = (h: string) => rgb(parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255);
// (the screen's own tones: SectionView INK, SCOUT_GRAY and QUIET, the page's hairline and a photo's ground)
const INK = "#3a3128", SCOUT = "#776b61", QUIET = "#6b5d4a", RULE = "#e8e1d6", GROUND = "#e9e2d7";
const BODY = 10.5, BODY_LH = 15.5, SMALL = 8.5, SMALL_LH = 11.5;
const GAP = 3, RADIUS = 6;
/** A photo's box under this, in both sides, is drawn from the small copy */
const SMALL_BOX = 160;
const LONG_SIDE = 1200;

export type PdfWhy = "offline" | "failed" | "cancelled";
export class PdfStop extends Error { why: PdfWhy; constructor(why: PdfWhy) { super(why); this.why = why; } }

export type PdfInput = {
  view: LengthView & { photos: TripPhoto[]; summary: { kind: string } };
  v: number;
  opened?: ReadonlySet<string>;
  /** the big name at the top: the trip's name as this person sees it, or the city */
  name: string;
  /** "Ken": "Ken's notes and photos", the line on whose words are whose, the file's author */
  person: string;
  /** "Dec 16 to 21, 2026" (tripSummaries datesWithYear) */
  dates: string;
  /** themes: the headings are Scout's (the screen's own line, with the name) */
  themed?: boolean;
  /** the photos done of all, as they are drawn */
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
  /** fonts embedded as a subset (smaller); false embeds them whole */
  subset?: boolean;
  /** for the tests and the walk: the base the fonts are fetched from */
  fontBase?: string;
};
export type PdfMade = { file: File; bytes: Uint8Array; pages: number; photos: number; skipped: number; pictures: number };

/** "{the name}, Dec 16 to 21, 2026.pdf": no slash, colon or quotation mark */
export const pdfFileName = (name: string, dates: string) => `${`${name}, ${dates}`.replace(/[\\/:"“”*?<>|]+/g, " ").replace(/\s+/g, " ").trim()}.pdf`;
/** On page one under whose and when, only when Scout's words are in it: the screen's sentence with the person's name */
export function whoseLine(person: string, scoutWords: boolean, themed: boolean): string | null {
  if (themed) return scoutWords ? `${person}'s words are dark. The headings and the lighter words are Scout's.` : `The headings are Scout's. The words under them are ${person}'s.`;
  return scoutWords ? `${person}'s words are dark. The lighter words are Scout's.` : null;
}

const aborted = (s?: AbortSignal) => { if (s?.aborted) throw new PdfStop("cancelled"); };
const offline = () => typeof navigator !== "undefined" && navigator.onLine === false;
async function fetchBytes(url: string, signal?: AbortSignal): Promise<Uint8Array> {
  let r: Response;
  try { r = await fetch(url, { signal }); } catch (e: any) {
    if (e?.name === "AbortError") throw new PdfStop("cancelled");
    throw new PdfStop(offline() || e instanceof TypeError ? "offline" : "failed");
  }
  if (!r.ok) throw new PdfStop(r.status >= 502 && r.status <= 504 ? "offline" : "failed");
  return new Uint8Array(await r.arrayBuffer());
}

// ── Text: Inter where it can write, the phone's own drawing where it can't ──
type Style = { font: PDFFont; size: number; color: string };
type Seg = { t: string; style: Style; pic: boolean; w: number };
type Line = { segs: Seg[]; w: number };

const graphemes = (t: string): string[] => {
  try { const S = (Intl as any).Segmenter; if (S) return [...new S(undefined, { granularity: "grapheme" }).segment(t)].map((x: any) => x.segment); } catch { /* old browser */ }
  return Array.from(t);
};

class Writer {
  private cache = new Map<string, { img: PDFImage; w: number; h: number; down: number }>();
  private canvas: HTMLCanvasElement | null = null;
  pictures = 0;
  private doc: PDFDocument;
  private covers: (cp: number) => boolean;
  constructor(doc: PDFDocument, covers: (cp: number) => boolean) { this.doc = doc; this.covers = covers; }

  /** Can Inter write this grapheme? Every code point in the font, and no emoji joiner or presentation mark */
  writes(g: string): boolean {
    if (/️|‍|\p{Extended_Pictographic}/u.test(g)) return false;
    for (const ch of g) { const cp = ch.codePointAt(0)!; if (cp === 0x20 || cp === 0x0a || cp === 0x09) continue; if (!this.covers(cp)) return false; }
    return true;
  }
  private ctx(px: number) {
    this.canvas ??= document.createElement("canvas");
    const g = this.canvas.getContext("2d")!;
    g.font = `${px}px system-ui, -apple-system, "Helvetica Neue", sans-serif`;
    return g;
  }
  /** The run's width in points, as the phone draws it */
  picWidth(t: string, size: number): number {
    const m = this.ctx(size * 4).measureText(t);
    return Math.ceil(m.width) / 4;
  }
  /** The run drawn at 4x in the system font, its colour the text's; its baseline sits on the line's */
  async pic(t: string, size: number, color: string) {
    const key = `${t}|${size}|${color}`;
    const had = this.cache.get(key);
    if (had) return had;
    const px = size * 4;
    const m = this.ctx(px).measureText(t);
    const up = Math.ceil(Math.max(m.actualBoundingBoxAscent || 0, (m as any).fontBoundingBoxAscent || 0, px * 0.95)) + 2;
    const down = Math.ceil(Math.max(m.actualBoundingBoxDescent || 0, (m as any).fontBoundingBoxDescent || 0, px * 0.25)) + 2;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(m.width)); c.height = up + down;
    const g = c.getContext("2d")!;
    g.font = `${px}px system-ui, -apple-system, "Helvetica Neue", sans-serif`;
    g.fillStyle = color; g.textBaseline = "alphabetic";
    g.fillText(t, 0, up);
    const blob: Blob = await new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new PdfStop("failed"))), "image/png"));
    c.width = 0; c.height = 0;
    const img = await this.doc.embedPng(new Uint8Array(await blob.arrayBuffer()));
    const out = { img, w: m.width / 4, h: (up + down) / 4, down: down / 4 };
    this.cache.set(key, out);
    this.pictures++;
    return out;
  }

  /** Words broken into lines `width` wide: at spaces, a line break where the words have one, a word longer than the
   *  line broken where it must */
  lines(runs: { t: string; style: Style }[], width: number): Line[] {
    type G = { g: string; style: Style; pic: boolean; space: boolean; nl: boolean };
    const gs: G[] = [];
    for (const r of runs) for (const g of graphemes(r.t.normalize("NFC"))) gs.push({ g, style: r.style, pic: !/^\s+$/.test(g) && !this.writes(g), space: /^[ \t ]+$/.test(g), nl: g === "\n" || g === "\r\n" });
    // (words: the graphemes between spaces, in pieces of one style and one way of drawing)
    type Word = { segs: Seg[]; w: number };
    const measure = (t: string, s: Style, pic: boolean) => (pic ? this.picWidth(t, s.size) : s.font.widthOfTextAtSize(t, s.size));
    const segsOf = (list: G[]): Seg[] => {
      const out: Seg[] = [];
      for (const x of list) {
        const last = out[out.length - 1];
        if (last && last.style === x.style && last.pic === x.pic) last.t += x.g; else out.push({ t: x.g, style: x.style, pic: x.pic, w: 0 });
      }
      for (const s of out) s.w = measure(s.t, s.style, s.pic);
      return out;
    };
    const lines: Line[] = [];
    let cur: Line = { segs: [], w: 0 };
    let space: Seg | null = null;
    const push = () => { lines.push(cur); cur = { segs: [], w: 0 }; space = null; };
    const addWord = (word: Word) => {
      if (cur.segs.length && cur.w + (space?.w || 0) + word.w > width + 0.01) push();
      if (cur.segs.length && space) { cur.segs.push(space); cur.w += space.w; }
      space = null;
      if (word.w <= width + 0.01 || cur.segs.length) { cur.segs.push(...word.segs); cur.w += word.w; return; }
      // (longer than the line: broken grapheme by grapheme)
      for (const s of word.segs) for (const g of graphemes(s.t)) {
        const w = measure(g, s.style, s.pic);
        if (cur.segs.length && cur.w + w > width + 0.01) push();
        const last = cur.segs[cur.segs.length - 1];
        if (last && last.style === s.style && last.pic === s.pic) { last.t += g; last.w += w; } else cur.segs.push({ t: g, style: s.style, pic: s.pic, w });
        cur.w += w;
      }
    };
    let i = 0;
    while (i < gs.length) {
      const x = gs[i];
      if (x.nl) { push(); i++; continue; }
      if (x.space) { if (cur.segs.length) space = { t: " ", style: x.style, pic: false, w: x.style.font.widthOfTextAtSize(" ", x.style.size) }; i++; continue; }
      let j = i;
      while (j < gs.length && !gs[j].space && !gs[j].nl) j++;
      const segs = segsOf(gs.slice(i, j));
      addWord({ segs, w: segs.reduce((n, s) => n + s.w, 0) });
      i = j;
    }
    if (cur.segs.length || !lines.length) lines.push(cur);
    return lines;
  }

  /** One line, its text centred on its line box by the font's capital height; pictures on the same baseline */
  async draw(page: PDFPage, line: Line, x: number, top: number, lh: number, right = false) {
    let at = right ? x - line.w : x;
    for (const s of line.segs) {
      const base = top - lh / 2 - (s.style.size * 0.727) / 2;
      if (s.pic) {
        const p = await this.pic(s.t, s.style.size, s.style.color);
        page.drawImage(p.img, { x: at, y: base - p.down, width: p.w, height: p.h });
      } else if (s.t.trim()) {
        page.drawText(s.t, { x: at, y: base, size: s.style.size, font: s.style.font, color: hex(s.style.color) });
      }
      at += s.w;
    }
  }
}

// ── The pieces of a page, laid out top to bottom ──
type Tile = { photo: TripPhoto | null; x: number; w: number; h: number; dy?: number };
/** Every unit of a day carries `cont`, the words its "…, continued" line takes when it must open a new page (the day's
 *  heading, or the name for a part with none); `head` marks the day's heading, which opens a page as it is */
type Flow = { cont?: string; head?: boolean };
type Unit = Flow & (
  | { kind: "lines"; lines: Line[]; lh: number; gap: number; rule?: boolean; keep?: boolean; x?: number }
  | { kind: "box"; h: number; gap: number; rule?: boolean; keep?: boolean; draw: (page: PDFPage, top: number) => Promise<void> | void; tiles?: Tile[]; /** a block of photos may be cut shorter, to this, to finish a page */ min?: number });

type Placed = { page: PDFPage; x: number; top: number; w: number; h: number; photo: TripPhoto | null };

function roundRect(x: number, y: number, w: number, h: number, r: number) {
  const k = 0.5523 * r;
  return [
    moveTo(x + r, y), lineTo(x + w - r, y), appendBezierCurve(x + w - r + k, y, x + w, y + r - k, x + w, y + r),
    lineTo(x + w, y + h - r), appendBezierCurve(x + w, y + h - r + k, x + w - r + k, y + h, x + w - r, y + h),
    lineTo(x + r, y + h), appendBezierCurve(x + r - k, y + h, x, y + h - r + k, x, y + h - r),
    lineTo(x, y + r), appendBezierCurve(x, y + r - k, x + r - k, y, x + r, y), closePath(),
  ];
}

/** The rows of a photos block in the screen's mosaic (tripSummaries photoLayout): one at its own shape, never taller than
 *  300 pt; two side by side, square; three or more the first at 3 by 2 and the rest in rows of two or three squares. The
 *  screen ends its row with "+N"; a page can't open more, so the rest follow in rows of three, the last row filling the
 *  width */
export function mosaicRows(list: TripPhoto[]): Tile[][] {
  if (!list.length) return [];
  const lay = photoLayout(list.length);
  if (lay.kind === "one") return [[{ photo: list[0], x: 0, w: CW, h: Math.min(300, CW / aloneRatio(list[0].width, list[0].height)) }]];
  const row = (ps: TripPhoto[], h?: number): Tile[] => {
    const w = (CW - GAP * (ps.length - 1)) / ps.length;
    return ps.map((p, i) => ({ photo: p, x: i * (w + GAP), w, h: h ?? w }));
  };
  if (lay.kind === "two") return [row(list)];
  const rows: Tile[][] = [[{ photo: list[0], x: 0, w: CW, h: Math.min(300, CW / 1.5) }]];
  const per = lay.row;
  const square = (CW - GAP * (per - 1)) / per;
  for (let i = 1; i < list.length; i += per) rows.push(row(list.slice(i, i + per), square));
  return rows;
}

/** The strip at 50 to 199: the length's photos in one row (one alone, the full width), at the screen's heights scaled to
 *  the page's column (104 and 140 at about 370 pt) */
export function stripRow(list: TripPhoto[]): Tile[] {
  const h = list.length === 1 ? 124 : 92;
  const w = (CW - GAP * (list.length - 1)) / list.length;
  return list.map((p, i) => ({ photo: p, x: i * (w + GAP), w, h }));
}

export async function makeSummaryPdf(o: PdfInput): Promise<PdfMade> {
  const { signal } = o;
  aborted(signal);
  const base = o.fontBase ?? "";
  const [regular, semi] = await Promise.all([fetchBytes(`${base}/fonts/Inter-Regular.ttf`, signal), fetchBytes(`${base}/fonts/Inter-SemiBold.ttf`, signal)]);
  aborted(signal);
  const doc = await pdfLib.PDFDocument.create();
  doc.registerFontkit(fontkit);
  const subset = o.subset !== false;
  const reg = await doc.embedFont(regular, { subset });
  const bold = await doc.embedFont(semi, { subset });
  const face = fontkit.create(regular);
  const w = new Writer(doc, (cp) => face.hasGlyphForCodePoint(cp));
  const st = (font: PDFFont, size: number, color: string): Style => ({ font, size, color });
  const BODY_HIS = st(reg, BODY, INK), BODY_SCOUT = st(reg, BODY, SCOUT), HEAD = st(bold, 13, INK), NOTE = st(reg, SMALL, QUIET);

  const sections: PdfSection[] = pdfSections(o.view, o.v, o.opened || new Set());
  const photoById = new Map(o.view.photos.map((p) => [p.id, p]));
  const photosOf = (ids: string[]) => ids.map((id) => photoById.get(id)).filter((p): p is TripPhoto => !!p);
  const runsOf = (runs: PdfRun[]) => runs.map((r) => ({ t: r.t, style: r.his ? BODY_HIS : BODY_SCOUT }));
  const compact = o.v < 100, mid = o.v < 200;

  // ── the units, top to bottom ──
  const units: Unit[] = [];
  const titleLines = w.lines([{ t: o.name, style: st(bold, 22, INK) }], CW);
  units.push({ kind: "lines", lines: titleLines, lh: 27, gap: 0 });
  // (whose and when, at 12 pt with the year, fix 6; then, only when Scout's words are in it, whose words are whose, here
  // on page one where it is read before the words it explains, fix 3)
  units.push({ kind: "lines", lines: w.lines([{ t: `${o.person}'s notes and photos · ${o.dates}`, style: st(reg, 12, QUIET) }], CW), lh: 16, gap: 2 });
  const scoutWords = sections.some((s) => s.items.some((i) => i.kind === "words" && i.runs.some((r) => !r.his && r.t.trim())));
  const whose = whoseLine(o.person, scoutWords, !!o.themed);
  if (whose) units.push({ kind: "lines", lines: w.lines([{ t: whose, style: NOTE }], CW), lh: SMALL_LH, gap: 4 });
  const topUnits = units.length;
  let first = true;
  /** A block of photos: it may be cut to 60% of its height to finish a page, a photo alone at the full width never under
   *  110 pt (fix 1 a) */
  const tileUnit = (tiles: Tile[], g: { gap: number; rule: boolean }, f: Flow): Unit => {
    const h = Math.max(...tiles.map((t) => t.h));
    const min = Math.max(h * 0.6, tiles.length === 1 && tiles[0].w >= CW - 0.5 ? 110 : 0);
    return { kind: "box", h, ...g, ...f, tiles, draw: () => { /* photos are drawn after the words, one at a time */ }, ...(min < h ? { min } : {}) };
  };
  for (const s of sections) {
    const flow: Flow = { cont: s.heading || o.name };
    // (the heading, a quiet line where the screen has one, and "Planned:", kept with what follows them)
    const head: Line[] = s.heading ? w.lines([{ t: s.heading, style: HEAD }], CW) : [];
    const quiet: Line[] = [...(s.from ? w.lines([{ t: s.from, style: NOTE }], CW) : []), ...(s.planned ? w.lines([{ t: `Planned: ${s.planned}`, style: NOTE }], CW) : [])];
    // (the space a day opens with, a hairline in its middle on all but the first; the space tightens below the whole
    // summary, as on the screen)
    const opening = { gap: first ? 20 : compact ? 22 : mid ? 28 : 32, rule: !first };
    first = false;
    let lead: { gap: number; rule: boolean } | null = opening;
    let prev: "head" | "words" | "note" | "photos" = "head";
    /** The space before the next piece: the day's opening space for its first, else the space after what came before */
    const gapFor = (after: Record<typeof prev, number>) => { if (lead) { const l = lead; lead = null; return l; } return { gap: after[prev], rule: false }; };
    if (head.length || quiet.length) {
      const headH = head.length * 17 + (quiet.length ? 3 + quiet.length * SMALL_LH : 0);
      units.push({ kind: "box", h: headH, ...gapFor({ head: 0, words: 0, note: 0, photos: 0 }), ...flow, head: head.length > 0, keep: true, draw: async (page, top) => {
        let y = top;
        for (const l of head) { await w.draw(page, l, ML, y, 17); y -= 17; }
        if (quiet.length) y -= 3;
        for (const l of quiet) { await w.draw(page, l, ML, y, SMALL_LH); y -= SMALL_LH; }
      } });
    }
    const words = s.items.filter((i) => i.kind === "words") as { kind: "words"; runs: PdfRun[] }[];
    if (s.look === "thumb") {
      // (a line a day: the words beside the day's one photo, a 64 pt square at the right, its top level with the first
      // line's letters; a day with no words, the photo alone at the left)
      const pic = photosOf((s.items.find((i) => i.kind === "photos") as { ids: string[] } | undefined)?.ids || [])[0] || null;
      const narrow = pic && words.length ? CW - 64 - 12 : CW;
      const paras = words.map((x) => w.lines(runsOf(x.runs), narrow));
      const textH = paras.reduce((n, p, k) => n + p.length * BODY_LH + (k ? 7 : 0), 0);
      units.push({ kind: "box", h: Math.max(textH, pic ? 64 + 3 : 0), ...gapFor({ head: 5, words: 7, note: 7, photos: 7 }), ...flow,
        tiles: pic ? [{ photo: pic, x: words.length ? CW - 64 : 0, w: 64, h: 64, dy: 3 }] : [], draw: async (page, top) => {
          let y = top;
          for (const [k, p] of paras.entries()) { if (k) y -= 7; for (const l of p) { await w.draw(page, l, ML, y, BODY_LH); y -= BODY_LH; } }
        } });
      continue;
    }
    for (const item of s.items) {
      if (item.kind === "words") {
        units.push({ kind: "lines", lines: w.lines(runsOf(item.runs), CW), lh: BODY_LH, ...gapFor({ head: 5, words: 7, note: 7, photos: 9 }), ...flow });
        prev = "words";
      } else if (item.kind === "note") {
        // (the far end: each note under its written time, the time kept with its first lines)
        units.push({ kind: "lines", lines: w.lines([{ t: item.when, style: NOTE }], CW), lh: 12, ...gapFor({ head: 6, words: 10, note: 10, photos: 10 }), ...flow, keep: true });
        units.push({ kind: "lines", lines: w.lines([{ t: item.words, style: BODY_HIS }], CW), lh: BODY_LH, gap: 1, ...flow });
        prev = "note";
      } else {
        const list = photosOf(item.ids);
        if (!list.length) continue;
        const rows = s.look === "strip" ? [stripRow(list)] : mosaicRows(list);
        rows.forEach((r, k) => units.push(tileUnit(r, k ? { gap: GAP, rule: false } : gapFor({ head: 7, words: 9, note: 10, photos: 9 }), flow)));
        prev = "photos";
      }
    }
  }

  // ── pages ──
  const pages: PDFPage[] = [];
  const placed: Placed[] = [];
  let page: PDFPage = doc.addPage([PAGE_W, PAGE_H]);
  pages.push(page);
  let y = TOP;
  let atTop = true;
  /** A new page. When what opens it is a day's part and not its heading, the day's heading comes again above it, small:
   *  "Wed, Dec 23 · Saigon to Siem Reap, continued" (fix 1 b, c); a day's photos never sit bare under another day */
  const newPage = async (u?: Unit) => {
    page = doc.addPage([PAGE_W, PAGE_H]); pages.push(page); y = TOP; atTop = true;
    if (!u || u.cont === undefined || u.head) return;
    for (const l of w.lines([{ t: `${u.cont}, continued`, style: NOTE }], CW)) { await w.draw(page, l, ML, y, SMALL_LH); y -= SMALL_LH; }
    y -= 7;
  };
  const rule = (yy: number) => page.drawLine({ start: { x: ML, y: yy }, end: { x: PAGE_W - ML, y: yy }, thickness: 0.5, color: hex(RULE) });
  /** The least of a unit that must sit with the one before it: two lines of a paragraph that may break, all of one that
   *  may not, a block of photos cut as short as it may be, or the whole box */
  const least = (u: Unit) => (u.kind === "lines" ? (u.lines.length >= 4 ? 2 : u.lines.length) * u.lh : u.min ?? u.h);
  const heightOf = (u: Unit) => (u.kind === "lines" ? u.lines.length * u.lh : u.h);
  // (the hairline under the name, on page one)
  let titleDone = false;
  for (let i = 0; i < units.length; i++) {
    aborted(signal);
    const u = units[i];
    const gap = atTop ? 0 : u.gap;
    // (kept with what follows: a heading never the last thing on a page)
    if (u.keep && i + 1 < units.length) {
      const nx = units[i + 1];
      if (!atTop && y - gap - heightOf(u) - nx.gap - least(nx) < MB) await newPage(u);
    }
    const g = atTop ? 0 : u.gap;
    if (u.kind === "lines") {
      let lines = u.lines;
      while (lines.length) {
        const room = Math.floor((y - (atTop ? 0 : g) - MB + 0.01) / u.lh);
        if (room >= lines.length) break;
        // (a paragraph breaks only with two lines or more on each side: never a last line alone at a page's top)
        const k = Math.min(room, lines.length - 2);
        if (k >= 2 && !u.keep) {
          if (!atTop) { if (u.rule) rule(y - g / 2); y -= g; }
          for (const l of lines.slice(0, k)) { await w.draw(page, l, ML + (u.x || 0), y, u.lh); y -= u.lh; }
          lines = lines.slice(k);
          await newPage(u);
          continue;
        }
        if (atTop) break; // (longer than a page and nowhere to break: it runs on)
        await newPage(u);
      }
      if (!atTop) { if (u.rule) rule(y - g / 2); y -= g; }
      for (const l of lines) { await w.draw(page, l, ML + (u.x || 0), y, u.lh); y -= u.lh; }
    } else {
      if (!atTop && y - g - u.h < MB) {
        // (a block of photos that nearly fits is cut shorter, as the screen's cover does, down to 60% of its height, so
        // it finishes its own day's page; otherwise it starts the next page under "…, continued", fix 1 a)
        const room = y - g - MB;
        if (u.min !== undefined && room >= u.min) { u.h = room; for (const t of u.tiles || []) t.h = room; } else await newPage(u);
      }
      if (!atTop) { if (u.rule) rule(y - g / 2); y -= g; }
      await u.draw(page, y);
      for (const t of u.tiles || []) placed.push({ page, x: ML + t.x, top: y - (t.dy || 0), w: t.w, h: t.h, photo: t.photo });
      y -= u.h;
    }
    atTop = false;
    if (!titleDone && i === topUnits - 1) { titleDone = true; y -= 12; rule(y); }
  }

  // ── the photos, one at a time, each canvas let go ──
  const total = placed.filter((p) => p.photo).length;
  let done = 0, skipped = 0;
  o.onProgress?.(0, total);
  for (const p of placed) {
    aborted(signal);
    const bottom = p.top - p.h;
    p.page.pushOperators(pushGraphicsState(), ...roundRect(p.x, bottom, p.w, p.h, RADIUS), clip(), endPath());
    p.page.drawRectangle({ x: p.x, y: bottom, width: p.w, height: p.h, color: hex(GROUND) });
    if (p.photo) {
      const jpg = await photoJpeg(p.photo, p.w, p.h, signal).catch((e) => { if (e instanceof PdfStop && e.why !== "failed") throw e; return null; });
      if (jpg) p.page.drawImage(await doc.embedJpg(jpg), { x: p.x, y: bottom, width: p.w, height: p.h });
      else skipped++;
      done++;
      o.onProgress?.(done, total);
    }
    p.page.pushOperators(popGraphicsState());
  }

  // ── the foot of every page: the name at the left, the page number at the right ──
  const foot = st(reg, 8, QUIET);
  for (const [k, pg] of pages.entries()) {
    const num = w.lines([{ t: String(k + 1), style: foot }], 40)[0];
    let nameLine = w.lines([{ t: o.name, style: foot }], 250)[0];
    if (w.lines([{ t: o.name, style: foot }], 250).length > 1) nameLine = w.lines([{ t: `${nameLine.segs.map((x) => x.t).join("").trim()}…`, style: foot }], 260)[0];
    await w.draw(pg, nameLine, ML, 32, 10);
    await w.draw(pg, num, PAGE_W - ML, 32, 10, true);
  }

  doc.setTitle(`${o.name}, ${o.dates}`, { showInWindowTitleBar: true });
  doc.setAuthor(o.person);
  doc.setCreator("Wander");
  doc.setProducer("Wander");
  doc.setLanguage("en");
  aborted(signal);
  const bytes = await doc.save();
  const name = pdfFileName(o.name, o.dates);
  return { file: new File([bytes as BlobPart], name, { type: "application/pdf" }), bytes, pages: pages.length, photos: total - skipped, skipped, pictures: w.pictures };
}

/** A stored photo cut to its box's shape (as the screen's cover) and shrunk so its long side is at most 1200 px, as a
 *  JPEG at 0.8; the small copy for a box under 160 pt. The canvas and the decoded picture are let go at once. */
async function photoJpeg(p: TripPhoto, w: number, h: number, signal?: AbortSignal): Promise<Uint8Array> {
  const src = await fetchBytes(w < SMALL_BOX && h < SMALL_BOX ? p.thumbUrl : p.url, signal);
  const blob = new Blob([src as BlobPart]);
  let bmp: ImageBitmap | HTMLImageElement;
  let url: string | null = null;
  try { bmp = await createImageBitmap(blob); } catch {
    url = URL.createObjectURL(blob);
    bmp = await new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(new PdfStop("failed")); i.src = url!; });
  }
  try {
    const iw = "naturalWidth" in bmp ? bmp.naturalWidth : bmp.width, ih = "naturalHeight" in bmp ? bmp.naturalHeight : bmp.height;
    if (!iw || !ih) throw new PdfStop("failed");
    // (cover: the largest part of the photo with the box's shape, from its middle)
    const want = w / h;
    let sw = iw, sh = ih;
    if (iw / ih > want) sw = ih * want; else sh = iw / want;
    const sx = (iw - sw) / 2, sy = (ih - sh) / 2;
    const scale = Math.min(1, LONG_SIDE / Math.max(sw, sh));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(sw * scale)); c.height = Math.max(1, Math.round(sh * scale));
    const g = c.getContext("2d")!;
    g.imageSmoothingQuality = "high";
    g.drawImage(bmp as CanvasImageSource, sx, sy, sw, sh, 0, 0, c.width, c.height);
    const out: Blob = await new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new PdfStop("failed"))), "image/jpeg", 0.8));
    c.width = 0; c.height = 0;
    return new Uint8Array(await out.arrayBuffer());
  } finally {
    if ("close" in bmp) bmp.close();
    if (url) URL.revokeObjectURL(url);
  }
}
