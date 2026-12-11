/**
 * The weather, day by day (Ken, Dec 11 2026: "a single tap somewhere off of the overview that gives detailed high and
 * low temperatures similar to what I've attached to help someone plan. The notes should be simply what is happening that
 * day in brief form"). Opened from the row under Home's calendar. One row a day of this person's own trip from today
 * on: the date and town, the sky, the high and low, the chance of rain, and a note of the day; each row opens its day.
 * The numbers are the calendar square's own (lib/weatherDays rowWeather): the forecast where you sleep that night, or
 * past its reach the town's average for the month with a *. The rows and the note are worked out in lib/weatherDays.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import type { Trip, City } from "../lib/types";
import { guideData, type TripGuideData } from "../lib/guideData";
import { useAuth } from "../contexts/AuthContext";
import { ymd } from "../lib/guideDisplay";
import { cityRowFor } from "../lib/cityFor";
import { myDays } from "../lib/planScreens";
import { useCalendarWeather, skyFor } from "../lib/calendarWeather";
import { skyWordsFor } from "../lib/forecastWords";
import { getCityPastel, cityAccent } from "../lib/cityColors";
import { dayNote, rowWeather, type RowWeather } from "../lib/weatherDays";
import SkyIcon from "../components/SkyIcon";

const dayWords = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const monthOf = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
// (the phone's own date, as Home's calendar counts today)
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** A row's numbers in words, for a screen reader: "showers, high 71°F, low 62°F, 40% chance of rain" */
function weatherWords(w: RowWeather, date: string): string {
  if (!w) return "no forecast";
  if (w.kind === "usual") return `no forecast yet; the average for ${monthOf(date)}: high ${w.hi}°F${w.lo != null ? `, low ${w.lo}°F` : ""}`;
  const sky = skyWordsFor(w.forecast);
  return `${sky ? `${sky}, ` : ""}high ${w.hi}°F, low ${w.lo}°F${w.rain != null ? `, ${w.rain}% chance of rain` : ""}${w.forecast.outlook === "early outlook" ? ", an early outlook" : ""}`;
}

export default function WeatherDaysPage() {
  const navigate = useNavigate();
  const me = useAuth().user?.displayName || null;
  const [data, setData] = useState<TripGuideData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "unreachable">("loading");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let id = localStorage.getItem("wander:last-trip-id");
        if (!id) id = (await api.get<Trip | null>("/trips/active"))?.id || null;
        if (!id) throw new Error("no trip");
        const d = await guideData(id);
        if (!live) return;
        setData(d);
        setState("ready");
      } catch { if (live) setState("unreachable"); }
    })();
    return () => { live = false; };
  }, []);

  const today = localDay();
  const cities: City[] = data?.trip.cities || [];
  const towns = useMemo(() => cities.map((c) => c.name), [cities]);
  // This person's own days from today on, each in the town Home's square names (lib/cityFor), or none for a day lived
  // away from its town (in the air from home: the square has no weather either)
  const rows = useMemo(() => {
    if (!data) return [];
    const all = [...data.days].map((d) => ({ d, date: ymd(d.date) })).sort((a, b) => a.date.localeCompare(b.date));
    if (!all.length) return [];
    const own = myDays(data.status?.mine, all[0].date, all[all.length - 1].date);
    return all.filter((x) => x.date >= own.first && x.date <= own.last && x.date >= today).map(({ d, date }) => {
      const city = cityRowFor(data, me, date) || cities.find((c) => c.id === d.cityId) || null;
      const away = !!d.country?.trim() && !!city?.country && d.country.trim().toLowerCase() !== city.country.toLowerCase();
      return { date, city, away, guided: d.dayType === "guided", note: dayNote(data.items, date, me, towns) };
    });
  }, [data, me, today, cities, towns]);
  const { days: forecasts, settled } = useCalendarWeather(data?.trip.id ?? null, rows.map((r) => r.date));
  const shown = rows.map((r) => ({ ...r, w: r.away ? null : rowWeather({ date: r.date, today, forecast: forecasts[r.date], settled, town: r.city?.name }) }));
  const anyUsual = shown.some((r) => r.w?.kind === "usual");

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
      <header className="sticky top-0 z-10 bg-[#faf8f5]/95 backdrop-blur border-b border-[#e0d8cc] px-4 top-bar pb-2 flex items-center">
        <button onClick={() => navigate("/")} className="min-h-[44px] min-w-[44px] text-sm text-[#514636]">‹ Home</button>
        <h1 className="flex-1 text-center text-base font-medium text-[#3a3128] pr-[44px]">Weather, day by day</h1>
      </header>
      <main className="px-4 pt-4 max-w-2xl mx-auto">
        {state === "loading" && <p className="text-sm text-[#6b5d4a] text-center mt-10">Gathering the forecast…</p>}
        {state === "unreachable" && <p className="text-sm text-[#6b5d4a] text-center mt-10">Wander can't reach the trip right now, and this phone hasn't saved it yet.</p>}
        {state === "ready" && data && (
          shown.length === 0 ? (
            <p className="text-sm text-[#6b5d4a] text-center mt-10">Your days on this trip are over, so there is no weather ahead to show.</p>
          ) : (
            <>
              <p className="text-[13px] text-[#6b5d4a]">The high and low where you sleep each night. Tap a day for its plan.</p>
              <ul className="mt-3 space-y-1.5">
                {shown.map((r) => {
                  const pastel = r.city ? getCityPastel(cities, r.city.id) : "#f5f3f0";
                  const edge = r.city ? cityAccent(pastel) : "#e0d8cc";
                  const town = r.city?.name || "";
                  return (
                    <li key={r.date}>
                      <button
                        data-weather-row={r.date}
                        onClick={() => navigate(`/day/${r.date}`)}
                        aria-label={`${dayWords(r.date)}${town ? `, ${town}` : ""}: ${weatherWords(r.w, r.date)}.${r.note ? ` ${r.note}.` : ""}`}
                        className={`w-full text-left bg-white rounded-xl border px-3 py-2.5 min-h-[52px] grid grid-cols-[1fr_auto] gap-x-3 ${r.date === today ? "border-[#c8a060]" : "border-[#e0d8cc]"}`}
                        style={{ borderLeft: `4px solid ${edge}` }}
                      >
                        <span className="min-w-0 text-sm text-[#3a3128] truncate">
                          <span className="font-medium">{r.date === today ? "Today" : dayWords(r.date)}</span>{town && <> · {town}</>}{r.guided && <span className="text-[#6b5d4a]"> · Backroads</span>}
                        </span>
                        <span data-row-numbers className="text-sm text-[#3a3128] tabular-nums whitespace-nowrap text-right" aria-hidden>
                          {r.w?.kind === "forecast" && r.w.forecast.code != null && <><SkyIcon sky={skyFor(r.w.forecast)} size={14} className="inline-block align-[-2px]" />{" "}</>}
                          {r.w && <><span className="font-medium">{r.w.hi}°</span>{r.w.lo != null && <span className="text-[#6b5d4a]"> / {r.w.lo}°</span>}{r.w.kind === "usual" && <span className="text-[#6b5d4a]">*</span>}</>}
                        </span>
                        <span data-row-note className="min-w-0 text-[13px] text-[#514636] mt-0.5 line-clamp-2" aria-hidden>{r.note}</span>
                        <span className="text-xs text-[#6b5d4a] mt-0.5 tabular-nums whitespace-nowrap text-right" aria-hidden>
                          {r.w?.kind === "forecast" && r.w.rain != null ? `${r.w.rain}% rain` : ""}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {anyUsual && (
                <p className="text-xs text-[#6b5d4a] mt-3">* No forecast reaches that day yet, so this is the town's average for the month. The forecast takes its place about two weeks before the day.</p>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}
