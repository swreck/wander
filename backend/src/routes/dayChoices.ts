/**
 * Same-day plans added in Wander (see services/dayChoices.ts). Trip members only.
 *
 * GET    /api/day-choices/:tripId?date=YYYY-MM-DD
 * POST   /api/day-choices/:tripId   { date, text?, time?, experienceId?, pickFor? }  (pickFor: one pick per plan line)
 * DELETE /api/day-choices/:tripId/:id
 */

import { Router } from "express";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { getUserRole } from "../middleware/role.js";
import { logChange } from "../services/changeLog.js";
import { addDayChoice, listDayChoices, removeDayChoice, plainDay, firstMemberOf, mayTakeOff } from "../services/dayChoices.js";

const router = Router();
router.use(requireAuth);

async function member(req: AuthRequest, tripId: string) {
  return req.user?.travelerId ? !!(await getUserRole(req.user.travelerId, tripId)) : false;
}

router.get("/:tripId", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  if (!(await member(req, tripId))) { res.status(403).json({ error: "Not a member of this trip" }); return; }
  const date = typeof req.query.date === "string" ? req.query.date : undefined;
  // (canTakeOff: the day page shows "Take off this day" only to the person who added it and the trip's first member —
  // Batch 241 J2)
  const [list, first] = await Promise.all([listDayChoices(tripId, date), firstMemberOf(tripId)]);
  res.json(list.map((c) => ({ ...c, canTakeOff: mayTakeOff(c, req.user?.travelerId, first) })));
});

router.post("/:tripId", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  if (!(await member(req, tripId))) { res.status(403).json({ error: "Not a member of this trip" }); return; }
  const result = await addDayChoice({ tripId, travelerId: req.user!.travelerId!, ...req.body });
  if (!result.ok) { res.status(result.status).json({ error: result.error }); return; }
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
  res.status(201).json(result.choice);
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
