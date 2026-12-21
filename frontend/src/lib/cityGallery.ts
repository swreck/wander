/**
 * A city's photos, full screen from its photo band (Ken, Dec 3 2026: "tap on it to make it go full screen… swipe across
 * it to see others… Let me know whenever one of these requests drives a variable cost"). The city's own photo first, then
 * the first photo of each place the plan has you at in that city, in the order of the trip. Opening it looks nothing up:
 * only the places this phone already holds are in it (lib/placePhotos keeps every place Wander has checked).
 */
import type { TripGuideData, GuideItem } from "./guideData";
import { ymd, nightOf, myNight, stayMapsQuery, countryOfCity, besideHotel, isFor, leavesMorningTownAt, zonedMoment } from "./guideDisplay";
import { cityRowFor } from "./cityFor";
import { dayIsElsewhere, countryOfDay } from "./dayZone";
import { photoQueryOf, photoLineOf, planMapHref, type MapContext } from "./linePlaces";
import { keptPlacePhotos, type PlaceHit } from "./placePhotos";
import { isPlanTrip } from "./planTrip";

/** A photo's stop as the gallery draws it (components/PlaceGallery's GalleryStop) */
type Stop = { hit: PlaceHit; title: string; time: string | null; map: string | null };

/** A day's lines of her plan and what a search for their places needs: found as the day's screen finds them (its Maps
 *  search, that night's hotel, her Itinerary heading, the day's bookings), so a line shows the same photo everywhere
 *  (Oct 16; moved here from Home's card unchanged, Dec 3 2026). */
export function dayLinePlaces(data: TripGuideData, me: string | null | undefined, date: string): { blocks: GuideItem[]; cityId: string | null; ctx: MapContext } {
  const tz = data.trip.timeZone || "Asia/Tokyo";
  const dayItems = data.items.filter((i) => ymd(i.date) === date);
  const blocks = dayItems.filter((i) => i.kind === "block").sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
  const cityId = data.days.find((d) => ymd(d.date) === date)?.cityId ?? null;
  const n = myNight(nightOf(date, data.stays, data.items, tz, true), me);
  const cityName = (id?: string | null) => (id ? data.trip.cities.find((c) => c.id === id)?.name ?? null : null);
  const hotel = n.stays.length === 1 ? stayMapsQuery(n.stays[0].stay, cityName(n.stays[0].stay.cityId), countryOfCity(data.trip.cities, n.stays[0].stay.cityId)) : null;
  const dayWords = dayItems.filter((i) => !i.time && /itinerary/i.test(i.source) && (["plan", "tour", "note"].includes(i.kind) || /^(\w+\s)?day\s*\d+\s*-/i.test(i.title)) && !besideHotel(i)).map((o) => o.title).join(" ");
  // (the day's own country, its city's — a Hanoi place is searched in Vietnam, not Japan)
  const country = (dayIsElsewhere(data.days, date) ? countryOfDay(data.days, date) : data.trip.cities.find((c) => c.id === cityId)?.country) ?? null;
  return { blocks, cityId, ctx: { hotel, dayWords, bookings: dayItems.filter((m) => m.kind === "meal"), country } };
}

const shortDay = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });

/** The city's own photo as the gallery's first frame. Its credit arrives as "Photo: …", which the gallery says itself. */
export function cityCover(city: { id: string; name: string }, photo: { src: string | null; place: string | null; credit: string | null }): Stop | null {
  if (!photo.src) return null;
  return { hit: { id: `city:${city.id}`, name: photo.place, photos: [{ credit: photo.credit?.replace(/^Photo:\s*/, "") || null, src: photo.src }] }, title: city.name, time: null, map: null };
}

/** The most a city's gallery holds: one dot each fits a phone's width */
const MOST = 24;

const dayBefore = (d: string) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() - 1); return t.toISOString().slice(0, 10); };
/**
 * The city a line of the plan is lived in, for this person (Batch 232r, the 2d notes: the War Remnants Museum, Ken and
 * Larisa's 10:30 AM in Ho Chi Minh City on Dec 20, was in Hanoi's band: the plan's day is Hanoi's, the day they fly there
 * at 7:00 PM). On a day the person moves (the night before in one city, tonight in another, by lib/cityFor's one rule), a
 * line whose time comes before they leave the morning's town (guideDisplay leavesMorningTownAt) is the morning's city;
 * every other line is tonight's. A line with no time, or a move whose hour the plan doesn't give, stays tonight's, as it
 * was. Her Guide's trip (Japan): the day's city, as before.
 */
export function lineCityId(data: TripGuideData, me: string | null | undefined, i: GuideItem): string | null {
  const date = ymd(i.date);
  const dayCity = data.days.find((d) => ymd(d.date) === date)?.cityId ?? null;
  const tonight = cityRowFor(data, me, date)?.id ?? dayCity;
  const from = data.status?.mine?.from;
  if (!i.time || !/^\d{2}:\d{2}/.test(i.time) || !from || dayBefore(date) < from) return tonight;
  const morning = cityRowFor(data, me, dayBefore(date))?.id ?? null;
  if (!morning || morning === tonight) return tonight;
  const zone = data.trip.timeZone || "Asia/Tokyo";
  const leaves = leavesMorningTownAt(data.items, me, date, zone);
  if (leaves === null) return tonight;
  const at = zonedMoment(date, Number(i.time.slice(0, 2)) * 60 + Number(i.time.slice(3, 5)), i.timeZone || zone).getTime();
  return at < leaves ? morning : tonight;
}

/** Each place the plan has you at in this city, once, in the order of the trip, with its first photo: the places this
 *  phone already holds, asked for by the same words the day's screen asks by. Someone else's line is left out. */
export function cityGalleryStops(data: TripGuideData, me: string | null | undefined, cityId: string): Stop[] {
  const plan = isPlanTrip(data.trip.id);
  // (a plan trip: every day, each line by the city it is lived in, lineCityId; Batch 232r)
  const dates = (plan ? data.days : data.days.filter((d) => d.cityId === cityId)).map((d) => ymd(d.date)).sort();
  const asked: { query: string; line: string; title: string; date: string; map: string | null }[] = [];
  for (const date of dates) {
    if (plan) {
      // (a plan trip's row, as the day's screen asks for its place: the plan's own words for it, or the row's title)
      const rows = data.items.filter((i) => ymd(i.date) === date && isFor(i, me) && (!!i.photoPlace || ["meal", "stop", "tour", "checkin", "checkout"].includes(i.kind)) && lineCityId(data, me, i) === cityId)
        .sort((a, b) => (a.time || "99").localeCompare(b.time || "99") || (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      for (const i of rows) {
        const name = i.title.replace(/^(Check (in|out)) · /, "").trim();
        asked.push({ query: i.photoPlace || name, line: i.photoPlace || i.title, title: name, date, map: null });
      }
    } else {
      const { blocks, ctx } = dayLinePlaces(data, me, date);
      for (const b of blocks) {
        const query = photoQueryOf(b, ctx);
        if (query) asked.push({ query, line: photoLineOf(b, ctx), title: b.title.replace(/^./, (c) => c.toUpperCase()), date, map: planMapHref(b, ctx) });
      }
    }
  }
  const kept = keptPlacePhotos(asked);
  const seen = new Set<string>();
  const out: Stop[] = [];
  for (const a of asked) {
    const hit = kept[a.query];
    if (!hit?.photos.length || seen.has(hit.id)) continue;
    seen.add(hit.id);
    out.push({ hit: { ...hit, photos: hit.photos.slice(0, 1) }, title: a.title, time: shortDay(a.date), map: a.map });
    if (out.length >= MOST) break;
  }
  return out;
}
