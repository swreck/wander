/**
 * A reviewer account (Dec 2 2026). Ken: "Please keep instinct out of the way, but do not hide its existence."
 *
 * A membership whose role is "reviewer" stays on the People screen, last, and is in no other list of who is on the
 * trip: the invitation page's "already here", who "Tell everyone" goes to, who has or hasn't seen a message, a maybe's
 * "Seen by", a notice to a phone. A note written to it alone still reaches it. The answers below were written from
 * that sentence before the code.
 *
 * Rvken plans and joined first. Rvmira joined second. Rvbot is the reviewer and joined third. Rvlate joined after it.
 * Rvkai is invited and hasn't opened his link.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-reviewer-account";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { othersOn, tellEveryone, pendingFor, sentOn, markSeen, noteFromScoutOnce } = await import("../src/services/tripAlerts.js");
const { pushAllowed } = await import("../src/services/abroad.js");
const prisma = new PrismaClient();

const NAMES = ["Rvken", "Rvmira", "Rvbot", "Rvlate"];
const ids: Record<string, string> = {};
const tok: Record<string, string> = {};
let tripId = "", kaiLink = "", alertId = "";
const as = (n: string) => ({ Authorization: `Bearer ${tok[n]}` });
const names = (rows: { name: string }[]) => rows.map((r) => r.name);

beforeAll(async () => {
  for (const n of NAMES) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: n } })) || await prisma.traveler.create({ data: { displayName: n } });
    ids[n] = t.id; tok[n] = signToken({ code: n, displayName: n, travelerId: t.id });
  }
  tripId = (await prisma.trip.create({ data: { name: "Reviewer Account Trip", status: "archived", timeZone: "Asia/Ho_Chi_Minh", startDate: new Date("2031-12-14"), endDate: new Date("2032-01-08") } })).id;
  const roles: Record<string, string> = { Rvken: "planner", Rvmira: "traveler", Rvbot: "reviewer", Rvlate: "traveler" };
  for (const [i, n] of NAMES.entries())
    await prisma.tripMember.create({ data: { tripId, travelerId: ids[n], role: roles[n], joinedAt: new Date(Date.UTC(2031, 10, 1 + i)) } });
  kaiLink = "reviewer-kai-" + Date.now();
  await prisma.tripInvite.create({ data: { tripId, expectedName: "Rvkai", inviteToken: kaiLink } });
});

afterAll(async () => {
  await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
  await prisma.traveler.deleteMany({ where: { displayName: { in: NAMES } } }).catch(() => {});
  await prisma.$disconnect();
});

describe("the invitation page", () => {
  it("names the people already here, and not the reviewer", async () => {
    const r = await request(app).get(`/api/auth/join/${kaiLink}`);
    expect(r.status).toBe(200);
    expect(r.body.currentMembers).toEqual(["Rvken", "Rvmira", "Rvlate"]);
  });
});

describe("People", () => {
  it("keeps the reviewer, marked as one, after everyone else and after anyone still invited", async () => {
    const r = await request(app).get(`/api/people/${tripId}`).set(as("Rvken"));
    expect(r.status).toBe(200);
    expect(names(r.body.people)).toEqual(["Rvken", "Rvmira", "Rvlate", "Rvkai", "Rvbot"]);
    expect(r.body.people.find((p: any) => p.name === "Rvbot").role).toBe("reviewer");
  });
  it("shows it to someone who doesn't plan the trip too", async () => {
    const r = await request(app).get(`/api/people/${tripId}`).set(as("Rvmira"));
    expect(names(r.body.people)).toEqual(["Rvken", "Rvmira", "Rvlate", "Rvkai", "Rvbot"]);
  });
});

describe("Tell everyone", () => {
  it("goes to the others on the trip, never the reviewer", async () => {
    expect(names(await othersOn(tripId, ids.Rvken))).toEqual(["Rvmira", "Rvlate"]);
  });
  it("the reviewer's own message would go to all three people", async () => {
    expect(names(await othersOn(tripId, ids.Rvbot))).toEqual(["Rvken", "Rvmira", "Rvlate"]);
  });
  it("a message to everyone reaches a traveler and not the reviewer", async () => {
    const a = await tellEveryone(tripId, ids.Rvken, "Rvken", "The bus leaves at 8.");
    alertId = a!.id;
    expect((await pendingFor(ids.Rvmira)).map((p) => p.text)).toEqual(["The bus leaves at 8."]);
    expect(await pendingFor(ids.Rvbot)).toEqual([]);
  });
  it("a note written to the reviewer alone still reaches it", async () => {
    await noteFromScoutOnce(tripId, ids.Rvbot, "reviewer-test-note-" + Date.now(), "A note for the reviewer.");
    expect((await pendingFor(ids.Rvbot)).map((p) => p.text)).toEqual(["A note for the reviewer."]);
  });
  it("who hasn't tapped yet: the two travelers, never the reviewer", async () => {
    const sent = await sentOn(tripId, ids.Rvken);
    expect(sent).toHaveLength(1);
    expect(sent[0].noTapYet).toEqual(["Rvmira", "Rvlate"]);
  });
  it("a tap by the reviewer is in no list; a traveler's tap is", async () => {
    expect(await markSeen(alertId, ids.Rvbot, "got")).toBe(true);
    let sent = await sentOn(tripId, ids.Rvken);
    expect(sent[0].gotIt).toEqual([]);
    expect(sent[0].remindLater).toEqual([]);
    expect(sent[0].noTapYet).toEqual(["Rvmira", "Rvlate"]);
    await markSeen(alertId, ids.Rvmira, "got");
    sent = await sentOn(tripId, ids.Rvken);
    expect(sent[0].gotIt).toEqual(["Rvmira"]);
    expect(sent[0].noTapYet).toEqual(["Rvlate"]);
  });
});

describe("a maybe's Seen by", () => {
  const seen = async (n: string) => (await request(app).get(`/api/maybes/seen/${tripId}`).set(as(n))).body as { name: string; me: boolean }[];
  it("lists the people, not the reviewer", async () => {
    expect(names(await seen("Rvmira")).sort()).toEqual(["Rvken", "Rvlate", "Rvmira"]);
  });
  it("the reviewer's own phone still gets its own row", async () => {
    const rows = await seen("Rvbot");
    expect(names(rows).sort()).toEqual(["Rvbot", "Rvken", "Rvlate", "Rvmira"]);
    expect(rows.find((r) => r.me)?.name).toBe("Rvbot");
  });
});

describe("a notice to a phone", () => {
  const at = new Date("2031-12-20T05:00:00Z");
  it("about this trip never goes to the reviewer", async () => { expect(await pushAllowed(ids.Rvbot, tripId, at)).toBe(false); });
  it("goes to a traveler as before", async () => { expect(await pushAllowed(ids.Rvmira, tripId, at)).toBe(true); });
});

describe("the same account as an ordinary traveler (it is the role that decides)", () => {
  it("is on every list again", async () => {
    await prisma.tripMember.update({ where: { tripId_travelerId: { tripId, travelerId: ids.Rvbot } }, data: { role: "traveler" } });
    try {
      expect((await request(app).get(`/api/auth/join/${kaiLink}`)).body.currentMembers).toEqual(["Rvken", "Rvmira", "Rvbot", "Rvlate"]);
      expect(names((await request(app).get(`/api/people/${tripId}`).set(as("Rvken"))).body.people)).toEqual(["Rvken", "Rvmira", "Rvbot", "Rvlate", "Rvkai"]);
      expect(names(await othersOn(tripId, ids.Rvken))).toEqual(["Rvmira", "Rvbot", "Rvlate"]);
      expect(await pushAllowed(ids.Rvbot, tripId, new Date("2031-12-20T05:00:00Z"))).toBe(true);
    } finally {
      await prisma.tripMember.update({ where: { tripId_travelerId: { tripId, travelerId: ids.Rvbot } }, data: { role: "reviewer" } });
    }
  });
});
