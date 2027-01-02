/**
 * Scout's story of your trip (Batch 264; the routes of Batch 259's summaries, kept). Plan: trip-data/december-plan/
 * batch-264-notes.md, sections 2.3 and 2.8. A story is private to its teller: every route here answers 404 to anyone
 * else, and someone following from home never reaches it (services/follower.ts NEVER_READ). One story per person on a
 * trip, told in stretches of finished days.
 *   GET    /trip/:tripId          the person's one story (or none), with what the Notes row needs
 *   POST   /trip/:tripId          tell every finished stretch not yet told → { id } (a second tap during a run returns it)
 *   GET    /:id                   the story as it reads (never calls a model: the phone asks again while it tells)
 *   POST   /:id/rest              a run that stopped partway, told the rest of the way
 *   POST   /:id/again             { key }  one stretch told again (its notes or photos changed, or it couldn't be told);
 *                                 in both voices once the story holds a lively telling
 *   POST   /:id/voice             { voice: "lively" }  every done stretch with no lively telling, told lively, as a run
 *                                 (Batch 267: unreachable from the page; kept for the code that calls it)
 *   POST   /:id/tellings          { words, voice, background }  a new version of the story, written new at that length
 *                                 from the checked long story (Batch 267): 201 { id, started }, 200 with the one being
 *                                 written, 400 for a junk ask, 409 "Scout tells the whole story first."
 *   GET    /:id/tellings          the list of versions, newest first, the long story last
 *   GET    /:id/tellings/:tid     one version, as the phone reads it (a sentence's sources stay on the server)
 * Rows of the old kinds (facts, themes, own) stay in the database, untouched; these routes answer them as gone. A
 * version's own row (kind "telling") is never a story: it is reached only through its story, by its teller.
 */
import { Router } from "express";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { tripMemberParam } from "../middleware/role.js";
import { FOLLOWER, FOLLOWER_REFUSAL } from "../services/follower.js";
import { startStory, retellStretch, restStory, startLively, STORY_KIND } from "../services/tripSummaries/story/runs.js";
import { storyRowOf, storyView } from "../services/tripSummaries/story/view.js";
import { startTelling, tellingRows, tellingView, VERSION_GONE } from "../services/tripSummaries/story/telling.js";

const router = Router();
router.use(requireAuth);
router.param("tripId", tripMemberParam);

const GONE = "That story isn't here any more.";
const SIGN_IN = "Sign in on your own phone to see Scout's story of your trip.";

/** Someone following from home: never (the gate refuses first; this holds if a route is ever reached another way) */
async function following(tripId: string, me: string) {
  const m = await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId, travelerId: me } }, select: { role: true } });
  return !m || m.role === FOLLOWER;
}

router.get("/trip/:tripId", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  if (!me) { res.status(403).json({ error: SIGN_IN }); return; }
  const tripId = req.params.tripId as string;
  if (await following(tripId, me)) { res.status(403).json({ error: FOLLOWER_REFUSAL, following: true }); return; }
  res.json(await storyRowOf(tripId, me));
});

// (a run's stretches, a second tap returning the run: services/tripSummaries/story/runs.ts, shared with Scout's
// trip_summary)
router.post("/trip/:tripId", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  if (!me) { res.status(403).json({ error: SIGN_IN }); return; }
  const tripId = req.params.tripId as string;
  if (await following(tripId, me)) { res.status(403).json({ error: FOLLOWER_REFUSAL, following: true }); return; }
  const r = await startStory(tripId, me);
  if ("id" in r) res.status(r.started ? 201 : 200).json({ id: r.id, started: r.started, ...(r.writing ? { writing: true } : {}) });
  else res.status(r.status).json({ error: r.error, none: r.none });
});

// ── One story: its teller only ──
type Row = NonNullable<Awaited<ReturnType<typeof prisma.tripSummary.findUnique>>>;
async function own(req: AuthRequest): Promise<Row | null> {
  const me = req.user?.travelerId;
  if (!me) return null;
  const s = await prisma.tripSummary.findUnique({ where: { id: String(req.params.id) } }).catch(() => null);
  if (!s || s.travelerId !== me) return null;
  if (await following(s.tripId, me)) return null;
  return s;
}
/** Their own, and a story (a row of the old kinds is no longer shown) */
async function story(req: AuthRequest): Promise<Row | null> {
  const s = await own(req);
  return s && s.kind === STORY_KIND ? s : null;
}

router.get("/:id", async (req: AuthRequest, res) => {
  const s = await story(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  // (opened: a poll every 1.5 s writes it at most once a minute)
  if (Date.now() - s.openedAt.getTime() > 60_000) await prisma.tripSummary.update({ where: { id: s.id }, data: { openedAt: new Date() } });
  res.json(await storyView(s));
});

router.post("/:id/rest", async (req: AuthRequest, res) => {
  const s = await story(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  res.json(await restStory(s));
});

router.post("/:id/again", async (req: AuthRequest, res) => {
  const s = await story(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const key = typeof req.body?.key === "string" ? req.body.key : "";
  if (!/^s:\d{4}-\d{2}-\d{2}$/.test(key)) { res.status(400).json({ error: "That didn't go through. Try again." }); return; }
  const r = await retellStretch(s, key);
  res.status(r.started ? 201 : 200).json(r);
});

// (plan 2.14 d: "Tell it lively" tells every done stretch with no lively telling, as a run; plain is never optional)
router.post("/:id/voice", async (req: AuthRequest, res) => {
  const s = await story(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  if (req.body?.voice !== "lively") { res.status(400).json({ error: "That didn't go through. Try again." }); return; }
  const r = await startLively(s);
  res.status(r.started ? 201 : 200).json(r);
});

// ── Versions (Batch 267, services/tripSummaries/story/telling.ts): a version is its teller's alone ──
router.post("/:id/tellings", async (req: AuthRequest, res) => {
  const s = await story(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const r = await startTelling(s, req.body);
  if ("error" in r) { res.status(r.status).json({ error: r.error }); return; }
  res.status(r.started ? 201 : 200).json(r);
});

router.get("/:id/tellings", async (req: AuthRequest, res) => {
  const s = await story(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  res.json(await tellingRows(s));
});

router.get("/:id/tellings/:tid", async (req: AuthRequest, res) => {
  const s = await story(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const v = await tellingView(s, String(req.params.tid));
  if (!v) { res.status(404).json({ error: VERSION_GONE }); return; }
  res.json(v);
});

export default router;
