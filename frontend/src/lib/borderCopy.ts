/**
 * The phone's own copy of a person's papers for the border, so they open at the immigration desk with no signal (Ken,
 * Dec 12 2026: "including showing the QR code in case they scan that at immigration"). Made whenever Wander opens with
 * signal: each paper's file, a picture of a PDF's first page (drawn by the phone itself), and its QR code cut out to show
 * large. Kept per person and per trip; a paper removed or kept back leaves the phone too.
 *
 * Kept in the phone's database (IndexedDB) as text, each part a data address. Not the browser's cache store: with the
 * network off, WebKit failed to read a 400 KB page back out of it ("The I/O read operation failed"; Batch 189's walk),
 * while the same page kept as text opens with nothing but the phone.
 */
import type { Paper } from "./papers";
import { phonePerson } from "./offlineStore";
import { findQr, grayOf } from "./qrFind";

const DB_NAME = "wander-border-papers";
const STORE = "parts";
/** How copies are made: a copy made an older way is made again (2: the forgiving looks for a small code on a photo) */
const MADE = 2;

export interface BorderCopy {
  id: string; title: string; summary: string; border: string; pdf: boolean; version: string; mine: boolean;
  share: Paper["share"]; authorName: string;
  /** a picture of a PDF's first page was made (an iPhone draws one; a computer's Chrome doesn't) */
  page: boolean;
  /** a QR code was found and cut out */
  qr: boolean;
  /** the small copy for the list */
  thumb: boolean;
  /** how it was made (MADE) */
  made?: number;
}
type Part = "file" | "page" | "qr" | "thumb";

const base = (tripId: string) => `${phonePerson()}/${tripId}`;
const partKey = (tripId: string, id: string, part: Part) => `${base(tripId)}/${id}/${part}`;

let opening: Promise<IDBDatabase | null> | null = null;
function openDb(): Promise<IDBDatabase | null> {
  opening ??= new Promise((ok) => {
    try {
      const r = indexedDB.open(DB_NAME, 1);
      r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE); };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ok(null);
      r.onblocked = () => ok(null);
    } catch { ok(null); }
  });
  return opening.then((d) => { if (!d) opening = null; return d; });
}
async function get(key: string): Promise<string | null> {
  const d = await openDb();
  if (!d) return null;
  return new Promise((ok) => {
    try {
      const r = d.transaction(STORE, "readonly").objectStore(STORE).get(key);
      r.onsuccess = () => ok(typeof r.result === "string" ? r.result : null);
      r.onerror = () => ok(null);
    } catch { ok(null); }
  });
}
async function put(key: string, value: string | null): Promise<boolean> {
  const d = await openDb();
  if (!d) return false;
  return new Promise((ok) => {
    try {
      const t = d.transaction(STORE, "readwrite");
      if (value === null) t.objectStore(STORE).delete(key); else t.objectStore(STORE).put(value, key);
      t.oncomplete = () => ok(true);
      t.onerror = () => ok(false);
      t.onabort = () => ok(false);
    } catch { ok(false); }
  });
}

const dataAddress = (b: Blob) => new Promise<string | null>((ok) => {
  const r = new FileReader();
  r.onload = () => ok(typeof r.result === "string" ? r.result : null);
  r.onerror = () => ok(null);
  r.readAsDataURL(b);
});
/** A data address back into a file, with nothing but the phone (no fetch: a fetch can be refused with no network) */
function fileOf(address: string): Blob | null {
  const m = address.match(/^data:([^;,]*)(;base64)?,(.*)$/s);
  if (!m) return null;
  const bytes = m[2] ? Uint8Array.from(atob(m[3]), (ch) => ch.charCodeAt(0)) : new TextEncoder().encode(decodeURIComponent(m[3]));
  return new Blob([bytes], { type: m[1] || "application/octet-stream" });
}

/** What this phone holds for this person on this trip (every country's) */
export async function savedBorderCopies(tripId: string): Promise<BorderCopy[]> {
  try {
    const s = await get(`${base(tripId)}/index`);
    return s ? (JSON.parse(s) as BorderCopy[]) : [];
  } catch { return []; }
}

/** One part of a saved paper, ready to show, or null: a picture as its data address; a PDF's own file as an address on
 *  the phone (an iframe shows it; let go with URL.revokeObjectURL, which a data address ignores) */
export async function copyAddress(tripId: string, id: string, part: Part): Promise<string | null> {
  const s = await get(partKey(tripId, id, part));
  if (!s) return null;
  if (part !== "file" || !s.startsWith("data:application/pdf")) return s;
  const f = fileOf(s);
  return f ? URL.createObjectURL(f) : null;
}

/** A picture from a file: a photo, or a PDF's first page as the phone draws it (WebKit does; others answer null) */
function pictureOf(blob: Blob): Promise<HTMLImageElement | null> {
  return new Promise((ok) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    let done = false;
    const end = (v: HTMLImageElement | null) => { if (done) return; done = true; ok(v); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    img.onload = () => end(img.naturalWidth > 0 ? img : null);
    img.onerror = () => end(null);
    setTimeout(() => end(null), 15_000);
    img.src = url;
  });
}

const toBlob = (c: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob | null>((ok) => c.toBlob((b) => ok(b), type, q));

/** The picture drawn at a size (the longest side `max`, a PDF drawn larger than its points so its words stay sharp) */
function draw(img: HTMLImageElement, max: number, grow: number): HTMLCanvasElement {
  const k = Math.min(grow, max / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.naturalWidth * k));
  c.height = Math.max(1, Math.round(img.naturalHeight * k));
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

/** The QR code cut out of a picture, made at least 720 px across with its squares kept sharp; null when there's none */
/** The looks tried in turn, strict first: the picture's longest side, how much play the corner squares' widths get, and
 *  how much darker than around it counts as dark. (Ken's own Vietnam paper, a 1176 × 1568 photo with an 88-pixel code:
 *  the strict look missed it at every size; the forgiving one found it at 1600, 2400 and 3200, and its cut-out reads.) */
const LOOKS = [
  { max: 2400, tol: 0.5, offset: 12 }, { max: 1600, tol: 0.7, offset: 12 }, { max: 2400, tol: 0.7, offset: 12 },
  { max: 3200, tol: 0.7, offset: 12 }, { max: 1600, tol: 0.7, offset: 5 },
];
export async function qrCutOut(full: HTMLCanvasElement): Promise<Blob | null> {
  let box: { x: number; y: number; w: number; h: number } | null = null, k = 1;
  for (const look of LOOKS) {
    k = Math.min(3, look.max / Math.max(full.width, full.height));
    const c = document.createElement("canvas");
    c.width = Math.round(full.width * k); c.height = Math.round(full.height * k);
    const g = c.getContext("2d", { willReadFrequently: true })!;
    g.imageSmoothingQuality = "high";
    g.drawImage(full, 0, 0, c.width, c.height);
    box = findQr(grayOf(g.getImageData(0, 0, c.width, c.height).data), c.width, c.height, look);
    if (box) break;
  }
  if (!box) return null;
  const sx = Math.max(0, Math.floor(box.x / k)), sy = Math.max(0, Math.floor(box.y / k));
  const sw = Math.min(full.width - sx, Math.ceil(box.w / k)), sh = Math.min(full.height - sy, Math.ceil(box.h / k));
  const grow = Math.max(1, Math.ceil(720 / Math.max(sw, sh)));
  const out = document.createElement("canvas");
  out.width = sw * grow; out.height = sh * grow;
  const og = out.getContext("2d")!;
  // (a small code, as on a photo of a page, is enlarged smoothly; a screenshot's or a PDF's keeps its squares sharp)
  og.imageSmoothingEnabled = grow >= 4;
  og.imageSmoothingQuality = "high";
  og.drawImage(full, sx, sy, sw, sh, 0, 0, out.width, out.height);
  return toBlob(out, "image/png");
}

/** Keep one part (a file as its data address); false when the phone has no room */
async function keepPart(tripId: string, id: string, part: Part, b: Blob | null): Promise<boolean> {
  if (!b) return false;
  const s = await dataAddress(b);
  return !!s && put(partKey(tripId, id, part), s);
}

/**
 * Bring the phone's copy up to date with the papers for the border this person may see on this trip (from the list
 * Wander just sent): new or changed ones saved, removed ones dropped. Returns what the phone now holds. Never throws:
 * with no signal or no room, what was saved before stays.
 */
export async function saveBorderCopies(tripId: string, papers: Paper[]): Promise<BorderCopy[]> {
  if (!(await openDb())) return [];
  const had = await savedBorderCopies(tripId);
  const want = papers.filter((p) => !!p.border);
  const now: BorderCopy[] = [];
  try { void navigator.storage?.persist?.(); } catch { /* asked; the phone decides */ }
  for (const p of want) {
    const old = had.find((h) => h.id === p.id);
    const fresh = { id: p.id, title: p.title, summary: p.summary, border: p.border!, pdf: p.pdf, version: p.version || p.createdAt, mine: p.mine, share: p.share, authorName: p.authorName };
    if (old && old.version === fresh.version && old.made === MADE && (await get(partKey(tripId, p.id, "file")))) { now.push({ ...old, ...fresh }); continue; }
    try {
      const r = await fetch(p.url);
      if (!r.ok) { if (old) now.push(old); continue; }
      const blob = await r.blob();
      if (!(await keepPart(tripId, p.id, "file", blob.type ? blob : new Blob([blob], { type: p.pdf ? "application/pdf" : "image/jpeg" })))) { if (old) now.push(old); continue; }
      let page = false, qr = false, thumb = false;
      const img = await pictureOf(blob);
      if (img) {
        const full = draw(img, 2400, p.pdf ? 3 : 1);
        if (p.pdf) page = await keepPart(tripId, p.id, "page", await toBlob(full, "image/jpeg", 0.9));
        qr = await keepPart(tripId, p.id, "qr", await qrCutOut(full));
        if (!qr) await put(partKey(tripId, p.id, "qr"), null);
        thumb = await keepPart(tripId, p.id, "thumb", await toBlob(draw(img, 240, 1), "image/jpeg", 0.75));
      }
      now.push({ ...fresh, page, qr, thumb, made: MADE });
    } catch {
      if (old) now.push(old);
    }
  }
  // (gone from the list: removed, kept back, no longer for the border — its copy goes too)
  for (const h of had) {
    if (now.some((n) => n.id === h.id)) continue;
    await Promise.all((["file", "page", "qr", "thumb"] as const).map((part) => put(partKey(tripId, h.id, part), null)));
  }
  await put(`${base(tripId)}/index`, JSON.stringify(now));
  return now;
}
