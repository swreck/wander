/**
 * Batch 232r PART TWO, THE REMOVED PERSON, the server's half. Met (232q-2's icon walk): a person taken off a trip, or
 * whose traveler row is gone, opened Wander to the screen for making a trip. What tells them from a trip-maker: an
 * invitation they claimed (kept when they are taken off), or no traveler row at all. Fixed means /auth/me says
 * invitedNoTrip: true for them, and nothing new for anyone else (on a trip; never invited). requireAuth is unchanged.
 * Made-up people on a made-up trip in this Mac's local copy, removed after. B232Q_BSRC points at the commit before.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

const BSRC = process.env.B232Q_BSRC || new URL("../src", import.meta.url).pathname;
const { app } = await import(`${BSRC}/index.ts`);
const { signToken } = await import(`${BSRC}/middleware/auth.ts`);
const prisma = new PrismaClient();
const tag = `nt232r2-${Date.now()}`;
let tripId = "";
const ids: Record<string, string> = {};
const me = (who: string) => request(app).get("/api/auth/me").set("Authorization", `Bearer ${signToken({ code: `${tag}-${who}`, displayName: `${tag}-${who}`, travelerId: ids[who] })}`);

beforeAll(async () => {
  const trip = await prisma.trip.create({ data: { name: `${tag} trip` } });
  tripId = trip.id;
  for (const who of ["maker", "invited", "removed", "fresh"]) ids[who] = (await prisma.traveler.create({ data: { displayName: `${tag}-${who}` } })).id;
  ids.gone = `${tag}-gone-row`;
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.maker, role: "planner" } });
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.invited, role: "traveler" } });
  // invited and still on the trip; invited and then taken off it (their membership gone, their invitation kept)
  await prisma.tripInvite.create({ data: { tripId, expectedName: `${tag}-invited`, claimedByTravelerId: ids.invited, claimedAt: new Date() } });
  await prisma.tripInvite.create({ data: { tripId, expectedName: `${tag}-removed`, claimedByTravelerId: ids.removed, claimedAt: new Date() } });
});
afterAll(async () => {
  await prisma.tripInvite.deleteMany({ where: { tripId } });
  await prisma.tripMember.deleteMany({ where: { tripId } });
  await prisma.trip.deleteMany({ where: { id: tripId } });
  await prisma.traveler.deleteMany({ where: { displayName: { startsWith: tag } } });
  await prisma.$disconnect();
});

describe("/auth/me tells the phone who was only ever invited and is on no trip", () => {
  it("taken off the trip, invited before: invitedNoTrip", async () => {
    const r = await me("removed");
    expect(r.status).toBe(200);
    expect(r.body.invitedNoTrip).toBe(true);
  });
  it("their traveler row gone: invitedNoTrip", async () => {
    const r = await me("gone");
    expect(r.status).toBe(200);
    expect(r.body.invitedNoTrip).toBe(true);
  });
  it("on a trip (the maker, or invited and still on it): nothing new", async () => {
    for (const who of ["maker", "invited"]) {
      const r = await me(who);
      expect(r.status).toBe(200);
      expect(r.body).not.toHaveProperty("invitedNoTrip");
    }
  });
  it("on no trip and never invited (someone new, who makes trips): nothing new, the screen for making a trip as before", async () => {
    const r = await me("fresh");
    expect(r.status).toBe(200);
    expect(r.body).not.toHaveProperty("invitedNoTrip");
  });
});
