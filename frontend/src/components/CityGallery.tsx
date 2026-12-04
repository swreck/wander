/**
 * A city's photo, full screen, with the places planned there one swipe on (Ken, Dec 3 2026: "tap on it to make it go
 * full screen again with a button to go back"). Opened from a city's photo band (components/CityBandStrip): Home, a
 * day's top, the whole trip, Maybes, the trip's story. The list is the band's own, as it was when this opened: a photo
 * arriving later never moves it. It opens on the photo the band had in view, and says which one it is closed on.
 */
import { useState } from "react";
import { createPortal } from "react-dom";
import PlaceGallery, { type GalleryStop } from "./PlaceGallery";

export default function CityGallery({ list, start = 0, onStop, onClose }: {
  /** the city's own photo first, then the places planned there that this phone already holds */
  list: GalleryStop[];
  /** the photo it opens on */
  start?: number;
  /** the photo in view, as its place in `list` */
  onStop?: (stop: number) => void;
  onClose: () => void;
}) {
  const [stops] = useState<GalleryStop[]>(list);
  if (!stops.length) return null;
  // (on the page itself, never inside the band: a band clips what it holds)
  return createPortal(<PlaceGallery tour stops={stops} startStop={start} onStop={onStop} hit={stops[0].hit} title={stops[0].title} time={null} map={null} onClose={onClose} />, document.body);
}
