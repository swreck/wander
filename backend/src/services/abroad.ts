/**
 * The days a person is on a trip (some travelers join late or leave early). TripMember.abroadFrom / abroadTo hold
 * them as calendar days; null on either end is the trip's own end, so a
 * trip with neither set (Japan) is theirs the whole way. A push or nudge about the trip is never sent to a person on a
 * day outside theirs: it would reach a phone at home.
 */
import prisma from "./db.js";

export type TheirDays = { abroadFrom: Date | null; abroadTo: Date | null };

/** Is this calendar day (YYYY-MM-DD) one of this person's days on the trip? Both ends are included. */
export function onTheirDays(m: TheirDays, ymd: string): boolean {
  const from = m.abroadFrom ? m.abroadFrom.toISOString().slice(0, 10) : null;
  const to = m.abroadTo ? m.abroadTo.toISOString().slice(0, 10) : null;
  if (from && ymd < from) return false;
  if (to && ymd > to) return false;
  return true;
}

/** The calendar day it is at a moment, on a time zone's clock */
export function dayIn(zone: string, at: Date): string {
  try { return new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(at); }
  catch { return at.toISOString().slice(0, 10); }
}

/** A person's days on a trip as calendar days (YYYY-MM-DD); null on an end is not known */
export type OwnDays = { from: string | null; to: string | null };

/** Is this calendar day one of these days? An end that isn't known is the trip's own end. */
export function onDays(d: OwnDays, ymd: string): boolean {
  if (d.from && ymd < d.from) return false;
  if (d.to && ymd > d.to) return false;
  return true;
}

const YMD = /^\d{4}-\d{2}-\d{2}$/;
const ymdOrNull = (s: string | null | undefined) => (s && YMD.test(s) ? s : null);

/** The row on the trip's list of people that is this person's: the one with their whole name, else the one row that
 *  shares their first name. Two or more rows sharing the first name and none with the whole name: no row, nothing guessed. */
export function rowFor<T extends { name: string }>(displayName: string, roster: T[]): T | null {
  const whole = displayName.trim().toLowerCase();
  if (!whole) return null;
  const exact = roster.find((r) => r.name.trim().toLowerCase() === whole);
  if (exact) return exact;
  const firstWord = whole.split(/\s+/)[0];
  const same = roster.filter((r) => r.name.trim().toLowerCase().split(/\s+/)[0] === firstWord);
  return same.length === 1 ? same[0] : null;
}

/** A person's days: their membership's where set (each end on its own), else their row on the trip's list.
 *  `member` null means no days on a membership (someone invited who hasn't joined). Resolved each time, never copied. */
export function resolveDays(
  member: TheirDays | null,
  displayName: string,
  roster: { name: string; abroadFrom: string | null; abroadTo: string | null }[],
): OwnDays {
  let from = member?.abroadFrom ? member.abroadFrom.toISOString().slice(0, 10) : null;
  let to = member?.abroadTo ? member.abroadTo.toISOString().slice(0, 10) : null;
  if (!from || !to) {
    const row = rowFor(displayName, roster);
    if (row) {
      from = from || ymdOrNull(row.abroadFrom);
      to = to || ymdOrNull(row.abroadTo);
    }
  }
  return { from, to };
}

/** This person's days on this trip. Not a member: none, without reading the list. Never throws. */
export async function ownDays(tripId: string, travelerId: string): Promise<OwnDays> {
  try {
    const m = await prisma.tripMember.findUnique({
      where: { tripId_travelerId: { tripId, travelerId } },
      select: { abroadFrom: true, abroadTo: true, role: true, followsTravelerId: true, traveler: { select: { displayName: true } } },
    });
    if (!m) return { from: null, to: null };
    // (someone following from home sees the days of the person they follow: services/follower.ts)
    if (m.role === "follower" && m.followsTravelerId && m.followsTravelerId !== travelerId) return ownDays(tripId, m.followsTravelerId);
    const roster = await prisma.tripPerson.findMany({ where: { tripId }, orderBy: { sortOrder: "asc" }, select: { name: true, abroadFrom: true, abroadTo: true } });
    return resolveDays(m, m.traveler.displayName, roster);
  } catch {
    return { from: null, to: null };
  }
}

/** May a notice about this trip reach this person now? Yes unless they are on the trip and it is a day outside theirs,
 *  by the trip's own clock. A person who isn't on the trip, or a trip that isn't there, holds nothing back. */
export async function pushAllowed(travelerId: string, tripId: string, at = new Date()): Promise<boolean> {
  const m = await prisma.tripMember.findUnique({
    where: { tripId_travelerId: { tripId, travelerId } },
    select: { role: true, trip: { select: { timeZone: true } } },
  }).catch(() => null);
  if (!m) return true;
  // (a reviewer account is sent no notice about the trip: services/reviewer.ts)
  if (m.role === "reviewer" || m.role === "follower") return false;   // (…nor is someone following from home)
  const days = await ownDays(tripId, travelerId);
  return onDays(days, dayIn(m.trip.timeZone || "Asia/Tokyo", at));
}
