/**
 * The Guide's day-by-day data for a trip, fetched once and shared.
 *
 * Home warms it as soon as the trip is known, so tapping a day opens instantly; the Day screen
 * reads it. The service worker also keeps these responses, so they survive a lost signal.
 */

import { api } from "./api";
import { notePlanTrip } from "./planTrip";
import { resting, onAwake } from "./resting";
import type { Trip, Day, Accommodation } from "./types";

export interface GuideItem {
  id: string;
  /** where the line is in her sheet: each tab and its cells (backend sources.ts spotsOf) — for "Open this spot" */
  spots?: { tab: string; a1s: string[] }[];
  date: string | null;
  time: string | null;
  endTime: string | null;
  timeZone: string | null;
  kind: string;
  title: string;
  detail: string | null;
  forWhom: string | null;
  place: string | null;
  confirmation: string | null;
  link: string | null;
  source: string;
  /** A deadline that can be done over several days: its first day (YYYY-MM-DD) */
  windowStart?: string | null;
  /** An opening (E1): the clock time on windowStart, "HH:MM" on the row's own timeZone. A row with it opens at that moment; its date is the day of the thing itself */
  windowStartTime?: string | null;
  /** Where the row came from ("plan:leg:x" for a plan's line; an opening's ends ":opens") */
  sourceRef?: string | null;
  /** A day-plan block's time exactly as she wrote it ("~8:30–9:15", "Morning") */
  timeText?: string | null;
  /** Her order within the reading — a day plan is shown in this order, not re-sorted by clock */
  sortOrder?: number;
  /** A plan trip only: the words the plan gives for finding this line's place photo (its `photoPlaces`) */
  photoPlace?: string;
  /** A plan trip only: the "HH:MM" a new reading of the plan moved this line from, sent until the line's day is over
   *  (backend services/timeMoved; absent on every other line) */
  timeWas?: string;
}

export interface GuideStatus {
  /** (plan: built from a plan, not a sheet; planSources: a plan trip's source names; S2d) */
  current: { sourceName: string; importedAt: string; plan?: boolean; planSources?: string[]; /** (Dec 4 2026) nights the plan has people in a city with no hotel chosen yet */ openNights?: unknown } | null;
  /** This person's own days on the trip (YYYY-MM-DD), from the server; null or missing: the trip's own days */
  mine?: { from: string | null; to: string | null } | null;
}

export type Stay = Accommodation & { checkInDate?: string | null; checkOutDate?: string | null; forWhom?: string | null; /** The plan holds this stay as tentative (Ken, Dec 3 2026) */ tentative?: boolean; /** The plan file's key for this stay; its check-in and check-out rows carry it ("plan:stay:<key>:in") */ planKey?: string | null };

export interface TripGuideData {
  trip: Trip & { timeZone?: string | null };
  days: Day[];
  items: GuideItem[];
  stays: Stay[];
  status: GuideStatus | null;
  /** True when there was no signal and this is the phone's saved copy */
  fromSavedCopy?: boolean;
  savedAt?: string;
}

/** A trip built from a plan is remembered the moment its status arrives, before any screen is handed the data (S2d) */
function noteStatus(tripId: string, status: GuideStatus | null) {
  // (a saved copy from before this build has no answer: it says nothing either way)
  if (status?.current && typeof status.current.plan === "boolean") notePlanTrip(tripId, status.current.plan, status.current.planSources, status.current.openNights);
}

const cache = new Map<string, Promise<TripGuideData>>();
const savedKey = (tripId: string) => `wander:guide-copy:${tripId}`;

// ── The plan not on this phone yet (Batch 232p) ──
// Reader-13 (Batch 232o, 2a and 3d): a person whose phone held no copy of the plan and whose request for it failed got
// the whole group's trip as their own (its route on the map, its calendar, its dates), no word that the plan was missing,
// and nothing asked for it again until something else redrew the screens. The lead's ruling, Dec 20 2026: nothing of the
// whole group's is shown as theirs until their own plan is in hand; one sentence says the plan has not reached the phone
// and that Wander keeps trying; it asks again with no tap, and when the plan comes every screen becomes theirs.
/** Said on `window` when the plan of a trip reaches a phone that had none and had been refused it: detail { tripId } */
export const PLAN_ARRIVED = "wander:plan-arrived";
/** Trips whose plan reached this phone in this visit (a full storage may keep no copy; the plan is still in hand) */
const here = new Set<string>();
/** Trips whose plan was refused with no copy on the phone, still waiting */
const refused = new Set<string>();
/** The plan of this trip is on this phone: fetched in this visit, or a copy kept from before */
export function planInHand(tripId: string): boolean {
  if (here.has(tripId)) return true;
  try { return !!localStorage.getItem(savedKey(tripId)); } catch { return false; }
}
/** The phone has no copy and the last request for the plan failed: the person is told, and Wander keeps asking */
export function planRefused(tripId: string): boolean {
  return refused.has(tripId) && !planInHand(tripId);
}
/** When it asks again, in seconds after the refusal; then every half minute while Wander is in front, and at once when the
 *  phone comes back online or Wander comes back to the front */
export const ASK_AGAIN_AFTER = [2, 5, 15];
const EVERY_AFTER = 30;
const asking = new Map<string, () => void>();
function keepAsking(tripId: string) {
  if (asking.has(tripId)) return;
  // (never while nobody is looking at the page, lib/resting: leaving rest asks at once)
  const tryNow = () => { if (!refused.has(tripId)) { stop(); return; } if (resting()) return; guideData(tripId).catch(() => { /* asked again later */ }); };
  const timers = ASK_AGAIN_AFTER.map((s) => setTimeout(tryNow, s * 1000));
  const every = setInterval(() => { if (typeof document === "undefined" || document.visibilityState === "visible") tryNow(); }, EVERY_AFTER * 1000);
  const onShow = () => { if (document.visibilityState === "visible") tryNow(); };
  if (typeof window !== "undefined") window.addEventListener("online", tryNow);
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", onShow);
  const stopAwake = onAwake(tryNow);
  const stop = () => {
    for (const t of timers) clearTimeout(t);
    clearInterval(every);
    stopAwake();
    if (typeof window !== "undefined") window.removeEventListener("online", tryNow);
    if (typeof document !== "undefined") document.removeEventListener("visibilitychange", onShow);
    asking.delete(tripId);
  };
  asking.set(tripId, stop);
}

// ── A plan that changed reaches an open Wander (Batch 232q, P2) ──
// A reader walking as a traveler (Dec 20 2026): the 5:00 PM tour moved to 6:00 PM, and his open Wander read 5:00 PM on
// the day page and Home half an hour later ("I would have herded my family to the lobby at 4:45"). The phone kept
// the first copy it fetched for the whole life of the page. Now: when Wander comes back to the front (if it last asked
// more than a minute ago) and every 5 minutes while it stays in front, it asks the plan's status; a newer plan replaces
// the kept copy and PLAN_ARRIVED (detail { tripId, changed: true }) is said, so the screens redraw where the person is.
// Offline or refused: what is shown stays, and it asks again at the next turn. Nothing is said on screen about asking.
/** How often it asks while Wander stays in front, and how long away before coming back to the front asks */
export const ASK_STATUS_EVERY_MS = 5 * 60_000;
export const ASK_AFTER_AWAY_MS = 60_000;
/** The plan's import time of the copy each trip's screens were handed */
const heldAt = new Map<string, string>();
let lastAsked = 0;
let watching = false;
const importedAtOf = (d: { status?: GuideStatus | null } | null | undefined) => d?.status?.current?.importedAt || null;
const newer = (a: string | null | undefined, than: string) => !!a && Date.parse(a) > Date.parse(than);
/** Ask whether a newer plan is on the server for each trip this page holds; fetch it, keep it, and say so */
export async function checkForNewerPlan(): Promise<string[]> {
  lastAsked = Date.now();
  if (watching) nextTurn();
  const changed: string[] = [];
  for (const [tripId, held] of [...heldAt]) {
    let status: GuideStatus | null = null;
    try { status = await api.get<GuideStatus>(`/guide/status/${tripId}`); } catch { continue; }
    if (!newer(importedAtOf({ status }), held)) continue;
    try {
      const fresh = await load(tripId);
      if (fresh.fromSavedCopy) continue;
      cache.set(tripId, Promise.resolve(fresh));
      changed.push(tripId);
      if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(PLAN_ARRIVED, { detail: { tripId, changed: true } }));
    } catch { /* asked again at the next turn */ }
  }
  return changed;
}
/** The next ask, 5 minutes after the last one; in the background it waits, and coming back to the front asks */
let turn: ReturnType<typeof setTimeout> | null = null;
function nextTurn() {
  if (turn) clearTimeout(turn);
  turn = setTimeout(() => {
    // (nor while nobody is looking at a page in front, lib/resting: leaving rest asks, as coming back to the front does)
    if (document.visibilityState === "visible" && !resting()) checkForNewerPlan().catch(() => { /* next turn */ });
    else nextTurn();
  }, ASK_STATUS_EVERY_MS);
}
function watchForNewerPlan() {
  if (watching || typeof window === "undefined" || typeof document === "undefined") return;
  watching = true;
  lastAsked = Date.now();
  nextTurn();
  const back = () => {
    if (document.visibilityState === "visible" && Date.now() - lastAsked > ASK_AFTER_AWAY_MS) checkForNewerPlan().catch(() => { /* next turn */ });
  };
  document.addEventListener("visibilitychange", back);
  onAwake(back);
}

// ── A line whose time moved says so for a day (Batch 232q, P2b) ──
// "6:00 PM · was 5:00 PM" in the line's own time place, on the day page and Home, for 24 hours. Worked out on this phone
// at the moment a newer plan replaces the copy it kept, and only when it is certain: the same day, the same title
// character for character, the same people, exactly one such line in the old copy and one in the new, and a different
// time. Anything less certain says nothing. A phone that never held the old time has the plan reader's own record
// instead (`timeWas` on the line, until its day is over), and Scout is handed that same record (movedFrom, below).
const movedKey = (tripId: string) => `wander:moved:${tripId}`;
export const MOVED_SAID_FOR_MS = 24 * 3_600_000;
type Moved = { date: string; title: string; who: string; from: string; to: string; at: number };
const dayOf = (i: { date?: string | null }) => (i.date || "").slice(0, 10);
const whoOf = (i: { forWhom?: string | null }) => (i.forWhom || "").trim().replace(/\s+/g, " ");
function readMoved(tripId: string): Moved[] {
  try { const v = JSON.parse(localStorage.getItem(movedKey(tripId)) || "[]"); return Array.isArray(v) ? v : []; } catch { return []; }
}
/** The lines whose time moved between the copy this phone kept and the newer plan, kept with when they were seen */
export function noteMovedLines(tripId: string, before: GuideItem[], after: GuideItem[], now = Date.now()) {
  const sameName = (list: GuideItem[], i: GuideItem) => list.filter((x) => dayOf(x) === dayOf(i) && x.title === i.title);
  const found: Moved[] = [];
  for (const i of after) {
    if (!i.time || !dayOf(i)) continue;
    const olds = sameName(before, i), news = sameName(after, i);
    if (olds.length !== 1 || news.length !== 1) continue;
    const o = olds[0];
    if (!o.time || o.time === i.time || whoOf(o) !== whoOf(i)) continue;
    found.push({ date: dayOf(i), title: i.title, who: whoOf(i), from: o.time, to: i.time, at: now });
  }
  const kept = readMoved(tripId).filter((m) => now - m.at < MOVED_SAID_FOR_MS && !found.some((f) => f.date === m.date && f.title === m.title && f.who === m.who));
  const all = [...kept, ...found];
  try { if (all.length) localStorage.setItem(movedKey(tripId), JSON.stringify(all)); else localStorage.removeItem(movedKey(tripId)); } catch { /* full: nothing said */ }
}
/**
 * The time a line had before the plan moved it. First what this phone saw itself (under a day old, the line still at the
 * new time); else what the plan's reader recorded (`timeWas`, the eleven-moment walk's moment 8: a person who opened
 * Wander only after the change saw the new time alone), until the line's day is over on its own clock.
 */
export function movedFrom(tripId: string, i: { date?: string | null; title: string; forWhom?: string | null; time?: string | null; timeWas?: string | null; timeZone?: string | null }, now = Date.now()): string | null {
  if (!i.time) return null;
  const m = readMoved(tripId).find((x) => x.date === dayOf(i) && x.title === i.title && x.who === whoOf(i) && x.to === i.time && now - x.at < MOVED_SAID_FOR_MS);
  if (m) return m.from;
  if (!i.timeWas || i.timeWas === i.time || !dayOf(i)) return null;
  let today = "";
  try { today = new Date(now).toLocaleDateString("en-CA", { timeZone: i.timeZone || undefined }); } catch { today = new Date(now).toISOString().slice(0, 10); }
  return today <= dayOf(i) ? i.timeWas : null;
}

async function load(tripId: string): Promise<TripGuideData> {
  watchForNewerPlan();
  try {
    const [trip, days, items, stays, status] = await Promise.all([
      api.get<TripGuideData["trip"]>(`/trips/${tripId}`),
      api.get<Day[]>(`/days/trip/${tripId}`),
      api.get<GuideItem[]>(`/guide/items/${tripId}`),
      api.get<Stay[]>(`/accommodations/trip/${tripId}`),
      api.get<GuideStatus>(`/guide/status/${tripId}`).catch(() => null),
    ]);
    const data = { trip, days, items, stays, status };
    noteStatus(tripId, status);
    // (a newer plan than the copy this phone kept: what moved, before the copy is replaced; P2b, above)
    try {
      const kept = JSON.parse(localStorage.getItem(savedKey(tripId)) || "null") as TripGuideData | null;
      const was = importedAtOf(kept), now = importedAtOf(data);
      if (kept && Array.isArray(kept.items) && was && now && newer(now, was)) noteMovedLines(tripId, kept.items, items);
    } catch { /* an unreadable copy: nothing said */ }
    // Keep a copy on the phone: the plan must open with no signal
    try { localStorage.setItem(savedKey(tripId), JSON.stringify({ ...data, savedAt: new Date().toISOString() })); } catch { /* storage full */ }
    here.add(tripId);
    { const at = importedAtOf(data); if (at && !newer(heldAt.get(tripId), at)) heldAt.set(tripId, at); }
    if (refused.delete(tripId)) {
      asking.get(tripId)?.();
      // (the promise is cached before anyone hears this, so each screen that asks again gets this same copy)
      queueMicrotask(() => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(PLAN_ARRIVED, { detail: { tripId } })); });
    }
    return data;
  } catch (err) {
    try {
      const raw = localStorage.getItem(savedKey(tripId));
      if (raw) {
        const copy = JSON.parse(raw) as TripGuideData; noteStatus(tripId, copy.status);
        // (the copy's import time: once the signal is back, a newer plan is fetched at the next turn)
        const at = importedAtOf(copy); if (at && !heldAt.has(tripId)) heldAt.set(tripId, at);
        return { ...copy, fromSavedCopy: true };
      }
    } catch { /* unreadable copy */ }
    if (!here.has(tripId)) { refused.add(tripId); keepAsking(tripId); }
    throw err;
  }
}

/** This phone's last copy, at once (null if none) — for what rarely changes and must come without waiting (the
 *  "You leave in N days" card: on a slow signal it came seconds late, over whatever she'd started; Oct 10) */
export function savedGuideData(tripId: string): TripGuideData | null {
  try { const raw = localStorage.getItem(savedKey(tripId)); if (!raw) return null; const copy = JSON.parse(raw) as TripGuideData; noteStatus(tripId, copy.status); return { ...copy, fromSavedCopy: true }; } catch { return null; }
}

/** Start (or reuse) loading a trip's Guide data. A failed load is forgotten so the next call retries. */
export function guideData(tripId: string): Promise<TripGuideData> {
  let p = cache.get(tripId);
  if (!p) {
    p = load(tripId);
    cache.set(tripId, p);
    // A failure, or a saved copy used for lack of signal, is forgotten so the next look tries fresh
    p.then((d) => { if (d.fromSavedCopy) cache.delete(tripId); }, () => cache.delete(tripId));
  }
  return p;
}

/** Home calls this once the trip is known, so a tapped day opens at once. */
export function warmGuideData(tripId: string) {
  guideData(tripId).catch(() => { /* the Day screen will retry and explain */ });
}
