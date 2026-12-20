/**
 * places_near_hotel (Batch 234i, Dec 20 2026): real places of a kind near a hotel in the plan, from the same Google place
 * search places_near_me uses (guide/nearby.ts placesNear), measured from the hotel's own point.
 *
 * Why: asked at 1 PM what was near her hotel, Scout built "where" from one web search's snippets, and two rules about
 * streets (234e, 234h) moved the fault each time: the last check gave a chocolate shop "on your own street" that is on
 * another street. No wording makes a snippet true. Google's place search gives real places with how far and which way
 * from a point; this gives it the hotel's.
 *
 * The hotel: tonight's for the person asking, by the plan (the stay RIGHT NOW gives them: planNightsOf), or one in the
 * plan they named. Its point: the plan's own when the stay holds one; else Google's for its name and address, found
 * once and kept while the server runs (packingWeather hotelPoint, one call per hotel; no schema change). The phone's
 * position is never read here: only the hotel's point goes to Google, and the hotel's address already goes to Maps.
 */
import prisma from "./db.js";
import { planNightsOf, stayWords } from "./planTrip.js";
import { placesNear, type NearPlace } from "./guide/nearby.js";
import { hotelPoint, stayLookup } from "./packingWeather.js";

/** Who is asking, as RIGHT NOW reads them (routes/chat.ts: the same person, own days and date planAskerLine gets) */
export interface HotelAsker { person: string; own: { from: string | null; to: string | null }; today: string | null }

type Stay = { name: string; address: string | null; latitude: number | null; longitude: number | null; tentative: boolean; forWhom: string | null;
  checkInDate: Date | null; checkOutDate: Date | null; city: { name: string; latitude: number | null; longitude: number | null; country: string | null } };

/** What Scout is told when the tool can't measure: say so, then 234h's rule (web_search, names only) */
const FALL_BACK = "Say in a few words that Wander couldn't measure from the hotel just now, then answer by the \"Near the hotel\" rule's fallback: web_search, each place by its name and what it is, no street.";

const plain = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** The hotel to measure from: one they named (any stay in the plan), or tonight's for the asker */
export async function hotelToMeasureFrom(tripId: string, asker: HotelAsker, named?: string | null): Promise<{ stay: Stay } | { error: string }> {
  const stays: Stay[] = await prisma.accommodation.findMany({ where: { tripId },
    select: { name: true, address: true, latitude: true, longitude: true, tentative: true, forWhom: true, checkInDate: true, checkOutDate: true,
      city: { select: { name: true, latitude: true, longitude: true, country: true } } },
    orderBy: { checkInDate: "asc" } });
  const want = plain(named || "");
  if (want) {
    const exact = stays.find((s) => plain(s.name) === want);
    const near = exact ?? stays.find((s) => plain(s.name).includes(want) || want.includes(plain(s.name)));
    if (near) return { stay: near };
    return { error: `The plan has no hotel called "${named}". Ask which of the plan's hotels they mean (WHERE EVERYONE SLEEPS), or leave hotel out for tonight's.` };
  }
  const me = asker.person.trim().split(/\s+/)[0]?.toLowerCase();
  const today = asker.today && /^\d{4}-\d{2}-\d{2}$/.test(asker.today) ? asker.today : null;
  if (!me || !today) return { error: `Wander can't tell which hotel is tonight's. Ask which hotel they mean, then call again with hotel. ${FALL_BACK}` };
  // (days the wrong way round are no days, as in planAskerLine)
  const own = asker.own.from && asker.own.to && asker.own.from > asker.own.to ? { from: null, to: null } : asker.own;
  const mineDay = (k: string) => (!own.from || k >= own.from) && (!own.to || k <= own.to);
  const tonight = planNightsOf(stays, me, mineDay).get(today) ?? [];
  const names = [...new Set(tonight.map((s) => s.name))];
  if (!names.length) return { error: "The plan has no hotel for them tonight (RIGHT NOW says so). Say that, and ask which hotel they mean; call again with hotel." };
  if (names.length > 1) return { error: `The plan has more than one hotel for them tonight (${names.join(" and ")}). Ask which they mean, then call again with hotel.` };
  return { stay: tonight[0] };
}

/** The hotel's point: the plan's own, else Google's for its name and address (once per hotel) */
export async function hotelPointOf(s: Stay): Promise<{ lat: number; lng: number } | null> {
  if (s.latitude != null && s.longitude != null) return { lat: s.latitude, lng: s.longitude };
  return hotelPoint(s.address?.trim() ? `${s.name.trim()}, ${s.address.trim()}` : stayLookup(s));
}

/** The tool's answer to Scout. `found`: told each place returned, so directions to one go to Google's own point. */
export async function placesNearHotel(tripId: string, asker: HotelAsker, input: { kind?: unknown; hotel?: unknown }, found?: (p: NearPlace) => void): Promise<Record<string, unknown>> {
  const kind = String(input.kind ?? "").trim();
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!kind) return { error: "What kind of place? e.g. 'things to see', 'coffee'." };
  if (!key) return { error: `Place search isn't available right now. ${FALL_BACK}` };
  const h = await hotelToMeasureFrom(tripId, asker, typeof input.hotel === "string" ? input.hotel : null);
  if ("error" in h) return h;
  const hotel = stayWords(h.stay);
  const at = await hotelPointOf(h.stay);
  if (!at) return { error: `Google gave no point for ${h.stay.name}. ${FALL_BACK}` };
  const near = await placesNear(at, kind, key);
  if (!near) return { error: `Google didn't answer just now. ${FALL_BACK}` };
  if (!near.length) return { hotel, found: [], say: `Google shows no ${kind} near ${h.stay.name}. Say so; another kind may be asked.` };
  for (const p of near) found?.(p);
  return {
    hotel,
    found: near.map((p) => ({ name: p.name, howFar: p.words.replace(/ — /g, ", "), way: `${p.way} of the hotel`, openNow: p.open, rating: p.rating, ratings: p.ratings })),
    say: "Name two or three places in the whole answer, counting every call, each with howFar and way in the words given (from the hotel, straight lines: say \"about\"), said as from Google, not the plan. No street for any place, the hotel's own included. web_search may add what one of them is, in one clause, never where it is.",
  };
}
