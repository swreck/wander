/**
 * A PERSON'S OWN DAYS ON A TRIP (the night review's B1, Nov 30 2026; written before the build)
 *
 * A trip of families: some people are on it for part of its dates. Their days are kept in two places: on their
 * membership (set for the planners), and on the trip's list of families and people (set for everyone, by name).
 * A person who joins by a link has no days on their membership, so Wander read them as on the trip from its first
 * day to its last: a nudge could reach a phone at home, and Home counted to a day that isn't theirs.
 *
 * The rule: a person's days are the membership's where it has them, else their row on the families list: the row
 * with their whole name, else the one row with their first name (two such rows: neither is guessed). Nothing is copied at joining, so a later change to
 * the list reaches them. A trip with neither (Japan) answers nothing, and nothing changes there.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { takeTurnsWithActiveTrip } from "./active-trip-lock.js";

// (joining by a link chooses that trip for the person: takes turns with the other files that do)
takeTurnsWithActiveTrip();

process.env.JWT_SECRET = "test-secret-b1-days";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { ownDays, pushAllowed } = await import("../src/services/abroad.js");
const prisma = new PrismaClient();

const TRIP = "B1 Own Days Trip", BARE = "B1 Bare Trip";
// Bdken plans, with days on his membership. Bdmira is a member with none (she joined by a link). Bdkai is invited and
// hasn't opened his link. Bdzed is on the families list and was never invited. Bdsolo is a member the list doesn't name.
// Two rows begin "Bdtwin": a first name that can't tell them apart is never guessed at. "Bdexa" and "Bdexa Lee" are two
// people: the member Bdexa is the row with her whole name.
const NAMES = ["Bdken", "Bdmira", "Bdkai", "Bdsolo", "Bdtwin", "Bdexa"];
const ids: Record<string, string> = {};
const tok: Record<string, string> = {};
let tripId = "", bareTrip = "", kaiLink = "", strangerLink = "";
const as = (n: string) => ({ Authorization: `Bearer ${tok[n]}` });

beforeAll(async () => {
  for (const n of NAMES.filter((x) => x !== "Bdkai")) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: n } })) || await prisma.traveler.create({ data: { displayName: n } });
    ids[n] = t.id; tok[n] = signToken({ code: n, displayName: n, travelerId: t.id });
  }
  const dates = { startDate: new Date("2031-12-14"), endDate: new Date("2032-01-08") };
  tripId = (await prisma.trip.create({ data: { name: TRIP, status: "archived", timeZone: "Asia/Ho_Chi_Minh", ...dates } })).id;
  bareTrip = (await prisma.trip.create({ data: { name: BARE, status: "archived", timeZone: "Asia/Tokyo", ...dates } })).id;
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.Bdken, role: "planner", abroadFrom: new Date("2031-12-14"), abroadTo: new Date("2032-01-08") } });
  for (const n of ["Bdmira", "Bdsolo", "Bdtwin", "Bdexa"]) await prisma.tripMember.create({ data: { tripId, travelerId: ids[n], role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: bareTrip, travelerId: ids.Bdmira, role: "traveler" } });
  const tour = ["2031-12-25", "2032-01-01"];
  const people: [string, number, string, string[]][] = [
    ["Bdken", 1, "Bdken's", ["2031-12-14", "2032-01-08"]],
    ["Bdmira", 2, "Bdmira's", tour], ["Bdkai", 2, "Bdmira's", tour], ["Bdzed", 2, "Bdmira's", tour],
    ["Bdtwin A", 3, "Bdtwins", tour], ["Bdtwin B", 3, "Bdtwins", ["2031-12-27", "2032-01-01"]],
    ["Bdexa Lee", 3, "Bdtwins", tour], ["Bdexa", 3, "Bdtwins", ["2031-12-26", "2032-01-01"]],
  ];
  for (const [i, [name, family, familyLabel, [abroadFrom, abroadTo]]] of people.entries())
    await prisma.tripPerson.create({ data: { tripId, name, family, familyLabel, abroadFrom, abroadTo, sortOrder: i } });
  kaiLink = "b1-days-kai-" + Date.now();
  strangerLink = "b1-days-stranger-" + Date.now();
  await prisma.tripInvite.create({ data: { tripId, expectedName: "Bdkai", inviteToken: kaiLink } });
  await prisma.tripInvite.create({ data: { tripId, expectedName: "Bdstranger", inviteToken: strangerLink } });
});

afterAll(async () => {
  for (const id of [tripId, bareTrip]) await prisma.trip.delete({ where: { id } }).catch(() => {});
  await prisma.traveler.deleteMany({ where: { displayName: { in: [...NAMES, "Bdstranger"] } } }).catch(() => {});
  await prisma.$disconnect();
});

describe("whose days", () => {
  it("the membership's own days come first", async () => {
    expect(await ownDays(tripId, ids.Bdken)).toEqual({ from: "2031-12-14", to: "2032-01-08" });
  });
  it("a member with none takes the days beside their first name on the families list", async () => {
    expect(await ownDays(tripId, ids.Bdmira)).toEqual({ from: "2031-12-25", to: "2032-01-01" });
  });
  it("one end set on the membership keeps it, and the other comes from the list", async () => {
    await prisma.tripMember.update({ where: { tripId_travelerId: { tripId, travelerId: ids.Bdmira } }, data: { abroadFrom: new Date("2031-12-24") } });
    expect(await ownDays(tripId, ids.Bdmira)).toEqual({ from: "2031-12-24", to: "2032-01-01" });
    await prisma.tripMember.update({ where: { tripId_travelerId: { tripId, travelerId: ids.Bdmira } }, data: { abroadFrom: null } });
  });
  it("a member the list doesn't name has no days of their own", async () => {
    expect(await ownDays(tripId, ids.Bdsolo)).toEqual({ from: null, to: null });
  });
  it("two rows with the same first name: neither is guessed", async () => {
    expect(await ownDays(tripId, ids.Bdtwin)).toEqual({ from: null, to: null });
  });
  it("a row with the whole name is theirs, whoever else shares the first name", async () => {
    expect(await ownDays(tripId, ids.Bdexa)).toEqual({ from: "2031-12-26", to: "2032-01-01" });
  });
  it("a trip with no list and no days on the membership: none", async () => {
    expect(await ownDays(bareTrip, ids.Bdmira)).toEqual({ from: null, to: null });
  });
  it("someone who isn't on the trip: none, and no error", async () => {
    expect(await ownDays(bareTrip, ids.Bdken)).toEqual({ from: null, to: null });
  });
});

describe("a notice never reaches a phone at home", () => {
  // (the trip's clock is Vietnam's: noon UTC is 7 PM there, the same calendar day)
  const at = (d: string) => new Date(`${d}T12:00:00Z`);
  it("before her first day: no", async () => { expect(await pushAllowed(ids.Bdmira, tripId, at("2031-12-20"))).toBe(false); });
  it("on her first and last days, and between: yes", async () => {
    for (const d of ["2031-12-25", "2031-12-28", "2032-01-01"]) expect(await pushAllowed(ids.Bdmira, tripId, at(d))).toBe(true);
  });
  it("after her last day, while the planners travel on: no", async () => { expect(await pushAllowed(ids.Bdmira, tripId, at("2032-01-03"))).toBe(false); });
  it("the planner, the whole way: yes", async () => { expect(await pushAllowed(ids.Bdken, tripId, at("2032-01-03"))).toBe(true); });
  it("a member with no days anywhere is held back from nothing", async () => { expect(await pushAllowed(ids.Bdsolo, tripId, at("2031-12-20"))).toBe(true); });
  it("a trip with no list: as before", async () => { expect(await pushAllowed(ids.Bdmira, bareTrip, at("2031-12-20"))).toBe(true); });
});

describe("the phone is told", () => {
  const mine = async (n: string, trip = tripId) => (await request(app).get(`/api/guide/status/${trip}`).set(as(n))).body;
  it("her days come with the trip's status", async () => {
    expect((await mine("Bdmira")).mine).toEqual({ from: "2031-12-25", to: "2032-01-01" });
  });
  it("the planner's too", async () => {
    expect((await mine("Bdken")).mine).toEqual({ from: "2031-12-14", to: "2032-01-08" });
  });
  it("no days of their own: mine is null, and the rest of the answer is as it was", async () => {
    const solo = await mine("Bdsolo");
    expect(solo.mine).toBeNull();
    expect(solo).toHaveProperty("current");
    expect(solo).toHaveProperty("lastRejected");
    expect((await mine("Bdmira", bareTrip)).mine).toBeNull();
  });
});

describe("the link's first page", () => {
  it("names the days of the person it was made for, beside the trip's", async () => {
    const r = await request(app).get(`/api/auth/join/${kaiLink}`);
    expect(r.status).toBe(200);
    expect(r.body.dateRange).toBe("December 14 – January 8, 2032");
    expect(r.body.myDateRange).toBe("December 25 – January 1, 2032");
  });
  it("a name the list doesn't have: only the trip's dates", async () => {
    const r = await request(app).get(`/api/auth/join/${strangerLink}`);
    expect(r.status).toBe(200);
    expect(r.body.dateRange).toBe("December 14 – January 8, 2032");
    expect(r.body.myDateRange ?? null).toBeNull();
  });
  it("after he joins, his days are the list's, and nothing was copied onto his membership", async () => {
    const j = await request(app).post(`/api/auth/join/${kaiLink}`).send({});
    expect(j.status).toBe(200);
    const kai = await prisma.traveler.findFirst({ where: { displayName: "Bdkai" } });
    expect(kai).not.toBeNull();
    const s = await request(app).get(`/api/guide/status/${tripId}`).set({ Authorization: `Bearer ${j.body.token}` });
    expect(s.body.mine).toEqual({ from: "2031-12-25", to: "2032-01-01" });
    const m = await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId, travelerId: kai!.id } } });
    expect(m?.abroadFrom ?? null).toBeNull();
    expect(m?.abroadTo ?? null).toBeNull();
    // (a later change to the list reaches him)
    await prisma.tripPerson.updateMany({ where: { tripId, name: "Bdkai" }, data: { abroadFrom: "2031-12-24" } });
    expect(await ownDays(tripId, kai!.id)).toEqual({ from: "2031-12-24", to: "2032-01-01" });
  });
});

describe("People, for a planner adding someone", () => {
  it("offers the names on the families list whose first name no member and no link has", async () => {
    const r = await request(app).get(`/api/people/${tripId}`).set(as("Bdken"));
    expect(r.status).toBe(200);
    // (Bdkai joined in the test above; a member is called Bdtwin and one Bdexa, so no row beginning with either is
    // offered: adding one could make a second account for a person already here)
    expect(r.body.notInvited).toEqual(["Bdzed"]);
  });
  it("says nothing of it to someone who can't add people", async () => {
    const r = await request(app).get(`/api/people/${tripId}`).set(as("Bdmira"));
    expect(r.body.notInvited ?? []).toEqual([]);
    // (Batch 159: the same name reaches them as a person on the trip, never as someone to add)
    expect(r.body.alsoOnTrip).toEqual(["Bdzed"]);
    const planner = await request(app).get(`/api/people/${tripId}`).set(as("Bdken"));
    expect(planner.body.canSendLinks).toBe(true);
    expect(planner.body.alsoOnTrip).toEqual([]);
  });
  it("a trip with no list: an empty list, and the people as before", async () => {
    await prisma.tripMember.update({ where: { tripId_travelerId: { tripId: bareTrip, travelerId: ids.Bdmira } }, data: { role: "planner" } });
    const r = await request(app).get(`/api/people/${bareTrip}`).set(as("Bdmira"));
    expect(r.body.notInvited).toEqual([]);
    expect(r.body.alsoOnTrip).toEqual([]);
    expect(r.body.people.map((p: any) => p.name)).toEqual(["Bdmira"]);
  });
});
