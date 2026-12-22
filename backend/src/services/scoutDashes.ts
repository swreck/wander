/**
 * A dash between two clauses of Scout's answer, as a full stop (Batch 241 round four, the lead, Dec 22 2026).
 *
 * The plan trip's prompt has said since 234g that no dash inside a sentence joins two thoughts or sets off an aside,
 * and round four said it again in its own sentence. Asked "Where should everyone be now?", Scout still wrote "may be out
 * now on city exploration with coffee on Train Street — the plan sets no time for it". A rule in the prompt shifts the
 * odds of a dash; it cannot rule one out. So on the plan trip the answer is mended before it is shown, kept and read
 * aloud, the way an unasked draft is taken out of it.
 *
 * What it does, and the lead's four limits on it:
 * - "A — b c." → "A. B c." (one dash in a sentence ends the first thought; after a colon or a comma the mark stays and
 *   no capital comes)
 * - "A — b — c." → "A (b) c." (two in one sentence set off an aside: brackets)
 * - "Train Street—the plan" → "Train Street. The plan": an em dash with no spaces mends the same way when a lowercase
 *   word follows it; "Hanoi—Hue" and an unspaced en dash ("Ueno–Tokyo Line") stay
 * - "4:00–5:30 PM", "4:00 — 5:30 PM" → "4:00 to 5:30 PM" (between two numbers or clock times it is a range)
 * - Only the en dash and the em dash. A plain hyphen is never touched ("53-55 Phố Hàng Trống", "2026-12-24", a flight
 *   number, a phone number, "check-in").
 * - Nothing inside a link is touched: a web address, a markdown link, inline code.
 * - A line that begins with a dash (a list) is left alone.
 * - Only Scout's own words are mended. Sources' quotes of the plan, a sheet or a note are never passed through here, and
 *   each piece of the answer is cut from the mended answer itself (mendAnswer), so it is found there word for word.
 */

type Edit = { at: number; end: number; put: string; dash: boolean };

const DASHES = "—–";
// A clause dash: an em or en dash with spaces round it, or (the lead, Dec 22 evening) an em dash with none, between two
// words, when the word after it begins in lowercase ("Train Street—the plan sets no time"). A capital after it reads as
// two names ("Hanoi—Hue") and stays; an unspaced en dash ("Ueno–Tokyo Line", "Siem Reap–Angkor") is never one.
const DASH = String.raw`[ \t]+[—–][ \t]+|—(?=\p{Ll})`;
const ASIDE = new RegExp(String.raw`([^\s—–])(${DASH})([^.!?\n—–]*?[^\s.!?—–])(${DASH})(?=\S)`, "gu");
const ONE = new RegExp(String.raw`([^\s—–])(${DASH})(?=\S)`, "gu");
const ENDS_SENTENCE = /[.!?]/;
const KEEPS_MARK = /[.!?:;,]/;

/** The answer mended; a piece Sources lists is cut from it, so every one is found in it word for word */
export function mendAnswer(reply: string, pieces: string[]): { reply: string; pieces: string[] } {
  const edits = editsFor(reply);
  if (!edits.length) return { reply, pieces: pieces.map((p) => p) };
  const mended = apply(reply, edits);
  let from = 0;
  const out = pieces.map((p) => {
    const at = p ? reply.indexOf(p, from) : -1;
    if (at < 0) return withoutClauseDashes(p);
    from = at + p.length;
    return mended.slice(mapStart(at, edits), mapEnd(at + p.length, edits));
  });
  return { reply: mended, pieces: out };
}

/** One text mended on its own */
export function withoutClauseDashes(text: string): string {
  if (!text) return text;
  const edits = editsFor(text);
  return edits.length ? apply(text, edits) : text;
}

function editsFor(text: string): Edit[] {
  if (![...DASHES].some((d) => text.includes(d))) return [];
  const kept = guarded(text);
  const edits: Edit[] = [];
  const free = (a: number, b: number) => !kept.some(([s, e]) => a < e && b > s) && !edits.some((x) => a < x.end && b > x.at);
  // (a range first: between two numbers or clock times, spaced or not, the dash is "to")
  for (const m of text.matchAll(/(\d)([ \t]*[—–][ \t]*)(?=\d)/g)) {
    const at = m.index! + 1, end = at + m[2].length;
    if (free(at, end)) edits.push({ at, end, put: " to ", dash: true });
  }
  // (an aside: two dashes in one sentence of one line)
  for (const m of text.matchAll(ASIDE)) {
    const a1 = m.index! + m[1].length, e1 = a1 + m[2].length;
    const a2 = e1 + m[3].length, e2 = a2 + m[4].length;
    if (free(a1, e1) && free(a2, e2)) {
      edits.push({ at: a1, end: e1, put: " (", dash: true });
      edits.push({ at: a2, end: e2, put: ") ", dash: true });
    }
  }
  // (one left: the first thought ends there; a line that begins with a dash has nothing before it, so it stays)
  for (const m of text.matchAll(ONE)) {
    const at = m.index! + m[1].length, end = at + m[2].length;
    if (!free(at, end)) continue;
    const before = m[1];
    edits.push({ at, end, put: KEEPS_MARK.test(before) ? " " : ". ", dash: true });
    const next = text.charAt(end);
    if ((ENDS_SENTENCE.test(before) || !KEEPS_MARK.test(before)) && next !== next.toUpperCase() && free(end, end + 1))
      edits.push({ at: end, end: end + 1, put: next.toUpperCase(), dash: false });
  }
  return edits.sort((a, b) => a.at - b.at);
}

/** What is never touched: a web address, a markdown link (its words and its target), inline code */
function guarded(text: string): [number, number][] {
  const spans: [number, number][] = [];
  for (const re of [/\[[^\]\n]*\]\([^)\n]*\)/g, /https?:\/\/[^\s<>"')\]]+/g, /`[^`\n]*`/g])
    for (const m of text.matchAll(re)) spans.push([m.index!, m.index! + m[0].length]);
  return spans;
}

function apply(text: string, edits: Edit[]): string {
  let out = "", at = 0;
  for (const e of edits) { out += text.slice(at, e.at) + e.put; at = e.end; }
  return out + text.slice(at);
}

/** Where an offset of the text lands in the mended text: a piece that starts on a dash starts after its replacement */
function mapStart(o: number, edits: Edit[]): number {
  let shift = 0;
  for (const e of edits) {
    if (o < e.at) break;
    if (e.dash && o < e.end) return e.at + shift + e.put.length;
    if (!e.dash && o === e.at) break;
    shift += e.put.length - (e.end - e.at);
  }
  return o + shift;
}

/** A piece that ends on a dash ends before its replacement */
function mapEnd(o: number, edits: Edit[]): number {
  let shift = 0;
  for (const e of edits) {
    if (o <= e.at) break;
    if (e.dash && o <= e.end) return e.at + shift;
    shift += e.put.length - (e.end - e.at);
  }
  return o + shift;
}
