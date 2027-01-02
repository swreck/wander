/**
 * Versions of Scout's story (Batch 267, plan trip-data/december-plan/batch-267-notes.md, sections 1, 3 and 4). The story
 * Scout tells from the notes, photos, plan, tour and sheet (runs.ts, tell.ts) stays as built: it is the longest version,
 * everything Scout found. Any other length is a NEW version, written new for that length from the checked long story
 * (its text only: no photo is sent, no raw source). Scout decides what a story of that size is; it never trims and never
 * hides sentences. Every version is kept; nothing is ever overwritten. In code a version is a "telling"; on screen it is
 * a "version", and the word "telling" never shows.
 *
 * Data (no schema change): one TripSummary per version, kind "telling", the story's tripId and travelerId, spanKind
 * "days", spanFrom/spanTo the days it covers; one TripSummaryVersion, number 1, how "telling", status writing | done |
 * couldnt, `ask` the JSON of { words, voice, background }, `sections` { blocks, words, concept, base: { versionId,
 * through, background }, told: { calls, seconds, cut }, why? }. A sentence's `from` holds the long story's sentence ids
 * ("S12.3") and never leaves the server; `words` is counted by code from what is shown, after the cuts: the "came to".
 * `base.background` counts the long story's background sentences, so the list can say whether background was offered.
 *
 * The pipeline of one version (tellVersion, no database write inside, so the paid exam runs it dry), every call
 * through the story's caller with kit "version" (call.ts: VERSION_SYSTEM, tell_version and report_version_problems,
 * tool_choice any) and the long story first as the cached prefix, the job after:
 *  1. WRITE → tell_version { concept, plan, blocks }; no usable answer: one more try. The job hands the model the
 *     numbers code works out (sizeOf: about how many sentences, the most words a sentence may run, the range), and the
 *     model plans words per paragraph before the text. The plan is kept in `sections.plan` and never sent to the phone.
 *  2. RESIZE (second build, trip-data/december-plan/batch-267-second-build.md): code measures the draft, free (length,
 *     sentences past the cap, the copied share) and runs its checks (trip-edge and the others), and sends it back with
 *     the numbers and those lines to be conceived again, twice at most; an answer worse by the gate is not taken.
 *  3. A CHECK → report_version_problems (third build, trip-data/december-plan/batch-267-third-build.md): each sentence
 *     against the sentences it names, and a fix for each sentence it is sure about. Code puts right (putRight): a fix
 *     with words replaces the sentence, its `from` kept; a sentence is cut only when the fix is empty or missing and the
 *     kind is one that cuts. A second CHECK reads the whole version only when the first changed something, and code
 *     puts right once more. There is no EDIT and no REWRITE: a version is never told again after its RESIZEs.
 *  4. The last tidy by code (tidyVersion): quotation marks, dashes, photos, days, empty paragraphs, a sentence that
 *     names no sentence of the story. Words are counted after it. A version still outside its range is shown with its
 *     true count; code never trims it.
 * At most five calls. One version at a time for a person on a trip: a tap during a run returns the run. No long story, or
 * one being told: 409 "Scout tells the whole story first." The day's ceiling and a model failure settle as "couldnt"
 * with the why the story's own words answer. A run left writing six minutes without a touch reads as "stopped" (the
 * story's stale rule), shown as one Scout couldn't write.
 */
import prisma from "../../db.js";
import { listPhotos } from "../../tripPhotos.js";
import { firstName } from "../material.js";
import { statusOf, hasTelling, stretchesOf, currentCaller, NOT_SENT, type StoryRow } from "./runs.js";
import { QUOTES, DASH, personWord, namesOnly, UNPLACED, sentsOf, fromOf, byKind } from "./checks.js";
import { cleanText } from "./cut.js";
import { versionJob, versionCheckAsk, versionResizeAsk, versionCopiedLine, versionDayLine, versionSentLine, VERSION_WORDS, VERSION_CUT_KINDS, CHECK_KINDS, type VersionSize } from "./prompts.js";
import { WRITE_TOKENS, CHECK_TOKENS, type Caller, type CallResult, type Measure } from "./call.js";
import { dayMarker, cameFromOf, stretchDates, shortDates } from "./words.js";
import { stubVersion, stubVersionProblems } from "../stub.js";
import type { Stretch, StoryBlock, CouldntWhy, ModelBlock, Problem } from "./types.js";

export const VERSION_KIND = "telling";
export const MIN_WORDS = 40;
export const MAX_SHARE = 0.7;
export const VERSION_CALLS = 5;
export const MAX_RESIZES = 2;
export const MAX_CHECKS = 2;
export const FIRST_WORDS = "Scout tells the whole story first.";
export const VERSION_GONE = "That version isn't here any more.";

export type Voice = "plain" | "lively";
export type VersionAsk = { words: number; voice: Voice; background: boolean };
/** A version's blocks as kept: a sentence's `from` are the long story's sentence ids; `bg` when it rests on background
 *  sentences alone; photos by their real ids; a day with the long story's city for that day */
export type VSent = { t: string; from: string[]; bg?: boolean };
export type VBlock = { type: "day"; date: string; city: string | null } | { type: "para"; sents: VSent[] } | { type: "photos"; ids: string[] };
export type PlanEntry = { holds: string; words: number };
export type VersionSections = { blocks: VBlock[]; words: number; concept: string; plan?: PlanEntry[]; base: { versionId: string; through: string; background: number }; told: { calls: number; seconds: number; cut: number } | null; why?: CouldntWhy };

// ── Words ──────────────────────────────────────────────────────────────────────────────────────────────────────────

/** Words as a reader counts them: pieces between spaces that hold a letter or a digit ("6,240" is one, a dash none) */
export const countWords = (t: string) => String(t || "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const sentWords = (blocks: { type: string; sents?: { t: string }[] }[]) => countWords(blocks.filter((b) => b.type === "para").flatMap((b) => (b.sents || []).map((s) => s.t)).join(" "));
/** The words a version may be asked for: 40 to 70% of the long story's */
export const wordRange = (longWords: number) => ({ min: MIN_WORDS, max: Math.max(MIN_WORDS, Math.floor(longWords * MAX_SHARE)) });
export const clampWords = (n: number, longWords: number) => { const r = wordRange(longWords); return Math.min(r.max, Math.max(r.min, Math.round(n))); };
/** How near the words asked a version must come: within 12%, or within 10 words when fewer than 120 were asked */
export const wordBounds = (n: number) => (n < 120 ? { lo: Math.max(1, n - 10), hi: n + 10 } : { lo: Math.ceil(n * 0.88), hi: Math.floor(n * 1.12) });
const norm = (s: string) => s.toLowerCase().replace(/[“”"«»‘’']/g, "").replace(/[—–]/g, " ").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

// ── The numbers code hands the model, and what it measures of a draft (second build, section 3) ───────────────────

/** About how many sentences N words is, and the most words one sentence may run */
export const sentencesFor = (n: number) => Math.max(2, Math.round(n / 20));
export const capFor = (n: number) => (n < 120 ? 28 : 34);
export const sizeOf = (n: number): VersionSize => ({ words: n, sentences: sentencesFor(n), cap: capFor(n), ...wordBounds(n) });
/** How many words a version is outside lo..hi; 0 when inside */
export const outOf = (got: number, n: number) => { const { lo, hi } = wordBounds(n); return got < lo ? lo - got : got > hi ? got - hi : 0; };
/** A text's words for the copied measure: letters and digits only, case ignored (the same pieces countWords counts) */
const tokensOf = (t: string) => String(t || "").split(/\s+/).map((w) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")).filter(Boolean);
export const COPY_RUN = 8;
/** Every run of COPY_RUN words in the long story, across its sentences in order */
export function gramsOf(texts: string[]): Set<string> {
  const w = tokensOf(texts.join(" "));
  const out = new Set<string>();
  for (let i = 0; i + COPY_RUN <= w.length; i++) out.add(w.slice(i, i + COPY_RUN).join(" "));
  return out;
}
/** The share of a version's words that sit in a run of COPY_RUN or more words found word for word in the long story */
export function copiedShare(texts: string[], grams: Set<string>): number {
  const w = tokensOf(texts.join(" "));
  if (!w.length) return 0;
  const hit = new Array<boolean>(w.length).fill(false);
  for (let i = 0; i + COPY_RUN <= w.length; i++) if (grams.has(w.slice(i, i + COPY_RUN).join(" "))) for (let j = i; j < i + COPY_RUN; j++) hit[j] = true;
  return hit.filter(Boolean).length / w.length;
}
/** Too much copied: over 50% at every size (third build: the 35% step went, it pushed the writer off the story's words) */
export const COPIED_LIMIT = 0.5;
export const pctOf = (share: number) => Math.round(share * 100);

export type VersionMeasure = {
  got: number; n: number; out: number; over: number; under: number;
  paras: { block: number; w: number; p: number | null }[];
  long: { block: number; sentence: number; w: number }[]; longest: number;
  copied: number; tooCopied: boolean;
};
/** A version as code measures it, free: its words and sentences, each paragraph against the plan, the sentences past
 *  the cap, the copied share. Blocks are numbered from 1 in the order of the answer */
export function measureVersion(blocks: ModelBlock[] | { type: string; sents?: unknown }[], x: Pick<VersionInput, "words" | "longWords" | "longGrams">, plan: PlanEntry[] = []): VersionMeasure {
  const { hi, lo } = wordBounds(x.words);
  const cap = capFor(x.words);
  const texts: string[] = [];
  const paras: VersionMeasure["paras"] = [];
  const long: VersionMeasure["long"] = [];
  let longest = 0;
  (Array.isArray(blocks) ? blocks : []).forEach((b: any, i) => {
    if (b?.type !== "para") return;
    let pw = 0;
    sentsOf(b).forEach((s, k) => {
      const t = typeof s.t === "string" ? s.t : "";
      if (!t.trim()) return;
      const w = countWords(t);
      texts.push(t); pw += w;
      longest = Math.max(longest, w);
      if (w > cap) long.push({ block: i + 1, sentence: k + 1, w });
    });
    const p = plan[paras.length];
    paras.push({ block: i + 1, w: pw, p: p ? p.words : null });
  });
  const got = countWords(texts.join(" "));
  const copied = copiedShare(texts, x.longGrams);
  return { got, n: texts.length, out: outOf(got, x.words), over: Math.max(0, got - hi), under: Math.max(0, lo - got), paras, long, longest, copied, tooCopied: copied > COPIED_LIMIT };
}
/** The RESIZE's gate (third build): an answer is taken when it is not worse, comparing in this order: copied too much
 *  (no before yes), then words outside the range (fewer), then sentences past the cap (fewer). Equal on all three:
 *  taken. Returns why it is worse, or "" */
export function worseBy(next: VersionMeasure, now: VersionMeasure): string {
  if (next.tooCopied !== now.tooCopied) return next.tooCopied ? `copied ${pctOf(next.copied)}%, too much, against ${pctOf(now.copied)}%` : "";
  if (next.out !== now.out) return next.out > now.out ? `${next.out} outside against ${now.out}` : "";
  if (next.long.length > now.long.length) return `${next.long.length} sentences past the cap against ${now.long.length}`;
  return "";
}
/** A measure in one line, for the log and the exam */
export const measureLine = (m: VersionMeasure) => `${m.got} words, ${m.n} sentences, longest ${m.longest}, ${m.long.length} past the cap, copied ${pctOf(m.copied)}%${m.tooCopied ? " (too much)" : ""}, out ${m.out}`;
const needsResize = (m: VersionMeasure) => m.out > 0 || m.long.length > 0 || m.tooCopied;

// ── The long story, as a version's one source ──────────────────────────────────────────────────────────────────────

export type LongStory = {
  versionId: string; person: string; people: string[];
  from: string; through: string;
  blocks: StoryBlock[];                 // every told stretch's plain telling, in day order
  words: number; background: number; notes: number; photosAll: number; at: string;
};

/** The long story of a story version's stretches: every stretch with a telling, in day order; null when none */
export function longStoryOf(sections: Stretch[], o: { versionId: string; person: string; people: string[] }): LongStory | null {
  const told = sections.filter((s) => hasTelling(s)).sort((a, b) => a.from.localeCompare(b.from));
  if (!told.length) return null;
  const blocks = told.flatMap((s) => s.blocks);
  const sents = blocks.flatMap((b) => (b.type === "para" && Array.isArray(b.sents) ? b.sents : []));
  return {
    versionId: o.versionId, person: o.person, people: o.people,
    from: told[0].from, through: told.map((s) => s.to).sort().pop()!,
    blocks,
    words: countWords(sents.map((s) => s.t).join(" ")),
    background: sents.filter((s) => s.bg === true).length,
    notes: told.reduce((n, s) => n + (Number(s.told?.notes) || 0), 0),
    photosAll: told.reduce((n, s) => n + (Number(s.told?.photosAll) || 0), 0),
    at: told.map((s) => s.at).filter(Boolean).sort().pop() || "",
  };
}

/** Everything one version's calls are handed and its checks read. Nothing in it is written anywhere */
export type VersionInput = {
  person: string; ask: VersionAsk;
  words: number;                        // N, the words asked
  longWords: number; background: number;
  text: string;                         // the long story as the model reads it (the cached prefix)
  refs: Map<string, { t: string; bg: boolean; day: string }>;   // the sentences it may name, by id
  photos: Map<string, { id: string; day: string }>;           // short id → the real photo
  days: string[]; dayCity: Map<string, string | null>;
  longGrams: Set<string>;               // every run of COPY_RUN words in the long story, as the copied measure finds them
};

export function versionInput(long: LongStory, ask: VersionAsk): VersionInput {
  const bgOn = ask.background;
  const cameFrom = cameFromOf(long.blocks);
  const refs = new Map<string, { t: string; bg: boolean; day: string }>();
  const photos = new Map<string, { id: string; day: string }>();
  const sidOf = new Map<string, string>();
  const days: string[] = [];
  const dayCity = new Map<string, string | null>();
  const longTexts: string[] = [];
  let day = "";
  const sid = (real: string) => {
    let s = sidOf.get(real);
    if (!s) { s = `P${sidOf.size + 1}`; sidOf.set(real, s); photos.set(s, { id: real, day }); }
    return s;
  };
  const lines = [VERSION_WORDS.first(long.person, stretchDates(long.from, long.through))];
  if (long.people.length) lines.push(VERSION_WORDS.people(long.people));
  if (long.background) lines.push(bgOn ? VERSION_WORDS.background : VERSION_WORDS.noBackground);
  lines.push("");
  long.blocks.forEach((b, i) => {
    const n = i + 1;
    if (b.type === "day") {
      day = b.date;
      if (!dayCity.has(b.date)) { days.push(b.date); dayCity.set(b.date, b.city); }
      lines.push(VERSION_WORDS.day(n, b.date, dayMarker(b.date, b.city, cameFrom.get(b.date) ?? null), b.photo ? sid(b.photo) : null));
      return;
    }
    if (b.type === "photos") { lines.push(VERSION_WORDS.photos(n, b.ids.map(sid))); return; }
    (Array.isArray(b.sents) ? b.sents : []).forEach((s, k) => {
      const ref = `S${n}.${k + 1}`, bg = s.bg === true;
      longTexts.push(s.t);
      if (bg && !bgOn) return;
      refs.set(ref, { t: s.t, bg, day });
      lines.push(VERSION_WORDS.sent(ref, bg, s.t));
    });
  });
  return { person: long.person, ask, words: ask.words, longWords: long.words, background: long.background, text: lines.join("\n"), refs, photos, days, dayCity, longGrams: gramsOf(longTexts) };
}

// ── The code checks ────────────────────────────────────────────────────────────────────────────────────────────────

/** A trip's first or last day, or its beginning or end (second build b): the long story may cover only some days of a
 *  longer trip, so a version may say so only where a sentence it names does */
const EDGE_A = /\b(first|last|final)\s+(day|night|morning|afternoon|evening|ride|stop|meal|breakfast|lunch|dinner)\b/i;
const EDGE_B = /\b(trip|journey|tour|holiday|vacation)\b[^.!?]{0,40}\b(began|begins|started|starts|opened|opens|ended|ends|finished|closed)\b/i;
const EDGE_C = /\b(began|started|opened|ended|finished|closed)\b[^.!?]{0,20}\b(the|their|his|her)\s+(trip|journey|tour|holiday|vacation)\b/i;
/** The words of a trip edge in a version's sentence that none of its named story sentences holds, or null */
export function tripEdge(t: string, named: string[]): string | null {
  const a = t.match(EDGE_A);
  if (a) {
    const two = `${a[1]} ${a[2]}`.toLowerCase();
    const held = named.some((s) => { const m = s.match(new RegExp(EDGE_A.source, "gi")); return !!m && m.some((w) => w.toLowerCase().replace(/\s+/g, " ") === two); });
    if (!held) return a[0];
  }
  const bc = t.match(EDGE_B) || t.match(EDGE_C);
  if (bc && !named.some((s) => EDGE_B.test(s) || EDGE_C.test(s))) return bc[0];
  return null;
}

/** A version against its source, by code, in the CHECK's form (block and sentence from 1; block 0 for the version as a
 *  whole). length, long and copied are the measure's, said in the RESIZE by its own lines; every other failure goes to
 *  the RESIZE as its place and its why (third build):
 *    from     a sentence that names no sentence of the story, or names one that is not there (or is background left out)
 *    photos   a photo the story does not hold, one used twice, more than four in a block
 *    day      a day not of the story, a day marked twice, days out of order
 *    length   the words not within 12% of those asked (within 10 words under 120)
 *    long     a sentence past the cap (capFor: 28 words under 120 asked, else 34)
 *    copied   the share of its words in a run of 8 or more found word for word in the story: over 50%
 *    trip-edge  a first or last day, ride or meal, or the trip beginning or ending, that no sentence it names says
 *               (tripEdge); never a reason to cut
 *    quote, dash, person, names-only, unplaced, shape   the story's own checks that fit a version */
export function versionChecks(blocks: ModelBlock[], x: Pick<VersionInput, "refs" | "photos" | "days" | "words" | "longWords" | "longGrams">): Problem[] {
  const out: Problem[] = [];
  const add = (block: number, kind: string, why: string, o: { sentence?: number; words?: string } = {}) =>
    out.push({ block, ...(o.sentence ? { sentence: o.sentence } : {}), kind, why, by: "code", ...(o.words ? { words: o.words } : {}) });
  const seen = new Set<string>();
  const dates: string[] = [];
  const all: { n: number; k: number; t: string }[] = [];
  (Array.isArray(blocks) ? blocks : []).forEach((b, i) => {
    const n = i + 1;
    const type = b && typeof b === "object" ? b.type : null;
    if (type === "day") {
      const d = typeof b.date === "string" ? b.date : "";
      if (!x.days.includes(d)) add(n, "day", `${d || "a day with no date"} is not a day of the story`);
      else if (dates.includes(d)) add(n, "day", `${d} is marked twice: each day once`);
      else if (dates.length && d < dates[dates.length - 1]) add(n, "day", `${d} comes after ${dates[dates.length - 1]}: days go in order`);
      if (x.days.includes(d) && !dates.includes(d)) dates.push(d);
      return;
    }
    if (type === "photos") {
      const ids = Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : [];
      if (!ids.length) add(n, "photos", "a photo block with no photos");
      if (ids.length > 4) add(n, "photos", `${ids.length} photos in one block: four at most`);
      for (const id of ids) {
        if (!x.photos.has(id)) add(n, "photos", `${id} is not a photo of the story`);
        else if (seen.has(id)) add(n, "photos", `${id} is used twice`);
        seen.add(id);
      }
      return;
    }
    if (type !== "para") { add(n, "shape", "a block that is not a day, a paragraph or photos"); return; }
    const ss = sentsOf(b);
    if (!ss.length) add(n, "shape", "a paragraph with no sentences");
    ss.forEach((s, k) => {
      const sn = k + 1, t = typeof s.t === "string" ? s.t : "";
      if (!t.trim()) { add(n, "shape", "an empty sentence", { sentence: sn }); return; }
      all.push({ n, k: sn, t });
      const q = t.match(QUOTES);
      if (q) add(n, "quote", `${q.length} quotation mark${q.length > 1 ? "s" : ""}: use none`, { sentence: sn });
      if (DASH.test(t)) add(n, "dash", "a dash: use none", { sentence: sn });
      const you = personWord(t);
      if (you) add(n, "person", `"${you}": the version is told in the third person, past tense, the people by name`, { sentence: sn, words: you });
      const named = namesOnly(t);
      if (named) add(n, "names-only", `"${named}": a clause that only names a person. Bring them in where they first do or say something`, { sentence: sn, words: named });
      const vague = t.match(UNPLACED);
      if (vague) add(n, "unplaced", `"${vague[0]}" does not say when: tell it where the story puts it, or leave the time out`, { sentence: sn, words: vague[0] });
      const from = fromOf(s);
      const edge = tripEdge(t, from.map((f) => x.refs.get(f)?.t || ""));
      if (edge) add(n, "trip-edge", `the story above may cover only some days of the trip, and no sentence named here says "${edge}": say only what the named sentences say`, { sentence: sn, words: edge });
      const bad = from.filter((f) => !x.refs.has(f));
      if (!from.some((f) => x.refs.has(f))) add(n, "from", "the sentence names no sentence of the story (as S12.3)", { sentence: sn });
      else if (bad.length) add(n, "from", `not sentences of the story as it was given: ${bad.join(", ")}`, { sentence: sn });
    });
  });
  const words = countWords(all.map((s) => s.t).join(" "));
  const { lo, hi } = wordBounds(x.words);
  if (words < lo || words > hi) add(0, "length", `The version comes to ${words.toLocaleString("en-US")} words. About ${x.words.toLocaleString("en-US")} were asked for: between ${lo.toLocaleString("en-US")} and ${hi.toLocaleString("en-US")}.`);
  const cap = capFor(x.words);
  for (const s of all) { const w = countWords(s.t); if (w > cap) add(s.n, "long", `It runs ${w} words. No sentence may pass ${cap}.`, { sentence: s.k }); }
  const share = copiedShare(all.map((s) => s.t), x.longGrams);
  if (share > COPIED_LIMIT) add(0, "copied", versionCopiedLine(pctOf(share)));
  return out;
}
/** The kinds the measure says in the RESIZE by its own lines */
const MEASURED = new Set(["length", "long", "copied"]);

// ── The cut ────────────────────────────────────────────────────────────────────────────────────────────────────────

/** A version's blocks as the cut leaves them, still in the model's ids */
export type CutVBlock = { type: "day"; date: string } | { type: "para"; sents: { t: string; from: string[] }[] } | { type: "photos"; ids: string[] };

/** A CHECK's fix for one sentence: the sentence with only the wrong words changed; empty when nothing of it stands */
export type Fix = { block: number; sentence: number; t: string };
export type PutRight = { blocks: ModelBlock[]; changed: boolean; fixed: number; cut: number; log: string[] };

/** Code puts a version right after a CHECK (third build, section 3), so a sentence is put right where it stands and is
 *  never told again. For each sentence with at least one sure problem (any kind), found by its block and number, or by
 *  the problem's words when the number does not hold them (in its block first, then anywhere):
 *    - the problem's fix (the fix at the problem's block and sentence) with words: the sentence's text becomes the fix,
 *      its `from` stays;
 *    - a fix that is empty, or no fix, and a kind in VERSION_CUT_KINDS: the sentence is cut;
 *    - no fix and another kind: the sentence stays.
 *  A problem code cannot find, and its fix, are left, with a log line; so is a fix no sure problem points to. Problems
 *  the CHECK is not sure of change nothing. A paragraph left with no sentence goes, so the next CHECK reads the version
 *  as it stands. */
export function putRight(model: ModelBlock[], problems: Problem[], fixes: Fix[]): PutRight {
  const log: string[] = [];
  const work: ModelBlock[] = (Array.isArray(model) ? model : []).map((b) => (b && typeof b === "object" && b.type === "para" ? { ...b, sents: sentsOf(b).map((s) => ({ ...s })) } : b));
  const sentsAt = (i: number): any[] | null => (work[i]?.type === "para" ? (work[i].sents as any[]) : null);
  const textOf = (s: any) => norm(typeof s?.t === "string" ? s.t : "");
  /** Where a problem's sentence is, as [block index, sentence index], or null */
  const locate = (p: Problem): [number, number] | null => {
    const i = p.block - 1, k = (p.sentence || 0) - 1, w = norm(String(p.words || ""));
    const ss = sentsAt(i);
    if (ss) {
      if (ss[k] && (!w || textOf(ss[k]).includes(w))) return [i, k];
      const j = w ? ss.findIndex((s) => textOf(s).includes(w)) : -1;
      if (j >= 0) return [i, j];
    }
    if (w) for (let b = 0; b < work.length; b++) {
      const j = (sentsAt(b) || []).findIndex((s) => textOf(s).includes(w));
      if (j >= 0) return [b, j];
    }
    if (ss && ss[k]) return [i, k];
    return null;
  };
  const place = (b: number, s?: number) => `block ${b}${s ? `.${s}` : ""}`;
  const at = new Map<string, { i: number; k: number; kinds: string[]; fix: Fix | null }>();
  const pointed = new Set<Fix>();
  for (const p of problems) {
    if (p.sure !== true) continue;
    const fix = fixes.find((f) => f.block === p.block && f.sentence === p.sentence) || null;
    if (fix) pointed.add(fix);
    const loc = locate(p);
    if (!loc) { log.push(`${place(p.block, p.sentence)}: ${p.kind} named nowhere it can be found${fix ? ", its fix left" : ""}`); continue; }
    const key = `${loc[0]}.${loc[1]}`;
    const e = at.get(key) || { i: loc[0], k: loc[1], kinds: [], fix: null };
    e.kinds.push(p.kind);
    if (fix && (!e.fix || (!e.fix.t.trim() && fix.t.trim()))) e.fix = fix;
    at.set(key, e);
  }
  for (const f of fixes) if (!pointed.has(f)) log.push(`${place(f.block, f.sentence)}: a fix with no sure problem, left`);
  let fixed = 0, cut = 0;
  const gone = new Set<string>();
  for (const [key, e] of at) {
    const s = sentsAt(e.i)![e.k];
    const t = e.fix ? e.fix.t.trim() : "";
    const kinds = [...new Set(e.kinds)].join(", ");
    if (t) {
      if (t !== String(s.t ?? "").trim()) { s.t = t; fixed++; log.push(`${place(e.i + 1, e.k + 1)}: put right (${kinds})`); }
    } else if (e.kinds.some((k) => VERSION_CUT_KINDS.has(k))) { gone.add(key); cut++; log.push(`${place(e.i + 1, e.k + 1)}: sentence cut (${kinds}, ${e.fix ? "nothing of it stands" : "no fix"})`); }
    else log.push(`${place(e.i + 1, e.k + 1)}: stays (${kinds}, no fix)`);
  }
  const blocks = work.flatMap((b, i) => {
    if (b?.type !== "para") return [b];
    const sents = (b.sents as any[]).filter((_, k) => !gone.has(`${i}.${k}`));
    return sents.length ? [{ ...b, sents }] : [];
  });
  return { blocks, changed: fixed > 0 || cut > 0, fixed, cut, log };
}

/** The last tidy by code, so the reader never sees a sentence with no source in the story or a broken block: a
 *  sentence whose `from` names no sentence of the story goes; quotation marks are stripped and a dash becomes a comma;
 *  a photo the story does not hold, used twice or past four in a block goes, and photos that come together join one
 *  block; a day not of the story, twice or out of order loses its marker; a day with nothing told under it goes; an
 *  empty paragraph goes. */
export function tidyVersion(model: ModelBlock[], x: Pick<VersionInput, "refs" | "photos" | "days">): { blocks: CutVBlock[]; cut: number; log: string[] } {
  const log: string[] = [];
  const work = (Array.isArray(model) ? model : []).map((b): CutVBlock | null => {
    if (!b || typeof b !== "object") return null;
    if (b.type === "day" && typeof b.date === "string") return { type: "day", date: b.date };
    if (b.type === "para") return { type: "para", sents: sentsOf(b).map((s) => ({ t: typeof s.t === "string" ? s.t : "", from: fromOf(s) })) };
    if (b.type === "photos") return { type: "photos", ids: Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : [] };
    return null;
  });
  let cut = 0;
  const out: CutVBlock[] = [];
  const dates: string[] = [];
  const used = new Set<string>();
  work.forEach((b, i) => {
    if (!b) return;
    if (b.type === "day") {
      if (!x.days.includes(b.date) || dates.includes(b.date) || (dates.length && b.date < dates[dates.length - 1])) { log.push(`block ${i + 1}: a day marker not of the story, twice or out of order`); return; }
      dates.push(b.date);
      out.push(b);
      return;
    }
    if (b.type === "para") {
      const keep: { t: string; from: string[] }[] = [];
      b.sents.forEach((s, k) => {
        if (!s.t.trim()) return;
        const from = s.from.filter((f) => x.refs.has(f));
        if (!from.length) { cut++; log.push(`block ${i + 1}.${k + 1}: sentence (it names no sentence of the story)`); return; }
        const t = cleanText(s.t);
        if (!t) { cut++; return; }
        keep.push({ t, from });
      });
      if (keep.length) out.push({ type: "para", sents: keep });
      return;
    }
    const kept: string[] = [];
    for (const id of b.ids) {
      if (!x.photos.has(id) || used.has(id)) { log.push(`photo ${id} left out`); continue; }
      used.add(id); kept.push(id);
    }
    const prev = out[out.length - 1];
    if (prev?.type === "photos") {
      const room = 4 - prev.ids.length;
      prev.ids.push(...kept.slice(0, Math.max(0, room)));
      if (kept.length > room) out.push({ type: "photos", ids: kept.slice(room, room + 4) });
    } else if (kept.length) out.push({ type: "photos", ids: kept.slice(0, 4) });
  });
  // (a day marker with no paragraph before the next marker or the end: nothing is told under it)
  const blocks = out.filter((b, i) => {
    if (b.type !== "day") return true;
    for (let j = i + 1; j < out.length && out[j].type !== "day"; j++) if (out[j].type === "para") return true;
    log.push(`${b.date}: nothing told under it, so its day marker goes`);
    return false;
  });
  return { blocks, cut, log };
}

// ── The pipeline of one version ────────────────────────────────────────────────────────────────────────────────────

/** What one version's run did, for the log and the exam: each draft's measure and whether a RESIZE replaced it
 *  (`steps`), each round's version as the CHECK read it, its problems and fixes in full and what code did with them
 *  (`rounds`), the sentences put right (`fixed`) and cut (`cut`: by the CHECKs and the last tidy), the shown version's
 *  measure after the tidy (`final`) */
export type VersionReport = {
  calls: number; seconds: number; measures: Measure[]; resizes: number; code: string[]; checks: string[];
  steps: string[]; rounds: { read: string; code: Problem[]; check: Problem[]; fixes: Fix[]; put: string[] }[]; fixed: number; cut: number; cutLog: string[]; final: VersionMeasure | null;
};
export const emptyReport = (): VersionReport => ({ calls: 0, seconds: 0, measures: [], resizes: 0, code: [], checks: [], steps: [], rounds: [], fixed: 0, cut: 0, cutLog: [], final: null });
export type VersionResult = { ok: true; blocks: VBlock[]; words: number; concept: string; plan: PlanEntry[]; told: { calls: number; seconds: number; cut: number }; report: VersionReport } | { ok: false; why: CouldntWhy; report: VersionReport };

const asJson = (v: any) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } };
/** The plan as the model gave it: entries with a few words and whole words, the rest dropped. Code does not judge it */
const planOf = (v: any): PlanEntry[] => (Array.isArray(asJson(v)) ? (asJson(v) as any[]) : [])
  .filter((p) => p && typeof p === "object" && Number.isFinite(Number(p.words)))
  .map((p) => ({ holds: typeof p.holds === "string" ? p.holds.trim() : "", words: Math.max(0, Math.round(Number(p.words))) }));
type Read = { blocks: ModelBlock[]; concept: string; plan: PlanEntry[]; echo: any[]; toolId: string };
/** A usable version from an answer, and the answer as it is echoed back for a RESIZE */
export function readVersion(r: CallResult): Read | null {
  if (!r.ok || r.stop === "max_tokens" || r.stop === "refusal") return null;
  const calls = r.content.filter((c: any) => c?.type === "tool_use" && c.name === "tell_version");
  const use = calls.find((c: any) => { const b = asJson(c.input?.blocks); return Array.isArray(b) && b.some((x: any) => x?.type === "para" && sentsOf(x).length); });
  if (!use) return null;
  const echo = r.content.filter((c: any) => c?.type === "thinking" || c?.type === "redacted_thinking" || (c?.type === "text" && String(c.text || "").trim()) || c === use);
  return { blocks: asJson(use.input.blocks), concept: typeof use.input.concept === "string" ? use.input.concept.trim() : "", plan: planOf(use.input.plan), echo, toolId: use.id };
}
/** A CHECK's problems and fixes (report_version_problems); null when it gave no usable answer. Fixes missing or not a
 *  list read as none; a fix without a whole block and sentence is dropped */
export function readCheck(r: CallResult): { problems: Problem[]; fixes: Fix[] } | null {
  if (!r.ok || r.stop === "max_tokens" || r.stop === "refusal") return null;
  const use = r.content.find((c: any) => c?.type === "tool_use" && c.name === "report_version_problems" && Array.isArray(asJson(c.input?.problems)));
  if (!use) return null;
  const int = (v: any) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : undefined);
  const problems = (asJson(use.input.problems) as any[]).filter((p) => p && typeof p === "object").map((p) => ({
    block: int(p.block) ?? 0, ...(int(p.sentence) ? { sentence: int(p.sentence) } : {}),
    kind: (CHECK_KINDS as readonly string[]).includes(String(p.kind)) ? String(p.kind) : "no-source",
    words: typeof p.words === "string" ? p.words : "", why: typeof p.why === "string" ? p.why : "",
    ...(typeof p.sure === "boolean" ? { sure: p.sure } : {}), by: "check" as const,
  }));
  const f = asJson(use.input.fixes);
  const fixes = (Array.isArray(f) ? f : []).filter((x: any) => x && typeof x === "object" && int(x.block) && int(x.sentence))
    .map((x: any) => ({ block: int(x.block)!, sentence: int(x.sentence)!, t: typeof x.t === "string" ? x.t : "" }));
  return { problems, fixes };
}
/** The version as the CHECK reads it: one sentence per line, with the story sentences it names */
export const versionLines = (blocks: ModelBlock[]) => blocks.map((b, i) => (b?.type === "day" ? versionDayLine(i + 1, String(b.date))
  : b?.type === "photos" ? `[${i + 1}] photos: ${(Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : []).join(", ")}`
  : sentsOf(b).map((s, k) => versionSentLine(i + 1, k + 1, fromOf(s), String(s.t ?? ""))).join("\n"))).join("\n");

/** The pipeline of one version (third build, section 3), at most VERSION_CALLS calls:
 *  1. WRITE, with one more try on an answer that cannot be read.
 *  2. Code measures the draft, free (its length, its sentences past the cap, its copied share) and runs its checks.
 *     Any of them named and fewer than MAX_RESIZES RESIZEs run (and room left for two CHECKs): a RESIZE, the measures
 *     and the checks' lines in a tool_result after the draft. Its answer replaces the draft when it can be read and is
 *     not worse by worseBy. Measured again.
 *  3. A CHECK; code puts right (putRight). Only when that changed or cut something, a second CHECK of the whole version
 *     as it then stands, and code puts right once more. A second CHECK with no usable answer leaves the version as the
 *     first left it.
 *  4. The last tidy. Words are counted after it; a version still outside its range is shown with its true count, and
 *     one log line names the numbers. */
export async function tellVersion(x: VersionInput, deps: { call: Caller; onStep?: () => Promise<unknown> | unknown; log?: (line: string) => void }): Promise<VersionResult> {
  const t0 = Date.now();
  const log = deps.log || ((s: string) => console.log(s));
  const report = emptyReport();
  const done = () => { report.seconds = Math.round((Date.now() - t0) / 1000); return report; };
  const tag = `v${x.words}`;
  const fail = (why: CouldntWhy): VersionResult => { log(`[trip-story] version ${tag} couldn't be written (${why}) after ${report.calls} calls`); return { ok: false, why, report: done() }; };
  const bgOn = x.ask.background && x.background > 0;
  const size = sizeOf(x.words);
  const prefix = [{ type: "text", text: x.text, cache_control: { type: "ephemeral" } }];
  let lastWhy = null as CouldntWhy | null;
  const ask = async (label: string, messages: any[], maxTokens: number, stubTool: "tell_version" | "report_version_problems", stub: () => any): Promise<CallResult | null> => {
    if (report.calls >= VERSION_CALLS) return null;
    report.calls++;
    await deps.onStep?.();
    const r = await deps.call({ label: `${tag} ${label}`, messages, maxTokens, stubTool, stub, kit: "version" });
    await deps.onStep?.();
    if (r.ok) report.measures.push(r.measure);
    else lastWhy = r.why === "ceiling" ? "ceiling" : "down";
    return r;
  };
  const answerTo = (conv: any[], cur: Read, content: string) => [...conv, { role: "assistant", content: cur.echo }, { role: "user", content: [{ type: "tool_result", tool_use_id: cur.toolId, content }] }];
  const step = (line: string) => { report.steps.push(line); log(`[trip-story] version ${tag} ${line}`); };

  // 1. WRITE, with one more try
  const first = { role: "user", content: [...prefix, { type: "text", text: versionJob(x.person, size, x.ask.voice, bgOn) }] };
  let v: Read | null = null;
  for (let t = 0; t < 2 && !v; t++) {
    const r = await ask(t ? "write again" : "write", [first], WRITE_TOKENS, "tell_version", () => stubVersion(x));
    if (!r) break;
    if (!r.ok && r.why === "ceiling") return fail("ceiling");
    v = readVersion(r);
    if (r.ok && !v) lastWhy = "check";
  }
  if (!v) return fail(lastWhy || "check");
  let conv: any[] = [first];
  let cur: Read = v;
  let m = measureVersion(cur.blocks, x, cur.plan);
  const codeOf = (bs: ModelBlock[]) => versionChecks(bs, x).filter((p) => !MEASURED.has(p.kind));
  let code = codeOf(cur.blocks);
  step(`draft: ${measureLine(m)}${code.length ? `; code ${byKind(code)}` : ""}`);

  // 2. RESIZE, when code names the length, a sentence past the cap, the copied share or one of its checks
  while ((needsResize(m) || code.length > 0) && report.resizes < MAX_RESIZES && VERSION_CALLS - report.calls >= 1 + MAX_CHECKS) {
    report.resizes++;
    const k = report.resizes;
    const next = answerTo(conv, cur, versionResizeAsk(size, { got: m.got, n: m.n, paras: m.paras, long: m.long, copiedPct: m.tooCopied ? pctOf(m.copied) : null, over: m.over, under: m.under }, code));
    const r = await ask(`resize ${k}`, next, WRITE_TOKENS, "tell_version", () => stubVersion(x));
    const s = r ? readVersion(r) : null;
    if (!s) { step(`resize ${k} not taken (no usable answer)`); continue; }
    const m2 = measureVersion(s.blocks, x, s.plan);
    const code2 = codeOf(s.blocks);
    const worse = worseBy(m2, m);
    if (!worse) { conv = next; cur = { ...s, concept: s.concept || cur.concept, plan: s.plan.length ? s.plan : cur.plan }; m = m2; code = code2; step(`resize ${k} taken: ${measureLine(m2)}${code2.length ? `; code ${byKind(code2)}` : ""}`); }
    else step(`resize ${k} not taken (${worse}): ${measureLine(m2)}`);
  }

  // 3. a CHECK, and code puts right; a second CHECK only when the first changed something
  const check = async (round: number, bs: ModelBlock[]) => {
    const msg = { role: "user", content: [...prefix, { type: "text", text: versionCheckAsk(x.person, versionLines(bs)) }] };
    for (let t = 0; t < 2; t++) {
      const r = await ask(`check ${round}${t ? " again" : ""}`, [msg], CHECK_TOKENS, "report_version_problems", () => stubVersionProblems(x, bs));
      if (!r) return null;
      if (!r.ok && r.why === "ceiling") return null;
      const p = readCheck(r);
      if (p) return p;
    }
    return null;
  };
  for (let round = 1; round <= MAX_CHECKS; round++) {
    const codeNow = versionChecks(cur.blocks, x);
    report.code.push(byKind(codeNow));
    const found = await check(round, cur.blocks);
    if (!found) {
      if (round === 1) return fail(lastWhy === "ceiling" ? "ceiling" : "check");
      step(`check ${round} gave no usable answer: the version stands as check ${round - 1} left it`);
      break;
    }
    const put = putRight(cur.blocks, found.problems, found.fixes);
    report.checks.push(byKind(found.problems));
    report.rounds.push({ read: versionLines(cur.blocks), code: codeNow, check: found.problems, fixes: found.fixes, put: put.log });
    report.fixed += put.fixed; report.cut += put.cut; report.cutLog.push(...put.log.map((l) => `check ${round}: ${l}`));
    log(`[trip-story] version ${tag} round ${round}: code ${byKind(codeNow)}; check ${byKind(found.problems)}; ${found.fixes.length} fixes given, ${put.fixed} put right, ${put.cut} cut`);
    if (!put.changed) break;
    cur = { ...cur, blocks: put.blocks };
    if (round < MAX_CHECKS && report.calls >= VERSION_CALLS) { step(`no call left for check ${round + 1}: the version stands as check ${round} left it`); break; }
  }
  // 4. the last tidy, then the words it came to
  const c = tidyVersion(cur.blocks, x);
  report.cut += c.cut; report.cutLog.push(...c.log);
  if (report.cutLog.length) log(`[trip-story] version ${tag} put right ${report.fixed}, cut ${report.cut}: ${report.cutLog.join("; ")}`);
  if (!c.blocks.some((b) => b.type === "para")) return fail("check");
  report.final = measureVersion(c.blocks, x, cur.plan);
  if (report.final.out > 0) log(`[trip-story] version ${tag} shown outside its range: came to ${report.final.got} words, asked ${x.words}, range ${size.lo} to ${size.hi}`);
  const out: VBlock[] = c.blocks.map((b): VBlock => (b.type === "day" ? { type: "day", date: b.date, city: x.dayCity.get(b.date) ?? null }
    : b.type === "photos" ? { type: "photos", ids: b.ids.map((s) => x.photos.get(s)!.id) }
    : { type: "para", sents: b.sents.map((s) => ({ t: s.t, from: s.from, ...(s.from.every((f) => x.refs.get(f)?.bg) ? { bg: true } : {}) })) }));
  const r = done();
  return { ok: true, blocks: out, words: sentWords(out), concept: cur.concept, plan: cur.plan, told: { calls: r.calls, seconds: r.seconds, cut: report.cut }, report: r };
}

// ── Runs, the list and one version (the database) ──────────────────────────────────────────────────────────────────

type VersionRow = { id: string; status: string; updatedAt: Date };
/** The story's newest done version as the long story, and whether a run of the story is being told now */
async function longFor(story: StoryRow): Promise<{ long: LongStory | null; writing: boolean }> {
  const versions: VersionRow[] = await prisma.tripSummaryVersion.findMany({ where: { summaryId: story.id }, orderBy: { number: "desc" }, select: { id: true, status: true, updatedAt: true } });
  const writing = !!versions[0] && statusOf(versions[0]) === "writing";
  const done = versions.find((v) => v.status === "done");
  if (!done) return { long: null, writing };
  const row = await prisma.tripSummaryVersion.findUnique({ where: { id: done.id }, select: { sections: true } });
  const [traveler, roster, members] = await Promise.all([
    prisma.traveler.findUnique({ where: { id: story.travelerId }, select: { displayName: true } }),
    prisma.tripPerson.findMany({ where: { tripId: story.tripId }, select: { name: true } }).catch(() => [] as { name: string }[]),
    prisma.tripMember.findMany({ where: { tripId: story.tripId }, select: { traveler: { select: { displayName: true } } } }),
  ]);
  // (the trip's people as the story spells them: its own list when it has one, else its members: runs.ts)
  const list = [...new Set(roster.map((r) => r.name).filter(Boolean))];
  const people = list.length ? list : [...new Set(members.map((m) => m.traveler.displayName).filter(Boolean))];
  return { long: longStoryOf(stretchesOf(row), { versionId: done.id, person: firstName(traveler?.displayName || ""), people }), writing };
}

/** A version of this person's on this trip being written now, not left stale */
async function writingNow(story: StoryRow): Promise<string | null> {
  const rows = await prisma.tripSummary.findMany({ where: { tripId: story.tripId, travelerId: story.travelerId, kind: VERSION_KIND }, orderBy: { createdAt: "desc" }, take: 20,
    select: { id: true, versions: { where: { number: 1 }, select: { status: true, updatedAt: true } } } });
  return rows.find((r) => r.versions[0] && statusOf(r.versions[0]) === "writing")?.id || null;
}

/** A person's asks, as the page and Scout send them: null for anything else (the route answers 400) */
export function readAsk(body: any): VersionAsk | null {
  const w = body?.words, voice = body?.voice, bg = body?.background;
  if (typeof w !== "number" || !Number.isFinite(w)) return null;
  if (voice !== "plain" && voice !== "lively") return null;
  if (typeof bg !== "boolean") return null;
  return { words: w, voice, background: bg };
}

const running = new Map<string, Promise<void>>();
/** For tests and the paid exam: a version's run, finished */
export const settledTelling = (tid: string) => running.get(tid) || Promise.resolve();
const starting = new Map<string, Promise<Started>>();
export type Started = { id: string; started: boolean; writing?: boolean } | { error: string; status: number };

/** Start a version: its row, then its run. Two taps at once are one; a tap while one is written returns that one */
export function startTelling(story: StoryRow, body: unknown): Promise<Started> {
  const key = `${story.travelerId}:${story.tripId}`;
  const busy = starting.get(key);
  if (busy) return busy;
  const job = (async (): Promise<Started> => {
    const raw = readAsk(body);
    if (!raw) return { error: NOT_SENT, status: 400 };
    const w = await writingNow(story);
    if (w) return { id: w, started: false, writing: true };
    const L = await longFor(story);
    if (!L.long || L.writing) return { error: FIRST_WORDS, status: 409 };
    const long = L.long;
    const ask: VersionAsk = { ...raw, words: clampWords(raw.words, long.words) };
    const base = { versionId: long.versionId, through: long.through, background: long.background };
    const sections: VersionSections = { blocks: [], words: 0, concept: "", base, told: null };
    // (the row and its version in one write: a list read between two writes showed the new one as "Scout couldn't
    // write this one" for a moment)
    const row = await prisma.tripSummary.create({
      data: { tripId: story.tripId, travelerId: story.travelerId, kind: VERSION_KIND, spanKind: "days", spanFrom: long.from, spanTo: long.through,
        versions: { create: { number: 1, status: "writing", how: "telling", ask: JSON.stringify(ask), sections: sections as any, leftOut: [] as any, noteIds: [] as any, photoIds: [] as any } } },
      include: { versions: { select: { id: true } } },
    });
    runTelling(row.id, row.versions[0].id, long, ask, base);
    return { id: row.id, started: true };
  })().catch((e): Started => { console.warn("[trip-story] version start:", e?.message || e); return { error: NOT_SENT, status: 500 }; });
  starting.set(key, job);
  // (let go once the row exists: a tap after it finds the version being written, and says so)
  void job.finally(() => { if (starting.get(key) === job) starting.delete(key); });
  return job;
}

function runTelling(tid: string, versionId: string, long: LongStory, ask: VersionAsk, base: VersionSections["base"]): void {
  const job = (async () => {
    const touch = () => prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { updatedAt: new Date() } }).catch(() => undefined);
    let r: VersionResult;
    try {
      r = await tellVersion(versionInput(long, ask), { call: currentCaller(), onStep: touch });
    } catch (e: any) {
      console.warn("[trip-story] version run:", e?.message || e);
      r = { ok: false, why: "down", report: emptyReport() };
    }
    const sections: VersionSections = r.ok ? { blocks: r.blocks, words: r.words, concept: r.concept, plan: r.plan, base, told: r.told } : { blocks: [], words: 0, concept: "", base, told: null, why: r.why };
    await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { status: r.ok ? "done" : "couldnt", sections: sections as any } });
    if (r.ok) console.log(`[trip-story] version told: asked=${ask.words} came=${r.words} calls=${r.told.calls} seconds=${r.told.seconds} cut=${r.told.cut} fixed=${r.report.fixed} resizes=${r.report.resizes}`);
  })().catch((e) => { console.warn("[trip-story] version:", e?.message || e); }).finally(() => running.delete(tid));
  running.set(tid, job);
}

type TellingRecord = { id: string; spanFrom: string | null; spanTo: string | null; versions: { status: string; ask: string | null; sections: unknown; updatedAt: Date }[] };
const sectionsOf = (v: { sections: unknown } | undefined): Partial<VersionSections> => (v && v.sections && typeof v.sections === "object" ? v.sections as Partial<VersionSections> : {});
const askOf = (v: { ask: string | null } | undefined): VersionAsk | null => { try { return readAsk(JSON.parse(v?.ask || "null")); } catch { return null; } };
/** A version's state as the phone reads it: a run left stale reads as one Scout couldn't write */
function stateOf(v: TellingRecord["versions"][number] | undefined): { state: "writing" | "done" | "couldnt"; why?: string } {
  if (!v) return { state: "couldnt", why: "check" };
  const s = statusOf(v);
  if (s === "stopped") return { state: "couldnt", why: "stopped" };
  if (s === "done") return { state: "done" };
  if (s === "writing") return { state: "writing" };
  return { state: "couldnt", why: sectionsOf(v).why || "check" };
}
function rowOf(t: TellingRecord) {
  const v = t.versions[0];
  const st = stateOf(v);
  const s = sectionsOf(v);
  return { id: t.id, kind: "version" as const, state: st.state, ...(st.why ? { why: st.why } : {}), words: st.state === "done" ? Number(s.words) || 0 : null,
    asked: askOf(v), bgOffered: Number(s.base?.background) > 0, from: t.spanFrom, to: t.spanTo, at: v ? v.updatedAt.toISOString() : null };
}

/** The list's rows (plan 2e): every version of this person's on this trip, newest first, then the long story, with the
 *  trip's zone for the times, how far the long story goes, and the words a new version may ask for */
export async function tellingRows(story: StoryRow) {
  const [trip, rows, L] = await Promise.all([
    prisma.trip.findUnique({ where: { id: story.tripId }, select: { timeZone: true } }),
    prisma.tripSummary.findMany({ where: { tripId: story.tripId, travelerId: story.travelerId, kind: VERSION_KIND }, orderBy: { createdAt: "desc" },
      select: { id: true, spanFrom: true, spanTo: true, versions: { where: { number: 1 }, select: { status: true, ask: true, sections: true, updatedAt: true } } } }),
    longFor(story),
  ]);
  const long = L.long;
  const out: Record<string, unknown>[] = rows.map(rowOf);
  if (long) out.push({ id: story.id, kind: "story", state: "done", words: long.words, background: long.background, notes: long.notes, photos: long.photosAll, from: long.from, to: long.through, at: long.at });
  return { zone: trip?.timeZone || "Asia/Tokyo", through: long?.through ?? null, range: long ? wordRange(long.words) : null, rows: out };
}

type PhonePhoto = { id: string; url: string; thumbUrl: string; width: number | null; height: number | null; takenAt: string | null };
/** One version for the phone (as view.ts shapes the story's blocks); null when it is not this person's version */
export async function tellingView(story: StoryRow, tid: string) {
  const t = await prisma.tripSummary.findFirst({ where: { id: tid, tripId: story.tripId, travelerId: story.travelerId, kind: VERSION_KIND },
    select: { id: true, spanFrom: true, spanTo: true, versions: { where: { number: 1 }, select: { status: true, ask: true, sections: true, updatedAt: true } } } }).catch(() => null);
  if (!t) return null;
  const row = rowOf(t);
  const s = sectionsOf(t.versions[0]);
  const stored = row.state === "done" && Array.isArray(s.blocks) ? s.blocks : [];
  const needPhotos = stored.some((b) => b.type === "photos");
  const photo = new Map<string, PhonePhoto>();
  if (needPhotos) for (const p of (await listPhotos(story.tripId, story.travelerId)).filter((x) => x.mine)) photo.set(p.id, { id: p.id, url: p.url, thumbUrl: p.thumbUrl, width: p.width, height: p.height, takenAt: p.takenAt });
  const cameFrom = cameFromOf(stored.filter((b) => b.type === "day") as { type: string; date: string; city: string | null }[]);
  const blocks = stored.flatMap((b): unknown[] => {
    if (b.type === "day") return [{ type: "day", date: b.date, city: b.city, heading: dayMarker(b.date, b.city, cameFrom.get(b.date) ?? null), photo: null }];
    if (b.type === "para") { const sents = (Array.isArray(b.sents) ? b.sents : []).map((x) => ({ t: x.t, lv: 3, bg: x.bg === true })); return sents.length ? [{ type: "para", sents }] : []; }
    const photos = (b.ids || []).map((id) => photo.get(id)).filter((p): p is PhonePhoto => !!p);
    return photos.length ? [{ type: "photos", photos }] : [];
  });
  return { ...row, blocks };
}

// ── Words for Scout (the page says its own, lib/tripSummaries.ts) ──────────────────────────────────────────────────

const zoneParts = (iso: string, zone: string) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric" }).formatToParts(new Date(iso)).map((p) => [p.type, p.value]));
/** "Sat Jan 2", in the trip's own zone */
export const toldDay = (iso: string, zone: string) => { const p = zoneParts(iso, zone); return `${p.weekday} ${p.month} ${p.day}`; };
/** "about 400 words, lively, with background" */
export const askedWords = (a: VersionAsk, bgOffered: boolean) => `about ${a.words.toLocaleString("en-US")} words, ${a.voice}${bgOffered ? (a.background ? ", with background" : ", without background") : ""}`;
/** The list as Scout reads it: each version's words, what was asked, its days and when it was told */
export async function versionsForScout(story: StoryRow) {
  const l = await tellingRows(story);
  return l.rows.map((r: any) => (r.kind === "story"
    ? { everything: true, words: r.words, days: shortDates(r.from, r.to), told: r.at ? toldDay(r.at, l.zone) : null }
    : { words: r.words, state: r.state, asked: r.asked ? askedWords(r.asked, r.bgOffered) : null, days: r.from && r.to ? shortDates(r.from, r.to) : null, told: r.at ? toldDay(r.at, l.zone) : null }));
}
