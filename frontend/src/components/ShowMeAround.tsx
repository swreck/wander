/**
 * "Show me around": five steps, seven with Convert and the phrases' 日 when they're on the bar, one for each button along the bottom, in the bar's order — the screen dims, the button stays lit, and a
 * sentence or two says what it's for (Oct 2, Ken: "a little overlay you scroll through that points out 4-6 things on
 * the screen and then disappears"). Only when asked: the welcome card's "Show me around", Settings, and How Wander
 * works start it (window event "wander:show-around"). Nothing covers the trip uninvited.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { isPlanTrip } from "../lib/planTrip";
import { BAR_SLOT_RADIUS } from "./barSlot";
import { SHOW_AROUND_STATE } from "./NowButton";
import { START_SIMPLE } from "../lib/startSimple";
import { moreStepWords, type MoreKey } from "../lib/barFor";
import { tourWords, keepStopped, resumeAt, takeStartFrom } from "../lib/firstSteps";
import { stageHere } from "../lib/firstStepsHere";
import { useFloatRoom } from "./FloatRoom";

export const SHOW_AROUND = "wander:show-around";
export const showMeAround = () => window.dispatchEvent(new Event(SHOW_AROUND));

const stepsFor = (mine: boolean, plan = false) => {
  const her = mine ? "your" : "Larisa's";
  // (Batch 229, behind the start-simple switch: Home's and Today's words true for where this person is in their own
  // trip; the first judge's new person, on her second day, read "Before the trip, that's your first day")
  // (a phone has Scout's camera button; a computer has no camera button and pastes — Batch 218b)
  const give = typeof navigator !== "undefined" && navigator.maxTouchPoints > 0 ? "Tap the camera to take a photo, or the paperclip to choose one." : "Paste one in, or tap the paperclip.";
  return [
    // (plain words, no word that could mean two things — "a place for notes" in a travel app reads as a location; Ken)
    // (a plan trip, Batch 159: the second walk's new people read "where you sleep tonight, and any deadlines" over a
    // Home that showed their first day, 17 days off, and neither of those)
    { tab: "Home", text: START_SIMPLE && plan ? tourWords(stageHere()).home : plan ? "Home opens on what matters now. Before the trip, that's your first day. Once you're traveling, it's today and where you sleep tonight. Below that is a calendar of the whole trip. Tap any day to see its plan." : "Today at a glance: what's coming up, where you sleep tonight, and any deadlines. Below that is a calendar of the whole trip. Tap any day to see its plan." },
    // (Today, Oct 16 2026, where Maybes was — Ken: "Replace 'maybes' with 'full itinerary for today'"; Maybes is on Home)
    // (Next left the bar on Dec 4 2026: its step went, and Today's says where it is now — Ken, Dec 3)
    { tab: "Today", text: START_SIMPLE && plan ? tourWords(stageHere()).today : `All of today in one tap: ${plan ? "the" : mine ? "your" : "Larisa's"} plan by the clock, with each place's photo, its map, and “Step through the day”, one stop at a time.${plan ? " Before the trip, it opens your first day." : ""} During the trip, ${plan ? "on a day with times, " : ""}a maroon button just above the bar says what's next and takes you to it, with the way there.` },
    { tab: "Notes", text: "Write down anything you want to remember from the trip. Type or speak, and every word is kept." },
    // (the bar's order: Scout stands out between Notes and Budget, Convert follows Budget)
    { tab: "Scout", text: plan ? `Ask Scout anything about the trip, typed or spoken. Scout answers from the plan and says where each answer came from. Scout reads photos and files too, like a menu, a sign or a PDF. ${give}` : `Ask Scout anything about the trip, typed or spoken. Scout answers from ${her} Guide and shows which tab the answer came from. Scout reads photos and files too, like a menu, a sign or a PDF. ${give}` },
    // (Budget took Actions' place in the bar, Oct 15 — the tour still pointed at Actions; user-ken2, Oct 16)
    { tab: "Budget", text: plan ? "What each family has paid for the group, and who pays next. Once a payment is in, the button shows the initials of the family whose turn it is. Tap it to see every payment or add one. To-dos and deadlines are on Home." : "What each couple has paid for the group, and who pays next: KL in purple when it's Ken & Larisa, AJ in orange when it's Andy & Julie. Tap it to see every payment or add one. To-dos and deadlines are on Home." },
    // (Convert, between Budget and Phrases: shown only when its button is on the screen)
    { tab: "Convert", optional: true, text: "Type a price to see it in dollars, or dollars to see it in the local money. Each banknote is drawn in its own color with what it's worth." },
    // (the small 日 at the bar's end, Oct 13 — only on a trip that has phrases: shown only when it's on the screen)
    { tab: "Phrases", optional: true, text: plan ? "Everyday phrases for the shop counter and the restaurant, in the language of the country you're in, with how to say them. Scout adds any you ask it for." : "Japanese phrases for the shop counter, the restaurant and the taxi, with how to say each one. Scout adds any you ask it for." },
  ];
};

/** More's step (Batch 224): only while More is on the bar, naming what it holds for this person (Fable, Dec 19, Q3) */
const moreStep = () => {
  const held = document.querySelector<HTMLElement>(`nav [data-tour="More"]`)?.dataset.more || "";
  const text = moreStepWords(held.split(",").filter(Boolean) as MoreKey[]);
  return text ? [{ tab: "More", optional: true, text }] : [];
};

type Box = { left: number; top: number; width: number; height: number };
const same = (a: Box | null, b: Box | null) => !!a && !!b && a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;

export default function ShowMeAround() {
  const me = useAuth().user?.displayName ?? "";
  const mine = /^larisa$/i.test(me);
  const planNow = isPlanTrip();
  const all = useMemo(() => stepsFor(mine, planNow), [mine, planNow]);
  // (the steps whose button is on the screen when the tour starts)
  const [steps, setSteps] = useState(all);
  const [step, setStep] = useState<number | null>(null);
  const [lit, setLit] = useState<Box | null>(null);
  const [cardLeft, setCardLeft] = useState(16);
  const [, setTick] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const start = () => {
      window.dispatchEvent(new Event("wander-put-chat-away"));
      // (asked now, not when this mounted: the trip's kind may only have arrived since)
      // (the bar grows, Batch 224 behind the start-simple switch: a step for each button on THIS person's bar, and More
      // last while it shows; start-simple-plan.md Q3)
      // (Batch 229: "Pick up there" starts it at the step it stopped on, lib/firstSteps)
      if (START_SIMPLE) {
        const list = [...stepsFor(mine, isPlanTrip()), ...moreStep()].filter((s) => document.querySelector(`nav [data-tour="${s.tab}"]`));
        const from = takeStartFrom();
        setSteps(list);
        setStep(from ? resumeAt(from, list.map((s) => s.tab)) : 0);
        return;
      }
      setSteps(START_SIMPLE
        ? [...stepsFor(mine, isPlanTrip()), ...moreStep()].filter((s) => document.querySelector(`nav [data-tour="${s.tab}"]`))
        : stepsFor(mine, isPlanTrip()).filter((s) => !("optional" in s && s.optional) || document.querySelector(`nav [data-tour="${s.tab}"]`)));
      setStep(0);
    };
    window.addEventListener(SHOW_AROUND, start);
    return () => window.removeEventListener(SHOW_AROUND, start);
  }, [mine]);

  // Where the lit button and the card are (kept only when they moved, so measuring never redraws in a loop)
  useLayoutEffect(() => {
    if (step === null) return;
    const el = document.querySelector(`nav [data-tour="${steps[step].tab}"]`);
    const r = el?.getBoundingClientRect();
    const box = r ? { left: r.left, top: r.top, width: r.width, height: r.height } : null;
    setLit((old) => (same(old, box) ? old : box));
    const c = cardRef.current?.getBoundingClientRect();
    if (c) setCardLeft((old) => (old === c.left ? old : c.left));
  });
  // …and again when the phone turns or the text size changes
  useEffect(() => {
    if (step === null) return;
    const again = () => setTick((t) => t + 1);
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [step]);

  const close = useCallback(() => {
    try { localStorage.setItem("wander:show-around-seen", "1"); } catch { /* private window */ }
    // (Skip and Done finish it: nothing to pick up again. Batch 229)
    if (START_SIMPLE) keepStopped(null);
    setStep(null);
  }, []);
  useEffect(() => {
    if (step === null) return;
    nextRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowRight") setStep((s) => (s !== null && s < steps.length - 1 ? s + 1 : s));
      if (e.key === "ArrowLeft") setStep((s) => (s ? s - 1 : s));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, close, steps.length]);

  // (while it runs, Today's Now button steps aside: NowButton)
  const touring = step !== null;
  useEffect(() => {
    document.documentElement.dataset.showAround = touring ? "1" : "0";
    window.dispatchEvent(new CustomEvent(SHOW_AROUND_STATE, { detail: { open: touring } }));
  }, [touring]);

  // (each step reached is kept on this phone until Skip or Done: a tour cut short by a reload or a closed app is offered
  // again where it stopped, once. Batch 229, behind the start-simple switch; lib/firstSteps)
  const who = START_SIMPLE ? useAuth().user?.travelerId ?? null : null;
  // (room at the page's foot under a floating card: components/FloatRoom, Batch 229)
  START_SIMPLE && useFloatRoom();
  START_SIMPLE && useEffect(() => {
    if (step === null || !who || !steps[step]) return;
    keepStopped({ who, step, of: steps.length, tab: steps[step].tab });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, who]);

  if (step === null) return null;
  const s = steps[step];
  const last = step === steps.length - 1;
  // (the floating bar, batch 116: the light is the slot's own shape and size. A box 4 pt bigger with a 12 pt corner
  // stuck out past the glass capsule's round end at the first and last item.)
  const pad = 0;
  // The card sits just above the bottom bar, its point under the lit button
  const cardBottom = lit ? window.innerHeight - lit.top + 14 : 96;
  const point = lit ? Math.max(12, lit.left + lit.width / 2 - cardLeft - 8) : -100;

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="A quick look around Wander">
      {/* The dim, with the button it's about left lit */}
      {lit ? (
        <div aria-hidden className="fixed pointer-events-none transition-all duration-300"
          style={{ left: lit.left - pad, top: lit.top - pad, width: lit.width + pad * 2, height: lit.height + pad * 2, borderRadius: BAR_SLOT_RADIUS + pad,
            boxShadow: "0 0 0 9999px rgba(36, 29, 22, 0.62)", outline: "2px solid rgba(255,255,255,0.9)" }} />
      ) : (
        <div aria-hidden className="fixed inset-0" style={{ background: "rgba(36, 29, 22, 0.62)" }} />
      )}
      <div ref={cardRef} className="fixed left-4 right-4 mx-auto max-w-md" style={{ bottom: cardBottom }}>
        <div className="relative rounded-xl bg-white p-4 shadow-lg">
          <p className="text-xs text-[#6b5d4a]">{step + 1} of {steps.length}</p>
          <p className="text-base font-medium text-[#3a3128] mt-0.5">{s.tab}</p>
          <p className="text-[15px] leading-snug text-[#514636] mt-1" aria-live="polite">{s.text}</p>
          <div className="flex items-center mt-3">
            {!last && (
              <button onClick={close} className="min-h-[44px] pr-3 text-sm text-[#6b5d4a] underline underline-offset-2">Skip</button>
            )}
            <div className="flex-1" />
            {step > 0 && (
              <button onClick={() => setStep(step - 1)} className="min-h-[44px] px-4 rounded-lg text-sm text-[#514636] border border-[#e0d8cc] mr-2">Back</button>
            )}
            <button ref={nextRef} onClick={() => (last ? close() : setStep(step + 1))}
              className="min-h-[44px] px-5 rounded-lg bg-[#514636] text-white text-sm">
              {last ? "Done" : "Next"}
            </button>
          </div>
          {/* the point, under the lit button */}
          {lit && <span aria-hidden className="absolute -bottom-2 w-4 h-4 bg-white rotate-45" style={{ left: point }} />}
        </div>
      </div>
    </div>
  );
}
