/**
 * The weather in Home's calendar squares (Ken, Dec 3 2026: "Weather: a (your pick). And you are correct the icons needed
 * more contrast."): a drawn sky and the day's high at each square's foot, for the days a forecast reaches (today and the
 * 14 after it). One read brings every such day from Wander's server, each the very forecast its day's screen shows
 * (services/dayWeather: where you sleep that night), and keeps it as this phone's copy for that day, so a day opened
 * from the calendar draws its weather at once and the two never differ. A day past, or lived away from its town, has
 * an empty square. A day the forecast doesn't reach yet shows its town's average high for the month with a * (Ken,
 * Dec 10 2026; lib/usualHighs, squareNumber), which the forecast replaces when it reaches that day. An average is only ever drawn:
 * it is never kept as a day's forecast.
 */
import { useEffect, useState } from "react";
import { api } from "./api";
import { savedDayForecast, keepDayForecast, askAgainWhenSeen, FORECAST_KEPT, type DayForecast } from "./forecast";

export type Sky = "sun" | "part" | "cloud" | "fog" | "rain" | "snow" | "storm";

/** The drawn sky for Open-Meteo's weather code (WMO): the day's most severe weather */
export function skyOf(code: number): Sky {
  return code === 0 ? "sun" : code <= 2 ? "part" : code === 3 ? "cloud" : code <= 48 ? "fog" : code <= 67 ? "rain" : code <= 77 ? "snow" : code <= 82 ? "rain" : code <= 86 ? "snow" : "storm";
}

/** The same code in words, for a screen reader */
export function skyWords(code: number): string {
  return code === 0 ? "clear" : code === 1 ? "mostly clear" : code === 2 ? "partly cloudy" : code === 3 ? "cloudy" : code <= 48 ? "fog" : code <= 57 ? "drizzle"
    : code <= 67 ? "rain" : code <= 77 ? "snow" : code <= 82 ? "showers" : code <= 86 ? "snow showers" : "thunderstorms";
}

/** A square's weather in words: "showers, high 67°F, an early outlook" */
export function squareWeatherWords(f: DayForecast): string {
  return `${f.code != null ? `${skyWords(f.code)}, ` : ""}high ${f.hi}°F${f.outlook === "early outlook" ? ", an early outlook" : ""}`;
}

type ByDate = Record<string, DayForecast>;
// (as long as Wander's server keeps a forecast: lib/forecast FRESH)
const FRESH = 30 * 60_000;
const asked: Record<string, { at: number; days: ByDate }> = {};
const asking: Record<string, Promise<ByDate | null> | undefined> = {};

const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** This phone's copies, for the first drawing and for no signal: today's and later days only */
function saved(tripId: string, dates: string[]): ByDate {
  const today = localDay();
  const out: ByDate = {};
  for (const date of dates) { if (date < today) continue; const f = savedDayForecast(tripId, date); if (f) out[date] = f; }
  return out;
}

function read(tripId: string): Promise<ByDate | null> {
  const had = asked[tripId];
  if (had && Date.now() - had.at < FRESH) return Promise.resolve(had.days);
  return (asking[tripId] ||= api.get<{ days: Record<string, DayForecast & { place: string; atHotel: boolean }> }>(`/weather/trip/${tripId}/days`)
    .then((r) => {
      const days: ByDate = {};
      for (const [date, w] of Object.entries(r?.days || {})) { const f = keepDayForecast(tripId, date, w, false); if (f) days[date] = f; }
      // (an answer with no day in it may be a forecast that couldn't be had: it is asked again after two minutes)
      asked[tripId] = { at: Date.now() - (Object.keys(days).length ? 0 : FRESH - 2 * 60_000), days };
      return days;
    })
    .catch(() => null)   // (no signal: this phone's copies stay)
    .finally(() => { asking[tripId] = undefined; }));
}

/**
 * Each day's forecast for the calendar, by date ("2026-12-14"): empty for a trip with no day from today on. And
 * `settled`: the forecast has answered since Wander opened, or couldn't be had, so a near day with none may show its average.
 */
export function useCalendarWeather(tripId: string | null, dates: string[]): { days: ByDate; settled: boolean } {
  const key = dates.join(",");
  const ahead = !!tripId && dates.some((d) => d >= localDay());
  const [days, setDays] = useState<ByDate>(() => (tripId && ahead ? saved(tripId, dates) : {}));
  const [settled, setSettled] = useState<boolean>(() => !tripId || !ahead || !!asked[tripId]);
  useEffect(() => {
    if (!tripId || !ahead) { setDays({}); setSettled(true); return; }
    let live = true;
    // (Wander's answer laid over this phone's copies: a day Wander couldn't read this time keeps the forecast its
    // day's screen still shows, lib/forecast dayForecastFor)
    const over = (d: ByDate | undefined): ByDate => ({ ...saved(tripId, dates), ...(d || {}) });
    setDays(over(asked[tripId]?.days));
    setSettled(!!asked[tripId]);
    const get = () => { read(tripId).then((d) => { if (!live) return; if (d) setDays(over(d)); setSettled(true); }); };
    get();
    // (a forecast Scout just read for an answer: that day's square says the same number at once)
    const onKept = (e: Event) => {
      const at = (e as CustomEvent).detail as { tripId?: string; date?: string } | undefined;
      if (!at || at.tripId !== tripId || !at.date) return;
      const f = savedDayForecast(tripId, at.date);
      if (f) setDays((had) => (had[at.date!] ? { ...had, [at.date!]: f } : had));
    };
    window.addEventListener(FORECAST_KEPT, onKept);
    const undo = askAgainWhenSeen(get);
    return () => { live = false; undo(); window.removeEventListener(FORECAST_KEPT, onKept); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, key, ahead]);
  return { days, settled };
}
