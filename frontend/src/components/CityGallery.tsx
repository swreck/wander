/**
 * A city's photo, full screen, with the places planned there one swipe on (Ken, Dec 3 2026: "tap on it to make it go
 * full screen again with a button to go back"). Opened from a city's photo band: Home, a day's top, the whole trip,
 * Maybes, the trip's story. The list is the one it opened with: a photo arriving later never moves it.
 */
import { useState } from "react";
import { createPortal } from "react-dom";
import PlaceGallery, { type GalleryStop } from "./PlaceGallery";
import { cityCover } from "../lib/cityGallery";

export default function CityGallery({ city, photo, places, onClose }: {
  city: { id: string; name: string }; photo: { src: string | null; place: string | null; credit: string | null };
  /** the places planned in the city that this phone already holds (lib/cityGallery cityGalleryStops) */
  places?: () => GalleryStop[]; onClose: () => void;
}) {
  const [stops] = useState<GalleryStop[]>(() => { const cover = cityCover(city, photo); return cover ? [cover, ...(places?.() || [])] : []; });
  if (!stops.length) return null;
  // (on the page itself, never inside the band: a band clips what it holds)
  return createPortal(<PlaceGallery tour stops={stops} hit={stops[0].hit} title={stops[0].title} time={null} map={null} onClose={onClose} />, document.body);
}

/** Whether a tap landed on something with its own job: a button or link inside the band, a sheet or photo opened from
 *  it (the arrival photo, which a tap puts away), or anything drawn elsewhere on the page. The band then leaves it alone. */
export const tapHasItsOwnJob = (e: { target: EventTarget | null; currentTarget: EventTarget | null }) => {
  const at = e.target as Element | null, band = e.currentTarget as Element | null;
  if (!at?.closest || !band?.contains(at)) return true;
  const hit = at.closest("button, a, input, [role='button'], [role='dialog']");
  return !!hit && hit !== band;
};
