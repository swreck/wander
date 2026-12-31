/**
 * The code checks of a telling (Batch 264, plan section 2.6; the sample's, b264-story.mts `codeChecks`). No model.
 * Each failure is a problem for the REWRITE in the same form as the CHECK's (block number from 1, 0 for the whole):
 *   quote   quotation marks around words (an apostrophe inside a word is fine)
 *   lifted  a run of 7 or more words that also stands in one of the notes
 *   dash    an em dash, or a spaced en dash
 *   photos  a photo id that is not a photo of these days, one used twice, a block of more than four, a photo block with
 *           no paragraph just before it, a photo under another day, photos with a known time out of time order
 *   day     a block before the first day marker; day markers out of order, twice, outside the stretch, or missing for a
 *           day that has a note or photo of the person's
 *   from    a paragraph that names no source id that exists, or names ids that do not exist. K (Scout's own knowledge,
 *           plan amendment of Jan 1) may stand beside ids that exist; a paragraph resting on K alone fails
 *   shape   a block that is not a day, a paragraph or photos; an empty paragraph
 * Of these, quote, lifted and dash are style: a telling that still has them after its last rewrite keeps its words
 * (quotes are stripped and a dash becomes a comma by the cut). The rest the cut fixes by taking out what breaks them.
 */
import { KNOWLEDGE, type ModelBlock, type Problem } from "./types.js";

export type CheckContext = {
  ids: Set<string>;                                       // every source id of the stretch (never K: see KNOWLEDGE)
  photos: { sid: string; day: string; takenAt: string | null }[];   // in time order
  noteWords: { sid: string; words: string }[];
  days: string[];                                         // the stretch's days, in order
  mustDays: string[];                                     // days that need their marker
};

/** Words as the lifted check compares them: lower case, letters and digits, an apostrophe inside a word kept */
export const toks = (t: string) => (t.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}']+/gu) || []).map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean);
export const QUOTES = /["“”«»‘]|(^|[^\p{L}\p{N}])['’](?=\p{L})/gu;
export const DASH = /—| – /;
export const LIFT = 7;

/** Every 7-word run of the notes, with the note it stands in */
export function gramsOf(notes: { sid: string; words: string }[]): Map<string, string> {
  const g = new Map<string, string>();
  for (const n of notes) { const w = toks(n.words); for (let i = 0; i + LIFT <= w.length; i++) g.set(w.slice(i, i + LIFT).join(" "), n.sid); }
  return g;
}

/** The lifted runs of one paragraph: [words, note id] */
export function liftedRuns(text: string, grams: Map<string, string>): { words: string; sid: string }[] {
  const w = toks(text);
  const runs: [number, number, string][] = [];
  let run: [number, number, string] | null = null;
  for (let k = 0; k + LIFT <= w.length; k++) {
    const hit = grams.get(w.slice(k, k + LIFT).join(" "));
    if (hit && run && k <= run[1]) run[1] = k + LIFT;
    else if (hit) { if (run) runs.push(run); run = [k, k + LIFT, hit]; }
  }
  if (run) runs.push(run);
  return runs.map(([a, z, sid]) => ({ words: w.slice(a, z).join(" "), sid }));
}

export function codeChecks(blocks: ModelBlock[], c: CheckContext): Problem[] {
  const out: Problem[] = [];
  const add = (block: number, kind: string, why: string, words?: string) => out.push({ block, kind, why, by: "code", ...(words ? { words } : {}) });
  const grams = gramsOf(c.noteWords);
  const photoIndex = new Map(c.photos.map((p, i) => [p.sid, i]));
  const photo = new Map(c.photos.map((p) => [p.sid, p]));
  const inStretch = new Set(c.days);
  const seen = new Set<string>();
  const dates: string[] = [];
  let day = "", lastTimed: string | null = null;
  blocks.forEach((b, i) => {
    const n = i + 1;
    const type = b && typeof b === "object" ? b.type : null;
    if (type !== "day" && type !== "para" && type !== "photos") { add(n, "shape", "a block that is not a day, a paragraph or photos"); return; }
    if (type === "day") {
      const d = typeof b.date === "string" ? b.date : "";
      if (!inStretch.has(d)) add(n, "day", `${d || "a day marker with no date"} is not one of these days (${c.days.join(", ")})`);
      else if (dates.includes(d)) add(n, "day", `${d} is marked twice: each day once`);
      else if (dates.length && d < dates[dates.length - 1]) add(n, "day", `${d} comes after ${dates[dates.length - 1]}: days go in order`);
      if (inStretch.has(d)) { dates.push(d); day = d; }
      return;
    }
    if (!day) add(n, "day", "a block before the first day marker");
    if (type === "para") {
      const t = typeof b.text === "string" ? b.text : "";
      if (!t.trim()) add(n, "shape", "an empty paragraph");
      const q = t.match(QUOTES);
      if (q) add(n, "quote", `${q.length} quotation mark${q.length > 1 ? "s" : ""}: use none`);
      if (DASH.test(t)) add(n, "dash", "a dash: use none");
      for (const r of liftedRuns(t, grams)) add(n, "lifted", `${r.words.split(" ").length} words in a row stand in ${r.sid}: tell it in your own words`, r.words);
      const from = Array.isArray(b.from) ? (b.from as unknown[]).filter((x): x is string => typeof x === "string") : [];
      const bad = from.filter((x) => !c.ids.has(x) && x !== KNOWLEDGE);
      if (!from.some((x) => c.ids.has(x))) add(n, "from", from.includes(KNOWLEDGE) ? `the paragraph rests on ${KNOWLEDGE} alone: background goes in a paragraph that also names the sources it tells from` : "the paragraph names no source id that exists");
      else if (bad.length) add(n, "from", `ids that do not exist: ${bad.join(", ")}`);
      return;
    }
    const ids = Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : [];
    if (!ids.length) add(n, "photos", "a photo block with no photos");
    if (ids.length > 4) add(n, "photos", `${ids.length} photos in one block: four at most`);
    if (blocks[i - 1]?.type !== "para") add(n, "photos", "no paragraph stands just before this photo block");
    for (const id of ids) {
      const p = photo.get(id);
      if (!p) { add(n, "photos", `${id} is not a photo of these days`); continue; }
      if (seen.has(id)) add(n, "photos", `${id} is used twice`);
      seen.add(id);
      if (p.day !== day) add(n, "photos", `${id} was taken on ${p.day} but sits under ${day || "no day"}`);
      if (p.takenAt) {
        if (lastTimed !== null && (photoIndex.get(id)! < photoIndex.get(lastTimed)!)) add(n, "photos", `${id} comes after a later photo: photos go in time order`);
        else lastTimed = id;
      }
    }
  });
  for (const d of c.mustDays) if (!dates.includes(d)) add(0, "day", `${d} has a note or a photo and no day marker: give it its day`);
  return out;
}

/** "lifted 2, photos 1" */
export const byKind = (ps: { kind: string }[]) => {
  const c: Record<string, number> = {};
  for (const p of ps) c[p.kind] = (c[p.kind] || 0) + 1;
  return Object.entries(c).map(([k, v]) => `${k} ${v}`).join(", ") || "none";
};
