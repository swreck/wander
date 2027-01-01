/**
 * The plan of the whole trip (Batch 265). Ken, Jan 1 2027: "Scout should absolutely plan the day structure and even multi
 * day structure and flow before writing." A stretch sees only its own days and the story told before it, so nothing
 * could be set up on day 4 for day 6. Once a run, before the first stretch it writes (runs.ts), one call reads every
 * finished day of the trip (its date, its city, the plan's lines for it and the person's notes of it whole, in the words
 * the stretch sources use; the trip's people; no photos) and answers with plan_trip: what the trip was, the threads that
 * run across days, and one line a day. Its words reach every stretch's WRITE and EDIT as THE PLAN OF THE WHOLE TRIP.
 *
 * A trip plan that fails, is cut off or comes back unusable never stops a telling: the stretches are told without it,
 * and the run says so by kind. It holds the trip's words, so it is never logged, and it is made again each run (nothing
 * is stored). SUMMARY_STUB=1 answers from stub.ts stubTripPlan.
 */
import type { PlanDay } from "../day.js";
import type { Material } from "../material.js";
import { piecesOf } from "./sources.js";
import { NO_SOURCES } from "../../guide/storySources.js";
import { TRIP_WORDS, SOURCE_WORDS, tripPlanJob } from "./prompts.js";
import { TRIP_PLAN_TOKENS, type Caller, type CallResult } from "./call.js";
import { longDay, shortDay } from "./words.js";
import { stubTripPlan } from "../stub.js";

export type TripPlanDay = { date: string; city: string | null; lines: string[]; notes: { label: string; words: string }[] };
/** What the trip plan's call is handed: nothing in it is written anywhere */
export type TripPlanInput = { person: string; people?: string[]; days: TripPlanDay[] };
export type TripThread = { what: string; begins: string; later: string[]; ends: string };
export type TripPlan = { trip: string; threads: TripThread[]; days: { date: string; line: string }[] };
/** `why` by kind only: ceiling, down, refused (the caller's), cut off (max_tokens), unusable, error */
export type TripPlanResult = { ok: true; plan: TripPlan; words: string; seconds: number } | { ok: false; why: string; seconds: number };

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const asJson = (v: any) => { if (typeof v !== "string") return v; try { return JSON.parse(v); } catch { return v; } };
const str = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, max) : "");

/** The trip plan's input from the finished days (pure): the days, cities, plan lines and notes exactly as a stretch's
 *  sources hold them (piecesOf), without the short ids, which mean nothing across the whole trip */
export function tripPlanInput(o: { person: string; people?: string[]; days: string[]; plan: Map<string, PlanDay>; m: Pick<Material, "notes"> }): TripPlanInput {
  const days = [...o.days].sort();
  if (!days.length) return { person: o.person, ...(o.people?.length ? { people: o.people } : {}), days: [] };
  const x = piecesOf({ key: "trip", from: days[0], to: days[days.length - 1], person: o.person, sources: NO_SOURCES,
    days, plan: o.plan, hotelBefore: null, m: { notes: o.m.notes, photos: [] }, soFar: null, people: o.people });
  return {
    person: o.person, ...(x.people?.length ? { people: x.people } : {}),
    days: x.days.map((d) => ({
      date: d.date, city: d.city,
      lines: x.lines.filter((l) => l.day === d.date).map((l) => l.text.replace(/^L\d+\.\d+ · /, "")),
      notes: x.notes.filter((n) => n.day === d.date).map((n) => ({ label: n.label.replace(/^N\d+ · /, ""), words: n.words })),
    })),
  };
}

/** The trip plan's sources, as the model reads them */
export function tripPlanSources(t: TripPlanInput): string {
  const first = t.days[0]?.date, last = t.days[t.days.length - 1]?.date;
  const span = !first ? "" : first === last ? `${longDay(first)} ${first.slice(0, 4)}` : `${longDay(first)}${first.slice(0, 4) !== last!.slice(0, 4) ? ` ${first.slice(0, 4)}` : ""} to ${longDay(last!)} ${last!.slice(0, 4)}`;
  const o: string[] = [TRIP_WORDS.first(t.person, span), ""];
  if (t.people?.length) o.push(SOURCE_WORDS.people(t.people), "");
  for (const d of t.days) {
    o.push(`${shortDay(d.date)}${d.city ? ` · city: ${d.city}` : ""}`);
    if (d.lines.length) o.push(TRIP_WORDS.plan, ...d.lines);
    else o.push(TRIP_WORDS.planNone);
    if (d.notes.length) { o.push(TRIP_WORDS.notes(t.person)); for (const n of d.notes) o.push(n.label, n.words); }
    o.push("");
  }
  return o.join("\n").trimEnd();
}

/** A usable trip plan from an answer, kept small and to the trip's own days; null when there is none */
export function readTripPlan(r: CallResult, dates: string[]): TripPlan | null {
  if (!r.ok || r.stop === "max_tokens" || r.stop === "refusal") return null;
  const use = r.content.find((c: any) => c?.type === "tool_use" && c.name === "plan_trip" && c.input && typeof c.input === "object");
  if (!use) return null;
  const known = new Set(dates);
  const trip = str(asJson(use.input.trip), 1200);
  const rawDays = asJson(use.input.days), rawThreads = asJson(use.input.threads);
  const seen = new Set<string>();
  const days = (Array.isArray(rawDays) ? rawDays : []).map((d: any) => ({ date: str(d?.date, 10), line: str(d?.line, 300) }))
    .filter((d) => known.has(d.date) && d.line && !seen.has(d.date) && (seen.add(d.date), true))
    .sort((a, b) => a.date.localeCompare(b.date));
  const threads = (Array.isArray(rawThreads) ? rawThreads : []).map((x: any): TripThread => ({
    what: str(x?.what, 200), begins: str(x?.begins, 10),
    later: (Array.isArray(asJson(x?.later)) ? asJson(x.later) : []).map((d: unknown) => str(d, 10)).filter((d: string) => known.has(d)),
    ends: str(x?.ends, 300) || "left open",
  })).filter((x) => x.what && known.has(x.begins)).slice(0, 12);
  if (!trip || !days.length) return null;
  return { trip, threads, days };
}

/** The trip plan as each stretch reads it, under THE PLAN OF THE WHOLE TRIP */
export function tripPlanWords(p: TripPlan): string {
  const day = (d: string) => (YMD.test(d) ? shortDay(d) : d);
  const o = [TRIP_WORDS.trip(p.trip), ""];
  if (p.threads.length) {
    o.push(TRIP_WORDS.threadsHead);
    for (const x of p.threads) o.push(TRIP_WORDS.thread(x.what, day(x.begins), x.later.map(day).join(", "), x.ends));
  } else o.push(TRIP_WORDS.threadsNone);
  o.push("", TRIP_WORDS.daysHead, ...p.days.map((d) => TRIP_WORDS.day(day(d.date), d.line)));
  return o.join("\n");
}

/** The one call. Never throws; a failure comes back by its kind only */
export async function planTrip(t: TripPlanInput, deps: { call: Caller; onStep?: () => Promise<unknown> | unknown }): Promise<TripPlanResult> {
  const t0 = Date.now();
  const seconds = () => Math.round((Date.now() - t0) / 1000);
  if (!t.days.length) return { ok: false, why: "no days", seconds: 0 };
  try {
    const messages = [{ role: "user", content: [{ type: "text", text: tripPlanSources(t) }, { type: "text", text: tripPlanJob(t.person) }] }];
    await deps.onStep?.();
    const r = await deps.call({ label: "trip plan", messages, maxTokens: TRIP_PLAN_TOKENS, stubTool: "plan_trip", stub: () => stubTripPlan(t) });
    await deps.onStep?.();
    if (!r.ok) return { ok: false, why: r.why, seconds: seconds() };
    const plan = readTripPlan(r, t.days.map((d) => d.date));
    if (!plan) return { ok: false, why: r.stop === "max_tokens" ? "cut off" : "unusable", seconds: seconds() };
    return { ok: true, plan, words: tripPlanWords(plan), seconds: seconds() };
  } catch {
    return { ok: false, why: "error", seconds: seconds() };
  }
}
