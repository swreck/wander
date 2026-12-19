/**
 * One ask per visit (Oct 10 audit — Julie's next open stacked the full-screen "You leave in 4 days" card, then Home's
 * "Want a quick look…" offer, then Scout's packing offer; Ken: "a first impression cannot cause confusion"). The leaving
 * card goes first (it's for today only); the "Show me around" offer waits until the card has decided, and stays away
 * on a visit the card showed — not counted as one of its three offers. Scout's own first word only shows when someone
 * opens Scout, so it never interrupts. A "visit" is the next 20 minutes: an iPhone can keep the app's session for days,
 * and a session-long rule would hold the tour offer back every day the card shows.
 */
const KEY = "wander:visit-ask";
const VISIT = 20 * 60_000;
type Held = { name: string; at: number; then?: string };
let taken: Held | null = null;
let leavingSettled = false;
const waiting = new Set<() => void>();

function held(now: number): Held | null {
  let t = taken;
  try { const s = localStorage.getItem(KEY); if (s) t = JSON.parse(s); } catch { /* private window: this page's memory */ }
  return t && now - t.at < VISIT ? t : null;
}
/** Who has this visit's ask ("leaving" | "tour"), if anyone */
export function visitAsk(now = Date.now()): string | null {
  return held(now)?.name ?? null;
}
/** Take this visit's ask; false when something else already has it (and hasn't passed it on to this one) */
export function takeVisitAsk(name: string, now = Date.now()): boolean {
  const h = held(now);
  if (h && h.name !== name && h.then !== name) return false;
  taken = { name, at: now };
  try { localStorage.setItem(KEY, JSON.stringify(taken)); } catch { /* private window: this page's memory */ }
  return true;
}
/**
 * A card that has finished hands the rest of this visit to one other ask (Batch 162, Dec 9 2026: a new person's first
 * visit went to "Set up Face ID", so the tour's offer waited for a second open, and one of two walkers never met it on
 * arrival). Only `to` may take it; every other ask still finds the visit taken. Nothing happens unless `from` holds the
 * visit now.
 */
export const VISIT_ASK_PASSED = "wander:visit-ask-passed";
export function passVisitAsk(from: string, to: string, now = Date.now()): boolean {
  const h = held(now);
  if (!h || h.name !== from) return false;
  taken = { name: h.name, at: h.at, then: to };
  try { localStorage.setItem(KEY, JSON.stringify(taken)); } catch { /* private window: this page's memory */ }
  try { window.dispatchEvent(new Event(VISIT_ASK_PASSED)); } catch { /* no window */ }
  return true;
}
/** The ask a finished card handed this visit to, while that ask hasn't taken it yet (Batch 223: a mint handed the
 *  visit waits for the screen to change, so one card never swaps for another under a thumb) */
export function visitAskPassedTo(now = Date.now()): string | null {
  const h = held(now);
  return h && h.then && h.then !== h.name ? h.then : null;
}
/** The leaving card has decided for this visit (shown or not) */
export function leavingCardSettled() {
  leavingSettled = true;
  for (const f of [...waiting]) f();
  waiting.clear();
}
export const isLeavingCardSettled = () => leavingSettled;
export function onLeavingCardSettled(f: () => void): () => void {
  if (leavingSettled) { f(); return () => {}; }
  waiting.add(f);
  return () => { waiting.delete(f); };
}

/** Face ID's card is waiting for the tour's offer to be answered (Batch 229, behind the start-simple switch: the tour
 *  comes first on a new person's first visit, and the card follows its answer). The tour hands the visit to it. */
let faceIdAfterTour = false;
export const faceIdWaitsForTour = () => faceIdAfterTour;
export function setFaceIdWaitsForTour(on: boolean) { faceIdAfterTour = on; }
/** Whether one of a new person's first steps has this visit or is owed it (lib/firstStepsHere `firstStepDueHere`, handed
 *  in by components/EggCard: imported here directly it would reorder the switch-off build) */
let firstStep: (me: string | null | undefined, id: string | null | undefined) => boolean = () => false;
export const firstStepDue = (me: string | null | undefined, id: string | null | undefined) => firstStep(me, id);
export function setFirstStepCheck(f: typeof firstStep) { firstStep = f; }
/** …and whether Scout's nightly ask or a tip has this visit: the tour's second and third offers wait for them */
let askOrTip: typeof firstStep = () => false;
export const askOrTipDue = (me: string | null | undefined, id: string | null | undefined) => askOrTip(me, id);
export function setAskOrTipCheck(f: typeof firstStep) { askOrTip = f; }

/** The "Set up Face ID" card comes next, after the leaving card and before the tour offer: how they'll get in matters
 *  more than a tour (Oct 10 re-audit: in iPhone Safari the tour offer and the Face ID card showed together, and in the
 *  Home Screen app the Face ID card sat under the leaving card). It takes the visit's ask as "faceid" when it shows. */
let faceIdSettled = false;
const faceIdWaiting = new Set<() => void>();
export function faceIdCardSettled() {
  faceIdSettled = true;
  for (const f of [...faceIdWaiting]) f();
  faceIdWaiting.clear();
}
export const isFaceIdCardSettled = () => faceIdSettled;
export function onFaceIdCardSettled(f: () => void): () => void {
  if (faceIdSettled) { f(); return () => {}; }
  faceIdWaiting.add(f);
  return () => { faceIdWaiting.delete(f); };
}
