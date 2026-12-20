/**
 * A new person's first visits (Batch 229, behind the start-simple switch). Ken (Dec 19 2026): "Make sure it can orient
 * a new user to capabilities and guide early use." The first judge (Dec 19) found the tour of the bar first offered on a
 * new person's fifth visit, after Face ID's card, a WanderMint and Scout's nightly ask twice, and the phrases tip never
 * shown: Scout's ask came back on every visit it was left unanswered.
 *
 * The order, one offer a visit: the tour's offer on the first visit; Scout's nightly ask on a later one; then a tip.
 * - The tour is owed until its offer has been made once. Face ID's card, Scout's ask and the tips wait while it is owed.
 *   Face ID's card is a setup step: it follows the tour's answer in the same visit, one card at a time, as it led the
 *   tour before.
 * - Scout's ask shows on one visit a day at most: left unanswered, it stays for that visit and comes back the next day.
 * - The day's WanderMint gives way to Scout's ask or a tip on a visit that is theirs, and follows their answer.
 * - A tour left midway (the app closed, the page reloaded) is offered again where it stopped, once.
 * Pure, with this phone's memory read by the small helpers at the end. Tests: backend/tests/start-simple-229-phone.test.ts.
 */
import { tourKey, type Tour } from "./tourOffer";

/** The tour's offer has never been made to this person, and they have not answered it anywhere */
export function tourOwed(tour: Tour | null): boolean {
  return !tour || (!tour.status && !(tour.offers > 0));
}

export interface NudgeNow {
  /** the phone can ask and this person has not decided (lib/buzz canOfferNudge) */
  canOffer: boolean;
  tourOwed: boolean;
  /** the trip's date it last showed on this phone; null if never */
  shownOn: string | null;
  /** the trip's date now */
  today: string;
  /** this visit is Scout's ask's: it showed in this visit and has not been answered */
  heldByIt: boolean;
}
/** Scout's nightly ask may show now */
export function nudgeMayShow(n: NudgeNow): boolean {
  if (!n.canOffer || n.tourOwed) return false;
  return n.shownOn !== n.today || n.heldByIt;
}

export interface MintNow {
  tourOwed: boolean;
  /** Scout's nightly ask may show on this visit */
  nudgeDue: boolean;
  /** a tip is due on this visit */
  tipDue: boolean;
  /** this visit was handed to the mint, or the mint already has it */
  mintsVisit: boolean;
}
/** The day's WanderMint holds back on this visit */
export function mintGivesWay(m: MintNow): boolean {
  if (m.tourOwed) return true;
  // (a tip that is due comes first even on a visit handed to the mint: Batch 230, the second judge's new traveler answered Scout's
  // ask, the ask handed the visit to the mint, and the phrases tip never came. Scout's ask and the mint are not offers)
  if (m.tipDue) return true;
  if (m.mintsVisit) return false;
  return m.nudgeDue;
}

/** Where this person is in their own part of the trip: "before" their first day, or "during" it */
export function stageOf(today: string, ownFrom: string | null | undefined): "before" | "during" {
  return ownFrom && today < ownFrom ? "before" : "during";
}

/** The tour's words for Home and Today on a plan trip, true for where this person is now */
export function tourWords(stage: "before" | "during"): { home: string; today: string } {
  return stage === "before"
    ? {
      home: "Until your trip begins, Home opens on your first day. Then it opens on today: what's next, and where you sleep tonight. Below that is a calendar of the whole trip. Tap any day to see its plan.",
      today: "All of a day in one tap: the plan by the clock, with each place's photo, its map, and “Step through the day”, one stop at a time. Until your trip begins, it opens your first day. During the trip, on a day with times, the “Next” button just above the bar says what's coming and takes you to it, with the way there.",
    }
    : {
      home: "Home opens on today: what's next, and where you sleep tonight. Below that is a calendar of the whole trip. Tap any day to see its plan.",
      today: "All of today in one tap: the plan by the clock, with each place's photo, its map, and “Step through the day”, one stop at a time. On a day with times, the “Next” button just above the bar says what's coming and takes you to it, with the way there.",
    };
}

/** A night of this person's own with no hotel of theirs in the plan (the judge's S2: Home said nothing, and the day
 *  page showed the others' hotel just under "no hotel for you"). Home and the day page say the same thing. */
export const HOME_NO_HOTEL = "The plan doesn't name your hotel yet.";
export function noOwnHotelWords(when: "tonight" | "that night", next: { name: string; from: string } | null): string {
  return `The plan doesn't name your hotel for ${when} yet.${next ? ` Your next hotel in it is ${next.name}, from ${next.from}.` : ""}`;
}
/** The fold over the others' hotels on such a night */
export const othersNightWords = (when: "tonight" | "that night") => `Where the others sleep ${when}`;
/** A day page's lines that are other people's, folded under one row after the person's own (Batch 230: the second
 *  judge's new person scrolled past six lines that were all the others' to find her own night) */
export const othersDayWords = (when: "today" | "this day", n: number) => `What the others do ${when} (${n})`;

/** A tour left midway: the step it stopped on */
export type Stopped = { who: string; step: number; of: number; tab: string };
/** The words of the offer to pick it up again */
export function resumeWords(s: Stopped): string {
  return `You stopped the quick look at the buttons on step ${s.step + 1} of ${s.of}, ${s.tab}. Want to pick up there?`;
}
/** Where to start again in the tour as it is now: the same button if it is still on the bar, else the same step number */
export function resumeAt(s: Stopped, tabs: string[]): number {
  const i = tabs.indexOf(s.tab);
  if (i >= 0) return i;
  return Math.max(0, Math.min(s.step, tabs.length - 1));
}

// ── this phone's memory ──
const STOPPED = "wander:tour-stopped";
const NUDGE_SHOWN = "wander:nudge-shown-on";

/** The tour as this phone holds it for this person; null when it holds nothing */
export function tourHere(id: string | null | undefined): Tour | null {
  if (!id) return null;
  try {
    const t = JSON.parse(localStorage.getItem(tourKey(id)) || "null") as Tour | null;
    if (t) return t;
    if (localStorage.getItem("wander:welcome-seen") === "1") return { offers: 1 };
  } catch { /* private window */ }
  return null;
}
/** The tour is owed to this person, as this phone knows; false when the phone can keep nothing (a private window) */
export function tourOwedHere(id: string | null | undefined): boolean {
  if (!id) return false;
  try { localStorage.getItem("wander:probe"); } catch { return false; }
  return tourOwed(tourHere(id));
}
export function nudgeShownOn(): string | null {
  try { return localStorage.getItem(NUDGE_SHOWN); } catch { return null; }
}
export function markNudgeShown(today: string) {
  try { localStorage.setItem(NUDGE_SHOWN, today); } catch { /* private window */ }
}
export function keepStopped(s: Stopped | null) {
  try { if (s) localStorage.setItem(STOPPED, JSON.stringify(s)); else localStorage.removeItem(STOPPED); } catch { /* private window */ }
}
/** "Pick up there": the tour starts at this step when it is next started (kept for this page only) */
const FROM = "wander:tour-from";
export function startFrom(s: Stopped) {
  try { sessionStorage.setItem(FROM, JSON.stringify(s)); } catch { /* private window: it starts at the first step */ }
}
export function takeStartFrom(): Stopped | null {
  try { const s = JSON.parse(sessionStorage.getItem(FROM) || "null") as Stopped | null; sessionStorage.removeItem(FROM); return s; } catch { return null; }
}
export function stoppedHere(id: string | null | undefined): Stopped | null {
  if (!id) return null;
  try { const s = JSON.parse(localStorage.getItem(STOPPED) || "null") as Stopped | null; return s && s.who === id ? s : null; } catch { return null; }
}
