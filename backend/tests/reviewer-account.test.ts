/**
 * A reviewer account (Dec 2 2026). Ken: "Please keep instinct out of the way, but do not hide its existence." Then, for
 * everyone who doesn't plan the trip (Dec 8 2026, his "Yes to full plan", item 5 of the learning walk's plan: "shown to
 * Ken and Larisa only"): People, the list of members, History, Home's Recent activity and the notice over a screen show
 * it to whoever plans the trip and to the account itself, and to no one else (Batch 162).
 *
 * A membership whose role is "reviewer" stays on the People screen, last, for those, and is in no other list of who is on
 * the trip: the invitation page's "already here", who "Tell everyone" goes to, who has or hasn't seen a message, a maybe's
 * "Seen by", a notice to a phone. A note written to it alone still reaches it. The answers below were written from
 * that sentence before the code.
 *
 * Rvken plans and joined first. Rvmira joined second. Rvbot is the reviewer and joined third. Rvlate joined after it.
 * Rvkai is invited and hasn't opened his link.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-reviewer-account";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { othersOn, tellEveryone, pendingFor, sentOn, markSeen, noteFromScoutOnce } = await import("../src/services/tripAlerts.js");
const { pushAllowed } = await import("../src/services/abroad.js");
const { isReviewerOn } = await import("../src/services/logLines.js");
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
  // (Batch 162, Dec 9 2026. Until then this read: "shows it to someone who doesn't plan the trip too")
  it("doesn't show it to someone who doesn't plan the trip", async () => {
    const r = await request(app).get(`/api/people/${tripId}`).set(as("Rvmira"));
    expect(names(r.body.people)).toEqual(["Rvken", "Rvmira", "Rvlate", "Rvkai"]);
    expect(r.text).not.toContain("Rvbot");
  });
  it("shows the account its own row, last", async () => {
    const r = await request(app).get(`/api/people/${tripId}`).set(as("Rvbot"));
    expect(names(r.body.people)).toEqual(["Rvken", "Rvmira", "Rvlate", "Rvkai", "Rvbot"]);
    expect(r.body.people.find((p: any) => p.name === "Rvbot").isMe).toBe(true);
  });
});

describe("the trip's list of members (the list a note's \"to\" and the planner's screens read)", () => {
  const members = async (n: string) => ((await request(app).get(`/api/trips/${tripId}/members`).set(as(n))).body.members as { displayName: string }[]).map((m) => m.displayName);
  it("lists the reviewer for whoever plans the trip, and for the account itself", async () => {
    expect(await members("Rvken")).toContain("Rvbot");
    expect(await members("Rvbot")).toContain("Rvbot");
  });
  it("doesn't list it for anyone else, and everyone else is still there", async () => {
    expect((await members("Rvmira")).sort()).toEqual(["Rvken", "Rvlate", "Rvmira"]);
    const r = await request(app).get(`/api/trips/${tripId}/members`).set(as("Rvmira"));
    expect(r.text).not.toContain("Rvbot");
  });
});

describe("what the reviewer does in Wander (History, Home's Recent activity, the notice over a screen)", () => {
  const BOT_LINE = "Rvbot added Egg coffee to the maybes";
  const KEN_LINE = "Rvken added Pho 10";
  beforeAll(async () => {
    const line = (i: number, who: string, description: string) => prisma.changeLog.create({ data: { tripId, userCode: who, userDisplayName: who, actionType: "experience_added", entityType: "experience", entityId: `rv-line-${i}`, entityName: description, description, createdAt: new Date(Date.UTC(2031, 10, 6, 8, i)) } });
    await line(1, "Rvbot", BOT_LINE);
    await line(2, "Rvken", KEN_LINE);
  });
  const history = async (n: string) => ((await request(app).get(`/api/change-logs/trip/${tripId}`).set(as(n))).body.logs as any[]).map((l) => l.description).sort();
  const home = async (n: string) => ((await request(app).get(`/api/activity-feed/trip/${tripId}`).set(as(n))).body.feed as any[]).map((f) => f.description).sort();
  it("History shows the reviewer's line to whoever plans the trip and to the account itself", async () => {
    expect(await history("Rvken")).toEqual([BOT_LINE, KEN_LINE].sort());
    expect(await history("Rvbot")).toEqual([BOT_LINE, KEN_LINE].sort());
  });
  it("and to no one else, whose History keeps everyone else's lines", async () => {
    expect(await history("Rvmira")).toEqual([KEN_LINE]);
    expect(await history("Rvlate")).toEqual([KEN_LINE]);
  });
  it("searching History by the account's name finds nothing for someone who isn't shown it", async () => {
    const r = await request(app).get(`/api/change-logs/trip/${tripId}?search=Rvbot`).set(as("Rvmira"));
    expect(r.body.logs).toEqual([]);
    expect(r.body.total).toBe(0);
  });
  it("Home's Recent activity shows each person the same lines", async () => {
    expect(await home("Rvken")).toEqual([BOT_LINE, KEN_LINE].sort());
    expect(await home("Rvmira")).toEqual([KEN_LINE]);
  });
  it("and a reaction the reviewer left is there for whoever plans the trip, and for no one else", async () => {
    const city = await prisma.city.create({ data: { tripId, name: "Rv City", sequenceOrder: 0 } });
    const exp = await prisma.experience.create({ data: { tripId, cityId: city.id, name: "Rv egg coffee", createdBy: "Rvken" } });
    await prisma.experienceReaction.create({ data: { experienceId: exp.id, travelerId: ids.Rvbot, emoji: "👍" } });
    try {
      expect(await home("Rvken")).toContain("reacted 👍 to Rv egg coffee");
      expect(await home("Rvbot")).toContain("reacted 👍 to Rv egg coffee");
      expect(await home("Rvmira")).toEqual([KEN_LINE]);
    } finally {
      await prisma.experience.delete({ where: { id: exp.id } }).catch(() => {});
      await prisma.city.delete({ where: { id: city.id } }).catch(() => {});
    }
  });
  it("what it does pops no notice over anyone's screen: the account is known as a reviewer on this trip, and no one else is", async () => {
    expect(await isReviewerOn(tripId, ids.Rvbot)).toBe(true);
    expect(await isReviewerOn(tripId, ids.Rvmira)).toBe(false);
    expect(await isReviewerOn(tripId, ids.Rvken)).toBe(false);
    expect(await isReviewerOn(tripId, null)).toBe(false);
    const src = fs.readFileSync(path.resolve(__dirname, "../src/services/changeLog.ts"), "utf-8");
    expect(src).toMatch(/const quiet = params\.quiet \|\| \(await isReviewerOn\(params\.tripId, params\.user\.travelerId\)\);/);
    expect(src).toMatch(/\.\.\.\(quiet \? \{ quiet: true \} : \{\}\),/);
    // (the phone: a quiet change brings open screens up to date and shows no notice)
    const phone = fs.readFileSync(path.resolve(__dirname, "../../frontend/src/hooks/useTripSync.ts"), "utf-8");
    expect(phone).toMatch(/if \(!takeBack && !data\.quiet\) \{/);
  });
  it("as an ordinary traveler its lines are everyone's again (it is the role that decides)", async () => {
    await prisma.tripMember.update({ where: { tripId_travelerId: { tripId, travelerId: ids.Rvbot } }, data: { role: "traveler" } });
    try {
      expect(await history("Rvmira")).toEqual([BOT_LINE, KEN_LINE].sort());
      expect(await isReviewerOn(tripId, ids.Rvbot)).toBe(false);
    } finally {
      await prisma.tripMember.update({ where: { tripId_travelerId: { tripId, travelerId: ids.Rvbot } }, data: { role: "reviewer" } });
    }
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
