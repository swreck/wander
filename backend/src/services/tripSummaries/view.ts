/**
 * What the summary screens are sent (Batch 259, plan section 3.5): a person's summaries and the choices for a new one,
 * and one summary as it reads now, with its photos, the notes it was written from, its earlier versions and what has
 * changed since. Reading never calls a model: the phone asks again every 1.5 s while a writing runs.
 */
import prisma from "../db.js";
import { loadAll, inSpan, byDays, STALE_MS, orderLater, type Material, type Span } from "./write.js";
import { dayHeading, headingOf } from "./day.js";
import { withSents, textAt, EVERY_WORD } from "./length.js";
import type { Section, LeftOut, NoteStamp } from "./types.js";

export const KIND_WORDS: Record<string, string> = { facts: "just the facts", themes: "themes", own: "your own description" };
const md = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
/** "Dec 11 to 29", "Dec 30 to Jan 2", "Dec 28" */
export function datesWords(from: string, to: string): string {
  if (from === to) return md(from);
  return `${md(from)} to ${from.slice(0, 7) === to.slice(0, 7) ? Number(to.slice(8)) : md(to)}`;
}
/** The title, the days in words: "The trip so far", "Hoi An", "Mon, Dec 28", "Dec 26 to 29" */
export function titleOf(s: Span, tripOver: boolean): string {
  if (s.spanKind === "trip") return tripOver ? "The whole trip" : "The trip so far";
  if (s.spanKind === "city") return s.spanCity || datesWords(s.spanFrom, s.spanTo);
  if (s.spanKind === "day" || s.spanFrom === s.spanTo) return dayHeading(s.spanFrom, null);
  return datesWords(s.spanFrom, s.spanTo);
}

/** Their own description as a title: "A letter" or "A postcard" when it names one, else its first words */
export function ownTitle(words: string | null): string {
  const w = String(words || "").trim();
  if (/\bletter\b/i.test(w)) return "A letter";
  if (/\bpostcard\b/i.test(w)) return "A postcard";
  const parts = w.split(/\s+/).filter(Boolean);
  if (!parts.length) return "Your description";
  const first = parts.slice(0, 6).join(" ").replace(/[\s.,;:!?…-]+$/, "");
  return `${first.charAt(0).toUpperCase()}${first.slice(1)}${parts.length > 6 ? "…" : ""}`;
}
/** The kind in a row's words: "just the facts", "themes", "a letter" */
export function kindWordsOf(kind: string, ownWords: string | null): string {
  if (kind !== "own") return KIND_WORDS[kind] || kind;
  const t = ownTitle(ownWords);
  return /^(A|An|The) /.test(t) ? `${t.charAt(0).toLowerCase()}${t.slice(1)}` : t;
}
/** The title over a summary: its days in words, and for one day the kind, since the day's own heading is right under it
 *  (fix K, Dec 30 2026: "Fri, Dec 18" and then "Fri, Dec 18 · Hanoi to Ha Long Bay") */
export function pageTitleOf(s: Span & { kind: string; ownWords: string | null }, tripOver: boolean): string {
  if (!(s.spanKind === "day" || (s.spanKind === "days" && s.spanFrom === s.spanTo))) return titleOf(s, tripOver);
  return s.kind === "facts" ? "Just the facts" : s.kind === "themes" ? "Themes" : ownTitle(s.ownWords);
}

async function tripOverOf(tripId: string, m: Material): Promise<boolean> {
  const t = await prisma.trip.findUnique({ where: { id: tripId }, select: { endDate: true } });
  if (!t?.endDate) return false;
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: m.tripZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  return today > t.endDate.toISOString().slice(0, 10);
}

const countable = (m: Material) => m.notes.filter((n) => n.source !== "scout-answer");

/** The choices for a new summary: the whole trip, each of their cities, each of their days, with counts */
export async function choicesFor(tripId: string, me: string) {
  const all = await loadAll(tripId, me);
  const over = await tripOverOf(tripId, all);
  const count = (days: string[]) => ({ notes: countable(all).filter((n) => days.includes(n.day)).length, photos: all.photos.filter((p) => days.includes(p.dayDate)).length });
  const days = all.days.map((d) => ({ date: d, city: all.plan.get(d)?.city || null, heading: headingOf(d, all.plan.get(d)), ...count([d]) }));
  const cities: { city: string; from: string; to: string; notes: number; photos: number }[] = [];
  for (const d of days) {
    if (!d.city) continue;
    const c = cities.find((x) => x.city === d.city);
    if (c) { c.to = d.date; c.notes += d.notes; c.photos += d.photos; } else cities.push({ city: d.city, from: d.date, to: d.date, notes: d.notes, photos: d.photos });
  }
  const from = all.days[0] || null, to = all.days[all.days.length - 1] || null;
  return {
    person: all.person,
    trip: from && to ? { from, to, title: over ? "The whole trip" : "The trip so far", dates: datesWords(from, to), ...count(all.days) } : null,
    cities: cities.map((c) => ({ ...c, dates: datesWords(c.from, c.to) })),
    days,
  };
}

type VersionRow = { id: string; number: number; status: string; how: string; ask: string | null; sections: unknown; leftOut: unknown; noteIds: unknown; photoIds: unknown; createdAt: Date; updatedAt: Date };
type SummaryRow = { id: string; tripId: string; travelerId: string; kind: string; ownWords: string | null; spanKind: string; spanCity: string | null; spanFrom: string; spanTo: string; everything: boolean; openedAt: Date; createdAt: Date };

/** writing → stopped when it has not moved for 3 minutes */
export const statusOf = (v: Pick<VersionRow, "status" | "updatedAt">) => (v.status === "writing" && Date.now() - v.updatedAt.getTime() > STALE_MS ? "stopped" : v.status);
/** A version a person may read: done, stopped partway, or a facts writing coming in day by day */
export const readable = (s: Pick<SummaryRow, "kind">, v: Pick<VersionRow, "status" | "updatedAt" | "how">) => {
  const st = statusOf(v);
  if (st === "done") return true;
  return byDays(s.kind, v.how) && (st === "writing" || st === "stopped");
};

/** Added and changed since a version was written: new notes and photos, and notes or photos changed or gone */
export function changedSince(v: Pick<VersionRow, "noteIds" | "photoIds">, m: Material) {
  const was = new Map((v.noteIds as (NoteStamp & { d?: string })[]).map((n) => [n.id, n]));
  const wasPhotos = new Set((v.photoIds as { id: string }[]).map((p) => p.id));
  const added = { notes: m.notes.filter((n) => !was.has(n.id) && n.source !== "scout-answer").length, photos: m.photos.filter((p) => !wasPhotos.has(p.id)).length };
  const nowNotes = new Map(m.notes.map((n) => [n.id, n.h]));
  const nowPhotos = new Set(m.photos.map((p) => p.id));
  const changed = [...was.values()].some((n) => nowNotes.get(n.id) !== n.h) || [...wasPhotos].some((id) => !nowPhotos.has(id));
  return { added, changed };
}

/** The whole trip and a city run from their first day to their last as they are now */
const spanDates = (s: Pick<SummaryRow, "spanKind" | "spanFrom" | "spanTo">, m: Material) =>
  (s.spanKind === "trip" || s.spanKind === "city") && m.days.length ? datesWords(m.days[0], m.days[m.days.length - 1]) : datesWords(s.spanFrom, s.spanTo);
const spanOf = (s: SummaryRow): Span => ({ spanKind: s.spanKind as Span["spanKind"], spanCity: s.spanCity, spanFrom: s.spanFrom, spanTo: s.spanTo });

/** A version's line in "Earlier versions": its time, and how it came */
function versionLine(v: VersionRow) {
  const how = v.how === "first" ? "the first" : v.how === "asked" ? `you asked: ${v.ask || ""}` : v.how === "edited" ? `you edited ${v.ask && /^\d{4}-\d{2}-\d{2}$/.test(v.ask) ? md(v.ask) : "it"}` : v.how === "everything" ? "with everything written in" : "your new notes written in";
  return { number: v.number, at: v.createdAt.toISOString(), how };
}

/** One summary as it reads now (`want`: a version number asked for) */
export async function summaryView(s: SummaryRow, want: number | null) {
  const versions = await prisma.tripSummaryVersion.findMany({ where: { summaryId: s.id }, orderBy: { number: "asc" } }) as VersionRow[];
  const all = await loadAll(s.tripId, s.travelerId);
  const m = inSpan(all, spanOf(s));
  const over = await tripOverOf(s.tripId, all);
  const good = versions.filter((v) => readable(s, v));
  const newest = good[good.length - 1] || null;
  const shown = (want ? good.find((v) => v.number === want) : null) || newest;
  // (a one-call writing still going, or stopped, newer than what is shown; and the last that could not be written)
  const last = versions[versions.length - 1] || null;
  const pending = last && !readable(s, last) && (!shown || last.number > shown.number) && ["writing", "stopped"].includes(statusOf(last)) ? last : null;
  const failed = last && !pending && (!newest || last.number > newest.number) && ["couldnt", "ceiling", "down"].includes(last.status) ? last : null;
  const stored = (shown?.sections as Section[]) || [];
  // (Batch 260: every words block goes out with its sentences, so the phone never splits text itself: the stored order,
  // or plain order for one never ordered. A done version with a section Scout has not ordered is ordered once in the
  // background, and reads in Scout's order from the next look)
  const sections = stored.map((x) => withSents(x));
  if (shown && statusOf(shown) === "done") orderLater(shown.id, stored, all.person, s.kind);
  const leftOut = (shown?.leftOut as LeftOut[]) || [];
  const cited = new Set(sections.flatMap((x) => x.noteIds));
  const used = [...cited].filter((id) => !leftOut.some((l) => l.noteId === id));
  const photoIds = new Set(sections.flatMap((x) => x.blocks.flatMap((b) => (b.type === "photos" ? b.ids : []))));
  const others = await prisma.tripSummary.findMany({ where: { tripId: s.tripId, travelerId: s.travelerId, NOT: { id: s.id } }, orderBy: { openedAt: "desc" }, include: { versions: { orderBy: { number: "desc" }, take: 1, select: { createdAt: true } } } });
  const noteRows = m.notes.filter((n) => cited.has(n.id) || leftOut.some((l) => l.noteId === n.id));
  return {
    summary: { id: s.id, tripId: s.tripId, kind: s.kind, ownWords: s.ownWords, spanKind: s.spanKind, spanCity: s.spanCity, spanFrom: s.spanFrom, spanTo: s.spanTo, everything: s.everything,
      title: pageTitleOf({ ...spanOf(s), kind: s.kind, ownWords: s.ownWords }, over), span: titleOf(spanOf(s), over), dates: spanDates(s, m), kindWords: kindWordsOf(s.kind, s.ownWords) },
    version: shown ? { number: shown.number, status: statusOf(shown), how: shown.how, ask: shown.ask, at: shown.createdAt.toISOString(), latest: shown === newest,
      sections, leftOut, noteCount: used.length, photoCount: photoIds.size,
      daysTotal: sections.filter((x) => x.day).length, daysDone: sections.filter((x) => x.day && x.state !== "writing").length } : null,
    writing: pending ? { number: pending.number, status: statusOf(pending), how: pending.how, ask: pending.ask, at: pending.createdAt.toISOString(), notes: countable(m).length } : null,
    notice: failed ? { why: failed.status, how: failed.how, first: !newest, number: failed.number } : null,
    versions: good.map(versionLine),
    photos: m.photos.filter((p) => photoIds.has(p.id)),
    notes: noteRows.map((n) => ({ id: n.id, day: n.day, words: n.words, written: n.written, source: n.source })),
    changed: shown ? changedSince(shown, m) : { added: { notes: 0, photos: 0 }, changed: false },
    others: others.map((o) => ({ id: o.id, title: titleOf(spanOf(o as SummaryRow), over), kindWords: kindWordsOf(o.kind, o.ownWords), at: (o.versions[0]?.createdAt || o.createdAt).toISOString() })),
    counts: { notes: countable(m).length, photos: m.photos.length },
  };
}

/** Scout's read at a length (Batch 260, chat parity): "line", "short", "whole" or "notes" as the control's four stops */
export const LENGTHS: Record<string, number> = { line: 0, short: 100, whole: 200, notes: 300 };
/**
 * A summary's words at a length, section by section, through the same function as the screen and Send: under 250 the
 * sentences that show; at 250 and up the notes each section was written from, word for word, and for a day its notes
 * left out as only details (frontend/src/lib/summaryLength.ts farNotes, sectionWordsAt).
 */
export function wordsAtLength(view: Pick<Awaited<ReturnType<typeof summaryView>>, "version" | "notes">, v: number): { heading: string; words: string }[] {
  const notes = new Map(view.notes.map((n) => [n.id, n]));
  const leftOut = view.version?.leftOut || [];
  return (view.version?.sections || []).map((s) => {
    if (v < EVERY_WORD) return { heading: s.heading, words: textAt(s, v) };
    const cited = s.noteIds.map((id) => notes.get(id)).filter((n): n is NonNullable<typeof n> => !!n);
    const left = s.day ? leftOut.filter((l) => l.why === "logistics" && !s.noteIds.includes(l.noteId)).map((l) => notes.get(l.noteId)).filter((n): n is NonNullable<typeof n> => !!n && n.day === s.day) : [];
    return { heading: s.heading, words: [...cited, ...left].map((n) => n.words.trim()).filter(Boolean).join("\n\n") };
  }).filter((x) => x.words);
}

/** The person's summaries on a trip, newest opened first, each with what has changed since it was written */
export async function summariesOf(tripId: string, me: string) {
  const rows = await prisma.tripSummary.findMany({ where: { tripId, travelerId: me }, orderBy: { openedAt: "desc" }, include: { versions: { orderBy: { number: "asc" } } } });
  if (!rows.length) return [];
  const all = await loadAll(tripId, me);
  const over = await tripOverOf(tripId, all);
  return rows.map((s) => {
    const good = (s.versions as VersionRow[]).filter((v) => readable(s as SummaryRow, v));
    const shown = good[good.length - 1];
    const m = inSpan(all, spanOf(s as SummaryRow));
    return { id: s.id, title: titleOf(spanOf(s as SummaryRow), over), kind: s.kind, kindWords: kindWordsOf(s.kind, s.ownWords), dates: spanDates(s, m),
      spanKind: s.spanKind, spanCity: s.spanCity, spanFrom: s.spanFrom, spanTo: s.spanTo, ownWords: s.ownWords, everything: s.everything,
      writtenAt: shown ? shown.createdAt.toISOString() : null, status: shown ? statusOf(shown) : (s.versions.length ? statusOf(s.versions[s.versions.length - 1] as VersionRow) : null),
      changed: shown ? changedSince(shown, m) : null, openedAt: s.openedAt.toISOString() };
  });
}
