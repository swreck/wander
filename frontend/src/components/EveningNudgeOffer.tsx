/**
 * Home's ask for Scout's nightly question (Oct 17 2026). Ken, on Scout's evening question: "It's not even reaching me!";
 * to a 9 PM notification for everyone: "Yes, build the request for others"; then: "Ask for notification permission when
 * anyone opens next, e.g., tonight or tomorrow (for today). At that point ask if you can ask each night. Options: yes,
 * no, ask me again tomorrow."
 *
 * On the next opening, during the trip, on a phone that can and hasn't decided (an iPhone lets Wander ask only from a tap,
 * in the app opened from its Home Screen icon): Yes brings the iPhone's own box; No is final; "Ask me again tomorrow"
 * waits for the next trip date. Never on a visit something else has asked in (lib/visitAsks). The same yes lets Scout's
 * answers buzz the phone (lib/buzz) — said in the ask. The server sends the nudge (backend services/eveningNudge.ts).
 */
import { useEffect, useLayoutEffect, useState } from "react";
import { canOfferNudge, declineNudge, nudgeTomorrow, turnOnBuzz } from "../lib/buzz";
import { passVisitAsk, takeVisitAsk, visitAsk, visitAskPassedTo, faceIdWaitsForTour } from "../lib/visitAsks";
import { askAfterSetup } from "../lib/tourOffer";
import { useAuth } from "../contexts/AuthContext";
import { START_SIMPLE } from "../lib/startSimple";
import { nudgeMayShow, nudgeShownOn, markNudgeShown, tourOwedHere } from "../lib/firstSteps";
import { setScoutAsk, scoutAskNow } from "../lib/scoutAsk";
import { nightlyAskHourCome } from "../lib/homeFirst";

const NUDGE_WORDS = "Can I ask you each night what's worth remembering from the day?";
const NUDGE_MORE = "A notification at 9 PM opens your notes for that day. Your phone will also buzz when one of my answers is ready.";
/** The new Home's words (Batch 240: a fresh reader, who had never asked Scout anything, met "one of my answers"): what the
 *  same yes does, plainly. The yes lets the 9 PM question reach the phone, and lets the phone show a notice when Scout's
 *  answer took a while (lib/buzz: an answer of 8 seconds or more) */
const NUDGE_MORE_HOME = "A notification at 9 PM opens your notes for that day. If Scout takes a while to answer a question of yours, your phone will tell you when the answer is ready.";
const NUDGE_DONE = {
  on: "Thank you. At 9 each night, Scout will ask what's worth remembering from the day.",
  off: "Your iPhone said no, so Scout won't ask. To change it later: Settings › Notifications › Wander.",
  failed: "That didn't finish. Wander will try again the next time you open it.",
};

/** `inScout`: on the new Home, the ask stands in Scout's one card at the top (lib/scoutAsk; Batch 236 round three) and
 *  nothing is drawn here; when it shows and what each answer does are the same */
export default function EveningNudgeOffer({ today, className = "", inScout = false }: { today: string | null; className?: string; inScout?: boolean }) {
  const { user } = useAuth();
  // (the new Home: in Scout's card only from 5 PM on the phone's clock, never above the person's day earlier; Batch 240)
  const askHourCome = !inScout || nightlyAskHourCome(new Date().getHours());
  // (decided in the first drawing, so Home doesn't move under a finger; today is null outside the trip)
  // (Batch 229, behind the start-simple switch: after the tour's offer has been made, and on one visit a day at most; left
  // unanswered it stays for its visit and comes back the next day. lib/firstSteps; the first judge met it on every visit)
  const [state, setState] = useState<"offer" | "asking" | "on" | "off" | "failed" | "none">(() =>
    today && askHourCome && (START_SIMPLE
      ? nudgeMayShow({ canOffer: canOfferNudge(today), tourOwed: tourOwedHere(user?.travelerId), shownOn: nudgeShownOn(), today, heldByIt: visitAsk() === "nudge" && !visitAskPassedTo() })
      : canOfferNudge(today)) && (!visitAsk() || visitAsk() === "nudge") ? "offer" : "none");
  useEffect(() => { if (state === "offer") { takeVisitAsk("nudge"); if (START_SIMPLE && today) markNudgeShown(today); } }, [state]);
  // An answer hands the rest of the visit on: to the tour's offer while one is owed (Batch 165: a new person's first open
  // during the trip met this ask, and neither the tour's offer nor the day's WanderMint came that visit; the mint follows
  // the tour's answer), else straight to the day's mint (Batch 223b, as Face ID's card does)
  // (Batch 229, behind the start-simple switch: to Face ID's card first when it gave way to this ask)
  const answered = () => { passVisitAsk("nudge", START_SIMPLE && faceIdWaitsForTour() ? "faceid" : askAfterSetup(user?.travelerId)); };
  const yes = async () => { setState("asking"); setState(await turnOnBuzz()); answered(); };
  const no = () => { declineNudge(); setState("none"); answered(); };
  const tomorrow = () => { nudgeTomorrow(today!); setState("none"); answered(); };
  // (the new Home: handed to Scout's card before the screen is painted, so nothing moves; taken back only if it is ours)
  useLayoutEffect(() => {
    if (!inScout) return;
    if (state === "none") { if (scoutAskNow()?.name === "nudge") setScoutAsk(null); return; }
    const asking = state === "asking";
    setScoutAsk(state === "on" || state === "off" || state === "failed"
      ? { name: "nudge", label: "Scout's nightly question", words: NUDGE_DONE[state], answers: [] }
      : { name: "nudge", label: "Scout's nightly question", words: NUDGE_WORDS, more: NUDGE_MORE_HOME, answers: [
          { words: asking ? "One moment…" : "Yes", onClick: yes, first: true, disabled: asking },
          { words: "No", onClick: no, disabled: asking },
          { words: "Ask me again tomorrow", onClick: tomorrow, disabled: asking },
        ] });
  });
  useEffect(() => () => { if (inScout && scoutAskNow()?.name === "nudge") setScoutAsk(null); }, [inScout]);

  if (state === "none" || inScout) return null;
  const btn = "min-h-[44px] px-4 rounded-xl text-sm disabled:opacity-60";
  return (
    <section data-floating-ask="nudge" className={`rounded-xl bg-[#3f3830] text-white p-4 ${className}`} aria-label="Scout's nightly question">
      {state === "on" ? (
        <p className="text-[15px] leading-snug">{NUDGE_DONE.on}</p>
      ) : state === "off" ? (
        <p className="text-[15px] leading-snug">{NUDGE_DONE.off}</p>
      ) : state === "failed" ? (
        <p className="text-[15px] leading-snug">{NUDGE_DONE.failed}</p>
      ) : (
        <>
          <p className="text-xs uppercase tracking-wide text-white/70">Scout asks</p>
          <p className="text-lg leading-snug mt-1">{NUDGE_WORDS}</p>
          <p className="text-sm text-white/80 mt-1">{NUDGE_MORE}</p>
          <div className="flex flex-wrap gap-2 mt-3">
            <button disabled={state === "asking"} onClick={yes}
              className={`${btn} bg-white text-[#3a3128] font-medium`}>{state === "asking" ? "One moment…" : "Yes"}</button>
            <button disabled={state === "asking"} onClick={no} className={`${btn} text-white/85`}>No</button>
            <button disabled={state === "asking"} onClick={tomorrow} className={`${btn} text-white/85`}>Ask me again tomorrow</button>
          </div>
        </>
      )}
    </section>
  );
}
