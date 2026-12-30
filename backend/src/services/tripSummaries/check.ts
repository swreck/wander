/**
 * The deterministic check of a summary's words (Batch 259, plan section 3.4 "The check", step 1). Nothing here calls a
 * model. Ken once had an AI keep only "themes" of his travel notes and lose what he said; these rules hold a summary to
 * his own words:
 *  a. every cited note id is one of the day's (or span's) notes; every left-out id too
 *  b. his words: lower-cased words without punctuation; a run of 3 or more in a row found in a cited note is his, the
 *     rest are Scout's
 *  c. every digit string in the words is in a cited note
 *  d. every capitalized word in Scout's runs is in the cited notes, that day's plan lines, the trip's people, the day's
 *     city, a weekday or a month; a sentence's first word passes when it is one of a short list of common words
 *  e. facts only: at least 40% of the words are his
 */
import type { Run, Para } from "./types.js";

type Tok = { w: string; start: number; end: number };

/** Words as compared: lower case, letters and digits only ("60,000" → "60000", "Larisa's" → "larisas") */
const norm = (s: string) => s.toLowerCase().normalize("NFC").replace(/[^\p{L}\p{N}]+/gu, "");

export function tokens(s: string): Tok[] {
  const out: Tok[] = [];
  for (const m of s.matchAll(/\S+/g)) {
    const w = norm(m[0]);
    if (w) out.push({ w, start: m.index!, end: m.index! + m[0].length });
  }
  return out;
}

/** The words of a piece, each marked his (in a cited note, 3+ in a row) or Scout's, joined back into runs as written */
export function markHis(text: string, cited: string[]): Run[] {
  const t = tokens(text);
  if (!t.length) return text ? [{ t: text, his: false }] : [];
  const notes = cited.map((n) => tokens(n).map((x) => x.w));
  const at = new Map<string, [number, number][]>();
  notes.forEach((ws, k) => ws.forEach((w, p) => { const l = at.get(w); if (l) l.push([k, p]); else at.set(w, [[k, p]]); }));
  // (a whole sentence of theirs shorter than three words is theirs too: "First night." was shown as Scout's; the exam)
  const short = new Set(cited.flatMap((n) => n.split(/(?<=[.!?])\s+/)).map((x) => tokens(x).map((y) => y.w)).filter((ws) => ws.length > 0 && ws.length < 3).map((ws) => ws.join(" ")));
  const sentenceStart = (j: number) => j === 0 || /[.!?]["”’)]?\s*$/.test(text.slice(0, t[j].start));
  const sentenceEnd = (j: number) => /[.!?]["”’)]?$/.test(text.slice(t[j].start, t[j].end));
  const his = new Array<boolean>(t.length).fill(false);
  let i = 0;
  while (i < t.length) {
    let best = 0;
    for (const [k, p] of at.get(t[i].w) || []) {
      let n = 0;
      while (i + n < t.length && p + n < notes[k].length && notes[k][p + n] === t[i + n].w) n++;
      if (n > best) best = n;
    }
    if (best < 3 && sentenceStart(i)) {
      let whole = 0;
      for (let n = 2; n >= 1 && !whole; n--) if (i + n <= t.length && sentenceEnd(i + n - 1) && short.has(t.slice(i, i + n).map((x) => x.w).join(" "))) whole = n;
      if (whole) { for (let j = i; j < i + whole; j++) his[j] = true; i += whole; continue; }
    }
    if (best >= 3) { for (let j = i; j < i + best; j++) his[j] = true; i += best; } else i++;
  }
  const runs: Run[] = [];
  for (let j = 0; j < t.length; j++) {
    const from = j === 0 ? 0 : t[j].start;
    const to = j === t.length - 1 ? text.length : t[j + 1].start;
    const piece = text.slice(from, to);
    const last = runs[runs.length - 1];
    if (last && last.his === his[j]) last.t += piece; else runs.push({ t: piece, his: his[j] });
  }
  return runs;
}

/** Of all the words, how many are his (0 to 1) */
export function hisShare(runsList: Run[][]): number {
  let all = 0, mine = 0;
  for (const runs of runsList) for (const r of runs) { const n = tokens(r.t).length; all += n; if (r.his) mine += n; }
  return all ? mine / all : 1;
}

/** Digit strings as compared: "60,000" and "60000" are one, "7:15" and "715" are one */
export const digitsIn = (s: string): string[] => [...s.matchAll(/\d+(?:[.,:]\d+)*/g)].map((m) => m[0].replace(/[.,:]/g, ""));

const WEEKDAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday", "mon", "tue", "tues", "wed", "thu", "thur", "thurs", "fri", "sat", "sun"];
const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december", "jan", "feb", "mar", "apr", "jun", "jul", "aug", "sep", "sept", "oct", "nov", "dec"];
/** A sentence's first word that is a common word, not a name */
export const COMMON_FIRST = new Set(["i", "we", "you", "he", "she", "they", "it", "my", "our", "your", "his", "her", "their", "us", "me",
  "the", "a", "an", "and", "but", "so", "then", "after", "before", "later", "next", "back", "also", "that", "this", "these", "those",
  "there", "here", "in", "on", "at", "by", "for", "from", "to", "with", "of", "when", "while", "once", "first", "last", "today",
  "tonight", "yesterday", "tomorrow", "morning", "afternoon", "evening", "night", "one", "two", "some", "all", "both", "each",
  "every", "no", "not", "nothing", "everyone", "everything", "dear", "hi", "hello", "love", "what", "where", "how", "why", "if",
  "as", "around", "over", "into", "out", "up", "down", "most", "more", "it's", "its", "we're", "i'm", "lots", "plenty"]);

export type CheckContext = {
  /** every note the piece may cite, by id: its words */
  notes: Map<string, string>;
  /** words a capitalized word of Scout's may come from besides the cited notes: the day's plan lines, the people, the
   *  city, their own description of what they want */
  allowed: string[];
  /** facts: at least 40% his */
  facts: boolean;
};
export type Checked = { problems: string[]; runs: Run[][]; share: number };

/** Steps a to e over the paragraphs (step a for left-out ids is the caller's: it knows the day) */
export function checkParas(paras: Para[], ctx: CheckContext): Checked {
  const problems: string[] = [];
  const allowed = new Set<string>([...WEEKDAYS, ...MONTHS]);
  for (const s of ctx.allowed) for (const t of tokens(s)) allowed.add(t.w);
  const runs: Run[][] = [];
  for (const p of paras) {
    const bad = p.noteIds.filter((id) => !ctx.notes.has(id));
    if (bad.length) problems.push(`The paragraph beginning "${p.text.slice(0, 40)}" gives note ids that are not among the notes given: ${bad.join(", ")}.`);
    const ids = p.noteIds.filter((id) => ctx.notes.has(id));
    // (a paragraph that names no note is read against all the notes given: its words are still checked)
    const cited = (ids.length ? ids : [...ctx.notes.keys()]).map((id) => ctx.notes.get(id)!);
    const marked = markHis(p.text, cited);
    runs.push(marked);
    const have = new Set(cited.flatMap(digitsIn));
    const extra = [...new Set(digitsIn(p.text).filter((d) => !have.has(d)))];
    if (extra.length) problems.push(`These numbers are in no note it comes from: ${extra.join(", ")}.`);
    const citedWords = new Set(cited.flatMap((c) => tokens(c).map((x) => x.w)));
    // (d) capitalized words in Scout's own runs, each with whether it starts a sentence
    const names: string[] = [];
    let offset = 0;
    for (const r of marked) {
      if (!r.his) {
        for (const tk of tokens(r.t)) {
          const raw = r.t.slice(tk.start, tk.end).replace(/^[^\p{L}\p{N}]+/u, "");
          if (!/^\p{Lu}/u.test(raw)) continue;
          const before = p.text.slice(0, offset + tk.start).replace(/[\s"'“”‘’(]+$/u, "");
          const first = !before || /[.!?:;]$/.test(before);
          if (citedWords.has(tk.w) || allowed.has(tk.w)) continue;
          if (first && COMMON_FIRST.has(tk.w)) continue;
          if (tk.w === "i") continue;
          names.push(raw.replace(/[^\p{L}\p{N}'’-]+$/u, ""));
        }
      }
      offset += r.t.length;
    }
    if (names.length) problems.push(`These names or capitalized words are in no note it comes from: ${[...new Set(names)].join(", ")}.`);
  }
  const share = hisShare(runs);
  if (ctx.facts && share < 0.4) problems.push(`Only ${Math.round(share * 100)}% of the words are the person's own sentences and phrases. Use their own wording.`);
  return { problems, runs, share };
}
