/**
 * The day's short story on this phone (Ken, Dec 5 2026; server: routes/eggs.ts). The next days' stories are kept here,
 * so a first open with no signal still shows today's. What happened to the card is sent to the server (Ken: "a way
 * afterwards to check whether/when they saw eggs"); sent later if the phone has no signal, from a small queue.
 */
import { api } from "./api";
import { phoneToday } from "./leavingSoon";

// more: the page the card's "More?" opens (Ken, Dec 5 2026) (one of the two pages the story was checked on); absent on a card kept from before it
export type EggCardData = { day: string; id: string; text: string; cityId: string | null; more?: string };
type Cache = { off: boolean; cards: EggCardData[] };
export type EggDayState = { opened?: number; shown?: number; done?: boolean; laterAt?: number; reshown?: boolean; failed?: boolean;
  /** how many times today it faded with no finger on it (Batch 232r round two: two, and it is done for the day) */
  fades?: number };
export type EggKind = "opened" | "shown" | "held" | "closed" | "faded" | "later" | "reshown" | "stopped" | "started" | "failed" | "more";

const cacheKey = (tripId: string) => `wander:eggs:${tripId}`;
const dayKey = (tripId: string, day: string) => `wander:egg:${tripId}:${day}`;
const QUEUE = "wander:egg-queue";
/** "Later" brings it back on an open at least this long after */
export const LATER_MS = 15 * 60_000;

const read = <T,>(k: string): T | null => { try { return JSON.parse(localStorage.getItem(k) || "null") as T | null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or off */ } };

export const eggCache = (tripId: string) => read<Cache>(cacheKey(tripId));
export const eggDay = (tripId: string, day: string): EggDayState => read<EggDayState>(dayKey(tripId, day)) || {};
export const setEggDay = (tripId: string, day: string, s: EggDayState) => write(dayKey(tripId, day), s);
export const eggToday = () => phoneToday();

/** Today's card from what this phone holds, or null */
export function cachedCard(tripId: string, day = eggToday()): EggCardData | null {
  const c = eggCache(tripId);
  return c && !c.off ? c.cards.find((x) => x.day === day) || null : null;
}

/** Should today's card be shown on this open? Never shown today; or shown and cut short (Wander was left before the
 *  card faded or was closed, so nobody finished reading it: Part C, Dec 9 2026; it used to be gone for the day); or put
 *  off with "Later" at least 15 minutes ago and not shown again since. */
export function dueNow(s: EggDayState, now = Date.now()): boolean {
  if (s.done) return false;
  if (!s.shown || !s.laterAt) return true;
  return !s.reshown && now - s.laterAt >= LATER_MS;
}

// Where a mint is kept, said on the card for a person's first three (the learning walk, Dec 8 2026: the card left with
// no word on it, and a new person looked for the mint in History). The days it was said on are kept on the phone.
export const KEPT_SAID_ON = 3;
const keptKey = (tripId: string) => `wander:egg-kept:${tripId}`;
export function keptLineDue(tripId: string, day: string): boolean {
  const days = read<string[]>(keptKey(tripId)) || [];
  return days.includes(day) || days.length < KEPT_SAID_ON;
}
export function keptLineSaid(tripId: string, day: string) {
  const days = read<string[]>(keptKey(tripId)) || [];
  if (!days.includes(day)) write(keptKey(tripId), [...days, day]);
}

/** The next days' stories from the server, kept on the phone */
export async function fetchEggs(tripId: string, day = eggToday()): Promise<Cache | null> {
  const r = await api.get<Cache>(`/eggs/trip/${tripId}/upcoming?today=${day}`).catch(() => null);
  if (!r || !Array.isArray(r.cards)) return null;
  const c = { off: !!r.off, cards: r.cards };
  write(cacheKey(tripId), c);
  return c;
}

/** Tell the server what happened (queued while there's no signal) */
export function eggEvent(tripId: string, day: string, kind: EggKind, eggId?: string | null, reason?: string) {
  const q = read<any[]>(QUEUE) || [];
  q.push({ tripId, day, kind, eggId: eggId || null, reason, at: Date.now() });
  write(QUEUE, q.slice(-60));
  flushEggEvents();
}
let flushing = false;
export async function flushEggEvents() {
  if (flushing || navigator.onLine === false) return;
  flushing = true;
  try {
    let q = read<any[]>(QUEUE) || [];
    while (q.length) {
      const e = q[0];
      // (`at`: when it happened on the phone, so a card seen with no signal shows Ken the right time once it's sent)
      const ok = await api.post(`/eggs/trip/${e.tripId}/event`, { day: e.day, kind: e.kind, eggId: e.eggId, reason: e.reason, at: e.at }).then(() => true).catch((err: any) => (err?.status >= 400 && err?.status < 500));
      if (!ok) break;
      q = (read<any[]>(QUEUE) || []).slice(1);
      write(QUEUE, q);
    }
  } finally { flushing = false; }
}

/** Switch the stories off or on for this person (the card's "Want these to stop?" and Settings) */
export function setEggsOff(tripId: string, off: boolean) {
  const c = eggCache(tripId);
  if (c) write(cacheKey(tripId), { ...c, off });
  eggEvent(tripId, eggToday(), off ? "stopped" : "started");
  // (Batch 159: Settings' switch hears it. A mint stopped while Settings was open left the switch reading on)
  try { window.dispatchEvent(new CustomEvent("wander:eggs-off", { detail: { tripId, off } })); } catch { /* no window */ }
}

// The card stays long enough to read once at an easy pace: 3 seconds to notice it, then 0.4 of a second for each word,
// and never under 8 seconds (Batch 165: the fresh walk timed 8.3 s on about 40 words, "most people get through it once").
// The line about where mints are kept, when the card carries it, counts as nine more words.
export const FADE_AT_LEAST_MS = 8000;
// (and never over 30 seconds: Batch 232r, the lead, "a WanderMint that has risen and is not touched leaves by itself
// after 30 seconds". A card of two sentences fades in about 20)
export const FADE_AT_MOST_MS = 30_000;
const KEPT_LINE_WORDS = 9;
export function fadeAfterMs(text: string, keptLine: boolean): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length + (keptLine ? KEPT_LINE_WORDS : 0);
  return Math.min(FADE_AT_MOST_MS, Math.max(FADE_AT_LEAST_MS, 3000 + 400 * words));
}

// When one may rise (Batch 232r, Q10). A fresh reader met a mint sliding up over a day's page while he checked a time,
// and on the new Home it covered the papers card and the day's first lines. Ken (Dec 19 2026): a WanderMint is "a quick
// Easter egg you can enjoy and ignore. actually taking a permanent screen real estate is insane." So: never on a day
// page; never in a screen's first six seconds (counted again from a new screen, from Wander coming back to the front,
// and from Scout's panel or another card going away: components/EggCard); never while the person scrolls or types.
// (Batch 232r PART TWO, the lead's ruling: on Home only, both Homes, never on Notes, Budget or any other screen)
// (Batch 255: six seconds; the minute reached no one, production's record Dec 21 to 28)
export const QUIET_SCREEN_MS = 6_000;
/** A scroll or a key this recent means the person is still at it */
export const STILL_MS = 2_000;
export type RiseState = { path: string; screenSince: number; lastScroll: number; lastKey: number; typing: boolean;
  /** a box on the screen holds words the person has not saved or sent (Batch 232r round two: the fresh reader saw a mint
   *  rise 2 seconds after Ken stopped typing a note he had not saved) */
  wordsWaiting?: boolean };
export function mintMayRise(s: RiseState, now = Date.now()): boolean {
  if (s.path !== "/") return false;
  if (now - s.screenSince < QUIET_SCREEN_MS) return false;
  if (s.typing || s.wordsWaiting) return false;
  return now - s.lastScroll >= STILL_MS && now - s.lastKey >= STILL_MS;
}
/** Untouched this many times in a day, it is done for that day (Batch 232r round two, the lead: "it may come once more
 *  that day") */
export const UNTOUCHED_FADES_A_DAY = 2;
/** Its time to read is up. Untouched, it has only faded: not done for the day, it waits for another open (the lead,
 *  Batch 232r: "it is not lost, and it does not count as seen"), once; the second untouched fade ends its day. A finger
 *  held it first: done, as before. */
export function afterFade(s: EggDayState, touched: boolean): EggDayState {
  if (touched) return { ...s, done: true };
  const fades = (s.fades || 0) + 1;
  return fades >= UNTOUCHED_FADES_A_DAY ? { ...s, fades, done: true } : { ...s, fades };
}
