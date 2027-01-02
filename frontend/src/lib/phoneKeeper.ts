/**
 * One keeper, nothing to set up (Batch 263; Ken, Dec 31 2026: "think creatively about the kind of thing I would want to
 * see offline, and then treat that as a use case to optimize around"). While Wander is open, signed in, with a trip and
 * signal, it brings this phone's copy up to date, in order:
 *   1. the person's notes, read as the Notes screen reads them (a note Scout kept is on the phone before Notes is opened);
 *   2. every paper they may see (lib/keptPapers.ts; papers for a border keep their own copy, untouched);
 *   3. the plan's days from today on: each read a day's page makes, through the service worker, so the screens find
 *      the saved copy with no signal (the screens read as they always have);
 *   4. a note of when it finished and what it holds, for "With no signal" (components/PhoneHolds.tsx).
 * It runs 3 s after Wander opens; on `online`; 2 s after the last of a paper, a change or a plan arriving; and otherwise
 * at most once in 30 minutes. One run at a time, one read at a time. It never throws, never shows an error and never
 * blocks a screen. It never touches the vault, never reads with a vault token, and never keeps Scout's answers.
 */
import { api } from "./api";
import { keepCopy, savedCopy, type TripNote } from "./tripNotes";
import { keepPapers, savedKept } from "./keptPapers";
import { guideData, PLAN_ARRIVED } from "./guideData";
import { phonePerson } from "./offlineStore";
import type { Papers } from "./papers";
import { resting, onAwake } from "./resting";

/** Said on `window` each time the keeper has written something new (detail { tripId }) */
export const PHONE_KEPT = "wander:phone-kept";
/** Said on `window` to open "With no signal" */
export const PHONE_HOLDS = "wander:phone-holds";
/** Scout's button for "With no signal": not an address, the sheet opens over the screen (ChatBubble's openScreen) */
export const PHONE_HOLDS_PATH = "with-no-signal";
export const openPhoneHolds = () => window.dispatchEvent(new Event(PHONE_HOLDS));

/** What the keeper last finished with, per person and trip */
export interface PhoneKept {
  /** when it last finished */
  at: string;
  /** the person's own notes on the phone */
  notes: number;
  /** papers (not for a border) the phone holds, and how many they may see */
  papers: number;
  papersOf: number;
  /** days from today on whose reads were saved, of how many, and when */
  days: number;
  daysOf: number;
  daysAt?: string;
  /** the phrase card's read was saved too */
  phrases: boolean;
}
const keyOf = (tripId: string) => `wander:phone-kept:${phonePerson()}/${tripId}`;
export function phoneKept(tripId: string): PhoneKept | null {
  try { const s = localStorage.getItem(keyOf(tripId)); return s ? (JSON.parse(s) as PhoneKept) : null; } catch { return null; }
}
function note(tripId: string, k: PhoneKept) {
  try { localStorage.setItem(keyOf(tripId), JSON.stringify(k)); } catch { /* a full phone: the sheet says what it finds */ }
}
const announce = (tripId: string) => { try { window.dispatchEvent(new CustomEvent(PHONE_KEPT, { detail: { tripId } })); } catch { /* no window */ } };

const signedIn = () => { try { return !!localStorage.getItem("wander_token"); } catch { return false; } };
const theTrip = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
const online = () => typeof navigator === "undefined" || navigator.onLine !== false;
const dateIn = (tz?: string | null) => { try { return new Date().toLocaleDateString("en-CA", { timeZone: tz || undefined }); } catch { return new Date().toISOString().slice(0, 10); } };

/** The reads a day's page, Today and Now make for one date (Batch 263's W0 listed them), and the trip-wide ones only a
 *  day's page makes. Home's own reads are made by Home. Never a read the service worker refuses to keep. Not a day's
 *  papers list (`/papers/trip/<id>?date=`): the worker keeps an answer by its address, not by person, so a list saved for
 *  one person could be shown to the next on a slow network; a day's papers come from the person's own copy instead
 *  (lib/keptPapers papersOnPhone). */
export const dayReads = (tripId: string, date: string) => [
  `/guide/day-moments/${tripId}/${date}`, `/day-choices/${tripId}?date=${date}`, `/weather/trip/${tripId}/day/${date}`,
];
export const tripReads = (tripId: string) => [
  `/guide/day-summaries/${tripId}`, `/guide/day-panels/${tripId}`, `/guide/apple-guides/${tripId}`, `/guide/pictures/${tripId}`,
  `/people/${tripId}`, `/weather/trip/${tripId}/watch`, `/weather/trip/${tripId}/days`, `/phrases/trip/${tripId}?every=1`,
];
const MAX_DAYS = 14;

/** Bring this phone up to date for one trip. `days`: warm the days ahead too. */
export async function keepPhoneCurrent(tripId: string, days = true): Promise<void> {
  if (!tripId || !signedIn() || !online()) return;
  const was = phoneKept(tripId);
  const k: PhoneKept = { at: was?.at || "", notes: was?.notes ?? 0, papers: was?.papers ?? 0, papersOf: was?.papersOf ?? 0, days: was?.days ?? 0, daysOf: was?.daysOf ?? 0, ...(was?.daysAt ? { daysAt: was.daysAt } : {}), phrases: !!was?.phrases };
  let plan: Awaited<ReturnType<typeof guideData>> | null = null;
  try { plan = await guideData(tripId); } catch { /* the plan's own copy is the screens' */ }
  const tz = plan?.trip?.timeZone || null;
  // (today: the earlier of the trip's date and this phone's, so a day still being lived somewhere is never skipped)
  const today = [dateIn(tz), dateIn()].sort()[0];

  // 1. Notes
  try {
    const list = await api.get<TripNote[]>(`/trip-notes/trip/${tripId}`);
    if (Array.isArray(list)) { keepCopy(tripId, list); k.notes = list.filter((n) => n.mine).length; }
  } catch { k.notes = (savedCopy(tripId)?.notes || []).filter((n) => n.mine).length; }
  if (!online()) return;

  // 2. Papers (the keeper's own read: never a saved answer, sw.ts)
  try {
    const list = await api.get<Papers>(`/papers/trip/${tripId}?phone=1`);
    if (list && Array.isArray(list.papers)) {
      const idx = await keepPapers(tripId, list, today, { onEach: () => {
        // (each paper as it lands: "It's on this phone now" can be said the moment it is)
        void savedKept(tripId).then((i) => { if (i) { note(tripId, { ...k, papers: countHeld(i), papersOf: i.wanted }); announce(tripId); } });
      } });
      if (idx) { k.papers = countHeld(idx); k.papersOf = idx.wanted; }
    }
  } catch { /* what the phone had stays */ }
  if (!online()) { if (k.at) note(tripId, k); return; }

  // 3. The days ahead, through the service worker (only when it is in charge: otherwise nothing would be saved)
  const sw = typeof navigator !== "undefined" && !!navigator.serviceWorker?.controller;
  if (days && sw && plan) {
    const dates = [...new Set((plan.days || []).map((d) => String(d.date).slice(0, 10)))].filter((d) => d >= today).sort().slice(0, MAX_DAYS);
    let done = 0, phrases = false;
    for (const path of tripReads(tripId)) {
      try { await api.get(path); if (path.includes("/phrases/")) phrases = true; } catch { /* one read short; the rest go on */ }
      if (!online()) break;
    }
    for (const d of dates) {
      let whole = true;
      for (const path of dayReads(tripId, d)) {
        try { await api.get(path); } catch { whole = false; }
        if (!online()) break;
      }
      if (!online()) break;
      if (whole) done++;
    }
    k.days = done; k.daysOf = dates.length; k.daysAt = new Date().toISOString(); k.phrases = phrases;
  }
  k.at = new Date().toISOString();
  note(tripId, k);
  announce(tripId);
}
const countHeld = (i: { rows: { file: boolean; version: string; paper: { version?: string; createdAt: string } }[] }) =>
  i.rows.filter((r) => r.file && r.version === String(r.paper.version || r.paper.createdAt)).length;

const HALF_HOUR = 30 * 60_000;
/** Start keeping this phone current; returns the stop. Mounted once, while someone is signed in (App). */
export function startPhoneKeeper(): () => void {
  let running = false, again = false, againDays = false, wait: ReturnType<typeof setTimeout> | null = null;
  let lastRun = 0, lastDays = 0, pendingDays = false;
  const run = async (days: boolean) => {
    if (running) { again = true; againDays ||= days; return; }
    // (nobody looking at the page: nothing asked; leaving rest runs `back`, and the stream's catch-up runs `soon`)
    if (resting()) return;
    const tripId = theTrip();
    if (!tripId || !signedIn() || !online()) return;
    running = true;
    // (the days ahead: at open, when the signal comes back, when a plan arrives, and otherwise at most once in 30 minutes)
    const withDays = days || Date.now() - lastDays >= HALF_HOUR;
    try { await keepPhoneCurrent(tripId, withDays); } catch { /* never a word on screen */ }
    lastRun = Date.now();
    if (withDays) lastDays = lastRun;
    running = false;
    if (again) { const d = againDays; again = false; againDays = false; schedule(2000, d); }
  };
  const schedule = (ms: number, days: boolean) => {
    pendingDays ||= days;
    if (wait) clearTimeout(wait);
    wait = setTimeout(() => { wait = null; const d = pendingDays; pendingDays = false; void run(d); }, ms);
  };
  const soon = () => schedule(2000, false);
  const withDays = () => schedule(2000, true);
  const back = () => { if (document.visibilityState === "visible" && Date.now() - lastRun >= HALF_HOUR) schedule(1000, true); };
  window.addEventListener("online", withDays);
  window.addEventListener("wander:papers-changed", soon);
  window.addEventListener("wander:data-changed", soon);
  window.addEventListener("wander:trip-switched", withDays);
  window.addEventListener(PLAN_ARRIVED, withDays);
  document.addEventListener("visibilitychange", back);
  const stopAwake = onAwake(back);
  const every = setInterval(() => { if (!resting() && Date.now() - lastRun >= HALF_HOUR) schedule(0, true); }, 5 * 60_000);
  // (3 s after the first screen is drawn: the first open is never slowed)
  schedule(3000, true);
  return () => {
    if (wait) clearTimeout(wait);
    clearInterval(every);
    stopAwake();
    window.removeEventListener("online", withDays);
    window.removeEventListener("wander:papers-changed", soon);
    window.removeEventListener("wander:data-changed", soon);
    window.removeEventListener("wander:trip-switched", withDays);
    window.removeEventListener(PLAN_ARRIVED, withDays);
    document.removeEventListener("visibilitychange", back);
  };
}
