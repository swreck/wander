/**
 * THE DATABASE RESTS WHEN NOBODY USES WANDER (Batch 266). Ken, Jan 1 2027, on a $39.21 Neon bill: "Isn't this very
 * high for neon", then "I am the main user… so absolutely it should not stay awake." Neon bills every minute the
 * database is awake and lets it sleep after five minutes with no question. Since Dec 11 2026 the to-do reminders asked
 * it one every minute, day and night, so it never slept; and on a trip's days the weather watch asked every ten
 * minutes from 5 AM to midnight for people who had not opened Wander.
 * Fixed means:
 * - the reminders' minute is answered from memory: the database is asked only when a reminder is due, when nothing has
 *   been read yet, while someone is using Wander (and five minutes after, so a reminder just set is seen), and once
 *   every six hours whatever happens;
 * - the next reminder's time is read from the database as it stands: open, with a time, not yet sent;
 * - the weather watch is made ahead only while someone has used Wander in the last half hour, and never between
 *   midnight and 5 AM in Japan, as before;
 * - someone coming back after a quiet spell is noticed at once, so what rested starts again on their first tap.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { PrismaClient } from "@prisma/client";

vi.mock("../src/services/push.js", async (orig) => {
  const real: any = await orig();
  return { ...real, sendToPhones: async () => 1 };
});

const { mustLook, nextReminderAt, remindNow, minuteCheck, lookAgain } = await import("../src/services/todoReminders.js");
const { noteActivity, quietFor, onReturn } = await import("../src/services/activity.js");
const { shouldWarm } = await import("../src/services/stormWatch.js");
const prisma = new PrismaClient();

const MIN = 60_000, HOUR = 3600_000;
const NOW = Date.parse("2032-03-01T03:00:00Z");   // noon in Japan

describe("the reminders' minute asks the database only when it must", () => {
  it("nothing read yet: it asks", () => {
    expect(mustLook(NOW, { nextDueAt: null, lookedAt: 0 }, true)).toBe(true);
  });
  it("nobody using Wander, no reminder due, read within six hours: it does not ask", () => {
    expect(mustLook(NOW, { nextDueAt: Infinity, lookedAt: NOW - 5 * HOUR }, true)).toBe(false);
    expect(mustLook(NOW, { nextDueAt: NOW + MIN, lookedAt: NOW - MIN }, true)).toBe(false);
  });
  it("a reminder's time has come: it asks, though nobody is using Wander", () => {
    expect(mustLook(NOW, { nextDueAt: NOW, lookedAt: NOW - MIN }, true)).toBe(true);
    expect(mustLook(NOW, { nextDueAt: NOW - 3 * HOUR, lookedAt: NOW - MIN }, true)).toBe(true);
  });
  it("someone is using Wander: it asks, so a reminder they just set is seen", () => {
    expect(mustLook(NOW, { nextDueAt: Infinity, lookedAt: NOW - MIN }, false)).toBe(true);
  });
  it("six hours since the last read: it asks once more", () => {
    expect(mustLook(NOW, { nextDueAt: Infinity, lookedAt: NOW - 6 * HOUR }, true)).toBe(true);
  });
});

describe("the minute's check, minute after minute", () => {
  // (a stand-in clock and a stand-in database: what counts is which minutes ask)
  const night = (over: { due?: number[]; quiet?: () => boolean; fail?: () => boolean } = {}) => {
    const s = { now: NOW, asks: 0, sent: [] as number[], due: [...(over.due || [])] };
    const check = minuteCheck({
      now: () => s.now,
      quiet: over.quiet || (() => true),
      remind: async () => {
        s.asks++;
        if (over.fail?.()) throw new Error("the database did not answer");
        for (const d of s.due.filter((x) => x <= s.now)) s.sent.push(d);
        s.due = s.due.filter((x) => x > s.now);
      },
      next: async () => (s.due.length ? Math.min(...s.due) : Infinity),
    });
    const minutes = async (n: number) => { for (let i = 0; i < n; i++) { await check(); s.now += MIN; } };
    return { s, check, minutes };
  };
  it("a quiet night with no reminder: one read as the server starts, then one every six hours", async () => {
    const { s, minutes } = night();
    await minutes(5 * 60);
    expect(s.asks).toBe(1);
    await minutes(8 * 60);
    expect(s.asks).toBe(3);
  });
  it("a reminder three hours off goes at its own minute, with nobody using Wander", async () => {
    const at = NOW + 3 * HOUR;
    const { s, minutes } = night({ due: [at] });
    await minutes(3 * 60);
    expect(s.sent).toEqual([]);
    expect(s.asks).toBe(1);
    await minutes(1);
    expect(s.sent).toEqual([at]);
    expect(s.asks).toBe(2);
  });
  it("Scout sets a reminder at the end of a long answer, long after the request began: the next minute reads it, and it goes on time", async () => {
    const { s, minutes } = night();
    await minutes(20);
    expect(s.asks).toBe(1);
    const at = s.now + 10 * MIN;
    s.due.push(at);
    lookAgain();
    await minutes(1);
    expect(s.asks).toBe(2);
    await minutes(9);
    expect(s.sent).toEqual([]);
    await minutes(1);
    expect(s.sent).toEqual([at]);
  });
  it("a to-do written in the middle of a read is read again the next minute", async () => {
    const s = { now: NOW, asks: 0 };
    let during = true;
    const check = minuteCheck({
      now: () => s.now, quiet: () => true,
      remind: async () => { s.asks++; },
      next: async () => { if (during) { during = false; lookAgain(); } return Infinity; },
    });
    await check();
    s.now += MIN;
    expect(await check()).toBe(true);
    s.now += MIN;
    expect(await check()).toBe(false);
    expect(s.asks).toBe(2);
  });
  it("someone is using Wander: every minute reads, as before", async () => {
    const { s, minutes } = night({ quiet: () => false });
    await minutes(10);
    expect(s.asks).toBe(10);
  });
  it("the database does not answer: the next minute asks again", async () => {
    let down = true;
    const { s, minutes } = night({ fail: () => down });
    await minutes(3);
    expect(s.asks).toBe(3);
    down = false;
    await minutes(30);
    expect(s.asks).toBe(4);
  });
});

describe("the next reminder's time, as the database holds it", () => {
  let tripId = "";
  const AT = new Date("2032-03-05T10:00:00Z");
  beforeAll(async () => {
    const who = (await prisma.traveler.findFirst({ where: { displayName: "DRKen Rivers" } })) || (await prisma.traveler.create({ data: { displayName: "DRKen Rivers" } }));
    tripId = (await prisma.trip.create({ data: { name: "DR Resting Trip", status: "archived", timeZone: "Asia/Tokyo", startDate: new Date("2032-03-01"), endDate: new Date("2032-03-10") } })).id;
    await prisma.tripMember.create({ data: { tripId, travelerId: who.id, role: "planner" } });
  });
  afterAll(async () => {
    await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
    await prisma.$disconnect();
  });
  const todo = (data: Record<string, unknown>) => prisma.planningAction.create({ data: { tripId, status: "open", createdBy: "DRKen Rivers", owner: "DRKen", ...data } as any });

  it("no reminder on the trip: none", async () => {
    await todo({ action: "DR No time on this one" });
    expect(await nextReminderAt(tripId)).toBe(Infinity);
  });
  it("the earliest open reminder not yet sent; a to-do ticked off or already sent does not count", async () => {
    await todo({ action: "DR Later", remindAt: new Date(AT.getTime() + 2 * HOUR), remindZone: "Asia/Tokyo" });
    const first = await todo({ action: "DR First", remindAt: AT, remindZone: "Asia/Tokyo" });
    await todo({ action: "DR Done before its time", status: "done", remindAt: new Date(AT.getTime() - HOUR), remindZone: "Asia/Tokyo" });
    await todo({ action: "DR Sent already", remindAt: new Date(AT.getTime() - 2 * HOUR), remindedAt: new Date(AT.getTime() - 2 * HOUR), remindZone: "Asia/Tokyo" });
    expect(await nextReminderAt(tripId)).toBe(AT.getTime());
    // (sent at its time: the next one is the later one)
    const out = await remindNow(AT, tripId);
    expect(out.map((o) => o.todo)).toEqual(["DR First"]);
    expect(await nextReminderAt(tripId)).toBe(AT.getTime() + 2 * HOUR);
    expect((await prisma.planningAction.findUnique({ where: { id: first.id } }))?.remindedAt?.getTime()).toBe(AT.getTime());
  });
});

describe("the weather watch is made ahead only for people who are there", () => {
  it("someone used Wander in the last half hour, by day in Japan: it is made", () => {
    expect(shouldWarm(new Date("2032-03-01T03:00:00Z"), false)).toBe(true);
  });
  it("nobody has used Wander for half an hour: it rests", () => {
    expect(shouldWarm(new Date("2032-03-01T03:00:00Z"), true)).toBe(false);
  });
  it("between midnight and 5 AM in Japan: it rests, as before", () => {
    expect(shouldWarm(new Date("2032-03-01T16:30:00Z"), false)).toBe(false);   // 1:30 AM in Japan
    expect(shouldWarm(new Date("2032-03-01T20:00:00Z"), false)).toBe(true);    // 5:00 AM in Japan
  });
});

describe("someone coming back after a quiet spell is noticed on their first tap", () => {
  it("runs what waits for them once, and not again on the next tap", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(NOW));
      noteActivity();
      let back = 0;
      onReturn(30 * MIN, () => { back++; });
      vi.setSystemTime(new Date(NOW + 10 * MIN));
      expect(quietFor(30 * MIN)).toBe(false);
      noteActivity();
      expect(back).toBe(0);
      vi.setSystemTime(new Date(NOW + 50 * MIN));
      expect(quietFor(30 * MIN)).toBe(true);
      noteActivity();
      expect(back).toBe(1);
      expect(quietFor(30 * MIN)).toBe(false);
      vi.setSystemTime(new Date(NOW + 51 * MIN));
      noteActivity();
      expect(back).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
  it("one that throws never stops a request", () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date(NOW + 3 * HOUR));
      noteActivity();
      onReturn(MIN, () => { throw new Error("made-up failure"); });
      vi.setSystemTime(new Date(NOW + 4 * HOUR));
      expect(() => noteActivity()).not.toThrow();
    } finally {
      vi.useRealTimers();
    }
  });
});
