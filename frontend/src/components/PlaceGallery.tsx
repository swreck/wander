/**
 * More photos of one stop, full screen (Oct 15 2026; Ken: "It might be an option when you see a picture to see more
 * pictures"). Swipe across the place's photos; the stop's time, name and Maps stay pinned below; Done, the phone's Back,
 * or a swipe down closes it — only it, when it's opened from "Play the day" (tourist63). Each photo names its
 * photographer, as Google asks. Only the photo in view and its neighbours are fetched (a place's six large photos are
 * about 2 MB); one that can't load says so.
 *
 * Given `stops` (Dec 1 2026, Beauty 2: the day's photos and "Play the day" as one thing), it is the whole day's gallery:
 * every stop's photos in the order of the day, one strip, the counter over all of them, and the caption always the
 * stop of the photo in view. It opens on `startStop`'s first photo; with `onPlay` it also offers "Play the day ›".
 * Without `stops` it is the one place's gallery, as it was.
 *
 * With `tour` (Dec 3 2026: a city's photo full screen, then one photo of each place planned there) the dots count every
 * photo, since each stop has one; and only the photo in view is fetched until the first swipe, so opening it to look at
 * the city's photo, which the phone already has, asks the server for nothing.
 */
import { useEffect, useRef, useState, type SyntheticEvent } from "react";
import useBackToClose from "../hooks/useBackToClose";
import { placePhotoUrl, whyNoPhoto, type PlaceHit } from "../lib/placePhotos";
import { lockScroll } from "../lib/scrollLock";

/**
 * One photo, shown only once it has fully arrived (Dec 11 2026, Ken on his Mac: a hotel room photo showed as a thin
 * strip over black — "something is broken on a few photos… this may be indicative of a larger theme"). The server's copy
 * was whole, 1600 × 1200; the browser had painted the part that had come so far. On hotel wifi in Vietnam that is most
 * large photos. So the small copy (often already on the phone from the day's rows, and a tenth the size) shows first,
 * the large one takes its place once whole, and a quiet spinner says it's coming when neither is yet.
 */
function WholePhoto({ hit, n, onLost }: { hit: PlaceHit; n: number; onLost: () => void }) {
  const large = placePhotoUrl(hit, n);
  const small = placePhotoUrl(hit, n, true);
  const [have, setHave] = useState<{ small?: boolean; large?: boolean }>({});
  const [slow, setSlow] = useState(false);
  useEffect(() => { const t = setTimeout(() => setSlow(true), 700); return () => clearTimeout(t); }, []);
  // (decoded before it's shown, so even a whole photo never paints top-down)
  const arrived = (which: "small" | "large") => (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    (img.decode ? img.decode() : Promise.resolve()).catch(() => undefined).then(() => setHave((h) => ({ ...h, [which]: true })));
  };
  const layer = "absolute inset-0 w-full h-full object-contain transition-opacity duration-300";
  return (
    <div className="relative w-full h-full" data-whole-photo={have.large ? "large" : have.small ? "small" : "waiting"}>
      {small !== large && !have.large && <img src={small} alt="" onLoad={arrived("small")} className={`${layer} ${have.small ? "opacity-100" : "opacity-0"}`} />}
      <img src={large} alt="" onLoad={arrived("large")} onError={onLost} className={`${layer} ${have.large ? "opacity-100" : "opacity-0"}`} />
      {slow && !have.small && !have.large && (
        <span aria-hidden className="absolute left-1/2 top-1/2 -ml-4 -mt-4 w-8 h-8 rounded-full border-2 border-white/25 border-t-white/70 animate-spin" />
      )}
    </div>
  );
}

export type GalleryStop ={ hit: PlaceHit; title: string; time: string | null; map: string | null };
/** A name with its accents, capitals and punctuation taken off, to tell whether two lines say the same name */
const plainName = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() || s.toLowerCase().trim(); // (a name in kana or kanji compares as written)

export default function PlaceGallery({ hit, title, time, map, start = 0, onClose, stops, startStop = 0, startPhoto = 0, onPlay, tour = false, onStop }: {
  /** with `stops`: told the stop of the photo in view, as it changes (a city's band then rests on the same photo) */
  onStop?: (stop: number) => void;
  /** with `stops`: one run of photos, a stop each (a city's gallery): the dots count them all, and the next photo is
   *  fetched only once a swipe has begun */
  tour?: boolean;
  hit: PlaceHit; title: string; time: string | null; map: string | null; start?: number; onClose: () => void;
  /** the day's stops in order, each with its photos: this is then the day's gallery (hit, title, time and map are unused) */
  stops?: GalleryStop[]; startStop?: number;
  /** with `stops`: the photo of `startStop` it opens on (a row's own photo, Dec 2 2026) */
  startPhoto?: number;
  /** the stop of the photo in view when "Play the day ›" is tapped */
  onPlay?: (stop: number) => void;
}) {
  useBackToClose(true, onClose);
  const list: GalleryStop[] = stops ?? [{ hit, title, time, map }];
  // (every photo of every stop, in order; each frame has its own key, so a failure is that photo's alone)
  const frames = list.flatMap((s, si) => s.hit.photos.map((_, n) => ({ si, n, key: `${s.hit.id}:${n}` })));
  const startFrame = stops
    ? Math.max(0, frames.findIndex((f) => f.si === startStop && f.n === startPhoto), frames.findIndex((f) => f.si === startStop))
    : start;
  const strip = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(startFrame);
  const [swiped, setSwiped] = useState(!tour);
  const [failed, setFailed] = useState<Record<string, "gone" | "signal">>({});
  // (a photo whose first try dropped on the way is drawn once more — a fresh reviewer, Nov 16 2026: one photo of 80
  // stayed black on a connection that was up; only "needs signal" when that fails too)
  const [again, setAgain] = useState<Record<string, boolean>>({});
  const lost = (f: { si: number; n: number; key: string }) => {
    whyNoPhoto(placePhotoUrl(list[f.si].hit, f.n)).then((why) => {
      if (why !== "again") setFailed((x) => ({ ...x, [f.key]: why }));
      else if (again[f.key]) setFailed((x) => ({ ...x, [f.key]: "signal" }));
      else setAgain((a) => ({ ...a, [f.key]: true }));
    });
  };
  const downY = useRef<number | null>(null);
  useEffect(() => {
    const el = strip.current;
    if (el && startFrame) el.scrollTo({ left: startFrame * el.clientWidth });
    return lockScroll();
  }, [startFrame]);
  // (its own keys: Escape closes just it; the arrows move across its photos)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = strip.current;
      if (e.key === "Escape") onClose();
      else if (el && (e.key === "ArrowRight" || e.key === "ArrowLeft")) el.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * el.clientWidth, behavior: "smooth" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  // (a photo Wander no longer has leaves the strip — the count stays true, and with none left the gallery closes; Ken,
  // Nov 16 2026: "Anytime a photo is not available, shouldn't you remove it?". One that needs signal stays, saying so)
  const shown = frames.filter((f) => failed[f.key] !== "gone");
  const none = shown.length === 0;
  useEffect(() => { if (none) onClose(); }, [none, onClose]);
  const pos = Math.min(at, Math.max(0, shown.length - 1));
  const frame = shown[pos];
  const stop = list[frame?.si ?? 0];
  const credit = frame ? stop.hit.photos[frame.n]?.credit : undefined;
  // (the photos of the stop in view still shown: one dot each, and what a screen reader hears; Dec 2 2026, Ken: "Tapping the
  // small photo enlarges it and automatically has a user interface indicating there are more photos like dots at the bottom")
  const ofStop = tour ? shown : shown.filter((f) => f.si === (frame?.si ?? 0));
  const dotAt = Math.max(0, ofStop.indexOf(frame));
  const saidStop = useRef(onStop);
  saidStop.current = onStop;
  const inView = frame?.si ?? 0;
  useEffect(() => { saidStop.current?.(inView); }, [inView]);
  if (none) return null;
  return (
    <div role="dialog" aria-modal="true" aria-label={`Photos of ${stop.hit.name || stop.title}`} data-day-gallery={stops && !tour ? "" : undefined} data-city-gallery={tour ? "" : undefined} className="fixed inset-0 z-[310] bg-black flex flex-col"
      // (its own swipe down only: Play the day underneath doesn't hear it)
      onTouchStart={(e) => { e.stopPropagation(); downY.current = e.touches[0].clientY; }}
      onTouchEnd={(e) => { e.stopPropagation(); if (downY.current !== null && e.changedTouches[0].clientY - downY.current > 110) onClose(); downY.current = null; }}
      onClick={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-end px-4 text-white" style={{ paddingTop: "calc(env(safe-area-inset-top, 0px) + 6px)" }}>
        {/* (the dots below say where you are; a visible "4 of 11" beside them was a second signal that could disagree) */}
        <span className="sr-only" data-gallery-counter aria-live="polite">Photo {dotAt + 1} of {ofStop.length}</span>
        <button type="button" onClick={onClose} className="min-h-[44px] min-w-[64px] text-[15px] font-medium text-white">Done</button>
      </div>
      <div ref={strip} className="flex-1 flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none]"
        // (a swipe has begun once it has moved off the photo it opened on: opening on a later photo is not a swipe)
        onScroll={(e) => { const el = e.currentTarget; setAt(Math.round(el.scrollLeft / Math.max(1, el.clientWidth))); if (!swiped && Math.abs(el.scrollLeft - startFrame * el.clientWidth) > 2) setSwiped(true); }}>
        {shown.map((f, i) => (
          <div key={f.key} className="shrink-0 w-full h-full snap-center flex items-center justify-center">
            {failed[f.key] === "signal"
              ? <p className="text-sm text-white/70 px-8 text-center">This photo needs signal to show.</p>
              : (i === pos || (swiped && Math.abs(i - pos) <= 1)) && <WholePhoto key={again[f.key] ? 1 : 0} hit={list[f.si].hit} n={f.n} onLost={() => lost(f)} />}
          </div>
        ))}
      </div>
      {ofStop.length > 1 && (
        <div data-gallery-dots aria-hidden className="flex justify-center gap-1.5 py-2.5">
          {ofStop.map((f, k) => <span key={f.key} aria-current={k === dotAt ? "true" : undefined} className={`w-1.5 h-1.5 rounded-full ${k === dotAt ? "bg-white" : "bg-white/40"}`} />)}
        </div>
      )}
      <div data-gallery-caption={stops ? "" : undefined} className="px-4 pt-3 text-white bg-gradient-to-t from-black via-black/90 to-transparent" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 14px)" }}>
        {credit && <p className="text-[11px] text-white/60">Photo: {credit} · Google</p>}
        {stop.time && <p className="text-sm text-white/80 mt-1">{stop.time}</p>}
        <p className="text-lg leading-snug">{stop.title}</p>
        {/* (the name the photos were found under, only when it says something the title doesn't: "Azerai La Residence Hue"
            under "Azerai La Résidence Hué" was the same name twice, and "Old Quarter" under "Cyclo ride through the Old
            Quarter" said two of its words again; fresh looks, Dec 2 2026) */}
        {stop.hit.name && !` ${plainName(stop.title)} `.includes(` ${plainName(stop.hit.name)} `) && <p className="text-sm text-white/70">{stop.hit.name}</p>}
        {stop.map && <a href={stop.map} target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[44px] mt-1 text-[15px] text-white underline underline-offset-2">Maps ↗</a>}
        {/* (the day page's own button, under the thumb: as underlined words at the top it read as a link and sat where a
            thumb can't reach — the fresh look, Dec 1 2026) */}
        {stops && onPlay && (
          <button type="button" data-gallery-play onClick={() => onPlay(frame.si)} className="mt-3 flex items-center gap-2 min-h-[44px] px-5 rounded-full bg-white text-[#2f271f] text-[15px] font-medium">
            <span aria-hidden className="text-xs">▶</span>Step through the day
          </button>
        )}
      </div>
    </div>
  );
}
