/**
 * Trip summaries (Batch 259): one person's own notes, in their own words, with their own photos beside them.
 * Plan: trip-data/december-plan/batch-259-notes.md, section 3.5. A summary is private to its writer: every route here
 * answers 404 to anyone else, and someone following from home never reaches it (services/follower.ts NEVER_READ).
 *   GET    /trip/:tripId          their summaries (newest opened first) and the choices for a new one
 *   POST   /trip/:tripId          { spanKind, spanCity?, spanFrom?, spanTo?, kind, ownWords?, everything? } → { id } at once
 *   GET    /:id?version=n         the summary as it reads (never calls a model: the phone asks again while it writes)
 *   POST   /:id/change            { ask, from? }  "Ask Scout to change it": a new version
 *   POST   /:id/write-in          new notes and photos written in: a new version
 *   POST   /:id/everything        "Write it again with these in": the left-out notes written in, a new version
 *   POST   /:id/rest              a writing that stopped partway, finished
 *   PATCH  /:id/section           { version, key, text }  their own words for one section: a new version
 *   DELETE /:id                   the summary goes; the notes and photos stay
 */
import { Router } from "express";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { tripMemberParam } from "../middleware/role.js";
import { FOLLOWER, FOLLOWER_REFUSAL } from "../services/follower.js";
import { startWriting, finishWriting, editSection, byDays, type Base } from "../services/tripSummaries/write.js";
import { choicesFor, summariesOf, summaryView, statusOf, readable } from "../services/tripSummaries/view.js";
import { openOrWrite, NOT_SENT } from "../services/tripSummaries/start.js";
import type { Section, LeftOut } from "../services/tripSummaries/types.js";

const router = Router();
router.use(requireAuth);
router.param("tripId", tripMemberParam);

const GONE = "That summary isn't here any more.";
const SIGN_IN = "Sign in on your own phone to write a summary.";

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
  const [summaries, choices] = await Promise.all([summariesOf(tripId, me), choicesFor(tripId, me)]);
  res.json({ summaries, choices });
});

// (the choices checked, the same choices opened, a double tap one summary: services/tripSummaries/start.ts, shared with
// Scout's trip_summary)
router.post("/trip/:tripId", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  if (!me) { res.status(403).json({ error: SIGN_IN }); return; }
  const tripId = req.params.tripId as string;
  if (await following(tripId, me)) { res.status(403).json({ error: FOLLOWER_REFUSAL, following: true }); return; }
  const r = await openOrWrite(tripId, me, req.body || {});
  if ("id" in r) res.status(201).json({ id: r.id });
  else res.status(r.status).json({ error: r.error, ...(r.none ? { none: true } : {}) });
});

// ── One summary: its writer only ──
type Row = NonNullable<Awaited<ReturnType<typeof prisma.tripSummary.findUnique>>>;
async function own(req: AuthRequest): Promise<Row | null> {
  const me = req.user?.travelerId;
  if (!me) return null;
  const s = await prisma.tripSummary.findUnique({ where: { id: String(req.params.id) } }).catch(() => null);
  if (!s || s.travelerId !== me) return null;
  if (await following(s.tripId, me)) return null;
  return s;
}
const baseOf = (v: { sections: unknown; leftOut: unknown; noteIds: unknown; photoIds: unknown }): Base => ({ sections: v.sections as Section[], leftOut: v.leftOut as LeftOut[], noteIds: v.noteIds as Base["noteIds"], photoIds: v.photoIds as Base["photoIds"] });
async function versionsOf(s: Row) {
  const all = await prisma.tripSummaryVersion.findMany({ where: { summaryId: s.id }, orderBy: { number: "asc" } });
  const good = all.filter((v) => readable(s, v));
  return { all, good, newest: good[good.length - 1] || null, writing: all.some((v) => statusOf(v) === "writing") };
}

router.get("/:id", async (req: AuthRequest, res) => {
  const s = await own(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const n = Number(req.query.version);
  // (opened: newest opened comes first in their list; a poll every 1.5 s writes it at most once a minute)
  if (Date.now() - s.openedAt.getTime() > 60_000) await prisma.tripSummary.update({ where: { id: s.id }, data: { openedAt: new Date() } });
  res.json(await summaryView(s, Number.isInteger(n) && n > 0 ? n : null));
});

router.post("/:id/change", async (req: AuthRequest, res) => {
  const s = await own(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const ask = typeof req.body?.ask === "string" ? req.body.ask.trim().slice(0, 500) : "";
  if (!ask) { res.status(400).json({ error: "Say in a few words how you'd like it changed." }); return; }
  const { good, newest, writing } = await versionsOf(s);
  if (writing) { res.json({ id: s.id, writing: true }); return; }
  const from = Number(req.body?.from);
  const base = (Number.isInteger(from) ? good.find((v) => v.number === from) : null) || newest;
  if (!base) { res.status(400).json({ error: "There is nothing written yet to change." }); return; }
  await startWriting(s, "asked", { ask, base: baseOf(base) });
  res.status(201).json({ id: s.id });
});

router.post("/:id/write-in", async (req: AuthRequest, res) => {
  const s = await own(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const { newest, writing } = await versionsOf(s);
  if (writing) { res.json({ id: s.id, writing: true }); return; }
  await startWriting(s, newest ? "new-notes" : "first", { base: newest ? baseOf(newest) : null });
  res.status(201).json({ id: s.id });
});

router.post("/:id/everything", async (req: AuthRequest, res) => {
  const s = await own(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const { newest, writing } = await versionsOf(s);
  if (writing) { res.json({ id: s.id, writing: true }); return; }
  const now = await prisma.tripSummary.update({ where: { id: s.id }, data: { everything: true } });
  await startWriting(now, "everything", { base: newest ? baseOf(newest) : null });
  res.status(201).json({ id: s.id });
});

router.post("/:id/rest", async (req: AuthRequest, res) => {
  const s = await own(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const { all } = await versionsOf(s);
  const last = all[all.length - 1];
  if (!last || statusOf(last) !== "stopped") { res.json({ id: s.id, writing: !!last && statusOf(last) === "writing" }); return; }
  await finishWriting(s, last.id);
  res.json({ id: s.id });
});

router.patch("/:id/section", async (req: AuthRequest, res) => {
  const s = await own(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  const text = typeof req.body?.text === "string" ? req.body.text.replace(/^\s+|\s+$/g, "") : "";
  const key = typeof req.body?.key === "string" ? req.body.key : "";
  if (!text) { res.status(400).json({ error: "There are no words to keep. To go back, tap Cancel." }); return; }
  if (text.length > 20_000) { res.status(400).json({ error: "That's longer than one part can hold." }); return; }
  const { good, newest } = await versionsOf(s);
  const n = Number(req.body?.version);
  const base = (Number.isInteger(n) ? good.find((v) => v.number === n) : null) || newest;
  if (!base) { res.status(400).json({ error: NOT_SENT }); return; }
  if (byDays(s.kind, base.how) && statusOf(base) === "writing") { res.status(409).json({ error: "Scout is still writing this. Try again in a moment." }); return; }
  const id = await editSection(s, baseOf(base), key, text);
  if (!id) { res.status(400).json({ error: NOT_SENT }); return; }
  res.json({ id: s.id });
});

router.delete("/:id", async (req: AuthRequest, res) => {
  const s = await own(req);
  if (!s) { res.status(404).json({ error: GONE }); return; }
  await prisma.tripSummary.delete({ where: { id: s.id } });
  res.json({ removed: true });
});

export default router;
