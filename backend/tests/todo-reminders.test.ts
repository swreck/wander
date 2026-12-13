/**
 * A TO-DO'S REMINDER (Dec 11 2026). Ken, on the flight home: "please add the following and confirm whether you can
 * remind me at the right time." Checked (invented data, nothing really sent):
 * - nothing before its time; at its time, once, to the people it's for and no one else; never twice (a second tick, a
 *   restart); a to-do ticked off before its time is never sent; more than six hours late it is dropped, not sent
 * - "everyone" goes to each member but never the reviewer account
 * - the lock screen carries the note's first sentence, never a seat or a booking code; a flight number is fine
 * - tapping opens the to-dos; Scout's list says when the reminder is, on the clock it was set on
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { PrismaClient } from "@prisma/client";

const sent = vi.hoisted(() => [] as { travelerId: string; note: any; opts: any }[]);
vi.mock("../src/services/push.js", async (orig) => {
  const real: any = await orig();
  return { ...real, sendToPhones: async (travelerId: string, note: any, opts: any) => { sent.push({ travelerId, note, opts }); return 1; } };
});

process.env.JWT_SECRET = "test-secret-todo-reminders";
const { remindNow, reminderBody, reminderNames } = await import("../src/services/todoReminders.js");
const { executeTool } = await import("../src/routes/chat.js");
const prisma = new PrismaClient();

let tripId = "", ken = "", lar = "", bot = "";
const AT = new Date("2032-01-05T10:00:00Z");   // 7:00 PM in Japan
beforeAll(async () => {
  const mk = async (n: string) => (await prisma.traveler.findFirst({ where: { displayName: n } })) || prisma.traveler.create({ data: { displayName: n } });
  ken = (await mk("TRKen Rivers")).id; lar = (await mk("TRLarisa")).id; bot = (await mk("TRReviewer")).id;
  tripId = (await prisma.trip.create({ data: { name: "TR Reminder Trip", status: "archived", timeZone: "Asia/Tokyo", startDate: new Date("2031-12-14"), endDate: new Date("2032-01-08") } })).id;
  await prisma.tripMember.createMany({ data: [{ tripId, travelerId: ken, role: "planner" }, { tripId, travelerId: lar, role: "planner" }, { tripId, travelerId: bot, role: "reviewer" }] });
});
afterAll(async () => {
  await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
  await prisma.$disconnect();
});
const todo = (data: Record<string, unknown>) => prisma.planningAction.create({ data: { tripId, status: "open", createdBy: "TRKen Rivers", ...data } as any });
const mine = (out: { todo: string }[]) => out.filter((o) => o.todo.startsWith("TR "));
const sentFor = (title: string) => sent.filter((s) => s.note.title === title);

describe("a to-do's reminder", () => {
  it("waits for its time, then goes once to the person it's for, and opens the to-dos", async () => {
    await todo({ action: "TR Verify meals", owner: "TRKen", notes: "Open Manage Booking for ZG999 on January 8. Seats 4C and 4A.", remindAt: AT, remindZone: "Asia/Tokyo" });
    expect(mine(await remindNow(new Date(AT.getTime() - 60_000), tripId))).toEqual([]);
    expect(sentFor("TR Verify meals")).toHaveLength(0);
    expect(mine(await remindNow(AT, tripId))).toEqual([{ todo: "TR Verify meals", to: ["TRKen Rivers"] }]);
    const s = sentFor("TR Verify meals");
    expect(s).toHaveLength(1);
    expect(s[0].travelerId).toBe(ken);
    expect(s[0].note).toMatchObject({ body: "Open Manage Booking for ZG999 on January 8.", url: "/?actions=open" });
    expect(s[0].note.tag).toMatch(/^todo-/);
    // (a second tick, a restart: never again)
    expect(mine(await remindNow(new Date(AT.getTime() + 60_000), tripId))).toEqual([]);
    expect(sentFor("TR Verify meals")).toHaveLength(1);
    const row = await prisma.planningAction.findFirst({ where: { tripId, action: "TR Verify meals" } });
    expect(row?.remindedAt?.toISOString()).toBe(AT.toISOString());
  });

  it("two ticks at once send it once", async () => {
    await todo({ action: "TR Twice", owner: "TRKen", remindAt: AT });
    await Promise.all([remindNow(AT, tripId), remindNow(AT, tripId), remindNow(AT, tripId)]);
    expect(sentFor("TR Twice")).toHaveLength(1);
  });

  it("a to-do already ticked off is never sent", async () => {
    await todo({ action: "TR Done early", owner: "TRKen", remindAt: AT, status: "done" });
    await remindNow(AT, tripId);
    expect(sentFor("TR Done early")).toHaveLength(0);
  });

  it("more than six hours late it is dropped, not sent; within six hours it goes late", async () => {
    await todo({ action: "TR Stale", owner: "TRKen", remindAt: new Date(AT.getTime() - 7 * 3600_000) });
    await todo({ action: "TR Late", owner: "TRKen", remindAt: new Date(AT.getTime() - 5 * 3600_000) });
    const out = mine(await remindNow(AT, tripId));
    expect(out).toContainEqual({ todo: "TR Stale", to: [], late: true });
    expect(out).toContainEqual({ todo: "TR Late", to: ["TRKen Rivers"] });
    expect(sentFor("TR Stale")).toHaveLength(0);
    expect((await prisma.planningAction.findFirst({ where: { tripId, action: "TR Stale" } }))?.remindedAt).not.toBeNull();
  });

  it("everyone's: each member, never the reviewer account; two named: both", async () => {
    await todo({ action: "TR Everyone", owner: "Both", remindAt: AT });
    await todo({ action: "TR Two", owner: "TRKen & TRLarisa", remindAt: AT });
    await remindNow(AT, tripId);
    expect(sentFor("TR Everyone").map((s) => s.travelerId).sort()).toEqual([ken, lar].sort());
    expect(sentFor("TR Two").map((s) => s.travelerId).sort()).toEqual([ken, lar].sort());
    expect(sent.some((s) => s.travelerId === bot)).toBe(false);
  });

  it("a person's own reminder isn't held back by the trip's at-home rule", async () => {
    expect(sentFor("TR Verify meals")[0].opts?.tripId).toBeUndefined();
  });

  it("Scout's list says when, on the clock it was set on, and whether it went", async () => {
    await todo({ action: "TR Check-in", owner: "TRKen", remindAt: new Date("2032-01-07T12:30:00Z"), remindZone: "Asia/Tokyo" });
    const r: any = await executeTool("get_todos", { tripId }, { displayName: "TRKen Rivers", travelerId: ken, code: "TRKen" } as any);
    const t = r.result.todos.find((x: any) => x.action === "TR Check-in");
    expect(t.reminder).toBe("Wander will remind them Wed, Jan 7, 9:30 PM Japan time (on their phone where it allows Wander's notices; otherwise a card when they next open Wander)");
    const done = r.result.todos.find((x: any) => x.action === "TR Verify meals");
    expect(done.reminder).toMatch(/^Wander sent its reminder Mon, Jan 5, 7:00 PM Japan time/);
    expect(r.result.todos.find((x: any) => x.action === "TR Twice").reminder).toBeTruthy();
  });
});

describe("the lock screen's line", () => {
  it("the note's first sentence", () => {
    expect(reminderBody("Mobile check-in opened at 9:25 p.m. Try it for both of us.")).toBe("Mobile check-in opened at 9:25 p.m.");
    expect(reminderBody("The ZG999 departs at 9:25 p.m. Go to Terminal 9.")).toBe("The ZG999 departs at 9:25 p.m.");
  });
  it("never a seat or a booking code", () => {
    expect(reminderBody("Seats 4C and 4A are on the receipt.")).toBe("Open Wander for the details.");
    expect(reminderBody("Confirmation QX71PB is on the receipt.")).toBe("Open Wander for the details.");
  });
  it("nothing written: still says something", () => {
    expect(reminderBody(null)).toBe("Open Wander for the details.");
    expect(reminderBody("   ")).toBe("Open Wander for the details.");
  });
  it("whose it is, as the to-do screen reads it", () => {
    expect(reminderNames("Ken", false)).toEqual(["Ken"]);
    expect(reminderNames("KR", true)).toEqual(["Ken"]);
    expect(reminderNames("Both", false)).toBeNull();
    expect(reminderNames("Both", true)).toEqual(["Andy", "Larisa"]);
  });
});
