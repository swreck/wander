/**
 * Home's one line just under the trip's dates: the day's weather and a way into the day. Ken (Oct 13): "Home should
 * have small type saying something like 'Today's weather: xxxx     Go to today [active button]'", then, of the spot
 * under the dates: "Can it be one line of: 63‑74°F, rain 6%      Go to today ›". The same forecast as the day page —
 * where you sleep tonight, from Wander's server (lib/forecast dayForecastFor), kept on the phone so it draws at once and
 * still shows with no signal. Shown only on the days the Today card is (your days in Japan), so the numbers are always
 * where you are and need no place name; the day page says where it's measured. The button is always there, so the line
 * never jumps in when the forecast arrives.
 */
import { useEffect, useState } from "react";
import { dayForecastFor, savedDayForecast, rainDisputed, rainInches, FORECAST_KEPT, askAgainWhenSeen, type DayForecast } from "../lib/forecast";
import { theHotel } from "./DayForecast";

// (`onGo` left out: no "Go to today ›". Batch 224, behind the start-simple switch: "See all of today ›" in the card and
// Today on the bar already open the day, each once)
// (`leavesAt`: on a day that moves, the moment the journey that leaves the morning's town leaves, by the plan's own time;
// lib/guideDisplay leavesMorningTownAt. Null or left out: unknown)
export default function TodayWeather({ tripId, date, japanToday, onGo, zone = "Asia/Tokyo", away = false, leavesAt = null }: { tripId: string; date: string; japanToday: string; onGo?: () => void; zone?: string; away?: boolean; leavesAt?: number | null }) {
  // (a day already over where the trip is has no weather — the day page's own rule. Julie and Andy, flying on Oct 13 by
  // their own clock while Tokyo was on Oct 14, would have read Tokyo's finished Oct 13; verify28)
  // (`away`: a day lived away from its town, December's first, at home in California: not the town's forecast, and not
  // one this phone kept before; Dec 1 2026)
  const over = away || date < japanToday;
  const [f, setF] = useState<DayForecast | null>(() => (over ? null : savedDayForecast(tripId, date)));
  useEffect(() => {
    if (over) { setF(null); return; }
    let live = true;
    setF(savedDayForecast(tripId, date));
    const ask = () => dayForecastFor(tripId, date).then((x) => { if (live && x) setF(x); });
    ask();
    // (and again when the phone shows Wander again, and every half hour while it's open — Ken's a18)
    const stop = askAgainWhenSeen(ask);
    // (a newer forecast Scout just read for today: the same numbers here at once — lib/forecast keepDayForecast)
    const kept = (e: Event) => {
      const d = (e as CustomEvent<{ tripId: string; date: string }>).detail;
      if (live && d?.tripId === tripId && d.date === date) { const x = savedDayForecast(tripId, date); if (x) setF(x); }
    };
    window.addEventListener(FORECAST_KEPT, kept);
    return () => { live = false; stop(); window.removeEventListener(FORECAST_KEPT, kept); };
  }, [tripId, date, over]);

  // (said in full to a screen reader: where it's measured and that it's today's)
  const where = f?.place ? (f.atHotel ? ` at ${theHotel(f.place)}` : ` in ${f.place}`) : "";
  // One line's words: the range, the rain, and how sure when the forecasts disagree
  const words = (x: { lo: number; hi: number; rain: number | null; inches?: number | null; models?: DayForecast["models"] }) => {
    const d = rainDisputed(x as DayForecast);
    return <>{x.lo}‑{x.hi}°F{x.rain !== null ? `, rain ${x.rain}%${rainInches(x.inches, x.rain)}` : ""}
      {d === "drier" ? <span className="text-[#6b5d4a]"> (other forecasts drier)</span> : d === "split" ? <span className="text-[#6b5d4a]"> (forecasts differ)</span> : null}</>;
  };
  // Two places, when her plan takes them somewhere else that day (Ken, Oct 13: "staying at the Imperial Hotel, but the
  // day plan is to go to Mashiko, so both weathers should be there, even if it means an additional line of small text
  // with the same standard spacing between lines"): the day's place first, as the day is lived, each line named
  const also = f?.also;
  // (each line is that town's whole day, so just the town's name — "Tokyo this morning: 58‑74°F" read as the morning's;
  // and on a travel day, from noon on, tonight's town first: at 3:47 PM in Tokyo, Home still led with "Nagoya this
  // morning" — verify31)
  const noonPassed = Number(new Date().toLocaleString("en-US", { timeZone: zone, hour: "numeric", hourCycle: "h23" })) >= 12 && date === japanToday;
  const night = f ? { label: f.town || f.place || "", x: f } : null;
  const other = also ? { label: also.place, x: also } : null;
  // (and once the journey that leaves the morning's town has left, by the plan's own time for it, only where they are going,
  // still named: Batch 232p; the lead, Dec 20 2026, on Ken's Home at 9:53 PM, two hours after his flight left Ho Chi Minh
  // City, still giving that city's weather. A day trip's second place is unchanged; with no time for leaving, both stay)
  const left = also?.when === "morning" && leavesAt !== null && Date.now() >= leavesAt;
  const lines = !f ? [] : !other ? [{ label: "", x: f }] : left ? [night!] : also!.when === "morning" && noonPassed ? [night!, other] : [other, night!];
  return (
    <>
      {/* (as close under the dates as the dates are under "From Larisa's Guide" — Ken, Oct 13: "reduce the space … to
          what is the standard between 'from Larisa's…' and dates". Lines grow downward when long — growing up, a wrapped
          one printed over the dates (verify31). "Go to today ›" keeps a fingertip's 44 pt by reaching up over the dates,
          which can't be tapped, never down over History and ⚙) */}
      <div className="flex items-start justify-between gap-3 -mt-5">
        <p className="text-sm leading-5 text-[#514636] min-w-0">
          {lines[0] && <><span className="sr-only">{lines[0].label ? "Today's weather. " : `Today's weather${where}: `}</span>{lines[0].label && `${lines[0].label}: `}{words(lines[0].x)}</>}
        </p>
        {onGo && <button onClick={onGo} className="shrink-0 h-11 -mt-6 pt-6 px-1 text-sm leading-5 text-[#514636] underline underline-offset-2">
          Go to today ›
        </button>}
      </div>
      {lines[1] && (
        <p className="text-sm leading-5 text-[#514636] mt-1">
          {lines[1].label}: {words(lines[1].x)}
        </p>
      )}
    </>
  );
}
