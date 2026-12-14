/**
 * Papers kept from the trip (services/papers.ts — Ken, Oct 12 2026).
 *   POST /trip/:tripId          { file: { mediaType, data, name?, thumb? } } → read, filed under its day, kept
 *   GET  /trip/:tripId[?date=]  the papers this person may see, with short-lived links to view them
 *   GET  /file/:id?t=…[&small=1] one paper (or its small copy), by short-lived link — <img> can't send a sign-in
 *   POST /:id/remove            the person who kept it takes it out of sight (nothing is deleted)
 *   POST /:id/share             { share: "me" | "pair" | "group" } — the person who kept it says who sees it
 *   POST /:id/edit              { data, thumb } — its photo fitted on the phone (the original kept); /:id/original undoes
 *   POST /:id/border            { border: "Vietnam" | null } — the keeper says it's for a country's immigration, or not
 * A paper for the border (Ken, Dec 12 2026): POST /trip/:tripId with { border: "Vietnam" } keeps it as one, Just me;
 * Wander's reading also marks a visa or an arrival QR code kept any other way.
 */
import { Prisma } from "@prisma/client";
import { Router } from "express";
import jwt from "jsonwebtoken";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { tripMemberParam } from "../middleware/role.js";
import { paperOwnersFor, paperFile, readPaper, keepPaper, tripDays, townName, visibleWhere, shareOf, setPaperShare, paperLink, maySee, borderName, readForDesk, keepDesk } from "../services/papers.js";

const router = Router();
const SECRET = process.env.JWT_SECRET || "dev-secret";

// (opened in its own tab, so said as a plain page — the raw {"error": …} showed braces and all; verify21)
const plainPage = (words: string) => `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wander</title></head><body style="font:17px -apple-system,system-ui,sans-serif;background:#faf8f5;color:#3a3128;padding:48px 24px;text-align:center"><p>${words}</p></body></html>`;

// ── One paper, by short-lived link ──
router.get("/file/:id", async (req, res) => {
  let who: string | null = null;
  try {
    const payload = jwt.verify(String(req.query.t || ""), SECRET) as any;
    if (payload.paper !== String(req.params.id)) throw new Error("mismatch");
    who = typeof payload.who === "string" ? payload.who : null;
  } catch {
    res.status(403).type("html").send(plainPage("This link doesn't work any more. Open the paper again from Wander."));
    return;
  }
  const p = await prisma.tripPaper.findUnique({ where: { id: String(req.params.id) }, select: { bytes: true, thumb: true, mimeType: true, fileName: true, hidden: true, tripId: true, travelerId: true, share: true } });
  if (!p || p.hidden) { res.status(404).type("html").send(plainPage("This paper was removed from Wander.")); return; }
  // (a link for one person: still theirs to see? — its keeper may have kept it back since)
  if (who && !(await maySee(p, who))) { res.status(403).type("html").send(plainPage("This paper isn't shared with you any more.")); return; }
  const small = req.query.small === "1" && p.thumb;
  res.setHeader("Content-Type", small ? "image/jpeg" : p.mimeType);
  res.setHeader("Cache-Control", "private, max-age=86400");
  if (!small && p.fileName) res.setHeader("Content-Disposition", `inline; filename="${p.fileName.replace(/[^\w.\- ]+/g, "_")}"`);
  res.send(Buffer.from(small ? p.thumb! : p.bytes));
});

router.use(requireAuth);
router.param("tripId", tripMemberParam);

router.post("/trip/:tripId", async (req: AuthRequest, res) => {
  const travelerId = req.user?.travelerId;
  if (!travelerId) { res.status(403).json({ error: "Sign in first." }); return; }
  const file = paperFile(req.body?.file);
  if (typeof file === "string") { res.status(400).json({ error: file }); return; }
  const tripId = String(req.params.tripId);
  const days = await tripDays(tripId);
  // (kept from Home's "Papers for immigration in …": for that country, whatever the reading says)
  const forBorder = borderName(req.body?.border);
  // (a paper for the border is also read for the desk, at the same time: its numbers to copy and every word on it — Ken,
  // Dec 13 2026; kept for the keeper only. One Wander's reading takes for one is read for the desk just after)
  // (kept as a visa from Profile — Ken, Dec 13 2026: "I take a picture and it parses the all required information": read
  // for the desk too, and the reading says which of this person's borders it is for)
  const forDesk = !!forBorder || req.body?.desk === true;
  const countries: string[] = (Array.isArray(req.body?.borders) ? req.body.borders : []).map(borderName).filter(Boolean).slice(0, 8);
  const [read, desk] = await Promise.all([readPaper(file, days), forDesk ? readForDesk(file, { quick: true, countries }) : Promise.resolve(null)]);
  // (unread — Wander couldn't make it out — it's still kept, under today's trip day if there is one: the phone's today,
  // not the server's UTC day, which is still yesterday before 9 AM in Japan; verify21)
  const today = typeof req.body?.today === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.body.today) ? req.body.today : new Date().toISOString().slice(0, 10);
  const owners = await paperOwnersFor(travelerId);
  // (read, but nothing on it says a day — a welcome sheet, a menu, a temple ticket: the day it was kept, which is the day
  // they were there; six of Ken's 17 papers sat under "No day" by Oct 25)
  const todayOnTrip = days.some((d) => d.date === today) ? today : null;
  const paper = await keepPaper({ tripId, travelerId, authorName: req.user?.displayName || "", file,
    title: read?.title || (file.mediaType === "application/pdf" ? "A PDF" : "A photo"),
    dayDate: read?.date || todayOnTrip,
    summary: read?.summary || "Scout couldn't read this one, so it's kept as it is.", text: read?.text || null,
    border: forBorder || (forDesk ? desk?.country : null) || read?.border || null, own: forDesk });
  if (desk) await prisma.tripPaper.update({ where: { id: paper.id }, data: { desk } });
  else if (paper.border) void keepDesk(paper.id).catch(() => {});
  // (one like it already kept that day, by them or the one who shares theirs — two photos of the same bill; verify21: by
  // the first word of the title, "Yōyōkaku bill" ~ "Yōyōkaku ryokan bill, Karatsu")
  const first = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).find((w) => w.length >= 4) || "";
  // (…and, when both print an amount, the same amount — two different taxi rides on Oct 12 were called alike; verify22)
  const amounts = (s: string) => new Set((s.match(/[¥￥]\s?[\d,]{3,}|[\d,]{3,}\s?円/g) || []).map((a) => a.replace(/\D/g, "")));
  const sameAmount = (a: string, b: string) => { const x = amounts(a), y = amounts(b); return !x.size || !y.size || [...x].some((n) => y.has(n)); };
  const like = read && paper.dayDate ? (await prisma.tripPaper.findMany({ where: { tripId, hidden: false, dayDate: paper.dayDate, travelerId: { in: owners }, NOT: { id: paper.id } }, select: { title: true, summary: true, authorName: true, travelerId: true } }))
    .find((o) => first(o.title) && first(o.title) === first(paper.title) && sameAmount(o.summary, paper.summary)) : undefined;
  res.json({ paper: { ...paper, town: days.find((d) => d.date === paper.dayDate)?.town || null, read: !!read },
    alsoKept: like ? { by: like.travelerId === travelerId ? "You" : like.authorName, title: like.title } : null });
});

router.get("/trip/:tripId", async (req: AuthRequest, res) => {
  const travelerId = req.user?.travelerId;
  if (!travelerId) { res.status(403).json({ error: "Sign in first." }); return; }
  const tripId = String(req.params.tripId);
  const date = typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date) ? req.query.date : null;
  // (only the papers for the border: Home's "Papers for immigration", and the phone's copy of them)
  const border = req.query.border === "1";
  const owners = await paperOwnersFor(travelerId);
  const linkFor = (id: string, small = false) => paperLink(id, small, travelerId);
  const [papers, days] = await Promise.all([
    prisma.tripPaper.findMany({ where: { ...(await visibleWhere(tripId, travelerId)), ...(date ? { dayDate: date } : {}), ...(border ? { NOT: { border: null } } : {}) },
      // (the border's in the order they were kept: the order they're shown at the desk)
      orderBy: border ? [{ createdAt: "asc" }] : [{ dayDate: "desc" }, { createdAt: "desc" }],
      select: { id: true, title: true, summary: true, dayDate: true, authorName: true, travelerId: true, mimeType: true, createdAt: true, share: true, editedAt: true, border: true, thumb: false, desk: true } }),
    prisma.day.findMany({ where: { tripId }, select: { date: true, city: { select: { name: true } } } }),
  ]);
  const withThumb = new Set((await prisma.tripPaper.findMany({ where: { id: { in: papers.map((p) => p.id) }, NOT: { thumb: null } }, select: { id: true } })).map((p) => p.id));
  const town = (d: string | null) => { const day = d && days.find((x) => x.date.toISOString().slice(0, 10) === d); return day ? townName(day.city?.name || "") : null; };
  // (who else sees this person's papers — "Larisa" for Ken, "Ken" for Larisa, nobody for anyone else)
  const partner = owners.length > 1 ? (await prisma.traveler.findMany({ where: { id: { in: owners.filter((o) => o !== travelerId) } }, select: { displayName: true } })).map((t) => t.displayName)[0] || null : null;
  res.json({
    sharedWith: partner,
    papers: papers.map((p) => ({ id: p.id, title: p.title, summary: p.summary, dayDate: p.dayDate, town: town(p.dayDate), authorName: p.authorName,
      mine: p.travelerId === travelerId, pdf: p.mimeType === "application/pdf", createdAt: p.createdAt,
      // (who sees it: a paper of their partner's that they can see is never "me")
      share: shareOf(p.share, p.travelerId === travelerId ? !!partner : true),
      ...(p.editedAt ? { edited: true } : {}),
      // (for a country's immigration; and which copy of its file this is, so a phone's saved copy is made again after an edit)
      border: p.border, version: (p.editedAt || p.createdAt).toISOString(),
      // (its numbers and words, read for the desk: to whoever may see the paper itself — its keeper, and their partner
      // once the keeper says so, as when one letter covers them both)
      ...(border && (p as any).desk ? { desk: (p as any).desk } : {}),
      // (whose a paper for a border is, as printed on it, on every list: two e-visas kept the same day read alike in
      // Documents; Dec 14 2026. The names only; its numbers and words go with the border's list alone)
      ...(p.border && Array.isArray((p as any).desk?.people) && (p as any).desk.people.length
        ? { people: ((p as any).desk.people as unknown[]).filter((n): n is string => typeof n === "string" && !!n.trim()).slice(0, 8) } : {}),
      url: linkFor(p.id), smallUrl: withThumb.has(p.id) ? linkFor(p.id, true) : null })),
  });
});

// ── Its photo fitted (corners, Crisper — the phone's PaperEdit) by the person who kept it; the photo as first kept is
// kept, once; Wander reads its words again (a straightened, crisper sheet reads better) ──
router.post("/:id/edit", async (req: AuthRequest, res) => {
  const p = await prisma.tripPaper.findUnique({ where: { id: String(req.params.id) }, select: { id: true, tripId: true, travelerId: true, hidden: true, mimeType: true, bytes: true, thumb: true, original: false, editedAt: true } });
  if (!p || p.hidden) { res.status(404).json({ error: "That paper isn't here any more." }); return; }
  if (p.travelerId !== req.user?.travelerId) { res.status(403).json({ error: "Only the person who kept a paper can edit it." }); return; }
  if (p.mimeType === "application/pdf") { res.status(400).json({ error: "A PDF can't be edited here." }); return; }
  const file = paperFile({ mediaType: "image/jpeg", data: req.body?.data, thumb: req.body?.thumb });
  if (typeof file === "string") { res.status(400).json({ error: file }); return; }
  await prisma.tripPaper.update({ where: { id: p.id }, data: {
    ...(p.editedAt ? {} : { original: p.bytes, originalThumb: p.thumb }),
    bytes: Buffer.from(file.data, "base64"), mimeType: "image/jpeg", editedAt: new Date(),
    ...(file.thumb ? { thumb: Buffer.from(file.thumb.split(",")[1], "base64") } : {}),
  } });
  res.json({ ok: true });
  void rereadWords(p.id, p.tripId, file);
});

// ── …and back to the photo as first kept ──
router.post("/:id/original", async (req: AuthRequest, res) => {
  const p = await prisma.tripPaper.findUnique({ where: { id: String(req.params.id) }, select: { id: true, tripId: true, travelerId: true, hidden: true, original: true, originalThumb: true } });
  if (!p || p.hidden) { res.status(404).json({ error: "That paper isn't here any more." }); return; }
  if (p.travelerId !== req.user?.travelerId) { res.status(403).json({ error: "Only the person who kept a paper can edit it." }); return; }
  if (!p.original) { res.json({ ok: true }); return; }
  await prisma.tripPaper.update({ where: { id: p.id }, data: { bytes: p.original, thumb: p.originalThumb, original: null, originalThumb: null, editedAt: null } });
  res.json({ ok: true });
  void rereadWords(p.id, p.tripId, { mediaType: "image/jpeg", data: Buffer.from(p.original).toString("base64") });
});

/** The words printed on it, read again from its photo now (only the words — its title, day and summary stay; never for a
 *  paper for the border, whose words aren't kept) */
async function rereadWords(id: string, tripId: string, file: { mediaType: string; data: string }) {
  if (process.env.VITEST && !process.env.WANDER_TEST_READ) return;   // (the suite never pays for a read)
  // (a paper for the border: its numbers and words for the desk, read again from the photo as it is now)
  if ((await prisma.tripPaper.findUnique({ where: { id }, select: { border: true } }))?.border) {
    try { await keepDesk(id); } catch (e: any) { console.warn("[papers] desk re-read after edit:", e?.message || e); }
    return;
  }
  try {
    const r = await readPaper(file, await tripDays(tripId));
    if (r?.text) await prisma.tripPaper.update({ where: { id }, data: { text: r.text } });
  } catch (e: any) { console.warn("[papers] re-read after edit:", e?.message || e); }
}

// ── For a country's immigration, or not: the keeper's say (a paper Wander's reading took for one, or one kept before) ──
router.post("/:id/border", async (req: AuthRequest, res) => {
  const want = req.body?.border === null ? null : borderName(req.body?.border);
  if (want === null && req.body?.border !== null) { res.status(400).json({ error: "Which country is it for?" }); return; }
  const p = await prisma.tripPaper.findUnique({ where: { id: String(req.params.id) }, select: { travelerId: true, hidden: true, desk: true, border: true } });
  if (!p || p.hidden) { res.status(404).json({ error: "That paper isn't here any more." }); return; }
  if (p.travelerId !== req.user?.travelerId) { res.status(403).json({ error: "Only the person who kept a paper can change that." }); return; }
  // (its printed words go when it becomes one: they carry a passport's details. It becomes Just me then; one already
  // for a border keeps who sees it, so "Read its numbers" never takes a letter out of a partner's Wander)
  await prisma.tripPaper.update({ where: { id: String(req.params.id) }, data: want ? { border: want, text: null, ...(p.border ? {} : { share: "me" }) } : { border: null, desk: Prisma.DbNull } });
  res.json({ ok: true, border: want });
  if (want && !p.desk) void keepDesk(String(req.params.id)).catch(() => {});
});

router.post("/:id/share", async (req: AuthRequest, res) => {
  const want = req.body?.share;
  if (want !== "me" && want !== "pair" && want !== "group") { res.status(400).json({ error: "Just you, the two of you, or everyone?" }); return; }
  const r = await setPaperShare(String(req.params.id), req.user?.travelerId || "", want);
  if ("error" in r) { res.status(/kept a paper/.test(r.error) ? 403 : /isn't here/.test(r.error) ? 404 : 400).json({ error: r.error }); return; }
  res.json(r);
});

router.post("/:id/remove", async (req: AuthRequest, res) => {
  const p = await prisma.tripPaper.findUnique({ where: { id: String(req.params.id) }, select: { travelerId: true } });
  if (!p) { res.status(404).json({ error: "That paper isn't here any more." }); return; }
  if (p.travelerId !== req.user?.travelerId) { res.status(403).json({ error: "Only the person who kept a paper can remove it." }); return; }
  await prisma.tripPaper.update({ where: { id: String(req.params.id) }, data: { hidden: true } });
  // (a card about it, if it was shared, goes too)
  await prisma.tripAlert.updateMany({ where: { paperId: String(req.params.id), withdrawnAt: null }, data: { withdrawnAt: new Date() } });
  res.json({ ok: true });
});

export default router;
