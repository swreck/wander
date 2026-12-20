/**
 * The weather where this person will actually sleep, for packing (Ken, Oct 12 2026: "Might be worth adding weather
 * guidance to what you proactively give andy and Julie in these last days of packing… Help Scout be helpful!" — then
 * "Adjust your packing tips for this. Don't say obvious things. Be helpful."). From the live forecast (Open-Meteo, the
 * day headers' source; free, no key, 16 days ahead), stay by stay — at her own pin for the hotel when she has one (the
 * Ritz-Carlton Nikko is on Lake Chuzenji, ~4,200 ft, far colder than Nikko town's point), else the town's.
 */
import prisma from "./db.js";
import { googleFetch } from "./usage.js";
import { meteo } from "./meteo.js";
import { appleGuidesOf } from "./guide/appleGuides.js";
import { myMapOf } from "./guide/googleMyMap.js";
import { pinFor, type Pin } from "./guide/nearby.js";

const ymd = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: string, n: number) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() + n); return ymd(x); };
const say = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** Where a hotel is, by its name, from Google Places (Wander's own key) — once per hotel while the server runs. Kept only
 *  when Google answered: a failed call (no answer, a refusal, an over-the-limit) is asked again next time, so one bad
 *  moment never leaves a hotel without its point until a deploy (Batch 234i: places_near_hotel measures from it). */
const points = new Map<string, { lat: number; lng: number } | null>();
export async function hotelPoint(query: string): Promise<{ lat: number; lng: number } | null> {
  if (points.has(query)) return points.get(query)!;
  const key = process.env.GOOGLE_MAPS_API_KEY;
  let p: { lat: number; lng: number } | null = null;
  let answered = !key;
  if (key) {
    try {
      const r = await (await googleFetch("google.search", `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${encodeURIComponent(query)}&inputtype=textquery&fields=geometry&key=${key}`)).json() as any;
      const g = r?.candidates?.[0]?.geometry?.location;
      if (typeof g?.lat === "number" && typeof g?.lng === "number") p = { lat: g.lat, lng: g.lng };
      answered = r?.status === "OK" || r?.status === "ZERO_RESULTS";
    } catch { /* the town's point instead */ }
  }
  if (answered) points.set(query, p);
  return p;
}

/** Her pins (Google map and Apple Maps guides), for finding a hotel's own point */
export async function pinsOf(tripId: string): Promise<Pin[]> {
  const pins: Pin[] = [];
  const map = await myMapOf(tripId).catch(() => null);
  for (const l of map?.layers ?? []) for (const p of l.places) pins.push({ name: p.name, lat: p.lat, lng: p.lng, note: null, from: "her Google map" });
  for (const g of await appleGuidesOf(tripId).catch(() => [])) for (const p of g.places) if (p.name && p.lat != null && p.lng != null) pins.push({ name: p.name, lat: p.lat, lng: p.lng, note: null, from: "her Apple Maps guide" });
  return pins;
}

type StayRow = { name: string; latitude: number | null; longitude: number | null; city: { name: string; latitude: number | null; longitude: number | null; country: string | null } };

/** The words that look a stay up: its name, its city and its city's country ("Stay A Hanoi Vietnam"). A city with no
 *  country says none: never Japan by default. */
export const stayLookup = (s: StayRow) => [s.name, s.city.name.split(/\s+-\s+|\s*\(|,/)[0], s.city.country?.trim()].filter(Boolean).join(" ");
/** Where a stay is: its own point, her pin for it, Google's for its name — or, failing those, its town's (atHotel false) */
export async function stayPoint(s: StayRow, pins: Pin[]): Promise<{ lat: number; lng: number; atHotel: boolean } | null> {
  const pin = pinFor(s.name, pins);
  // (the hotel itself — the Ritz-Carlton Nikko is on Lake Chuzenji, ~4,200 ft, 6–9°F colder than Nikko town's point)
  const found = s.latitude == null && !pin ? await hotelPoint(stayLookup(s)) : null;
  const lat = s.latitude ?? pin?.lat ?? found?.lat ?? s.city.latitude, lng = s.longitude ?? pin?.lng ?? found?.lng ?? s.city.longitude;
  if (lat == null || lng == null) return null;
  return { lat, lng, atHotel: s.latitude != null || !!pin || !!found };
}

/** Do Europe's, Japan's and the US forecasts all show rain, day by day? The default follows one model: the "68%" for the
 *  lake on Mon, Oct 19 was Europe's 13 mm while Japan's model had 1.4 mm and the US model none (Oct 12). "unknown" when
 *  the comparison couldn't be read (Japan's model reaches about 11 days) */
export type ModelRain = "wet" | "dry" | "split" | "unknown";
export async function modelsAgree(lat: number, lng: number, from: string, to: string, zone: string = "Asia/Tokyo"): Promise<(day: string) => ModelRain> {
  const rainIn: Record<string, number[]> = {};
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 30_000);   // (each Open-Meteo try has its own 12 s, never counting its wait in line — services/meteo.ts)
    const m = (await (await meteo(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=precipitation_sum&models=ecmwf_ifs025,jma_seamless,gfs_seamless&precipitation_unit=inch&timezone=${encodeURIComponent(zone)}&start_date=${from}&end_date=${to}`, ctl.signal)).json())?.daily;
    clearTimeout(t);
    (m?.time as string[] | undefined)?.forEach((day, i) => {
      const xs = ["ecmwf_ifs025", "jma_seamless", "gfs_seamless"].map((k) => m[`precipitation_sum_${k}`]?.[i]);
      if (xs.every((x) => typeof x === "number")) rainIn[day] = xs;
    });
  } catch { /* compared nowhere — "unknown", said as the default alone */ }
  // (wet: all three show rain, 1 mm or more; dry: none does; split: some do — a dry day isn't a disagreement)
  return (day: string) => { const xs = rainIn[day]; if (!xs) return "unknown"; const n = xs.filter((x) => x >= 0.04).length; return n === 3 ? "wet" : n === 0 ? "dry" : "split"; };
}

export interface StayWeather {
  stay: string; town: string; nights: string; firstNight: string; daysAway: number;
  /** whose point the numbers are for — the hotel's own, or the town's when Wander doesn't know where the hotel is */
  at: string;
  /** "forecast" (all within a week), "early outlook" (all beyond), or "forecast to <day>, then early outlook" */
  outlook: string;
  highs: string; lows: string; coldestLow: number; warmestHigh: number;
  /** models: "agree" when Europe's, Japan's and the US forecasts all show rain that day; "disagree" when one shows
   *  little or none (then it only may rain); "unknown" when the comparison couldn't be read */
  wetDays: { day: string; chance: number; inches: number; outlook: "forecast" | "early outlook"; models: "agree" | "disagree" | "unknown" }[];
}

/** The stays this person sleeps in from today on (her Guide's "who" — empty means everyone), with their forecast.
 *  `cityOn` (a trip built from a plan only; Batch 155): this person's own city each night (services/cityFor). A night a stay
 *  covers but the plan has them elsewhere is not counted in that stay, and a night in a city with no hotel chosen yet is
 *  counted in that city, at the city's point: Ken and Larisa's Hanoi booking covers Dec 19–21, but they are in Ho Chi Minh
 *  City. Her Guide's trip passes none and is read as it always was. */
export async function packingWeather(tripId: string, person: string, today: string, own?: { from: string; to: string }, cityOn?: Map<string, string>): Promise<StayWeather[]> {
  const me = person.toLowerCase();
  // (from their own first night: her Guide's first check-in for them — Julie & Andy's Imperial, Oct 14; the nights
  // before are the others', in Japan while they're at home)
  const ownIn = (await prisma.guideItem.findMany({ where: { tripId, kind: "checkin", forWhom: { contains: person, mode: "insensitive" } }, select: { date: true }, orderBy: { date: "asc" }, take: 1 }))[0]?.date;
  const start = ownIn && ymd(ownIn) > today ? ymd(ownIn) : today;
  const stays = (await prisma.accommodation.findMany({ where: { tripId }, select: { name: true, forWhom: true, checkInDate: true, checkOutDate: true, latitude: true, longitude: true, city: { select: { name: true, latitude: true, longitude: true, country: true, timeZone: true } } }, orderBy: { checkInDate: "asc" } }))
    .filter((s) => s.checkInDate && s.checkOutDate && ymd(s.checkOutDate) > start && (!s.forWhom || /everyone/i.test(s.forWhom) || s.forWhom.toLowerCase().includes(me)));
  if (!stays.length && !cityOn?.size) return [];
  const pins = await pinsOf(tripId);
  // (each stay's forecast is read on the clock of its city, else the trip's, else Japan's: Japan's cities carry none)
  const tripZone = (await prisma.trip.findUnique({ where: { id: tripId }, select: { timeZone: true } }))?.timeZone || "Asia/Tokyo";
  const last = addDays(today, 14);   // (Open-Meteo's 16 days, counted from the UTC date: a day behind Japan's before 9 AM)
  type Seg = { s: (typeof stays)[number]; from: string; to: string; cityOnly?: boolean };
  const segs: Seg[] = [];
  for (const s of stays) {
    let from = ymd(s.checkInDate!) > start ? ymd(s.checkInDate!) : start;
    let to = addDays(ymd(s.checkOutDate!), -1) < last ? addDays(ymd(s.checkOutDate!), -1) : last;
    // (a trip where people come and go: never a night outside the asker's own days abroad, though the hotel is
    // "Everyone"'s. Her Guide's trip passes none, and is read as it always was.)
    if (own) { if (own.from > from) from = own.from; if (own.to < to) to = own.to; }
    if (from > to) continue;
    if (!cityOn) { segs.push({ s, from, to }); continue; }
    // (a plan trip: only the nights this stay's city is theirs, in runs)
    let run: string | null = null;
    for (let n = from; n <= to; n = addDays(n, 1)) {
      const here = (cityOn.get(n) ?? s.city.name) === s.city.name;
      if (here && !run) run = n;
      if (!here && run) { segs.push({ s, from: run, to: addDays(n, -1) }); run = null; }
    }
    if (run) segs.push({ s, from: run, to });
  }
  if (cityOn) {
    // (the nights no stay of theirs counts: a city with no hotel chosen yet, at the city's own point)
    const counted = new Set(segs.flatMap((g) => { const xs: string[] = []; for (let n = g.from; n <= g.to; n = addDays(n, 1)) xs.push(n); return xs; }));
    const lastNight = own && addDays(own.to, -1) < last ? addDays(own.to, -1) : last;
    let run: { city: string; from: string; to: string } | null = null;
    const flush = async () => {
      const r = run;
      run = null;
      if (!r) return;
      const c = await prisma.city.findFirst({ where: { tripId, name: { equals: r.city, mode: "insensitive" } }, select: { name: true, latitude: true, longitude: true, country: true, timeZone: true } });
      if (c) segs.push({ s: { name: `${c.name}, hotel not chosen yet`, forWhom: null, checkInDate: null, checkOutDate: null, latitude: c.latitude, longitude: c.longitude, city: c }, from: r.from, to: r.to, cityOnly: true });
    };
    for (let n = start; n <= lastNight; n = addDays(n, 1)) {
      const c = cityOn.get(n);
      if (!c || counted.has(n)) { await flush(); continue; }
      if (run && run.city === c && run.to === addDays(n, -1)) run.to = n;
      else { await flush(); run = { city: c, from: n, to: n }; }
    }
    await flush();
    segs.sort((a, b) => (a.from < b.from ? -1 : a.from > b.from ? 1 : 0));
  }
  // (all stays at once — one after another took over 4 s cold, and Scout's offer to Julie fell back to its plain words)
  const out = (await Promise.all(segs.map(async ({ s, from, to, cityOnly }): Promise<StayWeather | null> => {
    const point = cityOnly ? (s.latitude != null && s.longitude != null ? { lat: s.latitude, lng: s.longitude, atHotel: false } : null) : await stayPoint(s, pins);
    if (!point) return null;
    const { lat, lng } = point;
    try {
      const ctl = new AbortController();
      const t = setTimeout(() => ctl.abort(), 30_000);   // (each Open-Meteo try has its own 12 s, never counting its wait in line — services/meteo.ts)
      const r = await meteo(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&temperature_unit=fahrenheit&precipitation_unit=inch&timezone=${encodeURIComponent(s.city.timeZone || tripZone)}&start_date=${from}&end_date=${to}`, ctl.signal);
      clearTimeout(t);
      const d = (await r.json())?.daily;
      if (!d?.time?.length) return null;
      const hi = (d.temperature_2m_max as number[]).map(Math.round), lo = (d.temperature_2m_min as number[]).map(Math.round);
      const range = (xs: number[]) => (Math.min(...xs) === Math.max(...xs) ? `${xs[0]}°F` : `${Math.min(...xs)}–${Math.max(...xs)}°F`);
      const away = (day: string) => Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000);
      // (beyond a week a forecast is an outlook — day by day, not by the stay's first night: Nikko's Tue, Oct 20 is 8 days
      // out though its stay starts in 6, and "rain likely" was said of it as fact; verify23)
      const sure = (day: string): "forecast" | "early outlook" => (away(day) <= 7 ? "forecast" : "early outlook");
      const days = d.time as string[];
      const lastSure = [...days].reverse().find((day) => sure(day) === "forecast");
      // (the default above follows one model; the "68%" for the lake on Mon, Oct 19 was Europe's 13 mm while Japan's
      // model had 1.4 mm and the US model none — said as "likely" all the same. So: do all three show rain? Oct 12)
      const models = await modelsAgree(lat, lng, from, to, s.city.timeZone || tripZone);
      return {
        stay: s.name, town: s.city.name.split(/\s+-\s+|\s*\(|,/)[0].trim(),
        nights: from === to ? say(from) : `${say(from)} – ${say(to)}`, firstNight: from, daysAway: away(from),
        at: point.atHotel ? "the hotel itself" : "the town (Wander doesn't know where the hotel is)",
        outlook: !lastSure ? "early outlook" : lastSure === days[days.length - 1] ? "forecast" : `forecast to ${say(lastSure)}, then early outlook`,
        highs: range(hi), lows: range(lo), coldestLow: Math.min(...lo), warmestHigh: Math.max(...hi),
        wetDays: days.map((day, i) => ({ day: say(day), chance: d.precipitation_probability_max?.[i] ?? 0, inches: Math.round((d.precipitation_sum?.[i] ?? 0) * 10) / 10, outlook: sure(day),
          // (a rain day: likely only when all three show rain)
          models: ((m: ModelRain) => (m === "wet" ? "agree" : m === "unknown" ? "unknown" : "disagree"))(models(day)) as "agree" | "disagree" | "unknown" }))
          .filter((w) => w.chance >= 60 || w.inches >= 0.4),
      };
    } catch { return null; /* no forecast for this stay — left out, never guessed */ }
  }))).filter((x): x is StayWeather => !!x);
  return out;
}
