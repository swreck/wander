/**
 * The code checks of a telling (Batch 264, plan sections 2.6 and 2.14; the sample tool's, b264-story3.mts `codeChecks`
 * and `shortChecks`). No model. Each failure is a problem for the REWRITE in the same form as the CHECK's (block and
 * sentence numbered from 1; block 0 for the whole).
 *
 * The story (sentences of levels 3 to 5):
 *   quote       quotation marks around words (an apostrophe inside a word is fine)
 *   lifted      a run of 7 or more words that also stands in one of the notes, over a paragraph's sentences joined
 *   dash        an em dash, or a spaced en dash
 *   person      you, your, yours, yourself, we, our or ours outside quotation marks: the story is told in the third person
 *               (Ken, Jan 1 2027; Batch 265). I, me, my and us are not named: too often a false finding
 *   names-only  a person brought in by a clause that only names them ("The doctor was N, and…"): a person enters as
 *               the one doing or saying something (Ken, Jan 1 2027; Batch 265). Only ever a rewrite's hint: never cut
 *   level       a level that is not 3, 4 or 5; a day with no level 3 sentence
 *   opens       a day whose first level 3 sentence rests on the plan alone, when a note or a photo tells that day
 *   wrong-day   a sentence resting on notes of another day and on no note or photo of the day it is told under
 *   unplaced    a sentence that says "somewhere in these days" or "at some point" in place of when it was
 *   from        a sentence that names no source id that exists and is not background (K), or names ids that do not exist
 *   background  a paragraph whose every sentence is background: a paragraph needs one that is not
 *   photos      a photo id that is not a photo of these days, one used twice, a block of more than four, a photo block
 *               with no paragraph just before it, a photo under another day, photos with a known time out of time
 *               order; a day's `photo` not taken that day, or not in one of that day's photo blocks
 *   day         a block before the first day marker; day markers out of order, twice, outside the stretch, or missing
 *               for a day that has a note or photo of the person's
 *   shape       a block that is not a day, a paragraph or photos; a paragraph with no sentences; an empty sentence
 * The short telling (levels 1 and 2, made from the checked story): every "from" names a story sentence that survived the
 * cut, every day has a level 1 sentence, levels 1 or 2, the story's days in order, no quotation marks, no dash, no K, and
 * the third person (person, as the story's).
 */
import { KNOWLEDGE, type ModelBlock, type Problem } from "./types.js";

export type CheckContext = {
  ids: Set<string>;                                       // every source id of the stretch (never K: see KNOWLEDGE)
  photos: { sid: string; day: string; takenAt: string | null }[];   // in time order
  noteWords: { sid: string; words: string; day?: string; label?: string }[];   // day: the note's own day; label: its line with the time it was written
  days: string[];                                         // the stretch's days, in order
  mustDays: string[];                                     // days that need their marker
  names?: string[];                                       // the reader's and the trip's people's names, each word: a clock before one is the photo's
};

/** Words as the lifted check compares them: lower case, letters and digits, an apostrophe inside a word kept */
export const toks = (t: string) => (t.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{N}']+/gu) || []).map((w) => w.replace(/^'+|'+$/g, "")).filter(Boolean);
export const QUOTES = /["“”«»‘]|(^|[^\p{L}\p{N}])['’](?=\p{L})/gu;
export const DASH = /—| – /;
export const LIFT = 7;

/** A model sentence's parts, read safely */
export const sentsOf = (b: unknown): { t?: unknown; lv?: unknown; from?: unknown }[] =>
  (b && typeof b === "object" && Array.isArray((b as any).sents) ? ((b as any).sents as unknown[]).map((s) => (s && typeof s === "object" ? s as any : {})) : []);
export const fromOf = (s: { from?: unknown }): string[] => (Array.isArray(s.from) ? (s.from as unknown[]).filter((x): x is string => typeof x === "string") : []);
/** Background: its `from` is Scout's own knowledge and nothing else */
export const isBg = (s: { from?: unknown }) => { const f = fromOf(s); return f.length > 0 && f.every((x) => x === KNOWLEDGE); };

/** Every 7-word run of the notes, with the note it stands in */
export function gramsOf(notes: { sid: string; words: string }[]): Map<string, string> {
  const g = new Map<string, string>();
  for (const n of notes) { const w = toks(n.words); for (let i = 0; i + LIFT <= w.length; i++) g.set(w.slice(i, i + LIFT).join(" "), n.sid); }
  return g;
}

/** The lifted runs of a paragraph's sentences joined: [words, note id, the sentence (from 1) where the run starts] */
export function liftedRuns(sentences: string[], grams: Map<string, string>): { words: string; sid: string; sentence: number }[] {
  const w: string[] = [], at: number[] = [];
  sentences.forEach((t, k) => { for (const x of toks(t)) { w.push(x); at.push(k + 1); } });
  const runs: [number, number, string][] = [];
  let run: [number, number, string] | null = null;
  for (let k = 0; k + LIFT <= w.length; k++) {
    const hit = grams.get(w.slice(k, k + LIFT).join(" "));
    if (hit && run && k <= run[1]) run[1] = k + LIFT;
    else if (hit) { if (run) runs.push(run); run = [k, k + LIFT, hit]; }
  }
  if (run) runs.push(run);
  return runs.map(([a, z, sid]) => ({ words: w.slice(a, z).join(" "), sid, sentence: at[a] }));
}

/** A clock time as a person says it or a phone shows it. Named only in a sentence that rests on a photo and on no
 *  note: the time is the photo's own, and nobody remembers a trip by the minute (Jan 1 2027, "A little before one a
 *  kitten came up beside you"). "At eight" counts only where an hour is plainly meant: before a comma or a full stop,
 *  a part of the day, or the people the sentence is about (they, he, she, the group, a name of the trip's; Batch 265:
 *  the story is told in the third person, where Batch 264 looked for "you") */
const HOUR = "(?:one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const WHO = ["they", "he", "she", "you", "we", "everyone", "everybody", "the group", "the others", "the two of them", "the family"];
const clockCache = new Map<string, RegExp>();
export function photoClock(names: string[] = []): RegExp {
  const words = [...new Set(names.flatMap((n) => String(n || "").split(/\s+/)).map((w) => w.trim()).filter((w) => w.length > 1 && /\p{L}/u.test(w)))];
  const key = words.join("|");
  const hit = clockCache.get(key);
  if (hit) return hit;
  const who = [...WHO, ...words.map(escape)].join("|");
  const re = new RegExp(
    `\\b(?:half past ${HOUR}|(?:a )?quarter (?:past|to) ${HOUR}|(?:five|ten|twenty|twenty[- ]five) (?:past|to) ${HOUR}|\\d{1,2}[:.]\\d\\d|\\d{1,2} ?(?:am|pm|a\\.m\\.|p\\.m\\.)|${HOUR} o'clock` +
    `|(?:a little|a bit|just|shortly|soon|not long) (?:before|after|past) ${HOUR}\\b(?! of)` +
    `|(?:at|by|around|about|toward|towards) ${HOUR}(?=[,.]| (?:${who})(?![\\p{L}\\p{N}'’])| in the (?:morning|afternoon|evening)| at night| that (?:morning|afternoon|evening|night)))`, "iu");
  if (clockCache.size > 50) clockCache.clear();
  clockCache.set(key, re);
  return re;
}
/** The second person, or the first person plural, outside quotation marks (a quotation is named by "quote" already) */
export const SECOND_PERSON = /(?<![\p{L}\p{N}'’])(?:you|your|yours|yourself|yourselves|we|our|ours|ourselves)(?![\p{L}\p{N}])/iu;
const QUOTED = /"[^"]*"|“[^”]*”|«[^»]*»|(?<![\p{L}\p{N}])‘[^’]*’(?![\p{L}\p{N}])/gu;
export const personWord = (t: string) => t.replace(QUOTED, " ").match(SECOND_PERSON)?.[0] || null;
const personWhy = (w: string) => `"${w}": the story is told in the third person, past tense, the people by name. Say who it was (the reader by name, the people with them by name when a source says who was along, else the group)`;
/** "The doctor was N," "Their guide that day was N N, and…": a role, was, a name, and the clause ends there */
const ROLE = "(?:doctor|surgeon|nurse|guide|leader|driver|host|hostess|cook|chef|teacher|instructor|waiter|waitress|server|captain|skipper|pilot|owner|manager|tailor|masseuse|masseur|boatman|rower)";
export const NAMES_ONLY = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:[Tt]he|[Tt]heir|[Hh]is|[Hh]er) (?:[\\p{L}'’-]+ ){0,3}${ROLE}(?: [\\p{Ll}][\\p{L}'’-]*){0,3} (?:was|were) ` +
  `(?:(?:Dr|Mr|Mrs|Ms|Miss)\\.? )?\\p{Lu}[\\p{L}'’-]*(?: \\p{Lu}[\\p{L}'’-]*){0,2}(?=[,.;:]|$| and(?![\\p{L}\\p{N}]))`, "u");
export const namesOnly = (t: string) => t.replace(QUOTED, " ").match(NAMES_ONLY)?.[0] || null;
const namesOnlyWhy = (w: string) => `"${w}": a clause that only names a person. Open instead with what that person did or said, with who they are in a few words. When no source says what they did in that part, name them in the sentence where they next do or say something`;
export const UNPLACED = /\b(?:somewhere|sometime) (?:in|across|along|over|during|on) (?:these|those|the|this)(?: \w+)? (?:days?|trip|week|stretch|way)\b|\bat some point\b/i;

export function codeChecks(blocks: ModelBlock[], c: CheckContext): Problem[] {
  const out: Problem[] = [];
  const add = (block: number, kind: string, why: string, o: { sentence?: number; words?: string } = {}) =>
    out.push({ block, ...(o.sentence ? { sentence: o.sentence } : {}), kind, why, by: "code", ...(o.words ? { words: o.words } : {}) });
  const grams = gramsOf(c.noteWords);
  const photoIndex = new Map(c.photos.map((p, i) => [p.sid, i]));
  const photo = new Map(c.photos.map((p) => [p.sid, p]));
  const inStretch = new Set(c.days);
  const seen = new Set<string>();
  const dates: string[] = [];
  const dayPhotos = new Map<string, Set<string>>(), dayLv3 = new Map<string, number>(), dayBlock = new Map<string, { n: number; photo: unknown }>();
  const livedIds = new Set<string>([...c.noteWords.map((x) => x.sid), ...c.photos.map((p) => p.sid)]);
  const noteIds = new Set<string>(c.noteWords.map((x) => x.sid));
  const dayFirst = new Map<string, { n: number; sn: number; lived: boolean }>(), dayLived = new Set<string>();
  const noteDay = new Map(c.noteWords.filter((x) => x.day).map((x) => [x.sid, x.day as string]));
  const noteLabel = new Map(c.noteWords.filter((x) => x.label).map((x) => [x.sid, x.label as string]));
  const PHOTO_CLOCK = photoClock(c.names);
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
      if (inStretch.has(d) && !dates.includes(d)) { dates.push(d); day = d; dayPhotos.set(d, new Set()); dayLv3.set(d, 0); dayBlock.set(d, { n, photo: b.photo }); }
      return;
    }
    if (!day) add(n, "day", "a block before the first day marker");
    if (type === "para") {
      const ss = sentsOf(b);
      if (!ss.length) add(n, "shape", "a paragraph with no sentences");
      ss.forEach((s, k) => {
        const sn = k + 1, t = typeof s.t === "string" ? s.t : "";
        if (!t.trim()) add(n, "shape", "an empty sentence", { sentence: sn });
        const q = t.match(QUOTES);
        if (q) add(n, "quote", `${q.length} quotation mark${q.length > 1 ? "s" : ""}: use none`, { sentence: sn });
        if (DASH.test(t)) add(n, "dash", "a dash: use none", { sentence: sn });
        const you = personWord(t);
        if (you) add(n, "person", personWhy(you), { sentence: sn, words: you });
        const named = namesOnly(t);
        if (named) add(n, "names-only", namesOnlyWhy(named), { sentence: sn, words: named });
        if (!Number.isInteger(s.lv) || (s.lv as number) < 3 || (s.lv as number) > 5) add(n, "level", "the level must be 3, 4 or 5", { sentence: sn });
        const from = fromOf(s);
        const bad = from.filter((x) => x !== KNOWLEDGE && !c.ids.has(x));
        if (!from.some((x) => x === KNOWLEDGE || c.ids.has(x))) add(n, "from", `the sentence names no source id that exists, and not ${KNOWLEDGE}`, { sentence: sn });
        else if (bad.length) add(n, "from", `ids that do not exist: ${bad.join(", ")}`, { sentence: sn });
        if (s.lv === 3 && day) dayLv3.set(day, (dayLv3.get(day) || 0) + 1);
        const lived = from.some((x) => livedIds.has(x));
        if (lived && day) dayLived.add(day);
        const others = from.filter((x) => noteDay.has(x) && noteDay.get(x) !== day);
        if (day && others.length && !from.some((x) => noteDay.get(x) === day || photo.get(x)?.day === day))
          add(n, "wrong-day", `${others.map((x) => `${x} is a note of ${noteDay.get(x)}`).join(", ")}, told here under ${day}: tell what a note holds in its own day, at the hour the note's time and the plan suggest, said as a maybe. Leave it here only when the note's own words put it on ${day}`, { sentence: sn });
        const vague = t.match(UNPLACED);
        if (vague) {
          const when = from.filter((x) => noteLabel.has(x)).map((x) => noteLabel.get(x));
          add(n, "unplaced", `"${vague[0]}" does not say when: tell this at the point in its day where it happened${when.length ? `. ${when.join("; ")}. Put it at that hour of that day, beside what the plan had then, said as likely, and never say when the note was written` : ", from the plan or a photo's time"}`, { sentence: sn, words: vague[0] });
        }
        const clock = from.some((x) => photo.has(x)) && !from.some((x) => noteIds.has(x)) ? t.match(PHOTO_CLOCK) : null;
        if (clock) add(n, "photo-clock", `"${clock[0]}": a sentence that rests on a photo gives no clock time, since nobody remembers a trip by the minute. Say the time of day in plain words (that morning, around midday) where the story needs it, or leave the time out`, { sentence: sn, words: clock[0] });
        if (s.lv === 3 && day && !isBg(s) && !dayFirst.has(day)) dayFirst.set(day, { n, sn, lived });
      });
      if (ss.length && ss.every(isBg)) add(n, "background", "every sentence of this paragraph is background: a paragraph needs at least one sentence that is not");
      for (const r of liftedRuns(ss.map((s) => (typeof s.t === "string" ? s.t : "")), grams)) add(n, "lifted", `${r.words.split(" ").length} words in a row stand in ${r.sid}: tell it in your own words`, { sentence: r.sentence, words: r.words });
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
      dayPhotos.get(day)?.add(id);
      if (p.day !== day) add(n, "photos", `${id} was taken on ${p.day} but sits under ${day || "no day"}`);
      if (p.takenAt) {
        if (lastTimed !== null && (photoIndex.get(id)! < photoIndex.get(lastTimed)!)) add(n, "photos", `${id} comes after a later photo: photos go in time order`);
        else lastTimed = id;
      }
    }
  });
  for (const d of c.mustDays) if (!dates.includes(d)) add(0, "day", `${d} has a note or a photo and no day marker: give it its day`);
  for (const [d, f] of dayFirst) if (!f.lived && dayLived.has(d)) add(f.n, "opens", `${d} opens at The story with the plan alone, and a note or a photo tells this day: open the day with something that happened`, { sentence: f.sn });
  for (const [d, x] of dayBlock) {
    if (!(dayLv3.get(d) || 0)) add(x.n, "level", `${d} has no level 3 sentence: every day needs one`);
    if (x.photo === undefined || x.photo === null || x.photo === "") continue;
    const ph = String(x.photo), p = photo.get(ph);
    if (!p || p.day !== d) add(x.n, "photos", `the day's photo ${ph} was ${p ? `taken on ${p.day}` : "not a photo"}: name a photo taken that day, or none`);
    else if (!dayPhotos.get(d)?.has(ph)) add(x.n, "photos", `the day's photo ${ph} is not in one of ${d}'s photo blocks`);
  }
  return out;
}

/** A story sentence's name as the short telling names it: "S4.2" */
export const storyRef = (block: number, sentence: number) => `S${block}.${sentence}`;

/** The code checks of the short telling, against the story it was made from (both in the model's ids) */
export function shortChecks(short: ModelBlock[], story: { type: string; date?: string; sents?: unknown }[]): Problem[] {
  const out: Problem[] = [];
  const add = (block: number, kind: string, why: string, sentence?: number) => out.push({ block, ...(sentence ? { sentence } : {}), kind, why, by: "code" });
  const names = new Set<string>();
  story.forEach((b, i) => sentsOf(b).forEach((_, k) => names.add(storyRef(i + 1, k + 1))));
  const want = story.filter((b) => b.type === "day").map((b) => String(b.date));
  const dates: string[] = [];
  const lv1 = new Map<string, number>();
  // (each day's opening sentence in the story: its first level 3 sentence that is not background, as the cut picks it)
  const opener = new Map<string, string>();
  let sd = "";
  story.forEach((b, i) => {
    if (b.type === "day") { sd = String(b.date); return; }
    if (b.type !== "para" || !sd || opener.has(sd)) return;
    const k = sentsOf(b).findIndex((s) => s.lv === 3 && !isBg(s));
    if (k >= 0) opener.set(sd, storyRef(i + 1, k + 1));
  });
  const opens = new Set<string>(), dayAt = new Map<string, number>();
  let day = "";
  short.forEach((b, i) => {
    const n = i + 1;
    if (b?.type === "day") { const d = String(b.date ?? ""); dates.push(d); day = d; lv1.set(d, 0); dayAt.set(d, n); return; }
    if (b?.type !== "para") { add(n, "shape", "the short telling has day and para blocks only"); return; }
    if (!day) add(n, "day", "a block before the first day marker");
    sentsOf(b).forEach((s, k) => {
      const sn = k + 1, t = typeof s.t === "string" ? s.t : "";
      if (!t.trim()) add(n, "shape", "an empty sentence", sn);
      const q = t.match(QUOTES);
      if (q) add(n, "quote", `${q.length} quotation mark${q.length > 1 ? "s" : ""}: use none`, sn);
      if (DASH.test(t)) add(n, "dash", "a dash: use none", sn);
      const you = personWord(t);
      if (you) add(n, "person", personWhy(you), sn);
      if (s.lv !== 1 && s.lv !== 2) add(n, "level", "the level must be 1 or 2", sn);
      if (s.lv === 1 && day) lv1.set(day, (lv1.get(day) || 0) + 1);
      const from = fromOf(s);
      if (s.lv === 1 && day && from.includes(opener.get(day) || "")) opens.add(day);
      if (from.includes(KNOWLEDGE)) add(n, "from", `${KNOWLEDGE}: the short telling has no background`, sn);
      const bad = from.filter((x) => x !== KNOWLEDGE && !names.has(x));
      if (!from.some((x) => names.has(x))) add(n, "from", "the sentence names no story sentence (as S4.2)", sn);
      else if (bad.length) add(n, "from", `not sentences of the story: ${bad.join(", ")}`, sn);
    });
  });
  if (dates.join(",") !== want.join(",")) add(0, "day", `day markers ${dates.join(", ") || "none"}; wanted each of ${want.join(", ")} once, in order`);
  for (const [d, k] of lv1) if (!k) add(0, "level", `${d} has no level 1 sentence: every day needs one`);
  for (const [d, k] of lv1) if (k && opener.has(d) && !opens.has(d)) add(dayAt.get(d) || 0, "opens", `no level 1 sentence of ${d} rests on ${opener.get(d)}, the story's opening sentence of that day: the day's first level 1 sentence says what the whole day was, in fewer words than the story, and names ${opener.get(d)}. The day's most striking moment may follow as a second level 1 sentence`);
  return out;
}

/** "lifted 2, photos 1" */
export const byKind = (ps: { kind: string }[]) => {
  const c: Record<string, number> = {};
  for (const p of ps) c[p.kind] = (c[p.kind] || 0) + 1;
  return Object.entries(c).map(([k, v]) => `${k} ${v}`).join(", ") || "none";
};
