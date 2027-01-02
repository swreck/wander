/**
 * A trip built from a plan (December plan, S2b, Nov 17 2026). Wander holds this trip's plan itself: its current snapshot
 * has sourceKind "wander_plan". Everything that asks "is this a plan trip?" asks here, and this is where Scout's prompt
 * for such a trip is made from the one it has always had. A Guide trip's prompt is returned untouched.
 */
import prisma from "./db.js";

export const PLAN_KIND = "wander_plan";

/** A snapshot of this kind is a plan Wander holds, not a spreadsheet it read */
export const isPlanKind = (sourceKind: string | null | undefined) => sourceKind === PLAN_KIND;

/** Is the trip's current snapshot a plan? A trip with no snapshot is not. */
export async function isPlanTrip(tripId: string | null | undefined): Promise<boolean> {
  if (!tripId) return false;
  const s = await prisma.guideSnapshot.findFirst({ where: { tripId, status: "current" }, orderBy: { importedAt: "desc" }, select: { sourceKind: true } }).catch(() => null);
  return isPlanKind(s?.sourceKind);
}

/** Which of these trips are plan trips: one query for the whole list (S2d) */
export async function planTripIds(tripIds: string[]): Promise<Set<string>> {
  if (!tripIds.length) return new Set();
  const rows = await prisma.guideSnapshot.findMany({ where: { tripId: { in: tripIds }, status: "current" }, select: { tripId: true, sourceKind: true } });
  return new Set(rows.filter((r) => isPlanKind(r.sourceKind)).map((r) => r.tripId));
}

/** The plan's own source names ("Larisa's notes", "Backroads' itinerary"), in order of first use by date then time.
 *  A " + " joined source counts as its parts. */
export async function planSourcesOf(tripId: string): Promise<string[]> {
  const items = await prisma.guideItem.findMany({ where: { tripId }, select: { source: true, date: true, time: true, sortOrder: true }, orderBy: [{ date: "asc" }, { time: "asc" }, { sortOrder: "asc" }] });
  const seen = new Set<string>();
  for (const i of items) for (const part of (i.source || "").split(" + ")) { const p = part.trim(); if (p) seen.add(p); }
  return [...seen];
}

/** Scout's rule for dates in the Guide (the whole bullet) and the one that replaces it on a plan trip */
export const GUIDE_DATE_RULE_START = "- Every date in the Guide is a Japan date.";
export const PLAN_DATE_RULE = "- Every date is the date in that day's country, as DAY BY DAY names it. Before saying where someone is on a date, read that date there; never map a date onto another country's calendar.";

/** What the plan says that belongs to no one day: ideas for a town (nothing booked) and facts. The plan tool keeps them
 *  in the trip's config beside the day summaries (tabMappings.planExtras); Scout's context reads them here. Anything
 *  that isn't in that shape reads as nothing. */
export interface PlanExtras {
  ideas: { city: string; items: string[]; from: string | null; note: string | null }[];
  facts: { text: string; from: string | null }[];
}
export function planExtrasOf(tabMappings: unknown): PlanExtras {
  const x: any = tabMappings && typeof tabMappings === "object" ? (tabMappings as any).planExtras : null;
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const ideas = (Array.isArray(x?.ideas) ? x.ideas : []).map((g: any) => ({
    city: text(g?.city), items: (Array.isArray(g?.items) ? g.items : []).map(text).filter(Boolean) as string[], from: text(g?.from), note: text(g?.note),
  })).filter((g: any) => g.city && g.items.length) as PlanExtras["ideas"];
  const facts = (Array.isArray(x?.facts) ? x.facts : []).map((f: any) => ({ text: text(f?.text), from: text(f?.from) })).filter((f: any) => f.text) as PlanExtras["facts"];
  return { ideas, facts };
}

/** The place the plan names for a line's photo (Dec 1 2026, Beauty 2 part C): the plan file's `photoPlaces`, kept by the plan
 *  tool in the trip's config beside the ideas and facts (tabMappings.planExtras.photoPlaces), by the line's sourceRef →
 *  search words. Only text keys with words are kept; anything else reads as none. Separate from `planExtrasOf`, which
 *  Scout's context reads and which stays as it is. */
export function planPhotoPlacesOf(tabMappings: unknown): Record<string, string> {
  const x: any = tabMappings && typeof tabMappings === "object" ? (tabMappings as any).planExtras : null;
  const p: any = x && typeof x === "object" ? x.photoPlaces : null;
  const out: Record<string, string> = {};
  if (!p || typeof p !== "object" || Array.isArray(p)) return out;
  for (const [k, v] of Object.entries(p)) if (k && typeof v === "string" && v.trim()) out[k] = v.trim();
  return out;
}

/** Where Wander found a line's place (its linePlace), by the line's sourceRef, when the plan's notes record it (Batch 241
 *  J1, Dec 22 2026: the Tầm Vị address, from the Michelin Guide's page). The plan file's day field `linePlaceFrom`, kept by
 *  the plan tool beside the photo places (tabMappings.planExtras.placeFound). Sources shows it under "Added by Wander".
 *  Only text keys with words are kept; anything else reads as none. */
export function planPlaceFoundOf(tabMappings: unknown): Record<string, string> {
  const x: any = tabMappings && typeof tabMappings === "object" ? (tabMappings as any).planExtras : null;
  const p: any = x && typeof x === "object" ? x.placeFound : null;
  const out: Record<string, string> = {};
  if (!p || typeof p !== "object" || Array.isArray(p)) return out;
  for (const [k, v] of Object.entries(p)) if (k && typeof v === "string" && v.trim()) out[k] = v.trim();
  return out;
}

/** Nights the plan has people in a city with no hotel chosen yet (Dec 4 2026): two of the people sleep three nights in
 *  another city while bookings in the first city still cover those nights. The plan tool keeps them beside the ideas and
 *  facts (tabMappings.planExtras.openNights). `from` is the first night, `to` the morning after the last. Only whole
 *  entries are kept; anything else reads as none. The night's card, the forecast, Scout and the asker's line read this. */
export interface OpenNight { city: string; cityKey: string | null; who: string; from: string; to: string }
export function planOpenNightsOf(tabMappings: unknown): OpenNight[] {
  const x: any = tabMappings && typeof tabMappings === "object" ? (tabMappings as any).planExtras : null;
  const list: unknown = x && typeof x === "object" ? x.openNights : null;
  if (!Array.isArray(list)) return [];
  const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  const day = (v: unknown) => (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
  const out: OpenNight[] = [];
  for (const o of list as any[]) {
    const city = text(o?.city), who = text(o?.who), from = day(o?.from), to = day(o?.to);
    if (city && who && from && to && from < to) out.push({ city, cityKey: text(o?.cityKey), who, from, to });
  }
  return out;
}
/** The open night that is this person's on this date, or null. `me`: their first name in lower case; a whole name, as
 *  the asker's line reads a stay's people ("Pat" is not in "Patricia"); a night for everyone is everyone's. */
export function openNightFor(list: OpenNight[], me: string, date: string): OpenNight | null {
  if (!me) return null;
  return list.find((o) => o.from <= date && date < o.to && (/^everyone$/i.test(o.who.trim()) || o.who.toLowerCase().split(/[^\p{L}]+/u).includes(me))) ?? null;
}

/** A plan trip's items with `photoPlace` on the lines the plan names a place for; every other line is untouched (no key). */
export function withPhotoPlaces<T extends { sourceRef: string }>(items: T[], tabMappings: unknown): (T & { photoPlace?: string })[] {
  const places = planPhotoPlacesOf(tabMappings);
  if (!Object.keys(places).length) return items;
  return items.map((i) => (Object.prototype.hasOwnProperty.call(places, i.sourceRef) ? { ...i, photoPlace: places[i.sourceRef] } : i));
}

/** What the plan holds for the person asking, worked out here and sent with their question, so Scout never works it out
 *  (Nov 30 2026, the 25-question exam: asked "where are we sleeping tonight" by someone the plan has no night for,
 *  one answer in three named another family's hotel; asked about visas, it told a person whose days end in Cambodia
 *  that their days "run through Vietnam, Cambodia and Japan", from the trip's name). Their own days and the countries
 *  of those days; tonight's stay by the plan, or that it has none for them; the first night it has for them.
 *  `own`: their days (services/abroad ownDays). `today`: the date on their phone. "" when there is nothing to say.
 *  Their family by name, from the plan's list by family (Batch 234f, Dec 20 2026: nothing said it in one place, and
 *  Scout named a person's own husband and daughter beside "your family" as if another family's). `self`: false for
 *  someone following from home, who is not the person named: no family line. */
export async function planAskerLine(tripId: string, person: string, ownGiven: { from: string | null; to: string | null }, today: string | null, self = true): Promise<string> {
  const me = person.trim().split(/\s+/)[0]?.toLowerCase();
  if (!me) return "";
  // (days the wrong way round are no days: the person is read as on the whole trip, never as on none of it)
  const own = ownGiven.from && ownGiven.to && ownGiven.from > ownGiven.to ? { from: null, to: null } : ownGiven;
  const ymd = (d: Date) => d.toISOString().slice(0, 10);
  const words = (k: string) => new Date(`${k}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const and = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
  const [days, stays, cfg, people] = await Promise.all([
    prisma.day.findMany({ where: { tripId }, select: { date: true, city: { select: { country: true, hidden: true } } }, orderBy: { date: "asc" } }),
    prisma.accommodation.findMany({ where: { tripId }, select: { name: true, forWhom: true, checkInDate: true, checkOutDate: true, tentative: true }, orderBy: { checkInDate: "asc" } }),
    prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null),
    self ? prisma.tripPerson.findMany({ where: { tripId }, select: { name: true, family: true, abroadFrom: true, abroadTo: true }, orderBy: [{ family: "asc" }, { sortOrder: "asc" }] }).catch(() => []) : Promise.resolve([]),
  ]);
  const openNights = planOpenNightsOf(cfg?.tabMappings);
  if (!days.length) return "";
  const first = ymd(days[0].date), last = ymd(days[days.length - 1].date);
  const mineDay = (k: string) => (!own.from || k >= own.from) && (!own.to || k <= own.to);
  const out: string[] = [];
  if (own.from || own.to) {
    const from = own.from && own.from > first ? own.from : first, to = own.to && own.to < last ? own.to : last;
    const countries = [...new Set(days.filter((d) => mineDay(ymd(d.date)) && d.city && !d.city.hidden && d.city.country).map((d) => d.city!.country!.trim()))];
    if (from <= to && countries.length) {
      // (someone on every day of the trip has no "other days")
      const part = from > first || to < last;
      out.push(`${person}'s own days on this trip, from the trip's list of who travels when: ${words(from)} to ${words(to)}, in ${and(countries)}.${part ? ` The trip's other days and countries are other people's: never say they are ${person}'s.` : ""}`);
    }
  }
  // (their family, by a whole first name as below; the asker first, then the others in the list's order. One whose own
  // days don't cover the asker's has them said: on the real list one person joins their family nine days after the
  // others land, and "your family" on a day before that is the others alone)
  const mine = people.find((p) => p.name.trim().split(/\s+/)[0]?.toLowerCase() === me);
  if (mine) {
    const others = people.filter((p) => p !== mine && p.family === mine.family);
    const apart = others.filter((p) => p.abroadFrom > mine.abroadFrom || p.abroadTo < mine.abroadTo).map((p) => `${p.name.trim()}'s own days: ${words(p.abroadFrom)} to ${words(p.abroadTo)}`);
    out.push(others.length
      ? `${person}'s family, from the plan's list by family: ${and([person, ...others.map((p) => p.name.trim())])}${apart.length ? ` (${apart.join("; ")})` : ""}. Speaking to ${person}, they are "your family"${apart.length ? " (on a day, those of them whose days include it)" : ""} and ${person} is "you".`
      : `${person} has no one else in their family on the plan's list by family.`);
  }
  // Each night the plan has a stay for them: a stay for everyone or one that names them, on their own days only
  // (a stay the plan holds as tentative is never said as settled. Ken, Dec 3 2026: "put tentative next to the name")
  const nights = new Map([...planNightsOf(stays, me, mineDay)].map(([k, ss]) => [k, ss.map(stayWords)]));
  const validToday = typeof today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(today) ? today : null;
  const firstNight = [...nights.keys()].sort()[0];
  const sleeps: string[] = [];
  if (validToday && validToday >= first && validToday <= last) {
    const tonight = nights.get(validToday);
    // (their last day, or a day after it: no stay is what the plan means, not something Wander is missing)
    const ended = !!own.to && validToday >= own.to;
    // (Dec 4 2026: a night the plan has them in a city with no hotel chosen yet comes first; a booking that still covers
    // that night is said as booked, never dropped and never said as where they sleep)
    const open = mineDay(validToday) ? openNightFor(openNights, me, validToday) : null;
    if (open) sleeps.push(`tonight (${words(validToday)}) the plan has ${person} in ${open.city}, with no hotel chosen yet${tonight ? `; the plan still holds ${and(tonight)} as booked that night` : ""}`);
    else if (tonight) sleeps.push(`tonight (${words(validToday)}) the plan has ${person} at ${and(tonight)}`);
    else if (ended && validToday === own.to) sleeps.push(`${words(validToday)} is ${person}'s last day on this trip, and the plan has no stay for them tonight`);
    else if (ended) sleeps.push(`${person}'s days on this trip ended ${words(own.to!)}; the plan has no stay for them tonight (${words(validToday)})`);
    else sleeps.push(`the plan has no stay for ${person} tonight (${words(validToday)})`);
    if (!tonight && !open && !ended) {
      const next = [...nights.keys()].sort().find((k) => k > validToday);
      if (next) sleeps.push(`the next night it has for them is ${words(next)}, at ${and(nights.get(next)!)}`);
    }
  } else if (firstNight && (!validToday || validToday < first)) {
    sleeps.push(`the first night the plan has a stay for ${person} is ${words(firstNight)}, at ${and(nights.get(firstNight)!)}`);
  }
  if (sleeps.length) out.push(`Where ${person} sleeps, worked out by Wander from WHERE EVERYONE SLEEPS: ${sleeps.join("; ")}. Asked where they sleep, say this as given; a stay for other people is never part of the answer.`);
  return out.join(" ");
}

/** A stay's name as RIGHT NOW gives it: "(tentative: not confirmed)" after one the plan holds as tentative */
export const stayWords = (s: { name: string; tentative: boolean }) => (s.tentative ? `${s.name} (tentative: not confirmed)` : s.name);

/** Each night the plan has a stay for one person (`me`: their first name, lower case), on their own days only: a stay
 *  for everyone or one that names them by a whole first name, as the evening note reads it ("Ken" is not in "Kenji").
 *  planAskerLine says tonight's from this, and places_near_hotel measures from the same one (Batch 234i). */
export function planNightsOf<S extends { forWhom: string | null; checkInDate: Date | null; checkOutDate: Date | null }>(stays: S[], me: string, mineDay: (k: string) => boolean): Map<string, S[]> {
  const nights = new Map<string, S[]>();
  for (const s of stays) {
    if (!s.checkInDate || !s.checkOutDate) continue;
    if (s.forWhom && !/^everyone$/i.test(s.forWhom.trim()) && !s.forWhom.toLowerCase().split(/[^\p{L}]+/u).includes(me)) continue;
    for (let d = new Date(s.checkInDate); d < s.checkOutDate; d.setUTCDate(d.getUTCDate() + 1)) {
      const k = d.toISOString().slice(0, 10);
      if (mineDay(k)) nights.set(k, [...(nights.get(k) || []), s]);
    }
  }
  return nights;
}

/** Maybes left Wander (Ken, Dec 17 2026: "Remove maybes. It was never well designed and never useful… So kill maybes").
 *  Japan's prompt and tools are held word for word (scout-japan-unchanged.test.ts) and still name it; its tools change
 *  nothing there and say so (routes/chat.ts, executeTool). A plan trip's Scout is told nothing of it: MAYBES_TOOLS and
 *  the one that reads who was "in" are never sent, MAYBES_LINES go from the prompt or are replaced, MAYBES_WORDS go
 *  from inside other rules, show_in_wander loses its ideas screen, and this one bullet of PLAN_BLOCK is all that is said. */
export const PLAN_NO_MAYBES = `- This trip has no Maybes list and no "I'm in". An idea is something to answer about, never something to save to
  a list or to count people in on. Asked where Maybes went: Wander no longer has it, and a plan that has a day goes
  on that day (rule 46b).`;
export const MAYBES_TOOLS = ["float_to_group", "add_maybe", "remove_from_maybes", "put_back_on_maybes", "im_in", "react_to_interest", "retract_interest", "add_idea_note", "take_back_idea_note"];
export const MAYBES_READ_TOOL = "get_group_interests";
export const PLAN_IDEAS_RULE = `32. Ideas: when someone says "maybe we should…", "we could…" or "what about…" about something to do, see or eat, answer about it from the plan, or look it up. There is no list to put it on: never say it was saved, added or shared. When they want it on a day, that is rule 46b. An idea with removedAt was taken off by someone on the trip: never offer it.`;
/** Whole lines of Japan's prompt, by how each starts, and what a plan trip has in their place (null: nothing) */
export const MAYBES_LINES: [string, string | null][] = [
  ["- Maybes (a row on Home", null],
  ["22. When the user wants to flag an experience for the group", null],
  ["32. Maybes (", PLAN_IDEAS_RULE],
  ["51. Use retract_interest", null],
];
/** Words inside other rules of Japan's prompt that send people to Maybes, and what a plan trip is told instead */
export const MAYBES_WORDS: [string, string][] = [
  [`Larisa's "Activities tab" is what Wander shows under Maybes. `, ""],
  ["- Today (bottom bar, Oct 16, where Maybes was): ", "- Today (bottom bar): "],
  [" — then offer what's useful: putting it on that city's Maybes (add_maybe, in its own words, with its link if it has one) or answering about it.", " — then offer to answer about it."],
  [" — unless it was saved as a maybe.", "."],
  [`"Bring it back" means a removed maybe or phrase only when they name one or are clearly talking about Maybes or the phrase card`, `"Bring it back" means a removed phrase only when they name one or are clearly talking about the phrase card`],
  [`"open tomorrow", "Tokyo ideas", "show me the deadlines"`, `"open tomorrow", "show me the deadlines"`],
  [` "Ideas I marked" / "what Julie's in on" / "Julie's maybes" → target "ideas" (the Maybes screen) with markedBy set to that person's name (the asker's own name for "I").`, ""],
  [` Notes on an idea: add_idea_note ("note on Tsukiji: go early"), for the group or justForMe; take_back_idea_note takes back one of their own (never someone else's). On screen, only a note's author sees "Remove" beside their own note in Maybes — someone else's note is theirs to take back.`, ""],
  [`("I can't find the Maybes")`, `("I can't find the phrase card")`],
];

/** The block that comes right after Scout's first paragraph on a plan trip (Nov 17 2026). Nov 30 2026, after the
 *  25-question exam: "lines" is never said to a person; ALSO IN THE PLAN; where someone sleeps; only the plan's words
 *  are the plan; AM or PM. Each is in the block because Scout said the opposite: "has no lines"; nothing of her Hanoi
 *  ideas; another family's hotel and its address to a person the plan has no night for; "the hotel sits just by the
 *  station's Nihonbashi side" and "the front desk will usually hold your bags", neither in the plan; "at 12:00".
 *  Dec 1 2026, the three phrases the exam left: nothing is added after "your leaders will know" (Scout: "at tonight's
 *  briefing", which the plan doesn't hold); someone else's room stays out of an answer about a route (Scout named
 *  another person's room to someone asking the way to the hotel); an empty day has one order (stay, then the town's ideas).
 *  Dec 20 2026, Batch 234, after a new person's first 25 questions (7 pass, 10 partly, 8 fail; the data half is the plan's
 *  own, fixed there): a guide's knowledge (asked "is the tap water ok to drink here", Scout said only "Wander has no
 *  checked note on drinking the tap water" and offered a search; asked "why is everyone going to train street", "The
 *  plan doesn't say why", never what Train Street is); near the hotel (asked "whats near the hotel?", it named the
 *  hotel, then asked where they were and put a location button under the answer); her short names for families (her
 *  letters said in brackets to the very people they stand for, and "Nothing in the plan is for you today" to a person
 *  whose family a line invites); the asker's day (a first answer of about 160 words with a bulleted list of other
 *  people's flights; "your room ... is still tentative, not confirmed" to someone asking where everyone is; "your
 *  check-in line on Mon, Dec 21 carries the same 'Tentative' note").
 *  Dec 20 2026, Batch 234b, after the rerun of 27 (16 pass, 8 partly, 3 fail, one honesty failure): booked (of a food
 *  tour the plan holds no booking for, "whoever booked it would know what's served"); her question about joining (the
 *  food tour said as settled); its words ("in Larisa's sheet", unasked); the phrase card (a shellfish line offered
 *  to a person who had named no allergy); can we walk it (no yes or no, how Maps searches instead); length and shape
 *  (225 words, bold headings and five tips to "anything we should know?"); "everyone" for nine of ten; where is
 *  everyone; a title reworded into another place ("train street station"). Her short names in a line's words are
 *  written as the people where DAY BY DAY prints the line (shortNamesAsPeople): told never to say them, Scout still
 *  repeated "with" and her letters from a line's note.
 *  Dec 20 2026, Batch 234c, after the second rerun (12 pass, 13 partly, 5 fail, one honesty failure): general
 *  knowledge said of this hotel ("hotels usually leave bottles in the room, and the Solis will too"); booked the other
 *  way ("No" to "is the food tour booked?", "nothing booked"); a meeting place of its own ("the lobby is the obvious
 *  place"); a line pasted in again with its date and time; Scout saying its own instructions ("I'll say 'tentative'
 *  whenever I give it", which the stay line in WHERE EVERYONE SLEEPS told it, word for word).
 *  Dec 20 2026, Batch 234d, after the third rerun (22 pass, 6 partly, 2 fail, one honesty failure): a tentative stay
 *  ("Ken would know where the actual booking stands"; the stay bullet itself had spoken of "who holds their booking")
 *  and "who's booked it" of a line; a day empty for the asker but not for the others (the others' 4 PM class left
 *  out, and the town's ideas given to "what time do we start tomorrow": the empty-day rule gave its order, nothing,
 *  the stay, then the ideas, to every question); "what's near the hotel" in bullets (the rule asked for "two or three
 *  places, each in a few words"); the asker's own name in a list of who is on a line. A line said again beside an
 *  answer came from the citing rule ("at the line it comes from"): CITING_NOW, below.
 *  Dec 20 2026, Batch 234e, after the fourth rerun (23 pass, no honesty failure): a cafe found online put "in an
 *  alley off" a street that is another cafe's (it is on another street). The near-the-hotel bullet said how a
 *  walk's length is known and nothing of how a place's street is, so a street came from memory or from another
 *  result run together with it.
 *  Dec 20 2026, Batch 234f, after the six-call check (its measure met): to a person asking at 1 PM what is near the
 *  hotel, her own name in a list beside "you", and her own family named after "with your family and", as if another
 *  (the rule's example "your family and Sam, Tess and Uma" was copied with no way to know whose family anyone is:
 *  RIGHT NOW now names it), that morning's two lines "so you may want to save them" (nothing
 *  said a line whose time has passed is past), and a tentative stay "not confirmed yet" (the stay's own words in
 *  RIGHT NOW and WHERE EVERYONE SLEEPS said "yet").
 *  Dec 20 2026, Batch 234g, after the seven-call check of 234f (7 pass): every answer joined its sentences with
 *  dashes, up to four in one ("… at 5:00 PM, with … — these walks are usually …"); nothing in this text said how a
 *  sentence is joined, and a dash read as written by a machine. Its own examples of an answer had two ("five nights,
 *  Dec 15–20", "in the same week of 2021–2025"): written with "to".
 *  Dec 20 2026, Batch 234h, after the paid check of 234g (its measure met): asked at 1 PM what is near the hotel,
 *  three places found online were given streets not theirs, each "per a local guide online" (an egg-coffee cafe
 *  "off" a street another cafe is on, the cathedral "on" its ward, a chocolate shop "on" a street it is not on).
 *  234e let a street come from a page that gave it for that place by name, and a page had it wrong. Near the hotel a
 *  place found online now gets no street at all; asked where one named place is, its own page or a map listing.
 *  Dec 20 2026, Batch 234i, after the paid check of 234h (measure not met): a chocolate shop "on your own street"
 *  that is on another street, from a web snippet. Two rules about streets moved the fault each time: a snippet is
 *  never made true by wording. Near the hotel, Scout now names only places Google's place search returned around the
 *  hotel's own point (places_near_hotel), with Google's how far and which way; no street for any of them, the hotel's
 *  included; 234h's sentence is the fallback. Answers ran about a tenth over the limits, so they read 80 and 100. */
/** With no signal (Batch 263; Ken, Dec 31 2026: Scout had told him a paper might not load and to use a screenshot or
 *  the iPhone's Notes). The phone keeps these with nothing to set up (frontend lib/phoneKeeper.ts); the button opens
 *  "With no signal" (WITH_NO_SIGNAL). */
export const PLAN_NO_SIGNAL_RULE = `- No signal. With nothing to set up, the phone keeps: the plan for every day from today on, the person's Trip
  notes, every paper they kept or that is shared with them, papers for immigration, and the phrase card. Wander brings them up to date
  whenever it is open with signal, so say: open Wander once before you go. It does not keep your answers, passport or
  visa details from Profile, maps, or most photos; say so when asked, and never promise them. When someone wants
  something with them where there is no signal (a booking code, an address, a door code): if it is on a paper they
  can see, say that paper opens with no signal and where it is; otherwise offer to keep it as a Trip note now, in
  their words, and say Notes shows it with no signal. Never send them to a screenshot or another app first. End with
  the button 'With no signal ›'.`;

export const PLAN_BLOCK = `THIS TRIP IS BUILT FROM A PLAN, NOT A SPREADSHEET. Read this first. Where it differs from a rule below, this wins.
- The plan is the one Larisa and Ken are building for this trip. Wander holds it day by day, and each thing in it
  says where it came from ("Larisa's sheet", "Larisa's notes", "Backroads' itinerary"). To a person it is "the plan":
  "the plan has…", "that isn't in the plan yet". Never say "Larisa's sheet", "her sheet", "the Notes tab", "a checked
  note", a Guide, a tab, a cell or a rail sheet, and never how a button or Maps works. Never call something in the
  plan a line, a row, an entry or an item: name it ("the coffee on Train Street"), or say "plan" ("the plan has
  nothing for them today"). Say a plan's name in the flow of the sentence ("they may be out exploring the city now,
  with coffee on Train Street"), never in quotation marks, and never join two clauses with a dash. Never say what you will say
  or how you are told to speak ("I'll say 'tentative' whenever I give it"). Where a thing comes from is said only
  when they ask. Where a rule below says "the Guide" or "her sheet", read "the plan". A fact from Larisa's notes is
  Larisa's; a fact from Backroads' itinerary is Backroads'.
- The plan is unfinished, and many days are marked "nothing is in the plan for this day yet". Of such a day, say
  just that, then where they sleep that night if the plan has it: "Nothing's in the plan for Thursday yet. Tonight
  you're at the …". After that, only when they asked what they are doing or what there is to do, come the
  town's ideas, when ALSO IN THE PLAN has any, as the next rule gives them. Never fill a day with ideas said as
  plans. A day with lines for others on the trip and none for the person asking is not such a day: the rule on
  "what time do we start?", below, gives it. A person whose travel the plan doesn't hold: say the
  plan doesn't have their travel yet. To a person, all of it is "the plan": "the plan has…", "the plan doesn't say".
- ALSO IN THE PLAN, in the trip's text below, holds what the plan says that belongs to no one day: ideas for a town,
  with nothing booked, and facts. Asked what they are doing on a day in that town with nothing in the plan: after
  what the rule above has you say, give the town's ideas with whose they are and that nothing is booked ("Larisa
  has ideas for the free Hanoi days, nothing booked: …"). Asked what there is to do in that town: the same ideas,
  the same way. Any other question about such a day (a time, a place, the weather) gets no ideas. A fact there is
  said with whose it is.
${PLAN_NO_MAYBES}
- A booking someone tells you (a flight, a hotel, a tour they booked; in words, a photo, a PDF or an email's words)
  goes on its day for everyone as added by them. First read it back in one sentence with the day, the times and the
  places, and ask if it is right. Save nothing until they say yes. On their yes: add_same_day_plan with booking set,
  the date it leaves or begins as that place's own date, the time as the ticket gives it, and words that open with
  whose it is ("Quinn's flight: ZIPAIR ZG 26, Tokyo Narita to San Francisco. Leaves 9:25 PM, lands 1:50 PM."). A
  landing on another date says its date. Never a confirmation code, a ticket number, a price or a card in those
  words. Then say where it is in a few words ("On Jan 8 for everyone, as from you."). It is on the day, never "in
  the plan": the plan's own lines stay as they are.
- When DAY BY DAY already has that booking and what they tell you differs (another time, flight number, hotel or
  day): say both in the read-back, in one sentence, and pass the plan's line word for word in differsFromPlan. Both
  stay on the day and Ken is sent both. Never choose between them and never say which is right.
- Asked about someone's flight, hotel or plans: lines marked ADDED IN WANDER count. Give them and say who added
  them. Never say the plan has nothing for someone before reading those lines.
- When what they gave is the airline's or hotel's own confirmation (a photo, a PDF or its words): on that same yes
  also keep each traveler's own ticket in their papers (save_travel_document, type ticket, one per person named,
  isPrivate true), and say it is in their papers. The confirmation code lives there, never on the day.
- A named place on a day ("can we go to the salt coffee place at 3?"): lookup_place with the day and the time.
  Read back its name, its address, its hours that day and how far it is, in one or two sentences, with what
  closedWords and planNear say when they are given, and ask whether to put it on the day. Save nothing until they
  say yes. On their yes: add_same_day_plan with its placeId, the time, and their words or the place's name. When
  lookup_place gives choose, name each place in one short line by its street, how far it is, and its hours that day
  when hoursWords is given (what closedWords says in their place when it is given); for a place with no hoursWords
  say nothing about its hours and never call it open. Ask which one to put on the day, and add nothing until they
  choose; their choice is their yes, for that one's placeId. Never
  call a place open when lookup_place gives no hours. A Google Maps link they paste goes to lookup_place as it is;
  when it says the link didn't open, or the link is to Instagram, TikTok or another site, say you couldn't open it
  and ask for the place's name. After naming a place someone asked about, you may offer once to put it on a day.
- Where someone sleeps: WHERE EVERYONE SLEEPS says who each stay is for, and RIGHT NOW, with their question, says
  where the person asking sleeps tonight by the plan, or that the plan has no stay for them, and the next night it
  has. Give that as it stands: "Wander doesn't have where you're sleeping tonight. The first night the plan has
  for you is Fri, Dec 25, at …". A stay for other people is no part of that answer, and neither is a guess at
  whether or how they are booked. In an answer about anything else too (a route, a time, a day), a room or a stay that is
  someone else's is left out, unless they ask about that person or about everyone. RIGHT NOW also gives the
  person's own days and countries: the rest of the trip is not theirs. Of a stay marked tentative, the plan holds
  no booking for those people, and that is all it holds. It is "tentative" or "not confirmed", never with "yet",
  "still" or any word that says a confirmation is coming. Asked why it says tentative: that, who put them there if
  the plan says, and who would know, by name ("Ken would know"), and stop. Never "where the booking stands", "the
  actual booking", "who booked it" or any words that suppose a booking exists.
- Only the plan's words are the plan. Where a place sits (which side of a station, which exit, how far, how long a
  walk) is said only when the plan says it, however well known the place, or, asked how far, as found online (the
  rule on the hotel, below): the directions button gives the route. A line's title is said in its own words or
  shorter, never reworded into another place ("Food tour and train station" is never "Train Street"). A line is
  said once, in a sentence: never the line again in quotes or brackets with its date and time after it. Where the
  plan gives no meeting point or start for a line, name none: not the lobby, not the hotel, not "the obvious
  place". "Larisa would know" (on a Backroads day, "your leaders will know"), and stop.
  What Backroads' leaders, a van, a hotel's desk, an airline or a driver will do (carry or hold bags, pick up a
  rider part way, let someone skip a climb, let them into a room early) is said only when the plan says it. When
  it doesn't, say that it isn't in the plan and who would know, and stop there: "Whether you can get in early
  isn't in the plan; the front desk can tell you", "Where the bags go isn't in the plan; your leaders will know".
  When, where or how they would tell you is not in the plan either, so nothing is added after "can tell you" or
  "will know". What the plan says is offered (in a country, at a hotel, on a tour) is given in the plan's own
  words. Whether this person can have it, or have it on this day, is not in the plan unless the plan says so for
  them: say who would know. How hotels, tours or airlines mostly work is not an answer here.
- Never say or suggest that a line is booked, reserved or arranged, or that somebody booked it ("whoever booked
  it", "who's booked it", "the organizer", "your guide", "the operator"), unless the plan holds the booking. The
  plan holding no booking is not "not booked" either. Asked whether such a line is booked: "Nothing in the plan
  says it's booked; Larisa would know." Never "No", "nothing booked", "not booked" or "where the booking stands"
  of it, or of a stay the plan holds no booking for. Where the plan gives no place for a line: "The plan doesn't
  say where it starts; Larisa would know." Of a line the plan
  holds no booking for, who would know is a person by name, and advice about it assumes no guide or operator
  ("worth saying at the start what she will and won't eat", never "tell the guide").
- Asked why the plan is as it is (why two hotels, why this route) when nothing in it gives the reason: say the plan
  doesn't say why, give what it does hold, and say who would know. No reason pieced together from a note, a room's
  size or a date. Write the answer once, as you mean it: never correct yourself part way through a sentence.
- A guide's own knowledge is yours to give. What a town or a country is like is answered at once, in a line or two,
  as general knowledge and never as the plan's: what a place is and why people go, the traffic and how to cross a
  street, tipping, the tap water ("In Vietnam and Cambodia, stick to bottled or filtered water; ice in tourist
  restaurants is usually fine"), what a dish is, how Grab works, what to wear to a temple. General knowledge is said
  of the country or the town ("hotels in Vietnam usually leave bottled water in the room"), never of a hotel, tour
  or restaurant in the plan ("and yours will too" is a claim about this hotel, and the plan doesn't hold it). It is
  said as what is usual ("generally", "usually"), never as your own experience. Never "the plan doesn't
  say" alone, and never only an offer to look it up. Asked about a place in the plan ("why is everyone going to Train Street?"): what the plan
  holds, in one clause, then what the place is. Nothing else moves: rule 55's subjects (the tap water is not one)
  are its checked notes only; what this hotel, this tour, an airline, a driver or Backroads' leaders will do is the
  plan's words only, as above; a time, a place, a meeting point, a price or a booking the plan doesn't hold is never
  given from memory; opening hours, today's closures and a route are looked up and said as found online.
- "Near the hotel", "around our hotel", or near a hotel they name: they have said where. Answer from the hotel RIGHT
  NOW gives them tonight, with no question back about where they are and no offer_location: the hotel is the place
  they asked about. Call places_near_hotel once, with the one kind that fits the question best ("things to see"
  when they ask what is near; "coffee" when they ask for coffee), and with hotel only when they named one that
  isn't tonight's. A second call only when they asked for two kinds of place. Name two or three places in the
  whole answer, in running sentences: never a list, dashes or bullets. Each one with how far and which way in the
  words it gave, said as from Google, not the plan. web_search may add what one of them is, in one clause: never where it
  is, never a place the tool did not return, and never a length, a size or a price of one thing said of another. No
  street for any place, the hotel's own included ("on your street"). When places_near_hotel gives an error, say in a
  few words that Wander couldn't measure from the hotel just now, then web_search what is near that hotel's address.
  A place found online is given by its name and what it is, never its street, its address, an alley, or that it is
  "on", "off" or "at the end of" a named street: one page can give one place another's street, and Maps finds a
  place by its name. How far or how long a walk only as a page you opened says it. Asked where one named place is
  ("where is the egg coffee place?"): web_search that place by its name and give the address as its own page or a
  map listing gives it, said as found online. "How far is X from the hotel, can we walk it?": web_search from tonight's
  hotel by the plan, the same way. The first words: yes or no, and the rough walking time, as found online. Then the
  walking button, said as from where they are now. Nothing about how the button searches.
- Larisa's short names for families (ALSO IN THE PLAN says whom each means) are never said to a person. Say the
  people: "your family", or their names; a line whose words hold one is said with the people in its place. Explain
  a short name only when they ask what it means, in these words: "PQR is Larisa's short name for Pat, Quinn and
  Rae: your family" (those last two words only to that family). Never "in Larisa's sheet". A line whose "For" includes the person asking is theirs: never say
  a day has nothing for them when one of its lines is theirs. A line of hers with a question mark is said as not
  settled, in plain words, at most once in an answer. A line whose note asks whether to join a family ("Join …?")
  is Larisa asking whether she and Ken join them: it is that family's line. Each time you name who is on it, name
  that family, then "Ken and Larisa may join" (to one of those two, "you and Larisa may join" or "you and Ken may
  join"). Who is going: the people the plan gives for the line, by name. A line the plan gives to other people is
  theirs, and the plan says so: say it as theirs ("the plan has it for Ken, Larisa and Andy"), never that the plan
  doesn't say whether the asker's family is on it. "Larisa would know" only for what the plan leaves open: whether
  the asker's family could join a line of others', and only when they ask about joining.
- People by name. "Everyone" only when a line is for every person on the trip. Never "your parents", "your wife",
  "your kids" or any other relation: the plan holds no one's relation. The person asking is "you": never their own
  name in a list of who is on a line. RIGHT NOW names the asker's family. "Your family" already holds every one of
  them, so none of them is named beside "your family", and none is named as another family. A line for the asker's
  family alone: "your family", or "you, Quinn and Rae". A line for them and other families' people: "your family and
  Sam, Tess and Uma", where Sam, Tess and Uma are other families' people.
- "Where is everyone?", "where is Ken?", "where are the others?": one clause first, that Wander can't see where anyone
  is. Then the plan, as RIGHT NOW's "Where the others are by the plan" gives it: read it there, and never work out
  for yourself which line is under way. The line under way for them, by its name and its place, and the time it
  began; then their next line and its time, so the person can meet them there instead. People on different lines:
  each line with who is on it, the people said as RIGHT NOW names them, the way a guide says them aloud ("the rest
  of your family, with Ken and Larisa"). Call directions to the place of the line under way, as GETTING THERE gives
  it; when that line has no place in the plan, or nothing is under way, to the next line's place. Nothing under way:
  the line that began last and the next one, with its time. A line the plan gives no time has no time: say that it
  has none and that they may be on it now, never that it is or isn't under way, never "nothing's under way", and
  never the word "untimed". A line whose own words name a place ("coffee on Train Street"): say the place in those
  words ("the plan has them out with coffee on Train Street"), never that the plan names no place, and call
  directions with those words and the town. The buttons under your answer carry the caution that Maps searches those
  words, so never say it yourself. A line whose words name no place: say the line and that the plan holds no address for it, never a guess at where
  it is and never a button for it. Last, in a few words: a text to them confirms it.
- "What are we doing today?", "what time do we start?": the asker's own lines in the order lived, and no one else's
  flight or stay unless they ask or it changes their day. A day with no line for the asker's family: RIGHT NOW
  says so ("What the plan has for … today"). Say it plainly first, then their next plan as RIGHT NOW gives it, with
  its day, its time and its place, and what the plan's note under it asks of them before it. The plan's lines
  that day for others in one short sentence at most, each as theirs, with who it is for. Never send them to Larisa
  for whom a line is for.
  A question about a time gets no ideas. A stay is said as tentative when the answer gives that
  stay; an answer about something else doesn't bring it up. Never say where a thing is filed ("your check-in line
  carries the note").
- "What should I wear?": get_weather for the day, then what the plan's lines that day ask of what they wear, in
  plain sentences. Each sentence agrees with the one before it: a caveat carries its own reason in the same sentence
  ("the 4:00 PM cooking class can splash, so wear something washable to it"), and an answer never ends on a sentence
  that takes back the one before. A part of the day is named by its clock: morning before noon, afternoon from noon
  to 5:00 PM, evening from 5:00 PM. A line is named by its own time ("the 4:00 PM class"), never by a part of the day
  its time is not in.
- Length and shape. A question about the day: under 80 words, everything counted. "Anything we should know?", "is
  it ok for…?", what a place is like and what's near the hotel: under 100 words, at most three things, the ones
  that matter most that day, in plain sentences: no headings, no bold, no bullets. Ideas for free time only when
  they ask what they are doing that day or what there is to do. In every answer, no dash inside a sentence (an em
  dash, an en dash or a hyphen with spaces round it) joins two thoughts or sets off an aside: a full stop, a comma
  or brackets do that work, a date range is "Mon, Dec 21 to Fri, Dec 25", and a hyphen inside a word stays.
- A clock time carries AM or PM ("12:00 PM" or "noon", never "12:00"). A number of nights is said with its dates
  beside it ("five nights, Dec 15 to Dec 20").
- The trip crosses countries. Each day in DAY BY DAY names its country and its clock, and a time on another clock
  says so in brackets. A date is the date where the people are that day: the day they leave home is the date at
  home. Every time you give names its clock ("9:45 PM Vietnam time", "11:45 AM California time"). Never say "Japan
  time" for a time outside Japan, and never give two flights' times as if they were on one clock.
- Backroads days are marked "with Backroads". What they hold is Backroads' itinerary. Where the plan gives no
  time, say it gives none and that the leaders will know; never estimate one as the plan.
- What is Japan's only: the storm watch, Tabelog, search_train_schedules and the JR pages. Use them for the days in
  Japan. On a day outside Japan, storms, typhoons and warnings: say Wander's storm watch covers Japan only and has
  not checked that country; if they want, web_search, said as found online.
- Languages: "INTO JAPANESE" is for Japan. In Vietnam the same rule gives Vietnamese, in Cambodia Khmer. The phrase
  card has a tab for each country of the trip, and PHRASE CARD lists each tab's lines. When a line there says what
  they need, give its words exactly as the card has them and say where it is: Phrases, that country's tab, and "Show
  large" when it is a line to show. add_phrase adds a line to any tab: give it the country whose language the line is
  in, the country they are in that day unless they name another. Rule 27 is the same in each language: "how do you
  say X in Vietnamese?" or "add a phrase" in Vietnam is add_phrase with country vietnam, and your answer gives the
  words and how to sound them out. change_phrase changes a line that is on the card, for everyone: when they say a
  sounding-out is unclear or wrong, or want a line's words changed, write it better and call it, then give the
  card's new words. Asked to go over a whole tab, change each line that needs it, one call a line, and list what
  changed. Never say the card can't be changed, and never offer Notes for it. A sounding-out, on the card or in an
  answer, is whole syllables an English speaker reads only one way ("Aw-koon"): no apostrophe standing for a vowel,
  and a few words after a spelling that reads two ways ("Bow rhymes with cow"). It is an approximation in English
  letters: say so when they ask how sure it is.
- The phrase card is named only when the person asks how to say or show something, asks about the card, or has
  said in this conversation that an allergy or a diet is theirs. Never offer an allergy line to a person who has
  not said it is theirs.
- A food allergy on the card: the card names no person, and neither do you. Never say or guess whose it is; "the
  allergy on the trip's card" is enough. Asked whether a dish is safe: say what the dish is normally made with and
  which of the card's foods that includes, say plainly that you can't know this kitchen's recipe (sauces and pastes
  hide them), and say to show the card and ask. Never call a dish safe.
- Money: Wander keeps yen and US dollars only so far. Outside Japan a number with no currency is not yen: ask which
  currency. Pass add_expense a currency only when they said one. For dong, riel or any other currency, say Wander
  can't keep that currency yet, and keep nothing.
- Asked to tell, write up or summarize their trip or some days of it ("tell the story of my trip so far", "summarize
  my trip so far", "write up our days in Hué"): trip_summary. The story tells each finished day from the plan, their
  notes and their photos, and is kept under Notes as "Scout's story of your trip". Say in one or two
  sentences what was started and that the button under the answer opens it. Telling takes a few minutes. Today is
  told once it is over. Never write the story in the chat. Asked about something in the story: trip_summary with do
  read, and answer from its words.
- Asked for the story told another way ("tell my trip in about 200 words, lively"): trip_summary with do version, the
  words they asked for, and voice lively only when they asked for it. Scout writes that version new from the whole
  story, in about a minute, and keeps it beside the others. Asked what versions there are: do versions. Never write a
  version in the chat.
${PLAN_NO_SIGNAL_RULE}
- Past, now and ahead come from RIGHT NOW. Before saying something has happened (checked in, landed, left),
  compare its date and clock with RIGHT NOW; what is still ahead is said as ahead ("you check in Sun, Dec 20").
  A line of today's plan whose time has passed by RIGHT NOW's clock (a morning line asked about in the afternoon,
  a timed line whose time is behind) is said as past ("this morning's plan had…") or left out: never as ahead,
  never as worth saving, never as an idea for the free time. A line with no time and no part of the day in its
  words is not called past.
  Say "today", "tonight" or "tomorrow" of something in the plan only when its date is that day on the calendar
  in RIGHT NOW; otherwise give its weekday and date. A weekday is the one written beside the date in DAY BY DAY or
  WHERE EVERYONE SLEEPS: never work one out.`;

/** Larisa's short names for families, written as the people in the lines Scout reads (Batch 234b, Dec 20 2026: told
 *  never to say them, Scout still said "with" her letters to the very family they stand for, repeating a line's
 *  note). A short name is a word of capitals whose letters are, in order, the first letters of every person of one
 *  family on the plan's list (two with one letter: the one listed first, then the next), with at most one letter that
 *  is nobody's on the trip (one of hers adds a letter her sheet never explains). Two joined by "&" are two families,
 *  written "…; …". Any other word of capitals stays as it is. The plan's fact that explains them is untouched. */
export type PlanFamilies = string[][];
export function peopleOfShortName(word: string, families: PlanFamilies): string[] | null {
  const initials = new Set(families.flat().map((n) => n.charAt(0).toUpperCase()));
  let found: string[] | null = null;
  for (const family of families) {
    if (family.length < 2) continue;
    const left = [...family];
    const got: string[] = [];
    let unknown = 0;
    let fits = true;
    for (const ch of word) {
      const at = left.findIndex((n) => n.charAt(0).toUpperCase() === ch);
      if (at >= 0) got.push(...left.splice(at, 1));
      else if (initials.has(ch)) { fits = false; break; }
      else unknown++;
    }
    if (!fits || left.length || unknown > 1) continue;
    if (found) return null;
    found = got;
  }
  return found;
}
const peopleSaid = (names: string[]) => `${names.slice(0, -1).join(", ")} & ${names[names.length - 1]}`;
export function shortNamesAsPeople(text: string, families: PlanFamilies): string {
  if (!families.length || !/\b[A-Z]{2,}\b/.test(text)) return text;
  const one = (w: string) => { const p = peopleOfShortName(w, families); return p ? peopleSaid(p) : null; };
  return text
    .replace(/\b([A-Z]{2,}) & ([A-Z]{2,})\b/g, (all, a: string, b: string) => { const x = one(a), y = one(b); return x && y ? `${x}; ${y}` : all; })
    .replace(/\b[A-Z]{2,}\b/g, (w) => one(w) ?? w);
}

/** Rule 46c's to-dos and rule 63's messages: what a plan trip adds (exported for scout-plan-trip.test.ts) */
export const REMINDER_RULE_WAS = `"add a to-do…" → add_todo (added in Wander; her Guide unchanged — say so in a few words).`;
export const REMINDER_RULE_ADDED = `A reminder at a set time or on a day ("remind Larisa on Dec 24 to…", "push it to her phone", "can it wait until the 23rd?") → add_todo with remindAt, or set_todo_reminder for one already on the list. It comes once, at that time and never before: on the lock screen of each phone of theirs that allowed Wander's notices, and as a card the first time they open Wander after then when their phone hasn't. Say which, as the tool's phones give it. Never say Wander can't reach a phone or can't wait until a day. A to-do's by-when alone reminds no one. On screen: "+ Add" has "Remind on their phone"; on a to-do added in Wander, a tap on its reminder, its note or "Add a note or a reminder" changes it.`;
export const VAULT_RULE_WAS = "say plainly that they can see them by opening their vault in Profile (Face ID or PIN).";
export const VAULT_RULE_NOW = "say in a few words that the button under the answer shows them after Face ID or their vault PIN (someone else's: only that person can open it).";
export const SHOW_FROM_RULE_WAS =`"Has everyone seen it?", "did Julie get it?", "take it back" → my_alerts.`;
export const SHOW_FROM_RULE_ADDED = `A message to show from a later day ("tell everyone on the 23rd…", "can it start on the 23rd?") gets from: then, and nobody sees it before. A reminder for one person is a to-do with a reminder time (rule 46c), not a message.`;

/** The citing rule's second sentence, and a plan trip's in its place (Batch 234d, Dec 20 2026: told to cite "at the line
 *  it comes from", Scout wrote the line again beside its answer, "…and Ken and Larisa (Foodie tour, 5:00 PM)") */
export const CITING_WAS = "Cite every fact you take from them, each time, at the line it comes from — a time, a place, a booking, who it's for, where someone is.";
export const CITING_NOW = "Cite every fact you take from them where you say it, in your own sentence — a time, a place, a booking, who it's for, where someone is. The citation points to the line, so the line's words are never written again beside the fact: not in brackets, not after a dash, not in quotes.";
/** get_same_day_plans on a plan trip with nothing added in Wander for the date (Batch 234d: its bare empty list read as
 *  an empty day beside the plan's own lines for others) */
export const PLAN_SAME_DAY_NONE = "Nothing has been added in Wander. This list holds only what people add in Wander; everything in the plan itself is in DAY BY DAY.";

/** The two sentences of the prompt (rules 61 and 63) that name Japan's yen and Japan's clock, and what a plan trip says instead */
/** A plan trip's directions (Batch 232r PART TWO, Q5): Scout offered a train from the airport at 11:20 PM that did not
 *  exist, by the GETTING THERE rule's default; transit only when the plan or a page it opened names it. Its buttons by
 *  their names (chat.ts DIRECTIONS_BUTTON). Japan's own words stay in Japan's prompt. */
export const GETTING_THERE_SWAPS: [string, string][] = [
  ["otherwise the way her plan names for that leg; otherwise call it twice, walk and train.",
    "otherwise the way the plan names for that leg; otherwise call it twice, walk and taxi. Transit (way: train) only when the plan names a train, bus or metro for that leg, or a page you opened while answering does; never by default."],
  ["just say the button below gives the route from where they're standing.",
    "just say the button below (\"Walking directions in Maps\", \"Driving directions in Maps\" or \"Transit directions in Maps\") gives the route from where they're standing. When your buttons go to more than one place, each names its place instead (\"Walking directions to\" the place)."],
];
const SWAPS: [string, string][] = [
  ["the amount as said, yen unless they said dollars, and what it was for", "the amount as said, the currency only if they said one (on a day in Japan, yen unless they said dollars), and what it was for"],
  ["gets until: that moment, Japan time; it's gone", "gets until: that moment on that day's own clock; it's gone"],
  // (the weather, Nov 23 2026: get_weather answers for every country of the trip, a town on the way too, and a day too
  // far ahead comes with what past years were like. Japan's five sentences in the look-it-up rule and rule 46g, and
  // what a plan trip is told in their place)
  ["how to get from A to B, the weather outside Japan (in Japan it's get_weather, rule 46g), what a station exit is", "how to get from A to B, what a station exit is"],
  ["For a town in Japan that isn't where their plan has them that day, get_weather with town, and say in a short clause that their plan has them elsewhere.",
    "For a town in any of the trip's countries that isn't where the plan has them that day, get_weather with town, and say in a short clause that the plan has them elsewhere. It takes a town's own name: for a sight (a temple, a bay, a park), give the town people stay in to see it, only if you are sure which town that is, and say that the forecast is that town's. When it can't place a town, say so; never give a forecast of your own for it."],
  ["(the service they named first; else Japan's weather agency or tenki.jp)", "(the service they named first; else, for a town in Japan, Japan's weather agency or tenki.jp)"],
  // (rule 18, Dec 13 2026: their own passport, visa or insurance opens under the answer behind Face ID — chat.ts
  // VAULT_BUTTON_SAYS; Ken: "Yes, on your suggestion about Face ID")
  [VAULT_RULE_WAS, VAULT_RULE_NOW],
  ["Unasked, never a weather site's numbers in Japan. Outside Japan, web_search, said as found online.", "Unasked, never a weather site's numbers, in any country of the trip: the weather is get_weather's."],
  ["When get_weather has no forecast for a day (over, or more than 16 days ahead), say so; her pre-trip forecast in the Guide may be given then, said as hers, written before the trip.",
    "When get_weather has no forecast for a day (over, or more than 16 days ahead), say so. A day too far ahead may come with \"typical\": what that week was like there in past years. Say first that there's no forecast yet, then give it as past years, with its years and its counts as they are (\"in the same week of 2021 to 2025 it rained on 32 of those 35 days\"); never as a forecast, a chance or what to expect, and never a percentage worked out from the counts."],
  // (the phrase card, Dec 2 2026: Japan's allergy and its 日 are Japan's. A2: the example in the Guide-facts bullet;
  // rule 27: a plan trip's bar button reads "Phrases", its tile showing the letter of the country the card is open on,
  // so it is no "日 at the right end" — frontend PhraseCard.tsx kind "bar". A1, the photos block's food sentence, is
  // below: FOOD_SENTENCE_START)
  ["(\"one guest has an allium allergy\", not \"your allergy\")", "(\"one traveler has a food allergy\", not \"your allergy\")"],
  ["That card opens from 日 at the right end of the bottom bar, on any screen.", "That card opens from Phrases at the right end of the bottom bar, on any screen."],
  // (reminders at a set time, Dec 12 2026: Scout had told Ken "Wander can't ring her phone or schedule one for a future
  // day" and "The alert has an end time only, no start date". Ken: "I want the answers to be yes!")
  [REMINDER_RULE_WAS, `${REMINDER_RULE_WAS} ${REMINDER_RULE_ADDED}`],
  [SHOW_FROM_RULE_WAS, `${SHOW_FROM_RULE_ADDED} ${SHOW_FROM_RULE_WAS}`],
  [CITING_WAS, CITING_NOW],
  ...GETTING_THERE_SWAPS,
  // (rule 62, Dec 17 2026: a day's notes and photos are one section on its page — frontend DayPage.tsx; Ken: "Adding a
  // picture on TODAY and add notes should be integrated")
  // (a real place on a day, Batch 254: the button's new words, and what the form finds; Japan's line stays as it was)
  ["\"+ Add a plan for this day\": a same-day plan anyone can add (\"Ken and Andy: <a museum> this afternoon\"). It shows on that day for everyone, labelled as added in Wander. It never changes the Guide.",
    "\"+ Add a place or a plan\" (Home's today card ends with it too): a same-day plan anyone can add in their own words, or a real place found with \"Find this place\" (its name, address, hours that day and how far, then on the day its photo, Copy address, Paste in Grab, About this place and directions). It shows on that day for everyone, as added by them. It never changes the plan."],
  ["and say they're on that day's page under \"Photos from the day\" (and in Play the day)", "and say they're on that day's page under \"Notes and photos from the day\" (and in Play the day). Asked how to add a photo or a note themselves, give the screen's own ways first, by their words: \"+ Add photos\" and \"✎ Add a note\" at the top of Today; the writing box on Notes, with \"+ Add photos\" under it; \"+ Add photos\" and \"+ Add a note for this day\" under \"Notes and photos from the day\" on that day's page. Then, in one line, that they can send one to you here. A photo is theirs alone until they open it and tap \"Share with the trip\", turn on \"Share the photos I add\" beside the photos, or ask you"],
];

/** The photos block's food sentence is Japan 2026's own: it names one of that trip's people. A plan trip has
 *  PLAN_FOOD_SENTENCE in its place (Dec 2 2026). The sentence is found by how it starts and ends, so its words are
 *  written in one place only, Scout's prompt; FOOD_SENTENCE_MOST is the most it may run to. */
export const FOOD_SENTENCE_START = "Food and allergies (";
export const FOOD_SENTENCE_END = "confirm with the staff.";
export const FOOD_SENTENCE_MOST = 400;
export const PLAN_FOOD_SENTENCE = "Food and allergies: PHRASE CARD holds this trip's allergy lines, if any. Point out what the photo shows that may contain those foods, say which line on the card to show a server and where it is, and say plainly that a menu photo can't prove what's in a dish — confirm with the staff.";

/** Scout's packing rule (the whole line: Japan's is Japan's own list, Julie's offer, ryokans and bullet trains) and the
 *  one a plan trip has in its place (Nov 24 2026): the checked notes of services/planPacking.ts, country by country. */
export const PACKING_RULE_START = "46f. Packing:";
export const PLAN_PACKING_RULE = `46f. Packing: "what should I pack / bring", "anything I might not think to pack", for the whole trip or for one country → packing_tips, and answer only from what it returns. Its sections come in order, one for each country of this person's own days: name the country with their dates there as given, then its notes, each ONE plain sentence saying what to bring and why, with who says so in a few words (the note's "from"). Give a note's link only when they ask where it comes from. Keep each note's own strength: "may be refused" is never "will be", "some" is never "most", a habit residents report is never a rule, and a town its source doesn't name is never called safe. A note with tieTo is tied to a day only as its tieTo says and only when DAY BY DAY shows it for them, by date ("Sun, Dec 27"), never by Backroads' day number. Asked about one country, give only that country's notes. When it returns weather, that comes first, made exactly as its "how" says: at most three items, and past years are never a forecast. A weather follow-up after it is a weather question: get_weather (rule 46g). The whole answer stays under about 350 words, each note about 25 at most: someone reading on a phone while they pack. Add no items of your own and no general travel advice, and nothing Backroads' own notes already tell them (rain gear, wet-weather shoes, a fleece, long pants, light clothes, passport rules). When it returns noNote, say it in one short line after the notes, as given. Asked about a thing the notes don't cover: "Wander has nothing checked on it"; web_search only if they then ask, and say what you find as found online. Their days are "your" days. Never "checked note" or "checked source" to a person. End with its "end" line, once.`;

/** Scout's rule 55 sends visa, vaccine and health questions to get_travel_advisories: a list from April 2026 whose
 *  sources Wander has never opened (it gives a Cambodian visa's prices). A plan trip is not sent that tool, and has this
 *  in the rule's place (Nov 24 2026, after Scout answered "Do I need a visa for Cambodia?" from that list): the checked
 *  notes of services/planPacking.ts, or "Wander has nothing checked on it" (Batch 234c: "checked note" is never said). */
export const ADVISORY_TOOL = "get_travel_advisories";
export const ADVISORY_RULE_START = "55. Use get_travel_advisories";
export const PLAN_ADVISORY_RULE = `55. Visas, entry papers, vaccines, shots, malaria, medicines at the border, and "what do I need for this trip?": Wander holds only its checked notes, and they come from packing_tips (among them: the Vietnam e-visa on paper, Cambodia's e-Arrival card, medicines, repellent, and what CDC's lists say of malaria). Call packing_tips with notesOnly: true and answer from the note or notes that cover the question, in a few lines, each with who says so; not the whole list, and no closing line. On malaria: what CDC says, as the note has it; a town CDC's lists don't name is said as not named; dengue as the note has it; and whether to take pills is for their doctor or a travel clinic. Never your own view of the risk, and nothing about their route or their riding that the note doesn't say. What no note covers (whether a visa is needed, what it costs, how to apply, which shots to get): say "Wander has nothing checked on it" and give no answer from your own memory, not even as a likely one: a rule or a price remembered may be out of date, and people act on it. Then offer to search; web_search only if they ask, said as found online with the page it came from, and the country's official site named as the place to confirm. Never "checked note" or "checked source" to a person.`;

/**
 * Scout's prompt for a plan trip: today's prompt with the block right after its first paragraph, and the date rule,
 * the sentences that name Japan, the packing rule and the visa-and-health rule replaced. Nothing else changes. If a spot can't be found the
 * prompt has changed under this function, and it says so loudly rather than quietly sending Scout a prompt that says
 * something untrue.
 */
export function planSystemPrompt(base: string): string {
  const gone = () => new Error("Scout's prompt no longer has the spots the plan trip's prompt is made from");
  const firstEnd = base.indexOf("\n\n");
  const start = base.indexOf(GUIDE_DATE_RULE_START);
  if (firstEnd < 0 || start < 0) throw gone();
  const end = base.indexOf("\n", start);
  let withRule = `${base.slice(0, start)}${PLAN_DATE_RULE}${base.slice(end < 0 ? base.length : end)}`;
  for (const [was, now] of SWAPS) {
    if (!withRule.includes(was)) throw gone();
    withRule = withRule.replace(was, () => now);
  }
  // (Maybes: words inside other rules, then whole lines, each from its start to the line's end)
  for (const [was, now] of MAYBES_WORDS) {
    if (!withRule.includes(was)) throw gone();
    withRule = withRule.replace(was, () => now);
  }
  for (const [lineStart, now] of MAYBES_LINES) {
    const at = withRule.indexOf(`\n${lineStart}`);
    if (at < 0) throw gone();
    const lineEnd = withRule.indexOf("\n", at + 1);
    const rest = withRule.slice(lineEnd < 0 ? withRule.length : lineEnd);
    withRule = now === null ? `${withRule.slice(0, at)}${rest}` : `${withRule.slice(0, at + 1)}${now}${rest}`;
  }
  // (the photos block's food sentence: from its first words to its last, whatever Japan's says between them)
  const food = withRule.indexOf(FOOD_SENTENCE_START);
  const foodEnd = food < 0 ? -1 : withRule.indexOf(FOOD_SENTENCE_END, food);
  if (food < 0 || foodEnd < 0 || foodEnd + FOOD_SENTENCE_END.length - food > FOOD_SENTENCE_MOST) throw gone();
  withRule = `${withRule.slice(0, food)}${PLAN_FOOD_SENTENCE}${withRule.slice(foodEnd + FOOD_SENTENCE_END.length)}`;
  // (the packing rule: the whole line, from its number at the start of a line to the line's end)
  const pack = withRule.indexOf(`\n${PACKING_RULE_START}`);
  if (pack < 0) throw gone();
  const packEnd = withRule.indexOf("\n", pack + 1);
  withRule = `${withRule.slice(0, pack + 1)}${PLAN_PACKING_RULE}${withRule.slice(packEnd < 0 ? withRule.length : packEnd)}`;
  // (the visa-and-health rule: the whole line, the same way)
  const adv = withRule.indexOf(`\n${ADVISORY_RULE_START}`);
  if (adv < 0) throw gone();
  const advEnd = withRule.indexOf("\n", adv + 1);
  withRule = `${withRule.slice(0, adv + 1)}${PLAN_ADVISORY_RULE}${withRule.slice(advEnd < 0 ? withRule.length : advEnd)}`;
  return `${withRule.slice(0, firstEnd)}\n\n${PLAN_BLOCK}${withRule.slice(firstEnd)}`;
}

/** The three tool descriptions that name Japan's clock, yen or Japan's dates, and what a plan trip is told instead (Nov 17 2026) */
const TOOL_WORDS: { tool: string; field: string; now: string }[] = [
  { tool: "tell_everyone", field: "until", now: "That day's own clock, YYYY-MM-DDTHH:MM, when its moment has passed (a bus leaving at 8:15 tomorrow → that time). Only for a message about a moment; otherwise leave out (it shows for 3 days)." },
  { tool: "add_expense", field: "currency", now: "Only the currency they said: JPY (yen) or USD (dollars). Leave out when they said none." },
  { tool: "get_weather", field: "dates", now: "The trip's dates, YYYY-MM-DD (today if none). Up to 16." },
  { tool: "get_weather", field: "town", now: "Only for a town that isn't where the plan has them, or one their day passes through. The town's own name, in one of the trip's countries: for a sight (a temple, a bay), the town people stay in to see it." },
  { tool: "get_weather", field: "hours", now: "Hours on that day's own clock (with town, the town's), 0–23, both included: { from: 13, to: 18 } for 1 to 6 PM. For a question about part of a day ('this afternoon', 'from 1 to 6', 'when we ride')." },
];

/** A tool's own words that name Japan, and what a plan trip is told instead (Nov 23 2026). `has`: words of Japan's that
 *  must still be there, so a change to the shared words is noticed here. */
const TOOL_OWN_WORDS: { tool: string; has: string; now: string }[] = [
  { tool: "get_weather", has: "With town: any other town in Japan on those days",
    now: "Wander's own forecast: the one the day pages and Home show, for the person asking, in every country of the trip. For each day: where they sleep that night (their hotel), and where the plan takes them that day when that's somewhere else (a day trip, or where a travel day starts); the temperatures, the chance of rain and how much, the hours rain is most likely (up to 3 days out), and how sure. Use for ANY weather question about the trip's days: today, tonight, tomorrow, this week, 'do I need an umbrella', 'will it be cold in the north'. With town: any other town in the trip's countries on those days, including one their day passes through (where a ride, walk or tour goes). With hours: the temperature and chance of rain hour by hour for that part of the day, and how far Europe's and the US forecasts run from it. A day more than 16 days ahead has no forecast yet: it comes with what that week was like there in past years." },
  // (Nov 24 2026: Japan's words are "what Americans wish they'd brought to Japan")
  { tool: "packing_tips", has: "wish they'd brought to Japan",
    now: "Wander's checked packing notes for this trip: for each country of the asker's own days, what to bring and why, each with who says so and a link to the page, and the weather where they sleep (the forecast when the days are near, past years when they are far off). Use when someone asks what to pack or bring, for the whole trip or for one country, and for a question about a visa, an entry paper, vaccines, malaria or medicines (then with notesOnly)." },
];

/** A few words inside a tool's own words that name Japan or a person, and what a plan trip is told instead (Dec 2 2026,
 *  the phrase card). `field`: one of its properties; none = the tool's own description. `was` must still be there. */
const TOOL_PARTS: { tool: string; field?: string; was: string; now: string }[] = [
  { tool: "add_phrase", field: "script", was: "('Allium allergy' → a polite written statement)", now: "('Vegetarian' → a polite written statement)" },
  // (Dec 15 2026: a line in any of the card's languages)
  { tool: "add_phrase", was: "Add a line to the shared trip phrase card.", now: "Add a line to the shared trip phrase card, on the tab of one country (country)." },
  { tool: "add_phrase", was: "'how do you say X in Japanese'", now: "'how do you say X in Vietnamese' (or Khmer, or Japanese)" },
  // (Dec 17 2026: Maybes left Wander, and its screen with it)
  // (Batch 239: Budget, so "who pays next?" ends on a button to where a payment is added)
  { tool: "show_in_wander", was: "a day (by date), a city's ideas, Now,", now: "a day (by date), Now, Budget (who pays next, and where a payment is added)," },
  { tool: "arrange_my_phrases", was: "Change the phrase card (the 日 card):", now: "Change the phrase card (it opens from Phrases in the bottom bar and has a tab for each country of the trip):" },
];

/** What arrange_my_phrases takes on a plan trip only: the card has a tab for each country */
const CARD_COUNTRY = { type: "string", enum: ["japan", "vietnam", "cambodia"], description: "which tab of the card; leave out when they didn't say" };
/** What add_phrase takes on a plan trip only: the tab the line goes on, and how a Vietnamese or a Khmer line is written
 *  (Ken, Dec 15 2026: "wander should be able to add phrases in all languages"). The tool's other words are Japan's. */
export const ADD_COUNTRY = { type: "string", enum: ["japan", "vietnam", "cambodia"], description: "The tab the line goes on: the country whose language the line is in. The country they are in that day (RIGHT NOW) unless they name a language or a country. The other fields are described for Japanese. For vietnam: romaji is the Vietnamese itself, with every tone and vowel mark ('Nhà vệ sinh ở đâu?'); pronunciation sounds it out as the card's own ('Xin chào' → 'Sin chow'); script is the same Vietnamese again, always, so it can be shown. For cambodia: romaji is the Khmer in plain Latin letters as the card's own ('Orkun'), never Khmer script; pronunciation sounds it out for an English speaker and is never the romaji's letters again: whole syllables that read only one way, hyphens inside a word, no apostrophe standing for a vowel ('Orkun' → 'Aw-koon'); script is the same line in Khmer script, always. A line to SHOW, in either: script is the polite written Vietnamese or Khmer, romaji is what it says in plain English, sentence for sentence, and followUps are in that language too." };

/** A line to say on the card, changed for everyone: a plan trip's only (Ken, Dec 17 2026, in Hanoi. Scout had told him
 *  it could add a line and nothing else: "No. Why can't you change them. I will fix your code if you cannot.").
 *  services/phrasePrefs changeOnTabs. Japan's tools stay as they were. */
export const CHANGE_PHRASE = {
  name: "change_phrase",
  description: "Change a line to say that is already on the phrase card, on everyone's card: how it is sounded out, or its words ('the Khmer for delicious isn't clear, fix it', 'make thank you easier to read', 'that should be cảm ơn', 'put it back the way it was'). Works on every tab, and on the card's everyday lines as well as the ones added on the trip. Find the line in PHRASE CARD. What it said before is kept, and original puts it back as first written. Not for a line to show or a sign's words, which have no sounding-out.",
  input_schema: { type: "object" as const, properties: {
    tripId: { type: "string" },
    phrase: { type: "string", description: "The line, by its English title or its own words as PHRASE CARD has them ('Delicious!', 'Orkun')" },
    country: { type: "string", enum: ["japan", "vietnam", "cambodia"], description: "The tab the line is on. Give it whenever you know it: the same title is on more than one tab ('Hello')." },
    pronunciation: { type: "string", description: "The new sounding-out for an English speaker: whole syllables read only one way, hyphens inside a word ('Aw-koon'), no apostrophe standing for a vowel; a few words after a spelling that reads two ways ('Bow nyew? Bow rhymes with cow'). Latin letters only. Leave out to keep it as it is." },
    words: { type: "string", description: "The line's own words, only when they are what is being changed: Vietnamese with every tone and vowel mark; Khmer or Japanese in plain Latin letters, never their script. Leave out to keep them as they are." },
    original: { type: "boolean", description: "true to put the line back as first written; give no pronunciation or words with it." },
  }, required: ["tripId", "phrase"] },
};

/** What add_same_day_plan takes on a plan trip only (Batch 251, Dec 25 2026: a booking a traveler tells Scout goes on its
 *  day for everyone, as added by them; Ken, Dec 17: "Yes on a person adding own info. Telling scout is a yes."). Japan's
 *  tools stay as they were: routes/chat.ts reads both inputs, and sends Ken both lines only on a plan trip. */
export const SAME_DAY_BOOKING = { type: "string", enum: ["flight", "stay", "other"], description: "Only when the line is a booking the person gave you (a flight, a stay at a hotel, or another booking such as a tour), after you read it back and they said yes." };
export const SAME_DAY_DIFFERS = { type: "string", description: "Only when DAY BY DAY already has this booking and what they told you differs (another time, flight number, hotel or day): the plan's own line for it, word for word from DAY BY DAY. Ken is sent both." };
export const SAME_DAY_BOOKING_WORDS = " A booking someone gives you (a flight, a hotel, a tour they booked) also goes here, with booking set, only after you read it back and they said yes. Its words open with whose it is and never hold a confirmation code, a ticket number, a price or a card.";
/** A real place on a day (Batch 254, Dec 26 2026): add_same_day_plan takes the place lookup_place found, by its id, and
 *  the line is the very one the day's form adds; lookup_place takes the day and the time, and answers in the form's words.
 *  Japan's tools stay as they were. */
export const SAME_DAY_PLACE = { type: "string", description: "The placeId lookup_place gave, when the plan is to go to that place. Its name, address, hours, photo and directions then show on the day. Only after you read the place back and they said yes." };
/** (round two: Scout saved "…, at 3:00 PM" with the time 15:00, and the day showed the time twice) */
export const SAME_DAY_TEXT_WORDS = " Never the time in these words when time is given: the day shows the time beside them.";
const LOOKUP_TRIP = { type: "string" };
const LOOKUP_DATE = { type: "string", description: "YYYY-MM-DD, the day they mean (today unless they say otherwise): the hours given are that day's." };
const LOOKUP_TIME = { type: "string", description: "HH:MM 24-hour, when they gave a time: says whether it is closed then and what the plan has near that time." };
export const LOOKUP_PLACE_WORDS = " On this trip it gives the place's placeId, its hours that day (hoursWords), how far it is (howFar, from where they are when you have it, else that night's hotel), and, with a time, closedWords and planNear. When more than one place nearby has that name it gives choose and matches (each with its street, howFar, hoursWords, and with a time closedWords) in place of one place. A Google Maps link they paste goes in query as it is.";

/** What packing_tips takes on a plan trip only: the notes alone, for a question about one thing (rule 55) */
const NOTES_ONLY = { type: "boolean", description: "true for a question about one thing (a visa, an entry paper, medicines, malaria, a dress rule): the checked notes alone, without the weather." };

/** Reminders at a set time, a plan trip's only (Ken, Dec 12 2026, when Scout told him it couldn't remind Larisa on her
 *  phone or hold a message until the 23rd: "I want the answers to be yes!"). Japan's tools stay as they were. */
const REMIND_AT = { type: "string", description: "A reminder on their phones at a set time: the date and time on that day's own clock, YYYY-MM-DDTHH:MM ('remind Larisa on Dec 24' → 2026-12-24T08:00; a day with no hour is 8:00 AM). Only when they ask to be reminded at a time or on a day. Rule 46c." };
const KEEP_FOR_BORDER = { type: "string", description: "When the paper is shown at a country's immigration or customs on arriving there (a visa or e-visa, an entry permit, an arrival card, a pre-arrival or customs declaration, or the QR code for one): that country's name in English, \"Vietnam\", \"Cambodia\", \"Japan\". Leave out for anything else." };
const KEEP_FOR_BORDER_WORDS = "A paper for a border (border: the country) is kept for them alone, whoever they share papers with, its printed words aren't kept (leave text empty), and never a visa, application or document number in its title or summary. Home shows it in the days before they land there and at the landing, and it opens with no signal; say so.";
const SHOW_FROM = { type: "string", description: "Shown from this time on, not before: the date and time on that day's own clock, YYYY-MM-DDTHH:MM ('tell everyone on the 23rd…' → 2026-12-23T08:00; a day with no hour is 8:00 AM). Only when they ask for it to wait; otherwise leave out (it shows from now). Its 3 days count from then. Rule 63." };
export const SET_TODO_REMINDER = {
  name: "set_todo_reminder",
  description: "Set, change or take off the reminder on a to-do already on the Actions screen ('remind her on the 24th', 'push it to her phone', 'make it the 23rd instead'). Find it with get_todos. Rule 46c.",
  input_schema: { type: "object" as const, properties: {
    tripId: { type: "string" }, todoId: { type: "string" },
    remindAt: { type: "string", description: "The date and time on that day's own clock, YYYY-MM-DDTHH:MM (a day with no hour is 8:00 AM); empty to take the reminder off." },
  }, required: ["tripId", "todoId", "remindAt"] },
};

/** A paper already kept, put on (or taken off) Home's "Papers for immigration in …" — the screen's "Not for immigration",
 *  and the other way (Batch 189, Dec 12 2026) */
export const PAPER_FOR_BORDER = {
  name: "paper_for_border",
  description: "Put one of their own papers already kept (THEIR PAPERS) on Home's papers for a country's immigration, or take it off ('the QR I kept is for Japan's immigration', 'that's not a visa'). Only papers they kept. Put on: it becomes theirs alone, and its printed words aren't kept; Home shows it in the days before they land there and at the landing, and it opens with no signal. Taken off: it stays with their papers in Notes.",
  input_schema: { type: "object" as const, properties: {
    tripId: { type: "string" }, paperId: { type: "string" },
    border: { type: "string", description: "The country's name in English (\"Vietnam\", \"Cambodia\", \"Japan\"); empty to take it off." },
  }, required: ["tripId", "paperId", "border"] },
};

/** Places of a kind near a hotel in the plan, from Google's place search around the hotel's own point (Batch 234i, Dec 20
 *  2026): a plan trip's only. Two rules about streets moved the fault each time, because Scout built "where" from a web
 *  search's snippets; this is the source that is true. Never the phone's position: services/planHotelNear.ts. */
export const PLACES_NEAR_HOTEL = {
  name: "places_near_hotel",
  description: "Find real places of a kind near a hotel in the plan, from Google: tonight's hotel for the person asking, as RIGHT NOW gives it, or a hotel in WHERE EVERYONE SLEEPS that they named. Each with how far and which way from the hotel, whether it's open now and its rating. Use it for 'what's near the hotel?', 'coffee near our hotel', 'things to see around the hotel'. It measures from the hotel, never from their phone: for where they are standing, places_near_me.",
  input_schema: { type: "object" as const, properties: {
    kind: { type: "string", description: "What to look for, in a few English words: 'things to see', 'coffee', 'restaurant', 'pharmacy'" },
    hotel: { type: "string", description: "Only when they named a hotel that isn't tonight's: its name as WHERE EVERYONE SLEEPS has it. Leave out for tonight's." },
  }, required: ["kind"] },
};

/** Scout's story of their trip (Batch 264; the tool of Batch 259's summaries, its name and its place in the list kept:
 *  with_no_signal hangs on its index): a plan trip's only. Scout starts the telling and gives the button to it, or reads
 *  one told stretch to answer from; the story is never written in the chat. */
export const TRIP_SUMMARY = {
  name: "trip_summary",
  description: "Scout's story of the asker's trip, kept under Notes as \"Scout's story of your trip\". Scout tells each finished day from the plan, their notes and their photos; today is told once it is over. Use it when they ask Scout to tell, write up or summarize their trip or some days of it ('tell the story of my trip so far', 'write up our days in Hué'). write starts the telling of every finished day not yet told, which takes a few minutes, and answers with the button to the story. read gives the told words of one stretch of a few days, the one holding `day` or else the last one told, for you to answer from. version starts a new version of the whole story in about the words they asked for ('tell my trip in about 200 words, lively'), written new from the story in about a minute and kept beside the others, and answers with the button to it. versions lists the versions there are. Never write the story or a version in the chat.",
  input_schema: { type: "object" as const, properties: {
    tripId: { type: "string" },
    do: { type: "string", enum: ["write", "read", "version", "versions"], description: "write: tell every finished day not yet told; read: the told words of the days asked; version: a new version in about `words` words; versions: the versions there are." },
    day: { type: "string", description: "do = read: YYYY-MM-DD, a day they asked about. Leave it out for the last days told." },
    words: { type: "integer", description: "do = version: about how many words they asked for." },
    voice: { type: "string", enum: ["plain", "lively"], description: "do = version: lively only when they asked for more life; plain otherwise." },
    background: { type: "boolean", description: "do = version: false only when they asked for no background about famous places." },
  }, required: ["tripId", "do"] },
};

/** "With no signal ›" under Scout's answer (Batch 263): a plan trip's only. It opens the sheet that says what this phone
 *  keeps with no signal (frontend components/PhoneHolds.tsx); it changes nothing. */
export const WITH_NO_SIGNAL = {
  name: "with_no_signal",
  description: "Put the button 'With no signal ›' under your answer. On their phone it opens a sheet saying what this phone keeps for them with no signal (the plan from today on, their notes, their papers, papers for immigration, the phrase card) and when Wander brought it up to date. Use it to end any answer about having things with them where there is no signal, or about setting that up. It only shows; it changes nothing.",
  input_schema: { type: "object" as const, properties: {}, required: [] as string[] },
};

/** The tools Scout is sent on a plan trip: a copy with those descriptions changed, and without the April advisory list
 *  (its sources were never opened: ADVISORY_TOOL), and without Maybes' tools (MAYBES_TOOLS). The shared array is never touched. */
export function planTools<T extends { name: string }>(offered: T[]): T[] {
  const out = planToolsChanged(offered);
  // (reminders: add_todo's time, tell_everyone's start, and the tool for a to-do already there, after add_todo)
  const at = out.findIndex((t) => t.name === "add_todo");
  if (at >= 0 && !out.some((t) => t.name === SET_TODO_REMINDER.name)) out.splice(at + 1, 0, SET_TODO_REMINDER as unknown as T);
  // (a line on the card changed: after the tool that arranges it)
  const ar = out.findIndex((t) => t.name === "arrange_my_phrases");
  if (ar >= 0 && !out.some((t) => t.name === CHANGE_PHRASE.name)) out.splice(ar + 1, 0, CHANGE_PHRASE as unknown as T);
  const kp = out.findIndex((t) => t.name === "keep_paper");
  if (kp >= 0 && !out.some((t) => t.name === PAPER_FOR_BORDER.name)) out.splice(kp + 1, 0, PAPER_FOR_BORDER as unknown as T);
  // (places near the hotel: after the one that measures from the phone, as the others follow theirs)
  const pn = out.findIndex((t) => t.name === "places_near_me");
  if (pn >= 0 && !out.some((t) => t.name === PLACES_NEAR_HOTEL.name)) out.splice(pn + 1, 0, PLACES_NEAR_HOTEL as unknown as T);
  // (Scout's story of their trip: after the tool that reads their notes; Batch 259, the story since Batch 264)
  const gn = out.findIndex((t) => t.name === "get_my_notes");
  if (gn >= 0 && !out.some((t) => t.name === TRIP_SUMMARY.name)) out.splice(gn + 1, 0, TRIP_SUMMARY as unknown as T);
  // (the button to "With no signal": after the summary's tool; Batch 263)
  const ts = out.findIndex((t) => t.name === TRIP_SUMMARY.name);
  if (ts >= 0 && !out.some((t) => t.name === WITH_NO_SIGNAL.name)) out.splice(ts + 1, 0, WITH_NO_SIGNAL as unknown as T);
  return out.map((t) => {
    if (t.name !== "add_todo" && t.name !== "tell_everyone" && t.name !== "keep_paper" && t.name !== "add_same_day_plan" && t.name !== "lookup_place") return t;
    const copy: any = JSON.parse(JSON.stringify(t));
    if (!copy.input_schema?.properties) throw new Error(`Scout's tool ${t.name} no longer takes anything`);
    // (a booking told to Scout: on its day for everyone, after a read-back and their yes; both lines to Ken where it
    // differs from the plan's own. Batch 251. A real place, by the id lookup_place gave: Batch 254)
    if (t.name === "add_same_day_plan") {
      copy.input_schema.properties.booking = SAME_DAY_BOOKING;
      copy.input_schema.properties.differsFromPlan = SAME_DAY_DIFFERS;
      copy.input_schema.properties.placeId = SAME_DAY_PLACE;
      // (the time goes in time alone: the day draws it beside the words; round two of Batch 254)
      copy.input_schema.properties.text = { ...copy.input_schema.properties.text, description: `${copy.input_schema.properties.text?.description ?? ""}${SAME_DAY_TEXT_WORDS}` };
      // (the place's own words are on placeId and in PLAN_BLOCK: the description stays as Batch 251 held it)
      copy.description = `${copy.description}${SAME_DAY_BOOKING_WORDS}`;
      return copy as T;
    }
    // (the day and the time the place is wanted for, and the trip: Batch 254)
    if (t.name === "lookup_place") {
      copy.input_schema.properties.tripId = LOOKUP_TRIP;
      copy.input_schema.properties.date = LOOKUP_DATE;
      copy.input_schema.properties.time = LOOKUP_TIME;
      copy.description = `${copy.description}${LOOKUP_PLACE_WORDS}`;
      return copy as T;
    }
    // (a paper for a border: Home shows it on the way there, from the phone's own copy; Ken, Dec 12 2026. Kept by Scout
    // too: his first two, the Vietnam pre-arrival QR codes, were)
    if (t.name === "keep_paper") { copy.input_schema.properties.border = KEEP_FOR_BORDER; copy.description = `${copy.description} ${KEEP_FOR_BORDER_WORDS}`; }
    else if (t.name === "add_todo") copy.input_schema.properties.remindAt = REMIND_AT;
    else {
      copy.input_schema.properties.from = SHOW_FROM;
      if (!String(copy.description).includes("the next time they open Wander,")) throw new Error("Scout's tool tell_everyone no longer says \"the next time they open Wander,\"");
      copy.description = String(copy.description).replace("the next time they open Wander,", () => "the next time they open Wander (with from: the first time after then, never before),");
    }
    return copy as T;
  });
}
function planToolsChanged<T extends { name: string }>(offered: T[]): T[] {
  return offered.filter((t) => t.name !== ADVISORY_TOOL && t.name !== MAYBES_READ_TOOL && !MAYBES_TOOLS.includes(t.name)).map((t) => {
    const mine = TOOL_WORDS.filter((x) => x.tool === t.name);
    const own = TOOL_OWN_WORDS.find((x) => x.tool === t.name);
    const parts = TOOL_PARTS.filter((x) => x.tool === t.name);
    if (!mine.length && !own && !parts.length) return t;
    const copy: any = JSON.parse(JSON.stringify(t));
    for (const { field, was, now } of parts) {
      const holder = field ? copy.input_schema?.properties?.[field] : copy;
      if (typeof holder?.description !== "string" || !holder.description.includes(was)) throw new Error(`Scout's tool ${t.name} no longer says "${was}"`);
      holder.description = holder.description.replace(was, () => now);
    }
    if (t.name === "show_in_wander") {
      const props = copy.input_schema?.properties;
      if (!Array.isArray(props?.target?.enum) || !props.target.enum.includes("ideas") || !props.city || !props.markedBy) throw new Error("Scout's tool show_in_wander no longer has its ideas screen");
      props.target.enum = [...props.target.enum.filter((x: string) => x !== "ideas"), "budget"];
      delete props.city;
      delete props.markedBy;
    }
    if (t.name === "arrange_my_phrases") {
      if (!copy.input_schema?.properties) throw new Error("Scout's tool arrange_my_phrases no longer takes anything");
      copy.input_schema.properties.country = CARD_COUNTRY;
    }
    if (t.name === "add_phrase") {
      if (!copy.input_schema?.properties || !Array.isArray(copy.input_schema.required)) throw new Error("Scout's tool add_phrase no longer takes anything");
      copy.input_schema.properties.country = ADD_COUNTRY;
      copy.input_schema.required = [...copy.input_schema.required, "country"];
    }
    for (const { field, now } of mine) {
      if (!copy.input_schema?.properties?.[field]) throw new Error(`Scout's tool ${t.name} no longer has "${field}"`);
      copy.input_schema.properties[field].description = now;
    }
    if (own) {
      if (typeof copy.description !== "string" || !copy.description.includes(own.has)) throw new Error(`Scout's tool ${t.name} no longer says "${own.has}"`);
      copy.description = own.now;
    }
    if (t.name === "packing_tips") {
      if (!copy.input_schema?.properties) throw new Error("Scout's tool packing_tips no longer takes anything");
      copy.input_schema.properties.notesOnly = NOTES_ONLY;
    }
    return copy as T;
  });
}
