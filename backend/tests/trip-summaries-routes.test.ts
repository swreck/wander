/**
 * Batch 264 (the routes of Batch 259, kept): Scout's story of your trip is its teller's alone. Another traveler on the
 * same trip gets 404 on every route of it and nothing changes; someone following the trip from home is refused
 * everything, the list and a new telling included; the routes of the old summaries are gone (change, write-in,
 * everything, PATCH section, DELETE); telling a stretch again is a new version and never overwrites one. Canned writer
 * (SUMMARY_STUB=1), made-up people and notes.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { seedExam, type Seeded } from "./fixtures/summary-exam.js";

process.env.JWT_SECRET = "test-secret-trip-summaries-routes";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { settled } = await import("../src/services/tripSummaries/story/runs.js");
const prisma = new PrismaClient() as any;

const TAG = `tsr264-${Date.now()}`;
const who: Record<string, { id: string; tok: string }> = {};
let ex: Seeded, sid = "";
const as = (name: string) => ({ Authorization: `Bearer ${who[name].tok}` });
const settle = async () => { const v = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: sid }, orderBy: { number: "desc" } }); if (v) await settled(v.id); };

beforeAll(async () => {
  for (const n of ["Ken", "Quinn", "Home", "Stranger"]) {
    const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
    who[n] = { id: t.id, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
  }
  ex = await seedExam(prisma, { tag: TAG, travelerId: who.Ken.id, authorName: `${TAG}-Ken` });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: who.Quinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: who.Home.id, role: "follower", followsTravelerId: who.Ken.id } });
  const r = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken"));
  sid = r.body.id;
  await settle();
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: { in: Object.values(who).map((w) => w.id) } } });
  await prisma.$disconnect();
});

const routes = () => [
  ["get", `/api/trip-summaries/${sid}`, undefined],
  ["post", `/api/trip-summaries/${sid}/rest`, {}],
  ["post", `/api/trip-summaries/${sid}/again`, { key: "s:2026-12-16" }],
  ["post", `/api/trip-summaries/${sid}/voice`, { voice: "lively" }],
] as const;
const gone = () => [
  ["post", `/api/trip-summaries/${sid}/change`, { ask: "shorter" }],
  ["post", `/api/trip-summaries/${sid}/write-in`, {}],
  ["post", `/api/trip-summaries/${sid}/everything`, {}],
  ["patch", `/api/trip-summaries/${sid}/section`, { version: 1, key: "2026-12-16", text: "Mine now." }],
  ["delete", `/api/trip-summaries/${sid}`, undefined],
] as const;
const call = (name: string, [m, url, body]: readonly [string, string, object | undefined]) => {
  const r = (request(app) as any)[m](url).set(as(name));
  return body ? r.send(body) : r;
};

describe("a story is its teller's alone", () => {
  it("it was told: one story, one version, done", async () => {
    expect(sid).toMatch(/^[a-z0-9]+$/);
    const v = await prisma.tripSummaryVersion.findMany({ where: { summaryId: sid } });
    expect(v.map((x: any) => x.status)).toEqual(["done"]);
  });
  it("another traveler on the same trip gets 404 on every route, and nothing changes", async () => {
    const before = await prisma.tripSummaryVersion.count({ where: { summaryId: sid } });
    for (const r of routes()) {
      const res = await call("Quinn", r);
      expect(res.status, `${r[0]} ${r[1]}`).toBe(404);
      expect(JSON.stringify(res.body)).not.toMatch(/ spent (Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\b/);
    }
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: sid } })).toBe(before);
  });
  it("another traveler's list holds none of it; someone not on the trip is refused the trip", async () => {
    const q = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Quinn"));
    expect(q.status).toBe(200);
    expect(q.body.story).toBeNull();
    const s = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Stranger"));
    expect(s.status).toBe(403);
    expect((await call("Stranger", routes()[0])).status).toBe(404);
  });
  it("someone following the trip from home is refused every route, the list and a new telling included", async () => {
    const list = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Home"));
    expect(list.status).toBe(403);
    expect(list.body.following).toBe(true);
    const add = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Home"));
    expect(add.status).toBe(403);
    for (const r of routes()) expect((await call("Home", r)).status, `${r[0]} ${r[1]}`).toBe(403);
    expect(await prisma.tripSummary.count({ where: { tripId: ex.tripId, travelerId: who.Home.id } })).toBe(0);
  });
});

describe("the old summaries' routes are gone", () => {
  it("change, write-in, everything, a section's edit and removal answer 404, and the story is as it was", async () => {
    const before = JSON.stringify((await prisma.tripSummaryVersion.findMany({ where: { summaryId: sid }, orderBy: { number: "asc" } })).map((v: any) => v.sections));
    for (const r of gone()) expect((await call("Ken", r)).status, `${r[0]} ${r[1]}`).toBe(404);
    expect(await prisma.tripSummary.count({ where: { id: sid } })).toBe(1);
    expect(JSON.stringify((await prisma.tripSummaryVersion.findMany({ where: { summaryId: sid }, orderBy: { number: "asc" } })).map((v: any) => v.sections))).toBe(before);
  });
});

describe("versions are never overwritten", () => {
  it("a stretch told again after a note changed is a new version; the first stays word for word", async () => {
    const v1 = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: sid, number: 1 } });
    await prisma.tripNote.update({ where: { id: ex.note.n3 }, data: { text: "The cooking class was cancelled, so the Temple of Literature instead." } });
    const r = await request(app).post(`/api/trip-summaries/${sid}/again`).set(as("Ken")).send({ key: "s:2026-12-16" });
    expect(r.status).toBe(201);
    await settle();
    const vs = await prisma.tripSummaryVersion.findMany({ where: { summaryId: sid }, orderBy: { number: "asc" } });
    expect(vs.map((v: any) => [v.number, v.how, v.status])).toEqual([[1, "first", "done"], [2, "again", "done"]]);
    const v1now = vs[0];
    expect(JSON.stringify(v1now.sections)).toBe(JSON.stringify(v1.sections));
    expect(v1now.updatedAt.getTime()).toBe(v1.updatedAt.getTime());
  });
  it("a key that is not a stretch's is refused in plain words, and nothing starts", async () => {
    const bad = await request(app).post(`/api/trip-summaries/${sid}/again`).set(as("Ken")).send({ key: "everything" });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe("That didn't go through. Try again.");
    const none = await request(app).post(`/api/trip-summaries/${sid}/again`).set(as("Ken")).send({ key: "s:2030-01-01" });
    expect(none.body.started).toBe(false);
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: sid } })).toBe(2);
  });
});
