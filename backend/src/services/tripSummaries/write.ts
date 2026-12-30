/**
 * Trip summaries: the writing (Batch 259, plan trip-data/december-plan/batch-259-notes.md, sections 3.4 and 3.5).
 * Ken (Dec 29 2026): "Trip summaries: the ones that join photos to notes are not built. >> do IT!" A summary is written
 * from one person's OWN notes on the trip, in their own words, with their own photos beside them. Years ago an AI turned
 * Ken's travel notes into "themes" and lost what he said: this keeps his sentences, adds no fact, and when it cannot
 * write a day from his words alone it shows that day's notes as he wrote them.
 *
 * Two writers, in the shape of placeAbout.writeAbout: a write pass, then the check (check.ts, deterministic, then one
 * model call), ONE rewrite naming what was wrong, and then either the writing or the honest fallback. Every model call
 * first asks allow("ai.summary") (usage.ts CEILINGS) and its tokens are noted. Model claude-opus-5 for both passes, a
 * structured answer through one forced tool per call. SUMMARY_STUB=1 answers from stub.ts and costs nothing.
 *  - dayWriter (Just the facts: the first writing, "Write them in", "Write it again with these in"): one call per day
 *    that has notes, four days at a time, each day saved to the version as it finishes. A day with photos and no notes
 *    makes no call. A day with neither is not in the summary.
 *  - spanWriter (themes, their own description, and every asked change): one call over the whole span.
 * A version is never overwritten: each writing is a new one. A writing left `writing` for 3 minutes (a deploy, a crash)
 * reads as stopped; "Write the rest" finishes it.
 */
import Anthropic from "@anthropic-ai/sdk";
import { createHash } from "crypto";
import prisma from "../db.js";
import { allow, noteTokens } from "../usage.js";
import { listPhotos, type PhotoView } from "../tripPhotos.js";
import { planDaysFor, plannedWords, headingOf, wallClock, clock12, type PlanDay } from "./day.js";
import { checkParas, markHis } from "./check.js";
import { placeDay, placeSpan } from "./place.js";
import { stubOn, stubWait, stubDay, stubSpan, stubOrder } from "./stub.js";
import { sentencesOf, plainOrder, withRanks, applyOrder, blockText } from "./length.js";
import type { Section, Block, WordsBlock, Kind, SpanKind, LeftOut, NoteStamp, Para, VersionStatus, How } from "./types.js";

const MODEL = "claude-opus-5";
export const STALE_MS = 3 * 60_000;
const DAY_TIMEOUT = 90_000, SPAN_TIMEOUT = 180_000, CHECK_TIMEOUT = 90_000;
const AT_ONCE = 4;

// ── What a writing reads ──────────────────────────────────────────────────────────────────────────────────────────

/** `late`: a note that opens by saying it is about yesterday, moved to the day before (fix D) */
export type Note = { id: string; day: string; city: string | null; words: string; source: string; at: string; written: string; h: string; late?: true };
export type Material = {
  person: string; tripZone: string;
  days: string[];
  plan: Map<string, PlanDay>;
  notes: Note[];
  photos: PhotoView[];
  people: string[];
};

const hashOf = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const YMD = /^\d{4}-\d{2}-\d{2}$/;
/** A note whose opening words say it is about yesterday ("This is from yesterday, Sunday"); "yesterday" later in a note
 *  leaves it where it is (fix D, Dec 30 2026: a long note typed the next morning sat under the wrong day) */
export const ABOUT_YESTERDAY = /^(this is|these are|this was|notes?)?\s*(all\s+)?(from|about|for)\s+yesterday\b/i;
export const opensAboutYesterday = (words: string) => ABOUT_YESTERDAY.test(String(words || "").trim().slice(0, 60).trim());
const dayBeforeOf = (d: string) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
const SOURCE_WORDS: Record<string, string> = { typed: "typed", voice: "spoken", evening: "written for Scout's evening question", scout: "told to Scout", "scout-answer": "an answer from Scout they kept" };

/** Everything of this person's on the trip: their own notes, their own photos, each day as they lived it */
export async function loadAll(tripId: string, me: string): Promise<Material> {
  const [trip, traveler, rows, photos, roster, members] = await Promise.all([
    prisma.trip.findUnique({ where: { id: tripId }, select: { timeZone: true } }),
    prisma.traveler.findUnique({ where: { id: me }, select: { displayName: true } }),
    prisma.tripNote.findMany({ where: { tripId, travelerId: me }, orderBy: { createdAt: "asc" } }),
    listPhotos(tripId, me),
    prisma.tripPerson.findMany({ where: { tripId }, select: { name: true } }).catch(() => [] as { name: string }[]),
    prisma.tripMember.findMany({ where: { tripId }, select: { traveler: { select: { displayName: true } } } }),
  ]);
  const tripZone = trip?.timeZone || "Asia/Tokyo";
  const person = traveler?.displayName || "";
  // (a note on the day it was typed that opens "This is from yesterday" belongs to the day before; one the person put on
  // another day stays where they put it)
  const typedOn = (n: { createdAt: Date }) => wallClock(n.createdAt, tripZone).slice(0, 10);
  const isLate = (n: { dayDate: string | null; createdAt: Date; text: string; tidied?: string | null }) =>
    (!n.dayDate || !YMD.test(n.dayDate) || n.dayDate === typedOn(n)) && opensAboutYesterday(n.tidied || n.text);
  const dayOf = (n: { dayDate: string | null; createdAt: Date; text: string; tidied?: string | null }) => {
    const d = n.dayDate && YMD.test(n.dayDate) ? n.dayDate : typedOn(n);
    return isLate(n) ? dayBeforeOf(d) : d;
  };
  const mine = photos.filter((p) => p.mine);
  const dates = [...new Set([...rows.map(dayOf), ...mine.map((p) => p.dayDate)])].sort();
  const noteCity: Record<string, string | null> = {};
  for (const n of rows) if (n.city && !noteCity[dayOf(n)]) noteCity[dayOf(n)] = n.city;
  const plan = await planDaysFor(tripId, person, dates, noteCity);
  const notes: Note[] = rows.map((n) => {
    const day = dayOf(n), zone = plan.get(day)?.zone || tripZone, words = n.tidied || n.text;
    const at = wallClock(n.createdAt, zone), late = isLate(n);
    const clock = clock12(at.slice(11)) || "";
    return { id: n.id, day, city: n.city, words, source: n.source, at, written: late ? `the next day, ${clock}` : clock, h: hashOf(words), ...(late ? { late: true as const } : {}) };
  });
  return { person, tripZone, days: dates, plan, notes, photos: mine, people: [...new Set([...roster.map((r) => r.name), ...members.map((m) => m.traveler.displayName)])] };
}

export type Span = { spanKind: SpanKind; spanCity: string | null; spanFrom: string; spanTo: string };
/** The part of it a summary covers. The whole trip and a city grow as days are added to them ("Write them in" brings in
 *  a later day); one day or certain days stay those days. */
export function inSpan(all: Material, s: Span): Material {
  const days = all.days.filter((d) => (s.spanKind === "trip" ? true : s.spanKind === "city" ? all.plan.get(d)?.city === s.spanCity : d >= s.spanFrom && d <= s.spanTo));
  const set = new Set(days);
  return { ...all, days, notes: all.notes.filter((n) => set.has(n.day)), photos: all.photos.filter((p) => set.has(p.dayDate)) };
}

// ── The model calls ───────────────────────────────────────────────────────────────────────────────────────────────

let client: Anthropic | null = null;
/** A field the model sent as JSON in a string (an array of sections as text) is read as what it holds */
const asJson = (v: any) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } };
const asObject = (input: any) => (input && typeof input === "object" ? Object.fromEntries(Object.entries(input).map(([k, v]) => [k, asJson(v)])) : input);
type Used = { calls: number; in: number; out: number; ms: number };
type Answer = { ok: true; input: any; content: any[]; toolId: string } | { ok: false; why: "ceiling" | "down" };
/** Each call's measure, for the paid exam's script (tokens and seconds per call) */
export type CallMeasure = { label: string; in: number; out: number; ms: number; stop: string | null };
let listener: ((m: CallMeasure) => void) | null = null;
export const onSummaryCall = (fn: ((m: CallMeasure) => void) | null) => { listener = fn; };

async function callTool(o: { label: string; system: string; messages: any[]; tool: any; maxTokens: number; timeout: number; stub: () => any }, used: Used): Promise<Answer> {
  if (!(await allow("ai.summary"))) return { ok: false, why: "ceiling" };
  const t0 = Date.now();
  if (stubOn()) {
    await stubWait();
    const input = o.stub();
    const toolId = `stub_${Math.random().toString(36).slice(2, 10)}`;
    return { ok: true, input, content: [{ type: "tool_use", id: toolId, name: o.tool.name, input }], toolId };
  }
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, why: "down" };
  try {
    client ??= new Anthropic();
    const r: any = await client.messages.create({ model: MODEL, max_tokens: o.maxTokens, system: o.system, tools: [o.tool], tool_choice: { type: "tool", name: o.tool.name }, messages: o.messages } as any, { timeout: o.timeout, maxRetries: 1 });
    const u = r?.usage || {};
    const tin = (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0), tout = u.output_tokens || 0;
    used.calls++; used.in += tin; used.out += tout; used.ms += Date.now() - t0;
    noteTokens("ai.summary", { in: tin, out: tout });
    listener?.({ label: o.label, in: tin, out: tout, ms: Date.now() - t0, stop: r.stop_reason ?? null });
    // (a cut-off answer is refused: its last paragraph may stop mid-sentence)
    if (r.stop_reason === "max_tokens") return { ok: false, why: "down" };
    // (an answer may hold the tool twice, the first malformed, its fields spilled out of a broken string: the walk
    // copy's letter, Dec 30 2026. The one whose main list is a list is read, and only it is echoed back, so a rewrite
    // answers every tool call it repeats; an empty text block is never echoed: the API refuses both with a 400)
    const picked = pickCall(r.content || [], o.tool);
    if (!picked) return { ok: false, why: "down" };
    return { ok: true, ...picked };
  } catch (e: any) {
    console.warn(`[trip-summary] ${o.label} failed:`, e?.status ?? e?.message ?? e);
    listener?.({ label: `${o.label} (failed)`, in: 0, out: 0, ms: Date.now() - t0, stop: "error" });
    return { ok: false, why: "down" };
  }
}

/** The tool call to read from an answer, and the answer as it is echoed back for a rewrite */
export function pickCall(content: any[], tool: { name: string; input_schema: { required: string[] } }): { input: any; content: any[]; toolId: string } | null {
  const main = tool.input_schema.required[0];
  const calls = content.filter((b: any) => b.type === "tool_use" && b.name === tool.name);
  const block = calls.find((b: any) => Array.isArray(asObject(b.input)?.[main])) || calls[calls.length - 1];
  if (!block) return null;
  return { input: asObject(block.input), content: content.filter((b: any) => (b.type === "text" && String(b.text || "").trim()) || b === block), toolId: block.id };
}

const PARA_ITEMS = { type: "object", properties: {
  text: { type: "string", description: "One paragraph, plain text." },
  note_ids: { type: "array", items: { type: "string" }, description: "The ids of the notes its words come from." },
  from: { type: "string", description: "The part of the day it is about, 24-hour HH:MM; empty when you can't tell." },
  to: { type: "string", description: "24-hour HH:MM; empty when you can't tell." },
}, required: ["text", "note_ids", "from", "to"] };
const DAY_TOOL = { name: "write_day", description: "The day's summary, in paragraphs, and the notes left out.", input_schema: { type: "object", properties: {
  paragraphs: { type: "array", items: PARA_ITEMS },
  left_out: { type: "array", items: { type: "string" }, description: "The ids of the notes that are only logistics." },
}, required: ["paragraphs", "left_out"] } };
const SPAN_TOOL = { name: "write_summary", description: "The summary, in sections, and the notes left out.", input_schema: { type: "object", properties: {
  sections: { type: "array", items: { type: "object", properties: {
    day: { type: "string", description: "YYYY-MM-DD when the section is about one day; empty otherwise." },
    heading: { type: "string", description: "A theme's heading in a few plain words; empty for a day or when the form has none." },
    paragraphs: { type: "array", items: PARA_ITEMS },
  }, required: ["day", "heading", "paragraphs"] } },
  left_out: { type: "array", items: { type: "string" }, description: "The ids of the notes that are only logistics." },
}, required: ["sections", "left_out"] } };
const CHECK_TOOL = { name: "report", description: "Every statement the notes do not say.", input_schema: { type: "object", properties: {
  unsupported: { type: "array", items: { type: "object", properties: { words: { type: "string" }, why: { type: "string" } }, required: ["words", "why"] } },
}, required: ["unsupported"] } };

// (Fable's words, kept as written; {person} filled in)
const RULE_4 = `4. Leave out what is only logistics: room numbers, door and wifi codes, pick-up times, booking references, reminders,
   laundry, packing. If a note is only that, list its id in left_out and use none of it. If a note mixes logistics
   with something worth keeping, keep the rest and do not list it.`;
const RULE_4_ALL = `4. Leave nothing out. Logistics are written exactly as noted, with their numbers.`;
export const daySystem = (person: string, everything: boolean) => `You are writing one day of ${person}'s trip summary, from the notes ${person} saved that day. ${person} once had an AI
turn travel notes into "themes" and lose what was actually said. This must never do that.

1. Use ${person}'s own sentences and phrases, in the order of the day. Keep their wording, their spelling of names,
   their numbers. Write in the first person, as they did. You may drop words. You may join sentences with a few
   plain words of your own (and, then, later, after dinner).
   A note marked 'written the next day' was written the day after, about this day. Leave out its own words that say so
   ("This is from yesterday"), and never use its written time.
2. Add no fact. No place, time, price, name, weather, feeling, cause or event that is not in a note. No describing
   words of your own. No opening line, no closing thought, no moral.
3. The day's plan is given so you know what the notes refer to and when things were. The plan is what was meant to
   happen. Never write that a planned thing happened unless a note says so. If a note says the plan changed, write
   what the note says.
${everything ? RULE_4_ALL : RULE_4}
5. Short paragraphs, one for each part of the day the notes speak of. Notes about different things stay in different
   paragraphs, even when they were written minutes apart. Join two notes in one paragraph only when they tell of the
   same thing. With each paragraph give the ids of the notes
   its words come from, and the part of the day it is about as from and to (24-hour HH:MM), worked out from the
   plan's times and the notes' own words ("after dinner", "this morning"). When you can't tell, give null for both.
   Each note comes with the time it was written; a note written at night is usually about earlier in the day, so
   never use the written time alone.
6. If the notes hold nothing but logistics, return no paragraphs.
7. Plain text. No headings, no lists, no markdown. Put no quotation marks of your own around their words. Keep every quotation mark they wrote: those mark
   someone else's speech.`;

// (Fable's words, Dec 30 2026, fix G: given with a day before the person's first day on the trip)
const BEFORE_TRIP = `This day is before the trip began. Keep only what they wrote about looking forward to it. Arrangements (meals
ordered, bookings, numbers, what an airline allows) are left out.`;
/** "Ken" from "Ken Rosen": a letter is signed with it (fix L, Dec 30 2026: a letter ended "Love," with no name) */
export const firstName = (person: string) => String(person || "").trim().split(/\s+/)[0] || "";
const formRule = (verb: "describe" | "ask for", first: string) => `When what they ${verb} is a form, such as a letter or a postcard, it may open and close as that form
does, in a few plain words ("Hi kids," and "Love,").${first ? ` A letter is signed with their first name, ${first}.` : ""}`;

const KIND_RULE: Record<"themes" | "own", (ownWords: string, first: string) => string> = {
  // (Fable's words, Dec 30 2026, fix F: the first themes were a travel guide's categories)
  themes: () => `Two to five themes that run through these notes: what this person kept coming back to, and the people they
wrote about. Take the themes from the notes themselves. A travel guide's category (food, sights, getting around) is a
theme only when the notes keep returning to it for a reason of their own. When the notes tell of people (what someone
said, did, or was like to be with), at least one theme is about them. Each theme is headed in a few plain words (a
label, never a title written for effect) and built from their sentences. A sentence goes under the one theme it is
most about, so a note may be split between themes. A sentence that belongs to no theme is left out, never forced into
one. About a person, write only what a note says about them: no judgement of character of your own.
No theme gathers what is left over (sights, other moments, small adventures): what belongs to no theme is left out.`,
  own: (w, first) => `They described what they want in their own words: «${w}». Write that, inside every rule above. Where
their description asks for something the notes can't supply (a name they never gave, a fact they never noted),
leave it out and never invent it.
${formRule("describe", first)} No other name, and no fact the notes don't hold.`,
};
// (rule 5 for themes: the exam's first themes came back as every day, then the themes again)
const RULE_5_SECTIONS = `5. Answer in sections. A section about one day gives that day as YYYY-MM-DD; otherwise leave day empty. With each
   paragraph give the ids of the notes its words come from, and, when it is about one day, the part of that day as
   from and to (24-hour HH:MM); when you can't tell, leave both empty.`;
const RULE_5_THEMES = `5. Answer with one section for each theme and nothing else: never a section for each day. Leave day, from and to
   empty. With each paragraph give the ids of the notes its words come from.`;
const spanSystem = (person: string, everything: boolean, extra: string, themes = false) => `You are writing ${person}'s trip summary, from the notes ${person} saved on the trip. ${person} once had an AI
turn travel notes into "themes" and lose what was actually said. This must never do that.

1. Use ${person}'s own sentences and phrases, in the order things happened. Keep their wording, their spelling of
   names, their numbers. Write in the first person, as they did. You may drop words. You may join sentences with a
   few plain words of your own (and, then, later, after dinner).
   A note marked 'written the next day' was written the day after, about this day. Leave out its own words that say so
   ("This is from yesterday"), and never use its written time.
2. Add no fact. No place, time, price, name, weather, feeling, cause or event that is not in a note. No describing
   words of your own. No opening line, no closing thought, no moral.
3. Each day's plan is given so you know what the notes refer to and when things were. The plan is what was meant to
   happen. Never write that a planned thing happened unless a note says so. If a note says the plan changed, write
   what the note says.
${everything ? RULE_4_ALL : RULE_4}
${themes ? RULE_5_THEMES : RULE_5_SECTIONS}
6. Plain text. No headings inside the words, no lists, no markdown. Put no quotation marks of your own around their words. Keep every quotation mark they wrote: those mark
   someone else's speech.
7. When two notes tell of the same event, tell it once: the fuller note's words, and from the other only what the first lacks.

${extra}`;
const CHECK_SYSTEM = `Here are a traveler's notes and a piece written from them. List every statement in the piece that the cited notes do not say: an added fact, place, time, name, feeling or cause, or a planned thing written as done. Joining words and dropped words are fine.`;

const noteLine = (n: Note) => `[${n.id} · ${SOURCE_WORDS[n.source] || "typed"} · written ${n.written}]\n${n.words}`;
const planLines = (p: PlanDay | undefined) => (p && p.lines.length ? p.lines.map((l) => `${clock12(l.time) ? `${clock12(l.time)} ` : ""}${String(l.title).split("\n")[0].trim()}`).join("\n") : "The plan has nothing for this day.");
const paraOf = (p: any): Para => (typeof p === "string" ? { text: p.trim(), noteIds: [], from: null, to: null } : { text: String(p?.text || "").trim(), noteIds: Array.isArray(p?.note_ids) ? p.note_ids.map(String) : [], from: /^\d{1,2}:\d{2}$/.test(String(p?.from || "")) ? String(p.from).padStart(5, "0") : null, to: /^\d{1,2}:\d{2}$/.test(String(p?.to || "")) ? String(p.to).padStart(5, "0") : null });

/** The model's check of a piece against the notes it cites: the statements they do not say */
async function checkPass(label: string, cited: Note[], piece: string, used: Used, asked: string | null = null, first = ""): Promise<{ ok: true; found: string[] } | { ok: false; why: "ceiling" | "down" }> {
  // (the traveler's first name is given: the walk copy's letter was refused once for signing "Ken", Dec 30 2026)
  const a = await callTool({ label: `${label} check`, system: CHECK_SYSTEM, maxTokens: 3000, timeout: CHECK_TIMEOUT, tool: CHECK_TOOL, stub: () => ({ unsupported: [] }),
    messages: [{ role: "user", content: `${asked ? `The traveler asked for it in their own words: «${asked}». When that is a form such as a letter or a postcard, its own opening and closing in a few plain words ("Hi kids," and "Love,") and the traveler's first name${first ? ` (${first})` : ""} signed under it are part of the form, not statements.\n\n` : ""}The notes:\n\n${cited.map(noteLine).join("\n\n")}\n\nThe piece:\n\n${piece}` }] }, used);
  if (!a.ok) return a;
  const list = Array.isArray(a.input?.unsupported) ? a.input.unsupported : [];
  return { ok: true, found: list.map((u: any) => `«${String(u?.words || "").trim()}» (${String(u?.why || "").trim()})`).filter((s: string) => s.length > 6) };
}

// ── A day (dayWriter) ─────────────────────────────────────────────────────────────────────────────────────────────

const photosBlock = (ids: string[]): Block[] => (ids.length ? [{ type: "photos", ids }] : []);
/** A section that has something to show, or is still being written. A day whose writing came back with no paragraph
 *  and that has no photo is not a section: its notes stay under "left out" (fix C, Dec 30 2026: two days of nothing but
 *  left-out notes still had a heading) */
export const shows = (s: Section) => s.state === "writing" || s.blocks.length > 0;
/** Photos by their own clocks, those with none last (the exam's Dec 19 put its photo with no clock first) */
const byClock = (m: Material, ids: string[]) => {
  const at = (id: string) => m.photos.find((p) => p.id === id)?.takenAt || null;
  return [...ids].sort((a, b) => { const x = at(a), y = at(b); return x && y ? (x < y ? -1 : x > y ? 1 : 0) : x ? -1 : y ? 1 : 0; });
};
/** Photos that come one after another are one group on the screen */
const joined = (blocks: Block[]): Block[] => blocks.reduce<Block[]>((out, b) => {
  const last = out[out.length - 1];
  if (b.type === "photos" && last?.type === "photos") last.ids.push(...b.ids); else out.push(b.type === "photos" ? { type: "photos", ids: [...b.ids] } : b);
  return out;
}, []);

/** A day's words and photos in order: each paragraph, the photos its window holds after it */
function dayBlocks(paras: Para[], runs: WordsBlock["runs"][], photoIds: { id: string; dayDate: string; takenAt: string | null }[], edited?: true): Block[] {
  const placed = placeDay(paras, photoIds);
  const out: Block[] = [...photosBlock(placed.before)];
  paras.forEach((p, i) => {
    out.push({ type: "words", runs: runs[i], noteIds: p.noteIds, from: p.from, to: p.to, ...(edited ? { edited } : {}) });
    out.push(...photosBlock(placed.after[i]));
  });
  out.push(...photosBlock(placed.end));
  return joined(out);
}

/** What the check found, for the exam's script only (never logged: it holds a person's words) */
let problemListener: ((label: string, problems: string[]) => void) | null = null;
export const onSummaryProblems = (fn: ((label: string, problems: string[]) => void) | null) => { problemListener = fn; };

/** A day's section with nothing written yet: its heading and its photos from the first second */
export function daySkeleton(m: Material, date: string, everything: boolean): Section | null {
  const p = m.plan.get(date);
  const notes = m.notes.filter((n) => n.day === date && (everything || n.source !== "scout-answer"));
  const photos = m.photos.filter((x) => x.dayDate === date);
  if (!notes.length && !photos.length) return null;
  return { key: date, day: date, heading: headingOf(date, p), from: null, planned: plannedWords(p?.lines || []), state: notes.length ? "writing" : "noNotes",
    blocks: photosBlock(byClock(m, photos.map((x) => x.id))), noteIds: notes.map((n) => n.id) };
}

/** Its notes as written (the fallback): each note word for word, minus those left out, then the day's photos */
function asWritten(m: Material, date: string, notes: Note[], why: Section["why"]): Section {
  const p = m.plan.get(date);
  const photos = byClock(m, m.photos.filter((x) => x.dayDate === date).map((x) => x.id));
  return { key: date, day: date, heading: headingOf(date, p), from: null, planned: plannedWords(p?.lines || []), state: "asWritten", why,
    blocks: [...notes.map((n): Block => ({ type: "words", runs: [{ t: n.words, his: true }], noteIds: [n.id], from: null, to: null })), ...photosBlock(photos)], noteIds: notes.map((n) => n.id) };
}

const allowedFor = (m: Material, days: string[], extra: string[] = []) => [
  ...days.flatMap((d) => (m.plan.get(d)?.lines || []).flatMap((l) => [l.title, l.place || ""])),
  // (a travel day's heading names the city of the day before: the writer reads it, so it may write it)
  ...days.flatMap((d) => [m.plan.get(d)?.city || "", m.plan.get(d)?.cameFrom || ""]), ...m.people, m.person, firstName(m.person), ...extra,
];
/** The line a day before the trip carries, for the writer (with "Include everything" nothing is left out) */
const beforeLine = (p: PlanDay | undefined, everything: boolean) => (p?.before && !everything ? `\n${BEFORE_TRIP}` : "");

/** One day written: the write pass, the check, one rewrite, then the writing or its notes as written */
export async function writeDay(m: Material, date: string, everything: boolean, used: Used): Promise<{ section: Section; leftOut: LeftOut[] }> {
  const notes = m.notes.filter((n) => n.day === date && (everything || n.source !== "scout-answer"));
  const sk = daySkeleton(m, date, everything);
  if (!sk || !notes.length) return { section: sk!, leftOut: [] };
  const p = m.plan.get(date);
  const byId = new Map(notes.map((n) => [n.id, n.words]));
  const system = daySystem(m.person, everything);
  const user = `${sk.heading}${beforeLine(p, everything)}\n\nThe day's plan:\n${planLines(p)}\n\nThe notes:\n\n${notes.map(noteLine).join("\n\n")}`;
  const messages: any[] = [{ role: "user", content: user }];
  const label = `day ${date}`;
  let lastLeft: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    const a = await callTool({ label: attempt ? `${label} rewrite` : label, system, messages, tool: DAY_TOOL, maxTokens: 4000, timeout: DAY_TIMEOUT,
      stub: () => stubDay(notes.map((n) => ({ id: n.id, words: n.words })), everything) }, used);
    if (!a.ok) return { section: asWritten(m, date, notes.filter((n) => !lastLeft.includes(n.id)), a.why === "ceiling" ? "ceiling" : "down"), leftOut: lastLeft.map((id) => ({ noteId: id, why: "logistics" })) };
    const paras = (Array.isArray(a.input?.paragraphs) ? a.input.paragraphs : []).map(paraOf).filter((x: Para) => x.text);
    const cited = new Set(paras.flatMap((x: Para) => x.noteIds));
    const left = paras.length || everything ? (Array.isArray(a.input?.left_out) ? a.input.left_out.map(String) : []).filter((id: string) => byId.has(id) && !cited.has(id)) : notes.map((n) => n.id);
    lastLeft = everything ? [] : left;
    const problems: string[] = [];
    const badLeft = (Array.isArray(a.input?.left_out) ? a.input.left_out.map(String) : []).filter((id: string) => !byId.has(id));
    if (badLeft.length) problems.push(`left_out names ids that are not this day's notes: ${badLeft.join(", ")}.`);
    const det = checkParas(paras, { notes: byId, allowed: allowedFor(m, [date]), facts: true });
    problems.push(...det.problems);
    // (Include everything: every note is written in; the exam's room number was still left out)
    if (everything) {
      const missing = notes.filter((n) => !cited.has(n.id)).map((n) => n.id);
      if (missing.length) problems.push(`Every note must be written in, logistics too, with their numbers. These notes are in no paragraph: ${missing.join(", ")}.`);
    }
    if (!problems.length && paras.length) {
      const usedNotes = notes.filter((n) => cited.has(n.id) || !paras.some((x: Para) => x.noteIds.length));
      const c = await checkPass(label, usedNotes.length ? usedNotes : notes, paras.map((x: Para) => x.text).join("\n\n"), used);
      if (!c.ok) return { section: asWritten(m, date, notes.filter((n) => !lastLeft.includes(n.id)), c.why === "ceiling" ? "ceiling" : "down"), leftOut: lastLeft.map((id) => ({ noteId: id, why: "logistics" })) };
      if (c.found.length) problems.push(`These statements are not in the notes: ${c.found.join("; ")}.`);
    }
    if (!problems.length) {
      const photos = m.photos.filter((x) => x.dayDate === date);
      const ids = paras.length ? [...new Set(paras.flatMap((x: Para) => (x.noteIds.length ? x.noteIds : notes.filter((n) => !left.includes(n.id)).map((n) => n.id))))] : [];
      // (Batch 260: his sentences in order of what to keep, after the check and before the day is saved as done)
      const [section] = await orderSentences([{ ...sk, state: "done", blocks: dayBlocks(paras, det.runs, photos), noteIds: ids as string[] }], m.person, "facts", used);
      return { section, leftOut: lastLeft.map((id: string) => ({ noteId: id, why: "logistics" as const })) };
    }
    problemListener?.(attempt ? `${label} rewrite` : label, problems);
    console.log(`[trip-summary] ${label}: ${attempt ? "fell back to the notes as written" : "one rewrite"} (${problems.length} problem${problems.length === 1 ? "" : "s"})`);
    if (attempt) break;
    messages.push({ role: "assistant", content: a.content }, { role: "user", content: [{ type: "tool_result", tool_use_id: a.toolId, content: `Not accepted. ${problems.join(" ")} Write the day again by every rule above, without these.` }] });
  }
  return { section: asWritten(m, date, notes.filter((n) => !lastLeft.includes(n.id)), "check"), leftOut: lastLeft.map((id) => ({ noteId: id, why: "logistics" })) };
}

// ── The whole span in one call (spanWriter) ───────────────────────────────────────────────────────────────────────

const monthDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
/** "From Dec 16, 18 and 21" (the month once while it stays the same) */
export function fromWords(days: string[]): string | null {
  const ds = [...new Set(days)].sort();
  if (!ds.length) return null;
  const parts = ds.map((d, i) => (i && d.slice(5, 7) === ds[i - 1].slice(5, 7) ? String(Number(d.slice(8))) : monthDay(d)));
  return `From ${parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`}`;
}

/** Earlier writing, as words for the model and as paragraphs for the stub */
function earlierOf(sections: Section[]) {
  return sections.filter((s) => s.blocks.some((b) => b.type === "words")).map((s) => ({
    day: s.day, heading: s.heading,
    paras: s.blocks.filter((b): b is WordsBlock => b.type === "words").map((b) => ({ text: b.runs.map((r) => r.t).join(""), noteIds: b.noteIds, from: b.from, to: b.to })),
  }));
}

export type SpanResult = { ok: true; sections: Section[]; leftOut: LeftOut[] } | { ok: false; why: "couldnt" | "ceiling" | "down" };

/** Themes, their own description, or an asked change: the whole span in one call, checked, one rewrite, or nothing */
export async function writeSpan(m: Material, o: { kind: Kind; ownWords: string | null; everything: boolean; ask?: string | null; earlier?: Section[] }, used: Used): Promise<SpanResult> {
  const notes = m.notes.filter((n) => o.everything || n.source !== "scout-answer");
  if (!notes.length) return { ok: false, why: "couldnt" };
  const byId = new Map(notes.map((n) => [n.id, n]));
  const daysWith = m.days.filter((d) => notes.some((n) => n.day === d));
  const shorter = !!o.ask && /\b(short|shorter|brief|briefer|trim|tighter|less|cut)\b/i.test(o.ask);
  const extra = o.ask
    ? `Here is the earlier writing, and what they asked: «${o.ask}». Make that change inside every rule
above. Keep the same sections in the same order unless what they asked calls for another form.${shorter ? `
Shorter means fewer of their words: keep the sentences that matter most and leave the others out.` : ""}
${formRule("ask for", firstName(m.person))}`
    : o.kind === "facts" ? "Each day in order, in its own section, its day given." : KIND_RULE[o.kind](o.ownWords || "", firstName(m.person));
  const themesOnly = o.kind === "themes" && !o.ask;
  const system = spanSystem(m.person, o.everything, extra, themesOnly);
  const earlierLength = o.earlier ? earlierOf(o.earlier).flatMap((s) => s.paras.map((p) => p.text)).join(" ").length : 0;
  const material = daysWith.map((d) => `${headingOf(d, m.plan.get(d))} (${d})${beforeLine(m.plan.get(d), o.everything)}\nThe day's plan:\n${planLines(m.plan.get(d))}\nThe notes:\n${notes.filter((n) => n.day === d).map(noteLine).join("\n\n")}`).join("\n\n---\n\n");
  const earlier = o.earlier ? earlierOf(o.earlier) : [];
  const earlierText = earlier.length ? `\n\n---\n\nThe earlier writing:\n\n${earlier.map((s) => `## ${s.day ? `${s.day} ` : ""}${s.heading}\n${s.paras.map((p) => `${p.text} [notes: ${p.noteIds.join(", ")}]`).join("\n\n")}`).join("\n\n")}` : "";
  const messages: any[] = [{ role: "user", content: `${material}${earlierText}` }];
  const label = o.ask ? "change" : o.kind;
  const allowed = allowedFor(m, daysWith, [o.ownWords || "", o.ask || ""]);
  for (let attempt = 0; attempt < 2; attempt++) {
    const a = await callTool({ label: attempt ? `${label} rewrite` : label, system, messages, tool: SPAN_TOOL, maxTokens: 16000, timeout: SPAN_TIMEOUT,
      stub: () => stubSpan({ kind: o.kind, days: daysWith.map((d) => ({ date: d, notes: notes.filter((n) => n.day === d).map((n) => ({ id: n.id, words: n.words })) })), everything: o.everything, ask: o.ask, earlier: o.ask ? earlier : undefined }) }, used);
    if (!a.ok) return { ok: false, why: a.why };
    const raw = (Array.isArray(a.input?.sections) ? a.input.sections : []).map((s: any) => {
      const day = YMD.test(String(s?.day || "")) && m.days.includes(String(s.day)) ? String(s.day) : null;
      // (themes are themes: a section given a day is read as a theme headed by its own words)
      return { day: themesOnly ? null : day, heading: String(s?.heading || "").trim().replace(/^#+\s*/, "") || (themesOnly && day ? headingOf(day, m.plan.get(day)) : ""),
        paras: (Array.isArray(asJson(s?.paragraphs)) ? asJson(s.paragraphs) : []).map(paraOf).filter((x: Para) => x.text).map((x: Para) => (themesOnly ? { ...x, from: null, to: null } : x)) };
    }).filter((s: any) => s.paras.length);
    const problems: string[] = [];
    if (!raw.length) problems.push("The answer has no words.");
    if (themesOnly && raw.length > 5) problems.push(`There are ${raw.length} sections. Write two to five themes, one section each, and no section for a day.`);
    if (shorter && earlierLength) {
      const now = raw.flatMap((s: any) => s.paras.map((p: Para) => p.text)).join(" ").length;
      if (now >= earlierLength * 0.85) problems.push(`It is not shorter: ${now} characters against ${earlierLength} before. Leave sentences out until it is clearly shorter.`);
    }
    if (o.everything) {
      const cited = new Set<string>(raw.flatMap((s: any) => s.paras.flatMap((p: Para) => p.noteIds)));
      const missing = notes.filter((n) => !cited.has(n.id)).map((n) => n.id);
      if (missing.length) problems.push(`Every note must be written in, logistics too, with their numbers. These notes are in no paragraph: ${missing.join(", ")}.`);
    }
    const runsBy: WordsBlock["runs"][][] = [];
    for (const s of raw) {
      const det = checkParas(s.paras, { notes: new Map(notes.map((n) => [n.id, n.words])), allowed, facts: false });
      problems.push(...det.problems);
      runsBy.push(det.runs);
    }
    if (!problems.length) {
      const piece = raw.map((s: any) => `${s.heading ? `${s.heading}\n` : ""}${s.paras.map((p: Para) => p.text).join("\n\n")}`).join("\n\n");
      const citedIds = new Set<string>(raw.flatMap((s: any) => s.paras.flatMap((p: Para) => p.noteIds)));
      const c = await checkPass(label, citedIds.size ? notes.filter((n) => citedIds.has(n.id)) : notes, piece, used, o.ask || (o.kind === "own" ? o.ownWords : null), firstName(m.person));
      if (!c.ok) return { ok: false, why: c.why };
      if (c.found.length) problems.push(`These statements are not in the notes: ${c.found.join("; ")}.`);
    }
    if (!problems.length) {
      const cited = new Set<string>(raw.flatMap((s: any) => s.paras.flatMap((p: Para) => p.noteIds)));
      const left: string[] = o.everything ? [] : (Array.isArray(a.input?.left_out) ? a.input.left_out.map(String) : []).filter((id: string) => byId.has(id) && !cited.has(id));
      // (Batch 260: one call orders the sentences of every section, after the check and before saving)
      const sections = await orderSentences(spanSections(m, raw, runsBy, byId, o), m.person, o.ask ? "change" : o.kind, used);
      return { ok: true, sections, leftOut: left.map((id) => ({ noteId: id, why: "logistics" as const })) };
    }
    problemListener?.(attempt ? `${label} rewrite` : label, problems);
    console.log(`[trip-summary] ${label}: ${attempt ? "not saved" : "one rewrite"} (${problems.length} problem${problems.length === 1 ? "" : "s"})`);
    if (attempt) break;
    messages.push({ role: "assistant", content: a.content }, { role: "user", content: [{ type: "tool_result", tool_use_id: a.toolId, content: `Not accepted. ${problems.join(" ")} Write it again by every rule above, without these.` }] });
  }
  return { ok: false, why: "couldnt" };
}

/** The model's sections as a summary's: a day's heading and plan built here, a theme's "From …" from its notes, the
 *  photos placed; a facts change keeps the days that had only photos */
function spanSections(m: Material, raw: { day: string | null; heading: string; paras: Para[] }[], runsBy: WordsBlock["runs"][][], notes: Map<string, Note>, o: { kind: Kind; earlier?: Section[] }): Section[] {
  const out: Section[] = [];
  const dayPhotos = new Set<string>();
  const themes: { at: number; paras: Para[]; runs: WordsBlock["runs"][] }[] = [];
  let t = 0;
  raw.forEach((s, i) => {
    const ids = [...new Set(s.paras.flatMap((p) => (p.noteIds.length ? p.noteIds : [])))].filter((id) => notes.has(id));
    if (s.day) {
      const photos = m.photos.filter((x) => x.dayDate === s.day);
      photos.forEach((x) => dayPhotos.add(x.id));
      const pl = m.plan.get(s.day);
      out.push({ key: s.day, day: s.day, heading: headingOf(s.day, pl), from: null, planned: plannedWords(pl?.lines || []), state: "done", blocks: dayBlocks(s.paras, runsBy[i], photos), noteIds: ids });
    } else {
      out.push({ key: `t${++t}`, day: null, heading: s.heading, from: fromWords(ids.map((id) => notes.get(id)!.day)), planned: null, state: "done", blocks: [], noteIds: ids });
      themes.push({ at: out.length - 1, paras: s.paras, runs: runsBy[i] });
    }
  });
  // (a facts change: the days that had only photos stay, in their place by date)
  if (o.kind === "facts" && o.earlier) {
    for (const s of o.earlier) if (s.day && s.state === "noNotes" && !out.some((x) => x.day === s.day)) { out.push(s); s.blocks.forEach((b) => b.type === "photos" && b.ids.forEach((id) => dayPhotos.add(id))); }
    out.sort((a, b) => (a.day && b.day ? a.day.localeCompare(b.day) : 0));
  }
  // (a theme's photos: each after the last paragraph, in the first theme, whose notes are of the photo's own day; fix O,
  // Dec 30 2026: the Dec 17 temple photos sat under a Dec 21 paragraph)
  const rest = m.photos.filter((x) => !dayPhotos.has(x.id));
  const placed = placeSpan(themes.map((x) => ({ paras: x.paras.map((p) => ({ noteIds: p.noteIds })) })), rest, new Map([...notes.values()].map((n) => [n.id, n.day])));
  themes.forEach((x, i) => {
    out[x.at].blocks = x.paras.flatMap((p, k): Block[] => [
      { type: "words", runs: x.runs[k], noteIds: p.noteIds, from: null, to: null },
      ...photosBlock(placed.after[i][k]),
    ]);
  });
  if (placed.more.length) out.push({ key: "more", day: null, heading: "More photos from these days", from: null, planned: null, state: "done", blocks: [{ type: "photos", ids: placed.more }], noteIds: [] });
  return out.filter(shows);
}

// ── His sentences in order of what to keep (Batch 260, plan batch-260-notes.md section 2.2) ──────────────────────────
// One small call per writing: Scout orders the numbers of his sentences and writes no words. The page always prints them
// in their own order; a shorter length shows fewer of them (length.ts). A call refused by the ceiling, slow or down
// leaves plain order, and never delays or fails a writing beyond its timeout.

const ORDER_TIMEOUT = 20_000, EDIT_ORDER_TIMEOUT = 8_000;
const ORDER_TOOL = { name: "order_sentences", description: "Each section's sentences, by number, in order of what to keep.", input_schema: { type: "object", properties: {
  sections: { type: "array", items: { type: "object", properties: {
    key: { type: "string", description: "The section's key, exactly as given." },
    order: { type: "array", items: { type: "integer" }, description: "Every sentence's number once, the one to keep longest first; none that is in always." },
    always: { type: "array", items: { type: "integer" }, description: "In a letter only: the greeting and the signature." },
    needs: { type: "array", items: { type: "object", properties: { s: { type: "integer", description: "The sentence." }, on: { type: "integer", description: "The sentence it needs." } }, required: ["s", "on"] } },
  }, required: ["key", "order"] } },
}, required: ["sections"] } };

// (Fable's words, kept as written; {person} filled in)
export const orderSystem = (person: string) => `You are putting the sentences of ${person}'s trip summary in order of what to keep, so it can be read at any
length. At the shortest, the reader sees only the first sentence in your order for each section. Then the first
two, and so on. The sentences are always printed in their original order on the page. You write no words. You only
order the numbers.

For each section:
1. First: the one sentence that holds this day for ${person}. What they would say if a friend asked "what happened
   that day?" Something that happened, was seen, was said or was felt. Never a sentence about getting somewhere, a
   time or a price, unless the section has nothing else. It must read alone: no "he", "she", "it", "they", "that"
   or "then" pointing at another sentence, and it is a whole thought, never a two-word fragment when a fuller
   sentence is there. When the day's best moment is a story told over several sentences, choose the sentence where
   the thing happens, never the one that only sets it up. Never a quotation unless the same sentence says who spoke.
2. Next: what a friend would most want to hear. People and what they said or did. What surprised ${person}. Food
   when they wrote about it with feeling.
3. Last: travel between places, times, prices, small details.
4. When a sentence only makes sense beside another one, or would be unfair to what was said without it (an answer,
   a "but", the second half of a quotation, "he" for a person named in another sentence), list it in needs:
   s is the sentence, on is the sentence it needs. A sentence that begins with And, But, So or Then, a fragment with
   no verb, and a quotation whose speaker is named in another sentence each need the sentence they follow from.
5. In a letter, the greeting and the signature go in always, and not in order.
Give every other sentence exactly once in order.`;

/** A section Scout has not ordered that has two sentences or more */
export const needsOrder = (s: Section) => s.ordered !== "scout" && sentencesOf(s).length >= 2;
/** The words a section holds, to tell that a version's section is still the one that was ordered */
const wordsOf = (s: Section) => s.blocks.filter((b): b is WordsBlock => b.type === "words").map(blockText).join("\n\n");

/** For the paid exam only: each section's answer as the model gave it, before it is made safe (made-up notes) */
let orderListener: ((key: string, answer: unknown, sentences: string[]) => void) | null = null;
export const onOrderAnswer = (fn: ((key: string, answer: unknown, sentences: string[]) => void) | null) => { orderListener = fn; };

/**
 * Sections with their sentences ranked: one call over every section of two sentences or more (a section of one makes
 * no call). Input: each section's key and heading, then its sentences numbered from 1 in page order, a blank line
 * between paragraphs. The answer is made safe by applyOrder; a section it misses, or a call that fails, gets plain order.
 */
export async function orderSentences(sections: Section[], person: string, kind: string, used: Used, timeout = ORDER_TIMEOUT): Promise<Section[]> {
  const fresh = sections.map((s) => (s.blocks.some((b) => b.type === "words") ? plainOrder(s) : s));
  const ask = fresh.filter((s) => sentencesOf(s).length >= 2);
  if (!ask.length) return fresh;
  const lists = new Map(ask.map((s) => [s.key, sentencesOf(s)]));
  const user = ask.map((s) => {
    const list = lists.get(s.key)!;
    return `Section ${s.key}${s.heading ? `: ${s.heading}` : ""}\n${list.map((x, k) => `${k && x.i === 0 ? "\n" : ""}${k + 1}. ${x.text.replace(/\s+/g, " ").trim()}`).join("\n")}`;
  }).join("\n\n---\n\n");
  const a = await callTool({ label: `order ${kind}`, system: orderSystem(person), messages: [{ role: "user", content: user }], tool: ORDER_TOOL, maxTokens: 2000, timeout,
    stub: () => stubOrder(ask.map((s) => ({ key: s.key, sentences: lists.get(s.key)!.map((x) => x.text) }))) }, used);
  if (!a.ok) return fresh;
  const answers: any[] = Array.isArray(a.input?.sections) ? a.input.sections : [];
  return fresh.map((s) => {
    const list = lists.get(s.key);
    if (!list) return s;
    const ans = answers.find((x) => String(x?.key ?? "") === s.key) ?? null;
    orderListener?.(s.key, ans, list.map((x) => x.text));
    const ranks = ans ? applyOrder(list.length, { order: asJson(ans.order), always: asJson(ans.always), needs: asJson(ans.needs) }) : null;
    return ranks ? withRanks(s, ranks, "scout") : s;
  });
}

/** Versions whose order was asked for in this process: one try a version (plan 2.2) */
const orderTried = new Set<string>();
const ordering = new Map<string, Promise<void>>();
/** For tests: the background ordering of a version, finished */
export const orderSettled = (versionId: string) => ordering.get(versionId) || Promise.resolve();

/** A done version opened with a section Scout has not ordered: the read answers at once in plain order, and this asks
 *  once in the background and saves Scout's order into that version's sections (only where the words are unchanged) */
export function orderLater(versionId: string, sections: Section[], person: string, kind: string): void {
  if (orderTried.has(versionId) || running.has(versionId)) return;
  const want = sections.filter(needsOrder);
  if (!want.length) return;
  orderTried.add(versionId);
  const job = (async () => {
    const used: Used = { calls: 0, in: 0, out: 0, ms: 0 };
    const done = (await orderSentences(want, person, kind, used)).filter((x) => x.ordered === "scout");
    if (!done.length) return;
    await serial(versionId, async () => {
      const v = await prisma.tripSummaryVersion.findUnique({ where: { id: versionId }, select: { sections: true, status: true } });
      if (!v || v.status !== "done") return;
      let changed = false;
      const now = (v.sections as Section[]).map((x) => {
        const o = done.find((y) => y.key === x.key);
        if (!o || wordsOf(o) !== wordsOf(x)) return x;
        changed = true;
        return { ...x, ordered: "scout" as const, blocks: x.blocks.map((b, i) => (b.type === "words" && o.blocks[i]?.type === "words" ? { ...b, sents: (o.blocks[i] as WordsBlock).sents } : b)) };
      });
      if (changed) await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { sections: now as any } });
    });
  })().catch((e) => { console.warn("[trip-summary] order:", e?.message || e); }).finally(() => ordering.delete(versionId));
  ordering.set(versionId, job);
}

// ── Versions ──────────────────────────────────────────────────────────────────────────────────────────────────────

/** One change to a version's row at a time (four days finishing at once each save their own) */
const chains = new Map<string, Promise<unknown>>();
function serial<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const p = (chains.get(key) || Promise.resolve()).then(fn, fn);
  chains.set(key, p.catch(() => undefined));
  return p;
}
/** The writings running in this process, by version id */
const running = new Map<string, Promise<void>>();
export const settled = (versionId: string) => running.get(versionId) || Promise.resolve();

const stampsOf = (m: Material): (NoteStamp & { d: string })[] => m.notes.map((n) => ({ id: n.id, h: n.h, d: n.day }));
const photoStamps = (m: Material) => m.photos.map((p) => ({ id: p.id, d: p.dayDate }));
const scoutLeft = (m: Material, everything: boolean): LeftOut[] => (everything ? [] : m.notes.filter((n) => n.source === "scout-answer").map((n) => ({ noteId: n.id, why: "scout" as const })));
/** A facts writing is shown day by day as it goes; every other writing is one call, shown when it is done */
export const byDays = (kind: string, how: string) => kind === "facts" && (how === "first" || how === "new-notes" || how === "everything");

type SummaryRow = { id: string; tripId: string; travelerId: string; kind: string; ownWords: string | null; spanKind: string; spanCity: string | null; spanFrom: string; spanTo: string; everything: boolean };
const spanOf = (s: SummaryRow): Span => ({ spanKind: s.spanKind as SpanKind, spanCity: s.spanCity, spanFrom: s.spanFrom, spanTo: s.spanTo });

async function newVersion(s: SummaryRow, data: { how: How; ask?: string | null; sections: Section[]; leftOut: LeftOut[]; m: Material; status?: VersionStatus; stamps?: { noteIds: unknown; photoIds: unknown } }) {
  return serial(`summary:${s.id}`, async () => {
    const last = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: s.id }, orderBy: { number: "desc" }, select: { number: true } });
    return prisma.tripSummaryVersion.create({ data: { summaryId: s.id, number: (last?.number || 0) + 1, status: data.status || "writing", how: data.how, ask: data.ask ?? null,
      sections: data.sections as any, leftOut: data.leftOut as any,
      noteIds: (data.stamps?.noteIds ?? stampsOf(data.m)) as any, photoIds: (data.stamps?.photoIds ?? photoStamps(data.m)) as any } });
  });
}
export type Base = { sections: Section[]; leftOut: LeftOut[]; noteIds: (NoteStamp & { d?: string })[]; photoIds: { id: string; d?: string }[] };

/** Days written into a version already holding every day's skeleton: four at a time, each saved as it finishes */
function runDays(versionId: string, m: Material, days: string[], everything: boolean): Promise<void> {
  const job = (async () => {
    const used: Used = { calls: 0, in: 0, out: 0, ms: 0 };
    const queue = [...days];
    const worker = async () => {
      for (let d = queue.shift(); d; d = queue.shift()) {
        const r = await writeDay(m, d, everything, used).catch((e) => { console.warn("[trip-summary] day", d, e?.message || e); return null; });
        const section = r?.section || asWritten(m, d, m.notes.filter((n) => n.day === d && (everything || n.source !== "scout-answer")), "down");
        await serial(versionId, async () => {
          const v = await prisma.tripSummaryVersion.findUnique({ where: { id: versionId }, select: { sections: true, leftOut: true } });
          if (!v) return;
          const sections = (v.sections as Section[]).map((x) => (x.key === section.key ? section : x)).filter(shows);
          const leftOut = [...(v.leftOut as LeftOut[]), ...(r?.leftOut || [])].filter((x, i, a) => a.findIndex((y) => y.noteId === x.noteId) === i);
          await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { sections: sections as any, leftOut: leftOut as any } });
        });
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, days.length || 1) }, worker));
    await serial(versionId, async () => {
      const v = await prisma.tripSummaryVersion.findUnique({ where: { id: versionId }, select: { sections: true } });
      if (!v) return;
      // (a day whose notes were all left out and that has no photos says nothing: it leaves the summary)
      const sections = (v.sections as Section[]).filter(shows);
      await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { sections: sections as any, status: "done" } });
    });
    if (used.calls) console.log(`[trip-summary] days written: calls=${used.calls} input=${used.in} output=${used.out} seconds=${Math.round(used.ms / 1000)}`);
  })().finally(() => running.delete(versionId));
  running.set(versionId, job);
  return job;
}

/** One call over the span into a version already made; done, or the reason it could not be */
function runSpan(versionId: string, m: Material, o: { kind: Kind; ownWords: string | null; everything: boolean; ask?: string | null; earlier?: Section[]; earlierLeft?: LeftOut[] }): Promise<void> {
  const job = (async () => {
    const used: Used = { calls: 0, in: 0, out: 0, ms: 0 };
    const r = await writeSpan(m, o, used).catch((e): SpanResult => { console.warn("[trip-summary] span", e?.message || e); return { ok: false, why: "down" }; });
    // (an asked change keeps out what the writing it changes left out, unless the change brought it in)
    const cited = r.ok ? new Set(r.sections.flatMap((x) => x.noteIds)) : new Set<string>();
    const kept = r.ok && !o.everything ? (o.earlierLeft || []).filter((l) => l.why === "logistics" && !cited.has(l.noteId) && m.notes.some((n) => n.id === l.noteId)) : [];
    await serial(versionId, () => prisma.tripSummaryVersion.update({ where: { id: versionId }, data: r.ok
      ? { status: "done", sections: r.sections as any, leftOut: [...scoutLeft(m, o.everything), ...kept, ...r.leftOut].filter((x, i, a) => a.findIndex((y) => y.noteId === x.noteId) === i) as any }
      : { status: r.why } }));
    if (used.calls) console.log(`[trip-summary] span written: calls=${used.calls} input=${used.in} output=${used.out} seconds=${Math.round(used.ms / 1000)}`);
  })().finally(() => running.delete(versionId));
  running.set(versionId, job);
  return job;
}

/** Start a writing of `how` from `base` (the version it starts from, when there is one). Returns the new version's id. */
export async function startWriting(s: SummaryRow, how: How, opts: { ask?: string | null; base?: Base | null } = {}): Promise<string> {
  const m = inSpan(await loadAll(s.tripId, s.travelerId), spanOf(s));
  const everything = s.everything;
  if (byDays(s.kind, how)) {
    // (Write them in / with these in: only the days whose notes or photos changed are written again; the rest copied)
    const changed = new Set<string>();
    if (opts.base && how !== "first") {
      const was = new Map(opts.base.noteIds.map((n) => [n.id, n]));
      for (const n of m.notes) { const w = was.get(n.id); if (!w || w.h !== n.h) changed.add(n.day); }
      const nowIds = new Set(m.notes.map((n) => n.id));
      for (const w of opts.base.noteIds) if (!nowIds.has(w.id) && w.d) changed.add(w.d);
      const wasPhotos = new Set(opts.base.photoIds.map((p) => p.id));
      for (const p of m.photos) if (!wasPhotos.has(p.id)) changed.add(p.dayDate);
      const nowPhotos = new Set(m.photos.map((p) => p.id));
      for (const p of opts.base.photoIds) if (!nowPhotos.has(p.id) && p.d) changed.add(p.d);
      if (how === "everything") for (const n of m.notes) changed.add(n.day);
    }
    const sections: Section[] = [];
    const write: string[] = [];
    for (const d of m.days) {
      const kept = opts.base && how !== "first" && !changed.has(d) ? opts.base.sections.find((x) => x.day === d && x.state !== "writing") : null;
      if (kept) { if (shows(kept)) sections.push(kept); continue; }
      const sk = daySkeleton(m, d, everything);
      if (!sk) continue;
      sections.push(sk);
      if (sk.state === "writing") write.push(d);
    }
    const keptLeft = opts.base && how === "new-notes" ? opts.base.leftOut : [];
    const leftOut = [...scoutLeft(m, everything), ...keptLeft.filter((l) => l.why === "logistics" && sections.some((x) => x.state !== "writing" && x.day && m.notes.some((n) => n.id === l.noteId && n.day === x.day)))]
      .filter((x, i, a) => a.findIndex((y) => y.noteId === x.noteId) === i);
    const v = await newVersion(s, { how, ask: opts.ask, sections, leftOut, m, status: write.length ? "writing" : "done" });
    if (write.length) void runDays(v.id, m, write, everything);
    return v.id;
  }
  const v = await newVersion(s, { how, ask: opts.ask, sections: [], leftOut: [], m });
  void runSpan(v.id, m, { kind: s.kind as Kind, ownWords: s.ownWords, everything, ask: opts.ask, earlier: how === "asked" ? opts.base?.sections : undefined, earlierLeft: how === "asked" ? opts.base?.leftOut : undefined });
  return v.id;
}

/** "Write the rest": a stopped writing finished in the same version */
export async function finishWriting(s: SummaryRow, versionId: string): Promise<void> {
  if (running.has(versionId)) return;
  const v = await prisma.tripSummaryVersion.findUnique({ where: { id: versionId } });
  if (!v || v.status !== "writing") return;
  const m = inSpan(await loadAll(s.tripId, s.travelerId), spanOf(s));
  await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { updatedAt: new Date() } });
  if (byDays(s.kind, v.how)) {
    const sections = v.sections as Section[];
    void runDays(v.id, m, sections.filter((x) => x.state === "writing" && x.day).map((x) => x.day!), s.everything);
    return;
  }
  let base: Section[] | undefined, baseLeft: LeftOut[] | undefined;
  if (v.how === "asked") {
    const prev = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: s.id, number: { lt: v.number }, status: { in: ["done", "writing"] } }, orderBy: { number: "desc" } });
    base = prev ? (prev.sections as Section[]) : undefined;
    baseLeft = prev ? (prev.leftOut as LeftOut[]) : undefined;
  }
  void runSpan(v.id, m, { kind: s.kind as Kind, ownWords: s.ownWords, everything: s.everything, ask: v.ask, earlier: base, earlierLeft: baseLeft });
}

/** Edit: a new version whose one section's words are theirs, paragraphs kept apart by a blank line */
export async function editSection(s: SummaryRow, base: Base, key: string, text: string): Promise<string | null> {
  const at = base.sections.findIndex((x) => x.key === key);
  if (at < 0) return null;
  const old = base.sections[at];
  const paras = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const oldWords = old.blocks.filter((b): b is WordsBlock => b.type === "words");
  const photoIds = old.blocks.flatMap((b) => (b.type === "photos" ? b.ids : []));
  const m = inSpan(await loadAll(s.tripId, s.travelerId), spanOf(s));
  const photos = m.photos.filter((p) => photoIds.includes(p.id));
  // (the same number of paragraphs: each keeps its part of the day, so the photos stay beside it; otherwise after the words)
  const same = paras.length === oldWords.length;
  const ps: Para[] = paras.map((t, i) => ({ text: t, noteIds: same ? oldWords[i].noteIds : old.noteIds, from: same ? oldWords[i].from : null, to: same ? oldWords[i].to : null }));
  // (a theme with the same number of paragraphs keeps each photo after the paragraph it was after: its own day's)
  let k = 0;
  const inPlace = (): Block[] => old.blocks.map((b): Block => (b.type === "words" ? { type: "words", runs: [{ t: ps[k].text, his: true }], noteIds: ps[k].noteIds, from: ps[k].from, to: ps[k++].to, edited: true } : b));
  const blocks = old.day && same
    ? dayBlocks(ps, ps.map((p) => [{ t: p.text, his: true }]), photos, true)
    : same ? inPlace()
    : [...ps.map((p): Block => ({ type: "words", runs: [{ t: p.text, his: true }], noteIds: p.noteIds, from: p.from, to: p.to, edited: true })), ...photosBlock(byClock(m, photoIds))];
  const sections = base.sections.map((x, i) => (i === at ? { ...x, state: "done" as const, why: undefined, blocks } : x));
  // (Batch 260: the edited section's sentences ordered again, the others keep theirs; a short wait here, then plain order)
  [sections[at]] = await orderSentences([sections[at]], m.person, s.kind, { calls: 0, in: 0, out: 0, ms: 0 }, EDIT_ORDER_TIMEOUT);
  // (it read nothing new: what has changed since is counted from the version it was edited from)
  const v = await newVersion(s, { how: "edited", ask: key, sections, leftOut: base.leftOut, m, status: "done", stamps: { noteIds: base.noteIds, photoIds: base.photoIds } });
  return v.id;
}

export { markHis };
