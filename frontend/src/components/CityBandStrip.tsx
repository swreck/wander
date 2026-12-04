/**
 * A city's photo band, swiped where it sits (Ken, Dec 3 2026: "City photo: should swipe whether small or full screen").
 * The city's own photo first, then one photo of each place planned there: the list its full screen has, so a tap opens
 * full screen on the photo in view, and closing it leaves the band on the photo it closed on. A place's photo is its
 * small size, the one a day's rows show, and is fetched only once a swipe has begun: a band nobody swipes asks for
 * nothing. One that won't load leaves the strip.
 *
 * The strip lies under the band's shade and words, which let a touch through to it (OVER_STRIP: a button or a link
 * among the words keeps its own tap). The sideways scroll is the strip's alone; up and down still moves the page.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import CityGallery from "./CityGallery";
import type { GalleryStop } from "./PlaceGallery";
import { cityCover } from "../lib/cityGallery";
import { placePhotoUrl, PLACE_PHOTOS_KEPT } from "../lib/placePhotos";

export type BandPhoto = { src: string | null; place: string | null; credit: string | null };

/** What a band's caption says for the photo in view: the city's own caption, or the place and its photographer */
export const bandCaption = (photo: BandPhoto, frame: GalleryStop | null): { place: string | null; credit: string | null } =>
  !frame ? { place: photo.place, credit: photo.credit }
    : { place: frame.title, credit: frame.hit.photos[0]?.credit ? `Photo: ${frame.hit.photos[0].credit} · Google` : "Google" };

/** For whatever is drawn over the strip (shade, caption, words): a touch passes through to the photos, except on a
 *  button, a link, a field, or a sheet opened from among the words */
export const OVER_STRIP = "pointer-events-none [&_button]:pointer-events-auto [&_a]:pointer-events-auto [&_input]:pointer-events-auto [&_[role=button]]:pointer-events-auto [&_[role=dialog]]:pointer-events-auto";

/** The most dots drawn: a window that moves along a long list, its end dots smaller while there is more that way */
const MOST_DOTS = 7;

export default function CityBandStrip({ city, photo, places, onFrame, dots = "bottom" }: {
  city: { id: string; name: string }; photo: BandPhoto;
  /** the places planned in this city that the phone already holds (lib/cityGallery cityGalleryStops) */
  places?: () => GalleryStop[];
  /** the place whose photo is in view, or null on the city's own photo: the band's caption follows it */
  onFrame?: (frame: GalleryStop | null) => void;
  /** where the dots sit, clear of the band's own words and caption */
  dots?: "top" | "bottom";
}) {
  const strip = useRef<HTMLDivElement>(null);
  // The list as this phone holds it when the photo arrives. A place the phone learns of after that (a first open
  // straight onto a day: the photos Wander holds arrive a moment later) joins only while the strip lies still on the
  // city's own photo and isn't full screen, so nothing changes under a moving finger. One learned of meanwhile joins
  // the next time the strip is back there.
  const [learned, setLearned] = useState(0);
  const fullOpen = useRef(false);
  const missed = useRef(false);
  const atRest = () => { const el = strip.current; return !!el && el.scrollLeft < 2 && !fullOpen.current; };
  const catchUp = () => { if (missed.current && atRest()) { missed.current = false; setLearned((n) => n + 1); } };
  const all = useMemo<GalleryStop[]>(() => { const cover = cityCover(city, photo); return cover ? [cover, ...(places?.() || [])] : []; },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [city.id, photo.src, learned]);
  useEffect(() => {
    const on = () => { if (atRest()) setLearned((n) => n + 1); else missed.current = true; };
    window.addEventListener(PLACE_PHOTOS_KEPT, on);
    return () => window.removeEventListener(PLACE_PHOTOS_KEPT, on);
  }, []);
  const [gone, setGone] = useState<Record<string, true>>({});
  const shown = useMemo(() => all.filter((s, i) => i === 0 || !gone[s.hit.id]), [all, gone]);
  const [at, setAt] = useState(0);
  const [swiped, setSwiped] = useState(false);
  // (full screen keeps the list it opened with)
  const [full, setFull] = useState<{ list: GalleryStop[]; start: number } | null>(null);
  const leftOn = useRef<string | null>(null);
  // (a photo once drawn stays drawn: swiping back never fetches it again)
  const drawn = useRef(new Set<string>());
  const pos = Math.min(at, Math.max(0, shown.length - 1));
  const frame = pos > 0 ? shown[pos] : null;
  fullOpen.current = !!full;
  // (a photo that fails behind the one in view leaves the strip a frame shorter: the strip goes to the frame the
  // photo in view now has, so it stays the photo in view. Some browsers do this themselves; going to the frame by
  // name is right either way.)
  const keep = useRef<string | null>(null);
  useLayoutEffect(() => {
    const id = keep.current;
    if (!id) return;
    keep.current = null;
    const el = strip.current, i = shown.findIndex((s) => s.hit.id === id);
    if (el && i > 0) el.scrollTo({ left: i * el.clientWidth });
  }, [shown]);
  const said = useRef(onFrame);
  said.current = onFrame;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { said.current?.(frame); }, [frame?.hit.id]);
  // A swipe that starts on a button among the band's words (the day page's large city name) never reaches the strip: the
  // button lies over it, not inside it. The band reads that swipe itself and moves one photo on or back as the finger
  // lifts. Up and down is left alone, and so is anything opened from the band (full screen, the arrival photo).
  const any = shown.length > 0;
  useEffect(() => {
    const el = strip.current, band = el?.parentElement;
    if (!el || !band) return;
    let x0 = 0, y0 = 0, on = false;
    const start = (e: TouchEvent) => {
      const t = e.target as Element | null;
      on = e.touches.length === 1 && !!t && !el.contains(t) && !t.closest?.('[role="dialog"]');
      if (on) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }
    };
    const end = (e: TouchEvent) => {
      if (!on) return;
      on = false;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) < 36 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      const w = Math.max(1, el.clientWidth), i = Math.round(el.scrollLeft / w) + (dx < 0 ? 1 : -1);
      el.scrollTo({ left: Math.max(0, i) * w, behavior: "smooth" });
    };
    band.addEventListener("touchstart", start, { passive: true });
    band.addEventListener("touchend", end, { passive: true });
    return () => { band.removeEventListener("touchstart", start); band.removeEventListener("touchend", end); };
  }, [any]);
  if (!shown.length) return null;

  const open = () => { leftOn.current = shown[pos].hit.id; setFull({ list: shown, start: pos }); };
  const close = () => {
    setFull(null);
    const el = strip.current, i = shown.findIndex((s) => s.hit.id === leftOn.current);
    if (!el || i < 0 || i === pos) { fullOpen.current = false; catchUp(); return; }
    el.scrollTo({ left: i * el.clientWidth });
    setAt(i);
  };
  const n = shown.length;
  const from = n <= MOST_DOTS ? 0 : Math.min(Math.max(0, pos - 3), n - MOST_DOTS);
  return (
    <>
      {full && <CityGallery list={full.list} start={full.start} onStop={(i) => { leftOn.current = full.list[i]?.hit.id ?? leftOn.current; }} onClose={close} />}
      {/* (for a keyboard or a screen reader: the same full screen, as a button of its own) */}
      <button type="button" className="sr-only" onClick={(e) => { e.stopPropagation(); open(); }}>See {city.name} full screen</button>
      <div ref={strip} data-band-strip className="absolute inset-0 flex overflow-x-auto overflow-y-hidden snap-x snap-mandatory overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onScroll={(e) => { const el = e.currentTarget; setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); if (!swiped && el.scrollLeft > 2) setSwiped(true); catchUp(); }}
        onClick={open}>
        {shown.map((s, i) => {
          if (i === pos || (swiped && Math.abs(i - pos) <= 1)) drawn.current.add(s.hit.id);
          return (
            <div key={s.hit.id} data-band-frame className="relative shrink-0 w-full h-full snap-center snap-always">
              {drawn.current.has(s.hit.id) && <img src={placePhotoUrl(s.hit, 0, true)} alt="" aria-hidden draggable={false}
                onError={i === 0 ? undefined : () => { if (i < pos) keep.current = shown[pos]?.hit.id ?? null; setGone((g) => ({ ...g, [s.hit.id]: true })); }}
                className={`absolute inset-0 w-full h-full object-cover${i === 0 ? " motion-safe:animate-[fadeIn_.6s_ease-out]" : ""}`} />}
            </div>
          );
        })}
      </div>
      {n > 1 && (
        <div data-band-dots aria-hidden className={`absolute left-0 right-0 z-[1] flex justify-center items-center gap-[5px] pointer-events-none ${dots === "top" ? "top-2" : "bottom-[3px]"}`}>
          {shown.slice(from, from + MOST_DOTS).map((s, k) => {
            const i = from + k, more = (k === 0 && from > 0) || (k === MOST_DOTS - 1 && from + MOST_DOTS < n);
            return <span key={s.hit.id} aria-current={i === pos ? "true" : undefined} className={`rounded-full shadow-[0_0_2px_rgba(0,0,0,.7)] ${more ? "w-[3px] h-[3px]" : "w-[5px] h-[5px]"} ${i === pos ? "bg-white" : "bg-white/55"}`} />;
          })}
        </div>
      )}
    </>
  );
}
