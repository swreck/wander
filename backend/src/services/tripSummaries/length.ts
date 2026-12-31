/**
 * Batch 260: a summary at any length (plan trip-data/december-plan/batch-260-notes.md, section 2). Ken (Dec 30 2026):
 * "From the earliest days of hypermedia I've been taken by idea of adjustable length… Travel logs seem a great target fit
 * this concept." Ted Nelson's StretchText: one control makes the summary shorter or longer, and a shorter length only
 * SELECTS his own sentences, never rewrites them. Each shorter length is a subset of the longer one, so words appear and
 * disappear in place.
 *
 * Pure, with no imports. frontend/src/lib/summaryLength.ts holds the same code below the "shared" line, and both are run
 * against ONE table of cases (backend/tests/fixtures/summary-length-cases.json) by tests/summary-length.test.ts, which
 * also holds the two copies to be the same text.
 */

// ── shared (the same text in frontend/src/lib/summaryLength.ts, from this line to the end) ──

/** A sentence on a words block: [its start offset in the block's joined text, its rank]. Rank 1 is kept longest; rank 0
 *  is always shown (a letter's greeting and signature). */
export type Sent = [number, number];
/** A words block: its runs (his: false marks Scout's joining words; a run with no mark is never treated as Scout's) */
export type LenWords = { type: "words"; runs: { t: string; his?: boolean }[]; sents?: Sent[] };
export type LenPhotos = { type: "photos"; ids: string[] };
export type LenBlock = LenWords | LenPhotos;
export type LenSection = { blocks: LenBlock[]; ordered?: "scout" | "plain" };
/** What shows at a length, block by block: a words block's sentences (shown or not), a photos block's photos */
export type Shown = ({ s: boolean[] } | { ids: string[] })[];

/** The four stops of the control */
export const STOPS = [0, 100, 200, 300];
/** At this value and up each section shows the notes it was written from, word for word */
export const EVERY_WORD = 250;

/** A words block's text, as the screen draws it */
export const blockText = (b: { runs: { t: string }[] }) => b.runs.map((r) => r.t).join("");

const ENDS = ".!?…";
const CLOSERS = "\"'”’)]»";
const OPENERS = "\"'“‘«";
const NO_SPLIT = ["mr", "mrs", "ms", "dr", "st", "mt", "vs", "no", "a.m", "p.m", "e.g", "i.e"];
const isSpace = (c: string) => /\s/.test(c);
const startsSentence = (c: string) => /[\p{Lu}\p{N}]/u.test(c) || OPENERS.includes(c);

/**
 * The start offset of each sentence in a text. A sentence ends at . ! ? or … (with any closing quote or bracket after
 * it) followed by white space and then a capital, a digit or an opening quote; or at a line break. Never after Mr. Mrs.
 * Ms. Dr. St. Mt. vs. No. a.m. p.m. e.g. i.e. or a single capital initial, and never inside a number (3.5, 60,000). A
 * text with no end mark is one sentence; a fragment ("First night.") is a sentence. Blank text has none.
 * Never inside a double quotation: a quotation is kept whole and the usual rule applies after its closing mark. A
 * quotation mark that does not close within 400 characters, or before the paragraph ends, is a stray and is ignored, as
 * is a straight mark just after a digit (5" is inches). Apostrophes and single quotes are never tracked.
 */
export function splitSentences(text: string): number[] {
  if (!text.trim()) return [];
  const quotes = quoteSpans(text);
  const starts = [0];
  const add = (k: number) => { if (k < text.length && k > starts[starts.length - 1]) starts.push(k); };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === "\n") {
      let k = i + 1;
      while (k < text.length && isSpace(text[k])) k++;
      add(k);
      continue;
    }
    if (!ENDS.includes(c)) continue;
    let j = i + 1;
    if (c === ".") while (j < text.length && text[j] === ".") j++;
    const dots = j - i;
    while (j < text.length && CLOSERS.includes(text[j])) j++;
    if (quotes.some(([o, q]) => o < i && j <= q)) continue;
    if (j >= text.length || !isSpace(text[j])) continue;
    let k = j;
    while (k < text.length && isSpace(text[k])) k++;
    if (k >= text.length || !startsSentence(text[k])) continue;
    if (c === "." && dots === 1) {
      // (the word the full stop closes: "Dr", "a.m", a single capital initial)
      let w = i;
      while (w > 0 && !isSpace(text[w - 1])) w--;
      const word = text.slice(w, i).replace(/^["'“‘«(\[]+/, "");
      if (NO_SPLIT.includes(word.toLowerCase()) || /^\p{Lu}$/u.test(word)) continue;
    }
    add(k);
    i = k - 1;
  }
  return starts;
}

/** Each double quotation's opening and closing mark: " to the next ", “ to the next ”, inside 400 characters and one paragraph */
function quoteSpans(text: string): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c !== "\"" && c !== "“") continue;
    if (c === "\"" && i > 0 && /\p{N}/u.test(text[i - 1])) continue;
    const close = c === "“" ? "”" : "\"";
    let q = -1;
    for (let k = i + 1; k < text.length && k <= i + 400; k++) {
      if (text[k] === "\n") break;
      if (text[k] === close) { q = k; break; }
    }
    if (q < 0) continue;
    out.push([i, q]);
    i = q;
  }
  return out;
}

/** Words in a piece of text (a run of letters or digits counts as one) */
export const wordCount = (t: string) => (t.match(/[\p{L}\p{N}][\p{L}\p{N}'’.,:-]*/gu) || []).length;

/** A section's sentences in page order: the block each is in, its place there, its text */
export type Sentence = { b: number; i: number; start: number; end: number; text: string; rank: number };

/** Stored offsets that fit the block's text: ascending, the first at 0, each inside the text */
function fits(sents: Sent[] | undefined, text: string): sents is Sent[] {
  if (!Array.isArray(sents) || !sents.length || !text.trim()) return false;
  if (sents[0][0] !== 0) return false;
  for (let k = 0; k < sents.length; k++) {
    const [o, r] = sents[k];
    if (!Number.isInteger(o) || !Number.isInteger(r) || r < 0 || o >= text.length) return false;
    if (k && o <= sents[k - 1][0]) return false;
  }
  return true;
}

/** The sentences of a section: from its stored offsets when they fit, else split here (rank 0 until ordered) */
export function sentencesOf(sec: LenSection): Sentence[] {
  const out: Sentence[] = [];
  sec.blocks.forEach((b, bi) => {
    if (b.type !== "words") return;
    const text = blockText(b);
    const stored = fits(b.sents, text) ? b.sents : null;
    const starts = stored ? stored.map((x) => x[0]) : splitSentences(text);
    starts.forEach((start, i) => {
      const end = i + 1 < starts.length ? starts[i + 1] : text.length;
      out.push({ b: bi, i, start, end, text: text.slice(start, end), rank: stored ? stored[i][1] : 0 });
    });
  });
  return out;
}

/**
 * The order used when the model has not ordered a section: first the first sentence of the section that has six or
 * more words (else the first sentence); then the first sentence of every other paragraph (not the lead's own) in order;
 * then the rest in page order. Returns each sentence's rank, 1 and up, in page order.
 */
export function plainRanks(list: { b: number; i: number; text: string }[]): number[] {
  const ranks = list.map(() => 0);
  if (!list.length) return ranks;
  let next = 1;
  const lead = Math.max(0, list.findIndex((x) => wordCount(x.text) >= 6));
  ranks[lead] = next++;
  list.forEach((x, k) => { if (x.i === 0 && x.b !== list[lead].b) ranks[k] = next++; });
  ranks.forEach((r, k) => { if (!r) ranks[k] = next++; });
  return ranks;
}

/** The section with its sentences stored by ranks (one per sentence, page order), marked how they were ordered */
export function withRanks<T extends LenSection>(sec: T, ranks: number[], ordered: "scout" | "plain"): T {
  const list = sentencesOf({ blocks: sec.blocks.map((b) => (b.type === "words" ? { ...b, sents: undefined } : b)) });
  let k = 0;
  const blocks = sec.blocks.map((b, bi) => {
    if (b.type !== "words") return b;
    const mine = list.filter((x) => x.b === bi);
    const sents: Sent[] = mine.map((x) => [x.start, ranks[k++] ?? 0]);
    return { ...b, sents };
  });
  return { ...sec, blocks, ordered };
}

/** Plain order for a section (old versions, a day as written, a call that failed) */
export const plainOrder = <T extends LenSection>(sec: T): T => {
  const list = sentencesOf({ blocks: sec.blocks.map((b) => (b.type === "words" ? { ...b, sents: undefined } : b)) });
  return withRanks(sec, plainRanks(list), "plain");
};

/** Ranks that hold together: rank 0 or 1 to N, each of 1 to N once; or the first pair (see applyOrder) sharing rank 1,
 *  then 3 to N, each once */
function ranksGood(list: Sentence[]): boolean {
  const r = list.map((x) => x.rank).filter((x) => x > 0).sort((a, b) => a - b);
  const pair = r.length >= 2 && r[1] === 1;
  return r.every((x, k) => x === (pair && k === 1 ? 1 : k + 1));
}

/** Batch 261's fix round: the plain words a sentence of his may begin with in small letters after Scout's joining word */
export const JOIN_OPENERS = ["the", "a", "an", "we", "our", "my", "they", "their", "he", "she", "his", "her", "it", "its", "there", "this", "that", "these", "those", "then", "after", "before", "in", "on", "at", "by", "for", "from", "with", "when", "as", "so", "but", "and", "lunch", "dinner", "breakfast", "everyone", "nobody", "someone"];

/**
 * His first word after Scout's joining word ("Later, ": a run of Scout's words of three words or fewer ending in a
 * comma, at a sentence's head, then his words): small only when it is one of JOIN_OPENERS; "I" always a capital (after
 * any head of three words or fewer, "Then i slept"); any
 * other word written all in small letters ("bea", "edie") takes its capital back, as he wrote it at his sentence's head.
 * A word with a capital inside ("iPhone") is left as it is, and so is anything not at a sentence's head. Only letters'
 * case changes, never a length, so every stored offset still fits. The same section back when nothing changes.
 */
export function joinCase<T extends LenSection>(sec: T): T {
  let changed = false;
  const blocks = sec.blocks.map((b) => {
    if (b.type !== "words" || !b.runs.some((r) => r.his === false)) return b;
    const text = blockText(b);
    let fixed = text;
    const owner: (boolean | undefined)[] = [];
    for (const r of b.runs) for (let k = 0; k < r.t.length; k++) owner.push(r.his);
    const starts = fits(b.sents, text) ? b.sents.map((x) => x[0]) : splitSentences(text);
    let mine = false;
    for (const start of starts) {
      let end = start;
      while (end < text.length && owner[end] === false) end++;
      if (end === start || end >= text.length || owner[end] === undefined) continue;
      const head = text.slice(start, end).trim();
      if (head.split(/\s+/).length > 3) continue;
      while (end < text.length && /\s/.test(text[end])) end++;
      const word = (text.slice(end).match(/^[\p{L}'’]+/u) || [""])[0];
      if (!word) continue;
      const low = word.toLowerCase();
      let first = word[0];
      if (/^i(['’]|$)/.test(low)) first = "I";
      else if (!/,$/.test(head)) continue;
      else if (JOIN_OPENERS.includes(low)) first = word[0].toLowerCase();
      else if (word === low) first = word[0].toUpperCase();
      if (first.length !== 1 || first === word[0]) continue;
      fixed = fixed.slice(0, end) + first + fixed.slice(end + 1);
      mine = true;
    }
    if (!mine) return b;
    changed = true;
    let at = 0;
    return { ...b, runs: b.runs.map((r) => { const t = fixed.slice(at, at + r.t.length); at += r.t.length; return { ...r, t }; }) };
  });
  return changed ? { ...sec, blocks } : sec;
}

/** A section as the phone gets it: its stored order when it holds together, else plain order (never split on the phone);
 *  his word after Scout's joining word in its own case (joinCase) */
export function withSents<T extends LenSection>(given: T): T {
  const sec = joinCase(given);
  const words = sec.blocks.filter((b): b is LenWords => b.type === "words");
  if (!words.length) return sec;
  const whole = words.every((b) => fits(b.sents, blockText(b)) || (!blockText(b).trim() && Array.isArray(b.sents)));
  if (whole && ranksGood(sentencesOf(sec))) return sec;
  return plainOrder(sec);
}

/**
 * The model's order made safe. `order` must hold every sentence (1 to n) exactly once, except those in `always`;
 * otherwise null (the section takes plain order). Then each need: when `on` comes after `s`, `on` moves to just before
 * `s`; repeated until nothing moves (at most 20 passes), so no sentence ever shows without the one it needs. The first
 * pair: when the sentence ordered first needs exactly one other, and that one needs nothing, the two share rank 1 (the
 * next is 3), so a line a day shows the point with what it needs, in page order, and the pair counts as two sentences of
 * every length; two needs, or a need with its own, stay as moved. Returns each sentence's rank (0 for always), in page
 * order.
 */
export function applyOrder(n: number, ans: { order?: unknown; always?: unknown; needs?: unknown }): number[] | null {
  const ok = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 1 && (x as number) <= n;
  const always = [...new Set(Array.isArray(ans.always) ? ans.always.filter(ok) : [])];
  const order = Array.isArray(ans.order) ? ans.order : [];
  if (!order.every(ok)) return null;
  const seen = new Set(order as number[]);
  if (seen.size !== order.length || order.some((x) => always.includes(x as number))) return null;
  if (seen.size + always.length !== n) return null;
  const list = [...(order as number[])];
  const needs = (Array.isArray(ans.needs) ? ans.needs : [])
    .map((x: any) => ({ s: x?.s, on: x?.on }))
    .filter((x) => ok(x.s) && ok(x.on) && x.s !== x.on && !always.includes(x.s) && !always.includes(x.on));
  for (let pass = 0; pass < 20; pass++) {
    let moved = false;
    for (const { s, on } of needs) {
      const ps = list.indexOf(s), po = list.indexOf(on);
      if (po > ps) { list.splice(po, 1); list.splice(list.indexOf(s), 0, on); moved = true; }
    }
    if (!moved) break;
  }
  const ranks = Array.from({ length: n }, () => 0);
  list.forEach((x, k) => { ranks[x - 1] = k + 1; });
  const top = order[0] as number | undefined;
  const ons = [...new Set(needs.filter((x) => x.s === top).map((x) => x.on))];
  if (ons.length === 1 && !needs.some((x) => x.s === ons[0]) && list[0] === ons[0] && list[1] === top) ranks[top! - 1] = 1;
  return ranks;
}

/** How many ordered sentences show at value v (0 to 300) for a section of n of them */
export function kAt(n: number, v: number): number {
  if (n <= 0) return 0;
  const short = Math.min(n, Math.max(2, Math.min(5, Math.ceil(n / 3))));
  if (v >= 200) return n;
  if (v <= 100) return Math.round(1 + ((short - 1) * Math.max(0, v)) / 100);
  return Math.round(short + ((n - short) * (v - 100)) / 100);
}

/**
 * What a section shows at value v: a sentence when its rank is 0 or at most k; a paragraph when any of its sentences
 * does. Photos: under 100 one, 100 to 199 at most three, 200 and up all; first from the photos block that follows the
 * paragraph holding rank 1, then the other blocks in page order, a block whose paragraph before it is hidden taken only
 * when the others have run out. A section with photos and no words shows its photos by the same counts.
 */
export function atLength(sec: LenSection, v: number): Shown {
  const s = withSents(sec);
  const list = sentencesOf(s);
  const n = list.filter((x) => x.rank > 0).length;
  const k = kAt(n, v);
  const shown: Shown = s.blocks.map((b, bi) => (b.type === "words" ? { s: list.filter((x) => x.b === bi).map((x) => x.rank === 0 || x.rank <= k) } : { ids: [] as string[] }));
  const paraShown = (bi: number) => { const x = shown[bi]; return !!x && "s" in x && x.s.some(Boolean); };
  const limit = v < 100 ? 1 : v < 200 ? 3 : Infinity;
  const photoBlocks = s.blocks.map((b, bi) => (b.type === "photos" ? bi : -1)).filter((bi) => bi >= 0);
  const top = list.find((x) => x.rank === 1);
  const first = top && s.blocks[top.b + 1]?.type === "photos" ? top.b + 1 : -1;
  const ordered = [...(first >= 0 ? [first] : []), ...photoBlocks.filter((bi) => bi !== first)];
  const open = (bi: number) => bi === 0 || s.blocks[bi - 1].type !== "words" || paraShown(bi - 1);
  let left = limit;
  for (const bi of [...ordered.filter(open), ...ordered.filter((x) => !open(x))]) {
    const b = s.blocks[bi] as LenPhotos;
    const take = b.ids.slice(0, Math.max(0, left));
    (shown[bi] as { ids: string[] }).ids = take;
    left -= take.length;
  }
  return shown;
}

/** The words a section shows at value v: each shown paragraph's shown sentences, paragraphs apart by a blank line */
export function textAt(sec: LenSection, v: number): string {
  const s = withSents(sec);
  const shown = atLength(s, v);
  const list = sentencesOf(s);
  const cuts = leadCuts(s, shown);
  const paras: string[] = [];
  s.blocks.forEach((b, bi) => {
    if (b.type !== "words") return;
    const on = (shown[bi] as { s: boolean[] }).s;
    const t = list.filter((x) => x.b === bi && on[x.i]).map((x) => { const c = cuts[bi]?.[x.i] || 0; return c ? liftHead(x.text.slice(c)) : x.text; }).join("").trim();
    if (t) paras.push(t);
  });
  return paras.join("\n\n");
}

/** A line's first letter as a capital (after any opening quotation mark or bracket): "bea found" reads "Bea found" */
export const liftHead = (t: string) => t.replace(/^([\s"'“‘«(\[]*)(\p{Ll})/u, (_m, a: string, c: string) => a + c.toLocaleUpperCase());

/**
 * Scout's joining word at the head of a line with nothing before it. When a sentence that shows begins with a run of
 * Scout's words (his: false) and the sentence before it in its section (in page order) does not show, that run and the
 * spaces after it are not shown ("Later, " at a line a day); the screen, Send and Scout's read then give the first
 * letter of what follows as a capital (liftHead). The section's first sentence, a sentence of Scout's words alone, and
 * runs with no mark are never cut. Returns, block by block, how many characters each sentence drops at its head.
 */
export function leadCuts(sec: LenSection, shown: Shown): number[][] {
  const s = withSents(sec);
  const list = sentencesOf(s);
  const out: number[][] = s.blocks.map(() => []);
  const on = (x: Sentence) => { const z = shown[x.b]; return !!z && "s" in z && !!z.s[x.i]; };
  list.forEach((x, j) => {
    out[x.b][x.i] = 0;
    if (!j || !on(x) || on(list[j - 1])) return;
    // (who owns each character of the sentence, from its head)
    const runs = (s.blocks[x.b] as LenWords).runs;
    let pos = 0, end = x.start;
    for (const r of runs) {
      const a = pos, z = pos + r.t.length;
      pos = z;
      if (z <= end) continue;
      if (a > end || r.his !== false) break;
      end = Math.min(z, x.end);
      if (end >= x.end) break;
    }
    if (end === x.start || end >= x.end) return;
    const text = blockText(s.blocks[x.b] as LenWords);
    if (!text.slice(end, x.end).trim()) return;
    while (end < x.end && /\s/.test(text[end])) end++;
    out[x.b][x.i] = end - x.start;
  });
  return out;
}

/** A note as the far end reads it: its day, and the time it was written ("2026-12-16T16:10", on the day's clock) */
export type FarNoteLike = { id: string; day: string; at?: string };
/**
 * Every word you wrote (250 and up): the notes a section was written from, and for a day its notes left out as only
 * details (an answer from Scout the person kept is Scout's words, and stays under "notes left out"), all in the order
 * they were written, by the clock; each marked whether it was left out of the summary. Notes with no time keep the
 * order given: the cited, then the left out.
 */
export function farList<N extends FarNoteLike>(s: { day: string | null; noteIds: string[] }, notes: N[], leftOut: { noteId: string; why: string }[]): { note: N; left: boolean }[] {
  const byId = new Map(notes.map((n) => [n.id, n]));
  const cited = s.noteIds.map((id) => byId.get(id)).filter((n): n is N => !!n).map((note) => ({ note, left: false }));
  const left = s.day
    ? leftOut.filter((l) => l.why === "logistics" && !s.noteIds.includes(l.noteId)).map((l) => byId.get(l.noteId)).filter((n): n is N => !!n && n.day === s.day).map((note) => ({ note, left: true }))
    : [];
  return [...cited, ...left].map((x, k) => ({ x, k })).sort((a, b) => (a.x.note.at || "").localeCompare(b.x.note.at || "") || a.k - b.k).map((y) => y.x);
}

/** Where the control settles when let go: within 12 of a stop, on the stop; from 201 to 299, on 200 or 300, whichever is
 *  nearer (250 goes to 300, where every word already shows) */
export function settleAt(v: number): number {
  const x = Math.max(0, Math.min(300, Math.round(v)));
  for (const s of STOPS) if (Math.abs(x - s) <= 12) return s;
  if (x > 200 && x < 300) return x >= 250 ? 300 : 200;
  return x;
}
