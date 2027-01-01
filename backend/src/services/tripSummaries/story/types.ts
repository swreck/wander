/**
 * Scout's story of a trip (Batch 264, plan trip-data/december-plan/batch-264-notes.md, sections 2.3 and 2.14): the shapes
 * kept in a story version's `sections` Json. A story is one TripSummary of kind "story" per person on a trip; each run is
 * a new TripSummaryVersion whose sections are Stretch[]. No schema change.
 *
 * Length comes from sentence levels (plan 2.14): the story's sentences carry levels 3 to 5 ("The story", "Longer",
 * "Everything": a length shows every sentence of its level or lower), and a SHORT telling made from the checked story
 * carries levels 1 and 2 ("A line a day", "Short").
 */

/** Where a new day starts. `city`: the plan's city for that day, as the person lived it. `photo`: the one photo (its
 *  real id) taken that day that stands for it; none when the day has no photo of its own */
export type DayBlock = { type: "day"; date: string; city: string | null; photo?: string };
/** One sentence. `lv`: 3, 4 or 5 in the story, 1 or 2 in the short telling. `from`: in the story, the audit ids it rests
 *  on ("note:<id>", "line:<id>", "photo:<id>", "tour:YYYY-MM-DD", "sheet:YYYY-MM-DD", and "knowledge" for Scout's own
 *  knowledge of a place); in the short telling, the story sentences it rests on, as "S4.2" (block 4, sentence 2, both
 *  from 1, of the stored story's blocks). `from` never leaves the server. `bg`: background, its `from` only Scout's own
 *  knowledge */
export type Sent = { t: string; lv: number; from: string[]; bg?: boolean };
export type ParaBlock = { type: "para"; sents: Sent[] };

/** The source id of Scout's own knowledge: well-established background about a famous place the sources put the person
 *  at. A sentence resting on it alone is background */
export const KNOWLEDGE = "K";
export const KNOWLEDGE_AUDIT = "knowledge";
/** Photos, by their real ids in the database */
export type PhotosBlock = { type: "photos"; ids: string[] };
export type StoryBlock = DayBlock | ParaBlock | PhotosBlock;

/** What a telling read and did. `photosIn`: photos in the telling; `photosAll`: the person's photos of those days */
export type Told = { notes: number; photosIn: number; photosAll: number; tour: boolean; sheet: boolean; cut: number; calls: number; seconds: number;
  /** background sentences kept (Scout's own knowledge, K) */
  background: number;
  /** of `calls`, those spent on the short telling; 0 and `shortFallback` when it came from the story by code */
  shortCalls: number; shortFallback?: boolean };

export type StretchState = "writing" | "done" | "couldnt";
/** Why a stretch could not be told: the day's ceiling, the model down, or no usable telling */
export type CouldntWhy = "ceiling" | "down" | "check";

/** The lively telling of a stretch (plan 2.14 d): told only when the person asks; the plain one is never optional */
export type Lively = { state: StretchState; blocks: StoryBlock[]; short: StoryBlock[] | null; told: Told | null; at: string; why?: CouldntWhy };

export type Stretch = {
  key: string;            // "s:<from>"
  from: string;           // YYYY-MM-DD
  to: string;
  cities: string[];       // in order, each once
  state: StretchState;
  blocks: StoryBlock[];   // while "writing": the earlier telling of these days when they are being told again, else []
  short?: StoryBlock[] | null;   // day blocks and ONE para a day, sentences of level 1 or 2
  lively?: Lively | null;
  told: Told | null;
  mark: string;           // its notes (with each one's word hash) and photos when told: "changed" compares it with now
  at: string;             // ISO time it settled (or was started)
  why?: CouldntWhy;
};

/** A sentence and a block as the model answers them: the stretch's short ids (N1, L26.2, B26, S26, P05, K) */
export type ModelSent = { t?: unknown; lv?: unknown; from?: unknown };
export type ModelBlock = { type?: unknown; date?: unknown; photo?: unknown; sents?: unknown; ids?: unknown };

/** A problem with a telling: from the code checks or a CHECK. `block` and `sentence` are 1-based; block 0 is the story as
 *  a whole. `sure` (the CHECK's): only a sure problem is acted on by code; `on`: what a "leans" sentence leans on */
export type Problem = { block: number; sentence?: number; kind: string; words?: string; why: string; on?: string; sure?: boolean; by: "code" | "check" };
