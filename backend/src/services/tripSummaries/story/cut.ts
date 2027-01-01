/**
 * The cuts by code (Batch 264, plan 2.14 c; batch-264-sample3.md 6 and 7.2; the sample tool's, b264-story3.mts), so the
 * reader never sees an unchecked or refused sentence. No model call.
 *
 * The story's cut, after its last CHECK. Only problems the CHECK is sure of are acted on:
 *  - Kinds no-source, plan-as-fact, photo-overread, stronger, link, background, photo-described: the sentence goes (the
 *    one numbered, when it holds the words; else the one in that paragraph that holds them; else the one numbered; else
 *    the paragraph). Named on a block that is not a paragraph: the sentence holding the words anywhere, and for
 *    photo-described the last sentence before that photo block.
 *  - "leans": the sentence's level is raised to the level of the one it leans on. cute, tense, mixed: left.
 *  - What breaks a rule of the code checks goes: a sentence that names no source that exists and is not background;
 *    a photo that is not one of these days, used twice, under another day, out of time order, or past four in a block;
 *    anything before the first day or under a day marker out of order or not of these days. Quotation marks are
 *    stripped and a dash becomes a comma; a level under 3 becomes 3 and over 5 becomes 5.
 *  - A paragraph left with no sentence goes; the photos that followed it join the photo block before (four at most).
 *  - A day left with no level 3 sentence: its sentences of the lowest level left become level 3. A day left with no
 *    sentence at all loses its day block, and its photos stay under the day before (the first day keeps its block when
 *    it still has photos). A day's `photo` not taken that day goes.
 * The short telling's cut, after its last SHORT CHECK: a level 2 sentence still listed (or whose "from" names no story
 * sentence, or K) goes; a level 1 sentence so listed is replaced by the first level 3 sentence of that day in the story;
 * a day with no level 1 sentence gets that sentence as its line; the story's days, in its order, each with the story's
 * photo. With no usable short telling at all, every day is that one line (the fallback).
 */
import { CUT_KINDS } from "./prompts.js";
import { QUOTES, sentsOf, fromOf, isBg, storyRef, shortChecks, type CheckContext } from "./checks.js";
import { KNOWLEDGE, type ModelBlock, type Problem } from "./types.js";

/** A sentence and a block as the model's ids still name them, after a cut */
export type CutSent = { t: string; lv: number; from: string[] };
export type CutBlock = { type: "day"; date: string; photo?: string } | { type: "para"; sents: CutSent[] } | { type: "photos"; ids: string[] };
export type CutResult = { blocks: CutBlock[]; cut: number; raised: number; promoted: number; notSure: number; log: string[] };

const norm = (s: string) => s.toLowerCase().replace(/[“”"«»‘’']/g, "").replace(/[—–]/g, " ").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();

/** Quotation marks stripped (an apostrophe inside a word kept), dashes made commas */
export function cleanText(t: string): string {
  const hadSingle = /(^|[^\p{L}\p{N}])['‘’](?=\p{L})/u.test(t);
  let x = t.replace(/["“”«»]/g, "").replace(/‘/g, "").replace(/(^|[^\p{L}\p{N}])['’](?=\p{L})/gu, "$1");
  if (hadSingle) x = x.replace(/(?<=[\p{L}\p{N}.,!?])['’](?=\s|$|[.,;:!?])/gu, "");
  x = x.replace(/\s*—\s*/g, ", ").replace(/ – /g, ", ");
  return x.replace(/,\s*,/g, ",").replace(/,\s*([.!?])/g, "$1").replace(/[ \t]{2,}/g, " ").trim();
}

/** A model sentence as the cut works on it; null when it has no words */
const sentOf = (s: { t?: unknown; lv?: unknown; from?: unknown }): CutSent | null =>
  (typeof s.t === "string" && s.t.trim() ? { t: s.t, lv: Number(s.lv), from: fromOf(s) } : null);

export function cutStory(model: ModelBlock[], lastCheck: Problem[], c: CheckContext): CutResult {
  const log: string[] = [];
  let count = 0, raised = 0, promoted = 0, notSure = 0;
  // 1. the shapes the cut works on; a block of no known kind goes (its place kept, so block numbers still match)
  const work: (CutBlock | null)[] = model.map((b) => {
    if (!b || typeof b !== "object") return null;
    if (b.type === "day" && typeof b.date === "string") return { type: "day", date: b.date, ...(typeof b.photo === "string" && b.photo ? { photo: b.photo } : {}) };
    if (b.type === "para") return { type: "para", sents: sentsOf(b).map((s) => sentOf(s) || { t: "", lv: 3, from: [] }) };
    if (b.type === "photos") return { type: "photos", ids: Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : [] };
    return null;
  });
  const gone = new Set<string>();   // "block.sentence", both from 0
  const paraGone = new Set<number>();
  const para = (i: number) => { const b = work[i]; return b?.type === "para" ? b : null; };
  const locate = (i: number, sentence: number, words: string): number => {
    const ss = para(i)!.sents, w = norm(words);
    let k = sentence - 1;
    if (!(ss[k] && (!w || norm(ss[k].t).includes(w)))) k = w ? ss.findIndex((s) => norm(s.t).includes(w)) : -1;
    if (k < 0 && ss[sentence - 1]) k = sentence - 1;
    return k;
  };

  // 2. what the last CHECK still names, sure
  for (const p of lastCheck) {
    if (p.sure !== true) { notSure++; continue; }
    const i = p.block - 1;
    if (p.kind === "leans") {
      const m = String(p.on || "").match(/^(\d+)\.(\d+)$/);
      const target = m ? para(Number(m[1]) - 1)?.sents[Number(m[2]) - 1] : null;
      const me = para(i)?.sents[(p.sentence || 0) - 1];
      if (me && target && Number.isFinite(target.lv) && target.lv > me.lv) { me.lv = target.lv; raised++; log.push(`block ${p.block}.${p.sentence}: level raised to ${target.lv} (leans)`); }
      continue;
    }
    if (!CUT_KINDS.has(p.kind)) continue;
    const words = String(p.words || "");
    if (para(i)) {
      const k = locate(i, p.sentence || 0, words);
      if (k < 0) { paraGone.add(i); log.push(`block ${p.block}: paragraph (${p.kind}, its words not found)`); }
      else if (!gone.has(`${i}.${k}`)) { gone.add(`${i}.${k}`); log.push(`block ${p.block}.${k + 1}: sentence (${p.kind})`); }
      continue;
    }
    // (named on a block that is not a paragraph: the sentence holding the words anywhere; photo-described, the last
    // sentence before that photo block)
    let found = false;
    const w = norm(words);
    if (w) work.forEach((b, j) => {
      if (found || b?.type !== "para") return;
      const k = b.sents.findIndex((s) => norm(s.t).includes(w));
      if (k >= 0) { found = true; gone.add(`${j}.${k}`); log.push(`block ${j + 1}.${k + 1}: sentence (${p.kind} named on block ${p.block})`); }
    });
    if (!found && p.kind === "photo-described" && work[i]?.type === "photos") {
      let j = i - 1;
      for (; j >= 0 && work[j]?.type !== "para"; j--);
      const b = j >= 0 ? para(j) : null;
      if (b && b.sents.length) { found = true; gone.add(`${j}.${b.sents.length - 1}`); log.push(`block ${j + 1}.${b.sents.length}: sentence (photo-described, before block ${p.block})`); }
    }
    if (!found) log.push(`block ${p.block}: ${p.kind} named nowhere it can be found`);
  }

  // 3. sentences out; the rules of the code checks for days and paragraphs
  const inStretch = new Set(c.days);
  const seenDays: string[] = [];
  let day = "", skipping = false;
  const stage: (CutBlock & { _day: string })[] = [];
  work.forEach((b, i) => {
    if (!b) return;
    if (b.type === "day") {
      const ok = inStretch.has(b.date) && (!seenDays.length || b.date > seenDays[seenDays.length - 1]);
      if (ok) { seenDays.push(b.date); day = b.date; skipping = false; stage.push({ ...b, _day: b.date }); return; }
      if (b.date === day) { log.push(`block ${i + 1}: a second marker of its day`); return; }
      skipping = true;
      log.push(`block ${i + 1}: a day marker out of order or not of these days, and what is under it`);
      return;
    }
    if (b.type === "para") {
      const before = b.sents.filter((s) => s.t.trim()).length;
      if (skipping || !day || paraGone.has(i)) {
        count += before;
        if (skipping || !day) log.push(`block ${i + 1}: paragraph (${skipping ? "under a day marker that went" : "before the first day"})`);
        return;
      }
      const keep: CutSent[] = [];
      let afterCut = false;
      b.sents.forEach((s, k) => {
        if (!s.t.trim()) return;
        if (gone.has(`${i}.${k}`)) { count++; afterCut = true; return; }
        // (background straight after a cut sentence was about what that sentence told: "Towers like that stand on…"
        // stood alone once its photo's sentence went, Jan 1 2027)
        if (afterCut && isBg(s)) { count++; log.push(`block ${i + 1}.${k + 1}: sentence (background about a sentence that was cut)`); return; }
        afterCut = false;
        // (K, Scout's own knowledge, stays; ids that do not exist go; a sentence left resting on nothing goes)
        const from = s.from.filter((x) => c.ids.has(x) || x === KNOWLEDGE);
        if (!from.length) { count++; log.push(`block ${i + 1}.${k + 1}: sentence (it names no source)`); return; }
        const t = cleanText(s.t);
        if (!t) { count++; return; }
        let lv = s.lv;
        if (!Number.isInteger(lv) || lv < 3) { lv = 3; raised++; }
        if (lv > 5) lv = 5;
        keep.push({ t, lv, from });
      });
      if (keep.length) stage.push({ type: "para", sents: keep, _day: day });
      return;
    }
    if (skipping || !day) return;
    stage.push({ ...b, _day: day });
  });

  // 4. a day with no sentence left loses its block (the first day keeps it while it has photos); its photos stay under
  // the day before
  const sentsOfDay = new Map<string, CutSent[]>();
  for (const b of stage) if (b.type === "para") (sentsOfDay.get(b._day) || sentsOfDay.set(b._day, []).get(b._day)!).push(...b.sents);
  const dayGone = new Set<string>();
  stage.forEach((b, i) => {
    if (b.type !== "day" || (sentsOfDay.get(b.date) || []).length) return;
    const first = !stage.slice(0, i).some((x) => x.type === "day");
    if (first) return;
    dayGone.add(b.date);
    log.push(`${b.date}: no sentence left, so its day block goes`);
  });

  // 5. photos: what breaks a rule goes; photos whose paragraph went join the block before
  const photo = new Map(c.photos.map((p, i) => [p.sid, { ...p, i }]));
  const seenPhotos = new Set<string>();
  let lastTimed = -1, under = "";
  const out: CutBlock[] = [];
  for (const b of stage) {
    if (b.type === "day") {
      if (dayGone.has(b.date)) continue;
      under = b.date;
      const { _day, ...d } = b as any;
      out.push(d);
      continue;
    }
    if (b.type === "para") { out.push({ type: "para", sents: b.sents }); continue; }
    const kept: string[] = [];
    for (const id of b.ids) {
      const p = photo.get(id);
      const ok = !!p && !seenPhotos.has(id) && (p.day === under || (dayGone.has(p.day) && p.day === b._day)) && kept.length < 4;
      if (!ok) { log.push(`photo ${id} left out`); continue; }
      if (p!.takenAt) {
        if (p!.i < lastTimed) { log.push(`photo ${id} out of time order, left out`); continue; }
        lastTimed = p!.i;
      }
      seenPhotos.add(id);
      kept.push(id);
    }
    if (!kept.length) continue;
    const prev = out[out.length - 1];
    if (prev?.type === "photos" && prev.ids.length + kept.length <= 4) prev.ids.push(...kept);
    else out.push({ type: "photos", ids: kept });
  }
  // 6. a day with no level 3 sentence: its lowest level becomes 3; a day's photo not taken that day goes; a day marker
  // with nothing under it goes
  let cur: (CutBlock & { type: "day" }) | null = null;
  const perDay = new Map<string, CutSent[]>();
  for (const b of out) {
    if (b.type === "day") { cur = b; perDay.set(b.date, []); continue; }
    if (b.type === "para" && cur) perDay.get(cur.date)!.push(...b.sents);
  }
  for (const [d, ss] of perDay) {
    if (!ss.length || ss.some((s) => s.lv === 3)) continue;
    const low = Math.min(...ss.map((s) => s.lv));
    for (const s of ss) if (s.lv === low) { s.lv = 3; promoted++; }
    log.push(`${d}: no level 3 sentence left, so its level ${low} sentences became level 3`);
  }
  for (const b of out) if (b.type === "day" && b.photo && photo.get(b.photo)?.day !== b.date) { log.push(`${b.date}: its photo ${b.photo} was not taken that day, left out`); delete b.photo; }
  const blocks = out.filter((b, i) => b.type !== "day" || (out[i + 1] && out[i + 1].type !== "day"));
  return { blocks, cut: count, raised, promoted, notSure, log };
}

/** Each day's line when the short telling has none: the day's first level 3 sentence that is not background (else its
 *  first sentence that is not background), as level 1, resting on that story sentence */
export function fallbackLines(story: CutBlock[]): Map<string, CutSent> {
  const out = new Map<string, CutSent>();
  const pick = new Map<string, { lv3: CutSent | null; any: CutSent | null }>();
  let day = "";
  story.forEach((b, i) => {
    if (b.type === "day") { day = b.date; pick.set(day, { lv3: null, any: null }); return; }
    if (b.type !== "para" || !day) return;
    const p = pick.get(day)!;
    b.sents.forEach((s, k) => {
      if (isBg(s)) return;
      const line = { t: s.t, lv: 1, from: [storyRef(i + 1, k + 1)] };
      if (!p.lv3 && s.lv === 3) p.lv3 = line;
      if (!p.any) p.any = line;
    });
  });
  for (const [d, p] of pick) { const l = p.lv3 || p.any; if (l) out.set(d, l); }
  return out;
}

export type ShortCut = { blocks: CutBlock[]; removed: number; replaced: number; added: number; fallback: boolean; log: string[] };

/** The short telling's cut: `answer` the last short telling whose SHORT CHECK answered (null: none, so the fallback),
 *  `listed` that check's problems */
/** Two sentences share six words in a row */
export function sharesRun(a: string, b: string, n = 6): boolean {
  const w = (t: string) => t.toLowerCase().match(/[\p{L}\p{N}']+/gu) || [];
  const wa = w(a), wb = w(b);
  const grams = new Set<string>();
  for (let k = 0; k + n <= wb.length; k++) grams.add(wb.slice(k, k + n).join(" "));
  for (let k = 0; k + n <= wa.length; k++) if (grams.has(wa.slice(k, k + n).join(" "))) return true;
  return false;
}

export function cutShort(answer: ModelBlock[] | null, listed: Problem[], story: CutBlock[]): ShortCut {
  const lines = fallbackLines(story);
  const days = story.filter((b): b is CutBlock & { type: "day" } => b.type === "day");
  const build = (byDay: Map<string, CutSent[]>) => {
    const blocks: CutBlock[] = [];
    for (const d of days) {
      blocks.push({ type: "day", date: d.date, ...(d.photo ? { photo: d.photo } : {}) });
      const ss = byDay.get(d.date) || [];
      if (ss.length) blocks.push({ type: "para", sents: ss });
    }
    return blocks;
  };
  if (!answer) {
    const byDay = new Map<string, CutSent[]>();
    for (const d of days) { const l = lines.get(d.date); if (l) byDay.set(d.date, [{ ...l }]); }
    return { blocks: build(byDay), removed: 0, replaced: 0, added: byDay.size, fallback: true, log: ["no usable short telling: each day's line comes from the story"] };
  }
  const log: string[] = [];
  const swap = new Set<string>(), drop = new Set<string>();
  const mark = (block: number, sentence: number) => {
    const s = sentsOf(answer[block - 1])[sentence - 1];
    if (!s) return;
    (s.lv === 1 ? swap : drop).add(`${block - 1}.${sentence - 1}`);
  };
  for (const p of listed) if (p.block && p.sentence) mark(p.block, p.sentence);
  for (const p of shortChecks(answer, story)) if (p.kind === "from" && p.block && p.sentence) mark(p.block, p.sentence);
  let removed = 0, replaced = 0, added = 0;
  const want = new Set(days.map((d) => d.date));
  const byDay = new Map<string, CutSent[]>();
  // A day that keeps a level 1 sentence of its own needs no second one from the story: the two would say the same
  const keepsLv1 = new Set<string>();
  let day = "";
  answer.forEach((b, i) => {
    if (b?.type === "day") { day = String(b.date ?? ""); return; }
    if (b?.type !== "para") return;
    sentsOf(b).forEach((s0, k) => { const s = sentOf(s0); if (s && s.lv === 1 && cleanText(s.t) && !swap.has(`${i}.${k}`)) keepsLv1.add(day); });
  });
  day = "";
  answer.forEach((b, i) => {
    if (b?.type === "day") { day = String(b.date ?? ""); return; }
    if (b?.type !== "para" || !want.has(day)) return;
    const list = byDay.get(day) || byDay.set(day, []).get(day)!;
    sentsOf(b).forEach((s0, k) => {
      const s = sentOf(s0);
      const key = `${i}.${k}`;
      if (swap.has(key)) {
        const l = lines.get(day);
        if (l && !keepsLv1.has(day) && !list.some((x) => x.t === l.t)) { list.push({ ...l }); replaced++; log.push(`short ${i + 1}.${k + 1}: replaced by the story's sentence`); }
        else removed++;
        return;
      }
      if (drop.has(key) || !s) { removed++; if (s) log.push(`short ${i + 1}.${k + 1}: removed`); return; }
      const t = cleanText(s.t);
      if (!t) { removed++; return; }
      list.push({ t, lv: s.lv === 1 ? 1 : 2, from: s.from.filter((x) => x !== KNOWLEDGE) });
    });
  });
  for (const d of days) {
    const list = byDay.get(d.date) || [];
    const l = lines.get(d.date);
    if (!list.some((s) => s.lv === 1) && l) { list.unshift({ ...l }); added++; log.push(`${d.date}: no level 1 sentence, so the story's line`); }
    // A day whose level 1 sentences tell a moment and never the day (none rests on the story's opening sentence of it,
    // none says it in the same words): the story's line leads, and the day's sentences go back into the story's order
    // (Jan 1 2027: "The day ended at the house of your host…" stood as a whole day's only line, above "First came…")
    else if (l && !list.some((s) => s.lv === 1 && (s.from.includes(l.from[0]) || sharesRun(s.t, l.t)))) {
      const at = (s: CutSent) => Math.min(...s.from.map((x) => { const m = /^S(\d+)\.(\d+)$/.exec(x); return m ? Number(m[1]) * 1000 + Number(m[2]) : Infinity; }));
      const sorted = [{ ...l }, ...list].map((s, i) => ({ s, i, at: at(s) })).sort((a, b) => a.at - b.at || a.i - b.i).map((x) => x.s);
      list.splice(0, list.length, ...sorted);
      added++; log.push(`${d.date}: no level 1 sentence told the day, so the story's line leads`);
    }
    // A level 2 sentence never says the day's level 1 sentence again: one resting on the story's own line alone where
    // that line stands, or one sharing six words in a row with a level 1 sentence of its day, goes
    const ones = list.filter((s) => s.lv === 1);
    const kept = list.filter((s) => !(s.lv === 2 && ones.some((o) => (!!l && o.t === l.t && s.from.length === 1 && s.from[0] === l.from[0]) || sharesRun(s.t, o.t))));
    if (kept.length < list.length) { removed += list.length - kept.length; log.push(`${d.date}: a level 2 sentence that repeated the story's line, removed`); }
    byDay.set(d.date, kept);
  }
  return { blocks: build(byDay), removed, replaced, added, fallback: false, log };
}

/** Did any quotation mark survive (for the tests) */
export const hasQuotes = (t: string) => new RegExp(QUOTES.source, "u").test(t);
