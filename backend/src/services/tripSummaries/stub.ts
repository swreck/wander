/**
 * SUMMARY_STUB=1 (as SCOUT_STUB): Scout's story answers tell_story, report_problems and plan_trip from here instead of a model, so
 * the suites, the phone test and the walks cost nothing (Batch 264, plan sections 2.12 and 2.14). SUMMARY_STUB_MS waits
 * that long per call (a walk can see the wait).
 *
 * The canned story, for any trip, in the voice Ken approved on Jan 1 2027 (the third person, past tense, the person by
 * name, plain words): a canned plan on the first writing; each day with a note or photo of the person's gets its marker
 * (with the day's first photo as the day's photo) and one paragraph: a level 3 sentence ("Pat spent Saturday in Hué,
 * and the plan had Check in.") and a level 4 sentence about the plan, from the day's notes and the plan's first line;
 * then its photos in blocks of four, a short paragraph before each block after the first. The lively telling opens
 * each day another way ("On Saturday, Pat was in Hué, and the plan had Check in."). The canned trip plan (Batch 265):
 * a sentence about the trip, one thread across its days when it has two or more, and a line a day. The short telling:
 * each day's level 1 line ("<Weekday>, in a line.") and, at level 2, the day's next story sentence, each naming the
 * story sentence it rests on. Made-up words in a note change the run:
 *   STUB-PROBLEM    the first telling adds "It rained all day." and the CHECK refuses it, sure; the rewrite leaves it out
 *   STUB-STUBBORN   every telling holds "The river was 999 meters wide." and every CHECK refuses it, sure: the cut takes
 *                   that one sentence out
 *   STUB-WHOLE      every telling holds "The boat left at dawn." and every CHECK names words that are not in it, on a
 *                   sentence that is not there: the cut takes the paragraph
 *   STUB-UNSURE     every telling holds "The soup was hot." (level 4) and every CHECK calls it no-source, NOT sure: it stays
 *   STUB-LEANS      every telling holds "Pat had tea first." (level 4) then "It was green." (level 3), and every CHECK says
 *                   the second leans on the first, sure: its level is raised to 4
 *   STUB-PHOTO      every telling shows the day's first photo twice: the cut leaves out the second
 *   STUB-QUOTE      every telling quotes a word: style, so it stays, with the quotation marks stripped
 *   STUB-BROKEN     no telling is usable: the stretch could not be told
 *   STUB-KNOWS      every telling holds a background sentence from Scout's own knowledge (K), "The old walls were built in
 *                   the nineteenth century.", beside "Pat walked along them." from a note: both stay
 *   STUB-LORE       every telling holds "The gate has 999 doors." on K and every CHECK calls it background, sure: cut
 *   STUB-SHORTFAIL  no short telling is usable: each day's line comes from the story by code
 *   STUB-SHORTLIE   every short telling adds "It snowed that night." (level 2) and every SHORT CHECK names it and the first
 *                   day's level 1 line: after the second short telling, the first is removed and the line is replaced by
 *                   the story's first level 3 sentence of that day
 *   STUB-MEND       every telling holds, after the first day's opening, "A boatman named Sam rowed Pat across the river."
 *                   then "He had grown up on the water." (both level 4), and every CHECK refuses the first, sure: the cut
 *                   takes it out, and the mend (Batch 265) answers "Sam had grown up on the water."
 */
import type { StretchInput } from "./story/sources.js";
import type { CutBlock, MendCandidate } from "./story/cut.js";
import { sentsOf } from "./story/checks.js";
import { KNOWLEDGE, type ModelBlock } from "./story/types.js";
import { longDay, shortDay } from "./story/words.js";
import type { TripPlanInput } from "./story/tripPlan.js";
import type { VersionInput } from "./story/telling.js";

export const stubOn = () => process.env.SUMMARY_STUB === "1";
export const stubWait = () => new Promise((r) => setTimeout(r, Math.max(0, Number(process.env.SUMMARY_STUB_MS || 0) || 0)));

const has = (x: StretchInput, word: string) => x.notes.some((n) => n.words.includes(word));
const S = (t: string, lv: number, from: string[]) => ({ t, lv, from });
type StubProblem = { block: number; sentence: number; kind: string; words: string; why: string; sure: boolean; on?: string };

export function stubStory(x: StretchInput, o: { rewrite: boolean; voice?: "plain" | "lively" }): { plan?: unknown; blocks: unknown } {
  if (has(x, "STUB-BROKEN")) return { blocks: "not a story" };
  const P = x.person;
  const blocks: ModelBlock[] = [];
  const plan = { stretch: `${P}'s days from ${shortDay(x.from)} to ${shortDay(x.to)}, told in the order they were lived.`, days: [] as { date: string; thread: string; parts: { what: string; join: string }[] }[] };
  const once = new Set<string>();
  const first = (k: string) => (once.has(k) ? false : (once.add(k), true));
  for (const d of x.days) {
    if (!x.mustDays.includes(d.date)) continue;
    const notes = x.notes.filter((n) => n.day === d.date);
    const line = x.lines.find((l) => l.day === d.date);
    const photos = x.photos.filter((p) => p.day === d.date);
    blocks.push({ type: "day", date: d.date, ...(photos[0] ? { photo: photos[0].sid } : {}) });
    const title = line ? line.text.split(" · ")[2] || "" : "";
    const from = [...notes.map((n) => n.sid), ...(line ? [line.sid] : [])];
    if (!from.length && photos[0]) from.push(photos[0].sid);
    const weekday = longDay(d.date).split(",")[0];
    const where = d.city ? ` in ${d.city}` : " with the others";
    const opening = o.voice === "lively"
      ? (notes.length ? `On ${weekday}, ${P} was${where}${title ? `, and the plan had ${title}` : ""}.` : `On ${weekday}, the plan had ${title || "a quiet day"}.`)
      : (notes.length ? `${P} spent ${weekday}${where}${title ? `, and the plan had ${title}` : ""}.` : `The plan had ${title || "a quiet day"} on ${weekday}.`);
    plan.days.push({ date: d.date, thread: "none", parts: [{ what: title || "the day", join: "what the day before left" }] });
    const sents = [S(opening, 3, from)];
    if (has(x, "STUB-MEND") && notes[0] && first("mend")) sents.push(S(`A boatman named Sam rowed ${P} across the river.`, 4, [notes[0].sid]), S("He had grown up on the water.", 4, [notes[0].sid]));
    if (line) sents.push(S(`The plan for ${weekday} had more after that.`, 4, [line.sid]));
    blocks.push({ type: "para", sents });
    const n1 = notes[0]?.sid;
    if (n1) {
      if (has(x, "STUB-PROBLEM") && !o.rewrite) blocks.push({ type: "para", sents: [S("It rained all day.", 3, [n1])] });
      if (has(x, "STUB-STUBBORN") && first("river")) blocks.push({ type: "para", sents: [S(`${P} walked along the river.`, 3, [n1]), S("The river was 999 meters wide.", 3, [n1])] });
      if (has(x, "STUB-WHOLE") && first("boat")) blocks.push({ type: "para", sents: [S("The boat left at dawn.", 3, [n1])] });
      if (has(x, "STUB-UNSURE") && first("soup")) blocks.push({ type: "para", sents: [S(`${P} ate at the corner place.`, 3, [n1]), S("The soup was hot.", 4, [n1])] });
      if (has(x, "STUB-LEANS") && first("tea")) blocks.push({ type: "para", sents: [S(`${P} stopped at the market.`, 3, [n1]), S(`${P} had tea first.`, 4, [n1]), S("It was green.", 3, [n1])] });
      if (has(x, "STUB-QUOTE") && first("quote")) blocks.push({ type: "para", sents: [S(`${P} called it “the best soup” that night.`, 3, [n1])] });
      if (has(x, "STUB-KNOWS") && first("knows")) blocks.push({ type: "para", sents: [S("The old walls were built in the nineteenth century.", 3, [KNOWLEDGE]), S(`${P} walked along them.`, 3, [n1])] });
      if (has(x, "STUB-LORE") && first("lore")) blocks.push({ type: "para", sents: [S(`${P} walked to the gate.`, 3, [n1]), S("The gate has 999 doors.", 3, [KNOWLEDGE])] });
    }
    for (let i = 0; i < photos.length; i += 4) {
      if (i) blocks.push({ type: "para", sents: [S(`Later that day, ${P} was out again.`, 4, [photos[i].sid])] });
      blocks.push({ type: "photos", ids: photos.slice(i, i + 4).map((p) => p.sid) });
    }
    if (has(x, "STUB-PHOTO") && photos.length) blocks.push({ type: "para", sents: [S(`${P} was there a second time.`, 4, [photos[0].sid])] }, { type: "photos", ids: [photos[0].sid] });
  }
  // (the plan belongs to the first writing; an edit or a rewrite leaves it out)
  return o.rewrite ? { blocks } : { plan, blocks };
}

/** The canned trip plan (Batch 265): no model call */
export function stubTripPlan(t: TripPlanInput): { trip: string; threads: { what: string; begins: string; later: string[]; ends: string }[]; days: { date: string; line: string }[] } {
  const d = t.days;
  const cities = [...new Set(d.map((x) => x.city).filter(Boolean))] as string[];
  return {
    trip: `${t.person}'s trip ran ${d.length} finished day${d.length === 1 ? "" : "s"}${cities.length ? `, from ${cities[0]}${cities.length > 1 ? ` to ${cities[cities.length - 1]}` : ""}` : ""}.`,
    threads: d.length > 1 ? [{ what: `the way from ${cities[0] || "the first day"} onward`, begins: d[0].date, later: d.slice(1).map((x) => x.date), ends: "left open" }] : [],
    days: d.map((x) => ({ date: x.date, line: x.city ? `A day in ${x.city}.` : "A day on the way." })),
  };
}

export function stubProblems(_x: StretchInput, blocks: ModelBlock[]): { problems: StubProblem[] } {
  const problems: StubProblem[] = [];
  blocks.forEach((b, i) => {
    if (!b || b.type !== "para") return;
    sentsOf(b).forEach((s, k) => {
      const t = String(s.t || ""), at = { block: i + 1, sentence: k + 1 };
      if (t.includes("It rained all day")) problems.push({ ...at, kind: "no-source", words: "It rained all day", why: "No note or photo says it rained.", sure: true });
      if (t.includes("999 meters wide")) problems.push({ ...at, kind: "no-source", words: "The river was 999 meters wide", why: "No source gives the river's width.", sure: true });
      if (t.includes("The boat left at dawn")) problems.push({ block: i + 1, sentence: 9, kind: "no-source", words: "a boat that never sailed", why: "No source has a boat.", sure: true });
      if (t.includes("The soup was hot")) problems.push({ ...at, kind: "no-source", words: "The soup was hot", why: "The note may not say so.", sure: false });
      if (t.includes("It was green")) problems.push({ ...at, kind: "leans", words: "It was green", why: "It needs the tea before it.", on: `${i + 1}.${k}`, sure: true });
      if (t.includes("A boatman named Sam")) problems.push({ ...at, kind: "no-source", words: "A boatman named Sam rowed", why: "No source has a boatman.", sure: true });
      if (t.includes("999 doors")) problems.push({ ...at, kind: "background", words: "The gate has 999 doors", why: "Not well established about the place.", sure: true });
    });
  });
  return { problems };
}

/** The mend (Batch 265): each sentence with the name the sentence taken out before it gave ("named Sam") in place of
 *  its opening pronoun; unchanged when that sentence gave none */
export function stubMend(cands: MendCandidate[]): { blocks: unknown } {
  return { blocks: [{ type: "para", sents: cands.map((c) => {
    const name = /\bnamed (\p{Lu}\p{L}+)/u.exec(c.removed)?.[1];
    return { t: name ? c.t.replace(/^(?:He|She|They)\b/u, name).replace(/^(?:His|Her|Their)\b/u, `${name}'s`) : c.t, lv: c.lv, from: c.from };
  }) }] };
}

/** A version of the story (Batch 267), canned: for each day of the long story, in order, where the person was, resting
 *  on that day's first sentence that is not background ("On Wednesday, Pat was in Hanoi."), and then "Pat had more to
 *  tell about Wednesday." round the days again, until the words asked are nearly reached (so it always comes within
 *  what the code checks allow); with background asked and held, one sentence of its own resting on the first
 *  background sentence (never a run of the story's words); then the story's first photo, and a plan of one paragraph.
 *  Its CHECK finds nothing. */
export function stubVersion(x: VersionInput): { concept: string; plan: { holds: string; words: number }[]; blocks: unknown } {
  const P = x.person;
  const count = (t: string) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  const firsts: { ref: string; day: string }[] = [];
  const seenDay = new Set<string>();
  for (const [ref, s] of x.refs) if (!s.bg && !seenDay.has(s.day)) { seenDay.add(s.day); firsts.push({ ref, day: s.day }); }
  const bg = [...x.refs].find(([, s]) => s.bg);
  const sents: { t: string; from: string[] }[] = [];
  let words = 0;
  const add = (t: string, from: string[]) => { sents.push({ t, from }); words += count(t); };
  if (bg && x.ask.background) add(`${P} passed a famous place, and Scout knew a little of its past.`, [bg[0]]);
  for (let i = 0; firsts.length && words < x.words - 4 && i < 400; i++) {
    const f = firsts[i % firsts.length];
    const weekday = longDay(f.day).split(",")[0];
    const city = x.dayCity.get(f.day);
    add(i < firsts.length ? `On ${weekday}, ${P} was ${city ? `in ${city}` : "on the way"}.` : `${P} had more to tell about ${weekday}.`, [f.ref]);
  }
  const photo = [...x.photos.keys()][0];
  return { concept: `A version of about ${x.words} words: where ${P} was each day, in order, and little else. It leaves out what happened there.`,
    plan: [{ holds: `where ${P} was each day`, words: x.words }],
    blocks: [{ type: "para", sents }, ...(photo ? [{ type: "photos", ids: [photo] }] : [])] };
}
export function stubVersionProblems(_x: VersionInput, _blocks: ModelBlock[]): { problems: StubProblem[]; fixes: { block: number; sentence: number; t: string }[] } {
  return { problems: [], fixes: [] };
}

/** The short telling from the checked story (`story`: its blocks as the SHORT read them) */
export function stubShort(x: StretchInput, story: CutBlock[], o: { again: boolean }): { blocks: unknown } {
  if (has(x, "STUB-SHORTFAIL")) return { blocks: "not a short telling" };
  const out: ModelBlock[] = [];
  let firstDay = true;
  const days = new Map<string, { photo?: string; refs: { ref: string; t: string }[] }>();
  let day = "";
  story.forEach((b, i) => {
    if (b.type === "day") { day = b.date; days.set(day, { ...(b.photo ? { photo: b.photo } : {}), refs: [] }); return; }
    if (b.type !== "para" || !day) return;
    b.sents.forEach((s, k) => { if (!s.from.every((f) => f === KNOWLEDGE)) days.get(day)!.refs.push({ ref: `S${i + 1}.${k + 1}`, t: s.t }); });
  });
  for (const [date, d] of days) {
    out.push({ type: "day", date, ...(d.photo ? { photo: d.photo } : {}) });
    const weekday = longDay(date).split(",")[0];
    const sents: { t: string; lv: number; from: string[] }[] = [];
    if (d.refs[0]) sents.push(S(`${weekday}, in a line.`, 1, [d.refs[0].ref]));
    if (d.refs[1]) sents.push(S(d.refs[1].t, 2, [d.refs[1].ref]));
    if (has(x, "STUB-SHORTLIE") && firstDay && d.refs[0]) sents.push(S("It snowed that night.", 2, [d.refs[0].ref]));
    firstDay = false;
    if (sents.length) out.push({ type: "para", sents });
  }
  void o;
  return { blocks: out };
}

export function stubShortProblems(x: StretchInput, short: ModelBlock[]): { problems: StubProblem[] } {
  const problems: StubProblem[] = [];
  if (!has(x, "STUB-SHORTLIE")) return { problems };
  let named = false;
  short.forEach((b, i) => {
    if (!b || b.type !== "para") return;
    sentsOf(b).forEach((s, k) => {
      const t = String(s.t || ""), at = { block: i + 1, sentence: k + 1 };
      if (t.includes("It snowed")) problems.push({ ...at, kind: "no-source", words: "It snowed that night", why: "The story has no snow.", sure: true });
      if (s.lv === 1 && !named) { named = true; problems.push({ ...at, kind: "stronger", words: t, why: "Stronger than the story says.", sure: true }); }
    });
  });
  return { problems };
}
