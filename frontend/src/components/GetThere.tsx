import { createContext, useContext } from "react";
import { directionsHref } from "../lib/directions";
import { countryHasTrain } from "../lib/guideDisplay";
import { isPlanTrip } from "../lib/planTrip";

/** The country the screen is about (the day's city's). Japan, and no country at all, get a Train button; elsewhere there is
 *  Walk and Taxi (S3 fix 6). A screen that knows its country wraps its lines in this. */
export const GetThereCountry = createContext<string | null>(null);
/** A plan trip's day that is not today: the phone is in another city, so Maps only, never "Walk from where you are" (Nov 30 2026) */
export const GetThereFar = createContext(false);

/**
 * Walk, Train or Taxi to a place, from where the phone is, in Google Maps: the same three buttons wherever a line names
 * somewhere you'd go, on Today and on Next (Ken, Oct 27: "The experience should be more consistent, and the simple ease
 * of tapping walk or taxi or train to somewhere seemed a good innovation, and the variation is just confusing" — Next's
 * card had the three, Now and every line of Today only "Maps ↗"). A day already past, or a link Wander can't route to
 * (a Michelin page), keeps a plain Maps link: nobody needs the way to yesterday's lunch.
 */
/** A place that is only words, no street address or map pin: Maps searches for the words (Batch 241 G1) */
export const wordsOnly = (q: string | null | undefined): boolean => !!q && !/\d/.test(q);
export default function GetThere({ href, name, dark = false, mapOnly = false, className = "mt-2", search }: {
  href: string | null | undefined; name: string; dark?: boolean; mapOnly?: boolean; className?: string;
  /** The words Maps will search for, when the place is only words (an added plan's café by name, a line of the plan with no
   *  address): said under the buttons as Scout's own buttons say it (Batch 241 G1, the lead: Walk and Taxi on "Coffee at
   *  Cafe Dinh" sent people toward a café the plan holds no address for, with no warning) */
  search?: string | null;
}) {
  const country = useContext(GetThereCountry);
  const far = useContext(GetThereFar);
  if (!href) return null;
  const to = directionsHref(href);
  if (!to || mapOnly || far) {
    return (
      <a href={href} target="_blank" rel="noreferrer" aria-label={`${name} in Maps`}
        className={`inline-flex items-center min-h-[44px] text-sm underline underline-offset-2 ${dark ? "text-white" : "text-[#514636]"}`}>Maps ↗</a>
    );
  }
  const ways = !isPlanTrip() || countryHasTrain(country) ? (["walk", "train", "taxi"] as const) : (["walk", "taxi"] as const);
  // (the buttons share the width: on a 320-pt phone "Taxi" wrapped alone beside a label)
  const buttons = (
    <div className={`flex gap-2 ${search ? "" : className}`} data-get-there>
      {ways.map((w) => (
        <a key={w} href={directionsHref(href, w)!} target="_blank" rel="noreferrer"
          aria-label={`${{ walk: "Walk", train: "Train", taxi: "Taxi" }[w]} to ${name}, from where you are`}
          className={`flex-1 inline-flex items-center justify-center min-h-[44px] px-2 rounded-lg text-sm ${dark ? "bg-white/15 text-white" : "bg-[#efe8dc] text-[#3a3128]"}`}>
          {{ walk: "Walk", train: "Train", taxi: "Taxi" }[w]} ↗
        </a>
      ))}
    </div>
  );
  if (!search) return buttons;
  return (
    <div className={className} data-get-there-words>
      {buttons}
      <p className={`text-[13px] mt-1 ${dark ? "text-white/80" : "text-[#8a5a1a]"}`} data-maps-search>Maps will search for “{search}”. Check it's the right place before you go.</p>
    </div>
  );
}
