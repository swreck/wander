/**
 * The section shapes the length bar works on (Batch 260, length.ts and order.ts), kept by the plan amendment of Jan 1
 * 2027 (batch-264-notes.md): the story will read at any length, and a later step (plan 2.14) ranks its sentences. The
 * shapes that were only about a summary in the traveler's own words went with Batch 264.
 */

/** A stretch of words: `his: false` marks Scout's joining words; a run with no mark is never treated as Scout's */
export type Run = { t: string; his: boolean };
/** `sents` (Batch 260, length.ts): one [start offset, rank] per sentence in page order, so the words read at any length
 *  by choosing sentences, never rewriting them. Rank 1 is kept longest; 0 is always shown. */
export type WordsBlock = { type: "words"; runs: Run[]; noteIds: string[]; from: string | null; to: string | null; edited?: true; sents?: [number, number][] };
export type PhotosBlock = { type: "photos"; ids: string[] };
export type Block = WordsBlock | PhotosBlock;
export type SectionState = "writing" | "done" | "asWritten" | "noNotes";
export type Section = {
  key: string;
  day: string | null;
  heading: string;
  from: string | null;
  planned: string | null;
  state: SectionState;
  blocks: Block[];
  noteIds: string[];
  why?: "ceiling" | "down" | "check";
  /** how its sentences were put in order (Batch 260): by Scout, or plain order when Scout was not asked or could not */
  ordered?: "scout" | "plain";
};
