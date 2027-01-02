/**
 * Runs and versions of Scout's story (Batch 264, plan sections 2.3 and 2.14 d). One story per person on a trip: a
 * TripSummary of kind "story". A run (one tap, or Scout's trip_summary) makes a NEW version: it copies forward every
 * stretch already told, marks what it will tell as "writing", and settles each as it finishes: "done", or "couldnt" with
 * the earlier telling of those days kept when there was one. The version is "writing" until every part of the run
 * settled, then "done". A version is never overwritten by another run; a tap during a run returns that run (the
 * start is held until the run it began ends, never by a clock). updatedAt is touched before and after every model
 * call; a version left "writing" six minutes without a touch reads "stopped" (one call may take five), and "Try again"
 * (rest) tells what it had not settled, in the same version. Stretches are told one after another, each handed the one
 * before it (THE STORY SO FAR).
 *
 * The trip plan (Batch 265, tripPlan.ts): a run that will write at least one stretch first makes one call that plans the
 * whole trip from every finished day's plan and notes, and hands its words to every stretch it tells, plain and lively.
 * It is made again each run and never stored. One that fails never stops the run: the stretches are told without it,
 * and the run's log line says so by kind ("trip plan: not made (down)"). No log line carries its words.
 *
 * Two voices (plan 2.14 d). Plain is always told. Lively is told only when the person asks (POST /:id/voice): every done
 * stretch with no lively telling is told lively, one after another, as a run, while the plain telling stays readable.
 * Once a story holds a lively telling, a stretch told later is told in both, and "again" tells both again.
 */
import prisma from "../../db.js";
import { planDaysFor } from "../day.js";
import { loadAll, firstName, hashOf, type Material } from "../material.js";
import { storySourcesFor } from "../../guide/storySources.js";
import { gatherStretch, storySoFar } from "./sources.js";
import { tellStory, type TellResult, type Voice } from "./tell.js";
import { appCaller, type Caller } from "./call.js";
import { planTrip, tripPlanInput } from "./tripPlan.js";
import { packStretches, finishedDays, type Planned } from "./stretches.js";
import { datesFrom } from "./words.js";
import type { Stretch, Lively } from "./types.js";

export const STORY_KIND = "story";
export const STALE_MS = 6 * 60_000;
export const NOT_SENT = "That didn't go through. Try again.";
/** The page's own words (plan 2.8), for Scout to say when nothing can be told */
export const NOTHING_WORDS = "Scout tells the story from what you wrote and what you photographed. Write a note or add a photo on any day, and Scout has a story to tell.";
export const NO_DAY_WORDS = "Scout tells each day once it is over. Come back tomorrow.";

type VersionRow = { id: string; number: number; status: string; how: string; ask: string | null; sections: unknown; createdAt: Date; updatedAt: Date };
export type StoryRow = { id: string; tripId: string; travelerId: string; kind: string; openedAt: Date };

/** writing → stopped when it has not moved for six minutes */
export const statusOf = (v: Pick<VersionRow, "status" | "updatedAt">) => (v.status === "writing" && Date.now() - v.updatedAt.getTime() > STALE_MS ? "stopped" : v.status);
export const stretchesOf = (v: { sections: unknown } | null | undefined): Stretch[] => (Array.isArray(v?.sections) ? (v!.sections as Stretch[]).filter((s) => s && typeof s.key === "string") : []);
/** A stretch with a telling to read */
export const hasTelling = (s: Pick<Stretch, "blocks">) => s.blocks.some((b) => b.type === "para");
/** A stretch with a lively telling to read */
export const hasLively = (s: Stretch) => !!s.lively && hasTelling(s.lively);
/** The story holds a lively telling (told, or being told): a stretch told from now on is told in both voices */
export const holdsLively = (sections: Stretch[]) => sections.some((s) => hasLively(s) || s.lively?.state === "writing");

/** A day has something of the person's to tell from: a note of theirs (Scout's kept answers aside) or a photo */
export const hasContent = (m: Pick<Material, "notes" | "photos">, d: string) => m.notes.some((n) => n.day === d && n.source !== "scout-answer") || m.photos.some((p) => p.dayDate === d);
/** A stretch's notes (with each one's word hash) and photos, as one short hash: "changed" compares it with now */
export function markOf(m: Pick<Material, "notes" | "photos">, days: string[]): string {
  const set = new Set(days);
  const notes = m.notes.filter((n) => set.has(n.day) && n.source !== "scout-answer").map((n) => `${n.id}:${n.h}`).sort();
  const photos = m.photos.filter((p) => set.has(p.dayDate)).map((p) => p.id).sort();
  return hashOf(JSON.stringify([notes, photos]));
}

/** Everything a read or a run needs to know about one person's story now */
export async function storyState(tripId: string, me: string, now = new Date()) {
  const m = await loadAll(tripId, me);
  const fin = await finishedDays(tripId, m.person, m.days, now);
  const story = await prisma.tripSummary.findFirst({ where: { tripId, travelerId: me, kind: STORY_KIND }, orderBy: { createdAt: "asc" } });
  const versions: VersionRow[] = story ? await prisma.tripSummaryVersion.findMany({ where: { summaryId: story.id }, orderBy: { number: "asc" } }) : [];
  const latest = versions[versions.length - 1] || null;
  const sections = stretchesOf(latest);
  const told = new Set<string>();
  for (const s of sections) if (s.state === "writing" || hasTelling(s)) for (const d of datesFrom(s.from, s.to)) told.add(d);
  const untold = fin.days.filter((d) => !told.has(d));
  // (the plan's city of each untold day, as the person lived it, for the stretches)
  const noteCity: Record<string, string | null> = {};
  for (const n of m.notes) if (n.city && !noteCity[n.day]) noteCity[n.day] = n.city;
  const plan = untold.length ? await planDaysFor(tripId, m.person, untold, noteCity) : new Map();
  const next: Planned[] = packStretches(untold.map((d) => ({ date: d, city: plan.get(d)?.city ?? null }))).filter((p) => p.days.some((d) => hasContent(m, d)));
  return { m, finished: fin.days, over: fin.over, story, versions, latest, sections, next, moreDays: next.reduce((n, p) => n + p.days.length, 0) };
}

// ── Runs ───────────────────────────────────────────────────────────────────────────────────────────────────────────

const running = new Map<string, Promise<void>>();
/** The caller a run uses: the app's, unless a test hands its own (a fake caller that records each call) */
let storyCaller: Caller = appCaller;
export const useStoryCaller = (c: Caller | null) => { storyCaller = c || appCaller; };
/** The caller a run uses now: the versions of the story (telling.ts, Batch 267) use the same one */
export const currentCaller = () => storyCaller;
/** For tests: the run of a version, finished */
export const settled = (versionId: string) => running.get(versionId) || Promise.resolve();
const starting = new Map<string, Promise<Started>>();

export type Started = { id: string; started: boolean; writing?: boolean; stopped?: boolean } | { error: string; status: number; none: "nothing" | "no-day" };

const writingLively = (now: string, was?: Lively | null): Lively => ({ state: "writing", blocks: was?.blocks || [], short: was?.short ?? null, told: was?.told ?? null, at: now });
const writingStretch = (p: { key: string; from: string; to: string; cities: string[] }, m: Material, now: string, lively: boolean): Stretch =>
  ({ key: p.key, from: p.from, to: p.to, cities: p.cities, state: "writing", blocks: [], short: null, lively: lively ? writingLively(now) : null, told: null, mark: markOf(m, datesFrom(p.from, p.to)), at: now });
/** A lively telling carried into a new version as it reads: told (a failed telling again keeps the earlier one), or none */
const carriedLively = (l: Lively | null | undefined): Lively | null => (l && hasTelling(l) ? { ...l, state: "done", why: undefined } : null);
/** A stretch carried into a new version: told, or kept from an earlier telling after a failed one */
const carried = (s: Stretch): Stretch | null => (s.state === "done" && hasTelling(s) ? { ...s, lively: carriedLively(s.lively) }
  : s.state === "couldnt" && hasTelling(s) ? { ...s, state: "done", why: undefined, lively: carriedLively(s.lively) } : null);

/** Start a run: every finished stretch not yet told that has something of theirs. A tap during a run returns it. */
export function startStory(tripId: string, me: string): Promise<Started> {
  const key = `${me}:${tripId}`;
  const busy = starting.get(key);
  if (busy) return busy;
  let run: Promise<void> | null = null;
  const job = (async (): Promise<Started> => {
    const st = await storyState(tripId, me);
    if (st.story && st.latest) {
      const status = statusOf(st.latest);
      if (status === "writing") return { id: st.story.id, started: false, writing: true };
      if (status === "stopped") { await restStory(st.story); return { id: st.story.id, started: true, stopped: true }; }
    }
    if (!st.next.length) {
      if (st.story) return { id: st.story.id, started: false };
      const anyToday = st.m.days.some((d) => !st.finished.includes(d) && hasContent(st.m, d));
      return st.finished.length && !anyToday ? { error: NOTHING_WORDS, status: 400, none: "nothing" } : { error: NO_DAY_WORDS, status: 400, none: "no-day" };
    }
    const now = new Date().toISOString();
    const story = st.story || await prisma.tripSummary.create({ data: { tripId, travelerId: me, kind: STORY_KIND, spanKind: "trip", spanFrom: st.next[0].from, spanTo: st.next[st.next.length - 1].to } });
    const both = holdsLively(st.sections);
    const kept = st.sections.map(carried).filter((s): s is Stretch => !!s);
    const fresh = st.next.map((p) => writingStretch(p, st.m, now, both));
    const sections = [...kept, ...fresh].sort((a, b) => a.from.localeCompare(b.from));
    const v = await newVersion(story.id, { how: st.latest ? "new-days" : "first", ask: null, sections, m: st.m });
    run = runVersion(v.id, story);
    return { id: story.id, started: true };
  })().catch((e): Started => { console.warn("[trip-story] start:", e?.message || e); return { error: NOT_SENT, status: 500, none: "nothing" }; });
  starting.set(key, job);
  // (held while the run it began goes on, so a tap meanwhile returns this run; let go the moment it ends, so a tap after
  // is judged afresh)
  const release = () => { if (starting.get(key) === job) starting.delete(key); };
  void job.then(() => (run ? run.finally(release) : release()));
  return job;
}

/** Tell one stretch again ("Tell these days again", "Try again" on one Scout couldn't tell): only when its notes or
 *  photos changed since it was told, or it could not be told. Its earlier telling shows while it is told again, and
 *  stays if the new telling fails. A story that holds a lively telling tells it in both voices again. */
export async function retellStretch(story: StoryRow, key: string): Promise<{ id: string; started: boolean; writing?: boolean }> {
  const st = await storyState(story.tripId, story.travelerId);
  if (!st.latest) return { id: story.id, started: false };
  if (statusOf(st.latest) === "writing") return { id: story.id, started: false, writing: true };
  const s = st.sections.find((x) => x.key === key);
  if (!s) return { id: story.id, started: false };
  const days = datesFrom(s.from, s.to);
  const changed = hasTelling(s) && markOf(st.m, days) !== s.mark;
  const livelyFailed = s.lively?.state === "couldnt";
  if (!(s.state === "couldnt" || changed || livelyFailed)) return { id: story.id, started: false };
  const now = new Date().toISOString();
  const both = holdsLively(st.sections);
  const sections = st.sections.map((x) => {
    if (x.key !== key) return carried(x);
    // (only its lively telling failed and nothing changed: only that is told again)
    if (s.state !== "couldnt" && !changed) return { ...x, lively: writingLively(now, x.lively) };
    return { ...x, state: "writing" as const, at: now, why: undefined, lively: both ? writingLively(now, x.lively) : null };
  }).filter((x): x is Stretch => !!x);
  const v = await newVersion(story.id, { how: "again", ask: key, sections, m: st.m });
  void runVersion(v.id, story);
  return { id: story.id, started: true };
}

/** "Tell it lively" (POST /:id/voice): every done stretch with no lively telling, told lively, as a run */
export async function startLively(story: StoryRow): Promise<{ id: string; started: boolean; writing?: boolean; stopped?: boolean }> {
  const st = await storyState(story.tripId, story.travelerId);
  if (!st.latest) return { id: story.id, started: false };
  const status = statusOf(st.latest);
  if (status === "writing") return { id: story.id, started: false, writing: true };
  if (status === "stopped") { await restStory(story); return { id: story.id, started: true, stopped: true }; }
  // (a stretch Scout couldn't tell again still reads its earlier telling: that one is told lively too)
  const want = (s: Stretch) => s.state !== "writing" && hasTelling(s) && !hasLively(s);
  if (!st.sections.some(want)) return { id: story.id, started: false };
  const now = new Date().toISOString();
  const sections = st.sections.map(carried).filter((x): x is Stretch => !!x).map((x) => (want(x) ? { ...x, lively: writingLively(now, x.lively) } : x));
  const v = await newVersion(story.id, { how: "voice", ask: "lively", sections, m: st.m });
  void runVersion(v.id, story);
  return { id: story.id, started: true };
}

/** "Try again" on a run that stopped partway: what it had not settled, in the same version */
export async function restStory(story: StoryRow): Promise<{ id: string; started: boolean; writing?: boolean }> {
  const v = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: story.id }, orderBy: { number: "desc" } });
  if (!v || v.status !== "writing") return { id: story.id, started: false };
  if (running.has(v.id) || statusOf(v) === "writing") return { id: story.id, started: false, writing: true };
  await prisma.tripSummaryVersion.update({ where: { id: v.id }, data: { updatedAt: new Date() } });
  void runVersion(v.id, story);
  return { id: story.id, started: true };
}

async function newVersion(summaryId: string, o: { how: string; ask: string | null; sections: Stretch[]; m: Material }) {
  const last = await prisma.tripSummaryVersion.findFirst({ where: { summaryId }, orderBy: { number: "desc" }, select: { number: true } });
  return prisma.tripSummaryVersion.create({ data: { summaryId, number: (last?.number || 0) + 1, status: "writing", how: o.how, ask: o.ask,
    sections: o.sections as any, leftOut: [] as any,
    noteIds: o.m.notes.filter((n) => n.source !== "scout-answer").map((n) => ({ id: n.id, h: n.h, d: n.day })) as any,
    photoIds: o.m.photos.map((p) => ({ id: p.id, d: p.dayDate })) as any } });
}

/** The stretch as its plain telling settles */
export function settledStretch(s: Stretch, r: TellResult, mark: string, at: string): Stretch {
  if (r.ok) return { ...s, state: "done", blocks: r.blocks, short: r.short, told: r.told, mark, at, why: undefined };
  // (told again and failed: the earlier telling it showed while it was told stays, as it was)
  if (hasTelling(s)) return { ...s, state: "couldnt", why: r.why, at };
  // (never told: no lively telling waits on it)
  return { ...s, state: "couldnt", why: r.why, blocks: [], short: null, told: null, at, lively: null };
}
/** The stretch as its lively telling settles */
export function settledLively(s: Stretch, r: TellResult, at: string): Stretch {
  const was = s.lively;
  if (r.ok) return { ...s, lively: { state: "done", blocks: r.blocks, short: r.short, told: r.told, at } };
  return { ...s, lively: { state: "couldnt", blocks: was?.blocks || [], short: was?.short ?? null, told: was?.told ?? null, at, why: r.why } };
}

const failed = (key: string, voice: Voice): TellResult => ({ ok: false, why: "down", report: { key, voice, calls: 0, seconds: 0, measures: [], edited: false, tripPlan: false, checks: [], code: [], cut: 0, raised: 0, promoted: 0, notSure: 0, cutLog: [], mended: 0,
  short: { calls: 0, checks: [], code: [], fallback: false, removed: 0, replaced: 0, added: 0, log: [] } } });

/** Tell what a version marks "writing", stretch by stretch in day order (each plain, then lively), then mark it done */
function runVersion(versionId: string, story: Pick<StoryRow, "id" | "tripId" | "travelerId">): Promise<void> {
  const busy = running.get(versionId);
  if (busy) return busy;
  const job = (async () => {
    const m = await loadAll(story.tripId, story.travelerId);
    const sources = await storySourcesFor(story.tripId, m.person);
    const touch = () => prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { updatedAt: new Date() } }).catch(() => undefined);
    const noteCity: Record<string, string | null> = {};
    for (const n of m.notes) if (n.city && !noteCity[n.day]) noteCity[n.day] = n.city;
    const read = async () => stretchesOf(await prisma.tripSummaryVersion.findUnique({ where: { id: versionId }, select: { sections: true } }));
    const write = async (key: string, f: (s: Stretch) => Stretch) => {
      const next = (await read()).map((x) => (x.key === key ? f(x) : x));
      await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { sections: next as any } });
    };
    const first = await read();
    const keys = first.map((s) => s.key).sort();
    // the trip plan, once, before the first stretch this run writes (none to write: no call)
    let tripPlan: string | undefined;
    if (first.some((s) => s.state === "writing" || s.lively?.state === "writing")) {
      try {
        const fin = await finishedDays(story.tripId, m.person, m.days, new Date());
        const days = await planDaysFor(story.tripId, m.person, fin.days, noteCity);
        const people = m.roster?.length ? m.roster : m.people;
        const t = await planTrip(tripPlanInput({ person: firstName(m.person), people, days: fin.days, plan: days, m }), { call: storyCaller, onStep: touch });
        if (t.ok) tripPlan = t.words;
        const n = (k: number, w: string) => `${k} ${w}${k === 1 ? "" : "s"}`;
        console.log(`[trip-story] trip plan: ${t.ok ? `made (${n(t.plan.days.length, "day")}, ${n(t.plan.threads.length, "thread")})` : `not made (${t.why}); the stretches are told without it`} in ${t.seconds} s`);
      } catch {
        console.warn("[trip-story] trip plan: not made (error); the stretches are told without it");
      }
    }
    for (const key of keys) {
      for (const voice of ["plain", "lively"] as Voice[]) {
        const all = await read();
        const s = all.find((x) => x.key === key);
        if (!s) break;
        if (voice === "plain" ? s.state !== "writing" : s.lively?.state !== "writing") continue;
        // (a lively telling waits on its plain one: none told, none to tell lively)
        if (voice === "lively" && !hasTelling(s)) { await write(key, (x) => ({ ...x, lively: null })); continue; }
        const days = datesFrom(s.from, s.to);
        let r: TellResult;
        try {
          const plan = await planDaysFor(story.tripId, m.person, days, noteCity);
          const before = all.filter((x) => x.to < s.from && x.state !== "writing" && hasTelling(x)).sort((a, b) => a.from.localeCompare(b.from))
            .map((x) => (voice === "lively" && x.lively && hasTelling(x.lively) ? { ...x, blocks: x.lively.blocks } : x));
          const x = await gatherStretch({ tripId: story.tripId, key, from: s.from, to: s.to, days, personName: m.person, first: firstName(m.person), m, plan, sources, soFar: storySoFar(before), people: m.roster?.length ? m.roster : m.people });
          r = await tellStory(x, { call: storyCaller, voice, onStep: touch, tripPlan });
        } catch (e: any) {
          console.warn(`[trip-story] ${key} ${voice}:`, e?.message || e);
          r = failed(key, voice);
        }
        const at = new Date().toISOString();
        await write(key, (x) => (voice === "plain" ? settledStretch(x, r, markOf(m, days), at) : settledLively(x, r, at)));
        if (r.ok) console.log(`[trip-story] ${key} ${voice} told: calls=${r.report.calls} seconds=${r.report.seconds} cut=${r.report.cut} short=${r.report.short.fallback ? "from the story" : r.report.short.calls} tripPlan=${r.report.tripPlan ? "yes" : "no"}`);
      }
    }
    await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { status: "done" } });
  })().catch((e) => { console.warn("[trip-story] run:", e?.message || e); }).finally(() => running.delete(versionId));
  running.set(versionId, job);
  return job;
}
