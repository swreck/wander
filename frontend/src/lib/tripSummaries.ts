/**
 * Trip summaries on the phone (Batch 259; backend routes/tripSummaries.ts). Ken (Dec 26 2026): "Confirm a future request
 * for summary connects saved photos to saved notes (with smart ability to exclude notes that are purely logistical like
 * room numbers)". A summary is written from one person's own notes, in their own words, with their own photos beside
 * them. The words on screen are the plan's (trip-data/december-plan/batch-259-notes.md, sections 3.6 and 3.7).
 */
import { api } from "./api";
import type { TripPhoto } from "./tripPhotos";

export type Run = { t: string; his: boolean };
export type Block = { type: "words"; runs: Run[]; noteIds: string[]; from: string | null; to: string | null; edited?: true } | { type: "photos"; ids: string[] };
export type Section = { key: string; day: string | null; heading: string; from: string | null; planned: string | null; state: "writing" | "done" | "asWritten" | "noNotes"; blocks: Block[]; noteIds: string[]; why?: "ceiling" | "down" | "check" };
export type LeftOut = { noteId: string; why: "logistics" | "scout" };
export type SummaryNote = { id: string; day: string; words: string; written: string; source: string };
export type Kind = "facts" | "themes" | "own";
export type SpanKind = "trip" | "city" | "day" | "days";
export type Choice = { spanKind: SpanKind; spanCity?: string | null; spanFrom?: string | null; spanTo?: string | null; kind: Kind; ownWords?: string | null; everything?: boolean };

export type SummaryView = {
  summary: { id: string; tripId: string; kind: Kind; ownWords: string | null; spanKind: SpanKind; spanCity: string | null; spanFrom: string; spanTo: string; everything: boolean; title: string; dates: string; kindWords: string };
  version: { number: number; status: "writing" | "done" | "stopped"; how: string; ask: string | null; at: string; latest: boolean; sections: Section[]; leftOut: LeftOut[]; noteCount: number; photoCount: number; daysTotal: number; daysDone: number } | null;
  writing: { number: number; status: "writing" | "stopped"; how: string; ask: string | null; at: string; notes: number } | null;
  notice: { why: "couldnt" | "ceiling" | "down"; how: string; first: boolean } | null;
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
  whatKind: "What kind",
  oneCity: "One city",
  certainDays: "Certain days",
  facts: "Just the facts",
  factsUnder: "Each day in order, in your own words.",
  themes: "Themes, and what you noticed about people",
  own: "Describe it yourself",
  ownPlaceholder: "A short letter to my kids about the bay.",
  noNotesHere: "No notes in these days.",
  writeIt: "Write it",
  legend: "Dark words are yours. Gray words are Scout's, joining them.",
  noNotesDay: "No notes from this day.",
  asWritten: "Here are your notes from this day, as you wrote them.",
  edited: "You edited this.",
  askBox: "Ask Scout to change it",
  askPlaceholder: "Shorter. More about the food. As a letter to my kids.",
  earlier: "Earlier versions ›",
  send: "Send the words",
  sendUnder: "This sends the words. To send photos, use Photos.",
  others: "Your other summaries",
  remove: "Remove",
  removeAsk: "Remove this summary? Your notes and photos stay.",
  copied: "Copied.",
  // (3.7: never "error", "failed", "generate", "version")
  notSent: "That didn't go through. Try again.",
  offline: "Wander can't reach the internet. What is written so far is kept.",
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
    const total = v.version.daysTotal, done = v.version.daysDone;
    return `Writing your ${plural(total, "day")}. ${done === 1 ? "1 is" : `${done} are`} done. You can leave and come back.`;
  }
  if (v.writing && v.writing.status === "writing") return `Scout is reading your ${plural(v.writing.notes, "note")}. ${ONE_CALL_WAIT} You can leave and come back.`;
  return null;
}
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

/** A photos block on screen: one alone wide, two side by side, three or more in rows of three, five and "+N" past six */
export function photoLayout(n: number): { shown: number; more: number; kind: "one" | "two" | "grid" } {
  if (n <= 1) return { shown: n, more: 0, kind: "one" };
  if (n === 2) return { shown: 2, more: 0, kind: "two" };
  if (n > 6) return { shown: 5, more: n - 5, kind: "grid" };
  return { shown: n, more: 0, kind: "grid" };
}
/** One photo alone: its own shape, never taller than 4 by 3 (width over height at least 3/4) */
export const aloneRatio = (w: number | null, h: number | null) => Math.max(3 / 4, w && h ? w / h : 4 / 3);

/** The words a section holds, its paragraphs apart by a blank line (Edit opens these) */
export const sectionText = (s: Section) => s.blocks.filter((b): b is Extract<Block, { type: "words" }> => b.type === "words").map((b) => b.runs.map((r) => r.t).join("").trim()).join("\n\n");
/** Sending: the title, the dates, then each section's heading and words (no "Planned:" lines, no gray marking) */
export function shareText(v: SummaryView): { title: string; text: string } {
  const parts = [v.summary.title, v.summary.dates, ""];
  for (const s of v.version?.sections || []) {
    const words = sectionText(s);
    if (!words && s.key === "more") continue;
    if (s.heading) parts.push(s.heading);
    if (words) parts.push(words);
    parts.push("");
  }
  return { title: v.summary.title, text: parts.join("\n").replace(/\n{3,}/g, "\n\n").trim() };
}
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
