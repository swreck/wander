/**
 * The phone's own copy of every other paper a person may see (Batch 263; Ken, Dec 31 2026: "I thought there was an easy
 * way I could put something in Wander that was available to me offline"). Papers for a border keep their own copy, by
 * their own code, exactly as before (lib/borderCopy.ts saveBorderCopies); this is a second set in the same database,
 * made by the same making code, under its own keys:
 *   <person>/<tripId>/kept/<id>/<part>   the file, each page of a PDF as a picture (12 at most), the small copy
 *   <person>/<tripId>/kept-index         what is kept: each paper as the list sent it, its version, which parts
 * No QR cut-out (that is the border's). Everything here is the signed-in person's own: another person's keys are
 * never read. Every write may fail (a full phone): nothing is claimed that was not written.
 */
import type { Paper } from "./papers";
import { phonePerson } from "./offlineStore";
import { borderCopyParts as B, pagePart, savedBorderCopies, copyAddress } from "./borderCopy";

/** How a kept copy is made (made again when this changes) */
const MADE = 1;

export interface KeptCopy {
  id: string;
  /** which copy of its file (the list's version, or when it was kept) */
  version: string;
  /** the paper as the list sent it, so a list can be drawn with no signal */
  paper: Paper;
  pdf: boolean;
  file: boolean;
  /** a picture of a PDF's first page */
  page: boolean;
  /** how many of a PDF's pages are kept as pictures, and how many it has */
  pages?: number;
  pagesOf?: number;
  thumb: boolean;
  made: number;
}
export interface KeptIndex {
  /** when the keeper last finished this list */
  at: string;
  rows: KeptCopy[];
  /** the papers for a border as the full list sent them (their copies are borderCopy's): for drawing a list only */
  listed: Paper[];
  sharedWith: string | null;
  /** how many papers (not for a border) the person may see */
  wanted: number;
}

const base = (tripId: string) => `${phonePerson()}/${tripId}`;
/** A kept paper's id in borderCopy's part keys: <person>/<tripId>/kept/<id>/<part> */
export const keptId = (id: string) => `kept/${id}`;
const partKey = (tripId: string, id: string, part: string) => `${base(tripId)}/${keptId(id)}/${part}`;
const indexKey = (tripId: string) => `${base(tripId)}/kept-index`;
const versionOf = (p: Pick<Paper, "version" | "createdAt">) => String(p.version || p.createdAt);

export async function savedKept(tripId: string): Promise<KeptIndex | null> {
  try {
    const s = await B.get(indexKey(tripId));
    if (!s) return null;
    const j = JSON.parse(s) as KeptIndex;
    return j && Array.isArray(j.rows) ? { ...j, listed: Array.isArray(j.listed) ? j.listed : [] } : null;
  } catch { return null; }
}

/** The order the keeper works in: papers of today and the days ahead first (soonest first), then the newest */
export function keepingOrder(papers: Paper[], today: string): Paper[] {
  const ahead = papers.filter((p) => !!p.dayDate && p.dayDate >= today).sort((a, b) => a.dayDate!.localeCompare(b.dayDate!) || versionOf(b).localeCompare(versionOf(a)));
  const rest = papers.filter((p) => !(p.dayDate && p.dayDate >= today)).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return [...ahead, ...rest];
}

type Made = { file: true; page: boolean; thumb: boolean; pages?: number; pagesOf?: number };
export interface KeepDeps {
  /** the paper's file from Wander, or null */
  fetchFile: (p: Paper) => Promise<Blob | null>;
  /** keep its parts; null when the file itself could not be kept */
  make: (tripId: string, p: Paper, file: Blob, oldPages: number) => Promise<Made | null>;
}

async function fetchFile(p: Paper): Promise<Blob | null> {
  try {
    const r = await fetch(p.url);
    if (!r.ok) return null;
    const b = await r.blob();
    return b.type ? b : new Blob([b], { type: p.pdf ? "application/pdf" : "image/jpeg" });
  } catch { return null; }
}

/** The file, each page of a PDF as a picture, the small copy: borderCopy's own making, without the QR cut-out */
async function make(tripId: string, p: Paper, blob: Blob, oldPages: number): Promise<Made | null> {
  const K = keptId(p.id);
  if (!(await B.keepPart(tripId, K, "file", blob))) return null;
  let page = false, thumb = false, pages = 0, pagesOf = 0;
  if (p.pdf) {
    const r = await B.eachPdfPage(blob, async (c, n) => {
      if (!(await B.keepPart(tripId, K, pagePart(n), await B.toBlob(c, "image/jpeg", 0.9)))) return false;
      if (n === 1) thumb = await B.keepPart(tripId, K, "thumb", await B.toBlob(B.small(c, 240), "image/jpeg", 0.75));
      return true;
    });
    pages = r.drawn; pagesOf = r.of;
    page = pages > 0;
  }
  const img = page ? null : await B.pictureOf(blob);
  if (img) {
    if (p.pdf) page = await B.keepPart(tripId, K, "page", await B.toBlob(B.draw(img, 2400, 3), "image/jpeg", 0.9));
    thumb = await B.keepPart(tripId, K, "thumb", await B.toBlob(B.draw(img, 240, 1), "image/jpeg", 0.75));
  }
  if (p.pdf && !pages && page) pages = 1;
  // (a PDF that had more pages before: the ones past its last go)
  for (let n = Math.max(2, pages + 1); n <= oldPages; n++) await B.put(partKey(tripId, p.id, pagePart(n)), null);
  return { file: true, page, thumb, ...(p.pdf ? { pages, pagesOf: pagesOf || pages } : {}) };
}

async function dropParts(tripId: string, h: KeptCopy) {
  for (const part of ["file", "page", "thumb"]) await B.put(partKey(tripId, h.id, part), null);
  for (let n = 2; n <= (h.pages || 0); n++) await B.put(partKey(tripId, h.id, pagePart(n)), null);
}

/**
 * Bring the phone's copy up to date with the papers this person may see (`list`: Wander's answer to the keeper's own
 * read, never a saved answer). Papers for a border are left to borderCopy and never written here. New or changed ones
 * kept, unchanged ones skipped, ones gone from the list dropped. `onEach` after each paper newly kept. Returns what the
 * phone now holds (as written), or null when the phone's database can't be opened. Never throws.
 */
export async function keepPapers(tripId: string, list: { papers: Paper[]; sharedWith: string | null }, today: string,
  opts: { deps?: Partial<KeepDeps>; onEach?: () => void } = {}): Promise<KeptIndex | null> {
  const deps: KeepDeps = { fetchFile, make, ...opts.deps };
  try {
    if (!(await B.openDb())) return null;
    const had = (await savedKept(tripId))?.rows || [];
    const want = keepingOrder(list.papers.filter((p) => !p.border), today);
    const listed = list.papers.filter((p) => !!p.border);
    const rows: KeptCopy[] = [];
    const write = async (final: boolean) => {
      // (while it works: what was kept before and is still on the list stays claimed, so nothing drops out part way)
      const still = final ? [] : had.filter((h) => want.some((p) => p.id === h.id) && !rows.some((r) => r.id === h.id));
      const index: KeptIndex = { at: new Date().toISOString(), rows: [...rows, ...still], listed, sharedWith: list.sharedWith ?? null, wanted: want.length };
      return (await B.put(indexKey(tripId), JSON.stringify(index))) ? index : null;
    };
    try { void navigator.storage?.persist?.(); } catch { /* asked; the phone decides */ }
    for (const p of want) {
      const old = had.find((h) => h.id === p.id);
      const version = versionOf(p);
      if (old && old.version === version && old.made === MADE && old.file && (await B.has(partKey(tripId, p.id, "file")))) { rows.push({ ...old, paper: p }); continue; }
      const blob = await deps.fetchFile(p);
      const made = blob ? await deps.make(tripId, p, blob, old?.pages || 0) : null;
      // (not kept this time: what the phone had stays, as it was, and its old version is never shown for the new one)
      if (!made) { if (old) rows.push(old); continue; }
      rows.push({ id: p.id, version, paper: p, pdf: !!p.pdf, made: MADE, ...made });
      if (await write(false)) opts.onEach?.();
    }
    // (gone from the list: removed, kept back, now for a border: its copy goes too)
    for (const h of had) if (!rows.some((r) => r.id === h.id)) await dropParts(tripId, h);
    // (the index couldn't be written: claim only what the phone really holds)
    return (await write(true)) ?? (await savedKept(tripId));
  } catch {
    return savedKept(tripId);
  }
}

/** Where the phone holds this version of a paper: its own kept copy, or (read only) its copy as a paper for a border */
export interface PhoneCopy { key: string; pdf: boolean; pages: number; pagesOf: number; page: boolean; thumb: boolean }
export async function copyFor(tripId: string, p: Pick<Paper, "id" | "version" | "createdAt">,
  held?: { kept: KeptIndex | null; border: Awaited<ReturnType<typeof savedBorderCopies>> }): Promise<PhoneCopy | null> {
  const v = versionOf(p);
  const kept = held ? held.kept : await savedKept(tripId);
  const k = kept?.rows.find((r) => r.id === p.id && r.version === v && r.file);
  if (k) return { key: keptId(k.id), pdf: k.pdf, pages: k.pages || 0, pagesOf: k.pagesOf || k.pages || 0, page: k.page, thumb: k.thumb };
  const border = held ? held.border : await savedBorderCopies(tripId);
  const b = border.find((c) => c.id === p.id && c.version === v);
  if (b) return { key: b.id, pdf: b.pdf, pages: b.pages || 0, pagesOf: b.pagesOf || b.pages || 0, page: b.page, thumb: b.thumb };
  return null;
}

/** How many of these papers the phone holds, as they are now */
export async function heldOf(tripId: string, papers: Pick<Paper, "id" | "version" | "createdAt">[]): Promise<number> {
  const held = { kept: await savedKept(tripId), border: await savedBorderCopies(tripId) };
  let n = 0;
  for (const p of papers) if (await copyFor(tripId, p, held)) n++;
  return n;
}

/** A copy ready to show: a photo as a picture, a PDF as its pages (or, with none drawn, the PDF itself) */
export async function openCopy(tripId: string, c: PhoneCopy): Promise<{ picture?: string; pages?: string[]; pdfFile?: string } | null> {
  if (c.pdf && c.pages > 0) {
    const pages = (await Promise.all(Array.from({ length: c.pages }, (_, i) => copyAddress(tripId, c.key, pagePart(i + 1))))).filter((u): u is string => !!u);
    if (pages.length) return { pages };
  }
  const f = await copyAddress(tripId, c.key, "file");
  if (!f) return null;
  return c.pdf ? { pdfFile: f } : { picture: f };
}

/** The copy's file, for the share sheet (works with no signal) */
export async function copyFile(tripId: string, c: PhoneCopy, name: string): Promise<File | null> {
  const s = await B.get(`${base(tripId)}/${c.key}/file`);
  const b = s ? B.fileOf(s) : null;
  return b ? new File([b], name, { type: b.type }) : null;
}

/** The copy's small picture, for a list */
export const copyThumb = (tripId: string, c: PhoneCopy) => (c.thumb ? copyAddress(tripId, c.key, "thumb") : Promise.resolve(null));

/** The papers the phone can list with no signal (a day's page: that day's), newest days first as Wander lists them */
export async function papersOnPhone(tripId: string, date?: string): Promise<{ papers: Paper[]; sharedWith: string | null; at: string } | null> {
  const idx = await savedKept(tripId);
  if (!idx) return null;
  const seen = new Set<string>();
  const all = [...idx.rows.map((r) => r.paper), ...idx.listed].filter((p) => p && !seen.has(p.id) && !!seen.add(p.id));
  const papers = all.filter((p) => !date || p.dayDate === date)
    .sort((a, b) => (b.dayDate || "").localeCompare(a.dayDate || "") || String(b.createdAt).localeCompare(String(a.createdAt)));
  return { papers, sharedWith: idx.sharedWith, at: idx.at };
}
