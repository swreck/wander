/**
 * The borders a person crosses on a trip, and which one is near now (Ken, Dec 12 2026: "can we somehow link to the
 * immigration documents in a way that can actually be used at immigration?"; then, on his yes: "think through the actual
 * experience and use case of the person arriving and the timing of needing certain documents").
 *
 * A border is a landing in another country than the last: from the person's own flights, by each one's "Lands at …"
 * words (or, for a flight held as its landing row alone, that row's own time), a change of planes (another of their
 * flights leaving the same airport within 12 hours) crossing none; and where
 * Wander holds no flight (Backroads' evening flight to Siem Reap), the first day the trip's days are in another country.
 *
 * When: from three days before, a line on Home to keep the papers while there's signal ("soon"); from two hours before
 * the landing until three hours after it, the papers at the top ("landing"). With no time known, the landing is from
 * noon that day to 3 AM the next, on that country's clock.
 */
import type { GuideItem, Stay } from "./guideData";
import { isFor, isLanding, scheduledLandingAt, flightRoute, zonedMoment, ymd, countryOfCity, stayPhone, operatedBy, landedAt, landingService, landingHasTakeOff } from "./guideDisplay";
import { myDays } from "./planScreens";
import { followingNow } from "./following";

export interface Border {
  /** "Vietnam" */
  country: string;
  /** "Hanoi Noi Bai (HAN)" — null when Wander has no flight for it */
  airport: string | null;
  /** when the flight lands by its schedule; null when no time is known */
  lands: Date | null;
  /** that country's clock */
  zone: string;
  /** the landing's date on that clock, YYYY-MM-DD */
  date: string;
  /** the flight they land on ("DL 7807", null when its line has no number) and where it comes from */
  /** …and who flew it, with their own number for it, when another airline did ("Korean Air", "KE 447"; Batch 199) */
  flight?: { number: string | null; from: string; operated?: { by: string; number: string | null } | null } | null;
  /** when they leave the country again, by the plan: the day; the flight and where it goes when Wander holds it, or the
   *  next country when it holds no flight. Absent when the plan doesn't say. */
  leaves?: { date: string; flight?: string | null; to?: string | null; country?: string | null } | null;
}

const ZONE_COUNTRY: Record<string, string> = {
  "Asia/Ho_Chi_Minh": "Vietnam", "Asia/Saigon": "Vietnam", "Asia/Phnom_Penh": "Cambodia", "Asia/Tokyo": "Japan",
  "Asia/Seoul": "South Korea", "Asia/Bangkok": "Thailand", "Asia/Singapore": "Singapore", "Asia/Hong_Kong": "Hong Kong",
  "Asia/Taipei": "Taiwan", "Asia/Vientiane": "Laos", "Asia/Kuala_Lumpur": "Malaysia", "Asia/Manila": "Philippines",
};
/** The country a clock's zone is in, or null (Batch 232r: Convert and Phrases before the plan is on the phone) */
export const countryOfZone = (zone: string | null | undefined): string | null => (zone ? ZONE_COUNTRY[zone] ?? null : null);
const COUNTRY_ZONE: Record<string, string> = Object.fromEntries(Object.entries(ZONE_COUNTRY).filter(([z]) => z !== "Asia/Saigon").map(([z, c]) => [c.toLowerCase(), z]));
const same = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && a.toLowerCase().replace(/[^a-z]/g, "") === b.toLowerCase().replace(/[^a-z]/g, "");
const HOME = "home";
const H = 3600_000;

/** The date on a zone's clock */
const dateOn = (zone: string, at: Date) => at.toLocaleDateString("en-CA", { timeZone: zone });
const noTerminal = (s: string) => s.replace(/,\s*Terminal\s*\w+\s*$/i, "").trim().toLowerCase();

type TripLike = { stays?: Stay[]; items: GuideItem[]; days: { date: string; cityId?: string | null }[]; trip: { cities?: { id: string; country?: string | null }[] };
  /** the reader's own days on the trip, as the server says them (`me` is always the reader) */
  status?: { mine?: { from?: string | null; to?: string | null } | null } | null };

/** The borders a papers screen is drawn for: none for someone following the trip from home (Batch 243 round four, the
 *  second reader: two people at home read "Papers for immigration in Cambodia · You arrive in Cambodia on Wed, Dec 30").
 *  Their screens are drawn as the person they follow (AuthContext viewerOf), so `me` names a traveler and the plan's
 *  lines are "for" them; the sign-in's "follows" is what says they go nowhere (lib/following). The day page already kept
 *  its card from them. */
export function papersBorders(data: TripLike, me: string | null | undefined, tripZone: string, following: boolean = followingNow()): Border[] {
  return following ? [] : bordersFor(data, me, tripZone);
}

/** The borders this person crosses, in order */
export function bordersFor(data: TripLike, me: string | null | undefined, tripZone: string): Border[] {
  const numberOf = (f: GuideItem) => { const parts = f.title.split(" · "); return parts.length > 1 ? parts[0].trim() : null; };
  // (a line with no flight number before its route: "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)")
  const routeOf = (f: GuideItem) => { const bare = f.title.split(" → "); return flightRoute(f) || (bare.length === 2 ? { from: bare[0].trim(), to: bare[1].trim() } : null); };
  type Leg = { f: GuideItem; l: { at: Date; zone: string }; leaves: Date | null; route: { from: string; to: string } | null; to: string | null; number: string | null };
  const takeOffs = data.items.filter((f) => f.kind === "flight" && !isLanding(f) && isFor(f, me));
  const fromTakeOffs: Leg[] = takeOffs
    .filter((f) => !!f.date && !!f.time)
    .map((f) => {
      const date = ymd(f.date);
      const l = scheduledLandingAt(f.detail, date.slice(0, 4), date);
      const leaves = zonedMoment(date, Number(f.time!.slice(0, 2)) * 60 + Number(f.time!.slice(3, 5)), f.timeZone || tripZone);
      const route = routeOf(f);
      return l ? { f, l, leaves, route, to: route ? route.to : null, number: numberOf(f) } : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  // A flight held as its landing row alone, with no take-off row (Batch 215c, Dec 19 2026: the plan holds a leg with a
  // landing time and no take-off time as one row at its landing; that traveler had no Vietnam papers card). It lands at
  // the row's own date, time and clock; it comes from its "From …" words; it has no take-off moment. A landing row with
  // no time is left out, as a take-off row with no time is. A person who also has the take-off row crosses once, by it.
  // (its take-off row: one rule, lib/guideDisplay landingHasTakeOff, shared with firstFlightFromAfar; Batch 215d)
  const fromLandings: Leg[] = data.items
    .filter((f) => isLanding(f) && !!f.date && /^\d{1,2}:\d{2}$/.test(f.time || "") && isFor(f, me) && !landingHasTakeOff(f, takeOffs))
    .map((f) => {
      const zone = f.timeZone || tripZone;
      const at = zonedMoment(ymd(f.date), Number(f.time!.split(":")[0]) * 60 + Number(f.time!.split(":")[1]), zone);
      const to = landedAt(f).trim();
      const from = ((f.detail || "").match(/^From (.+)$/m)?.[1] || "").trim();
      return { f, l: { at, zone }, leaves: null, route: from ? { from, to } : null, to, number: landingService(f.title) || null };
    });
  const mine = [...fromTakeOffs, ...fromLandings].sort((a, b) => a.l.at.getTime() - b.l.at.getTime());
  const out: Border[] = [];
  // (which flight made each border, and the flights that land back home: for the day they leave a country)
  const madeBy = new Map<Border, Leg>();
  const homeward: Leg[] = [];
  /** The first leg of the journey a flight ends: back through each change of planes (PG908 to Bangkok, before JL034).
   *  A leg with no take-off moment (a landing row alone) is as far back as it can go. */
  const firstLeg = (x: Leg) => {
    let cur = x;
    for (let k = 0; k < 5; k++) {
      const leaves = cur.leaves;
      if (!leaves) break;
      const from = cur.route ? noTerminal(cur.route.from) : null;
      const before = from ? mine.find((y) => y !== cur && y.route && noTerminal(y.route.to) === from && leaves > y.l.at && leaves.getTime() - y.l.at.getTime() <= 12 * H) : undefined;
      if (!before) break;
      cur = before;
    }
    return cur;
  };
  let was = HOME;
  for (const x of mine) {
    const country = x.l.zone.startsWith("America/") || x.l.zone.startsWith("Pacific/") ? HOME : ZONE_COUNTRY[x.l.zone];
    if (!country) continue;
    // (a change of planes: one of their flights leaves the airport it lands at within 12 hours — Seoul on the way to Hanoi.
    // A landing row alone has no take-off moment: it is the onward flight only when it lands within 12 hours, so it
    // certainly left within them)
    const to = x.to ? noTerminal(x.to) : null;
    const onward = to && mine.some((y) => y !== x && y.route && noTerminal(y.route.from) === to
      && (y.leaves ? y.leaves > x.l.at && y.leaves.getTime() - x.l.at.getTime() <= 12 * H : y.l.at > x.l.at && y.l.at.getTime() - x.l.at.getTime() <= 12 * H));
    if (onward) continue;
    if (country === HOME) homeward.push(x);
    if (country !== HOME && !same(country, was)) {
      const b: Border = { country, airport: x.to ? x.to.replace(/,\s*Terminal\s*\w+\s*$/i, "") : null, lands: x.l.at, zone: x.l.zone, date: dateOn(x.l.zone, x.l.at),
        flight: x.route ? { number: x.number, from: x.route.from.replace(/,\s*Terminal\s*\w+\s*$/i, ""), operated: operatedBy(x.f.detail) } : null };
      out.push(b);
      madeBy.set(b, x);
    }
    was = country;
  }
  // Where no flight of theirs says so: the first day in another country (a day's country is its city's)
  // (only their own days: someone who joins on Dec 25 and goes home from Cambodia has no border on Dec 14 and none in
  // Japan. Two people going only to Vietnam and Cambodia were offered a backup of their papers for "Cambodia and Japan",
  // and never Vietnam's; Batch 212, Dec 17 2026)
  const every = [...data.days].map((d) => ({ date: ymd(d.date), country: countryOfCity(data.trip.cities, d.cityId) })).sort((a, b) => a.date.localeCompare(b.date));
  const own = every.length && data.status?.mine ? myDays(data.status.mine, every[0].date, every[every.length - 1].date) : null;
  const days = own ? every.filter((d) => d.date >= own.first && d.date <= own.last) : every;
  const near = (c: string, date: string) => out.some((b) => same(b.country, c) && Math.abs(Date.parse(b.date) - Date.parse(date)) <= 24 * H);
  days.forEach((d, i) => {
    if (!d.country) return;
    const before = i > 0 ? days[i - 1].country : null;
    // (the first day counts only for someone with no flight in Wander at all)
    if (i === 0 ? mine.length > 0 : !before || same(before, d.country)) return;
    if (near(d.country, d.date)) return;
    out.push({ country: d.country, airport: null, lands: null, zone: COUNTRY_ZONE[d.country.toLowerCase()] || tripZone, date: d.date });
  });
  out.sort((a, b) => a.date.localeCompare(b.date) || (a.lands?.getTime() ?? 0) - (b.lands?.getTime() ?? 0));
  // The day they leave each country: the first leg of the journey to the next one, or home; with no flight for the next
  // one, its first day. Only a leg that leaves from this country counts (its own clock says so); otherwise left unsaid.
  out.forEach((b, i) => {
    const next = out[i + 1];
    const onFlight = (x: Leg | undefined) => {
      if (!x) return null;
      const first = firstLeg(x);
      // (a journey that starts with a landing row alone: no take-off moment, so the day they leave is left unsaid)
      if (!first.leaves) return null;
      const date = ymd(first.f.date);
      if (!same(ZONE_COUNTRY[first.f.timeZone || ""], b.country) || date < b.date) return null;
      return { date, flight: numberOf(first.f), to: first.route ? first.route.to.replace(/,\s*Terminal\s*\w+\s*$/i, "") : null };
    };
    if (next) {
      const x = madeBy.get(next);
      b.leaves = x ? onFlight(x) : next.date >= b.date ? { date: next.date, country: next.country } : null;
    } else {
      b.leaves = onFlight(homeward.find((x) => !!x.leaves && x.leaves.getTime() > (b.lands?.getTime() ?? Date.parse(`${b.date}T00:00:00Z`))));
    }
  });
  return out;
}

/**
 * What an officer at the desk may ask, answered from the plan (Ken, Dec 13 2026: "Please actually think about the use
 * case about the arrival at a desk in front of a person who's going to ask certain questions… make sure that all of the
 * information is available at a tap"): where they stay first, the flight they came on, when they leave. Each line only
 * when the plan says it.
 */
/** `lines`: the answer's words line by line when they are two things, the hotel's name and its address (Batch 232m-8: run
 *  on as one paragraph, "Raffles Grand Hotel d'Angkor, 1 / Vithei Charles de Gaulle", the name did not stand alone).
 *  `copyLabel`: what the Copy button says, when it copies one of those lines ("Copy address"). */
export interface DeskAnswer { ask: string; words: string; lines?: string[]; more?: string | null; copy?: string; copyLabel?: string }
export function deskAnswers(data: { stays?: Stay[]; items: GuideItem[] }, me: string | null | undefined, b: Border): DeskAnswer[] {
  const out: DeskAnswer[] = [];
  const stays = (data.stays || [])
    .filter((s) => !s.tentative && !!s.checkInDate && isFor({ forWhom: s.forWhom }, me))
    .map((s) => ({ s, from: ymd(s.checkInDate), to: s.checkOutDate ? ymd(s.checkOutDate) : null }))
    .sort((x, y) => x.from.localeCompare(y.from));
  const until = b.leaves?.date || null;
  // (the night they land; or, landing late, the first check-in within two days, before they leave again)
  const stay = stays.find((x) => x.from <= b.date && (!x.to || x.to > b.date))
    || stays.find((x) => x.from > b.date && Date.parse(x.from) - Date.parse(b.date) <= 2 * 24 * H && (!until || x.from < until));
  if (stay) {
    const where = [stay.s.name, stay.s.address].filter(Boolean).join(", ");
    const phone = stayPhone(stay.s, data.items);
    // (the name on its own line, the address under it, and the button copies the address alone, saying so; with no
    // address, the name alone, copied as before. Batch 232m-8)
    const address = stay.s.address || null;
    out.push(address
      ? { ask: "Where you're staying", words: where, ...(stay.s.name ? { lines: [stay.s.name, address] } : {}), more: phone ? `Phone ${phone}` : null, copy: address, copyLabel: "Copy address" }
      : { ask: "Where you're staying", words: where, more: phone ? `Phone ${phone}` : null, copy: where });
  }
  if (b.flight?.number) {
    // (the number the airline flew it under leads: it is the one on the boarding pass and the arrival declaration, so
    // the one the officer's screen shows. Dec 14 2026: his declaration said KE0447, this card only DL 7807)
    const op = b.flight.operated;
    out.push(op?.number
      ? { ask: "The flight you came on", words: `${op.number} from ${b.flight.from}`, more: `${op.by}, booked as ${b.flight.number}`, copy: op.number }
      : { ask: "The flight you came on", words: `${b.flight.number} from ${b.flight.from}`, more: op ? `Operated by ${op.by}` : null, copy: b.flight.number });
  }
  if (b.leaves && b.leaves.date >= b.date) {
    const nights = Math.round((Date.parse(b.leaves.date) - Date.parse(b.date)) / (24 * H));
    const day = new Date(`${b.leaves.date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
    const how = b.leaves.flight && b.leaves.to ? `, on ${b.leaves.flight} to ${b.leaves.to}` : b.leaves.to ? `, to ${b.leaves.to}` : b.leaves.country ? `, for ${b.leaves.country}` : "";
    out.push({ ask: "When you leave", words: `${day}${how}`, more: nights > 0 ? `${nights === 1 ? "One night" : `${nights} nights`} in ${b.country}` : null });
  }
  return out;
}

/** When a border's papers are at the top: from two hours before its landing to three hours after (no time known: noon
 *  that day to 3 AM the next, on its clock) */
export function landingWindow(b: Border): { from: Date; to: Date } {
  if (b.lands) return { from: new Date(b.lands.getTime() - 2 * H), to: new Date(b.lands.getTime() + 3 * H) };
  const next = new Date(Date.parse(`${b.date}T00:00:00Z`) + 24 * H).toISOString().slice(0, 10);
  return { from: zonedMoment(b.date, 12 * 60, b.zone), to: zonedMoment(next, 3 * 60, b.zone) };
}

/** Whether `now` is inside a border's landing window, the hours production's papers card is in its "landing" phase
 *  (Batch 232m-5: Home's new card puts the border's row first then) */
export const inLandingWindow = (b: Border, now: Date = new Date()): boolean => {
  const w = landingWindow(b);
  return now >= w.from && now < w.to;
};
/** "Entering Cambodia today · If the officer asks ›": Home's new card, a border's day with no paper kept (Batch 232m-5) */
export const deskRowWords = (country: string): string => `Entering ${country} today · If the officer asks ›`;

export type BorderPhase = "soon" | "landing";
/** The border near now, and whether it's days away or now; null when none is within three days */
export function borderNow(borders: Border[], now: Date = new Date()): { border: Border; phase: BorderPhase } | null {
  for (const b of borders) {
    const w = landingWindow(b);
    if (now >= w.to) continue;
    if (now >= w.from) return { border: b, phase: "landing" };
    if (now.getTime() >= w.from.getTime() - 3 * 24 * H) return { border: b, phase: "soon" };
  }
  return null;
}

/** "Tue, Dec 15" */
export const borderDay = (b: Border) => new Date(`${b.date}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
