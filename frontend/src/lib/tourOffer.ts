/**
 * The day's mint waits for the tour's offer (Batch 162, Dec 9 2026; the learning walk's plan, item 3). A new person's
 * first open went to the Face ID card and then to the day's mint, so "Want a quick look around?" was met only on a second
 * open the same day, and one of the two walkers never met it on arrival. Now the offer follows the setup cards in the
 * same visit (lib/visitAsks `passVisitAsk`), and the mint holds back until the offer has been answered once: "Show me
 * around", "Next time" and "No thanks" each count.
 *
 * The wait has an end: 20 minutes after this phone first held a mint back, the mint shows whatever the offer did (the
 * leaving card had the visit, Wander opened on another screen, no signal). A mint is never lost to an offer that
 * doesn't come.
 *
 * An offer Wander closed on is still open (the walk of Batch 162: a new person closed Safari on the offer; a minute later the
 * mint came in its place and the offer was gone for the day). This phone keeps when the offer went up until one of its
 * three buttons is tapped. For the next 12 hours it is the same offer: back on the next opening, not counted again, and
 * the mint waits for it as it did the first time.
 */
export type Tour = { offers: number; lastAt?: string; status?: "taken" | "declined" };

export const MINT_WAITS_AT_MOST = 20 * 60_000;
/** Fired when this phone's copy of the tour's record changes, and when an offer is answered */
export const TOUR_CHANGED = "wander:tour-changed";
export const TOUR_OFFER_OPEN = "wander:tour-offer-open";
export const tourKey = (id: string) => `wander:tour:${id}`;
const firstWaitKey = (id: string) => `wander:mint-waits-for-tour:${id}`;
export const OFFER_STAYS_OPEN = 12 * 60 * 60_000;
const unansweredKey = (id: string) => `wander:tour-unanswered:${id}`;
/** The offer went up on this phone */
export function offerUp(id: string, now = Date.now()) {
  try { localStorage.setItem(unansweredKey(id), String(now)); } catch { /* private window */ }
}
/** One of its three buttons was tapped */
export function offerAnswered(id: string) {
  try { localStorage.removeItem(unansweredKey(id)); } catch { /* private window */ }
}
/** An offer went up on this phone in the last 12 hours and no button was tapped */
export function offerLeftOpen(id: string | null | undefined, now = Date.now()): boolean {
  if (!id) return false;
  try { const at = Number(localStorage.getItem(unansweredKey(id))); return at > 0 && now - at < OFFER_STAYS_OPEN; } catch { return false; }
}

/**
 * Whether the mint holds back now.
 * @param tour this phone's copy of the person's tour record; null when it holds none yet
 * @param offerOpen an offer is on Home, not yet answered
 * @param firstWaitAt when this phone first held a mint back for this person; null if it never has
 */
export function mintWaits(tour: Tour | null, offerOpen: boolean, firstWaitAt: number | null, now: number): boolean {
  if (firstWaitAt !== null && now - firstWaitAt >= MINT_WAITS_AT_MOST) return false;
  if (offerOpen) return true;
  if (tour?.status) return false;
  return !tour || !(tour.offers > 0);
}

/** The same, read from what this phone keeps; the first wait's time is kept here. False when the phone can keep nothing
 *  (a private window): the mint shows as it always did. */
export function mintWaitsForTour(id: string | null | undefined, now = Date.now()): boolean {
  if (!id) return false;
  try {
    let tour = JSON.parse(localStorage.getItem(tourKey(id)) || "null") as Tour | null;
    // (the old one-time card, already seen on this phone: that was the first offer, as WelcomeOnce reads it)
    if (!tour && localStorage.getItem("wander:welcome-seen") === "1") tour = { offers: 1 };
    const open = sessionStorage.getItem(TOUR_OFFER_OPEN) === "1" || offerLeftOpen(id, now);
    const kept = Number(localStorage.getItem(firstWaitKey(id)));
    const first = kept > 0 ? kept : null;
    const waits = mintWaits(tour, open, first, now);
    if (waits && first === null) localStorage.setItem(firstWaitKey(id), String(now));
    return waits;
  } catch { return false; }
}

/**
 * Who has the rest of a visit when a setup card (Face ID, the Home Screen steps) finishes: the tour's offer while the
 * mint still waits for it, else the day's mint (Batch 223, Dec 18 2026). Ken, tour finished long ago, said "Not now" to
 * Face ID; the visit went to the tour, nobody took it, and the mint showed anyway over the card's place. The mint's own
 * rule decides, so the two never disagree.
 */
export function askAfterSetup(id: string | null | undefined, now = Date.now()): "tour" | "egg" {
  return mintWaitsForTour(id, now) ? "tour" : "egg";
}

export function tourChanged() {
  try { window.dispatchEvent(new Event(TOUR_CHANGED)); } catch { /* no window */ }
}
