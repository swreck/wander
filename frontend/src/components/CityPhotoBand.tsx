import type { ReactNode } from "react";
import type { City } from "../lib/types";
import { getCityPastel, cityInTrip } from "../lib/cityColors";
import { useCityBandPhoto } from "./CityArrival";

/** The city's kept photo across the top of a Home card, with the card's own heading and the city's name on it
 *  (Nov 30 2026). It is its own component so the card that holds it gains no hook of its own: the photo's hook lives
 *  here, and the caller renders this only when the city is in the trip's countries. The band's height never changes,
 *  so nothing below it moves while the photo arrives. */
export default function CityPhotoBand({ city, cities, planTrip, name, children }: { city: City; cities: City[]; planTrip: boolean; name?: string; children: ReactNode }) {
  const photo = useCityBandPhoto(city.id, cityInTrip(city, cities, planTrip));
  return (
    <div data-card-band className="relative overflow-hidden -mx-4 -mt-4 mb-3 h-[104px] rounded-t-[11px] flex items-end" style={{ backgroundColor: getCityPastel(cities, city.id) }}>
      {photo?.src && <>
        <img src={photo.src} alt="" aria-hidden className="absolute inset-0 w-full h-full object-cover motion-safe:animate-[fadeIn_.6s_ease-out]" />
        {/* (dark enough behind the words on any photo: the small heading was lost on Hoi An's lantern rail and on
            Hanoi's bright columns at .64; the fresh look, Nov 30 2026. The middle stays light so the photo shows.) */}
        <div className="absolute inset-0" aria-hidden style={{ background: "linear-gradient(180deg, rgba(24,16,8,.3) 0%, rgba(24,16,8,.1) 30%, rgba(24,16,8,.66) 54%, rgba(24,16,8,.86) 100%)" }} />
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
        <p className="text-[22px] leading-tight font-semibold text-[#3a3128] truncate">{name || city.name}</p>
      </div>
    </div>
  );
}
