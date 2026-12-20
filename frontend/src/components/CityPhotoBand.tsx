import { useState, type ReactNode } from "react";
import type { City } from "../lib/types";
import { getCityPastel, cityInTrip } from "../lib/cityColors";
import { useCityBandPhoto, cityPhotoKept } from "./CityArrival";
import CityBandStrip, { bandCaption, OVER_STRIP } from "./CityBandStrip";
import type { GalleryStop } from "./PlaceGallery";
import { START_SIMPLE } from "../lib/startSimple";

/** The city's kept photo across the top of a Home card, with the card's own heading and the city's name on it
 *  (Nov 30 2026). It is its own component so the card that holds it gains no hook of its own: the photo's hook lives
 *  here, and the caller renders this only when the city is in the trip's countries. The band's height never changes,
 *  so nothing below it moves while the photo arrives. */
export default function CityPhotoBand({ city, cities, planTrip, name, children, plain, height, noName, photoOnly, className, places }: { city: City; cities: City[]; planTrip: boolean; name?: string; children?: ReactNode; plain?: boolean; height?: number; noName?: boolean; photoOnly?: boolean; className?: string;
  /** the places planned in this city that the phone already holds: a swipe on from the photo, in the band and full
   *  screen (Dec 3 2026) */
  places?: () => GalleryStop[] }) {
  const photo = useCityBandPhoto(city.id, cityInTrip(city, cities, planTrip));
  // The photo swipes where it sits, and a tap on it opens it full screen (Ken, Dec 3 2026; components/CityBandStrip); a
  // tap on a button or link inside the band is that one's own. The caption names the photo in view.
  const [frame, setFrame] = useState<GalleryStop | null>(null);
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
  const cap = photo ? bandCaption(photo, frame) : null;
  return (
    <div data-card-band={plain ? undefined : true} data-city-band={plain ? true : undefined} className={`${shape}${photo?.src ? " cursor-pointer" : ""}`} style={{ backgroundColor: getCityPastel(cities, city.id), ...(plain ? { height: height ?? 104 } : START_SIMPLE && !plain && height !== undefined ? { paddingTop: 30, minHeight: height } : {}) }}>
      {photo?.src && cap && <>
        <CityBandStrip key={city.id} city={city} photo={photo} places={places} onFrame={setFrame} />
        {/* (dark enough behind the words on any photo: the small heading was lost on Hoi An's lantern rail and on
            Hanoi's bright columns at .64; the fresh look, Nov 30 2026. The middle stays light so the photo shows.) */}
        {/* (a short band with words, Whole trip's 80 px: its dates sit higher up the band, where the light middle left
            "Dec 14 – 25" crossing a bright facade, so the dark starts sooner — the fresh look, Dec 1 2026) */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden style={{ background: plain && !photoOnly && (height ?? 104) < 100
          ? "linear-gradient(180deg, rgba(24,16,8,.3) 0%, rgba(24,16,8,.2) 14%, rgba(24,16,8,.68) 36%, rgba(24,16,8,.86) 100%)"
          : "linear-gradient(180deg, rgba(24,16,8,.3) 0%, rgba(24,16,8,.1) 30%, rgba(24,16,8,.66) 54%, rgba(24,16,8,.86) 100%)" }} />
        {(cap.place || cap.credit) && (
          // (the same one-line caption as the day page's band, at the top right so the heading keeps the bottom left)
          // (on its own dark tab: white words alone were lost on pale sky, haze and a sunlit roof; and a long place
          // name keeps its part before the first comma, so "North Observation Deck, Tokyo Metropolitan Government
          // Building No. 1" isn't cut off mid-word — the second fresh look, Nov 30 2026)
          <p data-band-caption className="absolute right-2 top-2 text-[10px] leading-[14px] text-white bg-[rgba(24,16,8,.72)] rounded-full px-2 py-0.5 max-w-[80%] flex justify-end whitespace-nowrap pointer-events-none">
            {cap.place && <span className="min-w-0 truncate">{cap.place.length > 34 ? cap.place.split(",")[0] : cap.place}{cap.credit ? "\u00a0·" : ""}</span>}
            {cap.credit && <span className={`shrink-0 max-w-[160%] truncate${cap.place ? " pl-[0.3em]" : ""}`}>{cap.credit}</span>}
          </p>
        )}
      </>}
      <div className={`relative w-full px-4 pb-2.5 ${photo ? "[&_*]:!text-white [&_h2]:font-semibold [text-shadow:0_1px_2px_rgba(0,0,0,.8),0_0_10px_rgba(0,0,0,.55)]" : ""}${photo?.src ? ` ${OVER_STRIP}` : ""}`}>
        {children}
        {/* (the caller may say more than the city's name: "On the way to …" on the day you fly out) */}
        {!noName && (name ?? city.name) !== "" && <p className="text-[22px] leading-tight font-semibold text-[#3a3128] truncate">{name || city.name}</p>}
      </div>
    </div>
  );
}
