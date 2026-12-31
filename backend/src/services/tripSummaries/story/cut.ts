/**
 * The cut (Batch 264, plan section 2.4 step 5): what the last CHECK still names, taken out by code with no further call,
 * so the reader never sees an unchecked or refused sentence.
 *  - Kinds no-source, plan-as-fact, photo-overread, stronger, link, background: the sentence holding the exact words goes. Words not
 *    found in that block: the paragraph goes. Words named on a block that is not a paragraph: the sentence that holds
 *    them anywhere goes, or else the paragraph nearest before that block.
 *  - Kinds cute, photo-described, tense and a lifted run stay as they are (style, never a lie). Quotation marks are
 *    stripped; an em dash becomes a comma.
 *  - What breaks a rule of the code checks goes: a photo that is not one of these days, used twice, under another day,
 *    out of time order, or past four in a block; a paragraph that names no source, or only K (Scout's own knowledge);
 *    anything before the first day, or
 *    under a day marker that is out of order or not one of these days.
 *  - A paragraph left empty goes; the photos that followed it join the photo block before (four at most), or stand
 *    alone. A day marker with nothing under it goes.
 * `cut` counts the sentences taken out (a paragraph counts as its sentences).
 */
import { LYING_KINDS } from "./prompts.js";
import { QUOTES } from "./checks.js";
import type { CheckContext } from "./checks.js";
import { KNOWLEDGE, type ModelBlock, type Problem } from "./types.js";

/** A block as the model's ids still name it, after the cut */
export type CutBlock = { type: "day"; date: string } | { type: "para"; text: string; from: string[] } | { type: "photos"; ids: string[] };
export type CutResult = { blocks: CutBlock[]; cut: number; log: string[] };

/** A paragraph's sentences, each with what follows it up to the next ("Then it rained. We left." → two) */
export function sentencesOf(text: string): string[] {
  return (text.match(/[^.!?]+(?:[.!?]+[”"’')\]]*|$)\s*/g) || []).filter((s) => s.trim());
}
const norm = (s: string) => s.toLowerCase().replace(/[“”"«»‘’']/g, "").replace(/[—–]/g, " ").replace(/\s+/g, " ").replace(/^[\s.,;:!?]+|[\s.,;:!?]+$/g, "").trim();

/** The sentences of `text` that hold `words`: the shortest run of sentences whose words hold them; null when none does */
export function sentencesHolding(text: string, words: string): [number, number] | null {
  const want = norm(words);
  if (!want) return null;
  const s = sentencesOf(text);
  for (let i = 0; i < s.length; i++) {
    let joined = "";
    for (let j = i; j < s.length; j++) {
      joined += s[j];
      if (norm(joined).includes(want)) {
        // (the shortest: a later start inside the run that still holds them)
        let a = i;
        for (let k = i + 1; k <= j; k++) if (norm(s.slice(k, j + 1).join("")).includes(want)) a = k;
        return [a, j];
      }
    }
  }
  return null;
}

/** Quotation marks stripped (an apostrophe inside a word kept), dashes made commas */
export function cleanText(t: string): string {
  const hadSingle = /(^|[^\p{L}\p{N}])['‘’](?=\p{L})/u.test(t);
  let x = t.replace(/["“”«»]/g, "").replace(/‘/g, "").replace(/(^|[^\p{L}\p{N}])['’](?=\p{L})/gu, "$1");
  if (hadSingle) x = x.replace(/(?<=[\p{L}\p{N}.,!?])['’](?=\s|$|[.,;:!?])/gu, "");
  x = x.replace(/\s*—\s*/g, ", ").replace(/ – /g, ", ");
  return x.replace(/,\s*,/g, ",").replace(/,\s*([.!?])/g, "$1").replace(/[ \t]{2,}/g, " ").trim();
}

export function cut(model: ModelBlock[], lastCheck: Problem[], c: CheckContext): CutResult {
  const log: string[] = [];
  let count = 0;
  // 1. the shapes the cut works on; a block of no known kind goes (its place kept, so block numbers still match)
  const work: (CutBlock | null)[] = model.map((b) => {
    if (!b || typeof b !== "object") return null;
    if (b.type === "day" && typeof b.date === "string") return { type: "day", date: b.date };
    if (b.type === "para") return { type: "para", text: typeof b.text === "string" ? b.text : "", from: Array.isArray(b.from) ? (b.from as unknown[]).filter((x): x is string => typeof x === "string") : [] };
    if (b.type === "photos") return { type: "photos", ids: Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : [] };
    return null;
  });
  const sentences = (t: string) => sentencesOf(t).length || (t.trim() ? 1 : 0);
  const dropPara = (i: number, why: string) => {
    const b = work[i];
    if (b?.type !== "para" || !b.text.trim()) return;
    count += sentences(b.text);
    log.push(`block ${i + 1}: paragraph (${why})`);
    b.text = "";
  };
  const cutIn = (i: number, words: string, kind: string): boolean => {
    const b = work[i];
    if (b?.type !== "para" || !b.text.trim()) return false;
    const at = sentencesHolding(b.text, words);
    if (!at) return false;
    const s = sentencesOf(b.text);
    count += at[1] - at[0] + 1;
    log.push(`block ${i + 1}: ${at[1] - at[0] + 1} sentence${at[1] > at[0] ? "s" : ""} (${kind})`);
    b.text = [...s.slice(0, at[0]), ...s.slice(at[1] + 1)].join("").trim();
    return true;
  };

  // 2. the lies the last CHECK still names
  for (const p of lastCheck) {
    if (!LYING_KINDS.has(p.kind)) continue;
    const i = p.block - 1, words = String(p.words || "");
    if (work[i]?.type === "para") {
      if (!cutIn(i, words, p.kind)) dropPara(i, `${p.kind}, its words not found`);
      continue;
    }
    let found = false;
    if (words) work.forEach((b, k) => { if (!found && b?.type === "para") found = cutIn(k, words, p.kind); });
    if (found) continue;
    let k = i - 1;
    for (; k >= 0 && work[k]?.type !== "para"; k--);
    if (i >= 0 && k >= 0) dropPara(k, `${p.kind} on block ${p.block}, the paragraph before it`);
    else log.push(`block ${p.block}: ${p.kind} named nowhere it can be found`);
  }

  // 3. quotes and dashes; the rules of the code checks
  const photo = new Map(c.photos.map((p, i) => [p.sid, { ...p, i }]));
  const inStretch = new Set(c.days);
  const seenDays: string[] = [], seenPhotos = new Set<string>();
  let day = "", skipping = false, lastTimed = -1;
  const out: CutBlock[] = [];
  work.forEach((b, i) => {
    if (!b) return;
    if (b.type === "day") {
      const ok = inStretch.has(b.date) && (!seenDays.length || b.date > seenDays[seenDays.length - 1]);
      if (ok) { seenDays.push(b.date); day = b.date; skipping = false; out.push(b); return; }
      // (the day marked again just after itself: the marker goes, what follows stays under it)
      if (b.date === day) { log.push(`block ${i + 1}: a second marker of its day`); return; }
      skipping = true;
      log.push(`block ${i + 1}: a day marker out of order or not of these days, and what is under it`);
      return;
    }
    if (skipping || !day) {
      if (b.type === "para") dropPara(i, skipping ? "under a day marker that went" : "before the first day");
      return;
    }
    if (b.type === "para") {
      // (K, Scout's own knowledge, stays beside a real source; a paragraph on K alone goes)
      b.from = b.from.filter((x) => c.ids.has(x) || x === KNOWLEDGE);
      if (!b.from.some((x) => c.ids.has(x))) dropPara(i, b.from.length ? `it rests on ${KNOWLEDGE} alone` : "it names no source");
      b.text = cleanText(b.text);
      if (b.text) out.push(b);
      return;
    }
    const kept: string[] = [];
    for (const id of b.ids) {
      const p = photo.get(id);
      if (!p || seenPhotos.has(id) || p.day !== day || kept.length >= 4) { log.push(`block ${i + 1}: photo ${id} left out`); continue; }
      if (p.takenAt) {
        if (p.i < lastTimed) { log.push(`block ${i + 1}: photo ${id} out of time order, left out`); continue; }
        lastTimed = p.i;
      }
      seenPhotos.add(id);
      kept.push(id);
    }
    if (!kept.length) return;
    const prev = out[out.length - 1];
    // (photos whose paragraph went join the photo block before, four at most, or stand alone)
    if (prev?.type === "photos" && prev.ids.length + kept.length <= 4) prev.ids.push(...kept);
    else out.push({ type: "photos", ids: kept });
  });
  // 4. a day marker with nothing under it goes
  const blocks = out.filter((b, i) => b.type !== "day" || (out[i + 1] && out[i + 1].type !== "day"));
  return { blocks, cut: count, log };
}

/** Did any quotation mark survive (for the tests) */
export const hasQuotes = (t: string) => new RegExp(QUOTES.source, "u").test(t);
