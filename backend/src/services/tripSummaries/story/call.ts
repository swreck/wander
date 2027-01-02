/**
 * One model call of Scout's story (Batch 264, plan section 2.4). Every call of every stretch sends the SAME system prompt,
 * the SAME two tools and tool_choice {type:"any"}: a change to tool_choice drops the cached messages, so it never
 * changes. The cache breakpoint sits on the last image of the first user message (sources.ts sharedPrefix), so the
 * WRITE, the CHECKs and the REWRITEs read the sources and photos from the cache after the first call.
 * The trip plan's call (Batch 265, stubTool "plan_trip", once a run before any stretch) is not a stretch's and shares no
 * cache with them: it sends its one tool, plan_trip, named in tool_choice, and no cache breakpoint.
 * Model: env STORY_MODEL, else claude-opus-5 (the sample's). Timeout 300 s, one retry. Non-streaming, so max_tokens stays
 * at or under 12,000 (the API docs: above about 16,000 a non-streaming call risks the HTTP timeout).
 *
 * The app's caller (count: true) asks allow("ai.summary") first (the day's ceiling) and notes the tokens: input and
 * cache writes as input on "ai.summary", cache reads on their own kind "ai.summary.cache_read" (they cost a tenth; Batch
 * 264 stopped counting them as input). SUMMARY_STUB=1 answers from stub.ts and costs nothing. The paid exam's caller
 * (count: false) writes nothing anywhere and may refuse a call by its worst cost.
 */
import Anthropic from "@anthropic-ai/sdk";
import { allow, noteTokens, note } from "../../usage.js";
import { SYSTEM, TOOLS, PLAN_TRIP, VERSION_SYSTEM, VERSION_TOOLS } from "./prompts.js";
import { stubOn, stubWait } from "../stub.js";

export const storyModel = () => process.env.STORY_MODEL || "claude-opus-5";
export const TIMEOUT_MS = 300_000;
/** The CHECK and the SHORT as the sample ran them (5,000 and 8,000); the WRITE under the non-streaming limit */
export const WRITE_TOKENS = 12_000, CHECK_TOKENS = 5_000, SHORT_TOKENS = 8_000;
/** The trip plan: a few sentences, a few threads and a line a day */
export const TRIP_PLAN_TOKENS = 4_000;
/** The mend: a few sentences given back (Batch 265) */
export const MEND_TOKENS = 2_000;

export type Measure = { label: string; in: number; cacheWrite: number; cacheRead: number; out: number; ms: number; stop: string | null };
/** `kit`: "version" on every call of a version of the story (Batch 267): its own system and two tools, tell_version and
 *  report_version_problems (third build), with tool_choice any, so all of one version's calls share one cached prefix */
export type CallRequest = { label: string; messages: any[]; maxTokens: number; stubTool: "tell_story" | "report_problems" | "plan_trip" | "tell_version" | "report_version_problems"; stub: () => any; kit?: "version" };
export type CallResult = { ok: true; content: any[]; stop: string | null; measure: Measure } | { ok: false; why: "ceiling" | "down" | "refused" };
export type Caller = (r: CallRequest) => Promise<CallResult>;

/** The request exactly as it is sent: every call of a stretch the same two tools and tool_choice any; the trip plan's
 *  call its own one tool */
export const requestOf = (r: Pick<CallRequest, "messages" | "maxTokens"> & { stubTool?: CallRequest["stubTool"]; kit?: CallRequest["kit"] }) => ({
  model: storyModel(), max_tokens: r.maxTokens, system: r.kit === "version" ? VERSION_SYSTEM : SYSTEM,
  ...(r.kit === "version" ? { tools: VERSION_TOOLS, tool_choice: { type: "any" as const } } : r.stubTool === "plan_trip" ? { tools: [PLAN_TRIP], tool_choice: { type: "tool" as const, name: PLAN_TRIP.name } } : { tools: TOOLS, tool_choice: { type: "any" as const } }),
  messages: r.messages,
});

/** The most input a request could be, in tokens: its text at three characters a token, each image at the largest a
 *  picture can be (4,784 tokens) */
export function worstTokensIn(messages: any[]): number {
  let chars = SYSTEM.length + JSON.stringify(TOOLS).length, images = 0;
  const walk = (c: any) => {
    if (typeof c === "string") { chars += c.length; return; }
    if (Array.isArray(c)) { c.forEach(walk); return; }
    if (!c || typeof c !== "object") return;
    if (c.type === "image") { images++; return; }
    if (typeof c.text === "string") chars += c.text.length;
    if (c.type === "tool_use") chars += JSON.stringify(c.input || {}).length;
    if (c.content !== undefined) walk(c.content);
  };
  for (const m of messages) walk(m.content);
  return Math.ceil(chars / 3) + images * 4784;
}

/** What one answer's tokens are noted as: input and cache writes as input on "ai.summary" (counted already by allow), and
 *  cache reads on their own kind, so a report never prices them as full input */
export function tokenNotes(m: Pick<Measure, "in" | "cacheWrite" | "cacheRead" | "out">): { kind: string; in: number; out: number }[] {
  return [{ kind: "ai.summary", in: m.in + m.cacheWrite, out: m.out }, ...(m.cacheRead ? [{ kind: "ai.summary.cache_read", in: m.cacheRead, out: 0 }] : [])];
}

let shared: Anthropic | null = null;

export function makeCaller(o: { count: boolean; client?: Anthropic; mayCall?: (r: CallRequest) => boolean; onMeasure?: (m: Measure) => void }): Caller {
  return async (r) => {
    if (o.count && !(await allow("ai.summary"))) return { ok: false, why: "ceiling" };
    const t0 = Date.now();
    if (stubOn()) {
      await stubWait();
      const input = r.stub();
      const measure: Measure = { label: r.label, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: Date.now() - t0, stop: "tool_use" };
      o.onMeasure?.(measure);
      return { ok: true, content: [{ type: "tool_use", id: `stub_${Math.random().toString(36).slice(2, 10)}`, name: r.stubTool, input }], stop: "tool_use", measure };
    }
    if (o.mayCall && !o.mayCall(r)) return { ok: false, why: "refused" };
    const client = o.client || (process.env.ANTHROPIC_API_KEY ? (shared ??= new Anthropic()) : null);
    if (!client) return { ok: false, why: "down" };
    try {
      const res: any = await client.messages.create(requestOf(r) as any, { timeout: TIMEOUT_MS, maxRetries: 1 });
      const u = res?.usage || {};
      const measure: Measure = { label: r.label, in: u.input_tokens || 0, cacheWrite: u.cache_creation_input_tokens || 0, cacheRead: u.cache_read_input_tokens || 0, out: u.output_tokens || 0, ms: Date.now() - t0, stop: res?.stop_reason ?? null };
      if (o.count) for (const t of tokenNotes(measure)) (t.kind === "ai.summary" ? noteTokens : note)(t.kind, { in: t.in, out: t.out });
      o.onMeasure?.(measure);
      return { ok: true, content: Array.isArray(res?.content) ? res.content : [], stop: measure.stop, measure };
    } catch (e: any) {
      console.warn(`[trip-story] ${r.label} failed:`, e?.status ?? e?.message ?? e);
      o.onMeasure?.({ label: `${r.label} (failed)`, in: 0, cacheWrite: 0, cacheRead: 0, out: 0, ms: Date.now() - t0, stop: "error" });
      return { ok: false, why: "down" };
    }
  };
}

/** The app's caller */
export const appCaller = makeCaller({ count: true });
