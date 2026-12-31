/**
 * Scout's order of a section's sentences, so it reads at any length (Batch 260, plan batch-260-notes.md, section 2.2).
 * Ken (Dec 30 2026): "From the earliest days of hypermedia I've been taken by idea of adjustable length… Travel logs seem
 * a great target fit this concept." Scout writes no words here: it only orders the numbers, and applyOrder (length.ts)
 * makes the answer safe.
 *
 * Kept by the plan amendment of Jan 1 2027 (batch-264-notes.md): the story will read at any length. After the last CHECK
 * and the cut, one text-only ORDER call will rank each day's sentences; its exact shape and words come in plan 2.14.
 * Until then nothing in the app reaches this file; it is the Batch 260 code as it was, moved out of the old writer.
 * Every call first asks allow("ai.summary"); SUMMARY_STUB=1 answers from stub.ts (the longest sentence first).
 */
import Anthropic from "@anthropic-ai/sdk";
import prisma from "../db.js";
import { allow, noteTokens, note } from "../usage.js";
import { stubOn, stubWait, stubOrder } from "./stub.js";
import { storyModel, tokenNotes } from "./story/call.js";
import { sentencesOf, plainOrder, withRanks, applyOrder, blockText } from "./length.js";
import type { Section, WordsBlock } from "./types.js";

export type Used = { calls: number; in: number; out: number; ms: number };
type Answer = { ok: true; input: any } | { ok: false; why: "ceiling" | "down" };

let client: Anthropic | null = null;
/** A field the model sent as JSON in a string is read as what it holds */
const asJson = (v: any) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } };
const asObject = (input: any) => (input && typeof input === "object" ? Object.fromEntries(Object.entries(input).map(([k, v]) => [k, asJson(v)])) : input);

/** One forced call of the order tool; a cut-off answer, a failure, or no tool call is "down" */
async function callOrder(o: { label: string; system: string; user: string; timeout: number; stub: () => any }, used: Used): Promise<Answer> {
  if (!(await allow("ai.summary"))) return { ok: false, why: "ceiling" };
  const t0 = Date.now();
  if (stubOn()) {
    await stubWait();
    return { ok: true, input: o.stub() };
  }
  if (!process.env.ANTHROPIC_API_KEY) return { ok: false, why: "down" };
  try {
    client ??= new Anthropic();
    const r: any = await client.messages.create({ model: storyModel(), max_tokens: 2000, system: o.system, tools: [ORDER_TOOL], tool_choice: { type: "tool", name: ORDER_TOOL.name }, messages: [{ role: "user", content: o.user }] } as any, { timeout: o.timeout, maxRetries: 1 });
    const u = r?.usage || {};
    const m = { in: u.input_tokens || 0, cacheWrite: u.cache_creation_input_tokens || 0, cacheRead: u.cache_read_input_tokens || 0, out: u.output_tokens || 0 };
    used.calls++; used.in += m.in + m.cacheWrite; used.out += m.out; used.ms += Date.now() - t0;
    // (cache reads on their own kind, never priced as full input)
    for (const t of tokenNotes(m)) (t.kind === "ai.summary" ? noteTokens : note)(t.kind, { in: t.in, out: t.out });
    if (r.stop_reason === "max_tokens") return { ok: false, why: "down" };
    const calls = (r.content || []).filter((b: any) => b.type === "tool_use" && b.name === ORDER_TOOL.name);
    const block = calls.find((b: any) => Array.isArray(asObject(b.input)?.sections)) || calls[calls.length - 1];
    return block ? { ok: true, input: asObject(block.input) } : { ok: false, why: "down" };
  } catch (e: any) {
    console.warn(`[trip-summary] ${o.label} failed:`, e?.status ?? e?.message ?? e);
    return { ok: false, why: "down" };
  }
}

// ── Sentences in order (Batch 260, plan 2.2) ─────────────────────────────────────────────────────────────────────
// One call orders every section of two sentences or more; a section it misses, or a call that fails, keeps plain order.

const ORDER_TIMEOUT = 20_000;
export const ORDER_TOOL = { name: "order_sentences", description: "Each section's sentences, by number, in order of what to keep.", input_schema: { type: "object", properties: {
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

/** For a paid exam only: each section's answer as the model gave it, before it is made safe */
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
  const a = await callOrder({ label: `order ${kind}`, system: orderSystem(person), user, timeout,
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

/** Versions whose order was asked for in this process: one try a version */
const orderTried = new Set<string>();
const ordering = new Map<string, Promise<void>>();
/** For tests: the background ordering of a version, finished */
export const orderSettled = (versionId: string) => ordering.get(versionId) || Promise.resolve();

/** One change to a version's row at a time */
const chains = new Map<string, Promise<unknown>>();
function serial<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const next = (chains.get(key) || Promise.resolve()).then(fn, fn);
  chains.set(key, next.catch(() => undefined));
  return next;
}

/** A done version opened with a section Scout has not ordered: the read answers at once in plain order, and this asks
 *  once in the background and saves Scout's order into that version's sections (only where the words are unchanged) */
export function orderLater(versionId: string, sections: Section[], person: string, kind: string): void {
  if (orderTried.has(versionId)) return;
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
