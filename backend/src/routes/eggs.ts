/**
 * The day's short story, named "WanderMints" by Ken (Dec 5 2026; services/eggs.ts).
 *   GET  /trip/:tripId/mine?today=  { mints: [...newest first, through today], next }  "My WanderMints"
 *   GET  /trip/:tripId/upcoming?today=YYYY-MM-DD  { off, cards: [{ day, id, text, cityId, more }] } today and the next 3 days,
 *        so a phone with no signal still has today's
 *   POST /trip/:tripId/event  { day, kind, eggId?, reason? }  what happened to the card (times only); "stopped" and
 *        "started" also switch the person's stories off and on
 *   GET  /trip/:tripId/others?today=  the organizer only: each person on the trip's list, today's story, and what
 *        happened to theirs on each day so far (Ken: "a way afterwards to check whether/when they saw eggs")
 */
import { Router } from "express";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { tripMemberParam } from "../middleware/role.js";
import { rowFor } from "../services/abroad.js";
import { planOpenNightsOf } from "../services/planTrip.js";
import { organizerOf } from "../services/tellKen.js";
import { eggTable, eggById, poolOfCity, mintsThrough, type EggPerson, type EggPlace } from "../services/eggs.js";
import { EGGS, moreOf } from "../data/eggs.js";

const router = Router();
router.use(requireAuth);
router.param("tripId", tripMemberParam);

/** The first day stories are shown (Ken: from the invitations, Dec 7–10) */
export const EGGS_FROM = "2026-12-07";
/** Ken tries them first, with extra Hanoi stories (Dec 5 2026; his lane "preview") */
export const PREVIEW_FROM = "2026-12-05";
const YMD = /^\d{4}-\d{2}-\d{2}$/;
const KINDS = new Set(["opened", "shown", "held", "closed", "faded", "later", "reshown", "stopped", "started", "failed", "more"]);
const ymd = (d: Date) => d.toISOString().slice(0, 10);
const plus = (d: string, n: number) => { const t = new Date(`${d}T00:00:00Z`); t.setUTCDate(t.getUTCDate() + n); return ymd(t); };

/** The trip's people and places, as the story table needs them; null when the trip has no list of people */
export async function eggInputs(tripId: string): Promise<{ people: EggPerson[]; place: EggPlace } | null> {
  const [roster, days, stays, cfg] = await Promise.all([
    prisma.tripPerson.findMany({ where: { tripId }, orderBy: [{ family: "asc" }, { sortOrder: "asc" }], select: { name: true, abroadFrom: true, abroadTo: true, eggLane: true } }),
    prisma.day.findMany({ where: { tripId }, select: { date: true, city: { select: { name: true, country: true } } }, orderBy: { date: "asc" } }),
    prisma.accommodation.findMany({ where: { tripId }, select: { forWhom: true, checkInDate: true, checkOutDate: true, city: { select: { name: true } } } }),
    prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null),
  ]);
  if (!roster.length || !days.length) return null;
  const people = roster.filter((r) => YMD.test(r.abroadFrom) && YMD.test(r.abroadTo)).map((r) => ({ name: r.name, from: r.abroadFrom, to: r.abroadTo, lane: r.eggLane }));
  const dayCity: Record<string, string> = {};
  for (const d of days) if (d.city?.name) dayCity[ymd(d.date)] = d.city.name;
  const firstCountry = days.find((d) => d.city?.country)?.city?.country || "";
  const before = poolOfCity(firstCountry) || (/viet\s*nam/i.test(firstCountry) ? "vietnam" : null);
  return {
    people,
    place: {
      start: EGGS_FROM, previewStart: PREVIEW_FROM, before: before as EggPlace["before"],
      stays: stays.filter((s) => s.checkInDate && s.checkOutDate && s.city?.name).map((s) => ({ city: s.city.name, forWhom: s.forWhom, from: ymd(s.checkInDate!), to: ymd(s.checkOutDate!) })),
      openNights: planOpenNightsOf(cfg?.tabMappings).map((o) => ({ city: o.city, who: o.who, from: o.from, to: o.to })),
      dayCity,
    },
  };
}

const offFor = (prefs: unknown) => !!(prefs && typeof prefs === "object" && (prefs as any).eggsOff === true);

router.get("/trip/:tripId/upcoming", async (req: AuthRequest, res) => {
  const tripId = String(req.params.tripId);
  const today = typeof req.query.today === "string" && YMD.test(req.query.today) ? req.query.today : null;
  const travelerId = req.user?.travelerId;
  if (!today || !travelerId) { res.json({ off: false, cards: [] }); return; }
  const [inputs, me] = await Promise.all([eggInputs(tripId), prisma.traveler.findUnique({ where: { id: travelerId }, select: { displayName: true, preferences: true } })]);
  const off = offFor(me?.preferences);
  const row = inputs && me ? rowFor(me.displayName, inputs.people) : null;
  if (!inputs || !row) { res.json({ off, cards: [] }); return; }
  const mine = eggTable(inputs.people, inputs.place)[row.name] || {};
  // (the photo is the trip's own city's kept photo: its id, which the phone's photo hook takes)
  const cities = await prisma.city.findMany({ where: { tripId }, select: { id: true, name: true } });
  const cityIdOf = (name: string) => cities.find((c) => poolOfCity(c.name) && poolOfCity(c.name) === poolOfCity(name))?.id ?? null;
  const cards = [0, 1, 2, 3].map((n) => plus(today, n)).flatMap((day) => {
    const e = mine[day] ? eggById(mine[day]) : null;
    return e ? [{ day, id: e.id, text: e.text, cityId: cityIdOf(e.photo), more: moreOf(e) }] : [];
  });
  res.json({ off, cards });
});

// My WanderMints (Ken, Dec 5 2026: "a place for people to get back to all of their WanderMints … in the settings … a
// button that says My WanderMints"): every day's mint of theirs from the first through today, newest first, and the
// day of the next one. Never a later day's (no spoilers). Kept whether or not they asked to stop them.
router.get("/trip/:tripId/mine", async (req: AuthRequest, res) => {
  const tripId = String(req.params.tripId);
  const today = typeof req.query.today === "string" && YMD.test(req.query.today) ? req.query.today : null;
  const travelerId = req.user?.travelerId;
  if (!today || !travelerId) { res.json({ mints: [], next: null }); return; }
  const [inputs, me] = await Promise.all([eggInputs(tripId), prisma.traveler.findUnique({ where: { id: travelerId }, select: { displayName: true } })]);
  const row = inputs && me ? rowFor(me.displayName, inputs.people) : null;
  if (!inputs || !row) { res.json({ mints: [], next: null }); return; }
  const mine = eggTable(inputs.people, inputs.place)[row.name] || {};
  const cities = await prisma.city.findMany({ where: { tripId }, select: { id: true, name: true } });
  const cityIdOf = (name: string) => cities.find((c) => poolOfCity(c.name) && poolOfCity(c.name) === poolOfCity(name))?.id ?? null;
  const { days, next } = mintsThrough(mine, today);
  const mints = days.flatMap((day) => {
    const e = eggById(mine[day]);
    return e ? [{ day, id: e.id, text: e.text, cityId: cityIdOf(e.photo), more: moreOf(e) }] : [];
  });
  res.json({ mints, next });
});

router.post("/trip/:tripId/event", async (req: AuthRequest, res) => {
  const tripId = String(req.params.tripId);
  const travelerId = req.user?.travelerId;
  const { day, kind, eggId, reason, at } = req.body || {};
  if (!travelerId || typeof day !== "string" || !YMD.test(day) || typeof kind !== "string" || !KINDS.has(kind)) { res.status(400).json({ error: "Not understood." }); return; }
  const id = typeof eggId === "string" && EGGS.some((e) => e.id === eggId) ? eggId : null;
  // (the phone's own time, when it's believable: in the last five days and not ahead of the server by over two
  // minutes; a card seen with no signal arrives later but keeps the time it was seen)
  const now = Date.now();
  const when = typeof at === "number" && Number.isFinite(at) && at > now - 5 * 864e5 && at < now + 120_000 ? new Date(at) : new Date(now);
  await prisma.eggEvent.create({ data: { tripId, travelerId, day, kind, eggId: id, reason: typeof reason === "string" ? reason.slice(0, 120) : null, at: when } });
  if (kind === "stopped" || kind === "started") {
    const t = await prisma.traveler.findUnique({ where: { id: travelerId }, select: { preferences: true } });
    const prefs = t?.preferences && typeof t.preferences === "object" && !Array.isArray(t.preferences) ? (t.preferences as Record<string, unknown>) : {};
    await prisma.traveler.update({ where: { id: travelerId }, data: { preferences: { ...prefs, eggsOff: kind === "stopped" } } });
  }
  res.json({ ok: true });
});

router.get("/trip/:tripId/others", async (req: AuthRequest, res) => {
  const tripId = String(req.params.tripId);
  const today = typeof req.query.today === "string" && YMD.test(req.query.today) ? req.query.today : null;
  if (!today || !req.user?.travelerId || (await organizerOf(tripId)) !== req.user.travelerId) { res.status(403).json({ error: "For the trip's organizer." }); return; }
  const inputs = await eggInputs(tripId);
  if (!inputs) { res.json({ people: [] }); return; }
  const table = eggTable(inputs.people, inputs.place);
  const members = await prisma.tripMember.findMany({ where: { tripId }, select: { travelerId: true, traveler: { select: { displayName: true, preferences: true } } } });
  const events = await prisma.eggEvent.findMany({ where: { tripId }, orderBy: { at: "asc" }, select: { travelerId: true, day: true, kind: true, eggId: true, reason: true, at: true } });
  const people = inputs.people.map((p) => {
    const m = members.find((x) => rowFor(x.traveler.displayName, [p]));
    const days = Object.keys(table[p.name] || {}).filter((d) => d <= today).sort().reverse().map((day) => {
      const egg = eggById(table[p.name][day]);
      return { day, text: egg?.text ?? null, more: egg ? moreOf(egg) : null, events: m ? events.filter((e) => e.travelerId === m.travelerId && e.day === day).map((e) => ({ kind: e.kind, at: e.at, reason: e.reason })) : [] };
    });
    const next = Object.keys(table[p.name] || {}).sort().find((d) => d > today) || null;
    return { name: p.name, joined: !!m, off: offFor(m?.traveler.preferences), days, next };
  });
  res.json({ people });
});

export default router;
