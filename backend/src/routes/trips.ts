import { Router } from "express";
import prisma from "../services/db.js";
import crypto from "crypto";
import { logChange } from "../services/changeLog.js";
import { syncTripDates } from "../services/syncTripDates.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { getUserRole } from "../middleware/role.js";
import { notOfTheTrip } from "../services/follower.js";   // (a reviewer account, or someone following from home: Batch 220)
import { itemMemberParam } from "../middleware/role.js";
import { tripOf } from "../middleware/tripGuard.js";
import { currentTripIdFor, chooseTrip } from "../services/currentTrip.js";
import { isPlanTrip, planTripIds } from "../services/planTrip.js";

const router = Router();
router.use(requireAuth);
// A route naming one item is for the people on that item's trip (Oct 1 2026)
// (opening a trip that isn't yours is "not found", as GET /:id always said — it doesn't confirm the trip exists; its
// other routes answer "not yours", as /:id/members always did)
const openTripGuard = itemMemberParam(tripOf.trip, { status: 404, error: "Trip not found" });
const tripGuard = itemMemberParam(tripOf.trip, { status: 403, error: "Not a member of this trip" });
router.param("id", (req, res, next, id) => (req.method === "GET" && /^\/[^/]+\/?$/.test(req.path) ? openTripGuard : tripGuard)(req, res, next, id));

// Each person sees only the trips they're on. Two trips can have two different groups: someone
// invited to one never sees the other. (Signed in without a person — the old shared access code —
// keeps the whole list, as before.)
function myTrips(req: AuthRequest) {
  const travelerId = req.user?.travelerId;
  return travelerId ? { tripMembers: { some: { travelerId } } } : {};
}

// List my trips, each with my role on it
router.get("/", async (req: AuthRequest, res) => {
  const trips = await prisma.trip.findMany({
    where: myTrips(req),
    orderBy: { lastOpenedAt: { sort: "desc", nulls: "last" } },
    include: {
      cities: { where: { hidden: false }, orderBy: { sequenceOrder: "asc" } },
      _count: { select: { experiences: true, days: true } },
      sheetSyncConfig: { select: { lastSyncAt: true } },
      ...(req.user?.travelerId ? { tripMembers: { where: { travelerId: req.user.travelerId }, select: { role: true, openedAt: true } } } : {}),
    },
  });
  // (myOpenedAt: when this person last chose the trip — the trip menu lists theirs in that order, Nov 16 2026)
  // (plan: built from a plan, not a sheet — S2d; one query for the whole list)
  const plans = await planTripIds(trips.map((t) => t.id));
  res.json(trips.map(({ tripMembers, ...t }: any) => ({ ...t, plan: plans.has(t.id), myRole: tripMembers?.[0]?.role || null, myOpenedAt: tripMembers?.[0]?.openedAt || null })));
});

// This person's current trip (services/currentTrip.ts: each person's own, Nov 16 2026 — it was one switch for all of
// Wander, so Ken opening one trip moved everyone)
router.get("/active", async (req: AuthRequest, res) => {
  const include = {
    cities: { where: { hidden: false }, orderBy: { sequenceOrder: "asc" as const } },
    routeSegments: { orderBy: { sequenceOrder: "asc" as const } },
    days: { orderBy: { date: "asc" as const }, include: { city: true } },
    sheetSyncConfig: { select: { lastSyncAt: true } },
  };
  let trip;
  if (req.user?.travelerId) {
    const id = await currentTripIdFor(req.user.travelerId);
    trip = id ? await prisma.trip.findUnique({ where: { id }, include }) : null;
  } else {
    // (signed in by the old shared access code, with no person: the trip chosen or made most recently — by when that
    // happened, never by "last changed", which this very read's stamp below can move after a newer trip is made)
    const order = [{ lastOpenedAt: { sort: "desc" as const, nulls: "last" as const } }, { createdAt: "desc" as const }];
    trip = await prisma.trip.findFirst({ where: { status: "active" }, orderBy: order, include })
      || await prisma.trip.findFirst({ orderBy: order, include });
  }
  // Stamp lastOpenedAt
  if (trip) {
    prisma.trip.update({ where: { id: trip.id }, data: { lastOpenedAt: new Date() } }).catch(() => {});
  }
  res.json(trip && { ...trip, plan: await isPlanTrip(trip.id) });
});

// Get trip by ID (only a trip I'm on)
router.get("/:id", async (req: AuthRequest, res) => {
  if (req.user?.travelerId && !(await getUserRole(req.user.travelerId, req.params.id as string))) {
    res.status(404).json({ error: "Trip not found" });
    return;
  }
  const trip = await prisma.trip.findUnique({
    where: { id: req.params.id as string },
    include: {
      cities: { where: { hidden: false }, orderBy: { sequenceOrder: "asc" } },
      routeSegments: { orderBy: { sequenceOrder: "asc" } },
      days: { orderBy: { date: "asc" }, include: { city: true } },
    },
  });
  if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }
  res.json({ ...trip, plan: await isPlanTrip(trip.id) });
});

// Create trip
router.post("/", async (req: AuthRequest, res) => {
  const { name, startDate, endDate, cities, routeSegments, skipDocumentCarryOver, members, dateState } = req.body;

  if (!name?.trim()) { res.status(400).json({ error: "Trip name is required" }); return; }

  // Validate dates if both provided
  if (startDate && endDate && new Date(startDate) > new Date(endDate)) {
    res.status(400).json({
      error: "Looks like the dates are swapped — did you mean " +
        `${new Date(endDate).toISOString().slice(0, 10)} to ${new Date(startDate).toISOString().slice(0, 10)}?`,
    });
    return;
  }

  // Dateless trips: startDate/endDate no longer required
  const datesKnown = dateState !== "not_yet";

  // (other trips are left as they are: a new trip becomes the creator's current trip only — Nov 16 2026; it used to
  // archive every other trip, for everyone)
  const trip = await prisma.trip.create({
    data: {
      name,
      startDate: startDate ? new Date(startDate) : null,
      endDate: endDate ? new Date(endDate) : null,
      datesKnown,
      status: "active",
      lastOpenedAt: new Date(),
      inviteToken: crypto.randomBytes(6).toString("hex"),
    },
  });

  // Add creator as planner (was "owner", now "planner")
  if (req.user?.travelerId) {
    await prisma.tripMember.create({
      data: { tripId: trip.id, travelerId: req.user.travelerId, role: "planner" },
    });
    await chooseTrip(req.user.travelerId, trip.id);
  }

  // Generate personal invite tokens for named members
  if (members && Array.isArray(members)) {
    for (const rawName of members) {
      const memberName = (rawName as string).trim();
      if (!memberName) continue;
      const personalToken = crypto.randomBytes(8).toString("hex");
      await prisma.tripInvite.create({
        data: {
          tripId: trip.id,
          expectedName: memberName,
          inviteToken: personalToken,
        },
      });
    }
  }

  // Create cities if provided
  if (cities && Array.isArray(cities)) {
    for (let i = 0; i < cities.length; i++) {
      const c = cities[i];
      const city = await prisma.city.create({
        data: {
          tripId: trip.id,
          name: c.name,
          country: c.country || null,
          latitude: c.latitude ?? null,
          longitude: c.longitude ?? null,
          sequenceOrder: i,
          arrivalDate: c.arrivalDate ? new Date(c.arrivalDate) : null,
          departureDate: c.departureDate ? new Date(c.departureDate) : null,
        },
      });

      // Create days for each city based on arrival/departure
      if (c.arrivalDate && c.departureDate) {
        const arrival = new Date(c.arrivalDate);
        const departure = new Date(c.departureDate);
        for (let d = new Date(arrival); d <= departure; d.setUTCDate(d.getUTCDate() + 1)) {
          await prisma.day.create({
            data: {
              tripId: trip.id,
              cityId: city.id,
              date: new Date(d),
            },
          });
        }
      }
    }
  }

  // Create route segments if provided
  if (routeSegments && Array.isArray(routeSegments)) {
    for (let i = 0; i < routeSegments.length; i++) {
      const rs = routeSegments[i];
      await prisma.routeSegment.create({
        data: {
          tripId: trip.id,
          originCity: rs.originCity,
          destinationCity: rs.destinationCity,
          sequenceOrder: i,
          transportMode: rs.transportMode || "other",
          departureDate: rs.departureDate ? new Date(rs.departureDate) : null,
          notes: rs.notes || null,
        },
      });
    }
  }

  await syncTripDates(trip.id);

  await logChange({
    user: req.user!,
    tripId: trip.id,
    actionType: "trip_created",
    entityType: "trip",
    entityId: trip.id,
    entityName: trip.name,
    description: `${req.user!.displayName} created trip "${trip.name}"`,
    newState: trip,
  });

  // Carry forward portable documents (passport, frequent_flyer, insurance) from the creating user's most recent other trip
  if (!skipDocumentCarryOver) try {
    const portableTypes = ["passport", "frequent_flyer", "insurance"];
    // Find the most recent trip where this user has a traveler profile with portable documents
    const recentProfile = await prisma.travelerProfile.findFirst({
      where: {
        userCode: req.user!.code,
        tripId: { not: trip.id },
        documents: { some: { type: { in: portableTypes as any[] } } },
      },
      orderBy: { createdAt: "desc" },
      include: { documents: { where: { type: { in: portableTypes as any[] } } } },
    });

    if (recentProfile) {
      // Also carry over other users' portable docs from the same trip
      const allProfiles = await prisma.travelerProfile.findMany({
        where: { tripId: recentProfile.tripId },
        include: { documents: { where: { type: { in: portableTypes as any[] } } } },
      });

      for (const profile of allProfiles) {
        if (profile.documents.length === 0) continue;

        const newProfile = await prisma.travelerProfile.upsert({
          where: { tripId_userCode: { tripId: trip.id, userCode: profile.userCode } },
          create: {
            tripId: trip.id,
            userCode: profile.userCode,
            displayName: profile.displayName,
          },
          update: {},
        });

        for (const doc of profile.documents) {
          const exists = await prisma.travelerDocument.findFirst({
            where: { profileId: newProfile.id, type: doc.type },
          });
          if (!exists) {
            await prisma.travelerDocument.create({
              data: {
                profileId: newProfile.id,
                type: doc.type,
                label: doc.label,
                data: doc.data as any,
                isPrivate: doc.isPrivate,
              },
            });
          }
        }
      }
    }
  } catch {
    // Document carry-over is best-effort — don't fail trip creation
  }

  const full = await prisma.trip.findUnique({
    where: { id: trip.id },
    include: {
      cities: { where: { hidden: false }, orderBy: { sequenceOrder: "asc" } },
      routeSegments: { orderBy: { sequenceOrder: "asc" } },
      days: { orderBy: { date: "asc" }, include: { city: true } },
    },
  });

  // Include invite data so the frontend can show invite links immediately after creation
  const invites = await prisma.tripInvite.findMany({
    where: { tripId: trip.id },
    select: { expectedName: true, inviteToken: true },
  });

  res.status(201).json({ ...full, invites });
});

// Choose a trip: it becomes THIS person's current trip, and nobody else's moves (Nov 16 2026: it archived every other
// trip for all of Wander). Its status is left alone — a past trip stays a past trip.
router.post("/:id/activate", async (req: AuthRequest, res) => {
  const trip = await prisma.trip.findUnique({ where: { id: req.params.id as string }, select: { id: true } });
  if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }
  // (tripGuard above already refused a trip this person isn't on; a sign-in with no person chooses nothing)
  if (req.user?.travelerId && !(await chooseTrip(req.user.travelerId, trip.id))) {
    res.status(403).json({ error: "Not a member of this trip" });
    return;
  }

  // (the phone reads only `plan` from this answer and loads the trip itself next; the trip's cities, legs and days were
  // sent too, three more trips to the database each time — Nov 21 2026, a trip switch took 4 s on production)
  const [updated, plan] = await Promise.all([
    prisma.trip.update({ where: { id: trip.id }, data: { lastOpenedAt: new Date() } }),
    isPlanTrip(trip.id),
  ]);

  res.json({ ...updated, plan });
});

// Update trip (dates, name)
router.patch("/:id", async (req: AuthRequest, res) => {
  const existing = await prisma.trip.findUnique({ where: { id: req.params.id as string } });
  if (!existing) { res.status(404).json({ error: "Trip not found" }); return; }

  const { name, tagline } = req.body;

  if (name !== undefined && !name?.trim()) {
    res.status(400).json({ error: "Trip name can't be empty" });
    return;
  }

  const trip = await prisma.trip.update({
    where: { id: req.params.id as string },
    data: {
      ...(name !== undefined && { name }),
      ...(tagline !== undefined && { tagline: tagline || null }),
    },
  });

  // Trip dates always derived from actual day records
  await syncTripDates(trip.id);

  await logChange({
    user: req.user!,
    tripId: trip.id,
    actionType: "trip_edited",
    entityType: "trip",
    entityId: trip.id,
    entityName: trip.name,
    description: `${req.user!.displayName} updated trip "${trip.name}"`,
    previousState: existing,
    newState: trip,
  });

  const full = await prisma.trip.findUnique({
    where: { id: trip.id },
    include: {
      cities: { where: { hidden: false }, orderBy: { sequenceOrder: "asc" } },
      routeSegments: { orderBy: { sequenceOrder: "asc" } },
      days: { orderBy: { date: "asc" }, include: { city: true } },
    },
  });
  res.json(full);
});

// Delete trip
router.delete("/:id", async (req: AuthRequest, res) => {
  const existing = await prisma.trip.findUnique({
    where: { id: req.params.id as string },
    include: { sheetSyncConfig: { select: { id: true } } },
  });
  if (!existing) { res.status(404).json({ error: "Trip not found" }); return; }

  // A trip that comes from Larisa's Guide is never deleted from inside Wander.
  // Deleting cascades to every day, item, and the change log, so there is no undo.
  if (existing.sheetSyncConfig) {
    res.status(403).json({ error: "This trip comes from Larisa's Guide, so Wander keeps it safe and won't delete it." });
    return;
  }

  // Log before delete — the cascade will remove ChangeLogs too,
  // but the FK constraint prevents inserting after the trip is gone
  await logChange({
    user: req.user!,
    tripId: existing.id,
    actionType: "trip_deleted",
    entityType: "trip",
    entityId: existing.id,
    entityName: existing.name,
    description: `${req.user!.displayName} deleted trip "${existing.name}"`,
    previousState: existing,
  });

  await prisma.trip.delete({ where: { id: req.params.id as string } });

  res.json({ deleted: true });
});

/** Invitations are a planner's job — Wander holds booking codes, so only planners hand out ways in. */
async function plannerOnly(req: AuthRequest, res: import("express").Response, tripId: string): Promise<boolean> {
  const role = req.user?.travelerId ? await getUserRole(req.user.travelerId, tripId) : null;
  if (role === "planner") return true;
  res.status(403).json({ error: "Only Ken or Larisa can invite people. They can send you a link from People in Wander." });
  return false;
}

// ── POST /:id/invite ─────────────────────────────────────────
// Add expected guest names and get/generate the invite link
router.post("/:id/invite", async (req: AuthRequest, res) => {
  if (!(await plannerOnly(req, res, req.params.id as string))) return;
  const { names } = req.body; // string[]
  const trip = await prisma.trip.findUnique({
    where: { id: req.params.id as string },
  });
  if (!trip) {
    res.status(404).json({ error: "Trip not found" });
    return;
  }

  // Generate invite token if missing
  let inviteToken = trip.inviteToken;
  if (!inviteToken) {
    inviteToken = crypto.randomBytes(6).toString("hex");
    await prisma.trip.update({
      where: { id: trip.id },
      data: { inviteToken },
    });
  }

  // Create TripInvite records for each expected name — with personal tokens
  const created: string[] = [];
  if (names && Array.isArray(names)) {
    for (const rawName of names) {
      const expectedName = (rawName as string).trim();
      if (!expectedName) continue;

      // Skip if already invited (unclaimed)
      const existing = await prisma.tripInvite.findFirst({
        where: {
          tripId: trip.id,
          expectedName: { equals: expectedName, mode: "insensitive" },
          claimedByTravelerId: null,
        },
      });
      if (existing) continue;

      const personalToken = crypto.randomBytes(8).toString("hex");
      await prisma.tripInvite.create({
        data: { tripId: trip.id, expectedName, inviteToken: personalToken },
      });
      created.push(expectedName);
    }
  }

  const protocol = req.get("x-forwarded-proto") || req.protocol;
  const host = req.get("host");
  const inviteLink = `${protocol}://${host}/join/${inviteToken}`;

  const invites = await prisma.tripInvite.findMany({
    where: { tripId: trip.id },
    orderBy: { createdAt: "asc" },
  });

  // Build personal invite links
  const personalLinks = invites
    .filter((i) => i.inviteToken && !i.claimedByTravelerId)
    .map((i) => ({
      name: i.expectedName,
      link: `${protocol}://${host}/join/${i.inviteToken}`,
      token: i.inviteToken,
    }));

  res.json({ inviteLink, inviteToken, invites, created, personalLinks });
});

// ── GET /:id/members ─────────────────────────────────────────
// List trip members and pending invites
router.get("/:id/members", async (req: AuthRequest, res) => {
  // Only people on the trip see who else is on it
  const myRole = req.user?.travelerId ? await getUserRole(req.user.travelerId, req.params.id as string) : null;
  if (!req.user?.travelerId || !myRole) {
    res.status(403).json({ error: "Not a member of this trip" });
    return;
  }
  const trip = await prisma.trip.findUnique({
    where: { id: req.params.id as string },
    include: {
      tripMembers: { include: { traveler: true }, orderBy: { joinedAt: "asc" } },
      tripInvites: { orderBy: { createdAt: "asc" } },
    },
  });
  if (!trip) {
    res.status(404).json({ error: "Trip not found" });
    return;
  }

  // (a reviewer account is listed for whoever plans the trip and for the account itself: services/reviewer.ts)
  const notShown = new Set(trip.tripMembers.filter((m) => notOfTheTrip(m) && myRole !== "planner" && m.travelerId !== req.user!.travelerId).map((m) => m.travelerId));
  const members = trip.tripMembers.filter((m) => !notShown.has(m.travelerId)).map((m) => ({
    id: m.id,
    travelerId: m.travelerId,
    displayName: m.traveler.displayName,
    role: m.role,
    joinedAt: m.joinedAt,
  }));

  // Link codes are never listed: each one signs someone in. Links are sent from People instead.
  const invites = trip.tripInvites.filter((i) => !(i.claimedByTravelerId && notShown.has(i.claimedByTravelerId))).map((i) => ({
    id: i.id,
    expectedName: i.expectedName,
    claimed: !!i.claimedByTravelerId,
    claimedAt: i.claimedAt,
  }));

  res.json({ members, invites });
});

// ── POST /:id/resend-invite ──────────────────────────────────
// Regenerate a personal invite token for a specific person (invalidates old one)
router.post("/:id/resend-invite", async (req: AuthRequest, res) => {
  if (!(await plannerOnly(req, res, req.params.id as string))) return;
  const { inviteId } = req.body;
  if (!inviteId) {
    res.status(400).json({ error: "Invite ID required" });
    return;
  }

  const invite = await prisma.tripInvite.findUnique({ where: { id: inviteId } });
  if (!invite || invite.tripId !== (req.params.id as string)) {
    res.status(404).json({ error: "Invite not found" });
    return;
  }

  // Generate new token (old one becomes invalid)
  const newToken = crypto.randomBytes(8).toString("hex");
  const updated = await prisma.tripInvite.update({
    where: { id: inviteId },
    // A new link is new as of now — otherwise, for someone already on Face ID, it counts as retired
    data: { inviteToken: newToken, claimedByTravelerId: null, claimedAt: null, createdAt: new Date() },
  });

  const protocol = req.get("x-forwarded-proto") || req.protocol;
  const host = req.get("host");

  res.json({
    invite: updated,
    personalLink: `${protocol}://${host}/join/${newToken}`,
  });
});

// ── POST /:id/add-members ────────────────────────────────────
// Add new members to a trip (generates personal invite tokens)
router.post("/:id/add-members", async (req: AuthRequest, res) => {
  if (!(await plannerOnly(req, res, req.params.id as string))) return;
  const { names } = req.body;
  const tripId = req.params.id as string;

  const trip = await prisma.trip.findUnique({ where: { id: tripId } });
  if (!trip) { res.status(404).json({ error: "Trip not found" }); return; }

  const created: Array<{ name: string; link: string; token: string }> = [];
  const protocol = req.get("x-forwarded-proto") || req.protocol;
  const host = req.get("host");

  if (names && Array.isArray(names)) {
    for (const rawName of names) {
      const memberName = (rawName as string).trim();
      if (!memberName) continue;

      // Skip if already invited
      const existing = await prisma.tripInvite.findFirst({
        where: {
          tripId,
          expectedName: { equals: memberName, mode: "insensitive" },
        },
      });
      if (existing) continue;

      const personalToken = crypto.randomBytes(8).toString("hex");
      await prisma.tripInvite.create({
        data: { tripId, expectedName: memberName, inviteToken: personalToken },
      });
      created.push({
        name: memberName,
        link: `${protocol}://${host}/join/${personalToken}`,
        token: personalToken,
      });
    }
  }

  res.json({ created });
});

// ── PATCH /:id/member-role ───────────────────────────────────
// Change a member's role (planner/traveler)
router.patch("/:id/member-role", async (req: AuthRequest, res) => {
  const { travelerId, role } = req.body;
  const tripId = req.params.id as string;

  if (!travelerId || !["planner", "traveler"].includes(role)) {
    res.status(400).json({ error: "Valid travelerId and role (planner/traveler) required" });
    return;
  }

  // Only planners can change roles
  if (req.user?.travelerId) {
    const callerRole = await getUserRole(req.user.travelerId, tripId);
    if (callerRole !== "planner") {
      res.status(403).json({ error: "Only planners can change roles" });
      return;
    }
  }

  const member = await prisma.tripMember.findUnique({
    where: { tripId_travelerId: { tripId, travelerId } },
  });
  if (!member) {
    res.status(404).json({ error: "Member not found" });
    return;
  }

  const updated = await prisma.tripMember.update({
    where: { id: member.id },
    data: { role },
    include: { traveler: true },
  });

  res.json({
    id: updated.id,
    travelerId: updated.travelerId,
    displayName: updated.traveler.displayName,
    role: updated.role,
  });
});

export default router;
