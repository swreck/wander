/**
 * The weather, day by day (Ken, Dec 11 2026, with a picture of a sheet of highs, lows and rain by day: "I'd like a single
 * tap somewhere off of the overview that gives detailed high and low temperatures similar to what I've attached to help
 * someone plan. The notes should be simply what is happening that day in brief form."). The page's rows are worked out
 * here, so a test can read them: one row a day of the person's own trip from today on, in the town Home's calendar
 * square names, with that square's very forecast (lib/calendarWeather), or past its reach the town's average high and
 * low for the month with a * (lib/usualHighs).
 *
 * The day's note, in brief: where the day goes, then the first thing in the plan that day, in its own words.
 *   - Where it goes: a flight or a named train that is yours, said "Fly to Hanoi" or "Train to Nagano", the day's last
 *     one only (Jan 1's two flights are one move). No clock time: a departure time with no zone, on a row about another
 *     town's weather, could be read on the wrong clock. The day's screen has every time.
 *   - A line of the plan that is itself a flight ("Flight to Hué, 1 hour (the time can change)") is said up to its
 *     first comma ("Flight to Hué").
 *   - The first thing: the day's first plan line that is yours and is not a ride ("Shuttle to Hanoi airport"), as it is
 *     written, with its time when it has one ("6:00 PM Michelin food tour…"). The screen cuts a long one short at two lines.
 */
import type { GuideItem } from "./guideData";
import { ymd, isLanding, isFor, clock } from "./guideDisplay";
import { squareNumber, usualLow } from "./usualHighs";
import type { DayForecast } from "./forecast";

/** "Hanoi Noi Bai (HAN), Terminal 1" → "Hanoi" (a trip town the place begins with); else the place without its code
 *  and terminal: "Seoul Incheon", "San Francisco", "Tokyo Station" */
export function placeTown(place: string, towns: string[]): string {
  const bare = place.replace(/,\s*Terminal\b.*$/i, "").replace(/\s*\([A-Z]{3}\)/g, "").trim();
  const town = towns.filter(Boolean).sort((a, b) => b.length - a.length).find((t) => bare.toLowerCase() === t.toLowerCase() || bare.toLowerCase().startsWith(`${t.toLowerCase()} `));
  return town || bare;
}

const lineNo = (i: GuideItem) => Number(/^plan:day:[\d-]+:line:(\d+)$/.exec(i.sourceRef || "")?.[1] ?? NaN);
const byClock = (a: GuideItem, b: GuideItem) => (a.time || "99:99").localeCompare(b.time || "99:99");

/** Where the day goes, for this person: "Fly to Hanoi", "Train to Nagano", "Flight to Hué", or null */
export function dayMove(items: GuideItem[], date: string, me: string | null, towns: string[]): string | null {
  const mine = items.filter((i) => ymd(i.date) === date && isFor(i, me));
  const named = mine.filter((i) => (i.kind === "flight" && !isLanding(i) && / → /.test(i.title)) || (i.kind === "train" && / · .+ → /.test(i.title))).sort(byClock);
  const last = named[named.length - 1];
  if (last) return `${last.kind === "train" ? "Train" : "Fly"} to ${placeTown(last.title.split(" → ").pop() || "", towns)}`;
  const line = mine.filter((i) => i.kind === "travel" && /^flight to\b/i.test(i.title)).sort((a, b) => lineNo(a) - lineNo(b))[0];
  return line ? line.title.split(",")[0].trim() : null;
}

/** The day's first plan line that is yours and is not a ride, as written; a trip read from a sheet: its first untimed line */
export function dayFirstLine(items: GuideItem[], date: string, me: string | null): string | null {
  const own = items.filter((i) => ymd(i.date) === date && isFor(i, me));
  const lines = own.filter((i) => Number.isFinite(lineNo(i)) && i.kind !== "travel").sort((a, b) => lineNo(a) - lineNo(b));
  // (with its time, as the day screen shows it: her "6pm Michelin food tour" is kept as a 6:00 PM line, and an evening
  // out is part of dressing for the day. A day line's time is on the day's own clock)
  if (lines.length) return lines[0].time ? `${clock(lines[0].time)} ${lines[0].title}` : lines[0].title;
  if (own.some((i) => Number.isFinite(lineNo(i)))) return null;
  return own.find((i) => !i.time && /^itinerary/i.test(i.source || "") && ["plan", "tour", "note", "stop", "meal"].includes(i.kind))?.title || null;
}

/** The note: where the day goes, then its first line; never the same words twice */
export function dayNote(items: GuideItem[], date: string, me: string | null, towns: string[]): string {
  const move = dayMove(items, date, me, towns);
  const first = dayFirstLine(items, date, me);
  return [move, first && first !== move ? first : null].filter(Boolean).join(" · ");
}

/** A row's numbers: the forecast, or the town's average for the month (a *), or none */
export type RowWeather =
  | { kind: "forecast"; hi: number; lo: number; rain: number | null; forecast: DayForecast }
  | { kind: "usual"; hi: number; lo: number | null }
  | null;

/**
 * The page as a planner reads it (Ken, Dec 11 2026, on the first version, a card a day: "Planning tools are helped by a
 * gestalt, not a long scrolling list"). Days run in stays, a stay being the nights in one town in a row; a day with no
 * weather of its own (in the air from home: `away`) is a stay of its own, "Travelling". Inside a stay, days in a row that show
 * the very same monthly average are one line ("Jan 2–6"): five equal lines would look like five forecasts that do not
 * exist (the judge of Batch 175's three designs). Each line keeps its days, so a tap still opens each day.
 */
/** `away`: a day lived away from its town (in the air from home), which has no weather of its own. A day whose
 *  forecast has not answered yet also has no numbers for a moment, and stays in its town. */
export type WeatherDay<C> = { date: string; city: C | null; w: RowWeather; note: string; guided: boolean; away: boolean };
export type WeatherLine<C> = { days: WeatherDay<C>[]; w: RowWeather };
export type WeatherStay<C> = { key: string; city: C | null; travelling: boolean; lines: WeatherLine<C>[]; first: string; last: string };

export function weatherStays<C extends { id: string }>(days: WeatherDay<C>[]): WeatherStay<C>[] {
  const stays: WeatherStay<C>[] = [];
  for (const d of days) {
    const travelling = d.away || !d.city;
    const key = travelling ? "travelling" : d.city?.id || "?";
    let s = stays[stays.length - 1];
    if (!s || s.key !== key) { s = { key, city: travelling ? null : d.city, travelling, lines: [], first: d.date, last: d.date }; stays.push(s); }
    s.last = d.date;
    const line = s.lines[s.lines.length - 1];
    const same = line && line.w?.kind === "usual" && d.w?.kind === "usual" && line.w.hi === d.w.hi && line.w.lo === d.w.lo;
    if (same) line.days.push(d);
    else s.lines.push({ days: [d], w: d.w });
  }
  return stays;
}

/** The calendar square's own choice (lib/usualHighs squareNumber), with the low beside its high */
export function rowWeather(a: { date: string; today: string; forecast?: DayForecast; settled: boolean; town?: string | null }): RowWeather {
  const n = squareNumber(a);
  if (!n) return null;
  if (n.forecast) return { kind: "forecast", hi: n.forecast.hi, lo: n.forecast.lo, rain: n.forecast.rain, forecast: n.forecast };
  return { kind: "usual", hi: n.usual, lo: usualLow(a.town, a.date) };
}
