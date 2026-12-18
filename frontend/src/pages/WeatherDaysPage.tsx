/**
 * The weather, day by day (Ken, Dec 11 2026: "a single tap somewhere off of the overview that gives detailed high and
 * low temperatures similar to what I've attached to help someone plan. The notes should be simply what is happening that
 * day in brief form"). Opened from the row under Home's calendar.
 *
 * Batch 175 (Ken, Dec 11 2026, on Batch 174's card a day: "Planning tools are helped by a gestalt, not a long scrolling
 * list... an overview of detailed weather to help someone PLAN"). Three designs were drawn with the trip's real forecast
 * and a fresh judge chose this one: the whole trip on about one screen, a line a day grouped by stay, each line's low and
 * high drawn as a bar on ONE scale for the whole trip (so hot Ho Chi Minh City and freezing Shiga Kogen read at a glance),
 * colored by the temperature itself, with a dashed mark at freezing. Every rain chance is shown. A day's note opens under
 * its line, with the way into its day. Days showing the same monthly average are one line (lib/weatherDays weatherStays).
 * The numbers are the calendar square's own (lib/weatherDays rowWeather): the forecast where you sleep that night, or
 * past its reach the town's average for the month, marked "average" and drawn pale.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import type { Trip, City } from "../lib/types";
import { guideData, type TripGuideData } from "../lib/guideData";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { ymd } from "../lib/guideDisplay";
import { cityRowFor } from "../lib/cityFor";
import { myDays } from "../lib/planScreens";
import { useCalendarWeather, skyFor } from "../lib/calendarWeather";
import { skyWordsFor } from "../lib/forecastWords";
import { getCityPastel, cityAccent } from "../lib/cityColors";
import { dayNote, rowWeather, weatherStays, type RowWeather, type WeatherLine } from "../lib/weatherDays";
import SkyIcon from "../components/SkyIcon";

const utc = (d: string) => new Date(`${d}T00:00:00Z`);
const dayWords = (d: string) => utc(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const dow = (d: string) => utc(d).toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
const mon = (d: string) => utc(d).toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
const dn = (d: string) => utc(d).getUTCDate();
const monthOf = (d: string) => utc(d).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });
/** "Dec 15–17", "Dec 30 – Jan 1", "Dec 14" */
const spanWords = (a: string, b: string) => a === b ? `${mon(a)} ${dn(a)}` : mon(a) === mon(b) ? `${mon(a)} ${dn(a)}–${dn(b)}` : `${mon(a)} ${dn(a)} – ${mon(b)} ${dn(b)}`;
// (the phone's own date, as Home's calendar counts today)
const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** A temperature's color, the same for every town: blue at freezing, green when mild, amber when warm, red when hot */
const STOPS: [number, string][] = [[5, "#4f6fae"], [32, "#7aa3d4"], [50, "#86c0b0"], [62, "#bfcf78"], [72, "#ecc14f"], [82, "#ee9642"], [95, "#d95d39"]];
const barColors = (lo: number, hi: number) => `linear-gradient(90deg, ${STOPS.map(([t, c]) => `${c} ${(((t - lo) / Math.max(1, hi - lo)) * 100).toFixed(1)}%`).join(", ")})`;

/** A line's numbers in words, for a screen reader: "showers, high 71°F, low 62°F, 40% chance of rain" */
function weatherWords(w: RowWeather, date: string, away: boolean): string {
  if (!w) return away ? "a day of travel" : "no forecast yet";
  if (w.kind === "usual") return `no forecast yet; the average for ${monthOf(date)}: high ${w.hi}°F${w.lo != null ? `, low ${w.lo}°F` : ""}`;
  const sky = skyWordsFor(w.forecast);
  const rainSaid = !!sky && /chance/.test(sky);
  return `${sky ? `${sky}, ` : ""}high ${w.hi}°F, low ${w.lo}°F${w.rain != null && !rainSaid ? `, ${w.rain}% chance of rain` : ""}${w.forecast.outlook === "early outlook" ? ", an early outlook" : ""}`;
}

// the line's columns: day · sky · rain · low · bar · high · chevron
const COLS = "grid-cols-[52px_18px_32px_30px_minmax(0,1fr)_32px_10px]";

export default function WeatherDaysPage() {
  const navigate = useNavigate();
  const signedIn = useAuth().user;
  const me = viewerOf(signedIn) || null;
  const fromHome = !!signedIn?.follows;
  const [data, setData] = useState<TripGuideData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "unreachable">("loading");
  const [open, setOpen] = useState<string | null>(null);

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
  const stays = weatherStays(shown);
  const anyUsual = shown.some((r) => r.w?.kind === "usual");
  // one scale for the whole trip: 0° to 100°, wider only if a day goes past either end
  const temps = shown.flatMap((r) => (r.w ? [r.w.hi, r.w.lo ?? r.w.hi] : []));
  const lo0 = Math.min(0, ...temps), hi0 = Math.max(100, ...temps);
  const at = (t: number) => ((t - lo0) / (hi0 - lo0)) * 100;
  const freezing = at(32);

  const lineKey = (l: WeatherLine<City>) => l.days[0].date;
  const dayLabel = (l: WeatherLine<City>) => {
    const a = l.days[0].date, b = l.days[l.days.length - 1].date;
    // (a folded line: its days' numbers, "2–6"; the stay's own dates sit beside it)
    if (a !== b) return <span className="text-[12px] text-[#3a3128] font-semibold whitespace-nowrap">{dn(a)}–{dn(b)}</span>;
    if (a === today) return <span className="text-[12px] text-[#8a5a1c] font-semibold">Today</span>;
    return <span className="text-[12px] text-[#6b5d4a]">{dow(a)} <span className="text-[#3a3128] font-semibold">{dn(a)}</span></span>;
  };

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
      <header className="sticky top-0 z-10 bg-[#faf8f5]/95 backdrop-blur border-b border-[#e0d8cc] px-4 top-bar pb-2 flex items-center">
        <button onClick={() => navigate("/")} className="min-h-[44px] min-w-[44px] text-sm text-[#514636]">‹ Home</button>
        <h1 className="flex-1 text-center text-base font-medium text-[#3a3128] pr-[44px]">Weather, day by day</h1>
      </header>
      <main className="px-4 pt-3 max-w-2xl mx-auto">
        {state === "loading" && <p className="text-sm text-[#6b5d4a] text-center mt-10">Gathering the forecast…</p>}
        {state === "unreachable" && <p className="text-sm text-[#6b5d4a] text-center mt-10">Wander can't reach the trip right now, and this phone hasn't saved it yet.</p>}
        {state === "ready" && data && (
          shown.length === 0 ? (
            <p className="text-sm text-[#6b5d4a] text-center mt-10">Your days on this trip are over, so there is no weather ahead to show.</p>
          ) : (
            <>
              <p className="text-[13px] text-[#6b5d4a]">The low and high where {fromHome ? "they" : "you"} sleep each night, all on one scale. Tap a day for what’s happening.</p>
              <div className="flex mt-2 text-[10px] text-[#8a7d6b] tracking-[.02em]" aria-hidden>
                <span className="w-[84px] flex-none" />
                <div className={`flex-1 grid ${COLS} pl-1.5`}>
                  <span className="col-start-3 text-right pr-1">Rain</span>
                  <span className="text-right pr-1">Low</span>
                  <span className="relative h-3" data-weather-scale>
                    <span className="absolute left-0">{lo0}°</span>
                    <span className="absolute -translate-x-1/2 text-[#5f86b5]" style={{ left: `${freezing}%` }}>32°</span>
                    <span className="absolute right-0">{hi0}°</span>
                  </span>
                  <span className="pl-1">High</span>
                </div>
              </div>
              <div className="mt-1 border-b border-[#ece5da]">
                {stays.map((s) => {
                  const pastel = s.city ? getCityPastel(cities, s.city.id) : "#efebe4";
                  const edge = s.city ? cityAccent(pastel) : "#cfc6ba";
                  return (
                    <section key={`${s.key}-${s.first}`} className="flex border-t border-[#ece5da]" data-weather-stay={s.travelling ? "travelling" : s.city?.name}>
                      <div className="w-[84px] flex-none px-1.5 py-1 leading-tight" style={{ background: `${pastel}a6`, borderLeft: `4px solid ${edge}` }}>
                        <div className="text-[12px] font-semibold text-[#3a3128]">{s.travelling ? "Travelling" : s.city?.name}</div>
                        <div className="text-[11px] text-[#6b5d4a] mt-0.5">{spanWords(s.first, s.last)}</div>
                      </div>
                      <div className="flex-1 min-w-0">
                        {s.lines.map((l) => {
                          const k = lineKey(l), w = l.w, isOpen = open === k;
                          const many = l.days.length > 1;
                          const label = many
                            ? `${spanWords(l.days[0].date, l.days[l.days.length - 1].date)}, ${s.city?.name || ""}: ${weatherWords(w, l.days[0].date, s.travelling)}`
                            : `${dayWords(k)}${s.city ? `, ${s.city.name}` : ""}: ${weatherWords(w, k, s.travelling)}.${l.days[0].note ? ` ${l.days[0].note}.` : ""}`;
                          const rain = w?.kind === "forecast" ? w.rain : null;
                          return (
                            <div key={k} className={isOpen ? "bg-white" : ""}>
                              <button
                                data-weather-row={k}
                                data-weather-days={l.days.length}
                                aria-expanded={isOpen}
                                aria-label={label}
                                onClick={() => setOpen(isOpen ? null : k)}
                                className={`w-full h-[30px] grid ${COLS} items-center pl-1.5 text-left`}
                              >
                                <span aria-hidden>{dayLabel(l)}</span>
                                {w ? (
                                  <>
                                    {/* (a day no forecast reaches reads "average", across the sky and rain columns it has no use
                                        for; Ken, Dec 11 2026, on "usual": "just a funny word choice" — then "Yes on 'average'") */}
                                    {w.kind === "usual" ? (
                                      <span aria-hidden className="col-span-2 text-[11px] text-right pr-1" data-row-rain>
                                        <span className="italic text-[#9a8d7a]">average</span>
                                      </span>
                                    ) : (
                                      <>
                                        <span aria-hidden className="flex items-center">{w.kind === "forecast" && w.forecast.code != null && <SkyIcon sky={skyFor(w.forecast)} size={15} />}</span>
                                        <span aria-hidden className="text-[11px] text-right pr-1 tabular-nums" data-row-rain>
                                          {rain != null ? <span className={rain >= 30 ? "text-[#2f7fd0] font-medium" : "text-[#8a7d6b]"}>{rain}%</span> : null}
                                        </span>
                                      </>
                                    )}
                                    <span aria-hidden className="text-[12px] text-[#6b5d4a] text-right pr-1 tabular-nums">{w.lo != null ? `${w.lo}°` : ""}</span>
                                    <span aria-hidden className="relative h-[6px] rounded-full bg-[#ece6dc]" data-row-bar>
                                      <span className="absolute -top-[4px] -bottom-[4px] border-l border-dashed border-[#9db8d8]" style={{ left: `${freezing}%` }} />
                                      <span
                                        className="absolute inset-y-0 rounded-full"
                                        style={{ left: `${at(w.lo ?? w.hi)}%`, width: `${Math.max(2, at(w.hi) - at(w.lo ?? w.hi))}%`, background: barColors(w.lo ?? w.hi, w.hi), opacity: w.kind === "usual" ? 0.42 : 1 }}
                                      />
                                    </span>
                                    <span aria-hidden className="text-[13px] font-semibold text-[#3a3128] pl-1 tabular-nums" data-row-high>{w.hi}°</span>
                                  </>
                                ) : s.travelling ? (
                                  <span aria-hidden className="col-span-5 text-[12px] italic text-[#8a7d6b] truncate pl-1">{l.days[0].note || "A day of travel"}</span>
                                ) : (
                                  <span aria-hidden className="col-span-5 text-[12px] text-[#9a8d7a] pl-1">{settled ? "No forecast for this day" : "…"}</span>
                                )}
                                <span aria-hidden className={`text-[12px] text-[#b3a794] transition-transform ${isOpen ? "rotate-90" : ""}`}>›</span>
                              </button>
                              {isOpen && (
                                <div className="pl-1.5 pr-2 pb-1.5" data-row-note>
                                  {many ? l.days.map((d) => (
                                    // (a folded line: a short line a day, the whole line opening that day)
                                    <button key={d.date} aria-label={`Open ${dayWords(d.date)}`} onClick={() => navigate(`/day/${d.date}`)} className="flex w-full items-baseline gap-1.5 text-left min-h-[32px] py-1">
                                      <span className="text-[12px] font-semibold text-[#3a3128] whitespace-nowrap">{dayWords(d.date)}</span>
                                      <span className="flex-1 min-w-0 text-[13px] text-[#514636]">{d.note}</span>
                                      <span className="text-[13px] text-[#8a5a1c]">›</span>
                                    </button>
                                  )) : (
                                    <button onClick={() => navigate(`/day/${k}`)} className="block w-full text-left py-1 min-h-[32px]">
                                      <span className="block text-[13px] text-[#514636]">{l.days[0].note || "Nothing planned yet"}</span>
                                      <span className="block text-[12px] text-[#8a5a1c] mt-0.5">Open {dayWords(k)} ›</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  );
                })}
              </div>
              {anyUsual && (
                <p className="text-xs text-[#6b5d4a] mt-3">Pale bars marked “average”: no forecast reaches those days yet, so they show the town’s average high and low for the month. The forecast takes its place about two weeks before the day.</p>
              )}
            </>
          )
        )}
      </main>
    </div>
  );
}
