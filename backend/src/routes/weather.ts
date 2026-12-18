/**
 * GET /api/weather/trip/:tripId/day/:date — that day's forecast where this person sleeps that night (services/dayWeather)
 *   → { weather: DayWeather | null }   (null: a past day, more than 16 days ahead, or no forecast to be had right now)
 * GET /api/weather/trip/:tripId/watch — the storm watch (below)
 */
import { Router } from "express";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { tripMemberParam } from "../middleware/role.js";
import { dayWeather, type DayWeather } from "../services/dayWeather.js";
import prisma from "../services/db.js";
import { viewerName } from "../services/follower.js";   // (someone following from home is shown the weather of the person they follow)

const router = Router();
router.use(requireAuth);
router.param("tripId", tripMemberParam);

router.get("/trip/:tripId/day/:date", async (req: AuthRequest, res) => {
  const date = String(req.params.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { res.status(400).json({ error: "A date like 2026-10-19" }); return; }
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);   // (Japan's date)
  const weather = await dayWeather(String(req.params.tripId), await viewerName(String(req.params.tripId), req.user), date, today).catch(() => null);
  res.json({ weather });
});

/**
 * GET /api/weather/trip/:tripId/days — every day of the trip a forecast reaches (today and the 14 after it), each the
 * very forecast its own day's screen shows, for Home's calendar squares (Ken, Dec 3 2026). Three days at a time: a day
 * Wander looked at in the last half hour costs nothing, and Open-Meteo is never asked for sixteen days at once.
 */
router.get("/trip/:tripId/days", async (req: AuthRequest, res) => {
  const tripId = String(req.params.tripId);
  const viewer = await viewerName(tripId, req.user);
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);   // (Japan's date, as the day's route gives)
  // (a day either side of the reach: dayWeather settles each day by its own clock)
  const rows = await prisma.day.findMany({ where: { tripId, date: { gte: new Date(Date.now() - 2 * 86_400_000), lte: new Date(Date.now() + 17 * 86_400_000) } }, select: { date: true }, orderBy: { date: "asc" } }).catch(() => []);
  const dates = [...new Set(rows.map((r) => r.date.toISOString().slice(0, 10)))];
  const days: Record<string, DayWeather> = {};
  for (let k = 0; k < dates.length; k += 3) {
    const got = await Promise.all(dates.slice(k, k + 3).map((d) => dayWeather(tripId, viewer, d, today).catch(() => null)));
    got.forEach((w, j) => { if (w) days[dates[k + j]] = w; });
  }
  res.json({ days });
});

/**
 * GET /api/weather/trip/:tripId/watch — the storm, warning and train watch for this person, today through 5 days ahead
 * (services/stormWatch — Ken, Oct 13: "yes")
 *   → { days: { [date]: { kind, text, link? }[] }, unknown: string[], checked }   (days is empty when nothing is up)
 */
router.get("/trip/:tripId/watch", async (req: AuthRequest, res) => {
  const today = new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);   // (Japan's date)
  const { stormWatch } = await import("../services/stormWatch.js");
  const w = await stormWatch(String(req.params.tripId), await viewerName(String(req.params.tripId), req.user), today).catch((e) => {
    console.warn("[storm-watch]", e?.message);
    return { days: {}, through: { warnings: null, chances: null, typhoons: null }, unknown: ["the storm watch"], checked: new Date().toISOString() };
  });
  res.json(w);
});

export default router;
