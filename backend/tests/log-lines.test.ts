/**
 * Whose log lines a person is shown (Batch 162, Dec 9 2026). Ken's screen, Dec 9: Home's Recent activity told everyone
 * "Ken added a ticket document for Larisa", for a ticket only Larisa sees.
 *
 * The answers below were written from this sentence before the code was run: a line about a paper that is its owner's
 * alone is shown to its owner and to whoever wrote the line, and to no one else, in History and in Home's Recent
 * activity; a paper shared later, its line shows; a paper that is gone is judged by what its line saved. What a paper's
 * line saved of the paper (a booking reference, a passport's number) never leaves the server.
 *
 * Llken plans the trip and kept a ticket for Llmira. Lllate is another traveler.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-log-lines";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { logLinesNotFor, withoutPaperStates } = await import("../src/services/logLines.js");
const prisma = new PrismaClient();

const NAMES = ["Llken", "Llmira", "Lllate"];
const ids: Record<string, string> = {};
const tok: Record<string, string> = {};
let tripId = "", ticketId = "";
const as = (n: string) => ({ Authorization: `Bearer ${tok[n]}` });

const TICKET = "Llken added a ticket document for Llmira";
const DINNER = "Llken added Pho 10";
const INSURANCE = "Llmira added a insurance document";
const GONE_PASSPORT = "Llmira added a passport document";
const GONE_SHARED = "Llmira added a custom document";

const history = async (n: string) => (await request(app).get(`/api/change-logs/trip/${tripId}`).set(as(n))).body as { logs: any[]; total: number };
const said = async (n: string) => (await history(n)).logs.map((l) => l.description).sort();
const home = async (n: string) => ((await request(app).get(`/api/activity-feed/trip/${tripId}`).set(as(n))).body.feed as any[]).map((f) => f.description).sort();

beforeAll(async () => {
  for (const n of NAMES) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: n } })) || await prisma.traveler.create({ data: { displayName: n } });
    ids[n] = t.id; tok[n] = signToken({ code: n, displayName: n, travelerId: t.id });
  }
  tripId = (await prisma.trip.create({ data: { name: "Log Lines Trip", status: "archived", timeZone: "Asia/Ho_Chi_Minh", startDate: new Date("2031-12-14"), endDate: new Date("2032-01-08") } })).id;
  const roles: Record<string, string> = { Llken: "planner", Llmira: "traveler", Lllate: "traveler" };
  for (const [i, n] of NAMES.entries())
    await prisma.tripMember.create({ data: { tripId, travelerId: ids[n], role: roles[n], joinedAt: new Date(Date.UTC(2031, 10, 1 + i)) } });
  const profile = await prisma.travelerProfile.create({ data: { tripId, userCode: "Llmira", displayName: "Llmira" } });
  const ticket = await prisma.travelerDocument.create({ data: { profileId: profile.id, type: "ticket", data: { reference: "QX7PLM" }, isPrivate: true } });
  const insurance = await prisma.travelerDocument.create({ data: { profileId: profile.id, type: "insurance", data: { policy: "POL-88421" }, isPrivate: false } });
  ticketId = ticket.id;
  const line = (i: number, who: string, entityType: string, entityId: string, description: string, newState: object) =>
    prisma.changeLog.create({ data: { tripId, userCode: who, userDisplayName: who, actionType: entityType === "experience" ? "experience_added" : "document_added", entityType, entityId, entityName: description, description, newState, createdAt: new Date(Date.UTC(2031, 10, 5, 8, i)) } });
  await line(1, "Llken", "traveler_document", ticket.id, TICKET, JSON.parse(JSON.stringify(ticket)));
  await line(2, "Llken", "experience", "exp-pho-10", DINNER, { name: "Pho 10" });
  await line(3, "Llmira", "traveler_document", insurance.id, INSURANCE, JSON.parse(JSON.stringify(insurance)));
  await line(4, "Llmira", "traveler_document", "gone-passport", GONE_PASSPORT, { id: "gone-passport", profileId: profile.id, type: "passport", isPrivate: true, data: { number: "P1234567" } });
  await line(5, "Llmira", "traveler_document", "gone-shared", GONE_SHARED, { id: "gone-shared", profileId: profile.id, type: "custom", isPrivate: false, data: { note: "Hotel voucher" } });
});

afterAll(async () => {
  await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
  await prisma.traveler.deleteMany({ where: { displayName: { in: NAMES } } }).catch(() => {});
  await prisma.$disconnect();
});

describe("a line about a paper that is its owner's alone", () => {
  it("History shows it to its owner", async () => {
    expect(await said("Llmira")).toEqual([DINNER, GONE_SHARED, GONE_PASSPORT, INSURANCE, TICKET].sort());
  });
  it("and to whoever wrote the line, who is not shown the owner's other private papers", async () => {
    expect(await said("Llken")).toEqual([DINNER, GONE_SHARED, INSURANCE, TICKET].sort());
  });
  it("and to no one else: another traveler reads the shared papers' lines and the rest of the trip's", async () => {
    expect(await said("Lllate")).toEqual([DINNER, GONE_SHARED, INSURANCE].sort());
  });
  it("the count under History is of the lines that person is shown", async () => {
    expect((await history("Llmira")).total).toBe(5);
    expect((await history("Llken")).total).toBe(4);
    expect((await history("Lllate")).total).toBe(3);
  });
  it("searching History for it finds nothing for someone it isn't shown to", async () => {
    const find = async (n: string) => ((await request(app).get(`/api/change-logs/trip/${tripId}?search=ticket`).set(as(n))).body.logs as any[]).map((l) => l.description);
    expect(await find("Lllate")).toEqual([]);
    expect(await find("Llmira")).toEqual([TICKET]);
  });
  it("Home's Recent activity shows each person the same lines History does", async () => {
    expect(await home("Llmira")).toEqual([DINNER, GONE_SHARED, GONE_PASSPORT, INSURANCE, TICKET].sort());
    expect(await home("Llken")).toEqual([DINNER, GONE_SHARED, INSURANCE, TICKET].sort());
    expect(await home("Lllate")).toEqual([DINNER, GONE_SHARED, INSURANCE].sort());
  });
  it("Scout's reading of the log uses the same rule, and never reads what a line saved", () => {
    const chat = fs.readFileSync(path.resolve(__dirname, "../src/routes/chat.ts"), "utf-8");
    const tool = chat.slice(chat.indexOf('case "get_change_log": {'));
    expect(tool.slice(0, 1200)).toMatch(/const where: any = \{ tripId: input\.tripId, \.\.\.\(await logLinesNotFor\(input\.tripId, user\)\) \};/);
    expect(tool.slice(0, 1200)).toMatch(/select: \{ id: true, description: true, userDisplayName: true, createdAt: true, actionType: true \}/);
  });
});

describe("what a paper's line saved of the paper", () => {
  it("never leaves the server, even for the paper's owner; another kind of line keeps what it saved", async () => {
    const r = await request(app).get(`/api/change-logs/trip/${tripId}`).set(as("Llmira"));
    expect(r.text).not.toMatch(/QX7PLM|P1234567|POL-88421|Hotel voucher/);
    const logs = r.body.logs as any[];
    for (const l of logs.filter((x) => x.entityType === "traveler_document")) {
      expect(l.newState).toBeNull();
      expect(l.previousState).toBeNull();
    }
    expect(logs.find((l) => l.description === DINNER).newState).toEqual({ name: "Pho 10" });
  });
  it("Home's Recent activity carries none of it", async () => {
    const r = await request(app).get(`/api/activity-feed/trip/${tripId}`).set(as("Llmira"));
    expect(r.text).not.toMatch(/QX7PLM|P1234567|POL-88421|Hotel voucher/);
  });
  it("the stripping touches a paper's line and no other", () => {
    expect(withoutPaperStates({ entityType: "traveler_document", previousState: { a: 1 }, newState: { b: 2 } })).toEqual({ entityType: "traveler_document", previousState: null, newState: null });
    const other = { entityType: "reservation", previousState: { a: 1 }, newState: { b: 2 } };
    expect(withoutPaperStates(other)).toBe(other);
  });
});

describe("a paper whose keeping changes", () => {
  it("shared later: its line shows to everyone", async () => {
    await prisma.travelerDocument.update({ where: { id: ticketId }, data: { isPrivate: false } });
    try {
      expect(await said("Lllate")).toEqual([DINNER, GONE_SHARED, INSURANCE, TICKET].sort());
    } finally {
      await prisma.travelerDocument.update({ where: { id: ticketId }, data: { isPrivate: true } });
    }
    expect(await said("Lllate")).toEqual([DINNER, GONE_SHARED, INSURANCE].sort());
  });
  it("gone while it was its owner's alone: its line stays with its owner and whoever wrote it", async () => {
    await prisma.travelerDocument.delete({ where: { id: ticketId } });
    expect(await said("Lllate")).toEqual([DINNER, GONE_SHARED, INSURANCE].sort());
    expect(await said("Llken")).toEqual([DINNER, GONE_SHARED, INSURANCE, TICKET].sort());
    expect(await said("Llmira")).toEqual([DINNER, GONE_SHARED, GONE_PASSPORT, INSURANCE, TICKET].sort());
  });
});

describe("a trip with no paper lines and no reviewer", () => {
  it("nothing is held back: the rule adds nothing to the read", async () => {
    const bare = await prisma.trip.create({ data: { name: "Log Lines Bare Trip", status: "archived", timeZone: "Asia/Tokyo", startDate: new Date("2031-10-01"), endDate: new Date("2031-10-05") } });
    try {
      await prisma.tripMember.create({ data: { tripId: bare.id, travelerId: ids.Lllate, role: "traveler" } });
      expect(await logLinesNotFor(bare.id, { travelerId: ids.Lllate, code: "Lllate", displayName: "Lllate" })).toEqual({});
      expect(await logLinesNotFor(bare.id, null)).toEqual({});
    } finally {
      await prisma.trip.delete({ where: { id: bare.id } }).catch(() => {});
    }
  });
});
