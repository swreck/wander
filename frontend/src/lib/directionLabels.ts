/** A direction button's words under Scout's answer (Batch 232r PART TWO). Each is named for what it opens ("Walking
 *  directions in Maps"; chat.ts DIRECTIONS_BUTTON). One answer can hold up to three, and they can go to different
 *  places: then each names its place ("Walking directions to Cong Caphe"), or a person can't tell which goes where and
 *  a wrong tap sends them to the wrong place (the lead's ruling, from reading the diff). The phone adds " ↗". */
export type DirectionRoute = { label: string; google: string; place?: string };

/** Where Maps is sent: the Google link's destination (a name Maps searches, an address, or a point) */
function destinationOf(google: string): string {
  try { return new URL(google).searchParams.get("destination") || google; } catch { return google; }
}
const POINT = /^-?\d+(\.\d+)?,\s*-?\d+(\.\d+)?$/;
const named = (r: DirectionRoute, place: string) => r.label.replace(/ in Maps$/, ` to ${place}`);

export function directionLabels(routes: DirectionRoute[]): string[] {
  // one place (one destination in Maps, however Scout said it): the labels as built
  if (new Set(routes.map((r) => destinationOf(r.google))).size < 2) return routes.map((r) => r.label);
  // (an answer kept before the buttons carried a place already reads "Walk to …": as it was kept)
  const first = routes.map((r) => (r.place && / in Maps$/.test(r.label) ? named(r, r.place) : r.label));
  // one name for two places Maps will search ("Glitch Coffee" in Meieki and in Ginza): the fuller words Maps is given
  return first.map((l, k) => {
    if (first.filter((m) => m === l).length < 2 || !routes[k].place) return l;
    const d = destinationOf(routes[k].google).replace(/, Japan$/, "");
    return POINT.test(d) ? l : named(routes[k], d);
  });
}

/** Is "Maps will search for …" said under this button? Under the last of buttons that search for the same words, once
 *  (Batch 241 round three, the lead: walking and driving to "Train Street, Hanoi" each carried the same caption). */
export function searchSaidHere(routes: { search?: string | null }[], k: number): boolean {
  const s = routes[k]?.search;
  return !!s && routes[k + 1]?.search !== s;
}
