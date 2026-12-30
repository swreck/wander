/**
 * Batch 261, G: "Export mine" by day (plan trip-data/december-plan/batch-261-notes.md, section 3 G; Ken, Oct 13 2026,
 * parts 1 and 4 of the journal export). The text file is in trip order, one section per day, headed as a summary heads a
 * day ("Wed, Dec 16 · Hanoi") with the "Planned:" line under it when the plan has one, then the notes by the clock, each
 * with its place when it is not the day's own. Every word as saved. The two choices about Scout's notes stay.
 * The made-up trip of the summary exam (tests/fixtures/summary-exam.ts). Invented data.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";
import { seedExam, examNotes, type Seeded } from "./fixtures/summary-exam.js";

process.env.JWT_SECRET = "test-secret-notes-export-261";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;
const TAG = `b261x-${Date.now()}`;
let ex: Seeded, tok = "", me = "", tripName = "";
const get = (u: string) => request(app).get(u).set("Authorization", `Bearer ${tok}`);

beforeAll(async () => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG} Ken` } });
  me = t.id;
  tok = signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id });
  ex = await seedExam(prisma, { tag: TAG, travelerId: me, authorName: t.displayName });
  tripName = (await prisma.trip.findUnique({ where: { id: ex.tripId } })).name;
  // (a note about another place on a day, and one edited since it was first saved)
  await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: me, authorName: t.displayName, clientId: `${TAG}-away`, original: "The Backroads van had cold towels.", text: "The Backroads van had cold towels.", dayDate: "2026-12-17", city: "Backroads", createdAt: new Date("2026-12-17T08:40:00+07:00") } });
  await prisma.tripNote.update({ where: { id: ex.note.n3 }, data: { text: `${examNotes()[2].text} The gowns were blue.`, editedAt: new Date() } });
}, 120_000);
afterAll(async () => {
  await prisma.trip.delete({ where: { id: ex.tripId } }).catch(() => {});
  await prisma.traveler.delete({ where: { id: me } }).catch(() => {});
  await prisma.$disconnect();
});

describe("Export mine, by day", () => {
  it("one section a day in trip order, headed as a summary heads it, with the plan's line under it", async () => {
    const r = await get(`/api/trip-notes/trip/${ex.tripId}/export`);
    expect(r.status).toBe(200);
    const text: string = r.text;
    expect(text.split("\n")[0]).toBe(`${TAG} Ken's notes · ${tripName}`);
    expect(text).not.toContain("## ");
    expect(text).toContain("Wed, Dec 16 · Hanoi\nPlanned: Arrive in Hanoi · 3:00 PM Check in at the hotel · 7:00 PM Dinner in the Old Quarter\n\n");
    const heads = ["Wed, Dec 16 · Hanoi\n", "Thu, Dec 17 · Hanoi\n", "Fri, Dec 18 · Hanoi to Ha Long Bay\n", "Mon, Dec 21 · Hanoi to Hué\n"];
    const at = heads.map((h) => text.indexOf(h));
    for (const [k, i] of at.entries()) expect(i, heads[k]).toBeGreaterThan(0);
    for (let k = 1; k < at.length; k++) expect(at[k]).toBeGreaterThan(at[k - 1]);
    // (no day for Dec 19 or 20: he wrote nothing on them)
    expect(text).not.toContain("Sat, Dec 19");
    // (each note under its own day, every word as saved)
    const within = (day: number, words: string) => { const i = text.indexOf(words); return i > at[day] && (day + 1 >= at.length || i < at[day + 1]); };
    const n = examNotes();
    expect(within(0, n[0].text)).toBe(true);
    expect(within(0, n[1].text)).toBe(true);
    expect(within(1, `${n[2].text} The gowns were blue.`)).toBe(true);
    expect(within(1, `As first saved:\n${n[2].text}`)).toBe(true);
    expect(within(2, n[5].text)).toBe(true);
    expect(within(3, n[7].text)).toBe(true);
    // (by the clock: on Dec 16 the 4:10 PM note before the 9:40 PM one; on Dec 17 the van at 8:40 AM first)
    expect(text.indexOf("4:10 PM\n")).toBeLessThan(text.indexOf("9:40 PM"));
    expect(text.indexOf("8:40 AM · Backroads\nThe Backroads van had cold towels.")).toBeGreaterThan(at[1]);
    expect(text.indexOf("8:40 AM · Backroads")).toBeLessThan(text.indexOf(n[2].text));
    // (the place is said only when it is not the day's own)
    expect(text).not.toMatch(/PM · Hanoi\n/);
    // (how a note came is kept: spoken, told to Scout, Scout's evening question)
    expect(text).toContain("1:05 PM · spoken\n");
    expect(text).toContain("9:20 PM · told to Scout\n");
    expect(text).toContain("9:40 PM · Scout's evening question\n");
    expect(text).toContain("kept from Scout");
    expect(text).toContain("1,969 islands");
  });
  it("Just my words leaves out what Scout kept for him, and nothing else", async () => {
    const all = (await get(`/api/trip-notes/trip/${ex.tripId}/export`)).text as string;
    const mine = (await get(`/api/trip-notes/trip/${ex.tripId}/export?scout=0`)).text as string;
    expect(mine).not.toContain("1,969 islands");
    expect(mine).not.toContain("kept from Scout");
    for (const x of examNotes().filter((n) => n.source !== "scout-answer" && n.label !== "n3")) expect(mine).toContain(x.text);
    expect(all.split("\n")[1]).toBe("10 notes, every word as saved, day by day");
    expect(mine.split("\n")[1]).toBe("9 notes, every word as saved, day by day");
  });
  it("someone else on no trip of theirs gets nothing", async () => {
    const o = await prisma.traveler.create({ data: { displayName: `${TAG} Outsider` } });
    const t = signToken({ code: o.displayName, displayName: o.displayName, travelerId: o.id });
    expect((await request(app).get(`/api/trip-notes/trip/${ex.tripId}/export`).set("Authorization", `Bearer ${t}`)).status).toBe(403);
    await prisma.traveler.delete({ where: { id: o.id } });
  });
});
