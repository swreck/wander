/**
 * A plan trip's rows and their places' checked photos, outside the day's screen: Home's rows, Next, the first day's
 * rows before the trip, a hotel's deadline, the story's days (Ken, Dec 3 2026: "I expected more images, even if
 * thumbnails. I thought your goal was a thumbnail photo by each location or activity."). Each row is asked for by the
 * words the day's screen asks by (pages/DayPage, the plan trip's moments), so a place is one kept place with one check
 * and a row shows the same photo on both. A row about getting somewhere (a flight, a shuttle, a train) names no place
 * and has no photo; a place whose photos the check turned down has none either: another restaurant's picture beside
 * "Dinner" would be untrue.
 */
import { useEffect, useMemo, useState } from "react";
import type { TripGuideData, GuideItem } from "./guideData";
import { ymd, sortDay, isPlanningNote } from "./guideDisplay";
import { keptPlacePhotos, lookUpPlacePhotos, PLACE_PHOTOS_KEPT, type PlaceHit } from "./placePhotos";
import { rowPhotoOrder } from "./rowPhotos";
import { isPlanTrip } from "./planTrip";
import { zoneOfDay } from "./dayZone";

const PLACE_KINDS = ["meal", "stop", "tour", "checkin", "checkout"];

export type RowAsk = { query: string; line: string; first: boolean };
export type RowPhoto = { hit: PlaceHit; n: number };

/** The words a plan trip's row is asked for by, or null for a row that names no place */
export function planRowAsk(i: GuideItem): RowAsk | null {
  if (!i.photoPlace && !PLACE_KINDS.includes(i.kind)) return null;
  const query = i.photoPlace || i.title.replace(/^(Check (in|out)) · /, "").trim();
  if (!query) return null;
  return { query, line: i.photoPlace || i.title, first: i.kind === "checkin" || i.kind === "checkout" };
}

/** A deadline about a hotel ("Free cancellation ends · Marunouchi Hotel"): that hotel's check-in row, whose photo is
 *  already kept. Any other deadline (a train to book) names no place. */
export function deadlineHotelRow(i: GuideItem, items: GuideItem[]): GuideItem | null {
  if (i.kind !== "deadline") return null;
  const name = i.title.split(" · ").slice(1).join(" · ").trim().toLowerCase();
  if (!name) return null;
  return items.find((o) => o.kind === "checkin" && o.title.replace(/^Check in · /, "").trim().toLowerCase() === name) || null;
}

/** A day's rows in the day's own order, each with its ask: what the day's screen gives rowPhotoOrder */
function dayRows(data: TripGuideData, date: string): { i: GuideItem; ask: RowAsk | null }[] {
  const tz = zoneOfDay(data.days, date, data.trip.timeZone || "Asia/Tokyo");
  return sortDay(data.items.filter((i) => ymd(i.date) === date && !["deadline", "weather", "stop", "block"].includes(i.kind) && !isPlanningNote(i)), tz)
    .map((i) => ({ i, ask: planRowAsk(i) }));
}

/**
 * The photo for each of a plan trip's rows on the given dates, and for a hotel's deadline on any date. What this phone
 * already keeps is drawn in the first frame; the rows it doesn't know yet are asked of Wander once (a place Wander has
 * looked at costs nothing to ask again). Any other kind of trip: always null.
 */
export function usePlanRowPhotos(tripId: string | null, data: TripGuideData | null, dates: (string | null | undefined)[]): ((i: GuideItem) => RowPhoto | null) & { soon: (i: GuideItem) => boolean } {
  const plan = !!data && isPlanTrip(data.trip.id);
  const dateKey = [...new Set(dates.filter((d): d is string => !!d))].sort().join(",");
  const rows = useMemo(() => {
    if (!data || !plan) return [] as { date: string; cityId: string | null; i: GuideItem; ask: RowAsk | null }[];
    // (each row with its day's city: a place Wander hasn't looked at yet is searched for near that city, as its day does)
    const cityOn = (date: string) => data.days.find((d) => ymd(d.date) === date)?.cityId ?? null;
    const out = dateKey.split(",").filter(Boolean).flatMap((date) => dayRows(data, date).map((r) => ({ date, cityId: cityOn(date), ...r })));
    // (a hotel's deadline: a row of its own "day", asked for as its check-in row is, shown as that row is: photo 0)
    for (const d of data.items) {
      const row = deadlineHotelRow(d, data.items);
      const ask = row ? planRowAsk(row) : null;
      if (row && ask) out.push({ date: `deadline:${d.id}`, cityId: cityOn(ymd(row.date)), i: d, ask: { ...ask, first: true } });
    }
    return out;
  }, [data, plan, dateKey]);
  const asked = useMemo(() => rows.filter((r) => r.ask).map((r) => ({ query: r.ask!.query, line: r.ask!.line })), [rows]);
  const askKey = asked.map((a) => `${a.query}\n${a.line}`).join("|");
  const [kept, setKept] = useState<Record<string, PlaceHit | null>>(() => keptPlacePhotos(asked));
  // (the asks whose look-up has come back, with photos or without, or was never sent for want of signal)
  const [settled, setSettled] = useState<string | null>(null);
  useEffect(() => {
    if (!asked.length) { setKept({}); return; }
    const read = () => setKept(keptPlacePhotos(asked));
    read();
    // (the phone learns of a place: Wander's opening fill, or the look-up below)
    window.addEventListener(PLACE_PHOTOS_KEPT, read);
    return () => window.removeEventListener(PLACE_PHOTOS_KEPT, read);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askKey]);
  useEffect(() => {
    if (!tripId || !asked.length) return;
    let live = true;
    const byCity = new Map<string, { query: string; line: string }[]>();
    for (const r of rows) if (r.ask) byCity.set(r.cityId || "", [...(byCity.get(r.cityId || "") || []), { query: r.ask.query, line: r.ask.line }]);
    Promise.all([...byCity].map(([city, list]) => lookUpPlacePhotos(tripId, city || null, list)))
      .then((all) => { if (live) setKept(Object.assign({}, ...all)); }).catch(() => { /* drawn without */ })
      .finally(() => { if (live) setSettled(askKey); });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, askKey]);

  const byId = useMemo(() => {
    const out = new Map<string, RowPhoto>();
    const days = new Map<string, typeof rows>();
    for (const r of rows) days.set(r.date, [...(days.get(r.date) || []), r]);
    for (const list of days.values()) {
      const hitOf = (r: (typeof rows)[number]) => (r.ask ? kept[r.ask.query] ?? null : null);
      const order = rowPhotoOrder(list.map((r) => { const hit = hitOf(r); return { key: r.i.id, place: hit && hit.photos.length ? hit.id : null, first: !!r.ask?.first, count: hit?.photos.length ?? 0 }; }));
      for (const r of list) { const hit = hitOf(r); if (hit && order[r.i.id] !== undefined) out.set(r.i.id, { hit, n: order[r.i.id] }); }
    }
    return out;
  }, [rows, kept]);
  // (a row this phone knows nothing of yet, while Wander is being asked: its photo's room is kept, so its words don't
  // re-wrap and Home doesn't move when the photo comes. Once the answer is in, a row without a photo gives the room back.)
  const soon = useMemo(() => new Set(settled === askKey ? [] : rows.filter((r) => r.ask && !(r.ask.query in kept)).map((r) => r.i.id)), [rows, kept, settled, askKey]);
  return Object.assign((i: GuideItem) => byId.get(i.id) ?? null, { soon: (i: GuideItem) => soon.has(i.id) });
}

/** The story's stops for a plan trip's day: each place of the day once, in the day's order, from the places Wander has
 *  already looked at (the story's own list of them, by their search). Nothing is looked up. */
export function planStoryStops(data: TripGuideData, date: string, known: { query: string; hit: PlaceHit | null }[]): { id: string; title: string; hit: PlaceHit }[] {
  const seen = new Set<string>();
  const out: { id: string; title: string; hit: PlaceHit }[] = [];
  for (const { i, ask } of dayRows(data, date)) {
    const hit = ask ? known.find((k) => k.query === ask.query)?.hit : null;
    if (!hit?.photos.length || seen.has(hit.id)) continue;
    seen.add(hit.id);
    // (named in the plan's own words for the place, never Google's)
    out.push({ id: i.id, title: ask!.query, hit });
  }
  return out;
}
