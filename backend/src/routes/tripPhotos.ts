// Your own photos, on the day you took them (services/tripPhotos.ts — Oct 15 2026). Yours alone until you share them.
import { Router } from "express";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { tripMemberParam } from "../middleware/role.js";
import { listPhotos, addPhoto, changePhoto, deletePhoto, shareDefault, viewerFromLink, photoAudience, maySee, shareMany, reactTo, addWords, removeWords, markSeen, seenOf, cropPhoto, wholePhoto } from "../services/tripPhotos.js";
import { broadcastChange } from "./sse.js";

/** The others' open screens fetch the photos again (no notice) when a change touched what they can see */
function tellOthers(req: AuthRequest, tripId: string) {
  try { broadcastChange(tripId, { userCode: req.user!.code, displayName: req.user!.displayName, description: "updated the trip's photos", quiet: true }); } catch { /* no one listening */ }
}

/** A reaction or words changed (Batch 222): the others' open screens ask again, and the news names no one. Every member's
 *  phone hears the trip's stream, a follower's included, and a follower's reaction and name reach only Ken and Larisa
 *  (by the list, per person); so no name or code rides on this, not even who just did something */
function tellOthersQuietly(tripId: string) {
  try { broadcastChange(tripId, { userCode: "", displayName: "", description: "", quiet: true }); } catch { /* no one listening */ }
}

const router = Router();

// GET /image/:id/:size?t=… — the picture itself, by a signed link (an <img> carries no sign-in)
router.get("/image/:id/:size", async (req, res) => {
  const id = req.params.id as string;
  const viewer = viewerFromLink(id, String(req.query.t || ""));
  if (!viewer) { res.status(403).json({ error: "This photo link has expired. Reopen the page." }); return; }
  const thumb = req.params.size === "thumb";
  // ("original", Batch 219: a cropped photo's first picture, for its taker's crop screen. Anyone else, a photo never
  // cropped, or one that isn't there: answered exactly as an unknown photo)
  const first = req.params.size === "original";
  const row = await prisma.tripPhoto.findUnique({ where: { id }, select: { imageType: true, shared: true, travelerId: true, tripId: true, original: { select: { changedAt: true } } } });
  // (still theirs, or still shared — asked every time, so a photo made private again stops showing at once; and for
  // someone following from home, shared by one of the people they follow: services/tripPhotos maySee, Batch 221. A
  // photo they may not see answers exactly as one that isn't there)
  if (!row || (first ? row.travelerId !== viewer || !row.original : !maySee(row, viewer, await photoAudience(row.tripId, viewer)))) { res.status(404).json({ error: "That photo isn't there anymore." }); return; }
  res.setHeader("Content-Type", row.imageType || "image/jpeg");
  // (the phone asks again each time it shows it — answered "not changed" when it hasn't — never shows a copy on its own)
  res.setHeader("Cache-Control", "private, no-cache");
  // (a photo's picture changes only when its taker crops it, Batch 219, so "not changed" is answered from its id and when
  // it was last cropped, without loading the picture from the database; it was loaded on every view — cost audit, Oct
  // 16. The first picture itself never changes)
  const tag = first ? `"${id}-o"` : `"${id}-${thumb ? "t" : "f"}${row.original ? `-${row.original.changedAt.getTime()}` : ""}"`;
  res.setHeader("ETag", tag);
  if (String(req.headers["if-none-match"] || "").split(/\s*,\s*/).includes(tag)) { res.status(304).end(); return; }
  const pic = first
    ? await prisma.tripPhotoOriginal.findUnique({ where: { photoId: id }, select: { image: true } })
    : await prisma.tripPhoto.findUnique({ where: { id }, select: thumb ? { thumb: true } : { image: true } });
  if (!pic) { res.status(404).json({ error: "That photo isn't there anymore." }); return; }
  res.send(Buffer.from(((pic as any).thumb ?? (pic as any).image) as Uint8Array));
});

router.use(requireAuth);
router.param("tripId", tripMemberParam);

// GET /trip/:tripId?date=YYYY-MM-DD — yours and the shared ones, by when they were taken; and your share default
router.get("/trip/:tripId", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  if (!me) { res.status(403).json({ error: "Photos are kept per person — sign in on your own phone." }); return; }
  const date = typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date) ? req.query.date : null;
  const tripId = req.params.tripId as string;
  const photos = await listPhotos(tripId, me, date);
  // (someone following from home adds nothing: their default is never "share", Batch 221. `seen`: when this person last
  // opened Photos and last read what is new on their own, for Home's Photos row, Batch 222)
  res.json({ photos, shareDefault: (await photoAudience(tripId, me)) === null ? await shareDefault(me) : false, seen: await seenOf(me) });
});

// POST /seen — { what: "photos" | "news" }: this person has opened Photos, or read what is new on their own photos
// (Batch 222). Stamped by Wander's clock.
router.post("/seen", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  if (!me) { res.status(403).json({ error: "Photos are kept per person — sign in on your own phone." }); return; }
  if (!(await markSeen(me, req.body?.what))) { res.status(400).json({ error: "Seen what?" }); return; }
  res.json({ ok: true });
});

// PUT /:id/reaction — { emoji }: one reaction a person, a photo, as in the iPhone's Messages (Batch 222). DELETE takes it
// off. A photo that isn't shared, or isn't theirs to see, answers as an unknown photo does. Someone following from home
// may react (services/follower MAY_CHANGE); the photo decides to what.
const NOT_THERE = "That photo isn't there anymore.";
router.put("/:id/reaction", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await reactTo(req.params.id as string, me, req.body?.emoji ?? "") : null;
  if (done === "bad") { res.status(400).json({ error: "Choose one emoji." }); return; }
  if (!done) { res.status(404).json({ error: NOT_THERE }); return; }
  tellOthersQuietly(done.tripId);
  res.json({ ok: true });
});
router.delete("/:id/reaction", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await reactTo(req.params.id as string, me, null) : null;
  if (!done || done === "bad") { res.status(404).json({ error: NOT_THERE }); return; }
  tellOthersQuietly(done.tripId);
  res.json({ ok: true });
});

// POST /:id/words — { words }: a few words under a shared photo (Batch 222), up to 280 characters. The people on the
// trip only.
router.post("/:id/words", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await addWords(req.params.id as string, me, req.user!.displayName, req.body?.words) : null;
  if (done === "bad") { res.status(400).json({ error: "Up to 280 characters, please." }); return; }
  if (!done) { res.status(404).json({ error: NOT_THERE }); return; }
  tellOthersQuietly(done.tripId);
  res.json({ id: done.id });
});
// DELETE /words/:wordsId — by whoever wrote them, or the photo's taker
router.delete("/words/:wordsId", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await removeWords(req.params.wordsId as string, me) : null;
  if (!done) { res.status(404).json({ error: "Those words aren't there anymore." }); return; }
  tellOthersQuietly(done.tripId);
  res.json({ ok: true });
});

// PATCH /trip/:tripId/share — { ids: string[] (1 to 500), shared: boolean }: many of your own photos at once (Batch 221).
// Registered above PATCH /:id. Answers { changed, ids }: ids are the ones that are yours; anyone else's is left out.
router.patch("/trip/:tripId/share", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  if (!me) { res.status(403).json({ error: "Photos are kept per person — sign in on your own phone." }); return; }
  const r = await shareMany(req.params.tripId as string, me, req.body?.ids, req.body?.shared);
  if ("error" in r) { res.status(400).json(r); return; }
  if (r.others) tellOthers(req, r.tripId);
  res.json({ changed: r.changed, ids: r.ids });
});

// POST /trip/:tripId — { image, thumb (base64 JPEG), dayDate, takenAt?, caption?, shared?, width?, height? }
router.post("/trip/:tripId", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  if (!me) { res.status(403).json({ error: "Photos are kept per person — sign in on your own phone." }); return; }
  const b = req.body || {};
  const r = await addPhoto({ tripId: req.params.tripId as string, travelerId: me, authorName: req.user!.displayName, image: b.image, thumb: b.thumb, dayDate: String(b.dayDate || ""),
    takenAt: b.takenAt ?? null, caption: b.caption ?? null, shared: b.shared === true, width: b.width, height: b.height });
  if ("error" in r) { res.status(400).json(r); return; }
  if (b.shared === true) tellOthers(req, req.params.tripId as string);
  res.json(r);
});

// PATCH /:id — { shared?, caption? } (its taker only)
router.patch("/:id", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await changePhoto(req.params.id as string, me, { shared: req.body?.shared, caption: req.body?.caption }) : null;
  if (!done) { res.status(404).json({ error: "Only the person who took it can change it." }); return; }
  if (done.others) tellOthers(req, done.tripId);
  res.json({ ok: true });
});

// PUT /:id/crop — { image, thumb (base64 JPEG), width, height, box: { l, t, r, b } as parts of the first picture }: a crop,
// by the photo's taker (Batch 219). DELETE /:id/crop: "Back to the whole photo". Anyone else is answered as for an
// unknown photo; someone following from home is refused before this (services/follower MAY_CHANGE). The others' open
// screens are told to ask again, naming no one, as for a reaction.
router.put("/:id/crop", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await cropPhoto(req.params.id as string, me, req.body || {}) : null;
  if (done === "bad") { res.status(400).json({ error: "That crop didn't come through. Try it again." }); return; }
  if (!done) { res.status(404).json({ error: NOT_THERE }); return; }
  if (done.others) tellOthersQuietly(done.tripId);
  res.json({ ok: true });
});
router.delete("/:id/crop", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await wholePhoto(req.params.id as string, me) : null;
  if (!done) { res.status(404).json({ error: NOT_THERE }); return; }
  if (done.others) tellOthersQuietly(done.tripId);
  res.json({ ok: true });
});

// DELETE /:id — gone for real (its taker only)
router.delete("/:id", async (req: AuthRequest, res) => {
  const me = req.user?.travelerId;
  const done = me ? await deletePhoto(req.params.id as string, me) : null;
  if (!done) { res.status(404).json({ error: "Only the person who took it can delete it." }); return; }
  if (done.others) tellOthers(req, done.tripId);
  res.json({ ok: true });
});

export default router;
