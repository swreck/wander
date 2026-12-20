/**
 * FaceIdSetup — offer Face ID sign-in on this device.
 *
 * "card": a small inline card at the top of Home, shown only when this device signed in
 * some other way (personal link), can use Face ID, and the person hasn't said "Not now".
 * "settings": a permanent section in Settings.
 *
 * Steps, one tap each (Safari shows Face ID only right after a tap):
 *   offer    → "Set up Face ID" makes a key on this phone.
 *   existing → this phone already has a Wander key (for example from the vault): "Check Face ID"
 *              proves it signs this person in.
 *   replace  → that older key doesn't work with Wander any more: "Replace it" makes a fresh one.
 */

import { useEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import {
  deviceSupportsPasskeys,
  signedInWithPasskeyHere,
  setUpPasskeyOnThisDevice,
  confirmPasskeyOnThisDevice,
  isAlreadyOnDevice,
  isUserCancel,
} from "../lib/passkeys";
import { takeVisitAsk, passVisitAsk, onLeavingCardSettled, faceIdCardSettled, visitAskPassedTo, setFaceIdWaitsForTour, VISIT_ASK_PASSED, firstStepDue } from "../lib/visitAsks";
import { START_SIMPLE } from "../lib/startSimple";
// (NowButton's SHOW_AROUND_STATE, by its value: importing it would move that module ahead of this one in the switch-off build)
const SHOW_AROUND_STATE = "wander:show-around-state";
import { homeScreenCardDue } from "./AddToHomeScreen";
import { askAfterSetup, TOUR_CHANGED } from "../lib/tourOffer";
import { faceIdOfferHeld, faceIdOfferAfterNotNow } from "../lib/faceIdOffer";

const DISMISS_KEY = "wander:faceid-card-dismissed";

// "Not now" holds for 12 hours, three offers in all: lib/faceIdOffer.ts (Batch 160)
function readDismissed(now = Date.now()): boolean {
  try { return faceIdOfferHeld(localStorage.getItem(DISMISS_KEY), now); } catch { return false; }
}

type Step = "offer" | "existing" | "replace";

const STEP_TEXT: Record<Step, { title: string; body: string; button: string; busy: string }> = {
  // (it's the step that lets the Home Screen icon sign in — Oct 2)
  offer: { title: "Set up Face ID", body: "Then a glance opens Wander on this phone, here or from your Home Screen.", button: "Set up Face ID", busy: "Setting up…" },
  existing: { title: "This phone already has Face ID for Wander", body: "Tap to check it still signs you in.", button: "Check Face ID", busy: "Checking…" },
  replace: { title: "That older Face ID doesn't work with Wander any more", body: "Tap to replace it with a fresh one.", button: "Replace it", busy: "Replacing…" },
};

export default function FaceIdSetup({ variant }: { variant: "card" | "settings" }) {
  const { user } = useAuth();
  const [supported, setSupported] = useState<boolean | null>(null);
  const [readyHere, setReadyHere] = useState(signedInWithPasskeyHere());
  const [dismissed, setDismissed] = useState(readDismissed());
  const [step, setStep] = useState<Step>("offer");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [justFinished, setJustFinished] = useState(false);
  const [failures, setFailures] = useState(0);
  // ("Face ID is ready" says so for a moment, then the card goes — it floats over Home)
  const [doneShown, setDoneShown] = useState(true);
  useEffect(() => {
    if (!justFinished) return;
    const t = setTimeout(() => {
      setDoneShown(false);
      // (Face ID is set and no Home Screen steps follow here: the tour's offer may have the rest of this visit. With
      // the steps showing, the offer waits: it comes on the Home Screen app's first open. lib/visitAsks, Batch 162)
      // (to the tour only while one is owed to this person, else to the day's mint: Batch 223)
      if (variant === "card" && !homeScreenCardDue()) passVisitAsk("faceid", askAfterSetup(user?.travelerId));
    }, 4000);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justFinished]);

  useEffect(() => {
    deviceSupportsPasskeys().then(setSupported);
  }, []);

  // On Home, one ask per visit (lib/visitAsks): after the "You leave in N days" card has decided, this card takes the
  // visit's ask — or waits for another visit; either way the tour offer then knows (Oct 10 re-audit: two asks at once)
  const [myTurn, setMyTurn] = useState(variant !== "card");
  // (Batch 229, behind the start-simple switch: the tour's offer comes first on a new person's first visit, and this card
  // follows its answer, a second later and never under the tour itself. lib/firstSteps)
  const [touring, setTouring] = START_SIMPLE ? useState(() => document.documentElement.dataset.showAround === "1") : [false, () => {}];
  START_SIMPLE && useEffect(() => {
    const on = (e: Event) => setTouring(!!(e as CustomEvent).detail?.open);
    window.addEventListener(SHOW_AROUND_STATE, on);
    return () => window.removeEventListener(SHOW_AROUND_STATE, on);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (variant !== "card" || supported === null) return;
    if (!supported || dismissed || readyHere) { faceIdCardSettled(); return; }
    // (…and to a tour left midway, Scout's nightly ask and a tip when one of them has this visit: each hands it on to this
    // card when answered. lib/firstSteps; the first judge's new person met a setup card or an ask on every visit)
    if (START_SIMPLE && firstStepDue(user?.displayName, user?.travelerId)) {
      setFaceIdWaitsForTour(true);
      faceIdCardSettled();
      let t: ReturnType<typeof setTimeout> | undefined;
      // (handed the visit: taken a second later, and only once the tour itself has ended — a tour cut short holds the
      // visit for its own offer to pick up again)
      const handed = () => {
        if (visitAskPassedTo() !== "faceid") return;
        clearTimeout(t);
        t = setTimeout(() => {
          if (document.documentElement.dataset.showAround === "1" || visitAskPassedTo() !== "faceid") return;
          if (takeVisitAsk("faceid")) { setFaceIdWaitsForTour(false); setMyTurn(true); }
        }, 1000);
      };
      const tourEnded = (e: Event) => { if (!(e as CustomEvent).detail?.open) handed(); };
      window.addEventListener(SHOW_AROUND_STATE, tourEnded);
      // (the tour's record arrived from Wander and nothing is owed: another phone had the offer. The card may have the
      // visit if no one else has it)
      const known = () => { if (!firstStepDue(user?.displayName, user?.travelerId) && visitAskPassedTo() !== "faceid" && takeVisitAsk("faceid")) { setFaceIdWaitsForTour(false); setMyTurn(true); } };
      window.addEventListener(VISIT_ASK_PASSED, handed);
      window.addEventListener(TOUR_CHANGED, known);
      return () => { window.removeEventListener(VISIT_ASK_PASSED, handed); window.removeEventListener(TOUR_CHANGED, known); window.removeEventListener(SHOW_AROUND_STATE, tourEnded); clearTimeout(t); setFaceIdWaitsForTour(false); };
    }
    return onLeavingCardSettled(() => {
      if (takeVisitAsk("faceid")) setMyTurn(true);
      faceIdCardSettled();
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variant, supported]);

  function finished() {
    setReadyHere(true);
    setJustFinished(true);
    // Home shows the next step (putting Wander on the Home Screen) once Face ID is ready
    window.dispatchEvent(new CustomEvent("wander:faceid-ready"));
  }

  async function handleTap() {
    setBusy(true);
    setMessage("");
    try {
      if (step === "existing") {
        if (await confirmPasskeyOnThisDevice(user?.travelerId)) finished();
        else setStep("replace");
      } else {
        await setUpPasskeyOnThisDevice(step === "replace");
        finished();
      }
    } catch (err) {
      if (isUserCancel(err)) setMessage("No problem — you can set it up any time.");
      else if (isAlreadyOnDevice(err)) setStep("existing");
      else {
        const n = failures + 1;
        setFailures(n);
        setMessage(n < 2
          ? "That didn't finish. Try again?"
          : "Face ID isn't working on this phone right now. Your link always gets you in — you can try Face ID again later.");
      }
    } finally {
      setBusy(false);
    }
  }

  function handleNotNow() {
    try { localStorage.setItem(DISMISS_KEY, faceIdOfferAfterNotNow(localStorage.getItem(DISMISS_KEY), Date.now())); } catch { /* storage unavailable */ }
    setDismissed(true);
    // (this card is done for the visit: the tour's offer may follow in the same one, lib/visitAsks, Batch 162; or, with
    // no tour owed, the day's mint, Batch 223. Ken, tour finished long ago: the visit went to a tour nobody offered)
    if (variant === "card") passVisitAsk("faceid", askAfterSetup(user?.travelerId));
  }

  const text = STEP_TEXT[step];

  if (variant === "card") {
    if (START_SIMPLE ? supported !== true || dismissed || !myTurn || touring : supported !== true || dismissed || !myTurn) return null;
    if (readyHere && !justFinished) return null;
    if (justFinished && !doneShown) return null;
    // Just above the tab bar, over Home rather than in it: it's decided a moment after Home draws (whether this phone has
    // Face ID), and arriving at the top it pushed Andy's flight card down 170 pt (journeys check, Oct 10). One ask per
    // visit keeps it from ever sharing the place with the welcome.
    return (
      // (Batch 232, behind the start-simple switch: in the page's flow, in Home's one spot for the visit's offer under
      // Scout's card, where it moves nothing a person is reading)
      <div role="dialog" aria-label="Face ID sign-in" data-visit-ask data-floating-ask="faceid" className={START_SIMPLE ? "mb-3" : "fixed inset-x-0 z-40 mx-auto max-w-md px-4 animate-[slideUp_0.3s_ease-out]"}
        style={START_SIMPLE ? undefined : { bottom: "calc(env(safe-area-inset-bottom, 0px) + 68px)" }}>
      <div className="p-4 bg-white rounded-xl border border-[#e0d8cc] shadow-lg">
        {justFinished ? (
          <p className="text-sm text-[#3a3128]">Face ID is ready. From now on, just look at your phone.</p>
        ) : (
          <>
            <p className="text-sm font-medium text-[#3a3128]">{text.title}</p>
            <p className="text-sm text-[#6b5d4a] mt-1">{text.body}</p>
            <div className="flex gap-2 mt-3">
              <button
                onClick={handleTap}
                disabled={busy}
                className="min-h-[44px] px-4 rounded-lg bg-[#514636] text-white text-sm font-medium disabled:opacity-50"
              >
                {busy ? text.busy : text.button}
              </button>
              <button
                onClick={handleNotNow}
                disabled={busy}
                className="min-h-[44px] px-4 rounded-lg text-sm text-[#6b5d4a] hover:text-[#3a3128]"
              >
                Not now
              </button>
            </div>
            {message && <p className="text-sm text-[#6b5d4a] mt-2">{message}</p>}
          </>
        )}
      </div>
      </div>
    );
  }

  // Settings section
  return (
    <section className="border-t border-[#e0d8cc] pt-6">
      <h2 className="text-sm font-medium text-[#3a3128] mb-1">Face ID</h2>
      {supported === false ? (
        <p className="text-xs text-[#6b5d4a]">This browser can't use Face ID. Your personal Wander link still signs you in.</p>
      ) : readyHere ? (
        <p className="text-xs text-[#6b5d4a]">Face ID signs you in on this phone.</p>
      ) : (
        <>
          <p className="text-xs text-[#6b5d4a] mb-3">
            {step === "offer" ? "Sign in with a glance instead of your personal link." : `${text.title}. ${text.body}`}
          </p>
          <button
            onClick={handleTap}
            disabled={busy || supported === null}
            className="min-h-[44px] px-4 rounded-lg bg-[#514636] text-white text-sm font-medium disabled:opacity-50"
          >
            {busy ? text.busy : step === "offer" ? "Set up Face ID on this phone" : text.button}
          </button>
        </>
      )}
      {message && <p className="text-xs text-[#6b5d4a] mt-2">{message}</p>}
    </section>
  );
}
