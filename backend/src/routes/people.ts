/**
 * People on a trip — who's in, how they sign in, and personal links sent from inside Wander.
 *
 * GET  /api/people/:tripId        Everyone in the group, with a plain status. Trip members only.
 *                                 Never returns link codes.
 * POST /api/people/:tripId/link   { travelerId } → a new personal link for that person. Planners only.
 *                                 The phone shares it (Messages); Wander never shows it in a list.
 *
 * A personal link signs its person in on a new phone. Once that person sets up Face ID, the link
 * has done its job and stops working (see isLinkRetired in services/passkeys.ts); a planner can send
 * a new one at any time.
 */

import { Router } from "express";
import crypto from "crypto";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { getUserRole } from "../middleware/role.js";
import { normalizeCredentials } from "../services/passkeys.js";
import { isReviewer, REVIEWER_LABEL } from "../services/reviewer.js";
import { FOLLOWER, FOLLOWER_LABEL, isFollower, notOfTheTrip, followedNames } from "../services/follower.js";
import { isPlanTrip } from "../services/planTrip.js";
import { personCountries } from "../services/cityFor.js";

/** A trip built from a plan: the countries of this person's own days, for the message that carries their link (Batch 158,
 *  Dec 8 2026; Ken: "only countries the person visits on there own invitation"). Empty on her Guide's trip or an unknown name. */
const countriesFor = async (tripId: string, name: string): Promise<string[]> =>
  (await isPlanTrip(tripId).catch(() => false)) ? personCountries(tripId, name).catch(() => [] as string[]) : [];

/** Of these people, those the server holds something for that only they could have done, signed in on their own phone
 *  (Batch 232o). Each table below takes the person's id from the sign-in that sent it, never from what the phone says:
 *  a sign-in recorded (every sign-in, by Face ID, by their link or by name, sends one: routes/auth.ts, /login-event); a
 *  trip chosen as theirs (trip_members.opened_at: set only while they are signed in, by opening their link, switching
 *  trips, or making or importing one); a Scout question (chat_messages, role "user"; Andy asked Scout eleven in Japan with
 *  neither of the first two on record); a note (trip_notes, typed or kept through Scout); a photo, a paper; their phone
 *  allowing a buzz (push_subscriptions); a WanderMint card answered by a finger (egg_events of FINGER_EGG_KINDS, below);
 *  "Tell Ken", an idea for Wander; a plan
 *  of their own on a day (day_choices); a deadline or to-do ticked (action_marks); a note to the group marked seen ("got") or kept
 *  for later (trip_alert_seen); an amount they added (trip_expenses.added_by_id); and Japan's reactions, notes on ideas,
 *  reflections and personal day items.
 *  Left out, because someone else or the server writes them in a person's name: a link claimed (a link Ken or Larisa makes
 *  for someone already on the trip is claimed when it is MADE); joining the trip (made when they're invited); learnings
 *  (Scout names whom one is about); traveler_documents (kept under a profile from her Guide's import); Scout's own rows in
 *  chat_messages (the answer, a fresh start); trip_alerts sent to someone (from_id is the sender, to_id the reader);
 *  wander_idea_members (no route makes one; they're added outside the app); and the WanderMint events the screen writes
 *  by itself (Batch 232p, reader-13: "shown" is sent the moment Home draws the card, so any sign-in as that person that
 *  is not their own phone, a look at their Home, wrote it without a finger).
 *  Anyone not proven reads as an invite not opened yet. One query per kind, all at once; none when no one needs proving. */
/** The WanderMint events only a finger writes (components/EggCard.tsx, lib/eggs.ts, components/EggSettings.tsx): "held"
 *  (a finger on the card), "later", "stopped" ("Want these to stop?"), "more" (its link), "started" (Undo, or the
 *  switch in settings). Never counted: "opened" (Home's first look of the day), "shown" and "reshown" (the card drawn),
 *  "faded" (its time to read ran out, or the person left Home), "failed" (the phone couldn't fetch it), and "closed",
 *  which a tap on ✕ or beside the card writes but so does a scroll, and a scroll can be the page's own. */
export const FINGER_EGG_KINDS = ["held", "later", "stopped", "more", "started"];

async function openedWander(ids: string[]): Promise<Set<string>> {
  if (!ids.length) return new Set();
  const who = { in: ids };
  const one = { travelerId: true } as const;
  const found = await Promise.all([
    prisma.loginEvent.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.tripMember.findMany({ where: { travelerId: who, openedAt: { not: null } }, select: one, distinct: ["travelerId"] }),
    prisma.chatMessage.findMany({ where: { travelerId: who, role: "user" }, select: one, distinct: ["travelerId"] }),
    prisma.tripNote.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.tripPhoto.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.tripPaper.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.pushSubscription.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.eggEvent.findMany({ where: { travelerId: who, kind: { in: FINGER_EGG_KINDS } }, select: one, distinct: ["travelerId"] }),
    prisma.tellKen.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.wanderIdea.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.dayChoice.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.actionMark.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.tripAlertSeen.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.experienceReaction.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.experienceNote.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.reflection.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.personalItem.findMany({ where: { travelerId: who }, select: one, distinct: ["travelerId"] }),
    prisma.tripExpense.findMany({ where: { addedById: who }, select: { addedById: true }, distinct: ["addedById"] })
      .then((r) => r.map((x) => ({ travelerId: x.addedById }))),
  ]);
  return new Set(found.flat().map((x) => x.travelerId).filter((x): x is string => !!x));
}

const router = Router();
router.use(requireAuth);

type Status = "face-id" | "link" | "not-yet";

router.get("/:tripId", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  const myRole = req.user?.travelerId ? await getUserRole(req.user.travelerId, tripId) : null;
  if (!myRole) { res.status(403).json({ error: "Not a member of this trip" }); return; }

  // This trip's group only: its members, and anyone invited who hasn't opened their link yet.
  // (Another trip's group never shows here.)
  const [members, pending] = await Promise.all([
    prisma.tripMember.findMany({ where: { tripId }, include: { traveler: { select: { id: true, displayName: true, webauthnCredentials: true, createdAt: true } } }, orderBy: { joinedAt: "asc" } }),
    prisma.tripInvite.findMany({ where: { tripId, claimedByTravelerId: null }, orderBy: { createdAt: "asc" } }),
  ]);
  // Who has opened Wander, by what the server holds (Batch 232o; Ken reads the row to learn whether someone he showed
  // Wander to came back. A member with no Face ID and no sign-in read "Has opened Wander"): openedWander, below. Only the
  // members it can change are asked about: Face ID already says so, and the reader is signed in now.
  const opened = await openedWander(members
    .filter((m) => m.traveler.id !== req.user?.travelerId && normalizeCredentials(m.traveler.webauthnCredentials).length === 0)
    .map((m) => m.traveler.id));
  const joined: { travelerId: string; name: string; role: string | null; status: Status; faceIdPhones: number; isMe: boolean; label?: string; following?: boolean }[] = members.map((m) => {
    const faceIdPhones = normalizeCredentials(m.traveler.webauthnCredentials).length;
    const status: Status = faceIdPhones > 0 ? "face-id" : opened.has(m.traveler.id) || m.traveler.id === req.user?.travelerId ? "link" : "not-yet";
    return { travelerId: m.traveler.id, name: m.traveler.displayName, role: m.role, status, faceIdPhones, isMe: m.traveler.id === req.user?.travelerId,
      ...(isReviewer(m) ? { label: REVIEWER_LABEL } : isFollower(m) ? { label: FOLLOWER_LABEL, following: true } : {}) };
  });
  // (a reviewer account is kept, said for what it is, after the people and after anyone still invited, for whoever plans
  // the trip and for the account itself; no one else is shown it: services/reviewer.ts)
  // (someone following from home the same way, Batch 220: Ken's ruling, "they're only following [Larisa and] me, not the others")
  const people = joined.filter((p) => !notOfTheTrip(p));
  const memberNames = new Set(joined.map((p) => p.name.toLowerCase()));
  const stillOut = Array.from(new Map(pending.filter((i) => !memberNames.has(i.expectedName.toLowerCase())).map((i) => [i.expectedName.toLowerCase(), i])).values());
  const invited = stillOut.filter((i) => i.role !== FOLLOWER);
  for (const i of invited) {
    const existing = await prisma.traveler.findFirst({ where: { displayName: { equals: i.expectedName, mode: "insensitive" } }, select: { id: true } });
    people.push({ travelerId: existing?.id || `invite:${i.id}`, name: i.expectedName, role: null as any, status: "not-yet", faceIdPhones: 0, isMe: false });
  }
  people.push(...joined.filter((p) => notOfTheTrip(p) && (myRole === "planner" || p.isMe)));
  // (…and a follower's link not opened yet, for whoever plans the trip)
  if (myRole === "planner") for (const i of stillOut.filter((x) => x.role === FOLLOWER)) {
    const existing = await prisma.traveler.findFirst({ where: { displayName: { equals: i.expectedName, mode: "insensitive" } }, select: { id: true } });
    people.push({ travelerId: existing?.id || `invite:${i.id}`, name: i.expectedName, role: null as any, status: "not-yet", faceIdPhones: 0, isMe: false, label: `${FOLLOWER_LABEL} · hasn't opened their link yet`, following: true });
  }
  // Someone following from home is shown the people they follow and themselves: the trip's other people are not theirs to list.
  const meRow = members.find((m) => m.traveler.id === req.user?.travelerId);
  if (meRow && isFollower(meRow)) {
    const theirs = new Set((meRow.followsTravelerId ? await followedNames(tripId, meRow.followsTravelerId) : []).map((n) => n.toLowerCase()));
    res.json({ people: people.filter((p) => p.isMe || theirs.has(p.name.toLowerCase())), canSendLinks: false, notInvited: [], alsoOnTrip: [] });
    return;
  }
  // (for a planner adding someone: the trip's list of people whose first name no member and no open link has yet)
  let notInvited: string[] = [];
  // (for everyone else, Batch 159, Dec 8 2026: the same names, said as people on the trip. The second walk's person from another family
  // tapped "Who's on this trip" and her own husband and daughter were missing: only accounts and links were listed)
  let alsoOnTrip: string[] = [];
  const roster = await prisma.tripPerson.findMany({ where: { tripId }, orderBy: { sortOrder: "asc" }, select: { name: true } });
  const firstWord = (s: string) => s.trim().toLowerCase().split(/\s+/)[0];
  const taken = new Set([...members.filter((m) => !isFollower(m)).map((m) => firstWord(m.traveler.displayName)), ...pending.filter((i) => i.role !== FOLLOWER).map((i) => firstWord(i.expectedName))]);
  const rest = roster.map((r) => r.name).filter((n) => !taken.has(firstWord(n)));
  if (myRole === "planner") notInvited = rest;
  else alsoOnTrip = rest;
  res.json({ people, canSendLinks: myRole === "planner", notInvited, alsoOnTrip });
});

router.post("/:tripId/link", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  const myRole = req.user?.travelerId ? await getUserRole(req.user.travelerId, tripId) : null;
  if (myRole !== "planner") {
    res.status(403).json({ error: "Only Ken or Larisa can send links." });
    return;
  }
  const traveler = await prisma.traveler.findUnique({ where: { id: String(req.body?.travelerId || "") } });
  if (!traveler) { res.status(404).json({ error: "We couldn't find that person." }); return; }
  const member = await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId, travelerId: traveler.id } } });
  const inviteToken = crypto.randomBytes(18).toString("base64url");
  // (a new link for someone invited to follow from home, who hasn't opened the first: it still makes a follower, never a traveler)
  const asFollower = member ? null : await prisma.tripInvite.findFirst({
    where: { tripId, role: FOLLOWER, claimedByTravelerId: null, expectedName: { equals: traveler.displayName, mode: "insensitive" } }, orderBy: { createdAt: "desc" },
  });
  await prisma.tripInvite.create({
    data: {
      tripId, expectedName: traveler.displayName, inviteToken,
      // Already on the trip: the link simply signs them in. Not yet: opening it adds them to the trip.
      ...(member ? { claimedByTravelerId: traveler.id, claimedAt: new Date() } : {}),
      ...(asFollower ? { role: FOLLOWER, followsTravelerId: asFollower.followsTravelerId } : {}),
    },
  });
  console.log(`[people] ${req.user?.displayName} made a new link for ${traveler.displayName}`);
  res.json({ token: inviteToken, name: traveler.displayName, countries: await countriesFor(tripId, traveler.displayName) });
});

/**
 * POST /api/people/:tripId/add { name } — "Add someone": let a person into Wander AND onto this trip.
 * Planners of that trip only. Being in Wander and being on a trip are separate: someone already
 * in Wander (from another trip) keeps their account and just gets this trip too; someone new is
 * created when they open their link. Returns their personal link, to show as a QR code or send.
 */
router.post("/:tripId/add", async (req: AuthRequest, res) => {
  const tripId = req.params.tripId as string;
  const myRole = req.user?.travelerId ? await getUserRole(req.user.travelerId, tripId) : null;
  if (myRole !== "planner") {
    res.status(403).json({ error: "Only the trip's planners can add people." });
    return;
  }
  const name = String(req.body?.name || "").replace(/\s+/g, " ").trim();
  if (!name || name.length > 40 || !/\p{L}/u.test(name)) {
    res.status(400).json({ error: "What's their name? (First name is fine.)" });
    return;
  }
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { name: true } });
  if (!trip) { res.status(404).json({ error: "We couldn't find that trip." }); return; }

  const existing = await prisma.traveler.findFirst({ where: { displayName: { equals: name, mode: "insensitive" } } });
  const member = existing
    ? await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId, travelerId: existing.id } } })
    : null;
  const displayName = existing?.displayName || name;
  // A name already in Wander could be that person on a new phone — or someone else with the same
  // name. The link signs its holder in AS that person (their documents too), so it's never made on a
  // guess: the planner says which first (samePerson: true), or picks a fuller name ("Julie B.").
  if (existing && req.body?.samePerson !== true) {
    res.status(409).json({
      error: `${displayName} is already ${member ? `on ${trip.name}` : "in Wander"}.`,
      sameName: true, name: displayName, onTrip: !!member, tripName: trip.name,
    });
    return;
  }
  // { following: true }: they follow the trip from home, as the planner adding them sees it (services/follower.ts).
  // Someone already on the trip stays what they are.
  const following = req.body?.following === true;
  if (following && member) {
    res.status(409).json({ error: `${displayName} is already on ${trip.name}.`, onTrip: true, name: displayName, tripName: trip.name });
    return;
  }
  const inviteToken = crypto.randomBytes(18).toString("base64url");
  await prisma.tripInvite.create({
    data: {
      tripId, expectedName: displayName, inviteToken,
      // Already on this trip: the link simply signs them in. Otherwise opening it adds them (and,
      // if they're new to Wander, creates them) — see POST /api/auth/join.
      ...(member && existing ? { claimedByTravelerId: existing.id, claimedAt: new Date() } : {}),
      ...(following ? { role: FOLLOWER, followsTravelerId: req.user!.travelerId } : {}),
    },
  });
  console.log(`[people] ${req.user?.displayName} added ${displayName} to ${trip.name} (${existing ? member ? "already on it" : "already in Wander" : "new to Wander"})`);
  res.status(201).json({
    token: inviteToken, name: displayName, tripName: trip.name,
    alreadyInWander: !!existing, alreadyOnTrip: !!member,
    // (an invitation names only the countries its person visits; a follower's names the followed person's)
    countries: await countriesFor(tripId, following ? req.user!.displayName : displayName),
    ...(following ? { following: true } : {}),
  });
});

export default router;
