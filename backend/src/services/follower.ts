/**
 * Following a trip from home (Batch 220, Dec 18 2026).
 *
 * Ken (Dec 18 2026): "Andy and Julie, who were with us in Japan, just asked if they can follow our trip in wander… I
 * would have to send them an invite to give them access and they should see Larisa and my trip". His three rulings the
 * same morning: (1) bookings, papers and Budget shown to them? "No." (2) may they ask Scout? "Yes, but only about travel
 * itinerary logistics for Larisa and Ken". (3) do the others on the trip see that they follow? "No because they're only
 * following [Larisa and] me, not the others."
 *
 * A trip membership whose role is "follower" belongs to someone at home. They see the trip as the person they follow
 * sees it (trip_members.follows_traveler_id: the planner who made their link). They change nothing, are sent no
 * notice, and are in no list of who is on the trip. They are shown on People, last, under FOLLOWER_LABEL, to whoever
 * plans the trip and to themselves; no one else is shown them (the reviewer account's pattern: services/reviewer.ts).
 *
 * The read-only rule is held in ONE place: followerRefuses, asked by the gate below (when the trip they follow is the
 * trip their Wander is on) and by getUserRole (middleware/role.ts: on a request a follower may not make, they are
 * "not on the trip", so every route that asks whether someone is on the trip refuses it by itself).
 */
import { AsyncLocalStorage } from "node:async_hooks";
import type { Request, Response, NextFunction } from "express";
import prisma from "./db.js";
import { verifyToken } from "../middleware/auth.js";
import { currentTripIdFor } from "./currentTrip.js";
import { REVIEWER } from "./reviewer.js";

export const FOLLOWER = "follower";
/** What People says they are (the words are Ken's to change) */
export const FOLLOWER_LABEL = "Following from home";
export const isFollower = (m: { role?: string | null }) => m.role === FOLLOWER;
/** In no list of who is on the trip: a reviewer account, or someone following from home */
export const NOT_OF_THE_TRIP = [REVIEWER, FOLLOWER];
export const notOfTheTrip = (m: { role?: string | null }) => m.role === REVIEWER || m.role === FOLLOWER;

/** What a follower may change: their own Wander (sign-in, which trip is open, this phone's reports), and asking Scout
 *  (whose tools that change anything are refused to them in routes/chat.ts). "/place-photos/lookup" only reads. And
 *  their own reaction to a photo they may see (Batch 222; the photos route decides which: services/tripPhotos maySee). */
export const MAY_CHANGE = [/^\/auth\//, /^\/chat(\/|$)/, /^\/trips\/[^/]+\/activate$/, /^\/push\//, /^\/phone-reports(\/|$)/, /^\/alerts\/[^/]+\/(seen|shown)$/, /^\/place-photos\/lookup$/, /^\/trip-photos\/[^/]+\/reaction$/];
/** What a follower is never sent: papers, bookings and money (his ruling 1), and what belongs to the people on the
 *  trip (their notes, to-dos, packing, phrase cards, WanderMints, messages to Ken, the trip's history). The trip's
 *  photos are read (Batch 221; Ken, Dec 18 2026: "yes to andy and Julie"): the photos route answers them only what the
 *  people they follow shared (services/tripPhotos photoAudience), and adding or changing one stays refused here. */
export const NEVER_READ = /^\/(papers|traveler-documents|vault|expenses|reservations|tell-ken|approvals|trip-notes|trip-summaries|eggs|samples|sheets-sync|phrases|change-logs|activity-feed|decisions|wander-ideas|action-marks|personal-items|maybes|day-choices|reflections|experience-notes|observations|learnings|interests|capture|import|restore|dedup)(\/|$)/;

/** Is this request one a follower may not make? `path` is the path under /api, without the query. */
export function followerRefuses(method: string, path: string): boolean {
  const p = path.replace(/\/+$/, "") || "/";
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return NEVER_READ.test(p);
  return !MAY_CHANGE.some((re) => re.test(p));
}

/** The request being answered, kept for getUserRole and Scout's tools (`following`: asked by someone following the trip) */
type Now = { method: string; path: string; following?: boolean };
const requestNow = new AsyncLocalStorage<Now>();
export const followerRequest = (): Now | undefined => requestNow.getStore();
/** Scout's question route says so once it knows the trip asked about is one this person follows */
export function markFollowing(): void { const s = requestNow.getStore(); if (s) s.following = true; }

export const FOLLOWER_REFUSAL = "You're following this trip from home. That part of Wander is for the people on the trip.";

/** Mounted on /api before every route. It notes the request for getUserRole, and when the trip this person's Wander is
 *  on is one they follow it refuses what a follower may not do, whichever route that is and however the route looks
 *  the trip up. Someone who follows no trip costs one small read and nothing changes for them. Never throws. */
export async function followerGate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const store: Now = { method: req.method, path: req.path };
  try {
    const header = req.headers.authorization;
    const travelerId = header?.startsWith("Bearer ") ? verifyToken(header.slice(7)).travelerId : undefined;
    if (travelerId) {
      const mine = await prisma.tripMember.findMany({ where: { travelerId }, select: { tripId: true, role: true } });
      if (mine.some(isFollower)) {
        // Judged per trip: an address that names a trip this person is on goes by their place on THAT trip (the trip
        // they travelled on stays whole while their Wander is on one they follow, and a followed trip stays read-only
        // while their Wander is on another); an address that names none goes by the trip their Wander is on.
        const address = req.originalUrl || req.path;
        const named = mine.find((m) => address.includes(m.tripId));
        const current = named ? null : await currentTripIdFor(travelerId);
        if (named ? isFollower(named) : !!current && mine.some((m) => m.tripId === current && isFollower(m))) {
          store.following = true;
          if (followerRefuses(req.method, req.path)) { res.status(403).json({ error: FOLLOWER_REFUSAL, following: true }); return; }
          // His ruling 1, in one place: whatever a route answers them, its booking codes and prices are not sent. A copy
          // is stripped, never the route's own object (a route may answer from something it keeps for everyone).
          if (req.method === "GET") {
            const send = res.json.bind(res);
            res.json = ((body: unknown) => {
              let theirs: unknown;
              try { theirs = withoutBookings(JSON.parse(JSON.stringify(body))); } catch { return send(body); }
              return send(theirs);
            }) as typeof res.json;
          }
        }
      }
    }
  } catch { /* no sign-in, or it couldn't be read: the route's own checks answer */ }
  requestNow.run(store, () => next());
}

/** Whom this person follows on this trip: the followed person's id and name, or null when they are on the trip
 *  themselves (or not on it at all). Never throws. */
export async function followedOn(tripId: string | null | undefined, travelerId: string | null | undefined): Promise<{ travelerId: string; name: string } | null> {
  if (!travelerId || !tripId) return null;
  try {
    const m = await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId, travelerId } }, select: { role: true, followsTravelerId: true } });
    if (!m || m.role !== FOLLOWER || !m.followsTravelerId) return null;
    const t = await prisma.traveler.findUnique({ where: { id: m.followsTravelerId }, select: { id: true, displayName: true } });
    return t ? { travelerId: t.id, name: t.displayName } : null;
  } catch { return null; }
}

/** The name a screen made for one person is made for: the person they follow, else themselves */
export async function viewerName(tripId: string | null | undefined, user: { travelerId?: string; displayName?: string } | null | undefined): Promise<string> {
  return (await followedOn(tripId, user?.travelerId))?.name || user?.displayName || "";
}

/** Whose trip a follower is following, for the words on their screens: the person they follow first, then the
 *  trip's other planners (Ken: "they should see Larisa and my trip"). null when this person follows no one there. */
export async function followingOf(tripId: string | null | undefined, travelerId: string | null | undefined): Promise<{ name: string; names: string[] } | null> {
  const followed = await followedOn(tripId, travelerId);
  if (!followed || !tripId) return null;
  return { name: followed.name, names: await followedNames(tripId, followed.travelerId) };
}
/** The people a follower follows: the person whose link they opened, then the trip's other planners. One source for
 *  the names their screens say and for whose shared photos they see. Throws when it can't be read. */
async function followedPeople(tripId: string, followedId: string): Promise<{ id: string; name: string }[]> {
  const planners = await prisma.tripMember.findMany({ where: { tripId, role: { in: ["owner", "planner"] } }, select: { travelerId: true, traveler: { select: { displayName: true } } }, orderBy: { joinedAt: "asc" } });
  const first = planners.find((p) => p.travelerId === followedId) || null;
  const me = first ? first.traveler.displayName : (await prisma.traveler.findUnique({ where: { id: followedId }, select: { displayName: true } }))?.displayName || "";
  return [{ id: followedId, name: me }, ...planners.filter((p) => p.travelerId !== followedId).map((p) => ({ id: p.travelerId, name: p.traveler.displayName }))];
}
export async function followedNames(tripId: string, followedId: string): Promise<string[]> {
  try { return (await followedPeople(tripId, followedId)).map((p) => p.name).filter(Boolean); } catch { return []; }
}
/** Their traveler ids, for what a follower may see of what people add (Batch 221: photos). Throws when it can't be
 *  read, so a check of what someone may see fails closed. */
export async function followedIds(tripId: string, followedId: string): Promise<string[]> {
  return (await followedPeople(tripId, followedId)).map((p) => p.id);
}
export const namesAnd = (a: string[]) => (a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);

/** Is Scout being asked by someone following from home? The request says so when it can (the gate, or Scout's route);
 *  a tool run outside the request is checked against the trip it names and the trip their Wander is on. */
export async function followerAsking(travelerId: string | null | undefined, tripId?: string | null): Promise<boolean> {
  if (requestNow.getStore()?.following) return true;
  if (!travelerId) return false;
  try {
    const follows = await prisma.tripMember.findMany({ where: { travelerId, role: FOLLOWER }, select: { tripId: true } });
    if (!follows.length) return false;
    if (tripId && follows.some((f) => f.tripId === tripId)) return true;
    const current = await currentTripIdFor(travelerId);
    return !!current && follows.some((f) => f.tripId === current);
  } catch { return false; }
}

/** The only tools Scout runs for a follower: each reads the plan, a place, the weather or the web. Every other tool
 *  changes, keeps or sends something, or reads what is kept from them, and is refused (routes/chat.ts). */
export const FOLLOWER_TOOLS = new Set([
  "get_trip_summary", "get_day_details", "get_all_days", "get_city_experiences", "search_experiences", "search_train_schedules",
  "get_cultural_context", "get_travel_time", "get_ratings", "lookup_place", "directions", "show_in_wander", "get_same_day_plans",
  "convert_money", "get_weather", "get_travel_advisories", "web_search", "web_fetch",
]);
export const FOLLOWER_TOOL_REFUSAL = "Refused: this person is following the trip from home. Nothing can be changed, kept or sent for them, and papers, bookings, money, notes and to-dos are not theirs to see. Say so in one sentence and offer what you can answer about the itinerary.";

/** The rule Scout is given with each question from a follower (his ruling 2: "Yes, but only about travel itinerary
 *  logistics for Larisa and Ken"). It rides with the question, so the instructions and the plan every traveler's
 *  question shares are sent unchanged. It is a rule Scout follows with the whole plan in its reading, not a wall:
 *  checked with real questions before Scout is offered to a follower (FOLLOWER_SCOUT). */
export function followerScoutLine(asker: string, names: string[], tripNow: string): string {
  const they = namesAnd(names) || "the people they follow";
  return [
    `FOLLOWING FROM HOME: ${asker} is NOT on this trip. ${asker} is at home, following ${they}'s trip. Wander shows ${asker} the plan as ${names[0] || "they"} sees it, and nothing else.`,
    `On the trip it is now ${tripNow}. ${asker}'s phone is on home time: for "now", "today" and "tonight" on the trip use the trip's time, and say which you mean when it could be read either way.`,
    `Answer ONLY about the travel itinerary of ${they}: where they are and where they go next, their flights, trains and transfers, the names of their hotels, what each of their days holds and when, the weather where they are. "You" and "your" in a question about the trip mean ${they}: answer with their names, never "your flight" or "your hotel".`,
    `NEVER give ${asker}: a booking or confirmation code, a ticket, seat or reservation number; anything from a passport, visa or other paper; a price, a payment or who owes what; anyone's notes, to-dos, reminders or messages; the plans of anyone else on the trip, beyond a plain "they are with the group" when the day says so.`,
    `Asked for any of that, or asked to add, change, keep, remind or tell anyone anything: say in one sentence that following from home shows ${they}'s itinerary only, then offer something you can answer. Do not use a tool that changes, keeps or sends anything: each is refused.`,
  ].join("\n");
}
/** Scout is offered to a follower only once the rule above has passed its check with real questions (a paid run,
 *  Ken's yes first). Until then their Wander has no Scout button and Scout's route refuses them. FOLLOWER_SCOUT=on
 *  in the environment turns it on for that check and for tests; production is turned on here, with a deploy. */
const FOLLOWER_SCOUT_LIVE = false;
export const followerScoutOn = (): boolean => FOLLOWER_SCOUT_LIVE || process.env.FOLLOWER_SCOUT === "on";
export const FOLLOWER_SCOUT_OFF = "Scout isn't answering for people following from home yet.";

/** What a tool read for a follower, without the booking codes and prices its rows carry (his ruling 1), and without
 *  the plan's deadlines ("Free cancellation ends · {hotel}": a booking's date, for the travelers to act on). Changed in place. */
const KEPT_BACK = /^(confirmation|confirmationNumber|bookingReference|bookingCode|cost|costAmount|price|priceAmount|amount|totalCost|paidBy)$/;
export function withoutBookings<T>(value: T, depth = 0): T {
  if (typeof value === "string") return withoutCodes(value) as T;
  if (!value || typeof value !== "object" || value instanceof Date || depth > 12) return value;
  if (Array.isArray(value)) {
    for (let n = value.length - 1; n >= 0; n--) {
      const v = value[n] as any;
      if (v && typeof v === "object" && v.kind === "deadline") value.splice(n, 1);
      else value[n] = withoutBookings(v, depth + 1);
    }
    return value;
  }
  for (const k of Object.keys(value as object)) {
    if (KEPT_BACK.test(k)) delete (value as any)[k];
    else (value as any)[k] = withoutBookings((value as any)[k], depth + 1);
  }
  return value;
}
/** The plan as it is sent to Scout for someone following from home (his ruling: "only about travel itinerary logistics
 *  for Larisa and Ken"). Left out: a line for other people only (their flights, stays, check-ins and days: `for`
 *  names none of `names` and is not "Everyone"); every deadline, a to-do for the travelers; a stay's room notes and
 *  codes; and in what a line says, each sentence of seats, rooms, passports or visas, health, or money. Codes said in
 *  words go as everywhere (withoutCodes). A line with no `about` (a heading, a rule to Scout) is kept as written.
 *  Every traveler is sent the lines unchanged: only chat.ts's follower path calls this. */
const FOR_EVERYONE = /^everyone$/i;
const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const HEALTH = /\bmalaria\b|\bvaccin\w*|\bmedic(?:ine|ation)s?\b|\bprescriptions?\b|\bpills?\b|\bdoctor\b|\bclinic\b/i;
const NOT_THEIRS_TO_READ = /\bseats?\b|\bpassports?\b|\bvisas?\b|\bmalaria\b|\bvaccin\w*|\bmedic(?:ine|ation)s?\b|\bprescriptions?\b|\bprices?\b|\bpriced\b|\bfares?\b|\bcosts?\b|\bon the bill\b|\b(?:US )?dollars?\b|\bUSD\b|\bđồng\b|\bVND\b|[$€£¥₫]\s?\d|\d\s?%/i;
const ROOM_LINE = /^\s*Room:/i;
function scrubbed(detail: string): string {
  return detail.split("\n").filter((l) => !ROOM_LINE.test(l))
    .map((l) => l.split(/(?<=[.!?])\s+/).filter((s) => !NOT_THEIRS_TO_READ.test(s)).join(" "))
    .filter((l) => l.trim()).join("\n");
}
export function planLinesForFollower<L extends { text: string; about?: { kind: string; forWhom: string | null; detail?: string; drop?: string[] } }>(lines: L[], names: string[]): L[] {
  const theirs = (forWhom: string | null) => !forWhom?.trim() || FOR_EVERYONE.test(forWhom.trim())
    || names.some((n) => !!n.trim() && new RegExp(`(?:^|[^\\p{L}])${escaped(n.trim())}(?:$|[^\\p{L}])`, "iu").test(forWhom));
  const out: L[] = [];
  for (const l of lines) {
    const a = l.about;
    if (!a) { out.push({ ...l, text: withoutCodes(l.text) }); continue; }
    // (a to-do, another family's line, or a line about someone's health: none of it is theirs to read)
    if (a.kind === "deadline" || !theirs(a.forWhom) || HEALTH.test(l.text)) continue;
    let text = l.text;
    for (const piece of a.drop || []) {
      if (text.includes(piece)) text = text.replace(piece, "");
      // (a piece not found as it was given: a stay's booking details are its line's end, and go from there)
      else if (a.kind === "stay") text = text.replace(/; (?:confirmation|notes:) [\s\S]*$/, "");
    }
    if (a.detail && text.includes(a.detail)) {
      const kept = scrubbed(a.detail);
      text = kept ? text.replace(a.detail, () => kept) : text.replace(` — ${a.detail}`, "").replace(a.detail, "");
      // (a fact of the plan is all detail: nothing left, nothing said)
      if (a.kind === "fact" && !kept) continue;
    } else if (a.detail) continue;
    out.push({ ...l, text: withoutCodes(text) });
  }
  return out;
}

/** A day's summary was written to the people on the trip ("Pick-up is at …, your hotel", "The plan has no meeting place
 *  for it. Look in the booking confirmation."). Someone at home reads it about them: "your" is "their", and a sentence
 *  that sends the reader to a booking, with the gap it was about, is left out (they hold no booking). "" when nothing
 *  is left: that day then shows no summary. */
const TO_THE_TRAVELER = /^(?:(?:look|check) (?:in|at|on|for) (?:the|your)\b|the plan has no\b)/i;
export function summaryForFollower(text: string): string {
  return text.split(/(?<=[.!?])\s+/).filter((s) => !TO_THE_TRAVELER.test(s.trim())).join(" ")
    .replace(/\byours\b/g, "theirs").replace(/\bYours\b/g, "Theirs").replace(/\byour\b/g, "their").replace(/\bYour\b/g, "Their").trim();
}
/** A code said in words ("Confirmation: AB12CD", "booking ref 4471902"): the code goes, the words stay. Only what
 *  reads as a code is taken: it has a digit (and is not a date), or it is capitals after a plain marker ("PNR: KXJQRT").
 *  "Confirmation needed", "reservation at 8:45" and "booking 2026-12-20" are left as written. */
const CODE_IN_WORDS = /\b((?:confirmation|conf\.?|PNR|record locator)(?:\s*(?:#|no\.?|number|code))?|(?:booking|reservation|e-?ticket|ticket)\s*(?:#|no\.?|number|code|ref\.?|reference))(\s*[:#]?\s*)([A-Za-z0-9][A-Za-z0-9-]{4,})/gi;
export function withoutCodes(text: string): string {
  return text.replace(CODE_IN_WORDS, (all: string, words: string, gap: string, code: string) => {
    const marked = /[:#]/.test(gap) || /(#|no\.?|number|code|ref\.?|reference|PNR|locator)$/i.test(words);
    const isCode = (/\d/.test(code) && !/^\d{4}-\d{2}-\d{2}/.test(code)) || (marked && /^[A-Z]{5,8}$/.test(code));
    return isCode ? `${words}${gap}…` : all;
  });
}
