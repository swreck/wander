/**
 * The day's weather, one quiet line in the city band: the real forecast for where you are that day (lib/forecast.ts —
 * Ken, Oct 10: "It should be your best internet forecast available at run time"), with when it was fetched. Her sheet's
 * pre-trip line is said only when there's no live forecast (more than 16 days ahead, or never fetched with no signal),
 * and labelled as hers, written before the trip.
 *
 * Drawn from this phone's copy at once; the line keeps its height while a first fetch is out, so nothing moves.
 */
import { useEffect, useState } from "react";
import { forecastFor, savedForecast, dayForecastFor, savedDayForecast, FORECAST_KEPT, askAgainWhenSeen, type DayForecast as F } from "../lib/forecast";
// (the lines' words — the same file Scout's answers are made with)
import { forecastLines, theHotel, type Sky } from "../lib/forecastWords";
import { followingNow } from "../lib/following";
import SkyIcon from "./SkyIcon";
import { usualHigh } from "../lib/usualHighs";
import { START_SIMPLE } from "../lib/startSimple";
export { theHotel };
// (a forecast fetched longer ago than this says when it is from: Wander asks again every half hour while it is open)
const STALE_MS = 3 * 3600_000;

export default function DayForecast({ tripId, lat, lon, date, zone, place, herLine, her }: {
  /** with the trip: the forecast where this person sleeps that night, from Wander's server (lib/forecast dayForecastFor) */
  tripId?: string | null;
  lat: number | null | undefined; lon: number | null | undefined; date: string; zone: string; place: string;
  /** her sheet's line for the stay ("Larisa's forecast: lows 57-63, highs 72-76, rain 0-.1 in"), if any */
  herLine: string | null; her: string;
}) {
  // (a day that's over has no forecast — Oct 7, viewed Oct 11, said "Forecast for Okayama"; verify8)
  const past = date < new Date().toLocaleDateString("en-CA", { timeZone: zone });
  // (first drawn from this phone's copy — the hotel's, else the town's from before, so the line is there at once)
  const savedNow = () => (tripId && savedDayForecast(tripId, date)) || savedForecast(lat, lon, date);
  const [f, setF] = useState<F | null>(() => (past ? null : savedNow()));
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (past) return;
    let live = true;
    setF(savedNow());
    // (the hotel's forecast from Wander; if Wander can't give one, the town's straight from Open-Meteo as before)
    const ask = () => (tripId ? dayForecastFor(tripId, date).then((x) => x || forecastFor(lat, lon, date, zone)) : forecastFor(lat, lon, date, zone))
      .then((x) => { if (live) { if (x) setF(x); setTried(true); } });
    ask();
    // (and again when the phone shows Wander again, and every half hour while it's open — Home kept 11 AM's numbers
    // until 2:52 PM on Oct 14, Ken's a18)
    const stop = askAgainWhenSeen(ask);
    // (a newer forecast Scout just read for this day: the same numbers here at once — lib/forecast keepDayForecast)
    const kept = (e: Event) => {
      const d = (e as CustomEvent<{ tripId: string; date: string }>).detail;
      if (live && tripId && d?.tripId === tripId && d.date === date) { const x = savedDayForecast(tripId, date); if (x) setF(x); }
    };
    window.addEventListener(FORECAST_KEPT, kept);
    return () => { live = false; stop(); window.removeEventListener(FORECAST_KEPT, kept); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, lat, lon, date, zone, past]);

  // (when it was fetched — with its day when that wasn't today, so a copy kept from yesterday never reads as this
  // morning's; best-information audit, Oct 10). On a phone that isn't on the trip's clock (Julie and Andy at home), on
  // the phone's own clock and said so — "12:45 PM" was Japan's, unlabelled (verify8, Oct 11)
  const phoneZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const otherClock = !!phoneZone && phoneZone !== zone;
  const shownZone = otherClock ? phoneZone : zone;
  const dayOf = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: shownZone });
  const fetched = f ? `${new Date(f.at).toLocaleString("en-US", { timeZone: shownZone, hour: "numeric", minute: "2-digit",
    ...(dayOf(new Date(f.at)) !== dayOf(new Date()) ? { weekday: "short" } : {}) })}${otherClock ? " your time" : ""}` : "";

  if (past) return null;
  // (the calendar square's own picture, from the same decision — lib/forecastWords skyFor; Batch 169: Dec 16 showed a
  // plain sun on the square and a sun behind a cloud here)
  const icon = (sky: Sky) => <SkyIcon sky={sky} size={18} className="shrink-0 mt-px" />;

  if (f) {
    // (where her plan takes them that day first, when it's somewhere else, then where they sleep — lib/forecastWords)
    // (read from home, the night is the travelers': "where they sleep"; Batch 220)
    const lines = forecastLines(f, date, place, new Date(), zone).map((l) => (followingNow() ? { ...l, text: l.text.replace(", where you sleep", ", where they sleep") } : l));
    return (
      <>
        {lines.map((l, i) => (
          <p key={i} className="flex items-start gap-1.5 text-sm text-[#514636] mt-1 min-h-[20px]">
            {icon(l.icon)}
            <span>
              {l.text}
              {/* (behind the start-simple switch, Batch 230: no brand name, and a time only when the forecast is old enough
                  to matter; the second judge read "Open-Meteo, Sun 11:00 PM your time" on a Tuesday) */}
              {i === lines.length - 1 && (START_SIMPLE ? (Date.now() - new Date(f.at).getTime() > STALE_MS ? <span className="block text-xs text-[#6b5d4a]">Forecast from {fetched}</span> : null) : <span className="block text-xs text-[#6b5d4a]">Open-Meteo, {fetched}</span>)}
            </span>
          </p>
        ))}
      </>
    );
  }
  // (no live forecast: her pre-trip line, said as hers — or the line's place kept while a first fetch is out)
  if (herLine) {
    const t = herLine;
    const dry = /\brain\s*0(\.0+)?\s*(in|mm)?\s*(,|$)/i.test(t);
    const rainy = /\brain\b/i.test(t) && !dry;
    return (
      <p className="flex items-start gap-1.5 text-sm text-[#514636] mt-1 min-h-[20px]">
        {icon(rainy ? "rain" : dry ? "sun" : "part")}
        <span>
          {t.replace(/^Larisa's forecast:\s*/, `${her} pre-trip estimate: `)
            .replace(/\blows (low\b)/i, "$1").replace(/\bhighs (high\b)/i, "$1").replace(/\brain ((?:little|light|some|no|heavy) rain\b)/i, "$1")
            .replace(/\brain\s*0(\.0+)?\s*(in|mm)?\s*(?=,|$)/i, "no rain").replace(/(\d)-(\.?\d)/g, "$1‑$2")}
          {tried && <span className="text-xs text-[#6b5d4a]"> · no live forecast yet for this day</span>}
        </span>
      </p>
    );
  }
  // (a day the forecast doesn't reach yet: the month's average high, the same number its calendar square shows with a *;
  // Batch 168's fresh walk: the square read "75°*" and the day itself said nothing about the weather)
  const usual = tried ? usualHigh(place, date) : null;
  if (usual != null) {
    const month = new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
    return (
      <p className="text-sm text-[#514636] mt-1 min-h-[20px]">
        The average high in {place} in {month} is {usual}°F.
        {/* (a nearer day lands here only when no forecast could be had: no signal) */}
        <span className="text-xs text-[#6b5d4a]">{Date.parse(`${date}T00:00:00Z`) - Date.now() > 15 * 86_400_000
          ? " A forecast takes its place about two weeks before the day." : " No forecast could be had just now."}</span>
      </p>
    );
  }
  return lat != null && lon != null && !tried ? <p className="min-h-[20px] mt-1" aria-hidden /> : null;
}
