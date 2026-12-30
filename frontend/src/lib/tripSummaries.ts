/**
 * Trip summaries on the phone (Batch 259; backend routes/tripSummaries.ts). Ken (Dec 26 2026): "Confirm a future request
 * for summary connects saved photos to saved notes (with smart ability to exclude notes that are purely logistical like
 * room numbers)". A summary is written from one person's own notes, in their own words, with their own photos beside
 * them. The words on screen are the plan's (trip-data/december-plan/batch-259-notes.md, sections 3.6 and 3.7).
 */
import { api } from "./api";
import type { TripPhoto } from "./tripPhotos";

export type Run = { t: string; his: boolean };
/** `sents` (Batch 260): one [start offset, rank] per sentence, filled by the server for every words block, so the page
 *  reads at any length by choosing his sentences (lib/summaryLength.ts); the phone never splits text itself */
export type Block = { type: "words"; runs: Run[]; noteIds: string[]; from: string | null; to: string | null; edited?: true; sents?: [number, number][] } | { type: "photos"; ids: string[] };
export type Section = { key: string; day: string | null; heading: string; from: string | null; planned: string | null; state: "writing" | "done" | "asWritten" | "noNotes"; blocks: Block[]; noteIds: string[]; why?: "ceiling" | "down" | "check"; ordered?: "scout" | "plain" };
export type LeftOut = { noteId: string; why: "logistics" | "scout" };
export type SummaryNote = { id: string; day: string; words: string; written: string; source: string; /** when it was written, on the day's clock (the far end goes by it) */ at?: string };
export type Kind = "facts" | "themes" | "own";
export type SpanKind = "trip" | "city" | "day" | "days";
export type Choice = { spanKind: SpanKind; spanCity?: string | null; spanFrom?: string | null; spanTo?: string | null; kind: Kind; ownWords?: string | null; everything?: boolean };

export type SummaryView = {
  summary: { id: string; tripId: string; kind: Kind; ownWords: string | null; spanKind: SpanKind; spanCity: string | null; spanFrom: string; spanTo: string; everything: boolean; title: string; span: string; dates: string; kindWords: string };
  version: { number: number; status: "writing" | "done" | "stopped"; how: string; ask: string | null; at: string; latest: boolean; sections: Section[]; leftOut: LeftOut[]; noteCount: number; photoCount: number; daysTotal: number; daysDone: number } | null;
  writing: { number: number; status: "writing" | "stopped"; how: string; ask: string | null; at: string; notes: number } | null;
  notice: { why: "couldnt" | "ceiling" | "down"; how: string; first: boolean; number: number } | null;
  versions: { number: number; at: string; how: string }[];
  photos: TripPhoto[];
  notes: SummaryNote[];
  changed: { added: { notes: number; photos: number }; changed: boolean };
  others: { id: string; title: string; kindWords: string; at: string }[];
  counts: { notes: number; photos: number };
};
export type Choices = {
  person: string;
  trip: { from: string; to: string; title: string; dates: string; notes: number; photos: number } | null;
  cities: { city: string; from: string; to: string; dates: string; notes: number; photos: number }[];
  days: { date: string; city: string | null; heading: string; notes: number; photos: number }[];
};
export type SummaryRow = { id: string; title: string; kind: Kind; kindWords: string; dates: string; spanKind: SpanKind; spanCity: string | null; spanFrom: string; spanTo: string; ownWords: string | null; everything: boolean; writtenAt: string | null; status: string | null; changed: SummaryView["changed"] | null; openedAt: string };

// ── The words (plan 3.6 and 3.7) ──
export const W = {
  title: "A summary of your trip",
  intro: "Written from your notes, in your own words, with your photos beside them.",
  none: "A summary is written from your notes and photos. You have none on this trip yet.",
  writeNote: "Write a note ›",
  whichDays: "Which days",
  whatKind: "How it should read",
  oneCity: "One city",
  certainDays: "Certain days",
  facts: "Just the facts",
  factsUnder: "Each day in order, in your own words.",
  themes: "Themes",
  themesUnder: "What you kept coming back to, and the people you wrote about.",
  headingsScout: "The headings are Scout's. The words under them are yours.",
  // (Batch 260, 3.6: one line where both apply, a theme's headings and Scout's gray joining words)
  // (the fix round, Dec 30: "gray" read as brownish, and "joining them" took a second reading)
  headingsAndGray: "Your words are dark. The headings and the lighter words are Scout's.",
  // (Batch 260, 3.1: the control at the top and the line said once under the dates)
  lengthLabel: "How long it reads",
  lengthHint: "Slide the bar at the top to read this shorter or longer. A pinch on the page does the same.",
  // (Batch 260, 3.4 and the fix round: at the far end, after the time of a note that was left out of the writing)
  leftMark: "left out of the summary",
  yours: "Your summaries",
  writeAnother: "Write another",
  own: "Describe it yourself",
  ownPlaceholder: "A short letter to my kids about the bay.",
  noNotesHere: "No notes in these days.",
  writeIt: "Write it",
  legend: "Your words are dark. The lighter ones are Scout's.",
  noNotesDay: "No notes from this day.",
  asWritten: "Here are your notes from this day, as you wrote them.",
  edited: "You edited this.",
  askBox: "Ask Scout to change it",
  // (Batch 260, 3.6: "Shorter." is the control's job now)
  askPlaceholder: "More about the food. As a letter to my kids.",
  earlier: "How it read before ›",
  openNow: "open now",
  backToNow: "Back to how it reads now ›",
  rewriting: "Scout is rewriting it. This takes a minute or two. You can leave and come back.",
  send: "Send the words",
  sendUnder: "This sends the words at the length you are reading. To send photos, use Photos.",
  // (Batch 261, 3 D: the send sheet. The PDF's words are said in the sheet itself and in lib/summaryPdf)
  sendThis: "Send this summary",
  sendThisUnder: "The words, or a PDF with your photos, at the length you're reading.",
  sendTitle: "Send this summary",
  sendWords: "The words",
  sendWordsUnder: "As text, at the length you're reading.",
  pdfRow: "A PDF with your photos",
  pdfRowNone: "A PDF",
  pdfGo: "Send or save it",
  pdfSave: "Save it",
  pdfOffline: "Making the PDF needs a connection. Try again when you have a signal.",
  pdfFailed: "Wander couldn't make the PDF. Your summary is as it was. Try again.",
  close: "Close",
  // (Batch 261's fix round: a row that waits while Scout writes or rewrites; the notes left out that go with the far end)
  sendWait: "When Scout has finished writing.",
  sendLeft: (n: number) => `At this length it includes ${n} ${n === 1 ? "note" : "notes"} the summary left out.`,
  others: "Your other summaries",
  remove: "Remove",
  removeAsk: "Remove this summary? Your notes and photos stay.",
  copied: "Copied.",
  // (3.7: never "error", "failed", "generate", "version")
  notSent: "That didn't go through. Try again.",
  offline: "Wander can't reach the internet. What is written so far is kept.",
  // (fix N, Dec 30 2026: with no signal a day picked from the sheet did nothing and said nothing)
  offlineTry: "Wander can't reach the internet. Nothing is lost: try again when you have a signal.",
  offlineWriting: "Wander can't reach the internet. The writing carries on, and shows here when you're back.",
  stopped: "This stopped partway. Write the rest ›",
  couldnt: "Scout couldn't write that from your notes alone. Your summary is as it was.",
  couldntFirst: "Scout couldn't write that from your notes alone. Try other words, or choose Just the facts.",
  ceiling: "Scout has written a lot today. Try again tomorrow.",
  // (a model that did not answer: words of the builder's, by rules/tone.md, in the plan's register)
  down: "Scout couldn't write that just now. Your summary is as it was. Try again in a minute.",
  downFirst: "Scout couldn't write that just now. Try again in a minute.",
  leftDetails: "Only details, like a room number",
  leftScout: "Answers from Scout",
  writeAgainIn: "Write it again with these in",
  moreTitle: "More photos from these days",
  cancel: "Cancel",
  save: "Save",
  edit: "Edit",
  dontRemove: "Keep it",
};

/** How long a one-call writing takes, as measured (Batch 259, Dec 29 2026): themes over Ken's 39 notes took 132 s on the
 *  clock with one rewrite; the exam's 8 notes 8 to 12 s. A whole trip day by day: 48 s for his 16 days, said by its own
 *  count of days done. */
export const ONE_CALL_WAIT = "This takes a minute or two.";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/** B: the wait, said in words, never a still screen */
export function waitWords(v: SummaryView): string | null {
  if (v.version && v.version.status === "writing") {
    // (fix M, Dec 30 2026: "Writing your 2 days. 0 are done.")
    const total = v.version.daysTotal, done = v.version.daysDone;
    return `${done ? `${done} of ${plural(total, "day")} written.` : `Writing your ${plural(total, "day")}.`} You can leave and come back.`;
  }
  if (v.writing && v.writing.status === "writing") return v.writing.how === "asked" ? W.rewriting : `Scout is reading your ${plural(v.writing.notes, "note")}. ${ONE_CALL_WAIT} You can leave and come back.`;
  return null;
}
/** An asked change under way: its wait shows where the box was (fix M) */
export const rewriting = (v: SummaryView | null) => !!v?.writing && v.writing.status === "writing" && v.writing.how === "asked";
/** No signal, or no answer from Wander's server (the phone's gateway answered for it) */
export const unreachable = (e: any) => !e?.status || [502, 503, 504].includes(e.status) || (typeof navigator !== "undefined" && navigator.onLine === false);
/** The highest number of anything written or tried for this summary, so the end of a change asked now can be told */
export const lastNumber = (v: SummaryView) => Math.max(0, ...v.versions.map((x) => x.number), v.writing?.number || 0, v.notice?.number || 0);
/** The summary's days with the year, for a PDF kept and opened next year (Batch 261's fix round, fix 6): "Dec 16 to 21,
 *  2026"; across a new year, "Dec 28, 2026 to Jan 3, 2027". The days are its notes' and photos' first and last for a
 *  whole trip or a city (as the server's own dates line), else the days asked for */
export function datesWithYear(v: Pick<SummaryView, "summary" | "notes" | "photos">): string {
  const s = v.summary;
  const days = s.spanKind === "trip" || s.spanKind === "city" ? [...v.notes.map((n) => n.day), ...v.photos.map((p) => p.dayDate)].filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort() : [];
  const from = days[0] || s.spanFrom, to = days[days.length - 1] || s.spanTo;
  if (!/^\d{4}/.test(from || "") || !/^\d{4}/.test(to || "")) return s.dates;
  if (from.slice(0, 4) === to.slice(0, 4)) return `${s.dates}, ${to.slice(0, 4)}`;
  const md = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
  return `${md(from)}, ${from.slice(0, 4)} to ${md(to)}, ${to.slice(0, 4)}`;
}

/** The summary covering the most days (the whole trip first), for the words on the Notes row */
export function mostDays(rows: SummaryRow[]): SummaryRow | null {
  const span = (r: SummaryRow) => (r.spanKind === "trip" ? Infinity : (Date.parse(`${r.spanTo}T12:00:00Z`) - Date.parse(`${r.spanFrom}T12:00:00Z`)) / 86_400_000 + 1);
  // (one that can be read comes before one never written: the day's ceiling can leave a summary with no words)
  const written = rows.filter((r) => r.writtenAt);
  return (written.length ? written : rows).reduce<SummaryRow | null>((best, r) => (!best || span(r) > span(best) ? r : best), null);
}
/** "Wed 16" for a day to tap */
export const dayChip = (d: string) => { const x = new Date(`${d}T12:00:00Z`); return `${x.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" })} ${x.getUTCDate()}`; };
/** "Wed, Dec 16" */
export const dayLong = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
/** "Dec 11 to 29 · from 38 of your notes and 56 photos" */
export function fromLine(v: SummaryView): string {
  const n = v.version?.noteCount || 0, p = v.version?.photoCount || 0;
  const what = n && p ? `from ${n} of your notes and ${plural(p, "photo")}` : n ? `from ${n === 1 ? "1 of your notes" : `${n} of your notes`}` : p ? plural(p, "photo") : "";
  return what ? `${v.summary.dates} · ${what}` : v.summary.dates;
}
/** "You have added 2 notes and 3 photos since this was written." or null */
export function addedLine(c: SummaryView["changed"]): string | null {
  const { notes, photos } = c.added;
  if (!notes && !photos) return null;
  const parts = [notes ? plural(notes, "note") : "", photos ? plural(photos, "photo") : ""].filter(Boolean).join(" and ");
  return `You have added ${parts} since this was written.`;
}
/** "Tue 9:02 PM" on the phone's own clock */
export const whenWords = (iso: string) => new Date(iso).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" });
/** The kind, as the second button says it */
export const kindButton = (k: Kind) => (k === "facts" ? W.facts : k === "themes" ? "Themes" : "Your description");
export const leftOutWords = (n: number) => `${plural(n, "note")} left out ›`;
export const dayNotesWords = (n: number) => (n === 1 ? "Your note from this day ›" : `Your ${n} notes from this day ›`);
export const themeNotesWords = (n: number) => (n === 1 ? "The note this comes from ›" : `The ${n} notes this comes from ›`);

/** A photos block on screen (fix O, Dec 30 2026: a strip of three small squares beside Polarsteps' full-width pictures).
 *  One: the full width. Two: side by side, square. Three or more: the first at full width, 3 by 2, then the next two
 *  (three photos) or three in one row, the last of them carrying "+N" when more remain. */
export function photoLayout(n: number): { kind: "one" | "two" | "lead"; row: number; more: number } {
  if (n <= 1) return { kind: "one", row: 0, more: 0 };
  if (n === 2) return { kind: "two", row: 0, more: 0 };
  const row = n === 3 ? 2 : 3;
  return { kind: "lead", row, more: Math.max(0, n - 1 - row) };
}
/** One photo alone: its own shape, never taller than 4 by 5 (width over height at least 4/5) */
export const aloneRatio = (w: number | null, h: number | null) => Math.max(4 / 5, w && h ? w / h : 4 / 3);

/** The words a section holds, its paragraphs apart by a blank line (Edit opens these) */
export const sectionText = (s: Section) => s.blocks.filter((b): b is Extract<Block, { type: "words" }> => b.type === "words").map((b) => b.runs.map((r) => r.t).join("").trim()).join("\n\n");
// (Sending moved to lib/summaryLength.ts shareText in Batch 260: it sends what is showing, at the length being read)
/** Anything of Scout's on screen, so the one line about whose words are whose is worth saying */
export const hasScoutWords = (v: SummaryView) => (v.version?.sections || []).some((s) => s.blocks.some((b) => b.type === "words" && b.runs.some((r) => !r.his && r.t.trim())));

// ── The server ──
const base = "/trip-summaries";
export const listSummaries = (tripId: string) => api.get<{ summaries: SummaryRow[]; choices: Choices }>(`${base}/trip/${tripId}`, {});
export const createSummary = (tripId: string, c: Choice) => api.post<{ id: string }>(`${base}/trip/${tripId}`, c);
/** A fresh read every time (the phone asks again every 1.5 s while a writing runs; never a shared copy) */
export const readSummary = (id: string, version?: number | null) => api.get<SummaryView>(`${base}/${id}${version ? `?version=${version}` : ""}`, {});
export const askChange = (id: string, ask: string, from?: number | null) => api.post<{ id: string; writing?: boolean }>(`${base}/${id}/change`, { ask, ...(from ? { from } : {}) });
export const writeIn = (id: string) => api.post<{ id: string }>(`${base}/${id}/write-in`, {});
export const writeEverything = (id: string) => api.post<{ id: string }>(`${base}/${id}/everything`, {});
export const writeRest = (id: string) => api.post<{ id: string }>(`${base}/${id}/rest`, {});
export const editSection = (id: string, version: number, key: string, text: string) => api.patch<{ id: string }>(`${base}/${id}/section`, { version, key, text });
export const removeSummary = (id: string) => api.delete<{ removed: boolean }>(`${base}/${id}`);
