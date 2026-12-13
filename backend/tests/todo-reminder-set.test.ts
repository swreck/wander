/**
 * REMINDERS AT A SET TIME, AND MESSAGES THAT START LATER (Dec 12 2026). Scout had told Ken it couldn't remind Larisa on
 * her phone, and that "The alert has an end time only, no start date". Ken: "I want the answers to be yes!" · "Seeing
 * that daily will annoy her for 10 days. If you cannot start it on the 23rd, then I will change the software so you can."
 * Checked (invented data, nothing really sent):
 * - a reminder time is read on that day's own clock (Vietnam's here); one already past, or not a time, is refused
 * - Scout: add_todo with remindAt, set_todo_reminder to set, change or take off; says whose phone takes notices
 * - the to-do form: POST and PATCH take remindAt; a changed time is sent again, an unchanged one isn't touched
 * - no phone took it: a card for that person only, from that moment, never before; gone once the to-do is ticked off;
 *   a phone that took it gets no card
 * - tell_everyone with from: nobody sees it before then; its 3 days count from then; from after until is refused
 * - the plan trip's tools have set_todo_reminder, remindAt and from; Japan's tools don't
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

// (a phone that takes notices: only TSKen's)
const sent = vi.hoisted(() => [] as { travelerId: string; note: any }[]);
const phoneOf = vi.hoisted(() => ({ id: "" }));
vi.mock("../src/services/push.js", async (orig) => {
  const real: any = await orig();
  return { ...real, sendToPhones: async (travelerId: string, note: any) => { if (travelerId !== phoneOf.id) return 0; sent.push({ travelerId, note }); return 1; } };
});

process.env.JWT_SECRET = "test-secret-todo-reminder-set";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { executeTool } = await import("../src/routes/chat.js");
const { remindNow, reminderMoment } = await import("../src/services/todoReminders.js");
const { pendingFor, sentOn } = await import("../src/services/tripAlerts.js");
const { planTools } = await import("../src/services/planTrip.js");
const prisma = new PrismaClient();

let tripId = "";
const ids: Record<string, string> = {};
const tok: Record<string, string> = {};
const who = (n: string) => ({ code: n, displayName: n, travelerId: ids[n] });
// Thu Dec 24 2031, 8:00 AM in Vietnam = 01:00 UTC
const DEC24_8AM = new Date("2031-12-24T01:00:00Z");
beforeAll(async () => {
  for (const n of ["TSKen", "TSLarisa", "TSReviewer"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: n } })) || await prisma.traveler.create({ data: { displayName: n } });
    ids[n] = t.id; tok[n] = signToken({ code: n, displayName: n, travelerId: t.id });
  }
  phoneOf.id = ids.TSKen;
  await prisma.pushSubscription.deleteMany({ where: { travelerId: { in: Object.values(ids) } } });
  await prisma.pushSubscription.create({ data: { travelerId: ids.TSKen, endpoint: `https://push.example/ts-${Date.now()}`, p256dh: "x", auth: "y" } as any });
  tripId = (await prisma.trip.create({ data: { name: "TS Reminder Trip", status: "archived", timeZone: "Asia/Ho_Chi_Minh", startDate: new Date("2031-12-14"), endDate: new Date("2032-01-08") } })).id;
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.TSKen, role: "planner", joinedAt: new Date("2031-01-01") } });
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.TSLarisa, role: "planner", joinedAt: new Date("2031-02-01") } });
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.TSReviewer, role: "reviewer", joinedAt: new Date("2031-03-01") } });
});
afterAll(async () => {
  await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
  await prisma.pushSubscription.deleteMany({ where: { travelerId: { in: Object.values(ids) } } }).catch(() => {});
  await prisma.$disconnect();
});
const row = (action: string) => prisma.planningAction.findFirst({ where: { tripId, action } });

describe("a reminder time", () => {
  it("is read on that day's own clock", async () => {
    const r: any = await reminderMoment(tripId, "2031-12-24T08:00");
    expect(r.at.toISOString()).toBe(DEC24_8AM.toISOString());
    expect(r.zone).toBe("Asia/Ho_Chi_Minh");
  });
  it("refuses a time that isn't one, or has passed; empty takes it off", async () => {
    for (const bad of ["Dec 24", "2031-12-24", "2031-02-30T08:00", "2031-12-24T25:00", 42]) expect(await reminderMoment(tripId, bad)).toHaveProperty("error");
    expect(await reminderMoment(tripId, "2020-12-24T08:00")).toEqual({ error: "That time has already passed." });
    expect(await reminderMoment(tripId, "")).toEqual({ clear: true });
    expect(await reminderMoment(tripId, null)).toEqual({ clear: true });
  });
});

describe("Scout sets it", () => {
  it("add_todo with remindAt: kept with its clock, said in words, and whose phone takes notices", async () => {
    const r: any = await executeTool("add_todo", { tripId, action: "TS Pick up the train tickets", owner: "TSLarisa", dueDate: "Dec 24", remindAt: "2031-12-24T08:00" }, who("TSKen"));
    expect(r.result.added).toBe(true);
    expect(r.result.reminder).toBe("Wed, Dec 24, 8:00 AM Vietnam time");
    expect(r.result.phones).toEqual([{ name: "TSLarisa", phone: false }]);
    expect(r.result.say).toMatch(/Never say Wander can't reach a phone/);
    const t = await row("TS Pick up the train tickets");
    expect(t?.remindAt?.toISOString()).toBe(DEC24_8AM.toISOString());
    expect(t?.remindZone).toBe("Asia/Ho_Chi_Minh");
  });
  it("add_todo with a past or broken time adds nothing", async () => {
    const r: any = await executeTool("add_todo", { tripId, action: "TS Never", remindAt: "2020-01-01T08:00" }, who("TSKen"));
    expect(r.result.error).toMatch(/already passed\. Nothing was added\./);
    expect(await row("TS Never")).toBeNull();
  });
  it("set_todo_reminder changes it (sent again at the new time), takes it off, and refuses another trip's or a done one", async () => {
    const t = await prisma.planningAction.create({ data: { tripId, action: "TS Change me", owner: "TSKen", status: "open", remindAt: DEC24_8AM, remindZone: "Asia/Ho_Chi_Minh", remindedAt: new Date() } });
    const r: any = await executeTool("set_todo_reminder", { tripId, todoId: t.id, remindAt: "2031-12-23T19:30" }, who("TSKen"));
    expect(r.result.reminder).toBe("Tue, Dec 23, 7:30 PM Vietnam time");
    expect(r.result.phones).toEqual([{ name: "TSKen", phone: true }]);
    let now = await row("TS Change me");
    expect(now?.remindAt?.toISOString()).toBe("2031-12-23T12:30:00.000Z");
    expect(now?.remindedAt).toBeNull();
    const off: any = await executeTool("set_todo_reminder", { tripId, todoId: t.id, remindAt: "" }, who("TSKen"));
    expect(off.result.reminderOff).toBe(true);
    now = await row("TS Change me");
    expect(now?.remindAt).toBeNull();
    expect((await executeTool("set_todo_reminder", { tripId: "nope", todoId: t.id, remindAt: "2031-12-23T19:30" }, who("TSKen")) as any).result.error).toMatch(/isn't on this trip/);
    await prisma.planningAction.update({ where: { id: t.id }, data: { status: "done" } });
    expect((await executeTool("set_todo_reminder", { tripId, todoId: t.id, remindAt: "2031-12-23T19:30" }, who("TSKen")) as any).result.error).toMatch(/ticked off/);
  });
  it("get_todos says when, in words a person reads", async () => {
    const r: any = await executeTool("get_todos", { tripId }, who("TSKen"));
    expect(r.result.todos.find((x: any) => x.action === "TS Pick up the train tickets").reminder).toBe("Wander will remind them Wed, Dec 24, 8:00 AM Vietnam time (on their phone where it allows Wander's notices; otherwise a card when they next open Wander)");
  });
});

describe("the to-do form sets it", () => {
  it("POST with remindAt keeps it and says whose phone takes notices; a past one is refused with words", async () => {
    const r = await request(app).post("/api/sheets-sync/actions").set("Authorization", `Bearer ${tok.TSKen}`)
      .send({ tripId, action: "TS From the form", owner: "TSLarisa", remindAt: "2031-12-24T09:15" });
    expect(r.status).toBe(201);
    expect(r.body.phones).toEqual([{ name: "TSLarisa", phone: false }]);
    expect((await row("TS From the form"))?.remindAt?.toISOString()).toBe("2031-12-24T02:15:00.000Z");
    const bad = await request(app).post("/api/sheets-sync/actions").set("Authorization", `Bearer ${tok.TSKen}`).send({ tripId, action: "TS Past", remindAt: "2020-12-24T09:15" });
    expect(bad.status).toBe(400);
    expect(bad.body.error).toBe("That time has already passed.");
    expect(await row("TS Past")).toBeNull();
  });
  it("PATCH: notes alone leave the reminder as it was; a new time is sent again; empty takes it off", async () => {
    const t = (await row("TS From the form"))!;
    await prisma.planningAction.update({ where: { id: t.id }, data: { remindedAt: new Date() } });
    await request(app).patch(`/api/sheets-sync/actions/${t.id}`).set("Authorization", `Bearer ${tok.TSKen}`).send({ notes: "The tickets are at the front desk." }).expect(200);
    let now = await row("TS From the form");
    expect(now?.remindedAt).not.toBeNull();
    expect(now?.remindAt?.toISOString()).toBe("2031-12-24T02:15:00.000Z");
    const r = await request(app).patch(`/api/sheets-sync/actions/${t.id}`).set("Authorization", `Bearer ${tok.TSKen}`).send({ notes: "The tickets are at the front desk.", remindAt: "2031-12-24T10:00" });
    expect(r.status).toBe(200);
    expect(r.body.phones).toEqual([{ name: "TSLarisa", phone: false }]);
    now = await row("TS From the form");
    expect(now?.remindAt?.toISOString()).toBe("2031-12-24T03:00:00.000Z");
    expect(now?.remindedAt).toBeNull();
    await request(app).patch(`/api/sheets-sync/actions/${t.id}`).set("Authorization", `Bearer ${tok.TSKen}`).send({ remindAt: "" }).expect(200);
    expect((await row("TS From the form"))?.remindAt).toBeNull();
    // (someone not on the trip can't)
    const outsider = signToken({ code: "TSNobody", displayName: "TSNobody", travelerId: "nobody" });
    expect((await request(app).patch(`/api/sheets-sync/actions/${t.id}`).set("Authorization", `Bearer ${outsider}`).send({ remindAt: "2031-12-24T10:00" })).status).toBe(403);
  });
});

describe("when the time comes", () => {
  it("no phone took it: a card for that person only, from that moment; a phone that took it gets none", async () => {
    await prisma.planningAction.create({ data: { tripId, action: "TS Ken's own", owner: "TSKen", status: "open", createdBy: "TSKen", remindAt: DEC24_8AM, remindZone: "Asia/Ho_Chi_Minh" } });
    // (before its time: nothing anywhere)
    expect((await remindNow(new Date(DEC24_8AM.getTime() - 60_000), tripId)).filter((o) => o.todo.startsWith("TS "))).toEqual([]);
    expect((await pendingFor(ids.TSLarisa, DEC24_8AM.getTime() - 60_000)).filter((a: any) => a.reminder)).toEqual([]);
    const out = (await remindNow(DEC24_8AM, tripId)).filter((o) => o.todo.startsWith("TS "));
    expect(out).toContainEqual({ todo: "TS Pick up the train tickets", to: [], cards: ["TSLarisa"] });
    expect(out).toContainEqual({ todo: "TS Ken's own", to: ["TSKen"] });
    expect(sent.map((s) => s.note.title)).toContain("TS Ken's own");
    // (Larisa's card: shown from 8:00 AM, from Ken, as a reminder; never before; never to Ken or the reviewer)
    expect((await pendingFor(ids.TSLarisa, DEC24_8AM.getTime() - 1000)).filter((a: any) => a.reminder)).toEqual([]);
    const cards = (await pendingFor(ids.TSLarisa, DEC24_8AM.getTime() + 60_000)).filter((a: any) => a.reminder);
    expect(cards).toHaveLength(1);
    expect(cards[0]).toMatchObject({ from: "TSKen", text: "TS Pick up the train tickets", toYou: true, reminder: true, at: DEC24_8AM.toISOString() });
    expect((await pendingFor(ids.TSKen, DEC24_8AM.getTime() + 60_000)).filter((a: any) => a.reminder)).toEqual([]);
    expect((await pendingFor(ids.TSReviewer, DEC24_8AM.getTime() + 60_000)).filter((a: any) => a.reminder)).toEqual([]);
    // (a second tick never makes a second card)
    await remindNow(new Date(DEC24_8AM.getTime() + 60_000), tripId);
    expect(await prisma.tripAlert.count({ where: { tripId, key: { startsWith: "todo:" } } })).toBe(1);
    // (Ken's sent list is for messages to everyone: a reminder card isn't one)
    expect((await sentOn(tripId, ids.TSKen)).some((a: any) => a.text.includes("train tickets"))).toBe(false);
  });
  it("ticked off: the card goes", async () => {
    const t = (await row("TS Pick up the train tickets"))!;
    await prisma.planningAction.update({ where: { id: t.id }, data: { status: "done" } });
    expect((await pendingFor(ids.TSLarisa, DEC24_8AM.getTime() + 120_000)).filter((a: any) => a.reminder)).toEqual([]);
    await prisma.planningAction.update({ where: { id: t.id }, data: { status: "open" } });
    expect((await pendingFor(ids.TSLarisa, DEC24_8AM.getTime() + 120_000)).filter((a: any) => a.reminder)).toHaveLength(1);
  });
  it("Remind me brings the card back the next day; Got it ends it", async () => {
    const card = (await prisma.tripAlert.findFirst({ where: { tripId, key: { startsWith: "todo:" } } }))!;
    await request(app).post(`/api/alerts/${card.id}/seen`).set("Authorization", `Bearer ${tok.TSLarisa}`).send({ state: "got" }).expect(200);
    expect((await pendingFor(ids.TSLarisa, DEC24_8AM.getTime() + 3600_000)).filter((a: any) => a.reminder)).toEqual([]);
  });
});

describe("a message that starts later", () => {
  it("Scout says when it starts, before and after the yes", async () => {
    const ask: any = await executeTool("tell_everyone", { tripId, words: "TS Bus at 8:15 on Christmas Eve.", from: "2031-12-23T08:00" }, who("TSKen"));
    expect(ask.result.notSentYet).toBe(true);
    expect(ask.result.say).toMatch(/the first time each opens Wander from Tue, Dec 23, 8:00 AM Vietnam time on \(not before\)/);
    const r: any = await executeTool("tell_everyone", { tripId, words: "TS Bus at 8:15 on Christmas Eve.", from: "2031-12-23T08:00", confirmed: true }, who("TSKen"));
    expect(r.result.sent).toBe(true);
    expect(r.result.startsShowing).toBe("Tue, Dec 23, 8:00 AM Vietnam time");
    const a = await prisma.tripAlert.findUnique({ where: { id: r.result.id } });
    expect(a?.showFrom?.toISOString()).toBe("2031-12-23T01:00:00.000Z");
  });
  it("nobody sees it before then; after, for 3 days from then", async () => {
    const start = new Date("2031-12-23T01:00:00Z").getTime();
    const mine = (l: any[]) => l.filter((a) => a.text === "TS Bus at 8:15 on Christmas Eve.");
    expect(mine(await pendingFor(ids.TSLarisa, start - 1000))).toEqual([]);
    expect(mine(await pendingFor(ids.TSLarisa, start + 1000))).toHaveLength(1);
    expect(mine(await pendingFor(ids.TSLarisa, start + 3 * 86_400_000 - 1000))).toHaveLength(1);
    expect(mine(await pendingFor(ids.TSLarisa, start + 3 * 86_400_000 + 1000))).toEqual([]);
    // (Ken's list says it hasn't started yet)
    const s: any = (await sentOn(tripId, ids.TSKen)).find((x: any) => x.text === "TS Bus at 8:15 on Christmas Eve.");
    expect(s.startsShowing).toBe("2031-12-23T01:00:00.000Z");
    expect(s.stillShowing).toBe(false);
  });
  it("refused: a start that isn't a time, one already past, or one after its until", async () => {
    for (const from of ["the 23rd", "2020-12-23T08:00"]) {
      const r: any = await executeTool("tell_everyone", { tripId, words: "TS Never shown.", from, confirmed: true }, who("TSKen"));
      expect(r.result.error).toMatch(/^from: .*Nothing was sent\.$/);
    }
    const r: any = await executeTool("tell_everyone", { tripId, words: "TS Never shown.", from: "2031-12-23T08:00", until: "2031-12-22T08:00", confirmed: true }, who("TSKen"));
    expect(r.result.error).toMatch(/until must come after from/);
    expect(await prisma.tripAlert.count({ where: { tripId, text: "TS Never shown." } })).toBe(0);
  });
});

describe("Scout's tools", () => {
  const shared = [
    { name: "add_todo", description: "Add a to-do", input_schema: { type: "object", properties: { tripId: { type: "string" } } } },
    { name: "tell_everyone", description: "Let everyone know: each of them sees it the next time they open Wander, with 'Got it'", input_schema: { type: "object", properties: { until: { type: "string", description: "x" } } } },
  ];
  it("a plan trip's: set_todo_reminder right after add_todo, remindAt and from; the shared ones untouched", () => {
    const plan: any[] = planTools(shared as any);
    expect(plan.map((t) => t.name)).toEqual(["add_todo", "set_todo_reminder", "tell_everyone"]);
    expect(plan[0].input_schema.properties.remindAt.description).toMatch(/that day's own clock/);
    expect(plan[2].input_schema.properties.from.description).toMatch(/not before/);
    expect(plan[2].description).toMatch(/with from: the first time after then, never before/);
    expect((shared[0].input_schema.properties as any).remindAt).toBeUndefined();
    expect((shared[1].input_schema.properties as any).from).toBeUndefined();
  });
});
