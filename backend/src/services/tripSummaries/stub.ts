/**
 * SUMMARY_STUB=1 (as SCOUT_STUB): both writers and the check pass answer from this canned fixture instead of a model,
 * so the suites, the phone test and the walks cost nothing. It keeps each note's sentences that are not logistics, in
 * order, joins a later paragraph with a word of its own ("Later,"), and gives the made-up exam's paragraphs their part
 * of the day (backend/tests/fixtures/summary-exam.ts), so photos can be placed. SUMMARY_STUB_MS waits that long per
 * call (a walk can see the wait). An ask holding "STUB-INVENT" answers with a made-up place and number, which the
 * check must refuse.
 */
import type { Para } from "./types.js";

export const stubOn = () => process.env.SUMMARY_STUB === "1";
export const stubWait = () => new Promise((r) => setTimeout(r, Math.max(0, Number(process.env.SUMMARY_STUB_MS || 0) || 0)));

const LOGISTICS = /\b(room \d+|door code|wi-?fi|pick ?up|laundry|booking|reference|breakfast is|check-?out time)\b/i;
/** The exam's notes, by words they hold: the part of the day each is about */
const WINDOWS: [RegExp, string, string][] = [
  [/lake after dinner/i, "19:30", "21:00"],
  [/Temple of Literature/i, "10:00", "12:00"],
  [/Kayaked into a cave/i, "15:00", "16:30"],
  [/happy birthday/i, "19:00", "21:00"],
  [/citadel was mostly empty/i, "14:00", "15:30"],
];

const sentences = (s: string) => (s.match(/[^.!?]+[.!?]*/g) || []).map((x) => x.trim()).filter(Boolean);

export type StubNote = { id: string; words: string };

/** One day: each note's sentences that are not logistics; a note that is only logistics is left out */
export function stubDay(notes: StubNote[], everything: boolean): { paragraphs: { text: string; note_ids: string[]; from: string; to: string }[]; left_out: string[] } {
  const paragraphs: { text: string; note_ids: string[]; from: string; to: string }[] = [];
  const left_out: string[] = [];
  for (const n of notes) {
    const kept = everything ? sentences(n.words) : sentences(n.words).filter((x) => !LOGISTICS.test(x));
    if (!kept.length) { left_out.push(n.id); continue; }
    let text = kept.join(" ");
    if (paragraphs.length) text = `Later, ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
    const w = WINDOWS.find(([re]) => re.test(n.words));
    paragraphs.push({ text, note_ids: [n.id], from: w ? w[1] : "", to: w ? w[2] : "" });
  }
  return { paragraphs, left_out };
}

/** Batch 260: the sentences of each section in order of what to keep, longest first (ties in page order), so a test can
 *  tell Scout's order from plain order */
export function stubOrder(sections: { key: string; sentences: string[] }[]): { sections: { key: string; order: number[] }[] } {
  return { sections: sections.map((s) => ({ key: s.key, order: s.sentences.map((t, i) => ({ n: i + 1, len: t.trim().length })).sort((a, b) => b.len - a.len || a.n - b.n).map((x) => x.n) })) };
}

/** The whole span: themes in two plain sections, their own description as one, an asked change as the earlier writing
 *  cut to each paragraph's first sentence */
export function stubSpan(o: { kind: "facts" | "themes" | "own"; days: { date: string; notes: StubNote[] }[]; everything: boolean; ask?: string | null; earlier?: { day: string | null; heading: string; paras: Para[] }[] }) {
  if (o.ask && /STUB-INVENT/.test(o.ask)) {
    return { sections: [{ day: "", heading: "", paragraphs: [{ text: "We took the night boat to Zanzibar for 999 dollars.", note_ids: [], from: "", to: "" }] }], left_out: [] };
  }
  if (o.earlier && o.earlier.length) {
    return {
      sections: o.earlier.map((s) => ({ day: s.day || "", heading: s.day ? "" : s.heading,
        paragraphs: s.paras.map((p) => ({ text: sentences(p.text)[0] || p.text, note_ids: p.noteIds, from: p.from || "", to: p.to || "" })) })),
      left_out: [],
    };
  }
  const all = o.days.flatMap((d) => stubDay(d.notes, o.everything).paragraphs.map((p) => ({ ...p, day: d.date })));
  const left_out = o.days.flatMap((d) => stubDay(d.notes, o.everything).left_out);
  if (o.kind === "own") return { sections: [{ day: "", heading: "", paragraphs: all.map(({ day: _d, ...p }) => ({ ...p, from: "", to: "" })) }], left_out };
  const half = Math.ceil(all.length / 2);
  const groups = [all.slice(0, half), all.slice(half)].filter((g) => g.length);
  return { sections: groups.map((g, i) => ({ day: "", heading: i ? "Later on" : "The first days", paragraphs: g.map(({ day: _d, ...p }) => ({ ...p, from: "", to: "" })) })), left_out };
}
