// A day's stops' photos (services/placePhotos.ts).
//   POST /lookup { tripId, cityId?, places: [{ key, query, line }] } → { places: { [key]: { id, name, photos: [{ credit }] } | null } }
//   GET  /:id/:n → the picture (no sign-in: an <img> can't send one; the id is a long random one, as the city photo's)
import { Router } from "express";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { placePhotosFor, knownHits, freshenHours, freshenPlaces, type PlaceHit } from "../services/placePhotos.js";
import { picture } from "../services/placePhotoChecks.js";
import { tripIsOver, travelerTripsAllOver } from "../services/tripOver.js";

const router = Router();

router.post("/lookup", requireAuth, async (req: AuthRequest, res) => {
  const b = (req.body || {}) as { tripId?: string; cityId?: string; places?: { key?: string; query?: string; line?: string }[] };
  const me = req.user?.travelerId;
  if (!b.tripId || !me || !(await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId: b.tripId, travelerId: me } } }))) {
    res.status(403).json({ error: "Not your trip" }); return;
  }
  const city = b.cityId ? await prisma.city.findFirst({ where: { id: b.cityId, tripId: b.tripId }, select: { latitude: true, longitude: true } }) : null;
  const near = city?.latitude != null && city?.longitude != null ? { lat: city.latitude, lng: city.longitude } : null;
  const asked = (b.places || []).filter((p) => p?.key && p?.query).slice(0, 30);
  // (a finished trip: each place as it was kept — no week-old re-check by Google and Claude; Ken, Nov 15, on old Japan:
  // "they don't need to update")
  const asKept = await tripIsOver(b.tripId);
  const out: Record<string, PlaceHit> = {};
  // (all at once; whatever isn't found in 9 s is left for the next look — the day never waits on a picture)
  await Promise.all(asked.map((p) => Promise.race([
    placePhotosFor(String(p.query), String(p.line || p.query), near, { asKept }).then((h) => { out[p.key!] = h; }).catch(() => { out[p.key!] = null; }),
    new Promise<void>((ok) => setTimeout(ok, 9000)),
  ])));
  res.json({ places: out });
});

// GET /one/:id — one place as phones are told it (its photos' ids and photographers). A phone asks after it has just shown
// a place's first photo from before the place was looked at (Nov 16 2026), so the photographer is credited at once.
router.get("/one/:id", requireAuth, async (req, res) => {
  const row = await prisma.placePhoto.findUnique({ where: { id: String(req.params.id) }, select: { id: true, name: true, verdict: true, checkedAt: true, hours: true } }).catch(() => null);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ hit: (await knownHits([row])).get(row.id) ?? null });
});

// GET /known — every stop Wander has looked at (her line, its search, the answer), so a phone opening any day draws
// its photos in the first frame instead of moving the day as they come (tourist63: the page jumped ~8 s in)
router.get("/known", requireAuth, async (req: AuthRequest, res) => {
  const rows = await prisma.placePhoto.findMany({ where: { verdict: { in: ["yes", "no", "none"] } }, select: { id: true, query: true, line: true, name: true, verdict: true, checkedAt: true, hours: true } });
  const hits = await knownHits(rows);
  // (and the words each place's photos were judged against, when they aren't its line — a day asks for a stop of her map
  // list by its name with her description, so the phone keeps the place by those words too and draws its photo in the
  // first frame; without them, every such stop's photo arrived after the day was drawn and moved it — Nov 16 2026)
  const judged = new Map((await prisma.placePhotoCheck.findMany({ where: { placeRowId: { in: rows.map((r) => r.id) }, words: { not: null } }, distinct: ["placeRowId"], select: { placeRowId: true, words: true } })).map((c) => [c.placeRowId, c.words!]));
  res.set("Cache-Control", "private, max-age=600");
  // (each place's own id too: a phone corrects every copy it kept of the place by it — copies are kept by the words a day
  // sent, and words with her list's description weren't the words here, so a copy from before a check kept drawing a
  // photo the place no longer has; Nov 16 2026)
  res.json({ places: rows.map((r) => ({ id: r.id, query: r.query, line: r.line, ...(judged.get(r.id) && judged.get(r.id) !== r.line ? { words: judged.get(r.id) } : {}), hit: hits.get(r.id) ?? null })) });
  // (their hours, when missing or three days old, are fetched in the background — the next look has them; and each
  // place checked before the current rules — every photo shown checked, up to six — checked once more). Not for someone
  // whose trips are all over: every app open on old Japan refreshed 91 places' hours (Nov 15).
  if (await travelerTripsAllOver(req.user?.travelerId)) return;
  freshenHours();
  freshenPlaces();
});

// GET /about/:id — "About this place" for a checked place (services/placeAbout.ts): kept, or written now (about a
// minute). ?soon=1 (every Wander since Dec 3 2026): answered within 20 seconds, `{ writing: true }` while the piece is
// still being written, and the phone asks again (a phone drops a request held for a minute: sharedJob.ts). &fresh=1 is
// the person's own "Try again". Without ?soon the whole wait is held, as phones on an older Wander expect.
// (before /:id/:n, which would take "about" for an id)
router.get("/about/:id", requireAuth, async (req, res) => {
  const { aboutPlace } = await import("../services/placeAbout.js");
  // (WANDER_ABOUT_SOON_MS: the tests' shorter wait; production has none set and answers within 20 seconds)
  const opts = req.query.soon === "1" ? { soonMs: Number(process.env.WANDER_ABOUT_SOON_MS) || 20_000, fresh: req.query.fresh === "1" } : {};
  const r = await aboutPlace(String(req.params.id), opts).catch((e) => { console.warn("[place-about]", e?.message || e); return { error: "Wander couldn't write this just now. Try again in a minute." }; });
  if ("error" in r) { res.status(404).json(r); return; }
  if ("writing" in r) { res.set("Cache-Control", "no-store"); res.json(r); return; }
  res.set("Cache-Control", "private, max-age=3600");
  res.json(r);
});

// GET /about-lines — the lines of her plan with a piece of their own (no Google place: Wednesday's studios); and
// GET /about-line?title=… — that piece
router.get("/about-lines", requireAuth, async (_req, res) => {
  const { aboutLines } = await import("../services/placeAbout.js");
  res.set("Cache-Control", "private, max-age=600");
  res.json({ lines: await aboutLines() });
});
router.get("/about-line", requireAuth, async (req, res) => {
  const { aboutLine } = await import("../services/placeAbout.js");
  const r = await aboutLine(String(req.query.title || ""));
  if ("error" in r) { res.status(404).json(r); return; }
  res.set("Cache-Control", "private, max-age=3600");
  res.json(r);
});

// (`:which` is the photo's own id, or its place in the order — "0", "1" … — the addresses phones kept before Nov 16, which
// still open the place's photos in order. Kept by a phone only as long as Google's answer allows: its own max-age, a day)
router.get("/:id/:which", async (req, res) => {
  const which = String(req.params.which);
  const ok = /^\d{1,2}$/.test(which) || /^[a-z0-9]{20,40}$/.test(which);
  const p = ok ? await picture(String(req.params.id), which, req.query.size === "small").catch((e) => { console.warn("[place-photos] picture:", e?.message || e); return null; }) : null;
  if (!p) { res.set("Cache-Control", "no-store"); res.status(404).end(); return; }
  res.set("Cache-Control", `public, max-age=${Math.max(60, p.maxAge)}`);
  res.type(p.type).send(p.bytes);
});

export default router;
