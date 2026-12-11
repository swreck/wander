/**
 * A town's average daily high for a month, °F, for the calendar squares no forecast reaches yet (Ken, Dec 10 2026: "add
 * averages with an * next to the temperatures on the homepage calendar so they all have a number… that * should go
 * away as the accurate forecast moves out while we're there… if they want to know if it's real, they can know").
 * Kept on the phone: no request, so a square far ahead is never blank and nothing arrives late.
 *
 * Where each number comes from (Ken: "triangulate this on at least one other credible source"). Backroads's printed
 * climate table gives Hanoi, Da Nang and Siem Reap; each sits within about 2°F of a published station average and of
 * Open-Meteo's archive for 1991 to 2020 (ERA5, read Dec 10 2026):
 *   Hanoi             71 / 66  Backroads · station 71.6 / 67.5 (Vietnam Institute for Building Science and Technology) · archive 69.9 / 67.4
 *   Hoi An, Da Nang   75 / 76  Backroads's Da Nang · station 77.2 / 77.0 (same institute) · archive at Hoi An 75.2 / 74.8
 *   Siem Reap         88 / 90  Backroads · station 87.1 / 89.1 (Deutscher Wetterdienst) · archive 86.2 / 88.3
 *   Hué               75 / 74  station 74.8 / 74.3 · archive 74.1 / 73.9
 *   Ho Chi Minh City  89 / 90  station 88.9 / 89.6 · archive 86.2 / 87.9
 *   Tokyo             54 / 50  Japan Meteorological Agency 1991 to 2020, 53.6 / 49.6 · archive 51.1 / 46.7
 *   Shiga Kogen       28 / 22  no official station: the archive at the trip's own point, 5,801 ft, 28.2 / 22.3
 * Only December and January: a month with no number here shows none, never a guess.
 *
 * The average LOWS, for the weather page's rows (Ken, Dec 11 2026: "detailed high and low temperatures"), from the same
 * three sources, read Dec 11 2026 (station: the same tables as the highs; archive: Open-Meteo, 1991 to 2020):
 *   Hanoi             60 / 58  Backroads · station 60.1 / 57.4 · archive 57.3 / 56.3
 *   Hoi An, Da Nang   68 / 67  Backroads's Da Nang · station 68.0 / 66.7 · archive at Hoi An 69.5 / 67.7
 *   Siem Reap         69 / 68  Backroads · station 69.3 / 68.7 · archive 70.8 / 71.2
 *   Hué               66 / 64  station 65.5 / 63.5 · archive 68.0 / 66.3
 *   Ho Chi Minh City  75 / 74  station 75.0 / 74.1 · archive 72.6 / 72.1
 *   Tokyo             39 / 34  Japan Meteorological Agency 38.8 / 34.2 · archive 36.2 / 31.0
 *   Shiga Kogen       15 /  9  no official station: the archive at the trip's own point, 14.9 / 9.4
 */
import type { DayForecast } from "./forecast";

const DEC_JAN: Record<string, [dec: number, jan: number]> = {
  "hanoi": [71, 66],
  "hoi an": [75, 76],
  "da nang": [75, 76],
  "siem reap": [88, 90],
  "hue": [75, 74],
  "ho chi minh city": [89, 90],
  "tokyo": [54, 50],
  "shiga kogen": [28, 22],
};
const ALSO: Record<string, string> = { "ha noi": "hanoi", "ho chi minh": "ho chi minh city", "hcmc": "ho chi minh city", "saigon": "ho chi minh city" };

const LOWS_DEC_JAN: Record<string, [dec: number, jan: number]> = {
  "hanoi": [60, 58],
  "hoi an": [68, 67],
  "da nang": [68, 67],
  "siem reap": [69, 68],
  "hue": [66, 64],
  "ho chi minh city": [75, 74],
  "tokyo": [39, 34],
  "shiga kogen": [15, 9],
};

/** "Hué" → "hue", "Đà Nẵng" → "da nang" */
const plainName = (town: string) => town.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").trim().toLowerCase().replace(/\s+/g, " ");

/** The town's average high for the date's month ("2026-12-28" → December), or null where Wander holds none */
export function usualHigh(town: string | null | undefined, date: string): number | null {
  if (!town) return null;
  const name = plainName(town);
  const row = DEC_JAN[ALSO[name] || name];
  const month = Number(date.slice(5, 7));
  return !row ? null : month === 12 ? row[0] : month === 1 ? row[1] : null;
}

/** The town's average low for the date's month, or null where Wander holds none */
export function usualLow(town: string | null | undefined, date: string): number | null {
  if (!town) return null;
  const name = plainName(town);
  const row = LOWS_DEC_JAN[ALSO[name] || name];
  const month = Number(date.slice(5, 7));
  return !row ? null : month === 12 ? row[0] : month === 1 ? row[1] : null;
}

/** What a square's foot shows: the day's forecast, or its town's average high for the month (drawn with a *) */
export type SquareNumber = { forecast: DayForecast; usual?: undefined } | { usual: number; forecast?: undefined };

// (the forecast reaches today and about 15 days after it, counted in the trip's own time zone: inside 16 days of the
// phone's date an average waits for the forecast's answer, so a square never shows "71°*" and then swaps to a forecast)
const WAIT_WITHIN = 16;

/**
 * The number at a square's foot. A forecast when there is one. Else the town's average high: at once for a day the
 * forecast can't reach yet; for a nearer day only once the forecast has answered (or couldn't be had: no signal).
 * Nothing for a day that is past, or a town and month Wander holds no average for.
 */
export function squareNumber(a: { date: string; today: string; forecast?: DayForecast; settled: boolean; town?: string | null }): SquareNumber | null {
  if (a.date < a.today) return null;
  if (a.forecast) return { forecast: a.forecast };
  const usual = usualHigh(a.town, a.date);
  if (usual == null) return null;
  const waitUntil = new Date(Date.parse(`${a.today}T00:00:00Z`) + WAIT_WITHIN * 86_400_000).toISOString().slice(0, 10);
  return a.date > waitUntil || a.settled ? { usual } : null;
}

/** An average in words, for a screen reader: "average high 75°F for December" */
export function usualWords(hi: number, date: string): string {
  return `average high ${hi}°F for ${new Date(`${date.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })}`;
}
