/**
 * Telling one stretch (Batch 264, plan sections 2.4 and 2.14 c; the sample tool b264-story3.mts is the reference): a
 * function of its sources that returns the told blocks, the short telling and a report, with NO database write inside
 * it (the paid exam runs it dry). The caller does the counting; `onStep` is called before and after every call (the app
 * touches the version's updatedAt there, so a telling in progress never reads stopped).
 *  0. (once a run, in runs.ts, not here: THE TRIP PLAN, tripPlan.ts, Batch 265.) Its words come as `deps.tripPlan` and
 *     stand after the job in the WRITE and in the EDIT, as THE PLAN OF THE WHOLE TRIP: after the cached sources, so the
 *     prefix every call of the stretch shares is unchanged. A run with no trip plan tells the stretch without it.
 *  1. WRITE (plain, or lively: the same job with sample2.md 4.4 added) → tell_story: sentences with levels 3 to 5 and
 *     their sources, K for Scout's own knowledge. No usable answer (no tool call, a max_tokens or refusal stop, blocks
 *     that are not a list with a paragraph): one more try, then "couldnt".
 *  1b. EDIT → tell_story: a fresh reading of the draft as its editor, every sentence and every join held to the job's
 *     "How it sounds" (Ken, Jan 1 2027). No usable edit, or one that lost a day or a fifth of the photos: the draft
 *     stands. It comes before every check, so what is shown was checked as it reads.
 *  2. The code checks, and the CHECK → report_problems, each problem marked sure or not.
 *  3. Nothing found: done. Else REWRITE 1: the WRITE conversation goes on (its answer, then a tool_result holding every
 *     problem, each marked sure or not), then the code checks and the CHECK again. Still something: REWRITE 2 the same
 *     way, then the last CHECK. At most seven calls for the story.
 *  4. The cut (cut.ts cutStory) of what the last CHECK is still sure of. A telling is shown only after its last CHECK:
 *     when no CHECK answers, the stretch is "couldnt".
 *  4b. THE MEND (Batch 265): a sentence the cut took out can leave the next one in its day opening on "He" with nobody
 *     named (cut.ts mendCandidates). When there is one, ONE call on the same cached prefix (mendAsk) gives each such
 *     sentence back with the name in place of the pronoun; code takes a mended sentence only when the pronoun alone
 *     gave way to a name (cut.ts readMends), before the short telling reads the story. A mend that fails, is cut off or
 *     comes back unusable never stops a telling, and is logged by kind only.
 *  5. SHORT → tell_story (levels 1 and 2, from the checked story's sentences), then the SHORT CHECK. Something found:
 *     one more SHORT (the same conversation, the problems in a tool_result) and its SHORT CHECK. Then the short's cut
 *     (cutShort) on the last short telling whose check answered. No usable short telling: each day's line comes from
 *     the story by code. The story is never held back for it.
 * At most twelve calls a stretch: seven for the story, one for the mend, four for the short telling; every one shares the
 * cached sources, system prompt and tools.
 */
import { codeChecks, shortChecks, byKind, sentsOf, fromOf, isBg, type CheckContext } from "./checks.js";
import { cutStory, cutShort, mendCandidates, readMends, type CutBlock } from "./cut.js";
import { writeAsk, editAsk, checkAsk, shortAsk, mendAsk, shortCheckAsk, rewriteAsk, reshortAsk, problemLine, CHECK_KINDS,
  checkDayLine, photosLine, checkSentLine, storyDayLine, storySentLine, shortDayLine } from "./prompts.js";
import { sharedPrefix, sourcesOf, type StretchInput } from "./sources.js";
import { WRITE_TOKENS, CHECK_TOKENS, SHORT_TOKENS, MEND_TOKENS, type Caller, type CallResult, type Measure } from "./call.js";
import { stubStory, stubProblems, stubShort, stubShortProblems, stubMend } from "../stub.js";
import { KNOWLEDGE, KNOWLEDGE_AUDIT, type StoryBlock, type Told, type CouldntWhy, type ModelBlock, type Problem, type Sent } from "./types.js";

export const MAX_CALLS = 12;
export const STORY_CALLS = 7;
export type Voice = "plain" | "lively";

export type TellReport = {
  key: string; voice: Voice; calls: number; seconds: number; measures: Measure[];
  edited: boolean;                                                                   // the EDIT's story was taken
  tripPlan: boolean;                                                                 // the WRITE and the EDIT read the trip plan (never its words)
  checks: { round: number; kinds: string; blocks: number[]; notSure: number }[];   // each CHECK's list, by kind and block (no words)
  code: string[];                                                                    // each round's code checks, by kind
  cut: number; raised: number; promoted: number; notSure: number; cutLog: string[];
  mended: number;                                                                    // sentences the mend named (never their words)
  short: { calls: number; checks: string[]; code: string[]; fallback: boolean; removed: number; replaced: number; added: number; log: string[] };
};
/** `plan` is Scout's own plan for the stretch, made before the first writing; it holds the trip's words, so it is never logged */
export type TellResult = { ok: true; blocks: StoryBlock[]; short: StoryBlock[]; told: Told; report: TellReport; plan?: unknown } | { ok: false; why: CouldntWhy; report: TellReport };

const asJson = (v: any) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } };

/** The context the code checks and the cut read */
export const contextOf = (x: StretchInput): CheckContext => ({
  ids: new Set([...x.notes, ...x.lines, ...x.tourDays, ...x.sheetDays, ...x.photos].map((p) => p.sid)),
  photos: x.photos.map((p) => ({ sid: p.sid, day: p.day, takenAt: p.takenAt })),
  noteWords: x.notes.map((n) => ({ sid: n.sid, words: n.words, day: n.day, label: n.label })),
  days: x.days.map((d) => d.date),
  mustDays: x.mustDays,
  names: [x.person, ...(x.people || [])],
});

/** The story as the CHECK reads it: one sentence per line, with its level and sources */
export const numbered = (blocks: ModelBlock[]) => blocks.map((b, i) => (b?.type === "day" ? checkDayLine(i + 1, String(b.date), typeof b.photo === "string" ? b.photo : null)
  : b?.type === "photos" ? photosLine(i + 1, Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : [])
  : sentsOf(b).map((s, k) => checkSentLine(i + 1, k + 1, s.lv, fromOf(s), String(s.t ?? ""))).join("\n"))).join("\n");
/** The level 3 sentences alone, as "The story" shows them, with the numbers `numbered` gives them: what the CHECK
 *  reads to find a sentence that leans on one a shorter length hides */
export const aloneLines = (blocks: ModelBlock[]) => blocks.map((b, i) => (b?.type === "day" ? `day ${String(b.date)}`
  : b?.type === "photos" ? ""
  : sentsOf(b).map((s, k) => (Number(s.lv) === 3 ? `[${i + 1}.${k + 1}] ${String(s.t ?? "")}` : "")).filter(Boolean).join("\n"))).filter(Boolean).join("\n");
/** The checked story as the SHORT reads it: a background sentence marked */
export const storyLines = (blocks: CutBlock[]) => blocks.map((b, i) => (b.type === "day" ? storyDayLine(i + 1, b.date, b.photo || null)
  : b.type === "photos" ? photosLine(i + 1, b.ids)
  : b.sents.map((s, k) => storySentLine(i + 1, k + 1, isBg(s), s.t)).join("\n"))).join("\n");
/** The short telling as the SHORT CHECK reads it */
export const shortLines = (blocks: ModelBlock[]) => blocks.map((b, i) => (b?.type === "day" ? shortDayLine(i + 1, String(b.date))
  : sentsOf(b).map((s, k) => checkSentLine(i + 1, k + 1, s.lv, fromOf(s), String(s.t ?? ""))).join("\n"))).join("\n");

/** A usable telling from an answer, and the answer as it is echoed back for a REWRITE (thinking kept as it came, words
 *  that are not empty, and only the tool call that was read, so a rewrite answers every call it repeats) */
export function readStory(r: CallResult): { blocks: ModelBlock[]; echo: any[]; toolId: string; plan?: unknown } | null {
  if (!r.ok || r.stop === "max_tokens" || r.stop === "refusal") return null;
  const calls = r.content.filter((c: any) => c?.type === "tool_use" && c.name === "tell_story");
  const use = calls.find((c: any) => { const b = asJson(c.input?.blocks); return Array.isArray(b) && b.some((x: any) => x?.type === "para" && sentsOf(x).length); });
  if (!use) return null;
  const echo = r.content.filter((c: any) => c?.type === "thinking" || c?.type === "redacted_thinking" || (c?.type === "text" && String(c.text || "").trim()) || c === use);
  const plan = asJson(use.input.plan);
  return { blocks: asJson(use.input.blocks), echo, toolId: use.id, ...(plan && typeof plan === "object" ? { plan } : {}) };
}

/** A CHECK's problems; null when it gave no usable answer */
export function readProblems(r: CallResult): Problem[] | null {
  if (!r.ok || r.stop === "max_tokens" || r.stop === "refusal") return null;
  const use = r.content.find((c: any) => c?.type === "tool_use" && c.name === "report_problems" && Array.isArray(asJson(c.input?.problems)));
  if (!use) return null;
  const int = (v: any) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : undefined);
  return (asJson(use.input.problems) as any[]).filter((p) => p && typeof p === "object").map((p) => ({
    block: int(p.block) ?? 0, ...(int(p.sentence) ? { sentence: int(p.sentence) } : {}),
    kind: (CHECK_KINDS as readonly string[]).includes(String(p.kind)) ? String(p.kind) : "no-source",
    words: typeof p.words === "string" ? p.words : "", why: typeof p.why === "string" ? p.why : "",
    ...(typeof p.on === "string" && p.on ? { on: p.on } : {}),
    ...(typeof p.sure === "boolean" ? { sure: p.sure } : {}),
    by: "check" as const,
  }));
}

/** An edit is taken only when it kept every day of the draft and at least four fifths of its photos */
export function editKeeps(draft: ModelBlock[], edited: ModelBlock[]): boolean {
  const days = (bs: ModelBlock[]) => bs.filter((b) => b?.type === "day").map((b) => String(b.date)).join(",");
  const photos = (bs: ModelBlock[]) => new Set(bs.flatMap((b) => (b?.type === "photos" && Array.isArray(b.ids) ? (b.ids as unknown[]).map(String) : []))).size;
  return days(draft) === days(edited) && photos(edited) >= photos(draft) * 0.8;
}

/** The story's blocks with the real ids: photos by their ids, sources as audit ids, background marked */
function realStory(x: StretchInput, blocks: CutBlock[]): StoryBlock[] {
  const audit = new Map<string, string>([
    ...x.notes.map((n) => [n.sid, `note:${n.id}`] as [string, string]), ...x.lines.map((l) => [l.sid, `line:${l.id}`] as [string, string]),
    ...x.tourDays.map((b) => [b.sid, `tour:${b.day}`] as [string, string]), ...x.sheetDays.map((s) => [s.sid, `sheet:${s.day}`] as [string, string]),
    ...x.photos.map((p) => [p.sid, `photo:${p.id}`] as [string, string]), [KNOWLEDGE, KNOWLEDGE_AUDIT],
  ]);
  const photoId = new Map(x.photos.map((p) => [p.sid, p.id]));
  const cityOf = new Map(x.days.map((d) => [d.date, d.city]));
  return blocks.map((b): StoryBlock => {
    if (b.type === "day") { const ph = b.photo ? photoId.get(b.photo) : undefined; return { type: "day", date: b.date, city: cityOf.get(b.date) ?? null, ...(ph ? { photo: ph } : {}) }; }
    if (b.type === "photos") return { type: "photos", ids: b.ids.map((s) => photoId.get(s)!).filter(Boolean) };
    return { type: "para", sents: b.sents.map((s): Sent => ({ t: s.t, lv: s.lv, from: s.from.map((f) => audit.get(f)!).filter(Boolean), ...(isBg(s) ? { bg: true } : {}) })) };
  });
}
/** The short telling with the real photo ids (its sentences name story sentences, as S4.2) */
function realShort(x: StretchInput, blocks: CutBlock[]): StoryBlock[] {
  const photoId = new Map(x.photos.map((p) => [p.sid, p.id]));
  const cityOf = new Map(x.days.map((d) => [d.date, d.city]));
  return blocks.map((b): StoryBlock => {
    if (b.type === "day") { const ph = b.photo ? photoId.get(b.photo) : undefined; return { type: "day", date: b.date, city: cityOf.get(b.date) ?? null, ...(ph ? { photo: ph } : {}) }; }
    if (b.type === "photos") return { type: "photos", ids: [] };
    return { type: "para", sents: b.sents.map((s) => ({ t: s.t, lv: s.lv, from: s.from })) };
  }).filter((b) => b.type !== "photos");
}

/** `tripPlan`: THE PLAN OF THE WHOLE TRIP in words (tripPlan.ts tripPlanWords), when the run made one. It holds the
 *  trip's words: no log line carries it */
export async function tellStory(x: StretchInput, deps: { call: Caller; voice?: Voice; onStep?: () => Promise<unknown> | unknown; log?: (line: string) => void; tripPlan?: string }): Promise<TellResult> {
  const t0 = Date.now();
  const voice: Voice = deps.voice === "lively" ? "lively" : "plain";
  const log = deps.log || ((s: string) => console.log(s));
  const tripPlan = typeof deps.tripPlan === "string" ? deps.tripPlan.trim() : "";
  const report: TellReport = { key: x.key, voice, calls: 0, seconds: 0, measures: [], edited: false, tripPlan: !!tripPlan, checks: [], code: [], cut: 0, raised: 0, promoted: 0, notSure: 0, cutLog: [], mended: 0,
    short: { calls: 0, checks: [], code: [], fallback: false, removed: 0, replaced: 0, added: 0, log: [] } };
  const done = () => { report.seconds = Math.round((Date.now() - t0) / 1000); return report; };
  const fail = (why: CouldntWhy): TellResult => { log(`[trip-story] ${x.key} ${voice} couldn't be told (${why}) after ${report.calls} calls`); return { ok: false, why, report: done() }; };
  const prefix = sharedPrefix(x);
  const sources = sourcesOf(x);
  const ctx = contextOf(x);
  const tag = voice === "lively" ? "lively " : "";
  // (set inside `ask`, so declared through `as`: the compiler then keeps the whole type, not the null it starts as)
  let lastWhy = null as CouldntWhy | null;

  const ask = async (label: string, messages: any[], maxTokens: number, stubTool: "tell_story" | "report_problems", stub: () => any, limit: number): Promise<CallResult | null> => {
    if (report.calls >= Math.min(limit, MAX_CALLS)) return null;
    report.calls++;
    await deps.onStep?.();
    const r = await deps.call({ label: `${x.key} ${tag}${label}`, messages, maxTokens, stubTool, stub });
    await deps.onStep?.();
    if (r.ok) report.measures.push(r.measure);
    else lastWhy = r.why === "ceiling" ? "ceiling" : "down";
    return r;
  };

  // 1. WRITE, with one more try
  const first = { role: "user", content: [...prefix, { type: "text", text: writeAsk(x.person, sources, voice, tripPlan) }] };
  let story: ReturnType<typeof readStory> = null;
  for (let t = 0; t < 2 && !story; t++) {
    const r = await ask(t ? "write again" : "write", [first], WRITE_TOKENS, "tell_story", () => stubStory(x, { rewrite: false, voice }), STORY_CALLS);
    if (!r) break;
    if (!r.ok && r.why === "ceiling") return fail("ceiling");
    story = readStory(r);
    if (r.ok && !story) lastWhy = "check";
  }
  if (!story) return fail(lastWhy || "check");

  // 2 and 3. the checks, and at most two REWRITEs
  const check = async (round: number, blocks: ModelBlock[]): Promise<Problem[] | null> => {
    const msg = { role: "user", content: [...prefix, { type: "text", text: checkAsk(x.person, sources, numbered(blocks), aloneLines(blocks)) }] };
    for (let t = 0; t < 2; t++) {
      const r = await ask(`check ${round}${t ? " again" : ""}`, [msg], CHECK_TOKENS, "report_problems", () => stubProblems(x, blocks), STORY_CALLS);
      if (!r) return null;
      if (!r.ok && r.why === "ceiling") return null;
      const p = readProblems(r);
      if (p) return p;
    }
    return null;
  };
  let conv: any[] = [first];
  let blocks = story.blocks, echo = story.echo, toolId = story.toolId;
  let last: Problem[] = [];
  // 1b. the EDIT, a fresh reading of the draft; a REWRITE then goes on from the edit's conversation
  const editFirst = { role: "user", content: [...prefix, { type: "text", text: editAsk(x.person, sources, voice, JSON.stringify(story.blocks), story.plan ? JSON.stringify(story.plan) : "", tripPlan) }] };
  const er = await ask("edit", [editFirst], WRITE_TOKENS, "tell_story", () => stubStory(x, { rewrite: false, voice }), STORY_CALLS);
  const edited = er ? readStory(er) : null;
  if (edited && editKeeps(story.blocks, edited.blocks)) { conv = [editFirst]; blocks = edited.blocks; echo = edited.echo; toolId = edited.toolId; report.edited = true; }
  else log(`[trip-story] ${x.key} ${voice} edit not taken (${edited ? "it lost a day or photos" : "no usable answer"}): the draft stands`);
  for (let round = 1; ; round++) {
    const code = codeChecks(blocks, ctx);
    report.code.push(byKind(code));
    const found = await check(round, blocks);
    if (!found) return fail(lastWhy === "ceiling" ? "ceiling" : "check");
    last = found;
    report.checks.push({ round, kinds: byKind(found), blocks: [...new Set(found.map((p) => p.block))].sort((a, b) => a - b), notSure: found.filter((p) => p.sure === false).length });
    log(`[trip-story] ${x.key} ${voice} round ${round}: code ${byKind(code)}; check ${byKind(found)}`);
    const problems = [...code, ...found];
    if (!problems.length || round >= 3 || STORY_CALLS - report.calls < 2) break;
    const next = [...conv, { role: "assistant", content: echo }, { role: "user", content: [{ type: "tool_result", tool_use_id: toolId, content: rewriteAsk(problems.map(problemLine)) }] }];
    const r = await ask(`rewrite ${round}`, next, WRITE_TOKENS, "tell_story", () => stubStory(x, { rewrite: true, voice }), STORY_CALLS);
    const s = r ? readStory(r) : null;
    // (no usable rewrite: the telling its last CHECK read goes to the cut)
    if (!s) break;
    conv = next;
    blocks = s.blocks; echo = s.echo; toolId = s.toolId;
  }

  // 4. the cut
  const c = cutStory(blocks, last, ctx);
  Object.assign(report, { cut: c.cut, raised: c.raised, promoted: c.promoted, notSure: c.notSure, cutLog: c.log });
  if (c.log.length) log(`[trip-story] ${x.key} ${voice} cut: ${c.cut} sentence${c.cut === 1 ? "" : "s"}; ${c.log.join("; ")}`);
  if (!c.blocks.some((b) => b.type === "para")) return fail("check");

  // 4b. the mend: a sentence the cut left pointing at a person nobody has named gets the name, when the words allow it
  try {
    const cands = mendCandidates(c.blocks, c.trace);
    if (cands.length && report.calls < MAX_CALLS) {
    const names = ctx.names || [x.person];
    const msg = { role: "user", content: [...prefix, { type: "text", text: mendAsk(cands, names) }] };
    const r = await ask("mend", [msg], MEND_TOKENS, "tell_story", () => stubMend(cands), MAX_CALLS);
    const why = !r ? "no call left" : !r.ok ? (r.why === "ceiling" ? "ceiling" : "down") : r.stop === "max_tokens" ? "cut off" : "";
    const got = !why && r ? readStory(r) : null;
    const texts = got ? readMends(cands, got.blocks) : null;
    if (texts) {
      texts.forEach((t, i) => {
        const b = c.blocks[cands[i].block - 1];
        if (t && b?.type === "para" && b.sents[cands[i].sentence - 1]) { b.sents[cands[i].sentence - 1].t = t; report.mended++; }
      });
      log(`[trip-story] ${x.key} ${voice} mend: ${report.mended} of ${cands.length} sentence${cands.length === 1 ? "" : "s"} named`);
    } else log(`[trip-story] ${x.key} ${voice} mend: not made (${why || "unusable"})`);
    }
  } catch {
    // (a mend that throws never fails a stretch: the sentences stay as the cut left them)
    log(`[trip-story] ${x.key} ${voice} mend: not made (error)`);
  }

  // 5. the short telling, from the checked story
  const callsBefore = report.calls;
  const lines = storyLines(c.blocks);
  const shortFirst = { role: "user", content: [...prefix, { type: "text", text: shortAsk(x.person, lines) }] };
  const shortCheck = async (n: number, sb: ModelBlock[]): Promise<Problem[] | null> => {
    const msg = { role: "user", content: [...prefix, { type: "text", text: shortCheckAsk(lines, shortLines(sb)) }] };
    const r = await ask(`short check ${n}`, [msg], CHECK_TOKENS, "report_problems", () => stubShortProblems(x, sb), MAX_CALLS);
    return r ? readProblems(r) : null;
  };
  let pair: { sb: ModelBlock[]; listed: Problem[] } | null = null;
  let sconv: any[] = [shortFirst];
  let ask2: string | null = null, prev: { echo: any[]; toolId: string } | null = null;
  for (let n = 1; n <= 2; n++) {
    const msgs = n === 1 ? sconv : [...sconv, { role: "assistant", content: prev!.echo }, { role: "user", content: [{ type: "tool_result", tool_use_id: prev!.toolId, content: ask2! }] }];
    const r = await ask(`short ${n}`, msgs, SHORT_TOKENS, "tell_story", () => stubShort(x, c.blocks, { again: n > 1 }), MAX_CALLS);
    const got = r ? readStory(r) : null;
    if (!got) break;
    const code = shortChecks(got.blocks, c.blocks);
    report.short.code.push(byKind(code));
    const found = await shortCheck(n, got.blocks);
    report.short.checks.push(found ? byKind(found) : "no answer");
    // (a short telling whose check never answered is never shown)
    if (!found) break;
    pair = { sb: got.blocks, listed: found };
    const all = [...code, ...found.map((p) => ({ ...p, by: "short" }))];
    if (!all.length || n === 2 || MAX_CALLS - report.calls < 2) break;
    sconv = msgs;
    prev = { echo: got.echo, toolId: got.toolId };
    ask2 = reshortAsk(all.map(problemLine));
  }
  const sc = cutShort(pair?.sb || null, pair?.listed || [], c.blocks);
  report.short = { ...report.short, calls: report.calls - callsBefore, fallback: sc.fallback, removed: sc.removed, replaced: sc.replaced, added: sc.added, log: sc.log };
  if (sc.fallback || sc.log.length) log(`[trip-story] ${x.key} ${voice} short: ${sc.fallback ? "from the story, by code" : sc.log.join("; ")}`);

  const out = realStory(x, c.blocks);
  const r = done();
  const told: Told = { notes: x.notes.length, photosIn: out.reduce((n, b) => n + (b.type === "photos" ? b.ids.length : 0), 0), photosAll: x.photosAll,
    tour: x.tourDays.length > 0, sheet: x.sheetDays.length > 0, cut: c.cut, calls: r.calls, seconds: r.seconds,
    background: out.reduce((n, b) => n + (b.type === "para" ? b.sents.filter((s) => s.bg).length : 0), 0),
    shortCalls: r.short.calls, ...(sc.fallback ? { shortFallback: true } : {}) };
  return { ok: true, blocks: out, short: realShort(x, sc.blocks), told, report: r, ...(story.plan ? { plan: story.plan } : {}) };
}
