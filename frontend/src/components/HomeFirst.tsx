/**
 * A traveler's first screen of Home (Batch 232, behind lib/startSimple). Ken (Dec 19 2026): "10 nontechnical people would
 * like their vacation to be better… They should have the product expose its functionality to them." Top to bottom, under
 * the map: the top's two rows (HomeTop), Scout's one card with its questions to tap (ScoutUnit), today's card (TripGlance
 * hands it the day), then the visit's one offer.
 * The rules are lib/homeFirst.ts.
 */
import { Fragment, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { guideData, savedGuideData, planInHand, planRefused, PLAN_ARRIVED } from "../lib/guideData";
import { livedDay } from "../lib/dayZone";
import { myDays } from "../lib/planScreens";
import { nowMinutesOn } from "../lib/guideDisplay";
import { dayForecastFor, savedDayForecast, FORECAST_KEPT, askAgainWhenSeen, type DayForecast } from "../lib/forecast";
import { takeVisitAsk } from "../lib/visitAsks";
import { onScoutAsk, scoutAskNow } from "../lib/scoutAsk";
import { SCOUT_BUBBLE_PATH, SCOUT_LISTEN } from "../lib/scoutBubble";
import { voiceSupported } from "../lib/voice";
import {
  greetingWords, homeVisitNow, offersMayShow, weatherWords, scoutQuestions, ASK_SCOUT_ROW,
  DRIVER_BUTTON, DIRECTIONS_WORDS, UNTIL_YOU_LEAVE, flightStillAhead, welcomeHomeShows, cardHeading, NO_FLIGHT_HOME, bandWeather, THE_OTHERS_TODAY, ROW_PAD, ROW_MIN,
  partMargin, sectionMargin, SECTION_TOP, boxTop, boxFoot, CARD_FOOT, hasTail, fitTripRow, SEE_ALL_TOMORROW, SEE_ALL_TODAY, SEE_EVERYONES_DAY, NOTHING_TODAY, NEW_HOME_NOTE, NEW_HOME_ASK, newHomeNoteDue, newHomeNoteClosed, type FirstLine, type NextForYou,
} from "../lib/homeFirst";
import CopyButton from "./CopyButton";
// (components/AddressCopy's Grab button, fetched when the sheet opens: imported here directly it would move the module ahead
// in the bundle and change the switch-off build)
type AddressCopyModule = typeof import("./AddressCopy");

/** This person's visit to this trip's Home: counted as Home draws, and again when the phone shows Wander after a while */
function useHomeVisit(tripId: string): number {
  const { user } = useAuth();
  const who = user?.travelerId || user?.displayName || null;
  const [visit, setVisit] = useState(() => homeVisitNow(tripId, who));
  useEffect(() => {
    setVisit(homeVisitNow(tripId, who));
    const seen = () => { if (document.visibilityState === "visible") setVisit(homeVisitNow(tripId, who)); };
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [tripId, who]);
  return visit;
}

/** The hour on the phone's own clock, kept current while Home is open */
function useHour(): number {
  const [h, setH] = useState(() => new Date().getHours());
  useEffect(() => {
    const t = setInterval(() => setH(new Date().getHours()), 60_000);
    return () => clearInterval(t);
  }, []);
  return h;
}

/** This phone's copy of the trip, drawn again when a newer one arrives and each minute */
function useGuideCopy(tripId: string) {
  const [, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    // (refused, drawn again too: the line under the greeting waits for the plan; and again when it arrives. Batch 232p)
    guideData(tripId).then(() => { if (live) setTick((n) => n + 1); }).catch(() => { if (live) setTick((n) => n + 1); });
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    const came = (e: Event) => { if (live && (e as CustomEvent<{ tripId: string }>).detail?.tripId === tripId) setTick((n) => n + 1); };
    window.addEventListener(PLAN_ARRIVED, came);
    return () => { live = false; clearInterval(t); window.removeEventListener(PLAN_ARRIVED, came); };
  }, [tripId]);
  return savedGuideData(tripId);
}

/**
 * The new Home's top, under the map (Batch 236 A; Ken, Dec 21 2026: "Almost a half inch wasted space at the top where the
 * name and the gear are"): two rows, the same for a planner and for everyone else.
 * Row 1: "Good morning, Andy." at the left, search and the gear at the right, each 44 by 44. Row 2, one line of small
 * words: the dates, " · ", then the trip's name and its chevron, one target at the row's end (the trip picker, 44 pt to tap
 * without making the row taller); a long name is cut with "…", the dates never. After the trip, under
 * "Welcome home" (no greeting there, Batch 232b), the trip's name stands in row 1 and the dates alone in row 2. `children`:
 * the line for a stop the map can't show, under row 2. "?", "What changed", the person's name and the Ideas chip left the
 * top for Home's list and Settings; "This is your trip, day by day." left with them (the card under it says so).
 * `title` and `dates` are null until the person's own plan is on the phone (Batch 232p): row 2 keeps its height while the
 * plan's answer is awaited, and closes once the answer is that it isn't here (Batch 236, after reader 236-A), Scout's card
 * then one gap under the greeting.
 * After reader 236-A: row 1 is always the greeting, search and the gear, and never cuts the greeting. A planner's "N to
 * review" is a quiet chip that ends row 2 ("3 to review ›"); the name shortens before the dates do.
 * Round three (the lead: 84 pt or less from the map's foot to Scout's card, and a tap on the greeting's words opens
 * nothing): row 1 is 40 pt, the greeting's line box 24 pt (its words' own height) with 6 pt above it; search and the
 * gear keep 44 by 44 by standing 4 pt over the map's foot, centred on the greeting's line. Row 2's two targets, the name
 * and the review chip, reach 44 pt from row 1's foot downward only: never over search or the gear, and 10 pt clear of the
 * greeting's words (a touch snaps to a control up to 8 pt away, measured; at 10 pt, nothing).
 * Round four (the lead: an empty band is measured on what is drawn, never on a tap area; from row 2's drawn words to the
 * top of Scout's card is the cards' own step, 12 pt, never more than 16): Scout's card stands 11 pt under row 2's line box
 * (14 pt under a planner's chip, whose outline reaches 2 pt lower: 12 pt under it). Round four-B (the lead: even padding in
 * Scout's card, no strip): the name's 44 pt reach is centred on its words, 11 pt above its line and 13 below, lying over
 * the band under the greeting (nothing to tap there) and 2 pt over the card's top border; 1 pt under the greeting's line
 * box, so a tap on the greeting's words opens nothing (measured). The review chip, under the gear, keeps its reach from row
 * 1's foot down, never over search or the gear.
 * Row 2 fits its width (lib/homeFirst fitTripRow): the dates leave whole before the name is cut, and a name too long
 * even alone ends "…" with no space before the dots. With no row 2 (no plan on the phone), Scout's card is 1 pt under row
 * 1, 12 pt under the greeting's words.
 */
export function HomeTop({ tripId, title, dates, onPicker, review, onReview, onSearch, onSettings, children }: {
  tripId: string; title: string | null; dates: string | null; onPicker: () => void; review: number; onReview: () => void;
  onSearch: () => void; onSettings: () => void; children?: ReactNode }) {
  const { user } = useAuth();
  const hour = useHour();
  const copy = useGuideCopy(tripId);
  const home = !!copy && welcomeHomeShows(copy, viewerOf(user));
  // (after the trip: the trip's name where the greeting stands, in its size and weight, with row 2's chevron; one target)
  const nameInRow1 = title ? (
    <button type="button" onClick={onPicker} data-trip-picker-large className="flex-1 min-w-0 h-[44px] self-end flex items-center text-left">
      <span className="truncate text-xl leading-6 font-light text-[#3a3128]">{title}</span>
      <TripCaret large />
    </button>
  ) : <span className="flex-1" />;
  // (row 2 closes once the plan's answer is that it isn't on the phone; held while that answer is awaited)
  const row2 = !!title || !planRefused(tripId);
  // (row 2 fitted to its width, before the screen is painted and again when the width or the type changes)
  const line = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ dates: boolean; name: string } | null>(null);
  const named = !home && !!title;
  useLayoutEffect(() => {
    const row = line.current;
    if (!row || !named) { setFit(null); return; }
    const measureRow = () => {
      const font = getComputedStyle(row).font;
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx) return;
      ctx.font = font;
      const chip = row.querySelector<HTMLElement>("[data-review]");
      const room = row.clientWidth - (chip ? chip.offsetWidth + parseFloat(getComputedStyle(chip).marginRight || "0") : 0) - CARET_ROOM;
      const next = fitTripRow(room, dates, title!, (s) => ctx.measureText(s).width);
      setFit((f) => (f && f.dates === next.dates && f.name === next.name ? f : next));
    };
    measureRow();
    const seen = new ResizeObserver(measureRow);
    seen.observe(row);
    let live = true;
    document.fonts?.ready.then(() => { if (live) measureRow(); }).catch(() => { /* the first measure stands */ });
    return () => { live = false; seen.disconnect(); };
  }, [named, title, dates, review]);
  const datesShown = !named || !fit || fit.dates;
  return (
    <div className={!row2 ? "mb-px" : review > 0 ? "mb-[13px]" : "mb-[11px]"} data-home-top>
      {/* (40 pt: search and the gear stand 4 pt over the map's foot to keep 44 by 44, above it; see HomeTop) */}
      <div data-home-top-row className="relative z-[1] flex items-center h-10">
        {home ? nameInRow1 : <p className="flex-1 min-w-0 mb-1 text-xl leading-6 font-light text-[#3a3128]" data-home-greeting>{greetingWords(user?.displayName, hour)}</p>}
        {/* Search the trip: opened and its box focused in the same tap, so the iPhone's keyboard comes up with it */}
        <button type="button" onClick={onSearch} aria-label="Search the trip" data-search-open
          className="shrink-0 self-end text-[#6b5d4a] w-[44px] h-[44px] flex items-center justify-center">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        </button>
        {/* (the gear's own edge on the page's right edge, the cards' edge below it: its 44 pt reach past it) */}
        <button type="button" onClick={onSettings} aria-label="Settings"
          className="shrink-0 self-end -mr-[13px] text-[#6b5d4a] w-[44px] h-[44px] flex items-center justify-center">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.32 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </button>
      </div>
      {row2 && (
        <div ref={line} className="relative z-[1] flex items-center min-w-0 text-sm text-[#6b5d4a]" data-home-top-line>
          {/* (the dates plain, never cut, and gone whole when the row cannot hold them; then the trip's name and its chevron,
              one target at the row's end) */}
          {datesShown && <span className="shrink-0 whitespace-nowrap" data-home-top-dates>{dates ?? "\u00a0"}</span>}
          {named && <>
            {dates && datesShown && <span aria-hidden className="shrink-0 whitespace-pre"> · </span>}
            {/* (its reach: 12 pt above the line and 11 below, to Scout's card's top edge, never over it, and 10 pt under the greeting's middle; round six) */}
            <button type="button" onClick={onPicker} data-trip-picker aria-label={title!} className="min-w-0 pt-[12px] pb-[11px] -mt-[12px] -mb-[11px] flex items-center text-left">
              <span className="whitespace-nowrap overflow-hidden" data-trip-name>{fit ? fit.name : title}</span>
              <TripCaret />
            </button>
          </>}
          {/* (a planner with something to review: a quiet chip that ends the row, its reach downward only) */}
          {review > 0 && (
            // (its 20 pt chip in the row's 20 pt, under row 1's foot. Round five: the 22 pt chip's foot stood 2 pt below the
            // row's words, so Scout's card could not be 12 pt under the chip and 16 or less under the words at once. Round six,
            // the lead: its reach ran 12 pt down into Scout's card and a tap there opened the review; now 32 pt tall, from the
            // gear's foot to 1 pt above the card's top edge, and the chip with 8 pt at each side, the right taken back so the
            // chip stands where it stood)
            <button type="button" onClick={onReview} data-review className="ml-auto shrink-0 pl-2 pr-2 -mr-2 pb-[12px] -mb-[12px] flex items-start">
              <span className="block h-[20px] px-2 rounded-full border border-[#e0d8cc] bg-white text-xs leading-[18px] text-[#514636] whitespace-nowrap">{review} to review ›</span>
            </button>
          )}
        </div>
      )}
      {children}
    </div>
  );
}

/** The room row 2 keeps for the chevron after the name: its 12 pt and the 6 pt before it */
const CARET_ROOM = 18;
/** The trip picker's one mark, a chevron, after the trip's name in row 2 and, after the trip, in row 1 (round three: the
 *  "▾" after the trip was a second glyph for the same control) */
const TripCaret = ({ large = false }: { large?: boolean }) => (
  <svg data-trip-caret width={large ? 14 : 12} height={large ? 14 : 12} viewBox="0 0 12 12" className="ml-1.5 shrink-0 text-[#6b5d4a]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" /></svg>
);

/** The note for a person who knew the old Home (Batch 232m; Ken, Dec 20 2026: "a lightweight "what changed" panel for
 *  her on the biggest changes that might confuse her. First use. Easy to understand. Easy to dismiss."): a small sheet
 *  over the new Home on its first open on this phone, the Home visible behind it. "Got it", or a tap outside it, closes it
 *  for good. It takes the visit's one ask, so nothing else of Wander's asks on this open. Never to a new person
 *  (lib/homeFirst newHomeFirstOpen). */
export function NewHomeNote() {
  const [open, setOpen] = useState(() => {
    const due = newHomeNoteDue();
    if (due) takeVisitAsk(NEW_HOME_ASK);
    return due;
  });
  const close = () => { newHomeNoteClosed(); setOpen(false); };
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { newHomeNoteClosed(); setOpen(false); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/20" onClick={close} data-new-home-note>
      <div role="dialog" aria-modal="true" aria-labelledby="new-home-note-title" className="w-full sm:max-w-md sm:mx-4 bg-white rounded-t-2xl sm:rounded-2xl shadow-xl px-5 pt-5"
        onClick={(e) => e.stopPropagation()} style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)" }}>
        <h2 id="new-home-note-title" className="text-lg font-medium text-[#3a3128]">{NEW_HOME_NOTE.title}</h2>
        {NEW_HOME_NOTE.lines.map((l) => <p key={l} className="text-[15px] leading-snug text-[#514636] mt-2.5">{l}</p>)}
        <button type="button" onClick={close} data-new-home-note-close
          className="mt-5 w-full min-h-[48px] rounded-xl bg-[#514636] text-white text-[15px] font-medium">{NEW_HOME_NOTE.button}</button>
      </div>
    </div>,
    document.body,
  );
}

/**
 * The new Home fades into its background before the floating bar (Batch 236 round four, the lead: half-letters showed sharp
 * under the bar and in the strip at the screen's foot; iOS apps with a floating bar fade what passes under it). One layer,
 * fixed to the screen's foot under the bar (the bar's own layer is above it), as tall as the bar's box and FADE_ABOVE more:
 * clear at its top, the page's own colour from the bar's top down. It takes no touch, and nothing else fixed or at the
 * bottom changes; its height follows the bar's box as the bar measures itself (components/BottomNav).
 */
export function HomeBarFade() {
  const [h, setH] = useState<number | null>(null);
  useEffect(() => {
    const bar = document.querySelector<HTMLElement>("nav.wander-bar");
    if (!bar) return;
    const size = () => setH(Math.round(bar.getBoundingClientRect().height));
    size();
    const seen = new ResizeObserver(size);
    seen.observe(bar);
    window.addEventListener("resize", size);
    return () => { seen.disconnect(); window.removeEventListener("resize", size); };
  }, []);
  if (!h) return null;
  return (
    <div aria-hidden data-home-bar-fade className="fixed left-0 right-0 bottom-0 z-40 pointer-events-none"
      style={{ height: h + FADE_ABOVE, background: `linear-gradient(to bottom, rgba(250,248,245,0) 0, #faf8f5 ${FADE_ABOVE}px, #faf8f5 100%)` }} />
  );
}
/** How far above the bar's box the page starts to fade (round four) */
const FADE_ABOVE = 28;

/** The visit's one offer, under today's card: nothing on a person's first visit */
export function OfferSpot({ tripId, children }: { tripId: string; children: ReactNode }) {
  const visit = useHomeVisit(tripId);
  if (!offersMayShow(visit)) return null;
  return <div data-ask-slot>{children}</div>;
}

// (Batch 241 H2: the bar's Scout tab at rest, the same outline bubble, so the row and the tab are plainly one thing)
const ScoutBubble = () => (
  <svg data-scout-row-bubble width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-[#514636]" aria-hidden>
    <path d={SCOUT_BUBBLE_PATH} />
  </svg>
);

/** The row of questions fades at its right edge, so a question the edge cuts reads as "more this way" (Batch 236 B); once
 *  it has been scrolled, at its left edge too, as at its right (round six: the first question stood cut sharp at the
 *  card's left edge), and never before */
// (Batch 240: the fade ran 28 pt to the very edge, so at 402 pt a question's letters stood cut at the card's border; it
// now ends 8 pt before the edge, over 40 pt, at every width)
const CHIPS_FADE = "linear-gradient(to right, #000 calc(100% - 48px), transparent calc(100% - 8px))";
const CHIPS_FADE_BOTH = "linear-gradient(to right, transparent 8px, #000 48px, #000 calc(100% - 48px), transparent calc(100% - 8px))";

/**
 * Scout on Home, one card (Batch 236 B; Ken, Dec 21 2026: "split scout that's confusing even though there's no other way
 * to do it"), right under the top's two rows. It replaced Batch 232j's row "Ask Scout anything about the trip" and the
 * "Try asking Scout" card far below it. Line 1, 44 pt: the bar's Scout glyph and "Ask Scout anything about the trip", a
 * button (never a text field, so nothing on Home brings up the keyboard) that opens Scout with its box empty. Under a
 * hairline, line 2: the questions by the trip's clock as chips in one row that scrolls sideways, each one line of words and
 * 44 pt to tap; a tap asks at once (the person chose those words). The row's right edge fades and no scrollbar shows; room
 * at its end lets the last chip stand clear of the fade. Until the plan is on the phone every question needs it, so none
 * is offered (Batch 232r PART TWO, as Scout's own welcome offers none); with none, line 1 alone, no hairline. The questions
 * come when the plan does: useGuideCopy hears it.
 * One Scout card at every hour (round three, the lead). Round four: "Ask Scout anything about the trip" with its glyph is
 * the card's first line at every hour and the questions stay; the evening question or the nightly ask, when the visit's
 * offer gives it (lib/scoutAsk), stands under them in the same card, its answers outlined buttons (an answer never looks
 * like a question). Even padding (round four-B): the first line 44 pt from the card's top edge, its words centred; the
 * chips' row 2 pt above and below its 44 pt buttons, so 8 pt of card above and below each chip.
 */
export function ScoutUnit({ tripId }: { tripId: string }) {
  const { user } = useAuth();
  const copy = useGuideCopy(tripId);
  const zone = copy?.trip.timeZone || "Asia/Tokyo";
  const day = livedDay(copy?.days || [], zone);
  const dates = (copy?.days || []).map((d) => String(d.date).slice(0, 10)).sort();
  const own = dates.length ? myDays(copy?.status?.mine, dates[0], dates[dates.length - 1]) : null;
  // (the last evening: the flight home's two questions while a flight of theirs is still ahead, else none; Batch 232b.
  // After the trip, when "Welcome home" shows, none: Batch 232c)
  const questions = scoutQuestions(nowMinutesOn(day.date, day.zone), !!own && day.date === own.last, !!copy && flightStillAhead(copy.items, viewerOf(user), zone),
    !!copy && welcomeHomeShows(copy, viewerOf(user)));
  const offered = !copy && !planInHand(tripId) ? [] : questions;
  const ask = (question: string) => window.dispatchEvent(new CustomEvent("wander:ask-scout", { detail: { question } }));
  const asks = useSyncExternalStore(onScoutAsk, scoutAskNow, scoutAskNow);
  // (the row moved sideways: both edges fade)
  const [moved, setMoved] = useState(false);
  const fade = moved ? CHIPS_FADE_BOTH : CHIPS_FADE;
  const canTalk = voiceSupported();
  return (
    <section data-scout-unit aria-label="Scout" className="mb-[13px] rounded-xl bg-white border border-[#e0d8cc] overflow-hidden">
      {/* (Batch 241 A2: a mic at the row's right end, "Talk to Scout": one tap opens Scout already listening, the way the
          older bar's mic does, inside the tap; the words wait in the box until Send. Only where the phone can listen) */}
      <div className="flex items-center">
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("wander-open-chat"))} data-scout-ask-row
          className="flex-1 min-w-0 flex items-center gap-2.5 min-h-[44px] pl-4 text-left text-sm text-[#6b5d4a]">
          <ScoutBubble />
          {ASK_SCOUT_ROW}
        </button>
        {canTalk && (
          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(SCOUT_LISTEN))} data-scout-row-mic aria-label="Talk to Scout"
            className="shrink-0 min-h-[44px] min-w-[44px] mr-1 flex items-center justify-center text-[#514636]">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" />
            </svg>
          </button>
        )}
      </div>
      {offered.length > 0 && (
        <div className="border-t border-[#efe9df]">
          <div data-scout-chips className="flex gap-2 overflow-x-auto py-0.5 pl-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            onScroll={(e) => setMoved(e.currentTarget.scrollLeft > 0.5)}
            style={{ maskImage: fade, WebkitMaskImage: fade, overscrollBehaviorX: "contain" }}>
            {offered.map((q) => (
              <button key={q} type="button" onClick={() => ask(q)} data-scout-question className="shrink-0 min-h-[44px] flex items-center">
                <span className="whitespace-nowrap px-3 py-1.5 rounded-full bg-[#f6f1e8] text-sm text-[#3a3128]">{q}</span>
              </button>
            ))}
            {/* (room at the row's end, under the fade, so the last question can be scrolled clear of it; Batch 240, the fade's
                48 pt) */}
            <span aria-hidden className="shrink-0 w-10" />
          </div>
        </div>
      )}
      {/* (the evening question or the nightly ask, under the questions; its answers outlined buttons, 44 pt) */}
      {/* (as much drawn space under its hairline as under its answers, 12.5 pt each; round seven: 16.5 above, 12.5 below) */}
      {asks && (
        <div data-scout-asks={asks.name} role="group" aria-label={asks.label} className="border-t border-[#efe9df] px-4 pt-2 pb-3">
          <p className="text-[15px] leading-snug text-[#3a3128]" data-scout-asks-words>{asks.words}</p>
          {asks.more && <p className="text-xs text-[#6b5d4a] mt-0.5">{asks.more}</p>}
          {asks.answers.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {asks.answers.map((a) => (
                <button key={a.words} type="button" onClick={a.onClick} disabled={a.disabled} data-scout-answer
                  className={`${SMALL_BUTTON} px-3 disabled:opacity-60${a.first ? " font-medium" : ""}`}>{a.words}</button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

/** Today's weather where the person sleeps, the numbers Home's top line had (lib/forecast, as components/TodayWeather
 *  reads it), for the card's photo band. `none`: no forecast for today is to be had (the day is over where the trip is,
 *  or Wander's server and this phone have none), and the band is then no taller than its words (Batch 232b); while the
 *  first ask is out, the band keeps its height, so nothing moves when the forecast arrives. */
function useCardForecast(tripId: string, date: string, japanToday: string, away: boolean): { f: DayForecast | null; none: boolean } {
  const over = away || date < japanToday;
  const [f, setF] = useState<DayForecast | null>(() => (over ? null : savedDayForecast(tripId, date)));
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (over) { setF(null); return; }
    let live = true;
    setF(savedDayForecast(tripId, date));
    setAsked(false);
    const ask = () => dayForecastFor(tripId, date).then((x) => { if (live && x) setF(x); }).finally(() => { if (live) setAsked(true); });
    ask();
    const stop = askAgainWhenSeen(ask);
    const kept = (e: Event) => {
      const d = (e as CustomEvent<{ tripId: string; date: string }>).detail;
      if (live && d?.tripId === tripId && d.date === date) { const x = savedDayForecast(tripId, date); if (x) setF(x); }
    };
    window.addEventListener(FORECAST_KEPT, kept);
    return () => { live = false; stop(); window.removeEventListener(FORECAST_KEPT, kept); };
  }, [tripId, date, over]);
  return { f, none: !weatherWords(f) && (over || asked) };
}

/** The weather's line under the city, or on a day with two cities a line for each, named (Batch 232f); a tap opens
 *  "Weather, day by day". A rain caveat's words stay together on one line (Batch 232m-4: "(other" ended a line). Each
 *  line is a block; what wraps starts at the band's own edge, the 33 pt every word on the card starts at (round three, the
 *  lead: the hanging indent of Batch 232m-5 put "(other forecasts drier)" 15 pt in from every other edge). */
function CardWeather({ lines }: { lines: string[] }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/weather")} data-card-weather
      className="block text-left text-sm text-[#514636]">
      <span className="sr-only">{lines.length > 1 ? "Today's weather. " : "Today's weather where you sleep: "}</span>
      {lines.map((l) => {
        return <span key={l} className="block" data-weather-line>{l}</span>;
      })}
    </button>
  );
}

/** The small bordered button of Home's card (Batch 236, after reader 236-A: one control style in a box): "Show a driver
 *  the address", and "Directions ↗" beside it or under a line under way; 44 pt tall */
const SMALL_BUTTON = "inline-flex items-center justify-center min-h-[44px] px-2.5 rounded-lg border border-[#e0d8cc] bg-white text-sm text-[#514636] whitespace-nowrap";
/** A list's rows parted by a hairline, from the words' edge to the card's right inner edge; none above its first row or
 *  under its last (Batch 236, after reader 236-A) */
const DIVIDED = "[&>li+li]:border-t [&>li+li]:border-[#efe9df]";
/** Two buttons on one row fill it edge to edge, each growing in proportion to its words (round three, the lead: Tonight's
 *  pair took their own widths and left the box ragged on the right); neither wraps */
const growBy = (words: string) => ({ flex: `${words.length} 1 auto` });
/** The row that ends today's own list: under "Nothing on the plan for you today." it says what it opens, everyone's day
 *  (round three, the lead: "there is nothing; see all of it" read as a contradiction); with lines of their own, as given */
function seeAllWords(words: string, next: NextForYou): string {
  return next.lines.length === 0 && next.empty === NOTHING_TODAY && words === SEE_ALL_TODAY ? SEE_EVERYONES_DAY : words;
}
/** What that row opens: "See everyone's day ›" lands on the day with the others' plans open, as "What the others do
 *  today (n) ›" does (Batch 243 round four, the second reader: a person with nothing of their own tapped it and met them closed behind a second tap) */
function seeAllOpen(seeAll: { words: string; open: () => void; everyone?: () => void }, next: NextForYou): () => void {
  return seeAllWords(seeAll.words, next) === SEE_EVERYONES_DAY && seeAll.everyone ? seeAll.everyone : seeAll.open;
}

/**
 * A line of today's card, the person's own or (Batch 232f) another's. One left edge, the card's inner edge (Batch 236,
 * after reader 236-A: the empty time column beside untimed rows read as ragged): a line with a time carries it on its own
 * small line above its words, "6:00 PM"; a line under way "Started 4:00 PM" (Batch 232r's word); a moved one "6:00 PM ·
 * was 5:30 PM" (Batch 232q). The words keep their size and run the card's whole inner width. About 11 pt above and below
 * them, at least 44 pt to tap. A line whose place the plan holds, under way (Batch 236 D) or the person's next timed line
 * before it begins (round three, the lead: the move day's 10:30 meeting at 9:00 AM had its street and no way there), has
 * "Directions ↗" at the row's right, centred top to bottom on the row (round four, the lead: it hung below a squeezed
 * address); the row's words, its time, title and address, all wrap at one width that leaves the button its room. The
 * button's outline is compact (32 pt) so the row does not grow for it; its reach is 44 pt. A link in a button is neither,
 * so the button stands over the row, not in it.
 */
function LineRow({ l, open, others = false }: { l: FirstLine; open: () => void; others?: boolean }) {
  const row = (
    <button type="button" onClick={open} {...(others ? { "data-others-line": true } : { "data-next-for-you": true })} className="w-full text-left flex flex-col justify-center"
      style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN, ...(l.directions ? { paddingRight: DIR_ROOM } : {}) }}>
      {l.time && (
        <span className="block text-xs leading-4 text-[#6b5d4a] tabular-nums" data-line-time>
          {l.started && <span data-started>Started </span>}{l.time}
          {/* (a time the plan moved: what it was, for a day; Batch 232q) */}
          {l.was && <> · <span className="text-[#8a3a1a]" data-was>was {l.was}</span></>}
        </span>
      )}
      <span className="block text-sm text-[#3a3128] leading-snug">
        {l.title}
        {/* (under a line with its directions, the place whole: it is where the person is going; Batch 236 D) */}
        {l.place && <span className={`block text-xs leading-4 text-[#6b5d4a] mt-0.5 ${l.directions ? "[overflow-wrap:anywhere]" : "truncate"}`} data-line-place>{l.place}</span>}
        {/* (a person's own flight before it lands: when and where, Batch 232f) */}
        {l.lands && <span className="block text-xs text-[#514636] mt-0.5" data-line-lands>{l.lands}</span>}
        {/* (a flight with no time: the plan's own note, whole, its lines kept; Batch 232d. The one line left of a day: its
            note, three lines at most, Batch 243 C, round two) */}
        {l.note && <span className={`text-xs text-[#6b5d4a] mt-0.5 ${l.noteThreeLines ? "line-clamp-3" : "block whitespace-pre-line"}`} data-line-note>{l.note}</span>}
        {/* (a plan someone added in Wander: who, as the day page says it; Batch 241 round three) */}
        {l.added && <span className="block text-xs leading-4 text-[#6b5d4a] mt-0.5" data-line-added>{l.added}</span>}
      </span>
    </button>
  );
  if (!l.directions) return row;
  return (
    <div data-line-with-directions className="relative">
      {row}
      {/* (centred on the row at its right: a 44 pt reach around a 32 pt outline) */}
      <a href={l.directions} target="_blank" rel="noreferrer" data-line-directions aria-label={`Directions in Maps to ${l.place || l.title}`}
        className="absolute right-0 top-1/2 -translate-y-1/2 h-[44px] flex items-center">
        <span className={DIR_OUTLINE}>{DIRECTIONS_WORDS}</span>
      </a>
    </div>
  );
}
/** "Directions ↗" on a row (round four): the room the row's words leave it (its width and a gap), and its compact
 *  outline, the card's small button in a 32 pt height */
const DIR_ROOM = 112;
const DIR_OUTLINE = "inline-flex items-center h-8 px-2.5 rounded-lg border border-[#e0d8cc] bg-white text-sm text-[#514636] whitespace-nowrap";

/** The sheet "Show a driver the address" opens over Home: the hotel's name, its address large enough to read at arm's
 *  length, the hotel's phone number when the plan holds one (a tap calls it; Batch 232r), and the three ways on
 *  (components/AddressCopy's copy and Grab buttons; Maps). */
function DriverSheet({ name, address, phone, country, mapsHref, onClose }: { name: string; address: string; phone: string | null; country: string | null; mapsHref: string; onClose: () => void }) {
  const [grab, setGrab] = useState<AddressCopyModule | null>(null);
  useEffect(() => {
    let live = true;
    import("./AddressCopy").then((m) => { if (live) setGrab(m); }).catch(() => { /* Copy address and Maps still work */ });
    return () => { live = false; };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/20 backdrop-blur-sm" onClick={onClose} data-driver-sheet>
      <div role="dialog" aria-label={`The address of ${name}`} className="w-full sm:max-w-md sm:mx-4 bg-white rounded-t-2xl sm:rounded-2xl shadow-xl max-h-[60vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()} style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 16px)" }}>
        <div className="px-4 pt-4 pb-2 border-b border-[#f0ece5] flex items-center justify-between">
          <h3 className="text-base font-medium text-[#3a3128]">{name}</h3>
          <button onClick={onClose} aria-label="Close" className="min-h-[44px] min-w-[44px] text-[#6b5d4a] hover:text-[#6b5d4a] text-lg">&times;</button>
        </div>
        <div className="px-4 pt-3">
          <p className="text-[28px] leading-tight font-semibold text-[#3a3128] [overflow-wrap:anywhere]" style={{ userSelect: "text", WebkitUserSelect: "text" }} data-driver-address>{address}</p>
          {/* (the hotel's own number, as the day page's night card gives it: a driver who can't find the door can call; Batch 232r) */}
          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} data-driver-phone className="inline-flex items-center min-h-[44px] mt-1 text-[20px] text-[#3a3128] underline underline-offset-2 tabular-nums">{phone}</a>}
          <div className="mt-4 flex flex-wrap gap-2">
            <CopyButton text={address} what={`address of ${name}`} label="Copy address" className="flex-1 min-w-[118px]! px-2! whitespace-nowrap" />
            {grab && grab.grabRunsIn(country) && <grab.GrabButton address={address} name={name} />}
            <a href={mapsHref} target="_blank" rel="noreferrer"
              className="flex-1 inline-flex items-center justify-center min-h-[44px] min-w-[118px] px-2 rounded-lg bg-[#f0ebe3] text-[14px] text-[#3a3128] whitespace-nowrap">Maps ↗</a>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

export interface FirstCardProps {
  /** the photo band, "TODAY · MONDAY, DEC 21", the city and under it today's weather, as TripGlance draws it: `weather`
   *  is the weather's line (or nothing), `fit` says the band is to be no taller than its words (no forecast to be had) */
  band: (weather: ReactNode, fit: boolean) => ReactNode;
  /** whose and which day's weather the band shows; `zone` the trip's clock today; `leaves` when the person's own first
   *  flight or train today leaves (ms), or null with none: on a day with two cities the city they are in now is named first
   *  (Batch 232f) */
  forecast: { tripId: string; date: string; japanToday: string; away: boolean; zone: string; leaves: number | null };
  /** the person's own lines, their own flights and trains today among them, passed or not (Batch 232b) */
  next: NextForYou;
  /** a day this person lands, with one hotel tonight (Batch 232c): tonight's row, its address and the driver's button
   *  are ONE box under the lines, with the two ways on from the airport (`way`) while the switch-off card would show its
   *  own "Getting from …" (from the landing until four hours after) */
  landing: { way: { airport: string; hotel: string; mapsHref: string; say: CurbWords | null } | null } | null;
  /** the person's own last day, and the plan holds no flight of theirs leaving (Batch 232d): one line saying so (with
   *  nothing to tap, Batch 232e) */
  noFlightHome?: boolean;
  /** on a day this person crosses a border: the papers row with a paper kept (Batch 232b), or with none "Entering
   *  Cambodia today · If the officer asks ›" (Batch 232m-5; components/BorderPapers BorderPapersToday), inside today's
   *  own lines, directly above "and N more today ›" or "See all of today ›" (Batch 232m-9; after them since 232m-6);
   *  nothing inside the border's landing window, when it is `papersFirst` */
  papers: ReactNode;
  /** that row inside the border's landing window (Batch 232m-5): the card's first row, above a deadline and "Next for
   *  you" */
  papersFirst?: ReactNode;
  openLine: (l: FirstLine) => void;
  /** more of the person's own lines left today than the card lists (lib/homeFirst ownLinesToday): one row under them,
   *  "and N more today ›", that opens the day page at the first of those (Batch 232m-5) */
  moreToday?: { words: string; open: () => void } | null;
  later: { words: string; open: () => void } | null;
  /** with the person's next own line tomorrow, whether or not lines of theirs remain today (Batch 232h; Batch 244, lib/homeFirst
   *  tomorrowPreview): tomorrow's label and
   *  lines at the card's foot, under "See all of today ›" where the Tomorrow row stands on other days (Batch 232i: today
   *  first), each opening tomorrow's page; "See all of tomorrow ›" when more remain. The card's bottom Tomorrow row is then
   *  not passed. */
  tomorrowAhead?: { label: string; lines: FirstLine[]; open: (l: FirstLine) => void; more: boolean; openAll: () => void } | null;
  /** the row "What the others do today (3) ›", with three or more of their lines */
  others: { words: string; open: () => void } | null;
  /** with one or two lines of the others today, the lines themselves where the row was (Batch 232f) */
  othersLines?: FirstLine[] | null;
  /** with no line of the person's own left today, the others' lines under way now, in the order begun: directly under
   *  "Nothing on the plan for you today.", above Tonight, and not again under "The others today" (Batch 236, the
   *  slept-in moment; lib/homeFirst begunOthersFirst) */
  begunOthers?: FirstLine[] | null;
  /** "Tonight · …" as TripGlance words it, or nothing */
  tonight: ReactNode;
  /** on a day the person changes hotels, before they leave: the hotel they woke in, said above tonight's with its own
   *  driver sheet and Maps link (Batch 232r PART TWO; TripGlance decides when) */
  wokeIn?: { name: string; address: string; phone: string | null; country: string | null; mapsHref: string; directionsHref: string } | null;
  /** tonight's one hotel with an address: the button and its sheet */
  driver: { name: string; address: string; phone: string | null; country: string | null; mapsHref: string } | null;
  /** directions in Maps from where the phone is to tonight's one hotel, on every day the card names it (Batch 232f) */
  hotelDirections?: string | null;
  /** "See all of today ›": when every own line left today is listed, or the day has none, the row at the end of today's
   *  own lines, in their style and place, where "and N more today ›" stands on other days; never both, and nowhere else
   *  (Batch 232m-7: one way to the rest of today) */
  /** `everyone`: where "See everyone's day ›" goes (the day, the others' plans open) */
  seeAll: { words: string; open: () => void; everyone?: () => void };
  /** tomorrow at the card's foot when tomorrowAhead is not given (Batch 232f): its label, its first timed line as the
   *  switch-off card's own row decides it, and how many more lines tomorrow holds (round three: one form for Tomorrow) */
  tomorrow?: { label: string; line: FirstLine; /** a check-in the plan puts before that line (Batch 243 A) */ before?: FirstLine | null; more: number; open: () => void } | null;
  /** a deadline of this person's on its day: the switch-off card's own rows, first in the card (Batch 232m) */
  deadlinesToday?: ReactNode;
  /** their deadlines in the next few days: the switch-off card's own lists, after the others' plans (Batch 232m) */
  deadlinesSoon?: ReactNode;
  /** "The plan was last updated …", placed at Home's foot */
  fresh: ReactNode;
  /** "+ Add a place or a plan" (Batch 254, the backlog after Batch 241, item 4: Home never said a plan can be added): one
   *  quiet link, the last row of today's own lines, opening today with its form open. Not for someone following from home. */
  addPlan?: (() => void) | null;
}
/** Home's one way to add to today (Batch 254) */
export const ADD_PLAN_WORDS = "+ Add a place or a plan";
/** …as the last row of today's own lines: quiet, a row's height and padding, the card's link colour */
function AddPlanRow({ open }: { open: () => void }) {
  return (
    <button type="button" onClick={open} className="w-full text-left text-sm text-[#514636] flex items-center"
      style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN }}>{ADD_PLAN_WORDS}</button>
  );
}

/** The empty space above and below the words of a 44 pt button of one line (text-sm, 20 pt): the card's spacing counts it
 *  (Batch 232g) */
const TAP_PAD = 12;
/** The switch-off card's deadline rows, as drawn (Batch 232m): under a row's last words, its 6 pt of padding (a row's
 *  words, two lines or more, are taller than its 44 pt). The deadlines' lists after Tomorrow take the one section step
 *  (round five, SECTION_TOP.deadlines) */
const DEADLINE_ROW_BELOW = 6;
/** …and above a deadline row's first words, its 6 pt of padding (Batch 232m-5: under the border's row) */
const DEADLINE_ROW_ABOVE = 6;

/* (Tonight's two links, Batch 232d's "one close pair" measured side by side, are one link since Batch 232l: the way from
   the airport has its own sentence and link above it) */

/** What the switch-off card says of the way from the airport to tonight's hotel, in its words (Batch 232l): "Getting from
 *  <airport> to <hotel>: the plan doesn't say.", or the head over her hotel notes' own lines with their tabs. Null when
 *  the plan has its own line for the way (that line is among the card's lines). */
export interface CurbWords { head: string; notes: { text: string; from: string }[] }

/** Today's card on a traveler's first screen */
export function FirstCard({ band, forecast, next, landing, noFlightHome, papers, papersFirst, openLine, moreToday, later, tomorrowAhead, others, othersLines, begunOthers = null, tonight, wokeIn = null, driver, hotelDirections, seeAll, tomorrow, deadlinesToday, deadlinesSoon, fresh, addPlan = null }: FirstCardProps) {
  // (which hotel's sheet is up: tonight's, or on a move day the one the person woke in)
  const [sheet, setSheet] = useState<false | "tonight" | "woke">(false);
  const weather = useCardForecast(forecast.tripId, forecast.date, forecast.japanToday, forecast.away);
  const online = typeof navigator === "undefined" || navigator.onLine !== false;
  const way = landing?.way || null;
  // (on a day with two cities, the city the person is in now first: before their own flight or train leaves, the morning's;
  // with none of their own, production's rule, noon on the trip's clock; Batch 232f)
  const noonPassed = forecast.date === forecast.japanToday
    && Number(new Date().toLocaleString("en-US", { timeZone: forecast.zone, hour: "numeric", hourCycle: "h23" })) >= 12;
  const weatherLines = bandWeather(weather.f, { left: forecast.leaves === null ? null : Date.now() >= forecast.leaves, noonPassed });
  // (the driver's button, in tonight's box on every day, Batch 232g)
  const driverButton = driver && (
    <button type="button" onClick={() => setSheet("tonight")} data-driver-button className={SMALL_BUTTON} style={growBy(DRIVER_BUTTON)}>{DRIVER_BUTTON}</button>
  );
  // Tonight's directions (Batch 232f, the reader's A8): on every day the card names tonight's hotel, from the airport while
  // the way on from a landing is shown, else from where the phone is.
  const directionsHref = way ? way.mapsHref : hotelDirections || null;
  // (beside the driver's button, on one row, a button of the same style and height: Batch 236 C put them on one row,
  // reader 236-A's ruling made it a button. The two need 292 pt with their gap; the box holds 312 at 402 pt and 303 at 393
  // pt. The full words are what a screen reader says)
  const tonightLinks = directionsHref && (
    <a href={directionsHref} target="_blank" rel="noreferrer" data-tonight-links aria-label={`Directions to ${driver?.name || "tonight's hotel"} in Maps`}
      className={SMALL_BUTTON} style={growBy(DIRECTIONS_WORDS)}>{DIRECTIONS_WORDS}</a>
  );
  // The way from the airport (Batch 232l, reader 5's one fact): the switch-off card's sentence, in its words, and "Ask Scout
  // the ways to go ›" right under it as its one link; never the link alone. When the plan has its own line for the way, that
  // line is among the card's lines and neither is drawn.
  const curb = way?.say && (
    <div data-curb>
      <p className="text-sm text-[#3a3128] mt-1" data-curb-words>{way.say.head}</p>
      {way.say.notes.map((n) => <p key={n.text} className="text-sm text-[#514636] mt-0.5">{n.text} <span className="text-xs text-[#6b5d4a]">{n.from}</span></p>)}
      {online
        ? <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("wander:ask-scout", { detail: { question: `How do I get from ${way.airport} to ${way.hotel}?` } }))}
            className="min-h-[44px] -mb-0.5 text-sm text-[#514636]" data-curb-ask>Ask Scout the ways to go ›</button>
        : <span className="inline-flex items-center min-h-[44px] -mb-0.5 text-sm text-[#6b5d4a]">Scout can answer once you have signal</span>}
    </div>
  );
  // The card's parts (Batch 232g, the lead: "Whose trip is it today: his"), the same order on every day and for every
  // person (Batch 236 round four, the lead: a new person's own next thing, tomorrow at 5:00 PM, stood under two lines of
  // the others' plans): the person's own lines ending "See all of today ›", Tonight, Tomorrow, their deadlines of the next
  // few days, then "The others today". The one exception stays in the own list: an others' line under way now, right under
  // "Nothing on the plan for you today.". Rows parted by a hairline; parts by ONE section step (round five, lib/homeFirst
  // SECTION_STEP): a list another part follows ends with its own hairline, and each part's margin is the step less the
  // space above its own first drawn pixel.
  const tomorrowShown = !!tomorrowAhead || !!tomorrow;
  const othersAsRows = !!othersLines && othersLines.length > 0;
  const othersShown = othersAsRows || !!others;
  // (which lists another part follows: they end with a hairline)
  const ownClosed = !!tonight || tomorrowShown || !!deadlinesSoon || othersShown;
  // (the others' plans today stand above Tomorrow: Batch 240, always. Batch 242 A: Batch 241 E2 drew Tomorrow first when it
  // held a time the plan moved, at any hour, and at 10:30 AM a reader saw "Tomorrow · 5:30 PM · was 5:00 PM" above the
  // others' 4:00 PM class. Every line of theirs shown is still ahead or under way (lib/homeFirst othersOver takes out what
  // is over), so nothing of tomorrow stands above it. "Next goes by the clock", CLAUDE.md section 6)
  const othersClosed = tomorrowShown || !!deadlinesSoon;
  const tomorrowClosed = !!deadlinesSoon;
  const CLOSED = "border-b border-[#efe9df]";
  // (the row under a heading in the list, "Before your flight": no hairline between them)
  const UNDER_LABEL = "!border-t-0";
  // (what ends the card: the others' rows, the deadlines' rows, tomorrow's rows, Tonight's box, or today's own rows)
  const cardEnd = deadlinesSoon ? "deadlines" : tomorrowShown ? "rows" : othersShown ? "rows" : tonight ? "box" : "rows";
  // (a row's last drawn words: its note, its landing, its place or its title; words not plain text count as having a tail)
  const lastWords = (l: FirstLine) => l.note || l.lands || l.place || l.title;
  const words = (w: ReactNode) => (typeof w === "string" ? w : "y");
  const othersEndWords = othersAsRows ? lastWords(othersLines![othersLines!.length - 1]) : words(others?.words);
  const endWords = tomorrowAhead ?(tomorrowAhead.more ? SEE_ALL_TOMORROW : lastWords(tomorrowAhead.lines[tomorrowAhead.lines.length - 1]))
    : tomorrow ? (tomorrow.more > 0 ? `and ${tomorrow.more} more ›` : lastWords(tomorrow.line))
    : othersShown ? othersEndWords
    : addPlan ? ADD_PLAN_WORDS : moreToday ? words(moreToday.words) : words(seeAllWords(seeAll.words, next));
  const cardFoot = cardEnd === "rows" ? (hasTail(words(endWords)) ? CARD_FOOT.rows : CARD_FOOT.rowsNoTail) : CARD_FOOT[cardEnd];
  const DEADLINES_ONE_LINE = "[&>div:first-child]:mt-0 [&>div:first-child]:pt-0 [&>div:first-child]:border-t-0 [&>div+div]:mt-0 [&>div+div]:pt-[16.5px]";
  // The border's row outside its landing window, inside today's own lines: directly above the row that ends them, "and N
  // more today ›" or "See all of today ›", under the lines' titles when they have times (Batch 232m-9, readers 9 and 10:
  // after that row it read as a line left over after the list ended; Batch 232m-6 had it there, never under the
  // deadlines). Its 44 pt to tap is the rows' spacing.
  const papersRow = papers && <div data-papers-own>{papers}</div>;
  // The lines a lifted flight or train jumped (round six, the lead): under "Before your flight" (or train), a heading as
  // Tomorrow's, a row of today's list before the first of them: the hairline over it ends the lines above, one section step
  // to its letters, and no hairline under it (Tomorrow's heading has none). The rows that end today's list ("and N more
  // today ›", "See all of today ›") stay its last rows.
  const jumpedFrom = next.before && next.lines.findIndex((l) => l.key === next.before!.key) > 0 ? next.before : null;
  const beforeLabel = jumpedFrom && (
    <li data-card-part="before-travel" data-before-travel style={{ paddingTop: sectionMargin(SECTION_TOP.heading), marginBottom: 6 - ROW_PAD }}>
      <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]">{jumpedFrom.label}</h3>
    </li>
  );
  // The others' plans today (Batch 232f): above Tomorrow (Batch 240; Batch 242 A, a moved time included)
  const othersPart = othersShown && (
        // (one section step above it, from the hairline or the box that ends the part before; round five)
        <div data-card-part="others" style={{ marginTop: sectionMargin(othersAsRows ? SECTION_TOP.heading : SECTION_TOP.countRow) }}>
          {othersAsRows ? (
            <>
              <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]" data-others-label>{THE_OTHERS_TODAY}</h3>
              <ul className={othersClosed ? `${DIVIDED} ${CLOSED}` : DIVIDED} style={{ marginTop: 6 - ROW_PAD }}>
                {othersLines!.map((l) => <li key={l.key}><LineRow l={l} open={() => openLine(l)} others /></li>)}
              </ul>
            </>
          ) : others && <button type="button" onClick={others.open} data-others-row className={`w-full text-left text-sm text-[#514636] flex items-center${othersClosed ? ` ${CLOSED}` : ""}`} style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN }}>{others.words}</button>}
        </div>
      );
  // Tonight's box ends in its buttons, in the curb's ask, or in words (lib/homeFirst boxFoot)
  const boxEnd = curb ? "ask" : driverButton || tonightLinks ? "buttons" : "words";
  return (
    // (the card's foot: CARD_FOOT under what ends it, so 16 to 20 pt under its last words; round six)
    <section className="mb-3 rounded-xl bg-white border border-[#e0d8cc] px-4 pt-4" style={{ paddingBottom: cardFoot }} data-home-first>
      {band(weatherLines.length ? <CardWeather lines={weatherLines} /> : null, weather.none)}
      {/* (a deadline on its day, first: what you can't get wrong today comes first; Batch 232m) */}
      {/* (the border's row inside its landing window, at the desk: the card's first row, above everything; Batch 232m-5) */}
      {papersFirst && <div data-card-part="papers-first">{papersFirst}</div>}
      {deadlinesToday && <div data-card-part="deadlines-today" style={papersFirst ? { marginTop: partMargin(TAP_PAD, DEADLINE_ROW_ABOVE) } : undefined}>{deadlinesToday}</div>}
      <div data-card-part="own" style={deadlinesToday ? { marginTop: partMargin(DEADLINE_ROW_BELOW, 0) } : papersFirst ? { marginTop: partMargin(TAP_PAD, 0) } : undefined}>
        {/* "Next for you", or "For you today" once the first line has passed (Batch 232c); "Your day, in order" when any
            listed line has no clock time (Batch 232m-7); "For you today" over one row with no clock time (Batch 243) */}
        {next.lines.length > 0 && <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]">{cardHeading(next.lines, next.outOfOrder)}</h3>}
        {/* (the first row's space above its words, taken back so the heading keeps the distance it had, Batch 232d) */}
        <ul className={ownClosed ? `${DIVIDED} ${CLOSED}` : DIVIDED} style={next.lines.length > 0 ? { marginTop: 6 - ROW_PAD } : undefined} data-own-list>
          {next.lines.length > 0
            ? next.lines.map((l) => <Fragment key={l.key}>{l.key === jumpedFrom?.key && beforeLabel}<li className={l.key === jumpedFrom?.key ? UNDER_LABEL : undefined}><LineRow l={l} open={() => openLine(l)} /></li></Fragment>)
            : <li><p className="text-sm text-[#3a3128]" style={{ paddingBottom: ROW_PAD }} data-next-empty>{next.empty}</p></li>}
          {/* (the others' lines under way now, the slept-in moment: right under "Nothing on the plan for you today."; Batch 236) */}
          {next.lines.length === 0 && (begunOthers || []).map((l) => <li key={l.key} data-begun-others><LineRow l={l} open={() => openLine(l)} others /></li>)}
          {/* (with the next own line tomorrow, tomorrow's lines stand at the card's foot, Batch 232i; a later day, this row) */}
          {next.lines.length === 0 && !tomorrowAhead && later && <li><button type="button" onClick={later.open} data-next-later className="w-full text-left text-sm text-[#514636] flex items-center"
            style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN }}>{later.words}</button></li>}
          {papersRow && <li>{papersRow}</li>}
          {/* The person's last day, and the plan holds no flight home for them (Batch 232d): said plainly, a row of its own,
              nothing to tap under it (Batch 232e) */}
          {noFlightHome && <li><p className="text-sm text-[#3a3128] flex items-center" style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN }} data-no-flight-home>{NO_FLIGHT_HOME}</p></li>}
          {/* (the list's last row: "and N more today ›" when more own lines are left than listed, Batch 232m-5, else "See all
              of today ›", the one way to the rest of today, Batch 232m-7) */}
          {moreToday
            ? <li data-more-today><LineRow l={{ key: "more-today", time: null, title: moreToday.words, place: null, mine: true }} open={moreToday.open} /></li>
            : <li data-see-all-today><LineRow l={{ key: "see-all-today", time: null, title: seeAllWords(seeAll.words, next), place: null, mine: true }} open={seeAllOpen(seeAll, next)} /></li>}
          {/* (and under it, the one quiet way to add to today: today opens with its form open; Batch 254) */}
          {addPlan && <li data-add-plan><AddPlanRow open={addPlan} /></li>}
        </ul>
      </div>
      {/* Tonight, one look on every day (Batch 232g; a landing day's box, Batch 232c): tonight's hotel once, its address whole
          on every night the plan holds it (Batch 232m-4), the driver's button and the ways on */}
      {tonight && (
        // (BOX_PAD on every side: lib/homeFirst boxTop and boxFoot, round six)
        <div data-card-part="tonight" data-tonight-box className="rounded-lg bg-[#f6f1e8] px-3"
          style={{ marginTop: sectionMargin(SECTION_TOP.box), paddingTop: boxTop, paddingBottom: boxFoot(boxEnd) }}>
          {/* (a move day before the person leaves: the hotel they woke in, its own driver button and Maps link, above
              tonight's; Batch 232r PART TWO) */}
          {wokeIn && (
            // (the divider BOX_PAD under the first buttons and BOX_PAD above Tonight's words; round six)
            <div data-until-you-leave className="pb-3 border-b border-[#e6dccb]" style={{ marginBottom: boxTop }}>
              <p className="text-sm text-[#3a3128]"><span className="text-[#6b5d4a]">{UNTIL_YOU_LEAVE} · </span>{wokeIn.name}</p>
              {/* (its address in words, as Tonight shows its own; reader 19 saw none for the morning hotel) */}
              <p className="text-sm text-[#514636] mt-0.5 [overflow-wrap:anywhere]" data-woke-address>{wokeIn.address}</p>
              <div className="flex items-center gap-2 mt-2" data-woke-actions>
                <button type="button" onClick={() => setSheet("woke")} data-woke-driver-button className={SMALL_BUTTON} style={growBy(DRIVER_BUTTON)}>{DRIVER_BUTTON}</button>
                <a href={wokeIn.directionsHref} target="_blank" rel="noreferrer" data-woke-directions aria-label={`Directions to ${wokeIn.name} in Maps`}
                  className={SMALL_BUTTON} style={growBy(DIRECTIONS_WORDS)}>{DIRECTIONS_WORDS}</a>
              </div>
            </div>
          )}
          {/* (Tonight's words carry no margin of their own: the box's padding or the divider's says where they stand. A hotel
              with no address is a 44 pt link: its reach taken back above and below, so its words stand as one line does) */}
          <div data-tonight-words className="[&>p]:mt-0 [&>a]:-my-3">{tonight}</div>
          {driver && <p className="text-sm text-[#514636] mt-0.5 [overflow-wrap:anywhere]" data-tonight-address>{driver.address}</p>}
          {(driverButton || tonightLinks) && <div className="flex items-center gap-2 mt-2" data-tonight-actions>{driverButton}{tonightLinks}</div>}
          {curb}
        </div>
      )}
      {driver && sheet === "tonight" && <DriverSheet {...driver} onClose={() => setSheet(false)} />}
      {wokeIn && sheet === "woke" && <DriverSheet name={wokeIn.name} address={wokeIn.address} phone={wokeIn.phone} country={wokeIn.country} mapsHref={wokeIn.mapsHref} onClose={() => setSheet(false)} />}
      {/* The others' plans today (Batch 232f): one or two of their lines themselves under their own label, one row each with
          the names first (Batch 232g); three or more, the one row with their count, under no label. With today's things,
          after Tonight and above Tomorrow (Batch 240: below Tomorrow, a fresh reader took a second read over a row about
          today placed after tomorrow) */}
      {othersPart}
      {/* Tomorrow said once (Batch 232h), at the card's foot (Batch 232i, the fourth reader: today first, "Nothing more …",
          Tonight, the others, then tomorrow): with the next own line tomorrow, tomorrow's label and lines, laid out as
          today's, a part of its own (the part gap under the part before), where the Tomorrow row stands on every other
          day; that row is not drawn with them */}
      {tomorrowAhead ? (
        <div data-card-part="tomorrow" data-tomorrow-ahead style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}>
          <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]" data-tomorrow-label>{tomorrowAhead.label}</h3>
          <ul className={tomorrowClosed ? `${DIVIDED} ${CLOSED}` : DIVIDED} style={{ marginTop: 6 - ROW_PAD }}>
            {tomorrowAhead.lines.map((l) => <li key={l.key}><LineRow l={l} open={() => tomorrowAhead.open(l)} /></li>)}
            {/* (more of tomorrow than listed: the list's last row, in the rows' style; Batch 236, no text link on the card) */}
            {tomorrowAhead.more && <li data-see-all-tomorrow><LineRow l={{ key: "see-all-tomorrow", time: null, title: SEE_ALL_TOMORROW, place: null, mine: true }} open={tomorrowAhead.openAll} /></li>}
          </ul>
        </div>
      ) : null}
      {/* (tomorrow at other hours, in the same form (round three, the lead: one form for Tomorrow, no label column on the new
          Home): its label, its first timed line as a row, and "and N more ›" as the list's last row at the card's edge, as
          "See all of today ›" stands. The switch-off card's own row and words decide what the line is: TripGlance) */}
      {tomorrow && (
        <div data-card-part="tomorrow" data-tomorrow-first style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}>
          <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]" data-tomorrow-label>{tomorrow.label}</h3>
          <ul className={tomorrowClosed ? `${DIVIDED} ${CLOSED}` : DIVIDED} style={{ marginTop: 6 - ROW_PAD }}>
            {tomorrow.before && <li data-tomorrow-before><LineRow l={tomorrow.before} open={tomorrow.open} /></li>}
            <li><LineRow l={tomorrow.line} open={tomorrow.open} /></li>
            {tomorrow.more > 0 && <li data-tomorrow-more><LineRow l={{ key: "tomorrow-more", time: null, title: `and ${tomorrow.more} more ›`, place: null, mine: true }} open={tomorrow.open} /></li>}
          </ul>
        </div>
      )}
      {/* (the next few days' deadlines, the person's own: after Tomorrow and before the others' plans, round four. The
          switch-off card's lists, Batch 232m, each with its line above its heading there; here the first list's line is not
          drawn, the hairline that ends the part above is the one line, one section step over the heading's words (round six:
          two lines stood 19 pt apart with nothing between); a second list's line stands at its rows' foot, one step over
          its heading) */}
      {deadlinesSoon && <div data-card-part="deadlines-soon" className={DEADLINES_ONE_LINE} style={{ marginTop: sectionMargin(SECTION_TOP.heading) }}>{deadlinesSoon}</div>}
      {/* (the second "See all of today ›" that stood here, under the deadlines, is gone: it opened the same day page as
          "and N more today ›", in another style and far from it; the row at the end of today's own lines is the one way.
          Batch 232m-7) */}
      {fresh}
    </section>
  );
}
