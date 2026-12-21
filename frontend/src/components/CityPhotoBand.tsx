import { useEffect, useState, type ReactNode } from "react";
import type { City } from "../lib/types";
import { getCityPastel, cityInTrip } from "../lib/cityColors";
import { useCityBandPhoto, cityPhotoKept, bandPhotoNone, BAND_PHOTO_NONE } from "./CityArrival";
import CityBandStrip, { bandCaption, OVER_STRIP } from "./CityBandStrip";
import BandCaption from "./BandCaption";
import type { GalleryStop } from "./PlaceGallery";
import { START_SIMPLE } from "../lib/startSimple";

/** The city's kept photo across the top of a Home card, with the card's own heading and the city's name on it
 *  (Nov 30 2026). It is its own component so the card that holds it gains no hook of its own: the photo's hook lives
 *  here, and the caller renders this only when the city is in the trip's countries. The band's height never changes,
 *  so nothing below it moves while the photo arrives. */
/** The new Home's card band: the shade behind its words, from 26 pt down (round three: white words at 4.5 to 1 or better
 *  over a near-white sky; measured in the walk with a bright stand-in photo) */
const BAND_WORDS_SHADE = 0.62;

export default function CityPhotoBand({ city, cities, planTrip, name, children, plain, height, noName, photoOnly, className, places }: { city: City; cities: City[]; planTrip: boolean; name?: string; children?: ReactNode; plain?: boolean; height?: number; noName?: boolean; photoOnly?: boolean; className?: string;
  /** the places planned in this city that the phone already holds: a swipe on from the photo, in the band and full
   *  screen (Dec 3 2026) */
  places?: () => GalleryStop[] }) {
  const mayPhoto = cityInTrip(city, cities, planTrip);
  const photo = useCityBandPhoto(city.id, mayPhoto);
  // The photo swipes where it sits, and a tap on it opens it full screen (Ken, Dec 3 2026; components/CityBandStrip); a
  // tap on a button or link inside the band is that one's own. The caption names the photo in view.
  const [frame, setFrame] = useState<GalleryStop | null>(null);
  // (Home's new card, Batch 236 C; Ken, Dec 21 2026: "A lot of extra space": with no photo coming, the band is its words
  // with 12 pt above and 12 below, no caption row. Drawn again when Wander learns no photo is coming for this city)
  const simpleBand = START_SIMPLE && !plain && height !== undefined;
  const [, setHeard] = useState(0);
  useEffect(() => {
    if (!simpleBand) return;
    const on = (e: Event) => { if ((e as CustomEvent<{ cityId: string }>).detail?.cityId === city.id) setHeard((n) => n + 1); };
    window.addEventListener(BAND_PHOTO_NONE, on);
    return () => window.removeEventListener(BAND_PHOTO_NONE, on);
  }, [simpleBand, city.id]);
  // (`photoOnly`: a band with no words of its own, Maybes: without the photo it would be an empty coloured block, so it is
  // drawn only with it, and keeps its space from the first frame when this phone already holds the photo)
  if (photoOnly && !photo?.src && !cityPhotoKept(city.id)) return null;
  // (`plain`: a band on its own, not across the top of a card — Whole trip and Maybes, Dec 1 2026; no negative margins,
  // its own rounded corners, its own height, and `data-city-band` for the checks)
  // (`height` across a card's top, under the start-simple switch: Home's first card. Its words start 30 pt from the band's
  // top on every day, where a one-city day's words sat in the 104 pt band (Batch 232i, the fourth reader: the label stood
  // at 204 pt on a two-city day and 224 pt on a one-city day), and the band grows down for a second city's weather or a
  // Backroads line; at least `height` tall, 104, or 0 when no forecast for today is to be had (no taller than its words,
  // Batch 232b))
  const shape = plain ? `relative overflow-hidden rounded-xl flex items-end${className ? ` ${className}` : ""}`
    : START_SIMPLE && !plain && height !== undefined ? "relative overflow-hidden -mx-4 -mt-4 mb-3 rounded-t-[11px]"
    : "relative overflow-hidden -mx-4 -mt-4 mb-3 h-[104px] rounded-t-[11px] flex items-end";
  // (no signal, or the answer came back without a picture, and the phone keeps none: no photo is coming. While the answer
  // is out the band keeps its photo's height, so a photo arriving moves nothing)
  const offline = typeof navigator !== "undefined" && navigator.onLine === false;
  const bare = simpleBand && mayPhoto && !photo?.src && !cityPhotoKept(city.id) && (offline || bandPhotoNone(city.id));
  const cap = photo ? bandCaption(photo, frame) : null;
  const shownCap = photo?.src ? cap : null;
  return (
    <div data-card-band={plain ? undefined : true} data-city-band={plain ? true : undefined} className={`${shape}${photo?.src ? " cursor-pointer" : ""}`} style={{ backgroundColor: getCityPastel(cities, city.id), ...(plain ? { height: height ?? 104 } : START_SIMPLE && !plain && height !== undefined ? { paddingTop: 30, minHeight: height } : {}), ...(bare ? { paddingTop: 12, minHeight: 0 } : {}) }}>
      {photo?.src && cap && <>
        <CityBandStrip key={city.id} city={city} photo={photo} places={places} onFrame={setFrame} />
        {/* (dark enough behind the words on any photo: the small heading was lost on Hoi An's lantern rail and on
            Hanoi's bright columns at .64; the fresh look, Nov 30 2026. The middle stays light so the photo shows.) */}
        {/* (a short band with words, Whole trip's 80 px: its dates sit higher up the band, where the light middle left
            "Dec 14 – 25" crossing a bright facade, so the dark starts sooner — the fresh look, Dec 1 2026) */}
        {/* (the new Home's card band, its words from 30 pt down: dark enough from just above "TODAY · …" that every word
            reads at 4.5 to 1 or better on a near-white sky; Batch 236 round three, the lead. The top keeps the photo) */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden style={{ background: plain && !photoOnly && (height ?? 104) < 100
          ? "linear-gradient(180deg, rgba(24,16,8,.3) 0%, rgba(24,16,8,.2) 14%, rgba(24,16,8,.68) 36%, rgba(24,16,8,.86) 100%)"
          : START_SIMPLE && !plain && height !== undefined
          ? `linear-gradient(180deg, rgba(24,16,8,.18) 0, rgba(24,16,8,${BAND_WORDS_SHADE}) 26px, rgba(24,16,8,${BAND_WORDS_SHADE}) 54%, rgba(24,16,8,.86) 100%)`
          : "linear-gradient(180deg, rgba(24,16,8,.3) 0%, rgba(24,16,8,.1) 30%, rgba(24,16,8,.66) 54%, rgba(24,16,8,.86) 100%)" }} />
      </>}
      <div className={`relative w-full px-4 ${bare ? "pb-3" : "pb-2.5"} ${photo ? "[&_*]:!text-white [&_h2]:font-semibold [text-shadow:0_1px_2px_rgba(0,0,0,.8),0_0_10px_rgba(0,0,0,.55)]" : ""}${photo?.src ? ` ${OVER_STRIP}` : ""}`}>
        {children}
        {/* (the caller may say more than the city's name: "On the way to …" on the day you fly out) */}
        {!noName && (name ?? city.name) !== "" && <p className="text-[22px] leading-tight font-semibold text-[#3a3128] truncate">{name || city.name}</p>}
        {/* The photo's caption on its own row under the band's words, held from the first frame wherever a photo may come
            (Batch 232r round two: laid over the photo, it lay on "TODAY · MONDAY, DEC 21"; components/BandCaption). A long
            place name keeps its part before the first comma ("North Observation Deck, Tokyo Metropolitan Government
            Building No. 1": the second fresh look, Nov 30 2026). */}
        {mayPhoto && !bare && <BandCaption place={shownCap?.place && shownCap.place.length > 34 ? shownCap.place.split(",")[0] : shownCap?.place} credit={shownCap?.credit} />}
      </div>
    </div>
  );
}
