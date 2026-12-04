import { useState, type ReactNode } from "react";
import type { City } from "../lib/types";
import { getCityPastel, cityInTrip } from "../lib/cityColors";
import { useCityBandPhoto, cityPhotoKept } from "./CityArrival";
import CityGallery, { tapHasItsOwnJob } from "./CityGallery";
import type { GalleryStop } from "./PlaceGallery";

/** The city's kept photo across the top of a Home card, with the card's own heading and the city's name on it
 *  (Nov 30 2026). It is its own component so the card that holds it gains no hook of its own: the photo's hook lives
 *  here, and the caller renders this only when the city is in the trip's countries. The band's height never changes,
 *  so nothing below it moves while the photo arrives. */
export default function CityPhotoBand({ city, cities, planTrip, name, children, plain, height, noName, photoOnly, className, places }: { city: City; cities: City[]; planTrip: boolean; name?: string; children?: ReactNode; plain?: boolean; height?: number; noName?: boolean; photoOnly?: boolean; className?: string;
  /** the places planned in this city that the phone already holds: a swipe on from the photo, full screen (Dec 3 2026) */
  places?: () => GalleryStop[] }) {
  const photo = useCityBandPhoto(city.id, cityInTrip(city, cities, planTrip));
  // A tap on the photo opens it full screen (Ken, Dec 3 2026); a tap on a button or link inside the band is that one's own
  const [full, setFull] = useState(false);
  // (`photoOnly`: a band with no words of its own, Maybes: without the photo it would be an empty coloured block, so it is
  // drawn only with it, and keeps its space from the first frame when this phone already holds the photo)
  if (photoOnly && !photo?.src && !cityPhotoKept(city.id)) return null;
  // (`plain`: a band on its own, not across the top of a card — Whole trip and Maybes, Dec 1 2026; no negative margins,
  // its own rounded corners, its own height, and `data-city-band` for the checks)
  const shape = plain ? `relative overflow-hidden rounded-xl flex items-end${className ? ` ${className}` : ""}` : "relative overflow-hidden -mx-4 -mt-4 mb-3 h-[104px] rounded-t-[11px] flex items-end";
  return (
    <div data-card-band={plain ? undefined : true} data-city-band={plain ? true : undefined} className={`${shape}${photo?.src ? " cursor-pointer" : ""}`} style={{ backgroundColor: getCityPastel(cities, city.id), ...(plain ? { height: height ?? 104 } : {}) }}
      onClick={photo?.src ? (e) => { if (!tapHasItsOwnJob(e)) setFull(true); } : undefined}>
      {full && photo?.src && <CityGallery city={city} photo={photo} places={places} onClose={() => setFull(false)} />}
      {photo?.src && <>
        {/* (for a keyboard or a screen reader: the same full screen, as a button of its own) */}
        <button type="button" className="sr-only" onClick={(e) => { e.stopPropagation(); setFull(true); }}>See {city.name} full screen</button>
        <img src={photo.src} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover motion-safe:animate-[fadeIn_.6s_ease-out]" />
        {/* (dark enough behind the words on any photo: the small heading was lost on Hoi An's lantern rail and on
            Hanoi's bright columns at .64; the fresh look, Nov 30 2026. The middle stays light so the photo shows.) */}
        {/* (a short band with words, Whole trip's 80 px: its dates sit higher up the band, where the light middle left
            "Dec 14 – 25" crossing a bright facade, so the dark starts sooner — the fresh look, Dec 1 2026) */}
        <div className="absolute inset-0" aria-hidden style={{ background: plain && !photoOnly && (height ?? 104) < 100
          ? "linear-gradient(180deg, rgba(24,16,8,.3) 0%, rgba(24,16,8,.2) 14%, rgba(24,16,8,.68) 36%, rgba(24,16,8,.86) 100%)"
          : "linear-gradient(180deg, rgba(24,16,8,.3) 0%, rgba(24,16,8,.1) 30%, rgba(24,16,8,.66) 54%, rgba(24,16,8,.86) 100%)" }} />
        {(photo.place || photo.credit) && (
          // (the same one-line caption as the day page's band, at the top right so the heading keeps the bottom left)
          // (on its own dark tab: white words alone were lost on pale sky, haze and a sunlit roof; and a long place
          // name keeps its part before the first comma, so "North Observation Deck, Tokyo Metropolitan Government
          // Building No. 1" isn't cut off mid-word — the second fresh look, Nov 30 2026)
          <p data-band-caption className="absolute right-2 top-2 text-[10px] leading-[14px] text-white bg-[rgba(24,16,8,.72)] rounded-full px-2 py-0.5 max-w-[80%] flex justify-end whitespace-nowrap">
            {photo.place && <span className="min-w-0 truncate">{photo.place.length > 34 ? photo.place.split(",")[0] : photo.place}{photo.credit ? " ·" : ""}</span>}
            {photo.credit && <span className={`shrink-0 max-w-[160%] truncate${photo.place ? " pl-[0.3em]" : ""}`}>{photo.credit}</span>}
          </p>
        )}
      </>}
      <div className={`relative w-full px-4 pb-2.5 ${photo ? "[&_*]:!text-white [&_h2]:font-semibold [text-shadow:0_1px_2px_rgba(0,0,0,.8),0_0_10px_rgba(0,0,0,.55)]" : ""}`}>
        {children}
        {/* (the caller may say more than the city's name: "On the way to …" on the day you fly out) */}
        {!noName && (name ?? city.name) !== "" && <p className="text-[22px] leading-tight font-semibold text-[#3a3128] truncate">{name || city.name}</p>}
      </div>
    </div>
  );
}
