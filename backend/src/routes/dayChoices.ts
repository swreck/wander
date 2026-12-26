/**
 * Same-day plans added in Wander (see services/dayChoices.ts). Trip members only.
 *
 * GET    /api/day-choices/:tripId?date=YYYY-MM-DD
 * GET    /api/day-choices/:tripId/find?date=YYYY-MM-DD&words=…   (a real place for the day's form, Batch 254)
 * POST   /api/day-choices/:tripId   { date, text?, time?, experienceId?, pickFor?, placeId? }  (pickFor: one pick per plan line)
 * DELETE /api/day-choices/:tripId/:id
 */

import { Router } from "express";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { getUserRole } from "../middleware/role.js";
import { logChange } from "../services/changeLog.js";
import { addDayChoice, listDayChoices, removeDayChoice, plainDay, firstMemberOf, mayTakeOff, type DayChoiceView } from "../services/dayChoices.js";
import { findPlaces, drawnPlaces } from "../services/dayPlace.js";

const router = Router();
router.use(requireAuth);

async function member(req: AuthRequest, tripId: string) {
  return req.user?.travelerId ? !!(await getUserRole(req.user.travelerId, tripId)) : false;
}

/** A choice as a day's page draws it: with its place's photo row, that day's hours, a warning for its time, and how far
 *  it is from that night's hotel for the person looking (Batch 254) */
async function drawn<C extends DayChoiceView>(list: C[], req: AuthRequest, tripId: string) {
  const places = await drawnPlaces(list, { tripId, person: req.user?.displayName || "" }).catch(() => new Map());
  return list.map((c) => (c.place ? { ...c, place: { ...c.place, ...(places.get(c.id) ?? { rowId: null, hit: null, hoursWords: null, closedWords: null, howFar: null }) } } : c));
}

router.get("/:tripId", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  if (!(await member(req, tripId))) { res.status(403).json({ error: "Not a member of this trip" }); return; }
  const date = typeof req.query.date === "string" ? req.query.date : undefined;
  // (canTakeOff: the day page shows "Take off this day" only to the person who added it and the trip's first member —
  // Batch 241 J2)
  const [list, first] = await Promise.all([listDayChoices(tripId, date), firstMemberOf(tripId)]);
  res.json(await drawn(list.map((c) => ({ ...c, canTakeOff: mayTakeOff(c, req.user?.travelerId, first) })), req, tripId));
});

// GET /:tripId/find?date=YYYY-MM-DD&words=… — "Find this place" on the day's form (Batch 254): up to three places near
// that day's city, each with its name, address, that day's hours in words and how far it is from that night's hotel. A
// Google Maps link in the words is read first. Google's key never reaches a phone: the search is made here.
router.get("/:tripId/find", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  if (!(await member(req, tripId))) { res.status(403).json({ error: "Not a member of this trip" }); return; }
  const r = await findPlaces({ tripId, person: req.user?.displayName || "", date: String(req.query.date || ""), words: String(req.query.words || "") })
    .catch((e) => { console.warn("[day-place] find:", e?.message || e); return { ok: false as const, status: 502, error: "Maps didn't answer just now." }; });
  if (!r.ok) { res.status(r.status).json({ error: r.error }); return; }
  res.set("Cache-Control", "no-store");
  const { ok: _ok, ...body } = r;
  res.json(body);
});

router.post("/:tripId", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  if (!(await member(req, tripId))) { res.status(403).json({ error: "Not a member of this trip" }); return; }
  // (only the named fields are read from the body: a body's travelerId or tripId once replaced the signed-in person's and
  // the URL's trip, so anyone could add as someone else, or to a trip they aren't on — Batch 254 G)
  const b = (req.body || {}) as Record<string, unknown>;
  const str = (x: unknown) => (typeof x === "string" ? x : null);
  const result = await addDayChoice({ tripId, travelerId: req.user!.travelerId!, date: String(b.date ?? ""), text: str(b.text), time: str(b.time),
    experienceId: str(b.experienceId), pickFor: str(b.pickFor), placeId: str(b.placeId) });
  if (!result.ok) { res.status(result.status).json({ error: result.error }); return; }
  if (result.already) { res.status(200).json({ ...(await drawn([result.choice], req, tripId))[0], already: true }); return; }
  // A change of mind is one event in History ("switched Lunch to Omen"), not a take-off and an add
  const pickFor = typeof req.body?.pickFor === "string" ? req.body.pickFor.trim() : "";
  const picked = pickFor ? result.choice.text.slice(pickFor.length + 2) : "";
  logChange({
    tripId, user: req.user!, actionType: "day_choice_added", entityType: "day_choice", entityId: result.choice.id,
    entityName: result.choice.text,
    description: pickFor
      ? (result.replaced?.length ? `switched "${pickFor}" to ${picked} on ${plainDay(result.choice.date)}` : `picked ${picked} for "${pickFor}" on ${plainDay(result.choice.date)}`)
      : `added "${result.choice.text}" to ${plainDay(result.choice.date)}`,
    newState: result.choice,
  }).catch(() => {});
  res.status(201).json((await drawn([result.choice], req, tripId))[0]);
});

router.delete("/:tripId/:id", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  if (!(await member(req, tripId))) { res.status(403).json({ error: "Not a member of this trip" }); return; }
  const result = await removeDayChoice(tripId, req.params.id as string, req.user?.travelerId ?? null);
  if (!result.ok) { res.status(result.status).json({ error: result.error }); return; }
  logChange({
    tripId, user: req.user!, actionType: "day_choice_removed", entityType: "day_choice", entityId: result.removed.id,
    entityName: result.removed.text, description: `took "${result.removed.text}" off ${plainDay(result.removed.date)}`,
    previousState: result.removed,
  }).catch(() => {});
  res.json({ removed: true });
});

export default router;
