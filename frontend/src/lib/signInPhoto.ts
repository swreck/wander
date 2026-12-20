/**
 * The photo behind the sign-in screen (Batch 232q, P1): this trip's first city's photo when the phone holds one, a plain
 * warm ground when it holds none. It was one of four photos of Japan, Mount Fuji among them, on every trip; a reader on
 * the December trip met Fuji over "Sign in with Face ID" on his first open of the Home Screen icon.
 *
 * Home notes the trip's first city (the first city its days visit, as the map numbers them) when it draws. The photo is
 * the one CityArrival kept for that city (wander:city-photo-info:<id>), so nothing is fetched to draw the sign-in screen.
 * A Home Screen icon's first open holds neither: the warm ground.
 */

const FIRST_CITY = "wander:first-city";
const infoKey = (cityId: string) => `wander:city-photo-info:${cityId}`;

/** Home: the open trip's first city */
export function noteFirstCity(cityId: string | null | undefined) {
  if (!cityId) return;
  try { if (localStorage.getItem(FIRST_CITY) !== cityId) localStorage.setItem(FIRST_CITY, cityId); } catch { /* full or off */ }
}

/** The sign-in screen: the kept photo of the last trip's first city, or null for the plain ground */
export function signInPhoto(): string | null {
  try {
    const city = localStorage.getItem(FIRST_CITY);
    if (!city) return null;
    const info = JSON.parse(localStorage.getItem(infoKey(city)) || "null") as { image?: unknown } | null;
    return typeof info?.image === "string" && info.image.startsWith("/api/city-photo/") ? info.image : null;
  } catch { return null; }
}
