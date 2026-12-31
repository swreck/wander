/**
 * Runs and versions of Scout's story (Batch 264, plan section 2.3). One story per person on a trip: a TripSummary of kind
 * "story". A run (one tap, or Scout's trip_summary) makes a NEW version: it copies forward every stretch already told,
 * adds the stretches it will tell as "writing", and settles each as it finishes: "done", or "couldnt" with the earlier
 * telling of those days kept when there was one. The version is "writing" until every stretch of the run settled, then
 * "done". A version is never overwritten by another run; a second tap during a run returns that run. updatedAt is
 * touched before and after every model call; a version left "writing" six minutes without a touch reads "stopped"
 * (one call may take five), and "Try again" (rest) tells the stretches it had not settled, in the same version.
 * Stretches the run tells are told one after another, each handed the one before it (THE STORY SO FAR).
 */
import prisma from "../../db.js";
import { planDaysFor } from "../day.js";
import { loadAll, firstName, hashOf, type Material } from "../material.js";
import { storySourcesFor } from "../../guide/storySources.js";
import { gatherStretch, storySoFar } from "./sources.js";
import { tellStory, type TellResult } from "./tell.js";
import { appCaller } from "./call.js";
import { packStretches, finishedDays, type Planned } from "./stretches.js";
import { datesFrom } from "./words.js";
import type { Stretch } from "./types.js";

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
export const hasTelling = (s: Stretch) => s.blocks.some((b) => b.type === "para");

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
/** For tests: the run of a version, finished */
export const settled = (versionId: string) => running.get(versionId) || Promise.resolve();
const starting = new Map<string, Promise<Started>>();

export type Started = { id: string; started: boolean; writing?: boolean; stopped?: boolean } | { error: string; status: number; none: "nothing" | "no-day" };

const writingStretch = (p: { key: string; from: string; to: string; cities: string[] }, m: Material, now: string): Stretch =>
  ({ key: p.key, from: p.from, to: p.to, cities: p.cities, state: "writing", blocks: [], told: null, mark: markOf(m, datesFrom(p.from, p.to)), at: now });
/** A stretch carried into a new version: told, or kept from an earlier telling after a failed one */
const carried = (s: Stretch): Stretch | null => (s.state === "done" && hasTelling(s) ? s : s.state === "couldnt" && hasTelling(s) ? { ...s, state: "done", why: undefined } : null);

/** Start a run: every finished stretch not yet told that has something of theirs. A second tap during a run returns it. */
export function startStory(tripId: string, me: string): Promise<Started> {
  const key = `${me}:${tripId}`;
  const busy = starting.get(key);
  if (busy) return busy;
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
    const kept = st.sections.map(carried).filter((s): s is Stretch => !!s);
    const fresh = st.next.map((p) => writingStretch(p, st.m, now));
    const sections = [...kept, ...fresh].sort((a, b) => a.from.localeCompare(b.from));
    const v = await newVersion(story.id, { how: st.latest ? "new-days" : "first", ask: null, sections, m: st.m });
    void runVersion(v.id, story, fresh.map((s) => s.key));
    return { id: story.id, started: true };
  })().catch((e): Started => { console.warn("[trip-story] start:", e?.message || e); return { error: NOT_SENT, status: 500, none: "nothing" }; })
    .finally(() => setTimeout(() => starting.delete(key), 2000));
  starting.set(key, job);
  return job;
}

/** Tell one stretch again ("Tell these days again", "Try again" on one Scout couldn't tell): only when its notes or
 *  photos changed since it was told, or it could not be told. Its earlier telling shows while it is told again, and
 *  stays if the new telling fails. */
export async function retellStretch(story: StoryRow, key: string): Promise<{ id: string; started: boolean; writing?: boolean }> {
  const st = await storyState(story.tripId, story.travelerId);
  if (!st.latest) return { id: story.id, started: false };
  if (statusOf(st.latest) === "writing") return { id: story.id, started: false, writing: true };
  const s = st.sections.find((x) => x.key === key);
  if (!s) return { id: story.id, started: false };
  const days = datesFrom(s.from, s.to);
  const changed = hasTelling(s) && markOf(st.m, days) !== s.mark;
  if (!(s.state === "couldnt" || changed)) return { id: story.id, started: false };
  const now = new Date().toISOString();
  const sections = st.sections.map((x) => (x.key === key ? { ...x, state: "writing" as const, at: now, why: undefined } : carried(x))).filter((x): x is Stretch => !!x);
  const v = await newVersion(story.id, { how: "again", ask: key, sections, m: st.m });
  void runVersion(v.id, story, [key]);
  return { id: story.id, started: true };
}

/** "Try again" on a run that stopped partway: the stretches it had not settled, in the same version */
export async function restStory(story: StoryRow): Promise<{ id: string; started: boolean; writing?: boolean }> {
  const v = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: story.id }, orderBy: { number: "desc" } });
  if (!v || v.status !== "writing") return { id: story.id, started: false };
  if (running.has(v.id) || statusOf(v) === "writing") return { id: story.id, started: false, writing: true };
  await prisma.tripSummaryVersion.update({ where: { id: v.id }, data: { updatedAt: new Date() } });
  void runVersion(v.id, story, stretchesOf(v).filter((s) => s.state === "writing").map((s) => s.key));
  return { id: story.id, started: true };
}

async function newVersion(summaryId: string, o: { how: string; ask: string | null; sections: Stretch[]; m: Material }) {
  const last = await prisma.tripSummaryVersion.findFirst({ where: { summaryId }, orderBy: { number: "desc" }, select: { number: true } });
  return prisma.tripSummaryVersion.create({ data: { summaryId, number: (last?.number || 0) + 1, status: "writing", how: o.how, ask: o.ask,
    sections: o.sections as any, leftOut: [] as any,
    noteIds: o.m.notes.filter((n) => n.source !== "scout-answer").map((n) => ({ id: n.id, h: n.h, d: n.day })) as any,
    photoIds: o.m.photos.map((p) => ({ id: p.id, d: p.dayDate })) as any } });
}

/** The stretch as it settles */
export function settledStretch(s: Stretch, r: TellResult, mark: string, at: string): Stretch {
  if (r.ok) return { ...s, state: "done", blocks: r.blocks, told: r.told, mark, at, why: undefined };
  // (told again and failed: the earlier telling it showed while it was told stays, as it was)
  if (hasTelling(s)) return { ...s, state: "couldnt", why: r.why, at };
  return { ...s, state: "couldnt", why: r.why, blocks: [], told: null, at };
}

/** Tell the stretches `keys` of a version, one after another, then mark the version done */
function runVersion(versionId: string, story: Pick<StoryRow, "id" | "tripId" | "travelerId">, keys: string[]): Promise<void> {
  const busy = running.get(versionId);
  if (busy) return busy;
  const job = (async () => {
    const m = await loadAll(story.tripId, story.travelerId);
    const sources = await storySourcesFor(story.tripId, m.person);
    const touch = () => prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { updatedAt: new Date() } }).catch(() => undefined);
    const noteCity: Record<string, string | null> = {};
    for (const n of m.notes) if (n.city && !noteCity[n.day]) noteCity[n.day] = n.city;
    const order = [...keys].sort();
    for (const key of order) {
      const v = await prisma.tripSummaryVersion.findUnique({ where: { id: versionId }, select: { sections: true } });
      const all = stretchesOf(v);
      const s = all.find((x) => x.key === key);
      if (!s || s.state !== "writing") continue;
      const days = datesFrom(s.from, s.to);
      let r: TellResult;
      try {
        const plan = await planDaysFor(story.tripId, m.person, days, noteCity);
        const before = all.filter((x) => x.to < s.from && x.state !== "writing" && hasTelling(x)).sort((a, b) => a.from.localeCompare(b.from));
        const x = await gatherStretch({ tripId: story.tripId, key, from: s.from, to: s.to, days, personName: m.person, first: firstName(m.person), m, plan, sources, soFar: storySoFar(before) });
        r = await tellStory(x, { call: appCaller, onStep: touch });
      } catch (e: any) {
        console.warn(`[trip-story] ${key}:`, e?.message || e);
        r = { ok: false, why: "down", report: { key, calls: 0, seconds: 0, measures: [], checks: [], code: [], cut: 0, cutLog: [] } };
      }
      const now = await prisma.tripSummaryVersion.findUnique({ where: { id: versionId }, select: { sections: true } });
      const next = stretchesOf(now).map((x) => (x.key === key ? settledStretch(x, r, markOf(m, days), new Date().toISOString()) : x));
      await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { sections: next as any } });
      if (r.ok) console.log(`[trip-story] ${key} told: calls=${r.report.calls} seconds=${r.report.seconds} cut=${r.report.cut}`);
    }
    await prisma.tripSummaryVersion.update({ where: { id: versionId }, data: { status: "done" } });
  })().catch((e) => { console.warn("[trip-story] run:", e?.message || e); }).finally(() => running.delete(versionId));
  running.set(versionId, job);
  return job;
}
