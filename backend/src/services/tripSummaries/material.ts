/**
 * What Scout's story of a trip reads of one person (Batch 264; moved whole from Batch 259's write.ts, which is gone): their
 * OWN notes, their OWN photos, and each day as they lived it. Also read by the notes export (routes/tripNotes.ts).
 * A note that opens by saying it is about yesterday belongs to the day before (fix D, Dec 30 2026).
 */
import { createHash } from "crypto";
import prisma from "../db.js";
import { listPhotos, type PhotoView } from "../tripPhotos.js";
import { planDaysFor, wallClock, clock12, type PlanDay } from "./day.js";

/** `late`: a note that opens by saying it is about yesterday, moved to the day before (fix D) */
export type Note = { id: string; day: string; city: string | null; words: string; source: string; at: string; written: string; h: string; late?: true };
export type Material = {
  person: string; tripZone: string;
  days: string[];
  plan: Map<string, PlanDay>;
  notes: Note[];
  photos: PhotoView[];
  people: string[];
  roster?: string[];               // the trip's own list of its people, when it has one (the story spells names by it)
};

export const hashOf = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const YMD = /^\d{4}-\d{2}-\d{2}$/;
/** A note whose opening words say it is about yesterday ("This is from yesterday, Sunday"); "yesterday" later in a note
 *  leaves it where it is (fix D, Dec 30 2026: a long note typed the next morning sat under the wrong day) */
export const ABOUT_YESTERDAY = /^(this is|these are|this was|notes?)?\s*(all\s+)?(from|about|for)\s+yesterday\b/i;
export const opensAboutYesterday = (words: string) => ABOUT_YESTERDAY.test(String(words || "").trim().slice(0, 60).trim());
const dayBeforeOf = (d: string) => { const x = new Date(`${d}T12:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10); };
/** "Mai" from "Mai Linh Tran" */
export const firstName = (person: string) => String(person || "").trim().split(/\s+/)[0] || "";

/** Everything of this person's on the trip: their own notes, their own photos, each day as they lived it */
export async function loadAll(tripId: string, me: string): Promise<Material> {
  const [trip, traveler, rows, photos, roster, members] = await Promise.all([
    prisma.trip.findUnique({ where: { id: tripId }, select: { timeZone: true } }),
    prisma.traveler.findUnique({ where: { id: me }, select: { displayName: true } }),
    prisma.tripNote.findMany({ where: { tripId, travelerId: me }, orderBy: { createdAt: "asc" } }),
    listPhotos(tripId, me),
    prisma.tripPerson.findMany({ where: { tripId }, select: { name: true } }).catch(() => [] as { name: string }[]),
    prisma.tripMember.findMany({ where: { tripId }, select: { traveler: { select: { displayName: true } } } }),
  ]);
  const tripZone = trip?.timeZone || "Asia/Tokyo";
  const person = traveler?.displayName || "";
  // (a note on the day it was typed that opens "This is from yesterday" belongs to the day before; one the person put on
  // another day stays where they put it)
  const typedOn = (n: { createdAt: Date }) => wallClock(n.createdAt, tripZone).slice(0, 10);
  const isLate = (n: { dayDate: string | null; createdAt: Date; text: string; tidied?: string | null }) =>
    (!n.dayDate || !YMD.test(n.dayDate) || n.dayDate === typedOn(n)) && opensAboutYesterday(n.tidied || n.text);
  const dayOf = (n: { dayDate: string | null; createdAt: Date; text: string; tidied?: string | null }) => {
    const d = n.dayDate && YMD.test(n.dayDate) ? n.dayDate : typedOn(n);
    return isLate(n) ? dayBeforeOf(d) : d;
  };
  const mine = photos.filter((p) => p.mine);
  const dates = [...new Set([...rows.map(dayOf), ...mine.map((p) => p.dayDate)])].sort();
  const noteCity: Record<string, string | null> = {};
  for (const n of rows) if (n.city && !noteCity[dayOf(n)]) noteCity[dayOf(n)] = n.city;
  const plan = await planDaysFor(tripId, person, dates, noteCity);
  const notes: Note[] = rows.map((n) => {
    const day = dayOf(n), zone = plan.get(day)?.zone || tripZone, words = n.tidied || n.text;
    const at = wallClock(n.createdAt, zone), late = isLate(n);
    const clock = clock12(at.slice(11)) || "";
    return { id: n.id, day, city: n.city, words, source: n.source, at, written: late ? `the next day, ${clock}` : clock, h: hashOf(words), ...(late ? { late: true as const } : {}) };
  });
  return { person, tripZone, days: dates, plan, notes, photos: mine, roster: [...new Set(roster.map((r) => r.name).filter(Boolean))], people: [...new Set([...roster.map((r) => r.name), ...members.map((m) => m.traveler.displayName)])] };
}
