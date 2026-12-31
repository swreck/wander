/**
 * SUMMARY_STUB=1 (as SCOUT_STUB): Scout's story answers tell_story and report_problems from here instead of a model, so
 * the suites, the phone test and the walks cost nothing (Batch 264, plan section 2.12). SUMMARY_STUB_MS waits that long
 * per call (a walk can see the wait).
 *
 * The canned story, for any trip: each day with a note or photo of the person's gets its marker, one paragraph that says
 * how many notes they kept and what the plan had first (from those notes and that line), and its photos in blocks of four
 * after it, a short paragraph before each block after the first. Made-up words in a note change the run:
 *   STUB-PROBLEM   the first telling adds "It rained all day." and the CHECK refuses it; the rewrite leaves it out (a run
 *                  with one problem, then none)
 *   STUB-STUBBORN  every telling holds "The river was 999 meters wide." and every CHECK refuses it: never clean, so the
 *                  cut takes that one sentence out of its paragraph
 *   STUB-WHOLE     every telling holds "The boat left at dawn." and every CHECK names words that are not in it: the cut
 *                  takes the paragraph
 *   STUB-PHOTO     every telling shows the day's first photo twice: the cut leaves out the second
 *   STUB-QUOTE     every telling quotes a word: style, so it stays, with the quotation marks stripped
 *   STUB-BROKEN    no telling is usable: the stretch could not be told
 *   STUB-KNOWS     every telling holds a paragraph of a note and Scout's own knowledge (K): it stays, and the telling
 *                  says it holds background
 *   STUB-LORE      every telling holds "The gate has 999 doors." on K and every CHECK calls it background: the cut takes
 *                  that sentence out
 *
 * Kept for the length bar (plan amendment of Jan 1): stubOrder, the canned order of order.ts (longest sentence first, so
 * it can be told from plain order).
 */
import type { StretchInput } from "./story/sources.js";
import { KNOWLEDGE, type ModelBlock } from "./story/types.js";
import { longDay } from "./story/words.js";

export const stubOn = () => process.env.SUMMARY_STUB === "1";
export const stubWait = () => new Promise((r) => setTimeout(r, Math.max(0, Number(process.env.SUMMARY_STUB_MS || 0) || 0)));

const has = (x: StretchInput, word: string) => x.notes.some((n) => n.words.includes(word));

export function stubStory(x: StretchInput, o: { rewrite: boolean }): { blocks: unknown } {
  if (has(x, "STUB-BROKEN")) return { blocks: "not a story" };
  const blocks: ModelBlock[] = [];
  let quoted = false, river = false, boat = false, knows = false, lore = false;
  for (const d of x.days) {
    if (!x.mustDays.includes(d.date)) continue;
    blocks.push({ type: "day", date: d.date });
    const notes = x.notes.filter((n) => n.day === d.date);
    const line = x.lines.find((l) => l.day === d.date);
    const photos = x.photos.filter((p) => p.day === d.date);
    const title = line ? line.text.split(" · ")[2] || "" : "";
    const from = [...notes.map((n) => n.sid), ...(line ? [line.sid] : [])];
    if (!from.length && photos[0]) from.push(photos[0].sid);
    const weekday = longDay(d.date).split(",")[0];
    const opening = notes.length
      ? `You kept ${notes.length === 1 ? "a note" : `${notes.length} notes`} on ${weekday}${title ? `, and the plan had ${title}` : ""}.`
      : `The plan had ${title || "a quiet day"} on ${weekday}.`;
    blocks.push({ type: "para", text: opening, from });
    if (has(x, "STUB-PROBLEM") && !o.rewrite && notes.length) blocks.push({ type: "para", text: "It rained all day.", from: [notes[0].sid] });
    if (has(x, "STUB-STUBBORN") && !river && notes.length) { river = true; blocks.push({ type: "para", text: "You walked along the river. The river was 999 meters wide.", from: [notes[0].sid] }); }
    if (has(x, "STUB-WHOLE") && !boat && notes.length) { boat = true; blocks.push({ type: "para", text: "The boat left at dawn.", from: [notes[0].sid] }); }
    if (has(x, "STUB-QUOTE") && !quoted && notes.length) { quoted = true; blocks.push({ type: "para", text: "You called it “the best soup” that night.", from: [notes[0].sid] }); }
    if (has(x, "STUB-KNOWS") && !knows && notes.length) { knows = true; blocks.push({ type: "para", text: "The old walls were built in the nineteenth century. You walked along them.", from: [notes[0].sid, KNOWLEDGE] }); }
    if (has(x, "STUB-LORE") && !lore && notes.length) { lore = true; blocks.push({ type: "para", text: "You walked to the gate. The gate has 999 doors.", from: [notes[0].sid, KNOWLEDGE] }); }
    for (let i = 0; i < photos.length; i += 4) {
      if (i) blocks.push({ type: "para", text: "There were more photos later that day.", from: [photos[i].sid] });
      blocks.push({ type: "photos", ids: photos.slice(i, i + 4).map((p) => p.sid) });
    }
    if (has(x, "STUB-PHOTO") && photos.length) blocks.push({ type: "para", text: "One photo again.", from: [photos[0].sid] }, { type: "photos", ids: [photos[0].sid] });
  }
  return { blocks };
}

export function stubProblems(_x: StretchInput, blocks: ModelBlock[]): { problems: { block: number; kind: string; words: string; why: string }[] } {
  const problems: { block: number; kind: string; words: string; why: string }[] = [];
  blocks.forEach((b, i) => {
    const t = b && b.type === "para" ? String(b.text || "") : "";
    if (t.includes("It rained all day")) problems.push({ block: i + 1, kind: "no-source", words: "It rained all day", why: "No note or photo says it rained." });
    if (t.includes("999 meters wide")) problems.push({ block: i + 1, kind: "no-source", words: "The river was 999 meters wide", why: "No source gives the river's width." });
    if (t.includes("The boat left at dawn")) problems.push({ block: i + 1, kind: "no-source", words: "a boat that never sailed", why: "No source has a boat." });
    if (t.includes("999 doors")) problems.push({ block: i + 1, kind: "background", words: "The gate has 999 doors", why: "Not well established about the place." });
  });
  return { problems };
}

/** The canned order (order.ts): each section's sentences, the longest first */
export function stubOrder(sections: { key: string; sentences: string[] }[]): { sections: { key: string; order: number[] }[] } {
  return { sections: sections.map((s) => ({ key: s.key, order: s.sentences.map((t, i) => ({ n: i + 1, len: t.trim().length })).sort((a, b) => b.len - a.len || a.n - b.n).map((x) => x.n) })) };
}
