/**
 * The sources of one stretch of Scout's story (Batch 264, plan section 2.4), in the sample tool's exact text format
 * (trip-data/session-tools/december/b264-story.mts `sourceText`; the trial's answer rests on that format), with short
 * ids the model names in each sentence's `from` (and K, Scout's own knowledge, for background about a place):
 *   N1…   the person's own notes of these days, word for word, with the time each was written (Scout's kept answers out)
 *   L<dd>.<n>  the plan's lines for each day, with the day's city and the hotel that night
 *   B<dd> the tour's own description of the day, S<dd> the organizer's sheet rows (guide/storySources.ts)
 *   P01…  the person's own photos of these days, as images, in time order, each after a line with its time
 * Ahead of them, for every stretch after the first: THE STORY SO FAR.
 *
 * Changes from the sample's words, each to keep it true for any reader: the notes' line says "their own words" and
 * "when they wrote it" (the sample's "his" was its one reader's); the sheet's line names its owner where the sample said "her"; the
 * first line gives the year of the last day; a note put on another day than the one it was written says "about <day>".
 *
 * Photos (plan 2.2 point 7): the stored full copy (~1800 px); a photo whose full copy is over 3.5 MB, or wider or taller
 * than 3,000 px (the API's stricter limit once a request holds more than 20 images), goes as its thumb. At most 24:
 * first any taken within 90 seconds of the one kept before it are dropped, then 24 kept spread evenly through the day
 * order. The rest stay in Photos.
 */
import { Prisma } from "@prisma/client";
import prisma from "../../db.js";
import { isFor, type PlanLine } from "../../planUnderWay.js";
import type { PlanDay } from "../day.js";
import type { Material } from "../material.js";
import type { StorySources } from "../../guide/storySources.js";
import { possessive, sourcesWords, SOURCE_WORDS } from "./prompts.js";
import { shortDay, longDay, clockOf, dayMarker, stretchDates, joinNames } from "./words.js";
import type { Stretch, StoryBlock, Sent } from "./types.js";

export const PHOTO_CAP = 24;
export const NEAR_SECONDS = 90;
export const FULL_MAX_BYTES = 3.5 * 1024 * 1024;
export const MANY_IMAGES_PX = 3000;
/** The whole request stays well under the API's 128 MB: past this, the largest full copies go as thumbs */
export const REQUEST_IMAGE_BYTES = 100 * 1024 * 1024;

export type SrcDay = { date: string; city: string | null; hotel: string | null; cameFrom: string | null };
export type SrcNote = { sid: string; id: string; day: string; at: string; words: string; label: string };
export type SrcLine = { sid: string; id: string; day: string; text: string };
export type SrcPiece = { sid: string; day: string; text: string };
export type SrcPhoto = { sid: string; id: string; day: string; takenAt: string | null; label: string; media?: string; data?: string };

/** Everything one stretch's calls are handed. Nothing in it is written anywhere. */
export type StretchInput = {
  key: string; from: string; to: string;
  person: string;                 // the reader's first name
  tour: string | null; owner: string | null;
  days: SrcDay[];                 // every day of the stretch, in order
  mustDays: string[];             // the days with a note or photo of the person's: each needs its day marker
  notes: SrcNote[]; lines: SrcLine[]; tourDays: SrcPiece[]; sheetDays: SrcPiece[];
  photos: SrcPhoto[];             // the photos handed to the model, in time order
  photosAll: number;              // the person's photos of these days, handed or not
  soFar: string | null;           // THE STORY SO FAR, when a stretch was told before this one
  people?: string[];              // the trip's people as Wander spells them (a dictated note may spell one by ear)
};

const two = (n: number) => String(n).padStart(2, "0");
const dd = (d: string) => d.slice(8, 10);
/** A photo's clock as minutes, for the near-duplicate rule; null when it has none */
const minutesOf = (takenAt: string | null) => (takenAt && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(takenAt) ? Date.parse(`${takenAt.slice(0, 16)}:00Z`) / 60_000 : null);

/** Photos in time order: by day, those with a clock first by their clock, those with none last in their day */
export function photoOrder<T extends { dayDate: string; takenAt: string | null }>(photos: T[]): T[] {
  return [...photos].sort((a, b) => a.dayDate.localeCompare(b.dayDate) || (a.takenAt ? 0 : 1) - (b.takenAt ? 0 : 1) || String(a.takenAt || "").localeCompare(String(b.takenAt || "")));
}

/** At most `cap`, from photos in time order: first a photo taken within 90 seconds of the one kept before it goes, then
 *  `cap` kept spread evenly through the rest (the first and the last always kept) */
export function choosePhotos<T extends { takenAt: string | null }>(ordered: T[], cap = PHOTO_CAP): T[] {
  if (ordered.length <= cap) return ordered;
  const apart: T[] = [];
  let last: number | null = null;
  for (const p of ordered) {
    const m = minutesOf(p.takenAt);
    if (m !== null && last !== null && Math.abs(m - last) * 60 <= NEAR_SECONDS) continue;
    apart.push(p);
    if (m !== null) last = m;
  }
  if (apart.length <= cap) return apart;
  const out: T[] = [];
  for (let i = 0; i < cap; i++) out.push(apart[Math.round((i * (apart.length - 1)) / (cap - 1))]);
  return out;
}

/** A plan line as the sources show it: "L26.2 · 9:00 AM · Shuttle to the temple · Hué · 1 hour" */
const lineText = (sid: string, l: PlanLine) =>
  `${sid} · ${l.time && /^\d{1,2}:\d{2}$/.test(l.time) ? clockOf(l.time) : "no time"} · ${String(l.title || "").replace(/\n+/g, " ")}${l.place ? ` · ${l.place}` : ""}${l.detail ? ` · ${l.detail.replace(/\n+/g, " ")}` : ""}`;

/** The stretch's pieces with their short ids, from what was read (pure: the tests and the exam build it too) */
export function piecesOf(o: {
  key: string; from: string; to: string; person: string; sources: StorySources;
  days: string[]; plan: Map<string, PlanDay>; hotelBefore: string | null;
  m: Pick<Material, "notes" | "photos">; soFar: string | null; people?: string[];
}): Omit<StretchInput, "photos"> & { photos: SrcPhoto[] } {
  const inDays = new Set(o.days);
  const notes = o.m.notes.filter((n) => inDays.has(n.day) && n.source !== "scout-answer").sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id))
    .map((n, i): SrcNote => {
      const sid = `N${i + 1}`, wrote = n.at.slice(0, 10);
      const about = n.late ? ` · it opens by saying it is about the day before, ${shortDay(n.day)}` : wrote !== n.day ? ` · about ${shortDay(n.day)}` : "";
      return { sid, id: n.id, day: n.day, at: n.at, words: n.words, label: `${sid} · written ${shortDay(wrote)}, ${clockOf(n.at.slice(11, 16))}${about}` };
    });
  let hotel = o.hotelBefore;
  const days: SrcDay[] = [], lines: SrcLine[] = [];
  for (const d of o.days) {
    const p = o.plan.get(d);
    const ci = (p?.lines || []).filter((l) => l.kind === "checkin").pop();
    if (ci) hotel = String(ci.title || "").replace(/^Check in · /, "").trim() || hotel;
    // A day in the air before the trip's first hotel is in no city yet: the plan files it under the first one
    // (Jan 1 2027: "Monday, Dec 14 · Hanoi" stood over a morning flight out of San Francisco)
    const inTheAir = !hotel && (p?.lines || []).some((l) => l.kind === "flight");
    days.push({ date: d, city: inTheAir ? null : p?.city || null, hotel, cameFrom: inTheAir ? null : p?.cameFrom || null });
    (p?.lines || []).forEach((l, i) => { const sid = `L${dd(d)}.${i + 1}`; lines.push({ sid, id: l.id, day: d, text: lineText(sid, l) }); });
  }
  const tourDays: SrcPiece[] = [], sheetDays: SrcPiece[] = [];
  for (const d of o.days) {
    const e = o.sources.days[d];
    if (e?.tour) tourDays.push({ sid: `B${dd(d)}`, day: d, text: e.tour });
    if (e?.sheet) sheetDays.push({ sid: `S${dd(d)}`, day: d, text: e.sheet });
  }
  const mine = photoOrder(o.m.photos.filter((p) => inDays.has(p.dayDate)));
  const photos = choosePhotos(mine).map((p, i): SrcPhoto => {
    const sid = `P${two(i + 1)}`;
    return { sid, id: p.id, day: p.dayDate, takenAt: p.takenAt, label: `${sid}, taken ${shortDay(p.dayDate)}, ${p.takenAt ? clockOf(p.takenAt.slice(11, 16)) : "time not known"}` };
  });
  const mustDays = o.days.filter((d) => notes.some((n) => n.day === d) || mine.some((p) => p.dayDate === d));
  return { key: o.key, from: o.from, to: o.to, person: o.person, tour: tourDays.length ? o.sources.tour || "the tour" : null, owner: sheetDays.length ? o.sources.owner || "the organizer" : null,
    days, mustDays, notes, lines, tourDays, sheetDays, photos, photosAll: mine.length, soFar: o.soFar, ...(o.people?.length ? { people: o.people } : {}) };
}

/** {sources} in the jobs' words, from what the stretch has */
export const sourcesOf = (x: Pick<StretchInput, "person" | "tour" | "owner" | "notes" | "photos">) =>
  sourcesWords({ person: x.person, tour: x.tour, owner: x.owner, notes: x.notes.length > 0, photos: x.photos.length > 0 });

/** The sources as the model reads them: the sample's format */
export function sourceText(x: StretchInput): string {
  const o: string[] = [];
  const first = x.days[0]?.date || x.from, last = x.days[x.days.length - 1]?.date || x.to;
  const span = first === last ? `${longDay(first)} ${first.slice(0, 4)}` : `${longDay(first)}${first.slice(0, 4) !== last.slice(0, 4) ? ` ${first.slice(0, 4)}` : ""} to ${longDay(last)} ${last.slice(0, 4)}`;
  o.push(SOURCE_WORDS.first(x.person, span), "");
  if (x.people?.length) o.push(SOURCE_WORDS.people(x.people), "");
  const P = x.person.toUpperCase();
  if (x.notes.length) {
    o.push(SOURCE_WORDS.notes(P), "");
    for (const n of x.notes) o.push(n.label, n.words, "");
  }
  o.push(SOURCE_WORDS.plan, "");
  for (const d of x.days) {
    o.push(`${shortDay(d.date)}${d.city ? ` · city: ${d.city}` : ""}${d.hotel ? ` · hotel that night: ${d.hotel}` : ""}${d.cameFrom ? ` · came from ${d.cameFrom}` : ""}`);
    for (const l of x.lines.filter((y) => y.day === d.date)) o.push(l.text);
    o.push("");
  }
  if (x.tourDays.length && x.tour) {
    o.push(SOURCE_WORDS.tour(x.tour.toUpperCase(), possessive(x.tour)), "");
    for (const b of x.tourDays) o.push(`${b.sid} · ${shortDay(b.day)}`, b.text, "");
  }
  if (x.sheetDays.length && x.owner) {
    o.push(SOURCE_WORDS.sheet(possessive(x.owner).toUpperCase(), possessive(x.owner), x.owner), "");
    for (const s of x.sheetDays) o.push(`${s.sid} · ${shortDay(s.day)}`, s.text, "");
  }
  if (x.photos.length) o.push(SOURCE_WORDS.photos(P, x.photos.length));
  return o.join("\n");
}

/** The first user message's opening, shared by every call of the stretch: THE STORY SO FAR, the sources, the photos.
 *  The one cache breakpoint sits on its last block (the last image, or the sources when there are none) */
export function sharedPrefix(x: StretchInput): any[] {
  const text = `${x.soFar ? `${x.soFar}\n\n` : ""}${sourceText(x)}`;
  const out: any[] = [{ type: "text", text }];
  for (const p of x.photos) {
    if (!p.data || !p.media) continue;
    out.push({ type: "text", text: p.label }, { type: "image", source: { type: "base64", media_type: p.media, data: p.data } });
  }
  out[out.length - 1] = { ...out[out.length - 1], cache_control: { type: "ephemeral" } };
  return out;
}

/** THE STORY SO FAR: the stretch told just before these days, as plain text with its day markers, at "The story" (its
 *  level 3 sentences, background in: what most people read, so a carried-over thread meets words the reader saw), and
 *  one line (dates, cities) for each stretch before that */
export function storySoFar(before: Pick<Stretch, "from" | "to" | "cities" | "blocks">[]): string | null {
  const told = before.filter((s) => s.blocks.some((b) => b.type === "para"));
  if (!told.length) return null;
  const last = told[told.length - 1];
  const o = [SOURCE_WORDS.soFarHead];
  for (const s of told.slice(0, -1)) o.push(SOURCE_WORDS.soFarEarlier(stretchDates(s.from, s.to), joinNames(s.cities)));
  o.push("", SOURCE_WORDS.soFarLast);
  for (const b of last.blocks as StoryBlock[]) {
    if (b.type === "day") o.push("", dayMarker(b.date, b.city));
    else if (b.type === "para") { const t = sentsAt(b, 3).map((s) => s.t).join(" "); if (t) o.push(t); }
  }
  return o.join("\n");
}

/** A paragraph's sentences at a length: level `n` or lower (a story read at 3, 4 or 5; a short telling at 1 or 2) */
export const sentsAt = (b: { sents?: unknown }, n: number): Sent[] => (Array.isArray(b.sents) ? (b.sents as Sent[]) : []).filter((s) => s && typeof s.t === "string" && Number(s.lv) <= n);

/** The image's own type, from its first bytes; null for one the model is not sent (it stays in Photos) */
export function imageType(b: Uint8Array): string | null {
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  if (b.length > 6 && b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46) return "image/gif";
  if (b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50) return "image/webp";
  return null;
}

/** Which copy of each photo goes (pure): the full copy, or the thumb when the full one is too large, and the largest
 *  full copies as thumbs until the whole is under REQUEST_IMAGE_BYTES (base64 grows a third) */
export function copiesFor(rows: { id: string; full: number; thumb: number; width: number | null; height: number | null }[]): Map<string, "image" | "thumb"> {
  const out = new Map<string, "image" | "thumb">();
  for (const r of rows) out.set(r.id, r.full > FULL_MAX_BYTES || (r.width || 0) > MANY_IMAGES_PX || (r.height || 0) > MANY_IMAGES_PX ? "thumb" : "image");
  const size = () => rows.reduce((n, r) => n + (out.get(r.id) === "image" ? r.full : r.thumb), 0) * 4 / 3;
  for (const r of [...rows].sort((a, b) => b.full - a.full)) {
    if (size() <= REQUEST_IMAGE_BYTES) break;
    if (out.get(r.id) === "image") out.set(r.id, "thumb");
  }
  return out;
}

/** Each chosen photo's bytes, read (select only), as base64 with its type. One that can't be read or isn't a picture the
 *  model takes is left out of the stretch's photos (it stays in Photos) */
export async function withImages(photos: SrcPhoto[]): Promise<SrcPhoto[]> {
  if (!photos.length) return photos;
  const ids = photos.map((p) => p.id);
  const rows = await prisma.$queryRaw<{ id: string; full_bytes: number; thumb_bytes: number; width: number | null; height: number | null }[]>`
    SELECT id, octet_length(image)::int AS full_bytes, octet_length(thumb)::int AS thumb_bytes, width, height FROM trip_photos WHERE id IN (${Prisma.join(ids)})`;
  const copy = copiesFor(rows.map((r) => ({ id: r.id, full: Number(r.full_bytes), thumb: Number(r.thumb_bytes), width: r.width, height: r.height })));
  const out: SrcPhoto[] = [];
  for (const p of photos) {
    const which = copy.get(p.id);
    if (!which) continue;
    const r = await prisma.tripPhoto.findUnique({ where: { id: p.id }, select: which === "image" ? { image: true } : { thumb: true } }) as { image?: Uint8Array; thumb?: Uint8Array } | null;
    const bytes = r ? (which === "image" ? r.image : r.thumb) : null;
    const media = bytes ? imageType(bytes) : null;
    if (!bytes || !media) continue;
    out.push({ ...p, media, data: Buffer.from(bytes).toString("base64") });
  }
  // (the ids run P01… again over what is sent, so the model never sees a gap or an id with no picture)
  return out.map((p, i) => {
    const sid = `P${two(i + 1)}`;
    return { ...p, sid, label: p.label.replace(/^P\d+/, sid) };
  });
}

/** The hotel the person slept in the night before a stretch: the last check-in of theirs before its first day */
export async function hotelBefore(tripId: string, person: string, from: string): Promise<string | null> {
  const rows = await prisma.guideItem.findMany({ where: { tripId, kind: "checkin", date: { lt: new Date(`${from}T00:00:00Z`) } }, orderBy: [{ date: "desc" }, { sortOrder: "desc" }], take: 30, select: { title: true, forWhom: true } });
  const r = rows.find((x) => isFor({ forWhom: x.forWhom }, person));
  return r ? String(r.title || "").replace(/^Check in · /, "").trim() || null : null;
}

/** One stretch's input, read from the database (select only) */
export async function gatherStretch(o: {
  tripId: string; key: string; from: string; to: string; days: string[]; personName: string; first: string;
  m: Pick<Material, "notes" | "photos">; plan: Map<string, PlanDay>; sources: StorySources; soFar: string | null; people?: string[];
}): Promise<StretchInput> {
  const before = await hotelBefore(o.tripId, o.personName, o.from).catch(() => null);
  const x = piecesOf({ key: o.key, from: o.from, to: o.to, person: o.first, sources: o.sources, days: o.days, plan: o.plan, hotelBefore: before, m: o.m, soFar: o.soFar, people: o.people });
  return { ...x, photos: await withImages(x.photos) };
}
