/**
 * The day's place photos, found once and shared (Dec 1 2026, Beauty 2: "play the day … seems weirdly isolated from a purely
 * text heavy user interface. integrate these two concepts" — Ken, Nov 30). The day page's rows, an opened row's photo and
 * "Play the day" all read the same checked photos from here, and one gallery walks them in the order Play would: a tap
 * on a row's photo opens it at that moment, swiping goes on to the next moment's photos, "Play the day ›" hands over to Play.
 * (Not DayPhotos.tsx: those are the travellers' own pictures of the day.)
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import PlaceGallery, { type GalleryStop } from "./PlaceGallery";
import { keptPlacePhotos, lookUpPlacePhotos, type PlaceHit } from "../lib/placePhotos";
import type { Moment } from "./PlayTheDay";

type Places = Record<string, { query: string; line: string; note?: string }>;
type DayStop = { key: string; momentIdx: number; stop: GalleryStop };

interface DayPhotosValue {
  /** the checked photos for a moment or line, by the day's places key (`line-<id>`, `doc-<date>-<n>`) */
  hitOf: (key: string) => PlaceHit | null;
  /** the same, only when the day's gallery has that moment (one place's photos are shown once, on its first line) */
  rowHit: (key: string) => PlaceHit | null;
  /** opens the day's gallery at that moment's first photo */
  open: (key: string) => void;
  /** a request, from the gallery, for Play to open on this moment (its place in the day's moments); null when none */
  playAt: number | null;
  clearPlay: () => void;
  /** Play registers that it is on the page, so the gallery offers "Play the day ›" only when it can */
  setCanPlay: (can: boolean) => void;
}

const Ctx = createContext<DayPhotosValue | null>(null);

/** The day's photos, or null outside a day page's provider */
export function useDayPhotos(): DayPhotosValue | null { return useContext(Ctx); }

export function DayPlacePhotos({ tripId, cityId, places, moments, children }: {
  tripId: string | null; cityId?: string | null; places: Places; moments: Moment[]; children: ReactNode;
}) {
  const asked = Object.values(places);
  const askKey = asked.map((x) => x.query).join("|");
  // What the phone already has is read while drawing, so a row's photo is in the day's FIRST frame and the rows never
  // move as it arrives; then the server's answer for the stops this phone doesn't know yet (as Play always found them)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const kept = useMemo(() => keptPlacePhotos(asked), [askKey]);
  const [looked, setLooked] = useState<{ askKey: string; hits: Record<string, PlaceHit | null> } | null>(null);
  useEffect(() => {
    if (!tripId || !asked.length) return;
    let live = true;
    lookUpPlacePhotos(tripId, cityId, asked).then((h) => { if (live) setLooked({ askKey, hits: h }); }).catch(() => { /* drawn without */ });
    return () => { live = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, cityId, askKey]);
  const hits = looked && looked.askKey === askKey ? looked.hits : kept;
  // (the gallery as it was when opened: photos arriving later never move a gallery someone is looking at)
  const [gallery, setGallery] = useState<{ stops: DayStop[]; at: number } | null>(null);
  const [playAt, setPlayAt] = useState<number | null>(null);
  const [canPlay, setCanPlay] = useState(false);
  const clearPlay = useCallback(() => setPlayAt(null), []);
  const close = useCallback(() => setGallery(null), []);

  const hitOf = (key: string): PlaceHit | null => (places[key] ? hits[places[key].query] ?? null : null);
  // The day's stops: the moments that have photos, in Play's order; one place once, on its first moment
  const stops: DayStop[] = [];
  const seen = new Set<string>();
  moments.forEach((m, momentIdx) => {
    const hit = hitOf(m.id);
    if (!hit || !hit.photos.length || seen.has(hit.id)) return;
    seen.add(hit.id);
    stops.push({ key: m.id, momentIdx, stop: { hit, title: m.title, time: m.time, map: m.map } });
  });
  const rowHit = (key: string) => (stops.some((s) => s.key === key) ? hitOf(key) : null);
  const open = (key: string) => {
    const at = stops.findIndex((s) => s.key === key);
    if (at >= 0) setGallery({ stops, at });
  };
  // "Play the day ›": the gallery closes FIRST and Play opens when its history step has come off (opened in the same
  // tick, the step's Back would close Play at once) — as "Play tomorrow" does
  const playFrom = (stopIdx: number) => {
    const g = gallery;
    const momentIdx = g?.stops[stopIdx]?.momentIdx;
    if (momentIdx === undefined) return;
    let done = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => { if (done) return; done = true; window.removeEventListener("popstate", go); if (timer) clearTimeout(timer); setPlayAt(momentIdx); };
    window.addEventListener("popstate", go);
    setGallery(null);
    timer = setTimeout(go, 400);
  };

  return (
    <Ctx.Provider value={{ hitOf, rowHit, open, playAt, clearPlay, setCanPlay }}>
      {children}
      {gallery && (
        <PlaceGallery hit={gallery.stops[gallery.at].stop.hit} title={gallery.stops[gallery.at].stop.title} time={gallery.stops[gallery.at].stop.time} map={gallery.stops[gallery.at].stop.map}
          stops={gallery.stops.map((s) => s.stop)} startStop={gallery.at} onClose={close} onPlay={canPlay ? playFrom : undefined} />
      )}
    </Ctx.Provider>
  );
}
