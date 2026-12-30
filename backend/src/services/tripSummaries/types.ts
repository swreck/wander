/**
 * Trip summaries (Batch 259): the shapes a summary's versions keep. Ken (Dec 26 2026): "Confirm a future request for
 * summary connects saved photos to saved notes (with smart ability to exclude notes that are purely logistical like
 * room numbers)". Plan: trip-data/december-plan/batch-259-notes.md, section 3.3.
 */

/** A stretch of words: `his` when found in the cited notes, three or more words in a row; the rest are Scout's */
export type Run = { t: string; his: boolean };
/** `sents` (Batch 260, length.ts): one [start offset, rank] per sentence in page order, so the summary reads at any
 *  length by choosing his sentences, never rewriting them. Rank 1 is kept longest; 0 is always shown. */
export type WordsBlock = { type: "words"; runs: Run[]; noteIds: string[]; from: string | null; to: string | null; edited?: true; sents?: [number, number][] };
export type PhotosBlock = { type: "photos"; ids: string[] };
export type Block = WordsBlock | PhotosBlock;
export type SectionState = "writing" | "done" | "asWritten" | "noNotes";
export type Section = {
  key: string;                    // a day "2026-12-16", "t1", "t2" for a theme, "more" for the photos no section took
  day: string | null;             // set when the section is one day
  heading: string;                // "Wed, Dec 16 · Hanoi" (server-built for a day) or the theme's words
  from: string | null;            // themes: "From Dec 16, 18 and 21", server-built from the cited notes
  planned: string | null;         // a day: the plan's lines, server-built
  state: SectionState;
  blocks: Block[];
  noteIds: string[];
  /** a day that fell back to its notes as written: why (the day's ceiling, the model down, or the check) */
  why?: "ceiling" | "down" | "check";
  /** how its sentences were put in order (Batch 260): by Scout, or plain order when Scout was not asked or could not */
  ordered?: "scout" | "plain";
};
export type Kind = "facts" | "themes" | "own";
export type SpanKind = "trip" | "city" | "day" | "days";
export type LeftOut = { noteId: string; why: "logistics" | "scout" };
/** A note as it was read: its id and a short hash of its words then */
export type NoteStamp = { id: string; h: string };
/** A paragraph as a writer answers it */
export type Para = { text: string; noteIds: string[]; from: string | null; to: string | null };
export type VersionStatus = "writing" | "done" | "stopped" | "couldnt" | "ceiling";
export type How = "first" | "asked" | "edited" | "new-notes" | "everything";
