/**
 * A traveler's first screen of Home (Batch 232, behind lib/startSimple). Ken (Dec 19 2026): "10 nontechnical people would
 * like their vacation to be better… They should have the product expose its functionality to them." Top to bottom, under
 * the map: the top's two rows (HomeTop), Scout's one card with its questions to tap (ScoutUnit), today's card (TripGlance
 * hands it the day), then the visit's one offer.
 * The rules are lib/homeFirst.ts.
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { guideData, savedGuideData, planInHand, PLAN_ARRIVED } from "../lib/guideData";
import { livedDay } from "../lib/dayZone";
import { myDays } from "../lib/planScreens";
import { nowMinutesOn } from "../lib/guideDisplay";
import { dayForecastFor, savedDayForecast, FORECAST_KEPT, askAgainWhenSeen, type DayForecast } from "../lib/forecast";
import { takeVisitAsk } from "../lib/visitAsks";
import {
  greetingWords, homeVisitNow, offersMayShow, weatherWords, scoutQuestions, ASK_SCOUT_ROW,
  DRIVER_BUTTON, BOX_DIRECTIONS, UNTIL_YOU_LEAVE, flightStillAhead, welcomeHomeShows, cardHeading, NO_FLIGHT_HOME, bandWeather, THE_OTHERS_TODAY, ROW_PAD,
  partMargin, SEE_ALL_TOMORROW, NEW_HOME_NOTE, NEW_HOME_ASK, newHomeNoteDue, newHomeNoteClosed, RAIN_CAVEAT, type FirstLine, type NextForYou,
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
 * Row 1, 44 pt: "Good morning, Andy." at the left; at the right "N to review" for a planner with something to review, then
 * search and the gear, each 44 by 44. Row 2, one line of small words: the trip's name and its ▾ (the trip picker, 44 pt to
 * tap without making the row taller), " · ", the dates; a long name is cut with "…", the dates never. After the trip, under
 * "Welcome home" (no greeting there, Batch 232b), the trip's name stands in row 1 and the dates alone in row 2. `children`:
 * the line for a stop the map can't show, under row 2. "?", "What changed", the person's name and the Ideas chip left the
 * top for Home's list and Settings; "This is your trip, day by day." left with them (the card under it says so).
 * `title` and `dates` are null until the person's own plan is on the phone (Batch 232p): the row keeps its height.
 */
export function HomeTop({ tripId, title, dates, onPicker, review, onReview, onSearch, onSettings, children }: {
  tripId: string; title: string | null; dates: string | null; onPicker: () => void; review: number; onReview: () => void;
  onSearch: () => void; onSettings: () => void; children?: ReactNode }) {
  const { user } = useAuth();
  const hour = useHour();
  const copy = useGuideCopy(tripId);
  const home = !!copy && welcomeHomeShows(copy, viewerOf(user));
  // (after the trip: the trip's name where the greeting stands, in its size and weight)
  const nameInRow1 = title ? (
    <button type="button" onClick={onPicker} data-trip-picker-large className="flex-1 min-w-0 min-h-[44px] flex items-center text-left">
      <span className="truncate text-xl font-light text-[#3a3128]">{title}</span>
      <span aria-hidden className="ml-1.5 shrink-0 text-sm text-[#6b5d4a]">&#9662;</span>
    </button>
  ) : <span className="flex-1" />;
  return (
    <div className="mb-3" data-home-top>
      <div data-home-top-row className="flex items-center min-h-[44px]">
        {home ? nameInRow1 : <p className="flex-1 min-w-0 truncate text-xl font-light text-[#3a3128]" data-home-greeting>{greetingWords(user?.displayName, hour)}</p>}
        {review > 0 && (
          <button type="button" onClick={onReview} data-review className="shrink-0 min-h-[44px] flex items-center pl-2 pr-0.5">
            <span className="text-xs bg-[#514636] text-white px-2.5 py-1.5 rounded-full whitespace-nowrap">{review} to review</span>
          </button>
        )}
        {/* Search the trip: opened and its box focused in the same tap, so the iPhone's keyboard comes up with it */}
        <button type="button" onClick={onSearch} aria-label="Search the trip" data-search-open
          className="shrink-0 text-[#6b5d4a] min-w-[44px] min-h-[44px] flex items-center justify-center">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        </button>
        {/* (the gear's own edge on the page's right edge, the cards' edge below it: its 44 pt reach past it) */}
        <button type="button" onClick={onSettings} aria-label="Settings"
          className="shrink-0 -mr-[13px] text-[#6b5d4a] min-w-[44px] min-h-[44px] flex items-center justify-center">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.32 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </button>
      </div>
      <p className="flex items-center min-w-0 text-sm text-[#6b5d4a]" data-home-top-line>
        {!home && title && <>
          {/* (its 44 pt reach above and below the line's own 20, the row no taller) */}
          <button type="button" onClick={onPicker} data-trip-picker className="min-w-0 py-3 -my-3 flex items-center text-left">
            <span className="truncate">{title}</span>
            <span aria-hidden className="ml-1 shrink-0 text-xs">&#9662;</span>
          </button>
          <span aria-hidden className="shrink-0 whitespace-pre"> · </span>
        </>}
        <span className="shrink-0 whitespace-nowrap" data-home-top-dates>{dates ?? "\u00a0"}</span>
      </p>
      {children}
    </div>
  );
}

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

/** The visit's one offer, under today's card: nothing on a person's first visit */
export function OfferSpot({ tripId, children }: { tripId: string; children: ReactNode }) {
  const visit = useHomeVisit(tripId);
  if (!offersMayShow(visit)) return null;
  return <div data-ask-slot>{children}</div>;
}

const ScoutBubble = () => (
  <span className="w-6 h-[18px] rounded-[9px] bg-[#3a3128] text-white flex items-center justify-center" aria-hidden>
    <svg width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v9a2.5 2.5 0 0 1-2.5 2.5H8.2l-4.4 3.8A.5.5 0 0 1 3 20.4V5.5A2.5 2.5 0 0 1 5.5 3z" /></svg>
  </span>
);

/** The row of questions fades at its right edge, so a question the edge cuts reads as "more this way" (Batch 236 B) */
const CHIPS_FADE = "linear-gradient(to right, #000 calc(100% - 28px), transparent)";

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
  return (
    <section data-scout-unit aria-label="Scout" className="mb-3 rounded-xl bg-white border border-[#e0d8cc] overflow-hidden">
      <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("wander-open-chat"))} data-scout-ask-row
        className="w-full flex items-center gap-2.5 min-h-[44px] px-3 text-left text-sm text-[#6b5d4a]">
        <ScoutBubble />
        {ASK_SCOUT_ROW}
      </button>
      {offered.length > 0 && (
        <div className="border-t border-[#efe9df]">
          <div data-scout-chips className="flex gap-2 overflow-x-auto pl-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            style={{ maskImage: CHIPS_FADE, WebkitMaskImage: CHIPS_FADE, overscrollBehaviorX: "contain" }}>
            {offered.map((q) => (
              <button key={q} type="button" onClick={() => ask(q)} data-scout-question className="shrink-0 min-h-[44px] flex items-center">
                <span className="whitespace-nowrap px-3 py-1.5 rounded-full bg-[#f6f1e8] text-sm text-[#3a3128]">{q}</span>
              </button>
            ))}
            {/* (room at the row's end, under the fade, so the last question can be scrolled clear of it) */}
            <span aria-hidden className="shrink-0 w-5" />
          </div>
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
 *  line is a block with a hanging indent (Batch 232m-5, the seventh reader: "(other forecasts drier)" wrapped onto a line
 *  of its own between two cities): what wraps sits indented under its own city's first line. */
function CardWeather({ lines }: { lines: string[] }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/weather")} data-card-weather
      className="block text-left text-sm text-[#514636]">
      <span className="sr-only">{lines.length > 1 ? "Today's weather. " : "Today's weather where you sleep: "}</span>
      {lines.map((l) => {
        const c = Object.values(RAIN_CAVEAT).find((w) => l.endsWith(w));
        return <span key={l} className="block" style={{ paddingLeft: WEATHER_HANG, textIndent: -WEATHER_HANG }} data-weather-line>{c ? <>{l.slice(0, -c.length)} <span className="whitespace-nowrap">{c.trim()}</span></> : l}</span>;
      })}
    </button>
  );
}

/** How far a weather line's wrapped part sits in from its first line (Batch 232m-5) */
const WEATHER_HANG = 14;

/** A line of today's card, the person's own or (Batch 232f) another's. A time starts at the heading's left edge. One left
 *  edge per list (Batch 232i, the fourth reader's zigzag): in a list where some row has a time (`timed`), a row with none
 *  keeps the time column empty and its words start at the words column; in a list with no time, every row is flush left. */
function LineRow({ l, open, others = false, timed = false }: { l: FirstLine; open: () => void; others?: boolean; timed?: boolean }) {
  const row = (
    // (the same space above and below each line's words, one line or two, and no floor: Batch 232d's 44 pt floor left a
    // one-line line with more space under it than a two-line one, the lead's Dec 21 picture, Batch 232g. ROW_PAD above and
    // below one line of words is 44 pt to tap. A line with its directions under it ends at its words, the link's own 44 pt
    // below them, and keeps 44 pt to tap: Batch 236 D)
    <button type="button" onClick={open} {...(others ? { "data-others-line": true } : { "data-next-for-you": true })} className="w-full text-left flex gap-3"
      style={{ paddingTop: ROW_PAD, paddingBottom: l.directions ? 0 : ROW_PAD, minHeight: l.directions ? 44 : undefined }}>
      {/* (the time on the words' own line height, so a timed row is no taller than an untimed one) */}
      {/* (a line that has begun and has no end: "Started" over its time, Batch 232r) */}
      {(l.time || timed) && <span className="w-[4.75rem] shrink-0 text-left text-sm text-[#3a3128] tabular-nums leading-snug">{l.started && <span className="block text-xs text-[#6b5d4a]" data-started>Started</span>}{l.time}
        {/* (a time the plan moved: what it was, for a day; Batch 232q) */}
        {l.was && <span className="block text-xs text-[#8a3a1a]" data-was>was {l.was}</span>}</span>}
      <span className="flex-1 min-w-0 text-sm text-[#3a3128] leading-snug">
        {l.title}
        {/* (under a line under way with its directions, the place whole: it is where the person is going; Batch 236 D) */}
        {l.place && <span className={`block text-xs text-[#6b5d4a] mt-0.5 ${l.directions ? "[overflow-wrap:anywhere]" : "truncate"}`}>{l.place}</span>}
        {/* (a person's own flight before it lands: when and where, Batch 232f) */}
        {l.lands && <span className="block text-xs text-[#514636] mt-0.5" data-line-lands>{l.lands}</span>}
        {/* (a flight with no time: the plan's own note, whole, its lines kept; Batch 232d) */}
        {l.note && <span className="block text-xs text-[#6b5d4a] mt-0.5 whitespace-pre-line" data-line-note>{l.note}</span>}
      </span>
    </button>
  );
  if (!l.directions) return row;
  // A line under way whose place the plan holds (Batch 236 D, the slept-in moment): one link under its words and place,
  // in the words' column, to that place. Its own element beside the line's button: a link in a button is neither.
  return (
    <div data-line-with-directions>
      {row}
      <div className="flex gap-3">
        {(l.time || timed) && <span className="w-[4.75rem] shrink-0" aria-hidden />}
        <a href={l.directions} target="_blank" rel="noreferrer" data-line-directions aria-label={`Directions in Maps to ${l.place || l.title}`}
          className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Directions in Maps ↗</a>
      </div>
    </div>
  );
}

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
  /** with no own line left today and the next one tomorrow (Batch 232h, lib/homeFirst tomorrowGroup): tomorrow's label and
   *  lines at the card's foot, under "See all of today ›" where the Tomorrow row stands on other days (Batch 232i: today
   *  first), each opening tomorrow's page; "See all of tomorrow ›" when more remain. The card's bottom Tomorrow row is then
   *  not passed. */
  tomorrowAhead?: { label: string; lines: FirstLine[]; open: (l: FirstLine) => void; more: boolean; openAll: () => void } | null;
  /** the row "What the others do today (3) ›", with three or more of their lines */
  others: { words: string; open: () => void } | null;
  /** with one or two lines of the others today, the lines themselves where the row was (Batch 232f) */
  othersLines?: FirstLine[] | null;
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
  seeAll: { words: string; open: () => void };
  /** the switch-off card's own "Tomorrow · …" row, at the card's foot (Batch 232f) */
  tomorrow?: ReactNode;
  /** a deadline of this person's on its day: the switch-off card's own rows, first in the card (Batch 232m) */
  deadlinesToday?: ReactNode;
  /** their deadlines in the next few days: the switch-off card's own lists, after the others' plans (Batch 232m) */
  deadlinesSoon?: ReactNode;
  /** "The plan was last updated …", placed at Home's foot */
  fresh: ReactNode;
}

/** The empty space above and below the words of a 44 pt button of one line (text-sm, 20 pt): the card's spacing counts it
 *  (Batch 232g) */
const TAP_PAD = 12;
/** The switch-off card's deadline rows and lists, as drawn (Batch 232m): under a row's last words, its 6 pt of padding
 *  (a row's words, two lines or more, are taller than its 44 pt); above a list's heading, its 8 pt margin, its line and its
 *  12 pt of padding */
const DEADLINE_ROW_BELOW = 6;
/** …and above a deadline row's first words, its 6 pt of padding (Batch 232m-5: under the border's row) */
const DEADLINE_ROW_ABOVE = 6;
const DEADLINE_LIST_ABOVE = 21;

/* (Tonight's two links, Batch 232d's "one close pair" measured side by side, are one link since Batch 232l: the way from
   the airport has its own sentence and link above it) */

/** What the switch-off card says of the way from the airport to tonight's hotel, in its words (Batch 232l): "Getting from
 *  <airport> to <hotel>: the plan doesn't say.", or the head over her hotel notes' own lines with their tabs. Null when
 *  the plan has its own line for the way (that line is among the card's lines). */
export interface CurbWords { head: string; notes: { text: string; from: string }[] }

/** Today's card on a traveler's first screen */
export function FirstCard({ band, forecast, next, landing, noFlightHome, papers, papersFirst, openLine, moreToday, later, tomorrowAhead, others, othersLines, tonight, wokeIn = null, driver, hotelDirections, seeAll, tomorrow, deadlinesToday, deadlinesSoon, fresh }: FirstCardProps) {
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
    <button type="button" onClick={() => setSheet("tonight")} data-driver-button
      className="min-h-[44px] px-3 rounded-lg border border-[#e0d8cc] text-sm text-[#514636] mt-2 bg-white">{DRIVER_BUTTON}</button>
  );
  // Tonight's link, one style (Batch 232f, the reader's A8): "Directions in Maps ↗" on every day the card names tonight's
  // hotel, from the airport while the way on from a landing is shown, else from where the phone is. The driver's button
  // stays the one button.
  const directionsHref = way ? way.mapsHref : hotelDirections || null;
  // (beside the driver's button, on one row: Batch 236 C, where they stood one above the other. "Directions ↗", Google
  // Maps' own word: "Show a driver the address" (194 pt) and "Directions in Maps ↗" (134 pt) need 344 pt with their gap,
  // and the box holds 312 at 402 pt and 303 at 393 pt. The full words are what a screen reader says)
  const tonightLinks = directionsHref && (
    <a href={directionsHref} target="_blank" rel="noreferrer" data-tonight-links aria-label={`Directions to ${driver?.name || "tonight's hotel"} in Maps`}
      className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2 mt-2">{BOX_DIRECTIONS}</a>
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
            className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2" data-curb-ask>Ask Scout the ways to go ›</button>
        : <span className="inline-flex items-center min-h-[44px] text-sm text-[#6b5d4a]">Scout can answer once you have signal</span>}
    </div>
  );
  // The card's parts (Batch 232g, the lead: "Whose trip is it today: his"), the same order on every day: the person's own
  // lines, Tonight, the others' lines, then "See all of today ›" and Tomorrow. One gap between rows (ROW_PAD above and
  // below each row's words), one larger gap between parts (PART_GAP, lib/homeFirst partMargin): each part's margin is the
  // part gap less the empty space the part before leaves under its last words and this part has above its first.
  // (every row of the own part and the others' part, one line of words or two, has ROW_PAD under its last words)
  const ownBelow = ROW_PAD;
  const tonightBelow = tonight ? 0 : ownBelow;
  const othersAsRows = !!othersLines && othersLines.length > 0;
  const othersShown = othersAsRows || !!others;
  const othersBelow = othersShown ? ROW_PAD : tonightBelow;
  // (under the last part above tomorrow's: the deadlines' rows, else the others', Tonight's or today's own; Batch 232m-7)
  const lastBelow = deadlinesSoon ? DEADLINE_ROW_BELOW : othersBelow;
  // One left edge per list (Batch 232i): whether any row of each list has a clock time
  const ownTimed = next.lines.some((l) => !!l.time);
  const othersTimed = (othersLines || []).some((l) => !!l.time);
  const tomorrowTimed = (tomorrowAhead?.lines || []).some((l) => !!l.time);
  // The border's row outside its landing window, inside today's own lines: directly above the row that ends them, "and N
  // more today ›" or "See all of today ›", under the lines' titles when they have times (Batch 232m-9, readers 9 and 10:
  // after that row it read as a line left over after the list ended; Batch 232m-6 had it there, never under the
  // deadlines). Its 44 pt to tap is the rows' spacing.
  const papersRow = papers && (
    <div className="flex gap-3" data-papers-own>
      {next.lines.length > 0 && ownTimed && <span className="w-[4.75rem] shrink-0" aria-hidden />}
      <div className="flex-1 min-w-0">{papers}</div>
    </div>
  );
  return (
    <section className="mb-3 rounded-xl bg-white border border-[#e0d8cc] px-4 pt-4 pb-2" data-home-first>
      {band(weatherLines.length ? <CardWeather lines={weatherLines} /> : null, weather.none)}
      {/* (a deadline on its day, first: what you can't get wrong today comes first; Batch 232m) */}
      {/* (the border's row inside its landing window, at the desk: the card's first row, above everything; Batch 232m-5) */}
      {papersFirst && <div data-card-part="papers-first">{papersFirst}</div>}
      {deadlinesToday && <div data-card-part="deadlines-today" style={papersFirst ? { marginTop: partMargin(TAP_PAD, DEADLINE_ROW_ABOVE) } : undefined}>{deadlinesToday}</div>}
      <div data-card-part="own" style={deadlinesToday ? { marginTop: partMargin(DEADLINE_ROW_BELOW, 0) } : papersFirst ? { marginTop: partMargin(TAP_PAD, 0) } : undefined}>
        {next.lines.length > 0 ? (
          <>
            {/* "Next for you", or "For you today" once the first line has passed (Batch 232c); "Your day, in order" when any
                listed line has no clock time (Batch 232m-7) */}
            <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]">{cardHeading(next.lines)}</h3>
            {/* (the first row's space above its words, taken back so the heading keeps the distance it had, Batch 232d) */}
            <ul style={{ marginTop: 6 - ROW_PAD }}>
              {next.lines.map((l) => <li key={l.key}><LineRow l={l} open={() => openLine(l)} timed={ownTimed} /></li>)}
              {papersRow && <li>{papersRow}</li>}
              {/* (more own lines left today than listed: one row, "and N more today ›", in the rows' colour and size, 44 pt
                  to tap, opening the day page at the first of them; Batch 232m-5. Every one listed: "See all of today ›"
                  in that row's style and place, the one way to the rest of today; Batch 232m-7) */}
              {moreToday
                ? <li data-more-today><LineRow l={{ key: "more-today", time: null, title: moreToday.words, place: null, mine: true }} open={moreToday.open} timed={ownTimed} /></li>
                : <li data-see-all-today><LineRow l={{ key: "see-all-today", time: null, title: seeAll.words, place: null, mine: true }} open={seeAll.open} timed={ownTimed} /></li>}
            </ul>
          </>
        ) : (
          <>
            <p className="text-sm text-[#3a3128]" style={{ paddingBottom: ROW_PAD }} data-next-empty>{next.empty}</p>
            {/* (with the next own line tomorrow, tomorrow's lines stand at the card's foot, Batch 232i; a later day, this row) */}
            {!tomorrowAhead && later && <button type="button" onClick={later.open} data-next-later className="w-full text-left text-sm text-[#514636]" style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD }}>{later.words}</button>}
            {papersRow}
            {/* (the day has none of their own lines: "See all of today ›" in the rows' style, the one way to the day page;
                Batch 232m-7) */}
            <div data-see-all-today><LineRow l={{ key: "see-all-today", time: null, title: seeAll.words, place: null, mine: true }} open={seeAll.open} /></div>
          </>
        )}
        {/* The person's last day, and the plan holds no flight home for them (Batch 232d; the reader's worst finding, a traveler
            at 6:00 PM on her last evening): say so plainly, a row of its own. Nothing to tap under it (Batch 232e): Scout's own
            card sits right under this one, and Scout cannot know the flight either. */}
        {noFlightHome && <p className="text-sm text-[#3a3128]" style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD }} data-no-flight-home>{NO_FLIGHT_HOME}</p>}
      </div>
      {/* Tonight, one look on every day (Batch 232g; a landing day's box, Batch 232c): tonight's hotel once, its address whole
          on every night the plan holds it (Batch 232m-4), the driver's button and the ways on */}
      {tonight && (
        <div data-card-part="tonight" data-tonight-box className="rounded-lg bg-[#f6f1e8] px-3 pt-1 pb-2"
          style={{ marginTop: partMargin(ownBelow, 0) }}>
          {/* (a move day before the person leaves: the hotel they woke in, its own driver button and Maps link, above
              tonight's; Batch 232r PART TWO) */}
          {wokeIn && (
            <div data-until-you-leave className="pb-1 mb-1 border-b border-[#e6dccb]">
              <p className="text-sm text-[#3a3128] mt-1"><span className="text-[#6b5d4a]">{UNTIL_YOU_LEAVE} · </span>{wokeIn.name}</p>
              <div className="flex flex-wrap items-center gap-x-4">
                <button type="button" onClick={() => setSheet("woke")} data-woke-driver-button
                  className="min-h-[44px] px-3 rounded-lg border border-[#e0d8cc] text-sm text-[#514636] mt-2 bg-white">{DRIVER_BUTTON}</button>
                <a href={wokeIn.directionsHref} target="_blank" rel="noreferrer" data-woke-directions aria-label={`Directions to ${wokeIn.name} in Maps`}
                  className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2 mt-2">{BOX_DIRECTIONS}</a>
              </div>
            </div>
          )}
          {tonight}
          {driver && <p className="text-sm text-[#514636] mt-0.5 [overflow-wrap:anywhere]" data-tonight-address>{driver.address}</p>}
          {(driverButton || tonightLinks) && <div className="flex flex-wrap items-center gap-x-4" data-tonight-actions>{driverButton}{tonightLinks}</div>}
          {curb}
        </div>
      )}
      {driver && sheet === "tonight" && <DriverSheet {...driver} onClose={() => setSheet(false)} />}
      {wokeIn && sheet === "woke" && <DriverSheet name={wokeIn.name} address={wokeIn.address} phone={wokeIn.phone} country={wokeIn.country} mapsHref={wokeIn.mapsHref} onClose={() => setSheet(false)} />}
      {/* The others' plans today (Batch 232f): one or two of their lines themselves under their own label, one row each with
          the names first (Batch 232g); three or more, the one row with their count, under no label */}
      {othersShown && (
        <div data-card-part="others" style={{ marginTop: partMargin(tonightBelow, othersAsRows ? 0 : ROW_PAD) }}>
          {othersAsRows ? (
            <>
              <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]" data-others-label>{THE_OTHERS_TODAY}</h3>
              <ul style={{ marginTop: 6 - ROW_PAD }}>
                {othersLines!.map((l) => <li key={l.key}><LineRow l={l} open={() => openLine(l)} others timed={othersTimed} /></li>)}
              </ul>
            </>
          ) : others && <button type="button" onClick={others.open} data-others-row className="w-full text-left text-sm text-[#514636]" style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD }}>{others.words}</button>}
        </div>
      )}
      {/* (the next few days' deadlines, after the others' plans: the switch-off card's lists, each with its line above its
          heading; Batch 232m) */}
      {deadlinesSoon && <div data-card-part="deadlines-soon" style={{ marginTop: partMargin(othersBelow, DEADLINE_LIST_ABOVE) }}>{deadlinesSoon}</div>}
      {/* (the underlined "See all of today ›" that stood here, under the deadlines, is gone: it opened the same day page as
          "and N more today ›", in another style and far from it; the row at the end of today's own lines is the one way.
          Batch 232m-7) */}
      {/* Tomorrow said once (Batch 232h), at the card's foot (Batch 232i, the fourth reader: today first, "Nothing more …",
          Tonight, the others, then tomorrow): with the next own line tomorrow, tomorrow's label and lines, laid out as
          today's, a part of its own (the part gap under the part before), where the Tomorrow row stands on every other
          day; that row is not drawn with them */}
      {tomorrowAhead ? (
        <div data-card-part="tomorrow" data-tomorrow-ahead style={{ marginTop: partMargin(lastBelow, 0) }}>
          <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]" data-tomorrow-label>{tomorrowAhead.label}</h3>
          <ul style={{ marginTop: 6 - ROW_PAD }}>
            {tomorrowAhead.lines.map((l) => <li key={l.key}><LineRow l={l} open={() => tomorrowAhead.open(l)} timed={tomorrowTimed} /></li>)}
          </ul>
          {tomorrowAhead.more && <button type="button" onClick={tomorrowAhead.openAll} data-see-all-tomorrow
            className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2">{SEE_ALL_TOMORROW}</button>}
        </div>
      ) : null}
      {/* (tomorrow's first line, the switch-off card's own row, its rule and words, at the card's foot; Batch 232f. The part
          gap above its rule, Batch 232m-7) */}
      {tomorrow && <div data-card-part="tomorrow-row" style={{ marginTop: partMargin(lastBelow, 0) }}>{tomorrow}</div>}
      {fresh}
    </section>
  );
}
