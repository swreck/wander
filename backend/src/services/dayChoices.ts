/**
 * Day choices: same-day plans the group adds in Wander ("Ken and Andy: Musée Tomo this afternoon").
 *
 * They are Wander's own. Larisa's Guide is the plan and is never changed; a choice sits beside it on
 * that day, labelled with who added it. A re-read of the Guide never touches these.
 * Shared by the /api/day-choices routes and Scout's tools, so both behave the same.
 */

import prisma from "./db.js";

export interface DayChoiceView {
  id: string;
  date: string;
  time: string | null;
  text: string;
  experienceId: string | null;
  addedBy: string;
  addedById: string;
  createdAt: string;
  /** Picked from one of Larisa's own ideas (her Activities tab), rather than something new */
  fromGuideIdea: boolean;
  /** A real place the person chose for it (Batch 254): Google's id, and its name, address and point as Google gives them.
   *  The name and the rest are null for a moment when Google couldn't be reached as it was added; filled in later. */
  place: { placeId: string; name: string | null; address: string | null; lat: number | null; lng: number | null } | null;
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** "2026-10-16" → "Fri, Oct 16" (for History, notices and Scout's confirmations) */
export function plainDay(date: string): string {
  if (!DATE.test(date)) return date;
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Ideas taken off the Maybes list: a day they were put on leaves that day too, and comes back with Put it back (the
 *  maybes walk, Oct 16: taken off the list, it stayed on Oct 17's page) — nothing deleted */
export async function offListIdeas(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  return new Set((await prisma.experience.findMany({ where: { id: { in: ids }, removedAt: { not: null } }, select: { id: true } })).map((e) => e.id));
}

export async function listDayChoices(tripId: string, date?: string, opts: { fill?: boolean } = {}): Promise<DayChoiceView[]> {
  const rows = await prisma.dayChoice.findMany({
    where: { tripId, ...(date ? { date } : {}) },
    include: { traveler: { select: { displayName: true } } },
    orderBy: [{ date: "asc" }, { createdAt: "asc" }],
  });
  const ideaIds = Array.from(new Set(rows.map((r) => r.experienceId).filter(Boolean) as string[]));
  const guideIdeas = new Set(ideaIds.length
    ? (await prisma.experience.findMany({ where: { id: { in: ideaIds }, sheetRowRef: { not: null }, NOT: { sheetRowRef: { startsWith: "Removed from Guide|" } } }, select: { id: true } })).map((e) => e.id)
    : []);
  const off = await offListIdeas(ideaIds);
  if (opts.fill !== false) await fillPlaces(rows);
  return rows.filter((r) => !r.experienceId || !off.has(r.experienceId)).map((r) => ({
    id: r.id, date: r.date, time: r.time, text: r.text, experienceId: r.experienceId,
    addedBy: r.traveler.displayName, addedById: r.travelerId, createdAt: r.createdAt.toISOString(),
    fromGuideIdea: !!r.experienceId && guideIdeas.has(r.experienceId),
    place: r.placeIdGoogle ? { placeId: r.placeIdGoogle, name: r.placeName, address: r.placeAddress, lat: r.placeLat, lng: r.placeLng } : null,
  }));
}

/** A place added while Google couldn't be reached (a plan queued on a phone with no signal, sent later) keeps only its
 *  id; its name, address and point are asked for again when the day is next read, at most every two minutes a place */
const fillTried = new Map<string, number>();
async function fillPlaces(rows: { id: string; placeIdGoogle: string | null; placeName: string | null; placeAddress: string | null; placeLat: number | null; placeLng: number | null }[]): Promise<void> {
  const missing = rows.filter((r) => r.placeIdGoogle && !r.placeName && (fillTried.get(r.placeIdGoogle) || 0) < Date.now() - 2 * 60_000);
  if (!missing.length) return;
  const { placeById, placeRowFor } = await import("./dayPlace.js");
  for (const r of missing.slice(0, 5)) {
    fillTried.set(r.placeIdGoogle!, Date.now());
    const f = await placeById(r.placeIdGoogle!);
    if (!f || f === "down") continue;
    await prisma.dayChoice.update({ where: { id: r.id }, data: { placeName: f.name, placeAddress: f.address, placeLat: f.lat, placeLng: f.lng } }).catch(() => {});
    Object.assign(r, { placeName: f.name, placeAddress: f.address, placeLat: f.lat, placeLng: f.lng });
    await placeRowFor(f).catch(() => {});
  }
}

export type AddResult = { ok: true; choice: DayChoiceView; replaced?: string[]; already?: boolean } | { ok: false; status: number; error: string };

export async function addDayChoice(input: {
  tripId: string; travelerId: string; date: string; text?: string | null; time?: string | null; experienceId?: string | null;
  /** The line of Larisa's plan this picks one of her choices for ("Lunch") — the pick REPLACES any other
   *  pick for that line, in one step. Two separate steps (take off, then add) left two picks for everyone
   *  when someone changed their mind twice with no signal (round 6). */
  pickFor?: string | null;
  /** A real place the person chose (Batch 254): Google's id for it, and nothing else of it from the phone. Its name,
   *  address and point are Google's, fetched here by the id. */
  placeId?: string | null;
}): Promise<AddResult> {
  const date = String(input.date || "").slice(0, 10);
  if (!DATE.test(date)) return { ok: false, status: 400, error: "Which day is this for?" };
  const time = input.time ? String(input.time).slice(0, 5) : null;
  if (time && !TIME.test(time)) return { ok: false, status: 400, error: "That time didn't make sense — try something like 14:30." };

  // The place, by Google's id (Batch 254). Google out of reach (a plan queued with no signal, sent later): kept with its
  // id and the person's words, its name and address filled in when the day is next read.
  let place: { placeIdGoogle: string; placeName: string | null; placeAddress: string | null; placeLat: number | null; placeLng: number | null } | null = null;
  let found: import("./dayPlace.js").FoundPlace | null = null;
  if (input.placeId != null && input.placeId !== "") {
    const { isPlaceId, placeById } = await import("./dayPlace.js");
    if (!isPlaceId(input.placeId)) return { ok: false, status: 400, error: "That place didn't come through. Find it again?" };
    const got = await placeById(input.placeId);
    if (got === null) return { ok: false, status: 400, error: "Maps couldn't find that place. Find it again, or add it in your own words." };
    if (got !== "down") found = got;
    place = { placeIdGoogle: input.placeId, placeName: found?.name ?? null, placeAddress: found?.address ?? null, placeLat: found?.lat ?? null, placeLng: found?.lng ?? null };
  }

  let text = (input.text || "").trim();
  // (no words of their own: the place's name, as Google gives it)
  if (!text && found) text = found.name;
  let experienceId: string | null = null;
  if (input.experienceId) {
    const exp = await prisma.experience.findFirst({ where: { id: input.experienceId, tripId: input.tripId }, select: { id: true, name: true } });
    if (!exp) return { ok: false, status: 404, error: "We couldn't find that idea on this trip." };
    experienceId = exp.id;
    if (!text) text = exp.name;
  }
  if (!text) return { ok: false, status: 400, error: "What's the plan?" };
  // (the time said again at the words' end is the line's own time: shown once; round two of Batch 254. Her picks keep
  // her words exactly)
  if (time && !input.pickFor) text = (await import("./dayPlace.js")).dropSaidTime(text, time);
  if (text.length > 500) text = text.slice(0, 500);

  // The day has to be one of the trip's days
  const day = await prisma.day.findFirst({ where: { tripId: input.tripId, date: new Date(`${date}T00:00:00.000Z`) }, select: { id: true } });
  if (!day) return { ok: false, status: 400, error: "That day isn't part of this trip." };

  // The same idea on the same day once is enough
  if (experienceId) {
    const dup = await prisma.dayChoice.findFirst({ where: { tripId: input.tripId, date, experienceId } });
    if (dup) return { ok: true, choice: (await listDayChoices(input.tripId, date)).find((c) => c.id === dup.id)! };
  }

  // One pick per line of her plan: this one replaces the others; the same pick again is the same pick
  const pickFor = input.pickFor ? String(input.pickFor).trim() : "";
  if (pickFor) {
    if (!text.startsWith(`${pickFor}: `)) return { ok: false, status: 400, error: "That pick doesn't match the line it's for." };
    // Her line and the choices she lists on it ("Choice: Omen — udon near Ginkaku-ji"); only those count as
    // picks — a plan someone typed that happens to start "Lunch: " is theirs and is never replaced
    const lines = await prisma.guideItem.findMany({ where: { tripId: input.tripId, kind: "block", title: pickFor, date: new Date(`${date}T00:00:00.000Z`) }, select: { detail: true } });
    const names = lines.flatMap((l) => (l.detail || "").split("\n").filter((x) => x.startsWith("Choice: ")).map((x) => x.slice(8).split(" — ")[0].trim()));
    const pickTexts = names.map((n) => `${pickFor}: ${n}`);
    if (!pickTexts.includes(text)) return { ok: false, status: 400, error: "That isn't one of the places her plan lists for this." };
    const prior = await prisma.dayChoice.findMany({ where: { tripId: input.tripId, date, text: { in: pickTexts } } });
    const same = prior.find((p) => p.text === text);
    const row = await prisma.$transaction(async (tx) => {
      await tx.dayChoice.deleteMany({ where: { id: { in: prior.filter((p) => p !== same).map((p) => p.id) } } });
      return same || tx.dayChoice.create({ data: { tripId: input.tripId, travelerId: input.travelerId, date, time, text, experienceId } });
    });
    const replaced = prior.filter((p) => p !== same).map((p) => p.text);
    return { ok: true, choice: (await listDayChoices(input.tripId, date)).find((c) => c.id === row.id)!, replaced };
  }

  // The same place at the same time on the same day once is enough (two people adding the café they all agreed on)
  if (place) {
    const dup = await prisma.dayChoice.findFirst({ where: { tripId: input.tripId, date, time, placeIdGoogle: place.placeIdGoogle } });
    if (dup) return { ok: true, choice: (await listDayChoices(input.tripId, date)).find((c) => c.id === dup.id)!, already: true };
  }

  const row = await prisma.dayChoice.create({
    data: { tripId: input.tripId, travelerId: input.travelerId, date, time, text, experienceId, ...(place ?? {}) },
  });
  // (its photos, hours and "About this place": the place's own row, made from the id; a hiccup never fails the add)
  if (found) {
    const { placeRowFor } = await import("./dayPlace.js");
    await placeRowFor(found).catch((e) => console.warn("[day-place] row:", e?.message || e));
  }
  // (not asked of Google again in the same breath when it was just out of reach: the next read of the day asks)
  return { ok: true, choice: (await listDayChoices(input.tripId, date, { fill: false })).find((c) => c.id === row.id)! };
}

export type RemoveResult = { ok: true; removed: DayChoiceView } | { ok: false; status: number; error: string };

/** The trip's first member (the organizer): with the person who added it, the one who may take a plan off its day */
export async function firstMemberOf(tripId: string): Promise<{ id: string; name: string } | null> {
  const m = await prisma.tripMember.findFirst({ where: { tripId }, orderBy: { joinedAt: "asc" }, select: { travelerId: true, traveler: { select: { displayName: true } } } });
  return m ? { id: m.travelerId, name: m.traveler.displayName } : null;
}
/** Who may take a plan added in Wander off its day (Batch 241 J2, the lead's ruling, Dec 22 2026): the person who added it
 *  and the trip's first member, the rule the maybes had. Before, anyone on the trip could. */
export const mayTakeOff = (c: { addedById: string }, travelerId: string | null | undefined, first: { id: string } | null): boolean =>
  !!travelerId && (c.addedById === travelerId || first?.id === travelerId);

/** A plan taken off its day, by the person who added it or the trip's first member; anyone else is told plainly who can */
export async function removeDayChoice(tripId: string, id: string, travelerId: string | null): Promise<RemoveResult> {
  const found = (await listDayChoices(tripId)).find((c) => c.id === id);
  if (!found) return { ok: false, status: 404, error: "That's already off the day." };
  const first = await firstMemberOf(tripId);
  if (!mayTakeOff(found, travelerId, first)) {
    return { ok: false, status: 403, error: first && first.id !== found.addedById
      ? `Only ${found.addedBy}, who added it, or ${first.name} can take it off the day.`
      : `Only ${found.addedBy}, who added it, can take it off the day.` };
  }
  await prisma.dayChoice.delete({ where: { id } });
  return { ok: true, removed: found };
}
