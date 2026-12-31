/**
 * Telling one stretch (Batch 264, plan section 2.4): a function of its sources that returns the told blocks and a report,
 * with NO database write inside it (the paid exam runs it dry). The caller does the counting; `onStep` is called before
 * and after every call (the app touches the version's updatedAt there, so a telling in progress never reads stopped).
 *  1. WRITE → tell_story. No usable answer (no tool call, a max_tokens or refusal stop, blocks that are not a list with
 *     a paragraph): one more try, then "couldnt".
 *  2. The code checks, and the CHECK → report_problems.
 *  3. Nothing found: done. Else REWRITE 1: the WRITE conversation goes on (its answer, then a tool_result holding the
 *     problems), then the code checks and the CHECK again.
 *  4. Still something: REWRITE 2 the same way, then the code checks and a last CHECK.
 *  5. The cut (cut.ts) of what the last CHECK still names. A telling is shown only after its last CHECK: when no CHECK
 *     answers, the stretch is "couldnt".
 * At most six calls. A REWRITE is asked only when its CHECK can follow it.
 */
import { codeChecks, byKind, type CheckContext } from "./checks.js";
import { cut } from "./cut.js";
import { writeJob, checkJob, rewriteAsk, CHECK_KINDS } from "./prompts.js";
import { sharedPrefix, sourcesOf, type StretchInput } from "./sources.js";
import { WRITE_TOKENS, CHECK_TOKENS, type Caller, type CallResult, type Measure } from "./call.js";
import { stubStory, stubProblems } from "../stub.js";
import { KNOWLEDGE, KNOWLEDGE_AUDIT, type StoryBlock, type Told, type CouldntWhy, type ModelBlock, type Problem } from "./types.js";

export const MAX_CALLS = 6;

export type TellReport = {
  key: string; calls: number; seconds: number; measures: Measure[];
  checks: { round: number; kinds: string; blocks: number[] }[];   // each CHECK's list, by kind and block (no words)
  code: string[];                                                    // each round's code checks, by kind
  cut: number; cutLog: string[];
};
export type TellResult = { ok: true; blocks: StoryBlock[]; told: Told; report: TellReport } | { ok: false; why: CouldntWhy; report: TellReport };

const asJson = (v: any) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } };

/** The context the code checks and the cut read */
export const contextOf = (x: StretchInput): CheckContext => ({
  ids: new Set([...x.notes, ...x.lines, ...x.tourDays, ...x.sheetDays, ...x.photos].map((p) => p.sid)),
  photos: x.photos.map((p) => ({ sid: p.sid, day: p.day, takenAt: p.takenAt })),
  noteWords: x.notes.map((n) => ({ sid: n.sid, words: n.words })),
  days: x.days.map((d) => d.date),
  mustDays: x.mustDays,
});

/** The story as the CHECK reads it, block by block */
export const numbered = (blocks: ModelBlock[]) => blocks.map((b, i) => (b?.type === "day" ? `[${i + 1}] day ${String(b.date)}`
  : b?.type === "photos" ? `[${i + 1}] photos: ${(Array.isArray(b.ids) ? b.ids : []).join(", ")}`
  : `[${i + 1}] paragraph (from: ${(Array.isArray(b?.from) ? b.from : []).join(", ")}): ${String(b?.text ?? "")}`)).join("\n");

/** A usable telling from an answer, and the answer as it is echoed back for a REWRITE (thinking kept as it came, words
 *  that are not empty, and only the tool call that was read, so a rewrite answers every call it repeats) */
export function readStory(r: CallResult): { blocks: ModelBlock[]; echo: any[]; toolId: string } | null {
  if (!r.ok || r.stop === "max_tokens" || r.stop === "refusal") return null;
  const calls = r.content.filter((c: any) => c?.type === "tool_use" && c.name === "tell_story");
  const use = calls.find((c: any) => { const b = asJson(c.input?.blocks); return Array.isArray(b) && b.some((x: any) => x?.type === "para"); });
  if (!use) return null;
  const echo = r.content.filter((c: any) => c?.type === "thinking" || c?.type === "redacted_thinking" || (c?.type === "text" && String(c.text || "").trim()) || c === use);
  return { blocks: asJson(use.input.blocks), echo, toolId: use.id };
}

/** The CHECK's problems; null when it gave no usable answer */
export function readProblems(r: CallResult): Problem[] | null {
  if (!r.ok || r.stop === "max_tokens" || r.stop === "refusal") return null;
  const use = r.content.find((c: any) => c?.type === "tool_use" && c.name === "report_problems" && Array.isArray(asJson(c.input?.problems)));
  if (!use) return null;
  return (asJson(use.input.problems) as any[]).filter((p) => p && typeof p === "object").map((p) => ({
    block: Number.isInteger(Number(p.block)) ? Number(p.block) : 0,
    kind: (CHECK_KINDS as readonly string[]).includes(String(p.kind)) ? String(p.kind) : "no-source",
    words: typeof p.words === "string" ? p.words : "", why: typeof p.why === "string" ? p.why : "", by: "check" as const,
  }));
}

export async function tellStory(x: StretchInput, deps: { call: Caller; onStep?: () => Promise<unknown> | unknown; log?: (line: string) => void }): Promise<TellResult> {
  const t0 = Date.now();
  const log = deps.log || ((s: string) => console.log(s));
  const report: TellReport = { key: x.key, calls: 0, seconds: 0, measures: [], checks: [], code: [], cut: 0, cutLog: [] };
  const done = () => { report.seconds = Math.round((Date.now() - t0) / 1000); return report; };
  const fail = (why: CouldntWhy): TellResult => { log(`[trip-story] ${x.key} couldn't be told (${why}) after ${report.calls} calls`); return { ok: false, why, report: done() }; };
  const prefix = sharedPrefix(x);
  const sources = sourcesOf(x);
  const ctx = contextOf(x);
  // (set inside `ask`, so declared through `as`: the compiler then keeps the whole type, not the null it starts as)
  let lastWhy = null as CouldntWhy | null;

  const ask = async (label: string, messages: any[], maxTokens: number, stubTool: "tell_story" | "report_problems", stub: () => any): Promise<CallResult | null> => {
    if (report.calls >= MAX_CALLS) return null;
    report.calls++;
    await deps.onStep?.();
    const r = await deps.call({ label: `${x.key} ${label}`, messages, maxTokens, stubTool, stub });
    await deps.onStep?.();
    if (r.ok) report.measures.push(r.measure);
    else lastWhy = r.why === "ceiling" ? "ceiling" : "down";
    return r;
  };

  // 1. WRITE, with one more try
  const first = { role: "user", content: [...prefix, { type: "text", text: writeJob(x.person, sources) }] };
  let story: ReturnType<typeof readStory> = null;
  for (let t = 0; t < 2 && !story; t++) {
    const r = await ask(t ? "write again" : "write", [first], WRITE_TOKENS, "tell_story", () => stubStory(x, { rewrite: false }));
    if (!r) break;
    if (!r.ok && r.why === "ceiling") return fail("ceiling");
    story = readStory(r);
    if (r.ok && !story) lastWhy = "check";
  }
  if (!story) return fail(lastWhy || "check");

  // 2 to 4. the checks, and at most two REWRITEs
  const check = async (round: number, blocks: ModelBlock[]): Promise<Problem[] | null> => {
    const msg = { role: "user", content: [...prefix, { type: "text", text: `${checkJob(x.person, sources)}\n\nTHE STORY TO CHECK\n\n${numbered(blocks)}` }] };
    for (let t = 0; t < 2; t++) {
      const r = await ask(`check ${round}${t ? " again" : ""}`, [msg], CHECK_TOKENS, "report_problems", () => stubProblems(x, blocks));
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
  for (let round = 1; ; round++) {
    const code = codeChecks(blocks, ctx);
    report.code.push(byKind(code));
    const found = await check(round, blocks);
    if (!found) return fail(lastWhy === "ceiling" ? "ceiling" : "check");
    last = found;
    report.checks.push({ round, kinds: byKind(found), blocks: [...new Set(found.map((p) => p.block))].sort((a, b) => a - b) });
    log(`[trip-story] ${x.key} round ${round}: code ${byKind(code)}; check ${byKind(found)}`);
    const problems = [...code, ...found];
    if (!problems.length || round >= 3 || MAX_CALLS - report.calls < 2) break;
    const next = [...conv, { role: "assistant", content: echo }, { role: "user", content: [{ type: "tool_result", tool_use_id: toolId, content: rewriteAsk(problems) }] }];
    const r = await ask(`rewrite ${round}`, next, WRITE_TOKENS, "tell_story", () => stubStory(x, { rewrite: true }));
    const s = r ? readStory(r) : null;
    // (no usable rewrite: the telling its last CHECK read goes to the cut)
    if (!s) break;
    conv = next;
    blocks = s.blocks; echo = s.echo; toolId = s.toolId;
  }

  // 5. the cut
  const c = cut(blocks, last, ctx);
  report.cut = c.cut;
  report.cutLog = c.log;
  if (c.log.length) log(`[trip-story] ${x.key} cut: ${c.cut} sentence${c.cut === 1 ? "" : "s"}; ${c.log.join("; ")}`);
  if (!c.blocks.some((b) => b.type === "para")) return fail("check");
  // (the model's short ids become the real ones: photos by their ids, sources as audit ids)
  const audit = new Map<string, string>([
    ...x.notes.map((n) => [n.sid, `note:${n.id}`] as [string, string]), ...x.lines.map((l) => [l.sid, `line:${l.id}`] as [string, string]),
    ...x.tourDays.map((b) => [b.sid, `tour:${b.day}`] as [string, string]), ...x.sheetDays.map((s) => [s.sid, `sheet:${s.day}`] as [string, string]),
    ...x.photos.map((p) => [p.sid, `photo:${p.id}`] as [string, string]), [KNOWLEDGE, KNOWLEDGE_AUDIT],
  ]);
  const photoId = new Map(x.photos.map((p) => [p.sid, p.id]));
  const cityOf = new Map(x.days.map((d) => [d.date, d.city]));
  const out: StoryBlock[] = c.blocks.map((b): StoryBlock => (b.type === "day" ? { type: "day", date: b.date, city: cityOf.get(b.date) ?? null }
    : b.type === "para" ? { type: "para", text: b.text, from: b.from.map((s) => audit.get(s)!).filter(Boolean) }
    : { type: "photos", ids: b.ids.map((s) => photoId.get(s)!).filter(Boolean) }));
  const r = done();
  const told: Told = { notes: x.notes.length, photosIn: out.reduce((n, b) => n + (b.type === "photos" ? b.ids.length : 0), 0), photosAll: x.photosAll,
    tour: x.tourDays.length > 0, sheet: x.sheetDays.length > 0, cut: c.cut, calls: r.calls, seconds: r.seconds,
    background: out.some((b) => b.type === "para" && b.from.includes(KNOWLEDGE_AUDIT)) };
  return { ok: true, blocks: out, told, report: r };
}
