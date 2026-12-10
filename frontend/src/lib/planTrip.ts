/**
 * Which trips are built from a plan (S2d, Nov 17 2026). The server says so when a status or a trip arrives; the phone
 * keeps the answer (ids and their source names, nothing else), so the words on the first draw are the right ones with
 * or without signal. Every read and write of localStorage is guarded: private mode or a full phone reads as "not a plan
 * trip", never as an error.
 */
const KEY = "wander:plan-trips";
const LAST = "wander:last-trip-id";

let known: Record<string, string[]> | null = null;

function load(): Record<string, string[]> {
  if (known) return known;
  known = {};
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const [id, v] of Object.entries(raw)) if (Array.isArray(v)) known[id] = v.filter((s): s is string => typeof s === "string");
    }
  } catch { /* none kept, or unreadable */ }
  return known;
}

/** A night the plan has people in a city with no hotel chosen yet (Dec 4 2026). `from` is the first night, `to` the
 *  morning after the last. Kept under a key of its own, so what the phone already holds about plan trips reads as before. */
export interface OpenNight { city: string; who: string; from: string; to: string }
const OPEN_KEY = "wander:plan-open-nights";
let knownOpen: Record<string, OpenNight[]> | null = null;
const isDay = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Only whole entries: a city, the people, and a first night before the morning after the last */
function wholeOpenNights(list: unknown): OpenNight[] {
  if (!Array.isArray(list)) return [];
  const out: OpenNight[] = [];
  for (const o of list) {
    if (!o || typeof o !== "object") continue;
    const { city, who, from, to } = o as Record<string, unknown>;
    if (typeof city === "string" && city.trim() && typeof who === "string" && who.trim() && isDay(from) && isDay(to) && from < to) out.push({ city: city.trim(), who: who.trim(), from, to });
  }
  return out;
}

function loadOpen(): Record<string, OpenNight[]> {
  if (knownOpen) return knownOpen;
  knownOpen = {};
  try {
    const raw = JSON.parse(localStorage.getItem(OPEN_KEY) || "{}");
    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      for (const [id, v] of Object.entries(raw)) { const list = wholeOpenNights(v); if (list.length) knownOpen[id] = list; }
    }
  } catch { /* none kept, or unreadable */ }
  return knownOpen;
}

/** No list (an answer that carries none) keeps what the phone has; a list replaces it; a trip that is no plan trip keeps none. */
function noteOpenNights(tripId: string, plan: boolean, openNights: unknown) {
  if (plan && openNights === undefined) return;
  const all = loadOpen();
  const list = plan ? wholeOpenNights(openNights) : [];
  if (JSON.stringify(all[tripId] || []) === JSON.stringify(list)) return;
  if (list.length) all[tripId] = list; else delete all[tripId];
  try { localStorage.setItem(OPEN_KEY, JSON.stringify(all)); } catch { /* private or full: memory still holds it */ }
}

/** The server's answer for a trip. `sources` are only kept for a plan trip; `openNights` too (the status answer carries them). */
export function notePlanTrip(tripId: string | null | undefined, plan: boolean | undefined, sources?: string[] | null, openNights?: unknown) {
  if (!tripId || plan === undefined) return;
  noteOpenNights(tripId, plan, openNights);
  const all = load();
  if (plan) {
    const list = Array.isArray(sources) ? sources.filter((s) => typeof s === "string") : all[tripId] || [];
    if (all[tripId] && JSON.stringify(all[tripId]) === JSON.stringify(list)) return;
    all[tripId] = list;
  } else {
    if (!(tripId in all)) return;
    delete all[tripId];
  }
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* private or full: memory still holds it */ }
}

const openTrip = (): string | null => { try { return localStorage.getItem(LAST); } catch { return null; } };

/** Is this trip (the open one when none is named) built from a plan? */
/** Whether this phone has opened a trip before. A Home Screen app's first open hasn't: it keeps nothing Safari kept. */
export const phoneHasOpenedATrip = (): boolean => !!openTrip();

export function isPlanTrip(tripId?: string | null): boolean {
  const id = tripId || openTrip();
  return !!id && id in load();
}

/** The plan's own source names ("Larisa's notes", "Backroads' itinerary"), in the order the server gave them */
export function planSourcesOf(tripId?: string | null): string[] {
  const id = tripId || openTrip();
  return id ? load()[id] || [] : [];
}

/** The nights the plan has people in a city with no hotel chosen yet, for this trip (the open one when none is named) */
export function openNightsOf(tripId?: string | null): OpenNight[] {
  const id = tripId || openTrip();
  return id ? loadOpen()[id] || [] : [];
}

/** For tests: forget what this module holds in memory, so the next read comes from localStorage again */
export function forgetPlanTripsInMemory() { known = null; knownOpen = null; }
