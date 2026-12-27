/**
 * lib/firstSteps, read from what this phone holds (Batch 229, behind the start-simple switch): the trip's copy, the
 * visit's ask, Scout's ask's memory. Used by the day's WanderMint (it gives way to Scout's ask on a visit that is
 * Scout's ask's) and by the tour (its words, by where this person is in their own trip).
 */
import { savedGuideData } from "./guideData";
import { myDays } from "./planScreens";
import { livedDay } from "./dayZone";
import { canOfferNudge } from "./buzz";
import { nudgeMayShow, nudgeShownOn, tourOwedHere, stoppedHere, stageOf } from "./firstSteps";
import { visitAsk, visitAskPassedTo } from "./visitAsks";
import { usedNow } from "./used";
import { tipNow } from "../components/ScoutTip";
import { START_SIMPLE } from "./startSimple";
import { nightlyAskHourCome } from "./homeFirst";

const lastTrip = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };

function ownNow(tripId: string | null) {
  const copy = tripId ? savedGuideData(tripId) : null;
  if (!copy || !copy.days.length) return null;
  const dates = copy.days.map((d) => String(d.date).slice(0, 10)).sort();
  const today = livedDay(copy.days, copy.trip.timeZone || "Asia/Tokyo").date;
  const own = myDays(copy.status?.mine, dates[0], dates[dates.length - 1]);
  return { today, own, from: copy.status?.mine?.from ?? null };
}

/** The trip's date now, when it is one of this person's days on which Scout's nightly ask may come (as Home reads it:
 *  their own days, the last aside); null otherwise */
export function nudgeTodayHere(tripId: string | null = lastTrip()): string | null {
  const o = ownNow(tripId);
  return o && o.today >= o.own.first && o.today < o.own.last ? o.today : null;
}

/** Scout's nightly ask may show on this visit, as Home will decide it. On the new Home the ask stands in Scout's card
 *  only from 5 PM on the phone's clock (components/EveningNudgeOffer, the same function). Batch 255: read without the
 *  hour, an ask that would not come before 5 PM held the day's WanderMint, Face ID's card and the tour's later offers
 *  back on every visit; production's record showed Larisa no mint on five of Dec 21 to 28. `hour`: the phone's hour */
export function nudgeDueHere(id: string | null | undefined, tripId: string | null = lastTrip(), hour: number = new Date().getHours()): boolean {
  if (START_SIMPLE && !nightlyAskHourCome(hour)) return false;
  const today = nudgeTodayHere(tripId);
  if (!today) return false;
  const held = visitAsk();
  if (held && held !== "nudge") return false;
  return nudgeMayShow({ canOffer: canOfferNudge(today), tourOwed: tourOwedHere(id), shownOn: nudgeShownOn(), today, heldByIt: held === "nudge" && !visitAskPassedTo() });
}

/** A tip of Scout's is due on this visit (components/ScoutTip decides it the same way: it is drawn only on Home, under
 *  Scout's card, so never the "ask" tip. Batch 232m: read without that, a tip that never came held the day's mint and
 *  Face ID's card back on every visit) */
export function tipDueHere(me: string | null | undefined, id: string | null | undefined, tripId: string | null = lastTrip()): boolean {
  return !!me && !!id && !!tripId && !!tipNow(tripId, me, usedNow(id), true);
}

/** One of a new person's first steps has this visit, or is owed it: the tour's offer, a tour left midway to pick up,
 *  Scout's nightly ask or a tip. Face ID's card gives way to them and follows their answer (lib/firstSteps). */
export function firstStepDueHere(me: string | null | undefined, id: string | null | undefined): boolean {
  return tourOwedHere(id) || !!stoppedHere(id) || nudgeDueHere(id) || tipDueHere(me, id);
}

/** Scout's nightly ask or a tip has this visit (the tour's second and third offers wait for them) */
export function askOrTipDueHere(me: string | null | undefined, id: string | null | undefined): boolean {
  return nudgeDueHere(id) || tipDueHere(me, id);
}

/** Where this person is in their own part of the trip now; "during" when the phone can't tell */
export function stageHere(tripId: string | null = lastTrip()): "before" | "during" {
  const o = ownNow(tripId);
  return o ? stageOf(o.today, o.own.first) : "during";
}
