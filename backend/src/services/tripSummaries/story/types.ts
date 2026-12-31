/**
 * Scout's story of a trip (Batch 264, plan trip-data/december-plan/batch-264-notes.md, section 2.3): the shapes kept in
 * a story version's `sections` Json. A story is one TripSummary of kind "story" per person on a trip; each run is a new
 * TripSummaryVersion whose sections are Stretch[]. No schema change.
 */

/** Where a new day starts. `city`: the plan's city for that day, as the person lived it */
export type DayBlock = { type: "day"; date: string; city: string | null };
/** A paragraph and the sources it rests on. Stored with audit ids ("note:<id>", "line:<id>", "photo:<id>",
 *  "tour:YYYY-MM-DD", "sheet:YYYY-MM-DD", and "knowledge" for Scout's own knowledge of a place); `from` never leaves
 *  the server. Kept open to one more field: a later step (plan 2.14) ranks a day's sentences so the story reads at any
 *  length, and a paragraph will carry them */
export type ParaBlock = { type: "para"; text: string; from: string[] };

/** The source id of Scout's own knowledge: well-established background about a famous place the sources put the person
 *  at. A paragraph may name it beside real sources, never alone */
export const KNOWLEDGE = "K";
export const KNOWLEDGE_AUDIT = "knowledge";
/** Photos, by their real ids in the database */
export type PhotosBlock = { type: "photos"; ids: string[] };
export type StoryBlock = DayBlock | ParaBlock | PhotosBlock;

/** What a telling read and did. `photosIn`: photos in the telling; `photosAll`: the person's photos of those days */
export type Told = { notes: number; photosIn: number; photosAll: number; tour: boolean; sheet: boolean; cut: number; calls: number; seconds: number;
  /** some paragraph rests in part on Scout's own knowledge (K) */
  background: boolean };

export type StretchState = "writing" | "done" | "couldnt";
/** Why a stretch could not be told: the day's ceiling, the model down, or no usable telling */
export type CouldntWhy = "ceiling" | "down" | "check";

export type Stretch = {
  key: string;            // "s:<from>"
  from: string;           // YYYY-MM-DD
  to: string;
  cities: string[];       // in order, each once
  state: StretchState;
  blocks: StoryBlock[];   // while "writing": the earlier telling of these days when they are being told again, else []
  told: Told | null;
  mark: string;           // its notes (with each one's word hash) and photos when told: "changed" compares it with now
  at: string;             // ISO time it settled (or was started)
  why?: CouldntWhy;
};

/** A block as the model answers it: the stretch's short ids (N1, L26.2, B26, S26, P05) */
export type ModelBlock = { type?: unknown; date?: unknown; text?: unknown; from?: unknown; ids?: unknown };

/** A problem with a telling: from the code checks or the CHECK. `block` is 1-based; 0 is the story as a whole */
export type Problem = { block: number; kind: string; words?: string; why: string; by: "code" | "check" };
