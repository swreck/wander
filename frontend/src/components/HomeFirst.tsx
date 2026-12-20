/**
 * A traveler's first screen of Home (Batch 232, behind lib/startSimple). Ken (Dec 19 2026): "10 nontechnical people would
 * like their vacation to be better… They should have the product expose its functionality to them." Top to bottom: a
 * greeting, today's card (TripGlance hands it the day), Scout with three questions to tap, then the visit's one offer.
 * The rules are lib/homeFirst.ts.
 */
import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { guideData, savedGuideData } from "../lib/guideData";
import { livedDay } from "../lib/dayZone";
import { myDays } from "../lib/planScreens";
import { nowMinutesOn } from "../lib/guideDisplay";
import { dayForecastFor, savedDayForecast, FORECAST_KEPT, askAgainWhenSeen, type DayForecast } from "../lib/forecast";
import {
  greetingWords, HOME_INTRO, introShows, homeVisitNow, offersMayShow, weatherWords, scoutQuestions, ASK_SCOUT, ASK_SCOUT_LINE,
  DRIVER_BUTTON, flightStillAhead, welcomeHomeShows, cardHeading, type FirstLine, type NextForYou,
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
    guideData(tripId).then(() => { if (live) setTick((n) => n + 1); }).catch(() => { /* this phone's copy */ });
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => { live = false; clearInterval(t); };
  }, [tripId]);
  return savedGuideData(tripId);
}

/** "Good morning, Andy." above today's card; on the first two visits, one line under it. Not above "Welcome home, Ken."
 *  after the trip (Batch 232b). */
export function HomeGreeting({ tripId }: { tripId: string }) {
  const { user } = useAuth();
  const visit = useHomeVisit(tripId);
  const hour = useHour();
  const copy = useGuideCopy(tripId);
  if (copy && welcomeHomeShows(copy, viewerOf(user))) return null;
  return (
    <div className="mb-2" data-home-greeting>
      <p className="text-xl font-light text-[#3a3128]">{greetingWords(user?.displayName, hour)}</p>
      {introShows(visit) && <p className="text-sm text-[#514636] mt-1" data-home-intro>{HOME_INTRO}</p>}
    </div>
  );
}

/** The visit's one offer, under Scout's card: nothing on a person's first visit */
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

/** Scout's card, straight under today's card: its name, one line, and three questions by the trip's clock. A question
 *  tapped is asked at once (the person chose those words); "Ask Scout" opens Scout with its box empty. */
export function ScoutAsk({ tripId }: { tripId: string }) {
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
  const ask = (question: string) => window.dispatchEvent(new CustomEvent("wander:ask-scout", { detail: { question } }));
  return (
    <section data-scout-ask aria-label="Ask Scout" className="mb-4 rounded-xl bg-white border border-[#e0d8cc] px-4 pt-2 pb-4">
      <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("wander-open-chat"))}
        className="flex items-center gap-1.5 min-h-[44px] -mt-2 text-base font-semibold text-[#3a3128]">
        <ScoutBubble />
        {ASK_SCOUT}
      </button>
      <p className="text-sm text-[#514636] -mt-1">{ASK_SCOUT_LINE}</p>
      {questions.length > 0 && (
        <div className="mt-2 flex flex-col gap-1">
          {questions.map((q) => (
            <button key={q} type="button" onClick={() => ask(q)} data-scout-question
              className="w-full text-left min-h-[44px] px-3 rounded-lg bg-[#f6f1e8] text-sm text-[#3a3128]">{q}</button>
          ))}
        </div>
      )}
    </section>
  );
}

/** Today's weather where the person sleeps, the numbers Home's top line had (lib/forecast, as components/TodayWeather
 *  reads it), for the card's photo band. `none`: no forecast for today is to be had (the day is over where the trip is,
 *  or Wander's server and this phone have none), and the band is then no taller than its words (Batch 232b); while the
 *  first ask is out, the band keeps its height, so nothing moves when the forecast arrives. */
function useCardForecast(tripId: string, date: string, japanToday: string, away: boolean): { words: string | null; none: boolean } {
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
  const words = weatherWords(f);
  return { words, none: !words && (over || asked) };
}

/** The weather's line under the city; a tap opens "Weather, day by day" */
function CardWeather({ words }: { words: string }) {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/weather")} data-card-weather
      className="block text-left text-sm text-[#514636]">
      <span className="sr-only">Today's weather where you sleep: </span>{words}
    </button>
  );
}

/** The sheet "Show a driver the address" opens over Home: the hotel's name, its address large enough to read at arm's
 *  length, and the three ways on (components/AddressCopy's copy and Grab buttons; Maps). */
function DriverSheet({ name, address, country, mapsHref, onClose }: { name: string; address: string; country: string | null; mapsHref: string; onClose: () => void }) {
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
          <h3 className="text-sm font-medium text-[#3a3128]">{name}</h3>
          <button onClick={onClose} aria-label="Close" className="min-h-[44px] min-w-[44px] text-[#6b5d4a] hover:text-[#6b5d4a] text-lg">&times;</button>
        </div>
        <div className="px-4 pt-3">
          <p className="text-[28px] leading-tight font-semibold text-[#3a3128] [overflow-wrap:anywhere]" style={{ userSelect: "text", WebkitUserSelect: "text" }} data-driver-address>{address}</p>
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
  /** whose and which day's weather the band shows */
  forecast: { tripId: string; date: string; japanToday: string; away: boolean };
  /** the person's own lines, their own flights and trains today among them, passed or not (Batch 232b) */
  next: NextForYou;
  /** a day this person lands, with one hotel tonight (Batch 232c): tonight's row, its address and the driver's button
   *  are ONE box under the lines, with the two ways on from the airport (`way`) while the switch-off card would show its
   *  own "Getting from …" (from the landing until four hours after) */
  landing: { way: { airport: string; hotel: string; mapsHref: string } | null } | null;
  /** on a day this person crosses a border with a paper kept: the papers row (components/BorderPapers), Batch 232b */
  papers: ReactNode;
  openLine: (l: FirstLine) => void;
  later: { words: string; open: () => void } | null;
  others: { words: string; open: () => void } | null;
  /** "Tonight · …" as TripGlance words it, or nothing */
  tonight: ReactNode;
  /** tonight's one hotel with an address: the button and its sheet */
  driver: { name: string; address: string; country: string | null; mapsHref: string } | null;
  seeAll: { words: string; open: () => void };
  /** "The plan was last updated …", placed at Home's foot */
  fresh: ReactNode;
}

/** Today's card on a traveler's first screen */
export function FirstCard({ band, forecast, next, landing, papers, openLine, later, others, tonight, driver, seeAll, fresh }: FirstCardProps) {
  const [sheet, setSheet] = useState(false);
  const weather = useCardForecast(forecast.tripId, forecast.date, forecast.japanToday, forecast.away);
  const timed = next.lines.some((l) => !!l.time);
  const online = typeof navigator === "undefined" || navigator.onLine !== false;
  const way = landing?.way || null;
  const driverButton = (box: boolean) => driver && (
    <button type="button" onClick={() => setSheet(true)} data-driver-button
      className={`min-h-[44px] px-3 rounded-lg border border-[#e0d8cc] text-sm text-[#514636] ${box ? "mt-2 bg-white" : "mt-1"}`}>{DRIVER_BUTTON}</button>
  );
  return (
    <section className="mb-3 rounded-xl bg-white border border-[#e0d8cc] px-4 pt-4 pb-2" data-home-first>
      {band(weather.words ? <CardWeather words={weather.words} /> : null, weather.none)}
      {next.lines.length > 0 ? (
        <>
          {/* "Next for you", or "For you today" once the first line has passed (Batch 232c) */}
          <h3 className="text-xs uppercase tracking-wide text-[#6b5d4a]">{cardHeading(next.lines)}</h3>
          <ul>
            {next.lines.map((l) => (
              <li key={l.key}>
                <button type="button" onClick={() => openLine(l)} data-next-for-you className="w-full text-left flex gap-3 py-1.5 min-h-[44px]">
                  {timed && <span className="w-[4.75rem] shrink-0 text-right text-sm text-[#3a3128] tabular-nums">{l.time}</span>}
                  <span className="flex-1 min-w-0 text-sm text-[#3a3128] leading-snug">
                    {l.title}
                    {l.place && <span className="block text-xs text-[#6b5d4a] mt-0.5 truncate">{l.place}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <p className="text-sm text-[#3a3128]" data-next-empty>{next.empty}</p>
          {later && <button type="button" onClick={later.open} data-next-later className="w-full text-left min-h-[44px] text-sm text-[#514636]">{later.words}</button>}
        </>
      )}
      {/* A landing day (Batch 232c; the reader's worst finding, a traveler alone at the belts at 11:20 PM): tonight's hotel once,
          its address whole for a driver, and the two ways on from the airport, in one box under the lines */}
      {landing && (
        <div className="mt-2 mb-1 rounded-lg bg-[#f6f1e8] px-3 pt-1 pb-2" data-tonight-box>
          {tonight}
          {driver && <p className="text-sm text-[#514636] mt-0.5 [overflow-wrap:anywhere]" data-tonight-address>{driver.address}</p>}
          {driverButton(true)}
          {way && (
            <div className="flex flex-wrap gap-x-4">
              <a href={way.mapsHref} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Directions in Maps ↗</a>
              {online
                ? <button type="button" onClick={() => window.dispatchEvent(new CustomEvent("wander:ask-scout", { detail: { question: `How do I get from ${way.airport} to ${way.hotel}?` } }))}
                    className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Ask Scout the ways to go ›</button>
                : <span className="inline-flex items-center min-h-[44px] text-sm text-[#6b5d4a]">Scout can answer once you have signal</span>}
            </div>
          )}
        </div>
      )}
      {others && <button type="button" onClick={others.open} data-others-row className="w-full text-left min-h-[44px] text-sm text-[#514636]">{others.words}</button>}
      {!landing && tonight}
      {!landing && driver && driverButton(false)}
      {driver && sheet && <DriverSheet {...driver} onClose={() => setSheet(false)} />}
      {papers}
      <div>
        <button onClick={seeAll.open} className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2">{seeAll.words}</button>
      </div>
      {fresh}
    </section>
  );
}
