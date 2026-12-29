/**
 * Batch 259: the trip summaries' routes keep a summary its writer's alone (plan section 4 item 3). Another traveler on
 * the same trip gets 404 on every route of it; someone following the trip from home is refused everything; an edit is
 * a new version and never overwrites one; removing a summary leaves every note and photo it was written from.
 * Canned writer (SUMMARY_STUB=1), made-up people and notes.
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
const prisma = new PrismaClient() as any;

const TAG = `tsr259-${Date.now()}`;
const who: Record<string, { id: string; tok: string }> = {};
let ex: Seeded, sid = "";
const as = (name: string) => ({ Authorization: `Bearer ${who[name].tok}` });

beforeAll(async () => {
  for (const n of ["Ken", "Quinn", "Home", "Stranger"]) {
    const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
    who[n] = { id: t.id, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
  }
  ex = await seedExam(prisma, { tag: TAG, travelerId: who.Ken.id, authorName: `${TAG}-Ken` });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: who.Quinn.id, role: "traveler" } });
  await prisma.tripMember.create({ data: { tripId: ex.tripId, travelerId: who.Home.id, role: "follower", followsTravelerId: who.Ken.id } });
  const r = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken")).send({ spanKind: "days", spanFrom: "2026-12-16", spanTo: "2026-12-17", kind: "facts" });
  sid = r.body.id;
  for (let i = 0; i < 200; i++) {
    const g = await request(app).get(`/api/trip-summaries/${sid}`).set(as("Ken"));
    if (g.body.version?.status === "done") break;
    await new Promise((res) => setTimeout(res, 50));
  }
}, 60_000);
afterAll(async () => {
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: { in: Object.values(who).map((w) => w.id) } } });
  await prisma.$disconnect();
});

const routes = () => [
  ["get", `/api/trip-summaries/${sid}`, undefined],
  ["get", `/api/trip-summaries/${sid}?version=1`, undefined],
  ["post", `/api/trip-summaries/${sid}/change`, { ask: "shorter" }],
  ["post", `/api/trip-summaries/${sid}/write-in`, {}],
  ["post", `/api/trip-summaries/${sid}/everything`, {}],
  ["post", `/api/trip-summaries/${sid}/rest`, {}],
  ["patch", `/api/trip-summaries/${sid}/section`, { version: 1, key: "2026-12-16", text: "Mine now." }],
  ["delete", `/api/trip-summaries/${sid}`, undefined],
] as const;
const call = (name: string, [m, url, body]: readonly [string, string, object | undefined]) => {
  const r = (request(app) as any)[m](url).set(as(name));
  return body ? r.send(body) : r;
};

describe("a summary is its writer's alone", () => {
  it("another traveler on the same trip gets 404 on every route, and nothing changes", async () => {
    const before = await prisma.tripSummaryVersion.count({ where: { summaryId: sid } });
    for (const r of routes()) {
      const res = await call("Quinn", r);
      expect(res.status, `${r[0]} ${r[1]}`).toBe(404);
      expect(JSON.stringify(res.body)).not.toContain("First night");
    }
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: sid } })).toBe(before);
    expect(await prisma.tripSummary.count({ where: { id: sid } })).toBe(1);
  });
  it("another traveler's list holds none of it; someone not on the trip is refused the trip", async () => {
    const q = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Quinn"));
    expect(q.status).toBe(200);
    expect(q.body.summaries).toEqual([]);
    expect(q.body.choices.days).toEqual([]);
    const s = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Stranger"));
    expect(s.status).toBe(403);
    expect((await call("Stranger", routes()[0])).status).toBe(404);
  });
  it("someone following the trip from home is refused every route, the list and a new one included", async () => {
    const list = await request(app).get(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Home"));
    expect(list.status).toBe(403);
    expect(list.body.following).toBe(true);
    const add = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Home")).send({ spanKind: "trip", kind: "facts" });
    expect(add.status).toBe(403);
    for (const r of routes()) expect((await call("Home", r)).status, `${r[0]} ${r[1]}`).toBe(403);
    expect(await prisma.tripSummary.count({ where: { tripId: ex.tripId, travelerId: who.Home.id } })).toBe(0);
  });
});

describe("versions are never overwritten", () => {
  it("an edit is a new version, all his words, marked edited; the first stays word for word", async () => {
    const v1 = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: sid, number: 1 } });
    const r = await request(app).patch(`/api/trip-summaries/${sid}/section`).set(as("Ken")).send({ version: 1, key: "2026-12-16", text: "We walked around the lake.\n\nThe bun cha was good." });
    expect(r.status).toBe(200);
    const g = await request(app).get(`/api/trip-summaries/${sid}`).set(as("Ken"));
    expect(g.body.version.number).toBe(2);
    expect(g.body.version.how).toBe("edited");
    const d16 = g.body.version.sections.find((x: any) => x.key === "2026-12-16");
    const w = d16.blocks.filter((b: any) => b.type === "words");
    expect(w.map((b: any) => b.runs)).toEqual([[{ t: "We walked around the lake.", his: true }], [{ t: "The bun cha was good.", his: true }]]);
    expect(w.every((b: any) => b.edited === true)).toBe(true);
    expect(g.body.versions.map((v: any) => v.how)).toEqual(["the first", "you edited Dec 16"]);
    const v1now = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: sid, number: 1 } });
    expect(JSON.stringify(v1now.sections)).toBe(JSON.stringify(v1.sections));
    expect(v1now.updatedAt.getTime()).toBe(v1.updatedAt.getTime());
  });
  it("empty words are refused, in plain words", async () => {
    const r = await request(app).patch(`/api/trip-summaries/${sid}/section`).set(as("Ken")).send({ version: 2, key: "2026-12-16", text: "   " });
    expect(r.status).toBe(400);
    expect(r.body.error).toBe("There are no words to keep. To go back, tap Cancel.");
  });
});

describe("a choice with nothing in it", () => {
  it("days with no notes and no photos: the words say so; themes need a note", async () => {
    const none = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken")).send({ spanKind: "day", spanFrom: "2026-12-20", kind: "facts" });
    expect(none.status).toBe(400);
    expect(none.body.error).toBe("A summary is written from your notes and photos. You have none in these days.");
    const themes = await request(app).post(`/api/trip-summaries/trip/${ex.tripId}`).set(as("Ken")).send({ spanKind: "day", spanFrom: "2026-12-19", kind: "themes" });
    expect(themes.status).toBe(400);
    expect(themes.body.error).toBe("No notes in these days.");
  });
});

describe("removing a summary", () => {
  it("removes it and its versions; every note and photo it was written from stays", async () => {
    const notes = await prisma.tripNote.count({ where: { tripId: ex.tripId } });
    const photos = await prisma.tripPhoto.count({ where: { tripId: ex.tripId } });
    const r = await request(app).delete(`/api/trip-summaries/${sid}`).set(as("Ken"));
    expect(r.status).toBe(200);
    expect(await prisma.tripSummary.count({ where: { id: sid } })).toBe(0);
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: sid } })).toBe(0);
    expect(await prisma.tripNote.count({ where: { tripId: ex.tripId } })).toBe(notes);
    expect(await prisma.tripPhoto.count({ where: { tripId: ex.tripId } })).toBe(photos);
    expect((await request(app).get(`/api/trip-summaries/${sid}`).set(as("Ken"))).status).toBe(404);
  });
});
