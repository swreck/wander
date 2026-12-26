/**
 * What Scout knows about the trip before anyone asks: Larisa's Guide, as Wander read it.
 *
 * Built fresh for each question from the current Guide reading (it's small — a few dozen items,
 * ten hotels, some ideas and the text of the Guide's other tabs), so Scout answers from the same
 * facts every Wander screen shows, and can quote where each came from.
 */

import prisma from "../db.js";
import { deadlineKey, listMarks } from "../actionMarks.js";
import { offListIdeas } from "../dayChoices.js";
import { appleGuidesOf, guideLines } from "./appleGuides.js";
import { myMapOf, myMapLines, viewLink } from "./googleMyMap.js";
import { tripDocumentsOf, dayWords, placeIn, whose, hasPages } from "./tripDocuments.js";

/** A deadline whose own words say charges START that day ("cancellation charges start", "60% charge from this date") */
export const CHARGES_FROM = /\bcharges? (?:start|begin)s?\b|\bcharges? from this date\b|% (?:charge )?from this date\b/i;
import { placeNotesOf, noteFor, placeNoteWords } from "./placeNotes.js";
import { withDaySwaps, daySwapWords } from "./daySwaps.js";
import { tabsOfCopy, wordsAt, cellsOfItem, ideaRef, completeCells, type ContextLine, type SourceView, type SourcePart } from "./sources.js";

const ymd = (d: Date | null | undefined) => (d ? d.toISOString().slice(0, 10) : "");
const weekday = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

/** The Guide, as plain text for Scout. Returns "" when the trip has no Guide reading. */
const TO_AIRPORT: Record<string, Record<string, number>> = {
  kyoto: { KIX: 105, ITM: 75 }, osaka: { KIX: 60, ITM: 45 }, tokyo: { NRT: 90, HND: 50 }, nara: { KIX: 90 }, kobe: { KIX: 75, ITM: 45 },
};
const AIRPORT_WORDS: Record<string, string> = { KIX: "Kansai", NRT: "Narita", HND: "Haneda", ITM: "Itami" };
// The phone's own table (frontend lib/guideDisplay FROM_AIRPORT): an airport whose city the flight's line names, by car
const FROM_AIRPORT: Record<string, { city: string; airport: string; travel: number; country: string }> = {
  HAN: { city: "Hanoi", airport: "Noi Bai", travel: 45, country: "Vietnam" },
  SGN: { city: "Ho Chi Minh City", airport: "Tan Son Nhat", travel: 45, country: "Vietnam" },
};
const AIRPORT_COUNTRY: Record<string, string> = { HAN: "Vietnam", SGN: "Vietnam", DAD: "Vietnam", HUI: "Vietnam", CXR: "Vietnam", PQC: "Vietnam", DLI: "Vietnam" };
const clockOf = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, "0")} ${m >= 720 ? "PM" : "AM"}`;

const toMin = (t: string | null | undefined) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : NaN);

/**
 * Lines of her day plan nobody's name is on while the group is split (the same rule Home and Now use,
 * lib/guideDisplay.ts ownerlessInSplit). A prompt rule alone once let Scout tell Julie "you're on the
 * other track: … then Maruni Toryo" — so the context itself says WHOSE: NOT STATED.
 */
export function ownerlessInSplit<T extends { id: string; kind: string; time: string | null; endTime: string | null; forWhom: string | null }>(dayItems: T[]): Set<string> {
  const blocks = dayItems.filter((b) => b.kind === "block");
  const labeled = blocks.filter((b) => b.time && b.forWhom && !/^everyone$/i.test(b.forWhom));
  const out = new Set<string>();
  if (!labeled.length) return out;
  const from = Math.min(...labeled.map((b) => toMin(b.time)));
  const to = Math.max(...labeled.map((b) => Math.max(toMin(b.time), toMin(b.endTime) || 0)));
  for (const b of blocks) if (!b.forWhom && b.time && toMin(b.time) >= from && toMin(b.time) < to) out.add(b.id);
  return out;
}

import { zoneWords, zonedMoment, ZONE_NAMES_PATTERN, zoneFromWords } from "../zoneWords.js";
import { isPlanKind, planExtrasOf, planOpenNightsOf, planPlaceFoundOf, shortNamesAsPeople, type PlanFamilies } from "../planTrip.js";
import { zoneFor } from "../dayCountry.js";
import { timeWasShown } from "../timeMoved.js";
import { isReviewer, REVIEWER_LABEL } from "../reviewer.js";
import { FOLLOWER, notOfTheTrip } from "../follower.js";
const MONTHS: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** "Tue, Oct 13, 12:00 PM California time" */
function momentWords(at: Date, zone: string) {
  return `${at.toLocaleString("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ${zoneWords(zone)}`;
}

/** The Guide for Scout as one text (both parts) — for scripts and checks. */
export async function buildGuideContext(tripId: string, opts: { phoneZone?: string; now?: Date } = {}): Promise<string> {
  const { stable, live } = await buildGuideContextParts(tripId, opts);
  return stable && live ? `${stable}\n\n${live}` : stable;
}

/**
 * The Guide for Scout in two parts. "stable" is the plan itself — the same for everyone until her copy is
 * read again or someone adds a plan — so it's cached and costs a tenth to reuse. "live" is what depends on
 * this moment or this phone (deadline statuses now, who is in the air now, when Wander last read it in the
 * asker's own clock); it goes after the cached part. Mixed together, every question re-stored the whole
 * Guide (~64,000 tokens at 1.25x).
 */
export interface GuideContextParts {
  stable: string;
  live: string;
  // The same text, line by line, each with where it came from — what Scout's citations point at
  stableLines: ContextLine[];
  liveLines: ContextLine[];
  copy: string | null;   // which copy of her Guide these came from ("Japan Oct 2026-2")
}

/** The reader's note that a picture in her tab labels a plan's day with another date (importSnapshot.ts) */
const OLD_PICTURE = / A picture in her .*? labels Day \d+ .*? — a different date; worth checking with Larisa\./;

export async function buildGuideContextParts(tripId: string, opts: { phoneZone?: string; now?: Date; askerPlans?: boolean } = {}): Promise<GuideContextParts> {
  let swapWords: string[] = [];
  const [trip, snapshot, items, stays, days, ideas, allNotes] = await Promise.all([
    prisma.trip.findUnique({ where: { id: tripId }, select: { name: true, startDate: true, endDate: true, timeZone: true } }),
    prisma.guideSnapshot.findFirst({ where: { tripId, status: "current" }, orderBy: { importedAt: "desc" }, select: { id: true, sourceName: true, sourceKind: true, importedAt: true, report: true } }),
    // (a picture that dates a plan's day differently is her earlier plan, so Scout isn't handed it as something to raise —
    // Ken, Oct 15, on her Tokyo tabs' map: "The map is old and should not be the target. Text under is correct"; with the
    // sentence in its context Scout ended "What's the plan today?" on "worth checking with Larisa". Her pictures' own
    // words still reach Scout under HER PICTURES, for when they ask about the picture.)
    // (a day set aside for another list of hers is that list — daySwaps.ts; what it set aside is said on the day)
    prisma.guideItem.findMany({ where: { tripId }, orderBy: [{ date: "asc" }, { time: "asc" }, { sortOrder: "asc" }, { id: "asc" }] })
      .then(async (all) => { swapWords = await daySwapWords(tripId, all); return withDaySwaps(tripId, all); })
      .then((all) => all.map((i) => (i.detail && OLD_PICTURE.test(i.detail) ? { ...i, detail: i.detail.replace(OLD_PICTURE, "") } : i))),
    prisma.accommodation.findMany({ where: { tripId }, include: { city: { select: { name: true } } }, orderBy: [{ checkInDate: "asc" }, { id: "asc" }] }),
    prisma.day.findMany({ where: { tripId }, include: { city: { select: { name: true, country: true, timeZone: true } } }, orderBy: [{ date: "asc" }, { id: "asc" }] }),
    // (in a fixed order — with none, Postgres can hand rows back reordered after any update, and a new order rewrote the
    // whole cached Guide for Scout, ~$1.45, with nothing changed; cost audit, Oct 16)
    prisma.experience.findMany({
      where: { tripId, sheetRowRef: { not: null } },
      include: { city: { select: { name: true } }, interests: { select: { displayName: true }, orderBy: [{ displayName: "asc" }, { id: "asc" }] }, day: { select: { date: true } } },
      orderBy: { id: "asc" },
    }),
    prisma.sheetNote.findMany({ where: { tripId }, orderBy: [{ tabName: "asc" }, { rowIndex: "asc" }], select: { tabName: true, text: true, rowIndex: true } }),
  ]);
  if (!trip || !snapshot) return { stable: "", live: "", stableLines: [], liveLines: [], copy: null };
  // A trip built from a plan (its snapshot is Wander's own plan): the words are "the plan", never the Guide, a sheet or a
  // tab; each day names its own country and clock. `W(guideWords, planWords)` picks the words for this trip. A Guide trip
  // reads character for character as before (scout-japan-unchanged.test.ts holds a hash of it).
  const plan = isPlanKind(snapshot.sourceKind);
  const W = (guide: string, planWords: string) => (plan ? planWords : guide);
  // (a plan has no tabs of Larisa's text, pictures or maps: nothing from them reaches Scout on a plan trip)
  const notes = plan ? [] : allNotes;
  // (a line's photo place, planExtras.photoPlaces, never reaches Scout: it was chosen for a picture, not as where the line
  // happens. Batch 232r PART TWO, after reader 19: "Dinner in Hoi An" would have handed Scout "Hoi An Ancient Town")

  // Every line carries its source (sources.ts). A heading or an instruction to Scout has none.
  const out: ContextLine[] = [];
  const live: ContextLine[] = [];
  const tabs = await tabsOfCopy(snapshot.id);
  // (each line's cells completed from her rows — the cells its words are actually in; sources.ts completeCells)
  // (Batch 241 J1: a plan trip keeps no cell of hers, so a line filed under a source's name had nothing of that source
  // under it, and Sources showed Scout's own sentences under "Larisa's sheet". On a plan trip such a line is the plan's
  // own line, in its own words: the line as Scout reads it, less the notes to Scout in brackets and its "(source: …)".)
  const planWordsOf = (text: string) => text.replace(/^\s*-\s*/, "").replace(/\s*\[[^\]]*\]/g, "").replace(/\s*\(source: [^)]*\)\s*$/, "").replace(/\s+/g, " ").trim();
  const dayShortOf = (k: string) => new Date(`${k}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
  const placeFound = plan ? planPlaceFoundOf((await prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null))?.tabMappings) : {};
  const say = (to: ContextLine[], text: string, src: SourceView | null = null, about?: ContextLine["about"]) => {
    if (plan && src?.type === "guide" && !src.cells.length) src = { type: "plan", words: planWordsOf(text), ...(src.wanderNotes?.length ? { wanderNotes: src.wanderNotes } : {}) };
    if (src?.type === "guide") src = { ...src, cells: completeCells(text, src.cells, tabs, src.label) };
    // (a plan trip: what Scout worked out is from the plan, never filed under a source's name with nothing of it — J1)
    else if (src?.type === "wander") src = { ...src, from: src.from.map((f) => ({ ...f, ...(plan && !f.cells.length ? { label: "The plan" } : {}), cells: completeCells(text, f.cells, tabs, f.label) })) };
    to.push(about ? { text, src, about } : { text, src });
  };
  const aboutOf = (kind: string, forWhom: string | null | undefined, detail?: string | null, drop?: (string | null)[]): ContextLine["about"] => {
    const pieces = (drop || []).filter((p): p is string => !!p);
    return { kind, forWhom: forWhom ?? null, ...(detail ? { detail } : {}), ...(pieces.length ? { drop: pieces } : {}) };
  };
  const partOf = (i: (typeof items)[number]): SourcePart => ({ label: i.source, cells: cellsOfItem(i, tabs) });
  const worked = (what: string, from: SourcePart[]): SourceView => ({ type: "wander", what, from });
  // Wander's own notes in a line's detail — listed apart from her words
  const WANDER_DETAIL = /^(Tabs differ:|Time from the |The .+ tab lists |Wander matched |Still open in the Guide|Worked out from:|Her tab has \d+ versions of this day's plan)/;
  say(out, plan
    ? `TRIP: ${trip.name}, ${ymd(trip.startDate)} to ${ymd(trip.endDate)}. The trip crosses countries: each day under DAY BY DAY names its own country and clock.`
    : `TRIP: ${trip.name}, ${ymd(trip.startDate)} to ${ymd(trip.endDate)}. Local time zone in Japan: ${trip.timeZone || "Asia/Tokyo"}.`,
    worked(W("The trip's dates, from the first and last days in her Guide", "The trip's dates, from the first and last days in the plan"), []));
  // Written out already in the phone's own time zone, as every Wander screen shows it
  let readWords = snapshot.importedAt.toISOString().slice(0, 10);
  try {
    readWords = snapshot.importedAt.toLocaleString("en-US", { timeZone: opts.phoneZone || trip.timeZone || "Asia/Tokyo", weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
  } catch { /* unknown zone: keep the plain date */ }
  const copyNote = worked(W(`Which copy of her Guide Wander read ("${snapshot.sourceName.replace(/\.xlsx$/i, "")}") and when`, "The plan as Wander holds it, and when it last changed"), []);
  say(out, plan
    ? `The plan: the one Larisa and Ken are building for this trip, as Wander holds it (when it last changed is under RIGHT NOW, with their latest message). It is unfinished and may change.`
    : `Wander's copy of Larisa's Guide: "${snapshot.sourceName.replace(/\.xlsx$/i, "")}" (when Wander last read it is under RIGHT NOW, with their latest message). Larisa keeps the Guide; it may have changed since.`, copyNote);
  // What depends on the moment or the asker's phone goes in "live", after the cached part — so the Guide
  // itself stays byte-for-byte the same across people and hours, and is read from cache (a tenth of the price)
  say(live, plan
    ? `The plan last changed ${readWords} (the phone's own time; say it exactly like that).`
    : `Wander last read Larisa's Guide ${readWords} (the phone's own time; say it exactly like that).`, copyNote);

  // Who is on this trip in Wander (People shows the same list) — the Guide's travelers, plus anyone let in
  const [members, pending] = await Promise.all([
    prisma.tripMember.findMany({ where: { tripId }, include: { traveler: { select: { displayName: true } } }, orderBy: [{ joinedAt: "asc" }, { id: "asc" }] }),
    // (a link for someone following from home is not a person still to join the trip: services/follower.ts)
    prisma.tripInvite.findMany({ where: { tripId, claimedAt: null, NOT: { role: FOLLOWER } }, select: { expectedName: true }, orderBy: { id: "asc" } }),
  ]);
  // (a reviewer account is not in the list of people. Batch 162, Dec 9 2026: People shows it to whoever plans the trip
  // and to no one else, so Scout is told what it is only when the asker plans the trip, in the part written for the
  // asker; the part kept for everyone never names it)
  const memberNames = members.filter((m) => !notOfTheTrip(m)).map((m) => m.traveler.displayName);
  const reviewerNames = members.filter(isReviewer).map((m) => m.traveler.displayName);
  const joinedNames = members.filter((m) => m.role !== FOLLOWER).map((m) => m.traveler.displayName);
  const waiting = Array.from(new Set(pending.map((p) => p.expectedName).filter((n): n is string => !!n && !joinedNames.includes(n))));
  // (a plan trip only: is the plan's own list of people, by family, in Wander? Dec 2 2026: with the list in Wander and
  // the families' prompt sending Scout to money_so_far for it, this text still said Wander did not hold it. A failed
  // read is "not there": the older sentence, never a promise of a list)
  const planListHere = plan ? (await prisma.tripPerson.count({ where: { tripId } }).catch(() => 0)) > 0 : false;
  say(out, `PEOPLE ON THIS TRIP IN WANDER (the People screen shows the same): ${memberNames.join(", ")}${waiting.length ? `; invited, hasn't opened their link yet: ${waiting.join(", ")}` : ""}. ${plan
      ? planListHere
        ? `The plan's own list of who is on this trip, by family, is in Wander: money_so_far gives it (its "families"). It can be longer than who has joined Wander. "For" says who a thing in the plan applies to; "For Everyone" means everyone traveling that day. Asked who is on the trip, answer from the plan's list by family; who has joined Wander is said only when they ask that.`
        : `The plan is for more people than have joined Wander, and Wander does not hold the full list yet. "For" says who a thing in the plan applies to; "For Everyone" means everyone traveling that day. Asked who is on the trip, name who has joined Wander and say the plan's full list is not in Wander yet.`
      : "The Guide's traveling group may be smaller — say so when it matters."}`,
    worked("Who is on this trip in Wander (the People screen)", []));
  if (opts.askerPlans && reviewerNames.length) say(live, `The People screen also lists ${reviewerNames.join(", ")}, last, as "${REVIEWER_LABEL}": an account that checks Wander for Ken, not a traveler. Only the people who plan this trip are shown it. Never name it among the people on the trip. Asked who or what ${reviewerNames.join(" or ")} is, say that plainly.`,
    worked("Who is on this trip in Wander (the People screen)", []));

  // A hotel's line: her hotel cell, and the check-in and check-out lines for that hotel (her rows, her
  // pasted confirmations, the booking screenshots) — each already pinned to its cell at import
  const stayParts = (s: (typeof stays)[number]): SourcePart[] => {
    const first = s.name.toLowerCase().split(" ")[0];
    const own = items.filter((i) => ["checkin", "checkout"].includes(i.kind) && (i.sourceRef === s.sheetRowRef
      || (i.title.toLowerCase().includes(first) && i.date && s.checkInDate && s.checkOutDate && i.date >= s.checkInDate && i.date <= s.checkOutDate)));
    return [
      ...(s.sheetRowRef ? [{ label: `${s.name} — her hotel row`, cells: wordsAt([s.sheetRowRef], tabs) }] : []),
      ...own.map(partOf),
    ];
  };
  const stayCells = (s: (typeof stays)[number]) => stayParts(s).flatMap((p) => p.cells);

  const places = await placeNotesOf(tripId);
  const placeNote = (name: string) => noteFor(places, name);
  say(out, `\nWHERE EVERYONE SLEEPS (from ${W("the Guide", "the plan")}):`);
  for (const s of stays) {
    // Spell out the nights: "Oct 18–21" is easy to misread as including the 21st
    const nightList: string[] = [];
    if (s.checkInDate && s.checkOutDate) {
      for (let d = new Date(s.checkInDate); d < s.checkOutDate; d.setUTCDate(d.getUTCDate() + 1)) nightList.push(ymd(d));
    }
    // Each couple's own booking at this hotel, when they differ ("Ken & Larisa from Oct 13, Julie & Andy from Oct 14")
    const own = items.filter((i) => i.kind === "checkin" && i.forWhom && !/^everyone$/i.test(i.forWhom) && i.date && s.checkInDate && s.checkOutDate
      && i.date >= s.checkInDate && i.date < s.checkOutDate && i.title.toLowerCase().includes(s.name.toLowerCase().split(" ")[0]));
    const parts = [
      `${s.name} (${s.city.name})`,
      // (the plan's own word, beside the name: Ken, Dec 3 2026, "put tentative next to the name". On a plan trip the
      // block says when to say it: told here "Say 'tentative' whenever you give this stay", Scout said that sentence
      // to a person, Batch 234c)
      s.tentative ? (plan ? "TENTATIVE: not confirmed" : `TENTATIVE: not confirmed yet. Say "tentative" whenever you give this stay`) : null,
      nightList.length ? `sleeping there the nights of ${nightList.join(", ")}; check out the morning of ${ymd(s.checkOutDate)}` : `dates not given`,
      !plan && own.length > 1 ? `SEPARATE BOOKINGS — ${own.map((i) => `${i.forWhom}: first night ${ymd(i.date)}${i.confirmation ? ` (confirmation ${i.confirmation})` : ""}`).join("; ")}. Never give one couple the other's dates` : null,
      s.checkInTime ? `check-in ${s.checkInTime}` : null,
      s.checkOutTime ? `check-out ${s.checkOutTime}` : null,
      s.forWhom ? `for ${s.forWhom}` : null,
      s.confirmationNumber ? `confirmation ${s.confirmationNumber}` : null,
      s.address ? `address ${s.address}` : null,
      s.notes ? `notes: ${s.notes}` : null,
      // (where it is, when her Guide doesn't say and Wander knows from elsewhere — said as Wander's, with its source)
      !s.address && placeNote(s.name) ? placeNoteWords(placeNote(s.name)!) : null,
    ].filter(Boolean);
    const sepNote = [
      ...(!plan && own.length > 1 ? ["Each couple's first night comes from their own booking"] : []),
      ...(!s.address && placeNote(s.name) ? [`Where it is comes from ${placeNote(s.name)!.from}: ${placeNote(s.name)!.what}${placeNote(s.name)!.address ? `, ${placeNote(s.name)!.address}` : ""}`] : []),
    ];
    // (a plan trip: the stay in the plan's own words, for Sources — Batch 241 J1)
    const hhmm = (t: string | null | undefined) => (t && /^\d{2}:\d{2}$/.test(t) ? clockOf(toMin(t)) : t || null);
    const stayWords = [
      `${s.name}, ${s.city.name}${s.tentative ? " (tentative)" : ""}`,
      nightList.length ? `${nightList.length === 1 ? "The night" : "The nights"} of ${nightList.map(dayShortOf).join(", ")}` : null,
      s.checkInTime ? `Check-in ${hhmm(s.checkInTime)}` : null,
      s.checkOutTime ? `Check-out ${hhmm(s.checkOutTime)}` : null,
      s.forWhom && !/^everyone$/i.test(s.forWhom) ? `For ${s.forWhom}` : null,
      s.address || null,
    ].filter(Boolean).join("\n");
    say(out, `- ${parts.join("; ")}`, plan
      ? { type: "plan", words: stayWords, ...(sepNote.length ? { wanderNotes: sepNote } : {}) }
      : { type: "guide", label: s.name, cells: dedupeCells(stayCells(s)), ...(sepNote.length ? { wanderNotes: sepNote } : {}) },
      aboutOf("stay", s.forWhom, null, [s.confirmationNumber ? `; confirmation ${s.confirmationNumber}` : null, s.notes ? `; notes: ${s.notes}` : null]));
  }
  // (Dec 4 2026: nights the plan has people in a city with no hotel chosen yet. Said here, where Scout looks for where
  // people sleep, so it never gives them the booked hotel as their bed, and never invents one in that city.)
  if (plan) {
    const cfg = await prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null);
    for (const o of planOpenNightsOf(cfg?.tabMappings)) {
      const nightList: string[] = [];
      for (let d = new Date(`${o.from}T00:00:00Z`); ymd(d) < o.to; d.setUTCDate(d.getUTCDate() + 1)) nightList.push(ymd(d));
      say(out, `- ${o.city}, no hotel chosen yet: for ${o.who}, sleeping there the ${nightList.length === 1 ? "night" : "nights"} of ${nightList.join(", ")}. Never name a hotel in ${o.city} for them. A stay above that covers one of these nights is still in the plan as booked.`, { type: "guide", label: "The plan", cells: [] }, aboutOf("stay", o.who));
    }
  }
  // Nights where the Guide lists more than one place — an open question, not an error
  const byNight = new Map<string, string[]>();
  for (const s of stays) {
    if (!s.checkInDate || !s.checkOutDate) continue;
    for (let d = new Date(s.checkInDate); d < s.checkOutDate; d.setUTCDate(d.getUTCDate() + 1)) {
      const k = ymd(d);
      byNight.set(k, [...(byNight.get(k) || []), s.name]);
    }
  }
  const doubledAll = Array.from(byNight.entries()).filter(([, v]) => v.length > 1);
  // (a plan trip: two stays on one night are an open question only when they are for the same people; two rooms, one for
  // each family, are two bookings. A stay with no "for", or "Everyone", is for the same people as any other.)
  const sameFolks = (a: string | null | undefined, b: string | null | undefined) => {
    const x = (a || "").trim().toLowerCase(), y = (b || "").trim().toLowerCase();
    return !x || !y || x === "everyone" || y === "everyone" || x === y;
  };
  const clashing = (group: typeof stays) => group.filter((s, n) => group.some((o, m) => m !== n && sameFolks(s.forWhom, o.forWhom)));
  const doubled = plan
    ? doubledAll.map(([night]): [string, string[]] => [night, clashing(stays.filter((s) => s.checkInDate && s.checkOutDate && ymd(s.checkInDate) <= night && night < ymd(s.checkOutDate))).map((s) => s.name)]).filter(([, v]) => v.length > 1)
    : doubledAll;
  if (doubled.length) {
    say(out, `OPEN QUESTION in ${W("the Guide", "the plan")}: more than one place is listed for these nights — say both, and that it's still being worked out. This holds for EVERYTHING that depends on it: where they sleep, check-in, the next morning's check-out time, bags, where to leave from. Never quietly assume one (say 'whichever of the two you're in'; a check-out time or code belongs only to its own hotel):`);
    for (const [night, names] of doubled) {
      say(out, `  ${night}: ${names.join(" and ")}`, worked(W(`Her Guide lists more than one place for the night of ${night}`, `The plan lists more than one place for the night of ${night}`),
        stays.filter((s) => names.includes(s.name)).map((s) => ({ label: s.name, cells: dedupeCells(stayCells(s)) }))));
    }
  }

  // (not a day plan whose idea was taken off the Maybes list — it left the day too)
  const allChoices = await prisma.dayChoice.findMany({ where: { tripId }, include: { traveler: { select: { displayName: true } } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }] });
  const offIdeas = await offListIdeas(Array.from(new Set(allChoices.map((c) => c.experienceId).filter(Boolean) as string[])));
  const choices = allChoices.filter((c) => !c.experienceId || !offIdeas.has(c.experienceId));
  const choicesByDate = new Map<string, typeof choices>();
  for (const c of choices) choicesByDate.set(c.date, [...(choicesByDate.get(c.date) || []), c]);

  // (a plan trip: her short names for families in a line's title or note are written as the people, from the plan's
  // list by family — planTrip.ts shortNamesAsPeople, Batch 234b. A failed read is no list: the words as they are)
  const families: PlanFamilies = [];
  if (plan) {
    const people = await prisma.tripPerson.findMany({ where: { tripId }, select: { name: true, family: true }, orderBy: [{ family: "asc" }, { sortOrder: "asc" }] }).catch(() => []);
    let family: number | null = null;
    for (const p of people) {
      if (p.family !== family) families.push([]);
      families[families.length - 1].push(p.name);
      family = p.family;
    }
  }
  const asPeople = (s: string) => (plan ? shortNamesAsPeople(s, families) : s);
  say(out, plan
    ? "\nDAY BY DAY (from the plan; each day names its own country and clock, and a time is on that clock unless it says another in brackets; 'For' says who it applies to; anything marked ADDED IN WANDER is the group's own same-day addition, not part of the plan):"
    : "\nDAY BY DAY (from the Guide; times are local; 'For' says who it applies to; lines marked ADDED IN WANDER are the group's own same-day plans, not Larisa's):");
  const itemsByDate = new Map<string, typeof items>();
  for (const i of items) {
    const k = ymd(i.date) || "undated";
    itemsByDate.set(k, [...(itemsByDate.get(k) || []), i]);
  }
  // Who hasn't reached Japan yet on each Japan date, said on that date itself — Scout told Julie "the 13th is
  // the day you and Andy are in the air" (Japan's Oct 13 is before they leave home; they fly on California's)
  const tripZoneForDays = trip.timeZone || "Asia/Tokyo";
  const arrivals = items
    .filter((f) => f.kind === "flight" && !/^Land at/i.test(f.title) && f.time && f.date && f.forWhom && !/^everyone$/i.test(f.forWhom)
      && (f.timeZone || tripZoneForDays) !== tripZoneForDays)
    .map((f) => {
      const departs = zonedMoment(ymd(f.date), toMin(f.time), f.timeZone || tripZoneForDays);
      return { who: f.forWhom!, departs, departJapanDay: departs.toLocaleDateString("en-CA", { timeZone: tripZoneForDays }), flight: f };
    });
  for (const d of days) {
    const k = ymd(d.date);
    // The day's heading: the city is where her Itinerary puts that night
    const nightHere = stays.find((s) => s.checkInDate && s.checkOutDate && ymd(s.checkInDate) <= k && k < ymd(s.checkOutDate));
    // (a plan trip's day names its country and clock: "Hanoi, Vietnam (Vietnam time)"; the clock is the day's one rule, dayCountry.zoneFor)
    const dayClock = zoneFor(d.city.timeZone, trip.timeZone);
    // (a day spent getting there: no stay covers the night before it for anyone, and it holds a take-off on another clock than
    // its own: "on the way to Hanoi, Vietnam". Nobody is in the city yet.)
    const nightBefore = ymd(new Date(d.date.getTime() - 86400_000));
    const onTheWay = plan
      && !stays.some((s) => s.checkInDate && s.checkOutDate && ymd(s.checkInDate) <= nightBefore && nightBefore < ymd(s.checkOutDate))
      && (itemsByDate.get(k) || []).some((x) => x.kind === "flight" && !/^Land at/i.test(x.title) && x.timeZone && x.timeZone !== dayClock);
    const where = plan ? `${onTheWay ? "on the way to " : ""}${d.city.name}${d.city.country ? `, ${d.city.country}` : ""} (${zoneWords(dayClock)})` : d.city.name;
    say(out, `${weekday(k)} (${k}) — ${where}${d.dayType === "guided" ? ", with Backroads" : ""}`,
      worked(W("Which city Wander files this day under, from her Itinerary", "Which city Wander files this day under, from the plan"), nightHere ? [{ label: nightHere.name, cells: dedupeCells(stayCells(nightHere)) }] : []));
    for (const w of swapWords.filter((x) => x.startsWith(`${k}: `))) say(out, `  - [THIS DAY'S PLAN — ${w.slice(k.length + 2)}]`, worked("Whose list this day's plan follows, and what it set aside", []));
    // (never on a plan trip: its dates are the dates where the people are, and the prompt says so)
    for (const a of plan ? [] : arrivals) {
      if (k < a.departJapanDay) {
        // This Japan date on their own clock, spelled out: with only "still at home" Scout still told Julie
        // "Oct 13 is the day you're still flying" (Japan's Oct 13 ends at 8 AM on California's Oct 13, before she leaves)
        const homeZone = a.flight.timeZone || tripZoneForDays;
        const dayStarts = zonedMoment(k, 0, tripZoneForDays);
        const dayEnds = new Date(dayStarts.getTime() + 24 * 3600_000);
        say(out, `  - [WHERE: on this Japan date ${a.who} are NOT in Japan and NOT traveling — still at home the whole day. On their own clock this Japan date runs ${momentWords(dayStarts, homeZone)} to ${momentWords(dayEnds, homeZone)}, all before their flight takes off (${momentWords(a.departs, homeZone)} = ${momentWords(a.departs, tripZoneForDays)}). Nothing in Japan on this date can include them, and never call this date a day they fly or are flying]`,
          worked(`${a.who} are still at home on this Japan date — worked out from their flight's departure, ${momentWords(a.departs, tripZoneForDays)}`, [partOf(a.flight)]));
      }
    }
    // Mornings when two places from an open night both "check out": the time and code belong to one of them only
    const leavingHere = stays.filter((s) => ymd(s.checkOutDate) === k);
    // (a plan trip: only stays for the same people leaving that morning are an open question)
    const leavingOpen = plan ? clashing(leavingHere) : leavingHere;
    const noOwner = ownerlessInSplit(itemsByDate.get(k) || []);
    // A check-out time is the latest they can leave, not when they will: "8:30 AM meet Backroads,
    // noon check out" once read as a timeline. Say so where anything the same day comes before it
    // (Home and Now show "Morning" for the same case — lib/guideDisplay.ts checkoutBeforeFirst).
    const earliestOther = (itemsByDate.get(k) || [])
      .filter((x) => x.time && !["checkout", "checkin", "deadline", "weather", "stop"].includes(x.kind) && !(x.kind === "flight" && /^Land at/i.test(x.title)))
      .map((x) => x.time!).sort()[0];
    for (const i of itemsByDate.get(k) || []) {
      const openCheckout = i.kind === "checkout" && leavingOpen.length > 1
        ? `[OPEN QUESTION: the night before, ${W("the Guide", "the plan")} lists ${leavingOpen.map((s) => s.name).join(" and ")}. This time/code is ${i.title.replace(/^Check out · /, "")}'s only; say "check out of whichever you're in" and give each hotel's own details]`
        : null;
      const parts = [
        i.time ? `${i.time}${i.endTime ? `–${i.endTime}` : ""}` : "(no time given)",
        i.timeText ? `[as she wrote the time: "${i.timeText}"]` : null,
        i.kind === "block" ? "[a block of Larisa's DETAILED PLAN for this day — from the tab named in its source]" : null,
        // (a plan trip: a line on another clock than its DAY's says so in words, "[California time]"; one on the day's own says nothing)
        plan ? (i.timeZone && i.timeZone !== dayClock ? `[${zoneWords(i.timeZone)}]` : null)
          : i.timeZone && i.timeZone !== (trip.timeZone || "Asia/Tokyo") ? `[${i.timeZone} time]` : null,
        // (a plan trip: a line whose start a new reading of the plan moved says so, as the plan's reader recorded it, until
        // the line's day is over — services/timeMoved. Scout never works a move out for itself; a sheet trip has no record)
        plan && timeWasShown(i, opts.now ?? new Date(), dayClock)
          ? `[MOVED: the plan's latest update moved this from ${clockOf(toMin(i.timeWas))} to ${clockOf(toMin(i.time))}; say so when its time matters to the answer. Only what is marked MOVED has moved]`
          : null,
        `${i.kind}: ${asPeople(i.title)}`,
        i.detail ? `— ${asPeople(i.detail)}` : null,
        i.place ? `at ${i.place}` : null,
        i.forWhom ? `For ${i.forWhom}` : null,
        // (a plan trip, Dec 1 2026: the same caution without "line" or "she": Scout told a traveler "no line brings you back")
        i.kind === "checkout" && i.time && earliestOther && earliestOther < i.time && plan
          ? `[${clockOf(toMin(i.time))} is the hotel's LATEST check-out, not when they check out: the plan already has something at ${clockOf(toMin(earliestOther))} that day. Never list check-out as a ${clockOf(toMin(i.time))} step after it; say "the hotel's check-out is by ${clockOf(toMin(i.time))}", and if the plan says when they check out, give that time as the plan's]`
          : i.kind === "checkout" && i.time && earliestOther && earliestOther < i.time
          ? `[${clockOf(toMin(i.time))} is the hotel's LATEST check-out, not when they check out: this day's plan already has a line at ${clockOf(toMin(earliestOther))}. Never list check-out as a ${clockOf(toMin(i.time))} step after that line; say "the hotel's check-out is by ${clockOf(toMin(i.time))}", and if a plan line says when she has them checking out, give that line's time as hers]`
          : null,
        noOwner.has(i.id)
          // (round 13: her Kyoto map picture lists this under "You & Julie (morning)" — say both, in her words)
          ? (/^A picture in her tab lists this under “([^”]+)”/m.test(i.detail || "")
            ? `[WHOSE: her table doesn't name the group for this line, but a picture in her tab lists it under “${(i.detail || "").match(/^A picture in her tab lists this under “([^”]+)”/m)![1]}”. Say both, in those words — her table names no one; her picture lists it under that heading. Never turn the picture's words into a fact about who goes beyond what it says (its "You" is whoever she made the map for — don't name them)]`
            : plan ? "[WHOSE: NOT STATED. The group is split at this time and the plan names no one for this. Never say or imply which group it belongs to, and never list it as part of anyone's plan; say the plan doesn't say whose it is]"
            : "[WHOSE: NOT STATED — the group is split at this time and this line names no one. Never say or imply which group it belongs to, and never list it as part of anyone's track or plan; say her tab doesn't say whose it is]")
          : null,
        i.confirmation ? `Confirmation ${i.confirmation}` : null,
        openCheckout,
        i.kind === "weather" ? `[her forecast for every day ${i.windowStart || k} through ${k}]` : i.kind === "stop" ? `[Wander's screens call this "Larisa's note for the ${d.city.name} stay" — it's her heading for the whole stay, ${i.windowStart} through ${k}; it doesn't say which day. Her other notes (on hotel rows, in the Notes column) are separate notes — quote each exactly and never add to them]` : i.windowStart ? `[can be done any day from ${i.windowStart} through ${k}]` : null,
        `(source: ${i.source})`,
      ].filter(Boolean);
      // Wander's own notes on this line, in plain words — shown apart from her words, never as hers
      const notesOnLine = [
        ...(i.detail || "").split("\n").filter((l) => WANDER_DETAIL.test(l)),
        i.kind === "checkout" && i.time && earliestOther && earliestOther < i.time
          ? `${clockOf(toMin(i.time))} is the hotel's latest check-out; her plan for the day already has something at ${clockOf(toMin(earliestOther))}` : null,
        // (a plan trip, Batch 241 round four: these notes reach Scout and the Sources panel, and a plan has no "line")
        noOwner.has(i.id) ? (plan ? "The group is split at this time, and the plan names no one for this" : "The group is split at this time, and her line names no one") : null,
        openCheckout ? `The night before, ${W("her Guide", "the plan")} lists two places (${leavingOpen.map((s) => s.name).join(" and ")}); this is ${i.title.replace(/^Check out · /, "")}'s own` : null,
        i.kind === "weather" ? `Her forecast is for every day ${i.windowStart || k} through ${k}` : null,
        i.kind !== "weather" && i.kind !== "stop" && i.windowStart ? `Can be done any day from ${i.windowStart} through ${k}` : null,
      ].filter((n): n is string => !!n);
      // (a plan trip: the line in the plan's own words, and a place Wander added to a day's line (its linePlace) apart,
      // with where it was found when the plan records it — Batch 241 J1)
      const addedPlace = plan && i.place && /^plan:day:[\d-]+:line:\d+$/.test(i.sourceRef || "");
      const lineWords = plan ? [
        [dayShortOf(k), i.time ? `${clockOf(toMin(i.time))}${i.endTime ? ` to ${clockOf(toMin(i.endTime))}` : ""}` : null, asPeople(i.title)].filter(Boolean).join(" · "),
        ...(i.detail || "").split("\n").map((l) => l.trim()).filter((l) => l && !WANDER_DETAIL.test(l)).map(asPeople),
        i.place && !addedPlace ? i.place : null,
        i.forWhom && !/^everyone$/i.test(i.forWhom) ? `For ${asPeople(i.forWhom)}` : null,
      ].filter(Boolean).join("\n") : "";
      say(out, `  - ${parts.join(" ")}`, plan
        ? { type: "plan", words: lineWords, ...(addedPlace ? { added: [{ words: i.place!, foundAt: placeFound[i.sourceRef] ?? null }] } : {}), ...(notesOnLine.length ? { wanderNotes: notesOnLine } : {}) }
        : { type: "guide", label: i.source, cells: cellsOfItem(i, tabs), ...(notesOnLine.length ? { wanderNotes: notesOnLine } : {}) },
        aboutOf(i.kind, i.forWhom, i.detail ? asPeople(i.detail) : null, [i.confirmation ? ` Confirmation ${i.confirmation}` : null]));
    }
    for (const c of choicesByDate.get(k) || []) {
      // (a real place chosen for it, Batch 254: Google's name and address for it, so "where is the coffee place?" has its answer)
      const at = c.placeName ? ` (the place, from Google: ${c.placeName}${c.placeAddress ? `, ${c.placeAddress}` : ""})` : "";
      say(out, `  - ${c.time || "(no time given)"} ADDED IN WANDER by ${c.traveler.displayName} (not in ${W("the Guide", "the plan")}): ${c.text}${at}`,
        { type: "added", by: c.traveler.displayName, text: c.text });
    }
    // (a plan trip's empty day says so in the words a person would hear: with nothing under the date Scout told Larisa
    // "Thursday, Dec 17 has no lines at all", Nov 30 2026)
    if (plan && !(itemsByDate.get(k) || []).length && !(choicesByDate.get(k) || []).length) {
      say(out, "  - (nothing is in the plan for this day yet)", worked("Nothing is in the plan for this day", []));
    }
  }
  // Every deadline's status at this moment, worked out here — Scout once read a cancellation policy
  // itself and told Larisa free cancellation ended "tonight" when the 60% charge had already begun
  if (opts.now) {
    const tripClock = trip.timeZone || "Asia/Tokyo";
    const lines: ContextLine[] = [];
    // Marked done in Wander by the person it's for (Oct 9) — said with its status, so Scout never reminds anyone of it
    // (never at Scout's expense: unreadable, Scout goes on without them)
    const marks = new Map((await listMarks(tripId).catch(() => [])).map((m) => [m.key, m]));
    // The same moment on the asker's own clock, when their phone isn't on Japan's (say both)
    const phoneWords = (at: Date, zone: string) => {
      const pz = opts.phoneZone;
      if (!pz || pz === zone) return "";
      try {
        const mine = at.toLocaleString("en-US", { timeZone: pz, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
        const theirs = at.toLocaleString("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
        if (mine.endsWith(theirs)) return "";
        return ` = ${mine} on the asker's own clock (${plan ? zoneWords(pz) : pz}) — say both`;
      } catch { return ""; }
    };
    for (const i of items.filter((x) => x.kind === "deadline" && x.date)) {
      const last = ymd(i.date);
      // (a plan trip: a deadline is on the clock of the day it falls on; a Guide trip's are all the trip's)
      // (E1: a row that names its own clock is on it — a hotel's free cancellation is on the hotel's clock, wherever the day falls)
      const zone = i.timeZone || (plan ? zoneFor(days.find((d) => ymd(d.date) === last)?.city.timeZone, trip.timeZone) : tripClock);
      // Its own time: the time field, else a time in its words ("…free cancellation ends 3:00 PM Kyoto
      // time"), as the screens read it — else the end of the day. (A bare end-of-day once told Scout
      // the Four Seasons cutoff was 11:59 PM when her booking says 3:00 PM.)
      const said = `${i.title} ${i.detail || ""}`.match(/\b(\d{1,2}):(\d{2})\s*(am|pm)\b/i) || `${i.title} ${i.detail || ""}`.match(/\b(\d{1,2})()\s*(am|pm)\b/i);
      const saidMin = said ? ((Number(said[1]) % 12) + (/pm/i.test(said[3]) ? 12 : 0)) * 60 + Number(said[2] || 0) : null;
      const timeMin = i.time ? Number(i.time.slice(0, 2)) * 60 + Number(i.time.slice(3, 5)) : saidMin;
      const end = zonedMoment(last, timeMin ?? 23 * 60 + 59, zone);
      // (E1: an OPENING has a clock time on its first day, windowStartTime; its date is the day of the thing itself)
      const openMin = i.windowStart && i.windowStartTime ? toMin(i.windowStartTime) : null;
      const openAt = openMin !== null ? zonedMoment(i.windowStart!, openMin, zone) : null;
      const start = i.windowStart ? zonedMoment(i.windowStart, openMin ?? 0, zone) : null;
      // A date when charges START closes the free window as that day begins (Oct 4 copy: "La Table … (Oct 17): free
      // cancellation ends — 60% charge from this date" on Oct 10 read "OPEN NOW — last chance Oct 10" — so Scout would
      // have told Larisa she could still cancel free on the 10th; the policy charges 60% from that day)
      const chargesFrom = CHARGES_FROM.test(i.title) && timeMin === null;
      const chargesStart = zonedMoment(last, 0, zone);
      const dayBefore = new Date(`${last}T00:00:00Z`); dayBefore.setUTCDate(dayBefore.getUTCDate() - 1);
      // (the day in words from the asker's today — Sweep B, Oct 10: on the 10th Scout said the Robuchon charges "started
      // yesterday"; they start on the 10th — left to work it out from two dates, it counted wrong)
      const todayHere = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(opts.now);
      const daysAgo = Math.round((Date.parse(`${todayHere}T00:00:00Z`) - Date.parse(`${last}T00:00:00Z`)) / 86400000);
      const fromWords = daysAgo === 0 ? "TODAY" : daysAgo === 1 ? "yesterday" : `${daysAgo} days ago`;
      const status = chargesFrom
        ? opts.now >= chargesStart
          ? `PASSED — charges apply from ${last} (that's ${fromWords}${daysAgo === 0 ? " — say they start today, never \"yesterday\"" : ""}); the free window ended with ${dayBefore.toISOString().slice(0, 10)}; say so gently`
          : `OPEN NOW — free through the end of ${dayBefore.toISOString().slice(0, 10)} ${plan ? `(${zoneWords(zone)})` : zone === "Asia/Tokyo" ? "in Japan" : `(${zone})`}; charges start ${last}${phoneWords(chargesStart, zone)}`
        : opts.now > end
        ? "PASSED — it's over; say so gently"
        : openAt && opts.now < openAt
        ? `NOT OPEN YET — it opens ${i.windowStart} at ${clockOf(openMin!)} ${zoneWords(zone)}${phoneWords(openAt, zone)}; it is for ${last}; the plan gives no last day to do it, so never state one`
        : openAt
        ? `OPEN NOW — it opened ${i.windowStart} at ${clockOf(openMin!)} ${zoneWords(zone)}; it is for ${last}; the plan gives no last day to do it, so never state one`
        : start && opts.now < start
        ? `NOT OPEN YET — it can be done from ${i.windowStart} through ${last}`
        : timeMin !== null
        ? `OPEN NOW — last chance ${last} at ${clockOf(timeMin)} ${zoneWords(zone)}${phoneWords(end, zone)}`
        : `OPEN NOW — last chance ${last}, by the end of that day ${plan ? `(${zoneWords(zone)})` : zone === "Asia/Tokyo" ? "in Japan" : `(${zone})`} — NO TIME IS GIVEN, so never state one${phoneWords(end, zone)}`;
      const mark = marks.get(deadlineKey(i));
      const done = mark ? ` — MARKED DONE in Wander by ${mark.byName} on ${mark.at.slice(0, 10)} (Wander's record, not ${W("her sheet", "the plan")}): it's done; never remind anyone to do it` : "";
      say(lines, `  - ${i.title}${i.forWhom ? ` (For ${i.forWhom})` : ""}: ${status}${done}`,
        worked(`Whether "${i.title}" is still open, worked out from its date${timeMin !== null ? " and time" : ""} and the time on the phone`, [partOf(i)]), aboutOf("deadline", i.forWhom));
    }
    if (lines.length) {
      say(live, "DEADLINES — STATUS RIGHT NOW (already worked out from the phone's clock; for anything about cancelling, charges or reconfirming, use ONLY these — never work out a policy's dates yourself):", null, aboutOf("deadline", null));
      live.push(...lines);
    }
  }

  // When each party is in the air, worked out here in both zones. A prompt rule alone once let Scout say
  // Julie & Andy were "still in the air" at 8 PM Oct 13 Japan time — 4 AM in California, eight hours
  // before their noon departure.
  const tripZone = trip.timeZone || "Asia/Tokyo";
  const windows: ContextLine[] = [];
  const travelNow: ContextLine[] = [];
  // A flight the plan holds with no time, on its day with the others. Dec 24 2026: Backroads books the Dec 26 flight to
  // Danang and the Dec 30 flight to Siem Reap, and the plan has no time or number for either. Their lines are "travel"
  // (the plan's reader files a flight with no time so), only timed flights reached this list, and asked "When's their
  // next flight?" Scout skipped both and named Jan 1's. A plan trip only: a Guide trip's list is as it was
  // (scout-japan-unchanged.test.ts holds Japan's by hash).
  const untimedFlight = (f: (typeof items)[number]) => plan && !!f.date && !f.time && !/^Land at/i.test(f.title)
    && (f.kind === "flight" || (f.kind === "travel" && /\b(flights?|fly|flies|flying)\b/i.test(f.title)));
  let untimedFlights = 0;
  for (const f of items) {
    if (untimedFlight(f)) {
      untimedFlights++;
      const k = ymd(f.date);
      const dayClock = zoneFor(days.find((d) => ymd(d.date) === k)?.city.timeZone, trip.timeZone);
      const who = f.forWhom || "(the plan doesn't say who)";
      const said = (f.detail || "").split("\n")[0].trim();
      const numbered = /\b[A-Z0-9]{2}\s?\d{2,4}\b/.test(`${f.title} ${said}`);
      // (the plan's own arrival for it, when a line that day says so: "Arrive in Danang" at 9:30 AM, from Backroads' app)
      const to = (f.title.match(/\bto ([^,·(—]+)/i)?.[1] || "").trim();
      const arrival = to ? items.find((x) => x.id !== f.id && ymd(x.date) === k && !!x.time && sameFolks(x.forWhom, f.forWhom)
        && new RegExp(`^(?:arrive|land)\\w* (?:in|at) ${to.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(x.title)) : undefined;
      const parts = [
        `- ${who} — ${f.title}: on ${dayShortOf(k)}`,
        `THE PLAN HOLDS NO DEPARTURE TIME${numbered ? "" : " AND NO FLIGHT NUMBER"} for it, so never state one${said ? `; what the plan does hold: "${said}"` : ""}`,
        ...(arrival ? [`the plan's line "${arrival.title}" that day is at ${clockOf(toMin(arrival.time!))} ${zoneWords(arrival.timeZone || dayClock)} (source: ${arrival.source}): that is the plan's time for arriving, never a departure time`] : []),
        "with no time, never say they are in the air at a given moment that day; say the plan has them flying that day",
      ];
      const from = [partOf(f), ...(arrival ? [partOf(arrival)] : [])];
      say(windows, parts.join("; "), worked(`${f.title}: a flight the plan holds with no time, on its day`, from), aboutOf("flight", f.forWhom));
      if (opts.now) {
        const today = opts.now.toLocaleDateString("en-CA", { timeZone: dayClock });
        const status = today < k ? `hasn't left yet — it is on ${dayShortOf(k)}; the plan gives no time`
          : today === k ? `is today, ${dayShortOf(k)}; the plan gives no time, so never say whether it has left or landed`
          : `was on ${dayShortOf(k)}`;
        say(travelNow, `- ${who} — ${f.title}: ${status}`, worked(`Where ${f.title} stands, from its day and the time on the phone (the plan gives it no time)`, from), aboutOf("flight", f.forWhom));
      }
      continue;
    }
    if (f.kind !== "flight" || /^Land at/i.test(f.title) || !f.time || !f.date) continue;
    const departZone = f.timeZone || tripZone;
    const departs = zonedMoment(ymd(f.date), toMin(f.time), departZone);
    // (a Guide trip's flights land on California's or Japan's clock; a plan trip's on any clock in the zone table, by its
    // words — "5:40 PM Korea time" — and a landing in an earlier month than the take-off's is the next year's)
    const land = (f.detail || "").match(plan
      ? new RegExp(`Lands at ([^\\n]+?) \\w{3}, (\\w{3}) (\\d{1,2}), (\\d{1,2}):(\\d{2}) (AM|PM) (${ZONE_NAMES_PATTERN}) time`, "i")
      : /Lands at ([^\n]+?) \w{3}, (\w{3}) (\d{1,2}), (\d{1,2}):(\d{2}) (AM|PM) (California|Japan) time/i);
    let lands: Date | null = null, landZone = tripZone, landPlace = "";
    if (land) {
      landZone = plan ? zoneFromWords(land[7]) || tripZone : /california/i.test(land[7]) ? "America/Los_Angeles" : "Asia/Tokyo";
      const mins = ((Number(land[4]) % 12) + (/pm/i.test(land[6]) ? 12 : 0)) * 60 + Number(land[5]);
      const month = MONTHS[land[2].toLowerCase().slice(0, 3)];
      const year = plan && month && month < Number(ymd(f.date).slice(5, 7)) ? String(Number(ymd(f.date).slice(0, 4)) + 1) : ymd(f.date).slice(0, 4);
      lands = month && (!plan || zoneFromWords(land[7])) ? zonedMoment(`${year}-${String(month).padStart(2, "0")}-${land[3].padStart(2, "0")}`, mins, landZone) : null;
      landPlace = land[1];
    }
    const other = departZone === "Asia/Tokyo" ? "America/Los_Angeles" : "Asia/Tokyo";
    const who = f.forWhom || W("(the Guide doesn't say who)", "(the plan doesn't say who)");
    // (a plan trip names each moment on its own clock and converts none: California and Japan are not its only two)
    const parts = [plan ? `- ${who} — ${f.title}: departs ${momentWords(departs, departZone)}` : `- ${who} — ${f.title}: departs ${momentWords(departs, departZone)} (= ${momentWords(departs, other)})`];
    if (lands) parts.push(plan ? `lands at ${landPlace} ${momentWords(lands, landZone)}` : `lands at ${landPlace} ${momentWords(lands, landZone)} (= ${momentWords(lands, landZone === "Asia/Tokyo" ? "America/Los_Angeles" : "Asia/Tokyo")})`);
    parts.push(`IN THE AIR only between those two moments; before departure they are NOT traveling yet${lands ? "; after landing they are at the destination" : ""}`);
    // The whole Japan calendar day before a Japan-bound departure, said outright: Scout once told Julie
    // "on the 13th you and Andy are still flying" — on Japan's Oct 13 they hadn't left home
    if (!plan && lands && landZone === tripZone && departZone !== tripZone) {
      const departJapanDay = departs.toLocaleDateString("en-CA", { timeZone: tripZone });
      const dayBefore = new Date(`${departJapanDay}T00:00:00Z`);
      dayBefore.setUTCDate(dayBefore.getUTCDate() - 1);
      const dayBeforeWords = dayBefore.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
      parts.push(`on Japan's ${dayBeforeWords} and every Japan day before it, ${who} are NOT traveling — they are still at home; the flight takes off ${momentWords(departs, tripZone)}`);
    }
    if (opts.now) {
      // Worked out from the timetable only — Wander has no live flight status, so after take-off time the
      // words say what the schedule says, never that it happened ("Yes — their flight has landed" was said
      // to Larisa at 5:30 PM on a flight due at 3:00 PM; a delay would have made it false)
      const landWords = lands ? `${landPlace} ${momentWords(lands, landZone)}` : "";
      const status = opts.now < departs
        ? `hasn't left yet — scheduled to take off ${momentWords(departs, departZone)}`
        : lands && opts.now < lands
        ? `should be in the air by its schedule (took off ${momentWords(departs, departZone)} if on time; due to land at ${landWords}). Wander can't see the real flight, so say "should be in the air" and "due to land", never that it certainly took off`
        : lands && opts.now.getTime() < lands.getTime() + 12 * 3600_000
        ? `was due to land at ${landWords} by its schedule. Wander can't see whether it landed or was late, so say "was due to land at …" (or "should have landed by now"), never "has landed"`
        : lands
        ? `landed — it was due at ${landWords}, more than 12 hours ago`
        : `was due to take off ${momentWords(departs, departZone)} by its schedule; Wander can't see the real flight`;
      say(travelNow, `- ${who} — ${f.title}: ${status}`, worked(`Where ${f.title} should be right now by its schedule, from its times and the time on the phone (Wander can't see the real flight)`, [partOf(f)]), aboutOf("flight", f.forWhom));
    }
    say(windows, parts.join("; "), worked(W(`${f.title}'s departure and landing in both Japan and California time, worked out from her flight details`, `${f.title}'s departure and landing, each on its own clock, worked out from the plan's flight details`), [partOf(f)]), aboutOf("flight", f.forWhom));
  }
  if (windows.length) {
    say(out, plan
      ? `\nTRAVEL WINDOWS (worked out from the plan's flights, each time on its own clock — before saying anyone is traveling, in the air, or somewhere at a given moment, compare THAT moment with these; where each flight stands right now is under RIGHT NOW, with their latest message${untimedFlights ? ". A flight the plan holds with no time is here too, on its day: the next flight is the next one by day, with a time or without" : ""}):`
      : "\nTRAVEL WINDOWS (worked out from the Guide's flights in both zones — before saying anyone is traveling, in the air, or somewhere at a given moment, compare THAT moment with these; where each flight stands right now is under RIGHT NOW, with their latest message):");
    out.push(...windows);
  }

  // The leave-for-the-airport estimate Wander's screens show — one number everywhere
  const estimates: ContextLine[] = [];
  for (const f of items) {
    if (f.kind !== "flight" || /^Land at/i.test(f.title) || !f.time || !f.date) continue;
    const code = (f.title.match(/\b([A-Z]{3})\b/) || [])[1];
    const cityName = days.find((d) => ymd(d.date) === ymd(f.date))?.city.name || "";
    const cityKey = Object.keys(TO_AIRPORT).find((c) => cityName.toLowerCase().includes(c));
    const named = code ? FROM_AIRPORT[code] : undefined;
    const travel = named ? named.travel : code && cityKey ? TO_AIRPORT[cityKey][code] : undefined;
    if (travel === undefined) continue;
    const toCode = ((f.title.split("→")[1] || "").match(/\b([A-Z]{3})\b/) || [])[1];
    const within = named && toCode && AIRPORT_COUNTRY[toCode] === named.country ? named.country : null;
    const airportWords = named ? named.airport : AIRPORT_WORDS[code!] || code;
    // Her own plan for getting to the airport that day (the Haruka, a transfer) replaces Wander's estimate
    // (a plan trip: its own line for the same people, "GrabCar to airport": the phone's planAirportRide)
    const herPlan = items.filter((b) => ymd(b.date) === ymd(f.date) && ((b.kind === "block" || /haruka|transfer/i.test(b.detail || ""))
      && /haruka|airport|\bKIX\b|transfer|station/i.test(`${b.title} ${b.detail || ""}`)
      || (plan && b.kind === "travel" && /airport/i.test(b.title) && sameFolks(b.forWhom, f.forWhom))));
    if (herPlan.length) {
      say(estimates, plan
        ? `- ${weekday(ymd(f.date))}: the plan has its own way of getting to the airport — use what the plan has under this date in DAY BY DAY, not an estimate. If two things in the plan disagree on a time, say both, with where each came from.`
        : `- ${weekday(ymd(f.date))}: Larisa's Guide has its own plan for getting to the airport — use HER plan (the DAY BY DAY lines for this date, with their tabs), not an estimate. If her tabs disagree on a time (e.g. the Itinerary tab's note vs the day's tab), say both with their tabs.`,
        worked(W(`Her own plan for getting to the airport on ${weekday(ymd(f.date))}`, `The plan's own way of getting to the airport on ${weekday(ymd(f.date))}`), herPlan.map(partOf)), aboutOf("estimate", f.forWhom));
      continue;
    }
    const [h, m] = f.time.split(":").map(Number);
    const leave = Math.floor((h * 60 + m - (within ? 120 : 150) - travel) / 5) * 5;
    say(estimates, `- ${weekday(ymd(f.date))}: ${f.title} at ${clockOf(h * 60 + m)} → leave ${named ? named.city : cityName} for ${airportWords} by about ${clockOf(leave)} (about ${travel} min to the airport + ${within ? `2 hr there for a flight within ${within}` : "2 hr 30 min there for an international flight"}). This is WANDER'S OWN ESTIMATE, shown on ${W("Home and Now", "Home and Next")}; if asked, give this same time, say it's an estimate, and add how you'd get there if useful.`,
      worked(`Wander's estimate of when to leave for the airport: the flight's time, less about ${travel} minutes to ${airportWords} and ${within ? "2 hours" : "2½ hours"} there. Not in ${W("her Guide", "the plan")}`, [partOf(f)]), aboutOf("estimate", f.forWhom));
  }
  if (estimates.length) { say(out, `\nLEAVING FOR THE AIRPORT (Wander's estimate, not ${W("the Guide", "the plan")}):`); out.push(...estimates); }

  const undated = itemsByDate.get("undated") || [];
  if (undated.length) {
    say(out, "Undated notes:");
    for (const i of undated) say(out, `  - ${i.title}${i.detail ? ` — ${i.detail}` : ""} (source: ${i.source})`, { type: "guide", label: i.source, cells: cellsOfItem(i, tabs) }, aboutOf(i.kind, i.forWhom, i.detail));
  }

  // What the plan says that belongs to no one day: ideas for a town (nothing booked) and facts, kept by the plan tool
  // beside the day summaries. Nov 30 2026: asked "anything planned today?" on a free Hanoi day, Scout never knew of
  // the four ideas in Larisa's notes; asked about a hard ride, never knew e-bikes are offered. A plan trip only.
  if (plan) {
    // (a failed read here costs the ideas and facts, never the rest of the plan)
    const cfg = await prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null);
    const extras = planExtrasOf(cfg?.tabMappings);
    if (extras.ideas.length || extras.facts.length) {
      say(out, "\nALSO IN THE PLAN (belongs to no one day; an idea is an idea, with nothing booked):");
      for (const g of extras.ideas) say(out, `- Ideas for ${g.city}, from ${g.from || "the plan"}, nothing booked: ${g.items.join(" · ")}.${g.note ? ` The plan's note on them: "${g.note}"` : ""}`, { type: "guide", label: g.from || "The plan", cells: [] });
      for (const f of extras.facts) say(out, `- ${f.text} (${f.from || "the plan"})`, { type: "guide", label: f.from || "The plan", cells: [] }, aboutOf("fact", null, f.text));
    }
  }

  if (ideas.length) {
    say(out, plan
      ? "\nIDEAS (a list of places to maybe see; 'interested' = who marked it; a day means it's placed on that day):"
      : "\nIDEAS LARISA RESEARCHED (Activities tab; 'interested' = who marked it; a day means it's placed on that day):");
    for (const e of ideas) {
      const who = e.interests.map((x) => x.displayName).join(", ");
      const removed = (e.sheetRowRef || "").startsWith("Removed from Guide|");
      say(out, `- ${e.name} (${e.city?.name || "?"})${removed ? ` [NO LONGER IN ${W("LARISA'S GUIDE", "THE PLAN")} — kept in Wander because people wrote on it]` : ""}${e.day ? ` on ${ymd(e.day.date)}` : ""}${who ? ` — interested: ${who}` : ""}${e.description ? ` — ${e.description.slice(0, 200)}` : ""}`,
        removed
          ? worked(`${e.name} is no longer in her Guide; Wander kept it because people wrote on it`, [])
          : { type: "guide", label: `${e.name} — her Activities tab`, cells: wordsAt([ideaRef(e.sheetRowRef || "", tabs)].filter((r): r is string => !!r), tabs),
              ...(who ? { wanderNotes: [`Marked in Wander as interesting to ${who}`] } : {}) });
    }
  }

  // Her own words on getting from an airport to each stay, ahead of the tab-by-tab text: that text is cut at its budget
  // in tab-name order, and her hotel-options tab came after the cut (round 13: Scout told Julie at Narita the Guide
  // named no way to the Imperial; her notes name the Airport Limousine Bus and the Narita Express — as Home quotes them)
  const TRANSPORT = /\b(limousine|airport bus|narita express|n'?ex|skyliner|keisei|haruka|airport train|shuttle|taxi from (the )?airport|from (the )?airport)\b/i;
  const ways: string[] = [];
  for (const hotel of Array.from(new Set(stays.map((s) => s.name)))) {
    const word = hotel.split(/\s+/).find((w) => w.length > 3 && !/^(hotel|the|ryokan|resort|inn|tokyo|kyoto|osaka)$/i.test(w));
    if (!word) continue;
    const has = new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    for (const n of notes) {
      if (n.rowIndex >= 100000 || !has.test(n.text) || !TRANSPORT.test(n.text)) continue;
      for (const s of n.text.split(/(?<=[.!?])\s+|\s+·\s+|\n+/).filter((x) => TRANSPORT.test(x))) {
        const quote = s.replace(/^[^\p{L}\p{N}“"(]+/u, "").trim();
        const line = `- ${hotel}: “${quote}” (her ${n.tabName} tab)`;
        if (quote && !ways.includes(line) && ways.length < 12) {
          ways.push(line);
          if (ways.length === 1) say(out, "\nHER OWN NOTES ON GETTING FROM AN AIRPORT TO A STAY (quoted from her tabs — say these, with the tab, before anything from your own knowledge):");
          say(out, line, { type: "guide", label: `Her ${n.tabName} tab`, cells: wordsAt([`${n.tabName}!${n.rowIndex}`], tabs) });
        }
      }
    }
  }
  // Her Apple Maps guides — her maps, apart from her sheet; their places with Wander's straight-line distances
  // (Oct 2: "the locations are not in order. Scout might add value by saying what's close and what isn't")
  const maps = await appleGuidesOf(tripId);
  if (maps.length) {
    say(out, W("\nHER APPLE MAPS GUIDES (maps Larisa made in Apple Maps, apart from her sheet — her map, not her sheet; places are NOT in visiting order):",
      "\nHER APPLE MAPS GUIDES (maps Larisa made in Apple Maps, apart from the plan — her map, not the plan; places are NOT in visiting order):"));
    for (const g of maps) {
      const src = (worked: boolean): SourceView => ({ type: "map", guide: g.name, link: g.link, readAt: g.readAt, places: g.places.filter((p) => p.name).map((p) => ({ name: p.name!, address: p.address })), ...(worked ? { worked: true } : {}) });
      const lines = guideLines(g, g.date ? weekday(g.date) : null);
      const at = lines.findIndex((l) => l.startsWith("  What's close"));
      lines.forEach((l, i) => say(out, l, src(at >= 0 && i >= at)));
    }
  }
  // Her Google map ("My Maps", Oct 11) — every location of the trip, in layers she named; read every few hours
  const gm = await myMapOf(tripId);
  if (gm) {
    say(out, W("\nHER GOOGLE MAP (a map Larisa made in Google My Maps, apart from her sheet — her map, not her sheet; layers are named by her, not dated):",
      "\nHER GOOGLE MAP (a map Larisa made in Google My Maps, apart from the plan — her map, not the plan; layers are named by her, not dated):"));
    const { strayPinsOf } = await import("./nearby.js");
    const lines = myMapLines(gm, await strayPinsOf(tripId).catch(() => new Map<string, { m: number; town: string | null }>()));
    let layer = "";
    for (const l of lines) {
      const m = l.match(/^Layer "(.*)":$/);
      if (m) layer = m[1];
      const worked = l.startsWith("  ");
      const ps = gm.layers.find((x) => x.name === layer)?.places || [];
      say(out, l, { type: "map", app: "google", guide: layer ? `Layer “${layer}”` : gm.title || "Her Google map", link: viewLink(gm.mid), readAt: gm.readAt,
        places: ps.map((p) => ({ name: p.name, address: null })), ...(worked ? { worked: true } : {}) });
    }
  }
  // Documents someone gave Wander (Backroads' itinerary, Oct 4) — their words, by day and page, never her Guide
  for (const d of await tripDocumentsOf(tripId)) {
    // (its days by their date when you say them: asked about Fri, Oct 23, Scout called it "Day 4 of your week" — it is
    // their Day 6; Oct 18)
    say(out, `\n${d.name.toUpperCase()} (${whose(d.from)} own words, given to Wander by ${d.addedBy} — NOT ${W("Larisa's Guide", "the plan")}; ${d.version}). ${d.caution}${d.dayOne ? ` Its Day 1 is ${dayWords(d, 1).replace(/^Day 1 \((.*)\)$/, "$1")}, the day ${W("her Guide", "the plan")} meets ${d.from}; Wander dated the days from that. Say its days by their date ("Fri, Oct 23"), never by its day numbers.` : ""}`);
    for (const s of d.sections) {
      const place = placeIn(d, s);
      say(out, `[${d.name} — ${s.day ? dayWords(d, s.day) : s.heading}${hasPages(d) ? ` (page ${s.page})` : ""}]`);
      for (const p of s.paragraphs) say(out, `- ${p}`, { type: "document", document: d.name, from: d.from, version: d.version, place, quote: p, ...(d.aside ? { aside: d.aside } : {}) });
    }
  }
  const superseded = (((snapshot as any).report?.supersededPlans) || []) as { tab: string; day: string; current: string; earlier: string[] }[];
  if (notes.length) {
    say(out, "\nTHE GUIDE'S OTHER TABS (Larisa's own text, including pasted emails and picture summaries):");
    // (120,000 characters — all of her tabs. At 30,000 the list stopped partway through her Kyoto tabs, and Scout told
    // Larisa that Mark & Steve said nothing about Omotesando — their email tab, which says plenty, was never in its
    // copy. Scout exam L4, Oct 2.)
    let budget = 120000;
    let lastTab = "";
    for (const [i, n] of notes.entries()) {
      const line = `${n.tabName !== lastTab ? `\n[${n.tabName}]\n` : ""}${n.text}`;
      if (budget - line.length < 0) {
        // If it ever runs out: name what's missing, so a missing tab is never taken for "not in the Guide"
        const left = [...new Set(notes.slice(i).map((x) => x.tabName))];
        say(out, `\n(THIS COPY STOPS HERE. Not included: the rest of ${n.tabName}${left.length > 1 ? ` and these tabs: ${left.filter((t) => t !== n.tabName).join(", ")}` : ""}. Never say the Guide doesn't mention something that could be in them — say Wander's copy for Scout doesn't include them, and suggest looking in Larisa's sheet.)`);
        break;
      }
      // A text row is her row in that tab; a picture summary is Wander's reading of her picture
      const tab = tabs.find((t) => t.name === n.tabName);
      // An earlier version of a day her tab plans twice: still her words, marked so its times aren't taken for the plan
      // (Oct 2: her old Day 2 in A44 kept above the revised one in A46 — dayPlanVersions)
      const earlier = superseded.find((x) => x.tab === n.tabName && x.earlier.some((a1) => Number(a1.replace(/^[A-Z]+/, "")) === n.rowIndex));
      if (earlier) say(out, `[AN EARLIER VERSION of her Day ${earlier.day} plan — her tab's newer one is in ${earlier.current}, and the DAY BY DAY lines follow it. Quote these times only as the earlier version.]`);
      const picture = n.rowIndex >= 100000 ? tab?.images[n.rowIndex - 100000] : undefined;
      say(out, line, picture
        ? worked(`Wander's reading of a picture in her ${n.tabName} tab`, [{ label: `A picture in her ${n.tabName} tab`, cells: [{ kind: "picture", tab: n.tabName, anchor: picture.anchor, sha256: picture.sha256 }] }])
        : { type: "guide", label: `Her ${n.tabName} tab`, cells: wordsAt([`${n.tabName}!${n.rowIndex}`], tabs) });
      budget -= line.length;
      lastTab = n.tabName;
    }
  }
  if (travelNow.length) { say(live, "FLIGHTS — WHERE EACH STANDS RIGHT NOW BY ITS SCHEDULE (worked out from the time on the phone; there is no live flight tracking):"); live.push(...travelNow); }
  // Every date Scout reads carries its weekday, so Scout copies it instead of working it out — Oct 15, Andy asked where
  // they sleep tonight and Scout said "through the night of Fri, Oct 17" (a Saturday) from "the nights of … 2026-10-17"
  const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dated = (s: string) => s.replace(/\b(\d{4})-(\d{2})-(\d{2})\b(?! ?\((?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\))/g, (d, y, m, dd, at: number, all: string) => {
    // (a day's heading already names it — "Wednesday, October 7 (2026-10-07)" — and daySummaries finds days by it)
    if (all[at - 1] === "(" && all[at + d.length] === ")") return d;
    const day = new Date(Date.UTC(Number(y), Number(m) - 1, Number(dd)));
    return isNaN(day.getTime()) ? d : `${d} (${DAY[day.getUTCDay()]})`;
  });
  const withWeekdays = (lines: ContextLine[]) => lines.map((l) => {
    const t = dated(l.text);
    if (t === l.text) return l;
    // (a line's pieces for a follower's copy are pieces of its text, so they are dated the same way)
    const about = l.about && { ...l.about, ...(l.about.detail ? { detail: dated(l.about.detail) } : {}), ...(l.about.drop ? { drop: l.about.drop.map(dated) } : {}) };
    return { ...l, text: t, ...(about ? { about } : {}) };
  });
  const outDated = withWeekdays(out), liveDated = withWeekdays(live);
  const text = (lines: ContextLine[]) => lines.map((l) => l.text).join("\n");
  return { stable: text(outDated), live: text(liveDated), stableLines: outDated, liveLines: liveDated, copy: snapshot.sourceName.replace(/\.xlsx$/i, "") };
}

/** The same cell listed once */
function dedupeCells<T extends { kind: string }>(cells: T[]): T[] {
  const seen = new Set<string>();
  return cells.filter((c) => {
    const x = c as any;
    const key = `${x.kind}|${x.tab}|${x.a1 || ""}|${x.sha256 || ""}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
