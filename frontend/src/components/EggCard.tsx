/**
 * A short, true story about where a person is, on their first open of the day (Ken, Dec 5 2026, his words: "an Easter
 * egg pops up for a few seconds and is quick to dismiss when a person opens up the app for the first time each day. It
 * might even have a small button that says "want these to stop"? It is never self-referential"). And: "a small button
 * next to "want these to stop?" of "show me later today" then it opens up one more time the next time they open the app."
 *
 * Drawn app-wide (Japan's surprises sat on one screen that was taken out, and nobody ever saw them): on whatever screen
 * Wander opens, one second after it shows, a card slides up just above the bottom bar. No heading. A photo of the place
 * and one or two sentences. It fades once there has been time to read it (8 seconds or more); a finger on it holds it; the ✕ in its corner, a tap
 * anywhere else or a swipe down closes it. "Later" brings it back once, on an open at least 15 minutes later. Never on the sign-in screens, and it
 * waits while Scout's panel is up. Every step is told to the server for Ken (lib/eggs).
 * "More?" (Ken, Dec 5 2026: "a third button under the Easter egg: "More?" (Which should go to a web page that is the best
 * continuing info on the subject)"): the better of the two pages the story was checked on, opened outside Wander (on an
 * iPhone, Safari's sheet, whose Done comes back here); the card closes.
 * Ken named them "WanderMints" (Dec 5 2026): a small "WanderMint®" in the card's lower right corner (his joke), and a
 * light pastel of the card's own, used nowhere else in Wander ("so it pops without being garish"): periwinkle, with
 * every word on it at 6:1 contrast or more.
 * Batch 232r (Q10; Ken, Dec 19 2026: "a quick Easter egg you can enjoy and ignore. actually taking a permanent screen
 * real estate is insane"): it never rises over what a person is reading. Never on a day page, never in a screen's first
 * minute, never while Scout or another card is up, never while the person scrolls or types, never while a box on the
 * screen holds words not yet saved or sent (lib/eggs mintMayRise). Untouched, it leaves when its time to read is up and
 * waits for another open; left untouched twice, it is done for the day (lib/eggs afterFade). Its choices are
 * three separate buttons in Ken's words of Dec 5 2026: "Later", "More?" and "Want these to stop?".
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { takeVisitAsk, passVisitAsk, visitAsk, visitAskPassedTo, VISIT_ASK_PASSED, setFirstStepCheck, setAskOrTipCheck } from "../lib/visitAsks";
import { START_SIMPLE } from "../lib/startSimple";
import { mintGivesWay, tourOwedHere } from "../lib/firstSteps";
import { nudgeDueHere, firstStepDueHere, askOrTipDueHere } from "../lib/firstStepsHere";
import { tipNow } from "./ScoutTip";
import { usedNow, USED_CHANGED } from "../lib/used";
import { mintWaitsForTour, TOUR_CHANGED } from "../lib/tourOffer";
import { useCityBandPhoto } from "./CityArrival";
import { mintMayShow, homeVisitsSeen, HOME_VISIT } from "../lib/homeFirst";
import { cachedCard, dueNow, eggDay, setEggDay, eggEvent, eggToday, fetchEggs, flushEggEvents, setEggsOff, keptLineDue, keptLineSaid, fadeAfterMs, FADE_AT_LEAST_MS, mintMayRise, afterFade, type EggCardData, type EggDayState } from "../lib/eggs";

// (Face ID's card and the tour's offer ask these through lib/visitAsks: Batch 229, behind the start-simple switch.
// Imported there directly they would reorder the switch-off build)
if (START_SIMPLE) { setFirstStepCheck(firstStepDueHere); setAskOrTipCheck(askOrTipDueHere); }

const SHOW_AFTER_MS = 1000;
// (handed the visit by a card that has just closed, it waits for the next change of screen, or this long, whichever
// comes first: one card never swaps for another under a thumb. Batch 223, Dec 18 2026)
const HANDED_WAITS_MS = 20_000;
// (and when something that covered it goes, it stays away a moment longer, for the same reason: a planner's alert or the
// tour leaving uncovered it at once, in the same place. Batch 223)
const UNCOVERED_FOR_MS = 1000;
// (how long it stays: lib/eggs fadeAfterMs, Batch 165)
// (long enough to read the word and reach "Undo": it was 3.5 s with no way back but Settings. Part C, Dec 9 2026)
const STOPPED_WORD_MS = 6000;
// (a tap outside it is "closed" this long after the finger comes down, unless that tap opened another screen: then it
// left with the screen, unrecorded. Batch 232r PART TWO)
const AWAY_SETTLES_MS = 350;
// (it waits while Scout's panel is up, and while a message from the group stands in the same place: logistics first)
const scoutUp = () => !!document.querySelector('[role="dialog"][aria-label="Scout"], [role="region"][aria-label="Scout"], [data-trip-alert]');
// (and while a card that asks for something stands in the same place, Face ID's or the welcome's: the mint covered "Set
// up Face ID" for four seconds. Batch 156, the first ten minutes)
// (and while the tour itself is up: Batch 162, the mint follows the tour's offer on a first visit)
// (and while the to-dos are open: a reminder tapped on the lock screen opens them, and the mint covered the to-do it
// was about. Batch 176)
// (and while the papers for immigration lead the screen, from two hours before landing to three after: at 9:30 PM over
// Hanoi the mint covered "Add or change them", and a fourth paper would have sat under it. Batch 193, the fresh walk)
const covered = () => scoutUp() || !!document.querySelector('[data-visit-ask], [role="dialog"][aria-label="A quick look around Wander"], [data-actions-panel], [data-border-papers="landing"]');
const tripNow = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
// (a box the person is typing in: the keyboard is up, and a mint would rise over what they write. Batch 232r)
const typingNow = () => {
  const a = document.activeElement as HTMLElement | null;
  if (!a) return false;
  if (a.isContentEditable || a.tagName === "TEXTAREA") return true;
  return a.tagName === "INPUT" && !/^(button|checkbox|radio|range|submit|reset|file|color|image|hidden)$/i.test((a as HTMLInputElement).type || "");
};
// (and a box on the screen that holds words not yet saved or sent, whether or not it has the keyboard: the fresh reader
// saw a mint rise 2 seconds after Ken stopped typing a note he had not saved. Batch 232r round two)
const wordsWaitingNow = () => [...document.querySelectorAll<HTMLTextAreaElement | HTMLInputElement>("textarea, input")].some((b) => {
  if (b.closest("[data-egg-card]")) return false;
  if (b.tagName === "INPUT" && !/^(text|search|email|url|tel)?$/i.test(b.getAttribute("type") || "")) return false;
  if (!b.value.trim()) return false;
  const r = b.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
});

type Card = { tripId: string; egg: EggCardData; again: boolean; kept: boolean };

export default function EggCard() {
  const { user } = useAuth();
  const location = useLocation();
  // (Batch 230 put a traveler's mint in Home's flow, in a slot under today's card. Batch 232 takes that back, behind the
  // switch: it floats as it does with the switch off, for everyone. Ken, Dec 19 2026: "their original concept as a quick
  // Easter egg you can enjoy and ignore. actually taking a permanent screen real estate is insane." The flow's code stays
  // switched off by this one line.)
  const flow: boolean = false;
  const [card, setCard] = useState<Card | null>(null);
  // (a mint handed the visit, waiting for the screen to change: the card, the screen it was handed on, and when)
  const [handed, setHanded] = useState<{ card: Card; path: string; at: number } | null>(null);
  const handedRef = useRef<{ path: string; at: number } | null>(null);
  const path = useRef(location.pathname);
  useEffect(() => { path.current = location.pathname; }, [location.pathname]);
  const coveredAt = useRef(0);
  // (Batch 232r: when this screen came up, and the person's last scroll and key, for lib/eggs mintMayRise; and whether
  // the card on hand has risen, after which only a cover hides it, as before)
  const quiet = useRef({ since: Date.now(), scroll: 0, key: 0 });
  const risen = useRef(false);
  useEffect(() => { quiet.current.since = Date.now(); }, [location.pathname]);
  const coveredNow = useCallback(() => {
    if (covered()) { coveredAt.current = Date.now(); quiet.current.since = Date.now(); return true; }
    if (Date.now() - coveredAt.current < UNCOVERED_FOR_MS) return true;
    // (not risen yet: it waits for a quiet screen. Batch 232r)
    return !risen.current && !mintMayRise({ path: path.current, screenSince: quiet.current.since, lastScroll: quiet.current.scroll, lastKey: quiet.current.key, typing: typingNow(), wordsWaiting: wordsWaitingNow() });
  }, []);
  const [leaving, setLeaving] = useState(false);
  const [hidden, setHidden] = useState(false);
  const ref = useRef<HTMLElement | null>(null);
  const held = useRef(false);
  const heldSaid = useRef(false);
  // (Batch 232r: a finger has been on the card on hand; and a card that faded untouched rests until another open)
  const touched = useRef(false);
  const rested = useRef(false);
  // (Batch 232r PART TWO: the screen the card on hand rose on, and whether it has left because the person went to another)
  const shownOn = useRef<string | null>(null);
  const gone = useRef(false);
  const fade = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchY = useRef<number | null>(null);
  const blocked = !user || location.pathname === "/login" || location.pathname.startsWith("/join");
  const photo = useCityBandPhoto(card?.egg.cityId ?? null, !!card?.egg.cityId);
  const me = user?.travelerId ?? null;

  // Each time Wander is on the screen: today's first open is told to the server; today's card is shown if it's due
  const look = useCallback(async () => {
    if (blocked || document.visibilityState !== "visible") return;
    // (faded untouched in this open: it waits for the next. Batch 232r)
    if (rested.current) return;
    const tripId = tripNow();
    if (!tripId) return;
    const day = eggToday();
    flushEggEvents();
    // (from what the phone holds first: a slow or absent signal never costs today's card)
    let egg = cachedCard(tripId, day);
    // (a new person's first visit: the tour's offer comes first and the mint follows its answer; this runs again then.
    // lib/tourOffer, Batch 162. The day's open is still recorded below.)
    // (Batch 229, behind the start-simple switch: on Home, it also gives way to Scout's nightly ask or a tip on a visit
    // that is theirs, and follows their answer. lib/firstSteps; the first judge's new person met the phrases tip never)
    // (Batch 230: and it shows on Home only, in the page's flow under today's card; it looks again when Home opens)
    // (Batch 232: never on a person's first two visits to this trip's Home, lib/homeFirst)
    const waits = START_SIMPLE
      ? () => !mintMayShow(homeVisitsSeen(tripId, me || user?.displayName)) || (flow && path.current !== "/") || mintWaitsForTour(me) || (path.current === "/" && mintGivesWay({
        tourOwed: tourOwedHere(me), nudgeDue: nudgeDueHere(me),
        // (as ScoutTip decides it on Home, whose Scout card means the "ask" tip never shows there: Batch 232m found the mint
        // giving way, on every visit, to that tip, which never came)
        tipDue: !!user?.displayName && !!tipNow(tripId, user.displayName, usedNow(me || ""), true),
        mintsVisit: visitAsk() === "egg" || visitAskPassedTo() === "egg",
      }))
      : () => mintWaitsForTour(me);
    // (handed this visit by a card that has just closed: noted before the claim below, which takes the visit, and kept
    // for the looks already under way. Batch 223)
    if (handedRef.current && Date.now() - handedRef.current.at > HANDED_WAITS_MS) handedRef.current = null;
    if (visitAskPassedTo() === "egg" && !handedRef.current) handedRef.current = { path: path.current, at: Date.now() };
    if (egg && dueNow(eggDay(tripId, day)) && !waits()) takeVisitAsk("egg");
    const fresh = navigator.onLine === false ? null : await fetchEggs(tripId, day);
    // The day's first open goes in Ken's record only on a day that has a mint, or when the phone couldn't ask (then it
    // may be the reason none showed). A trip with none (Japan) or a day without one records nothing (Dec 5 2026: the
    // production walk found Japan opens queued as "opened").
    const s = eggDay(tripId, day);
    if (!s.opened && (!fresh || fresh.off || fresh.cards.some((c) => c.day === day))) { setEggDay(tripId, day, { ...s, opened: Date.now() }); eggEvent(tripId, day, "opened"); }
    if (fresh) egg = fresh.off ? null : fresh.cards.find((c) => c.day === day) || null;
    else if (!egg && !eggDay(tripId, day).failed) {
      // (opened, nothing held and nothing fetched: the reason goes to Ken, once a day)
      setEggDay(tripId, day, { ...eggDay(tripId, day), failed: true });
      eggEvent(tripId, day, "failed", null, navigator.onLine === false ? "no signal and no saved copy" : "the server didn't answer");
    }
    const now = eggDay(tripId, day);
    if (!egg || !dueNow(now) || waits()) return;
    // Only with this visit's ask. Another card has it (Face ID's, the tour's, the evening question, a planner's alert):
    // the mint waits, and looks again when that card hands the visit on, when Wander comes back to the front, and on the
    // next open. (Batch 223: it took the ask, ignored the "no", and showed over the Face ID card's place.)
    if (!takeVisitAsk("egg")) return;
    // (again: the one return "Later" asked for. A mint cut short comes back as the day's first showing, with "Later"
    // still on it, and is not recorded as shown twice)
    const again = !!now.shown && !!now.laterAt;
    const kept = keptLineDue(tripId, day);
    const next: Card = { tripId, egg, again, kept };
    const h = handedRef.current;
    if (h) { setHanded({ card: next, path: h.path, at: h.at }); return; }
    setTimeout(() => {
      if (document.visibilityState !== "visible") return;
      setLeaving(false);
      // (set under the tour, which a new person is now on when their first mint is due: hidden from its first frame,
      // so it isn't drawn over a step or recorded as shown before the tour ends. Batch 162)
      setHidden(coveredNow());
      setCard((c) => c || next);
    }, SHOW_AFTER_MS);
  }, [blocked, me, coveredNow]);

  useEffect(() => {
    look();
    // (Wander leaving the front ends this open: a mint that rested waits no longer. Batch 232r)
    const seen = () => { if (document.visibilityState === "visible") look(); else rested.current = false; };
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("online", flushEggEvents);
    window.addEventListener(TOUR_CHANGED, seen);
    window.addEventListener(VISIT_ASK_PASSED, seen);
    return () => { document.removeEventListener("visibilitychange", seen); window.removeEventListener("online", flushEggEvents); window.removeEventListener(TOUR_CHANGED, seen); window.removeEventListener(VISIT_ASK_PASSED, seen); };
  }, [look]);

  // Handed the visit: shown a second after the screen changes, or when the 20 seconds are up on the same screen
  useEffect(() => {
    if (!handed) return;
    const show = () => {
      if (document.visibilityState !== "visible") return;
      handedRef.current = null;
      setHanded(null);
      if (!dueNow(eggDay(handed.card.tripId, handed.card.egg.day))) return;
      setLeaving(false);
      setHidden(coveredNow());
      setCard((c) => c || handed.card);
    };
    const wait = location.pathname !== handed.path ? SHOW_AFTER_MS : Math.max(0, handed.at + HANDED_WAITS_MS - Date.now());
    const t = setTimeout(show, wait);
    return () => clearTimeout(t);
  }, [handed, location.pathname, coveredNow]);

  // Shown: recorded once it's drawn and Scout isn't covering it
  useEffect(() => {
    if (!card) return;
    const t = setInterval(() => setHidden(coveredNow()), 700);
    setHidden(coveredNow());
    return () => clearInterval(t);
  }, [card, coveredNow]);
  // (Batch 232r: while a card waits to rise, a scroll anywhere on the page, inner lists included, and a key are heard,
  // so it never rises under a moving finger or over a word being typed; a new card on hand starts untouched, unrisen)
  useEffect(() => {
    touched.current = false;
    shownOn.current = null;
    gone.current = false;
    if (!card) { risen.current = false; return; }
    const scrolled = () => { quiet.current.scroll = Date.now(); };
    const keyed = () => { quiet.current.key = Date.now(); };
    document.addEventListener("scroll", scrolled, { capture: true, passive: true });
    document.addEventListener("keydown", keyed, true);
    return () => { document.removeEventListener("scroll", scrolled, { capture: true }); document.removeEventListener("keydown", keyed, true); };
  }, [card]);
  // (and a screen's six seconds start again when Wander comes back to the front; Batch 255: six seconds; the minute
  // reached no one, production's record Dec 21 to 28)
  useEffect(() => {
    const back = () => { if (document.visibilityState === "visible") quiet.current.since = Date.now(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, []);
  // (Batch 230, behind the switch: on Home only, where its place in the page's flow is)
  const onScreen = START_SIMPLE ? !!card && !hidden && !blocked && (!flow || location.pathname === "/") : !!card && !hidden && !blocked;
  useEffect(() => { if (onScreen) risen.current = true; }, [onScreen]);
  useEffect(() => { if (onScreen && shownOn.current === null) shownOn.current = location.pathname; }, [onScreen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!onScreen || !card) return;
    const s = eggDay(card.tripId, card.egg.day);
    if (card.again) { if (!s.reshown) { setEggDay(card.tripId, card.egg.day, { ...s, reshown: true }); eggEvent(card.tripId, card.egg.day, "reshown", card.egg.id); } }
    else if (!s.shown) { setEggDay(card.tripId, card.egg.day, { ...s, shown: Date.now() }); eggEvent(card.tripId, card.egg.day, "shown", card.egg.id); }
    if (card.kept) keptLineSaid(card.tripId, card.egg.day);
  }, [onScreen]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Want these to stop?" answers before it goes: that they've stopped, and where they come back (Batch 156: the card
  // closed without a word)
  const [stopped, setStopped] = useState(false);
  const stopWord = useRef<ReturnType<typeof setTimeout> | null>(null);
  const beforeStop = useRef<EggDayState | null>(null);
  const leave = useCallback(() => {
    if (stopWord.current) clearTimeout(stopWord.current);
    setLeaving(true);
    // (the mint has had its turn: a tour offer that is owed follows it in this visit. On a day's first open the mint
    // took the visit and the offer waited for a second open that day, which a once-a-day reader never makes. The walk
    // of Batch 162. Nothing happens unless the mint holds the visit.)
    setTimeout(() => { setCard(null); setStopped(false); passVisitAsk("egg", "tour"); }, 300);
  }, []);
  useEffect(() => () => { if (stopWord.current) clearTimeout(stopWord.current); }, []);
  const close = useCallback((kind: "closed" | "faded" | "later" | "stopped" | "more") => {
    if (!card || gone.current) return;
    if (fade.current) clearTimeout(fade.current);
    // (the stopped word is up: a tap anywhere only puts it away, and nothing more is recorded)
    if (stopped) { leave(); return; }
    // (Batch 230, behind the switch, in Home's flow: its time to read is up, so it is recorded as faded, once, and stays
    // where it is, covering nothing, until the person leaves Home or Wander)
    if (START_SIMPLE && flow && kind === "faded") {
      const was = eggDay(card.tripId, card.egg.day);
      if (!was.done) { setEggDay(card.tripId, card.egg.day, { ...was, done: true }); eggEvent(card.tripId, card.egg.day, "faded", card.egg.id); }
      if (path.current !== "/" || document.visibilityState !== "visible") leave();
      return;
    }
    const s = eggDay(card.tripId, card.egg.day);
    // (Batch 232r: its time to read up with no finger ever on it, it has only faded: not done for the day, and it rests
    // until another open)
    const untouched = kind === "faded" && !touched.current;
    if (untouched) rested.current = true;
    setEggDay(card.tripId, card.egg.day, kind === "later" && !card.again ? { ...s, laterAt: Date.now() } : kind === "faded" ? afterFade(s, !untouched) : { ...s, done: true });
    if (kind === "stopped") {
      beforeStop.current = s;
      setEggsOff(card.tripId, true);
      setStopped(true);
      stopWord.current = setTimeout(leave, STOPPED_WORD_MS);
      return;
    }
    eggEvent(card.tripId, card.egg.day, kind, card.egg.id);
    leave();
  }, [card, stopped, leave]);
  // (Batch 232r PART TWO, the lead's ruling: a risen mint that the person leaves for another screen is gone at once, on the
  // new Home and the older alike. It is recorded as nothing: not seen, not done, not one of the day's two untouched
  // fades; it waits for another open, as an untouched fade does. reader-18: on the older Home it stayed over a day page
  // for up to 30 seconds)
  useEffect(() => {
    if (!card || shownOn.current === null || location.pathname === shownOn.current) return;
    gone.current = true;
    rested.current = true;
    if (fade.current) clearTimeout(fade.current);
    if (stopWord.current) clearTimeout(stopWord.current);
    setCard(null);
    setStopped(false);
    passVisitAsk("egg", "tour");
  }, [location.pathname, card]);
  // "Undo" on the stopped word: they are on again, and today's mint is back as it was, with its time to read (the fade
  // below re-arms when the word goes)
  const undo = useCallback(() => {
    if (!card || !stopped) return;
    if (stopWord.current) clearTimeout(stopWord.current);
    setEggDay(card.tripId, card.egg.day, beforeStop.current || { ...eggDay(card.tripId, card.egg.day), done: false });
    setEggsOff(card.tripId, false);
    setStopped(false);
  }, [card, stopped]);

  // (Batch 230, behind the switch: in the page's flow it covers nothing, so it stays while Home is on the screen. Coming
  // to Home it looks again; shown there and then left, for another screen or another app, it has had its turn, kept in
  // Ken's record as the fade was)
  const shownHere = START_SIMPLE ? useRef(false) : null;
  START_SIMPLE && useEffect(() => { if (flow && location.pathname === "/") look(); }, [flow, location.pathname, look]);
  // (and when something is marked used: a tip it gave way to may no longer be due. Scout's own tip is due until the
  // person's saved questions are read; found asked, nothing came that visit: Ken's Home in the Batch 230 walk)
  START_SIMPLE && useEffect(() => {
    const again = () => { if (flow && path.current === "/") look(); };
    window.addEventListener(USED_CHANGED, again);
    return () => window.removeEventListener(USED_CHANGED, again);
  }, [flow, look]);
  START_SIMPLE && useEffect(() => { if (onScreen) shownHere!.current = true; }, [onScreen]);
  START_SIMPLE && useEffect(() => {
    if (!flow) return;
    if (!card) { shownHere!.current = false; return; }
    if (!shownHere!.current) return;
    if (location.pathname !== "/") { close("faded"); return; }
    const away = () => { if (document.visibilityState !== "visible") close("faded"); };
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  }, [flow, card, onScreen, location.pathname, close]);

  // Its time to read on screen, then it fades; a finger on it holds it
  const readMs = card ? fadeAfterMs(card.egg.text, card.kept) : FADE_AT_LEAST_MS;
  const arm = useCallback(() => {
    if (fade.current) clearTimeout(fade.current);
    fade.current = setTimeout(() => { if (!held.current) close("faded"); }, readMs);
  }, [close, readMs]);
  // Those seconds are seconds on the screen: leaving Wander stops the clock and coming back starts it over, so a mint
  // is never closed as "faded" behind another app. A card left up overnight goes unrecorded; the new day's follows.
  useEffect(() => {
    if (!onScreen || !card) return;
    arm();
    const seen = () => {
      if (document.visibilityState !== "visible") { if (fade.current) clearTimeout(fade.current); return; }
      if (card.egg.day !== eggToday()) { setCard(null); setStopped(false); return; }
      arm();
    };
    document.addEventListener("visibilitychange", seen);
    return () => { document.removeEventListener("visibilitychange", seen); if (fade.current) clearTimeout(fade.current); };
  }, [onScreen, arm, card]);

  // A tap anywhere else closes it (and still does what it was for)
  // (not in the page's flow, Batch 230: there a finger that starts a scroll would close it)
  useEffect(() => {
    if ((START_SIMPLE && flow) || !onScreen) return;
    // (Batch 232r PART TWO: heard a moment later, so a tap that opens another screen leaves it unrecorded, above)
    let later: ReturnType<typeof setTimeout> | null = null;
    const away = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) { if (later) clearTimeout(later); later = setTimeout(() => close("closed"), AWAY_SETTLES_MS); } };
    document.addEventListener("pointerdown", away, true);
    return () => { document.removeEventListener("pointerdown", away, true); if (later) clearTimeout(later); };
  }, [onScreen, close]);
  // (Batch 232, behind the switch: the first scroll closes it too. With the switch off a finger that starts a scroll
  // outside it closes it, as any tap there does, and a scroll by wheel, trackpad or keys leaves it up. Armed a moment after
  // it shows, so a page's own scroll as it opens, to a line tapped on Home, never closes it unseen)
  START_SIMPLE && useEffect(() => {
    if (!onScreen) return;
    const away = () => close("closed");
    const arm = setTimeout(() => window.addEventListener("scroll", away, { once: true, passive: true }), 600);
    return () => { clearTimeout(arm); window.removeEventListener("scroll", away); };
  }, [onScreen, close]);
  // (Batch 232: Home counting a visit may make the day's mint due: it looks again)
  START_SIMPLE && useEffect(() => {
    window.addEventListener(HOME_VISIT, look);
    return () => window.removeEventListener(HOME_VISIT, look);
  }, [look]);

  if (!card || !onScreen) return null;
  const hold = () => {
    held.current = true;
    touched.current = true;
    if (!heldSaid.current) { heldSaid.current = true; eggEvent(card.tripId, card.egg.day, "held", card.egg.id); }
  };
  const letGo = () => { held.current = false; arm(); };
  // (Batch 230, behind the switch: a traveler's is drawn in pages/TripOverview's slot under today's card, App's MintPlace)
  return (
    <div className={START_SIMPLE && flow ? "mb-3" : "fixed inset-x-0 z-[55] flex justify-center px-3 pointer-events-none"} style={START_SIMPLE && flow ? undefined : { bottom: START_SIMPLE ? "calc(env(safe-area-inset-bottom, 0px) + 76px + var(--now-button, 0px))" : "calc(env(safe-area-inset-bottom, 0px) + 76px)" }}>
      <section ref={ref} data-egg-card data-floating-ask="egg" aria-live="polite"
        onPointerDown={(e) => { if (!(e.target as HTMLElement).closest("button, a")) hold(); }} onPointerUp={letGo} onPointerCancel={letGo}
        onTouchStart={(e) => { touchY.current = e.touches[0]?.clientY ?? null; }}
        onTouchMove={START_SIMPLE && flow ? undefined : (e) => { const y = e.touches[0]?.clientY; if (touchY.current != null && y != null && y - touchY.current > 40) { touchY.current = null; close("closed"); } }}
        className={`relative pointer-events-auto w-full max-w-md rounded-2xl bg-[#e6e8fd] border border-[#c9cdf5] shadow-[0_10px_30px_rgba(38,42,82,.24)] p-3 pb-5 flex flex-col gap-3 ${leaving ? "egg-leave" : "egg-enter"}`}>
        <div className="flex gap-3">
        {photo?.src
          ? <img src={photo.src} alt="" className="shrink-0 w-[76px] h-[96px] rounded-xl object-cover" />
          : card.egg.cityId ? <span aria-hidden className="shrink-0 w-[76px] h-[96px] rounded-xl bg-[#d5d9f7]" /> : null}
        {/* The ✕ (Ken, Dec 12 2026: "The wandermints need a clear way to be dismissed immediately. The classic is an X.
            If it's there, I didn't see it." It wasn't: a tap elsewhere and a swipe down closed it, and neither shows.)
            A 44-point target in the corner; the glyph is small so the story stays the card's subject. */}
        <button type="button" onClick={() => close("closed")} aria-label="Close" data-egg-close
          className="absolute top-0 right-0 w-11 h-11 flex items-center justify-center rounded-tr-2xl text-[#3d4278] active:bg-[#d5d9f7]">
          <svg aria-hidden width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M2 2l10 10M12 2L2 12" /></svg>
        </button>
        <div className="min-w-0 flex-1 flex flex-col pr-8">
          <p className="text-[16px] leading-[1.35] text-[#262a52]" data-egg-stopped={stopped || undefined}>{stopped ? "Stopped. To get them back, turn on “A WanderMint each day” in Settings." : card.egg.text}</p>
          {stopped && <div className="mt-auto pt-1.5 text-[13px] text-[#4a4f86]">
            <button onClick={undo} data-egg-undo className="min-h-[44px] font-medium text-[#3d4278] underline-offset-2 hover:underline">Undo</button>
          </div>}
          {!stopped && card.kept && <p data-egg-kept className="mt-1 text-[12px] leading-[1.3] text-[#4a4f86]">Each one is kept in Settings, under My WanderMints.</p>}
        </div>
        </div>
        {/* Three separate buttons along the card's foot, in Ken's words of Dec 5 2026 (Batch 232r: they were three small
            underlined words run together). "More?" opens, outside Wander, the better of the two pages the WanderMint
            was checked on. Each is 44 points tall, the least Apple asks of a thing a thumb taps: Batch 232r round two. */}
        {!stopped && <div data-egg-choices className="flex flex-wrap gap-2">
          {!card.again && <button onClick={() => close("later")} data-egg-later className="min-h-[44px] px-3.5 inline-flex items-center rounded-full border border-[#b9bef0] bg-white/70 text-[14px] font-medium text-[#3d4278] active:bg-[#d5d9f7]">Later</button>}
          {/^https:\/\//.test(card.egg.more || "") && <a href={card.egg.more} target="_blank" rel="noopener noreferrer" onClick={() => close("more")} data-egg-more
            className="min-h-[44px] px-3.5 inline-flex items-center rounded-full border border-[#b9bef0] bg-white/70 text-[14px] font-medium text-[#3d4278] active:bg-[#d5d9f7]">More?</a>}
          <button onClick={() => close("stopped")} data-egg-stop className="min-h-[44px] px-3.5 inline-flex items-center rounded-full border border-[#b9bef0] bg-white/70 text-[14px] font-medium text-[#3d4278] active:bg-[#d5d9f7]">Want these to stop?</button>
        </div>}
        {/* Ken's name for them, a joke and not a legal mark (Dec 5 2026: "a smaller finer text of WanderMint with a
            registered trademark symbol to the right of it"), in the card's lower right corner, under the buttons */}
        <span aria-hidden className="pointer-events-none absolute right-3 bottom-1 text-[10px] tracking-[0.04em] text-[#4a4f86]">WanderMint<sup className="text-[7px] ml-[1px]">®</sup></span>
      </section>
    </div>
  );
}
