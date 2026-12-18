/**
 * A to-do's reminder, on the lock screen at the time it names (Ken, Dec 11 2026, on the flight home: "please add
 * the following and confirm whether you can remind me at the right time"). Each minute: an open to-do whose reminder
 * time has come, not yet sent, goes once to each phone that allowed Wander's notices, for the people the to-do is for.
 * Tapping it opens their to-dos, where the whole note is. The person asked for this one, so the trip's at-home rule
 * (services/abroad.ts pushAllowed) doesn't hold it back; a reviewer account is never sent one.
 *
 * Set through Scout or the to-do form (Ken, Dec 12 2026, when Scout told him a reminder couldn't reach Larisa's phone:
 * "I want the answers to be yes!"). A person whose phone takes no notice gets it as a card the next time they open
 * Wander, from that moment on (services/tripAlerts.ts reminderCard), so it still comes on its day and never before.
 *
 * Late: a reminder whose time passed while Wander was down is sent when it's back, up to six hours late; later than
 * that it is marked sent and logged, never sent (a "check-in opened" notice the next day is noise, not help).
 */
import prisma from "./db.js";
import { sendToPhones } from "./push.js";
import { zonedMoment, zoneWords } from "./zoneWords.js";

const LATE_LIMIT_MS = 6 * 3600_000;
// (her Guide's initials, as Scout and the to-do screen read them)
const INITIALS: Record<string, string> = { LF: "Larisa", KR: "Ken", AB: "Andy", JD: "Julie" };

/** The first names a to-do is for; null = everyone on the trip */
export function reminderNames(owner: string, fromHerSheet: boolean): string[] | null {
  if (owner === "Both") return fromHerSheet ? ["Andy", "Larisa"] : null;
  return owner.split(/\s*[/&,]\s*/).filter(Boolean).map((o) => INITIALS[o] || o);
}

/** The lock screen's line: the note's first sentence, unless it holds a seat or a booking code (anyone holding the
 *  phone can read a lock screen — services/push.ts answerPreview, verify19/20). A flight number ("ZG999") is fine. */
export function reminderBody(notes: string | null): string {
  const first = (notes || "").replace(/\s+/g, " ").trim().match(/^.*?[.!?](?=\s|$)/)?.[0] || (notes || "").trim();
  if (!first) return "Open Wander for the details.";
  const seat = /\b\d{1,2}[A-K]\b/;
  const code = (w: string) => /^(?=.*\d)(?=.*[A-Z])[A-Z0-9]{6,}$/.test(w) && !/^[A-Z]{2}\d{2,4}$/.test(w);
  if (seat.test(first) || first.split(/[^A-Za-z0-9]+/).some(code)) return "Open Wander for the details.";
  return first.length > 140 ? `${first.slice(0, 137).replace(/\s+\S*$/, "")}…` : first;
}

/** Send what is due now. Exported for the checks; returns who was sent what. */
/** `onlyTrip`: tests only. Each test file sweeps its own trip, so one file's sweep never claims another's reminder as
 *  late while both run at once (Dec 13 2026: todo-reminders' Jan 5 sweep took todo-reminder-set's Dec 24 to-do). */
export async function remindNow(at = new Date(), onlyTrip?: string): Promise<{ todo: string; to: string[]; cards?: string[]; late?: boolean }[]> {
  const due = await prisma.planningAction.findMany({
    where: { remindAt: { lte: at }, remindedAt: null, status: "open", ...(onlyTrip ? { tripId: onlyTrip } : {}) },
    select: { id: true, tripId: true, action: true, owner: true, notes: true, sheetRowRef: true, remindAt: true, createdBy: true },
  });
  const out: { todo: string; to: string[]; cards?: string[]; late?: boolean }[] = [];
  for (const t of due) {
    // (claimed first, so a second server or a restart never sends it twice)
    const claim = await prisma.planningAction.updateMany({ where: { id: t.id, remindedAt: null }, data: { remindedAt: at } });
    if (claim.count !== 1) continue;
    if (at.getTime() - t.remindAt!.getTime() > LATE_LIMIT_MS) {
      console.warn(`[todo-reminder] "${t.action}": more than six hours late, not sent`);
      out.push({ todo: t.action, to: [], late: true });
      continue;
    }
    const names = reminderNames(t.owner, !!t.sheetRowRef);
    const members = await prisma.tripMember.findMany({ where: { tripId: t.tripId, role: { notIn: ["reviewer", "follower"] } }, select: { traveler: { select: { id: true, displayName: true } } } });
    const firstName = (n: string) => n.trim().split(/\s+/)[0].toLowerCase();
    const who = members.map((m) => m.traveler).filter((p) => !names || names.some((n) => firstName(n) === firstName(p.displayName)));
    const to: string[] = [];
    const cards: string[] = [];
    for (const p of who) {
      const n = await sendToPhones(p.id, { title: t.action, body: reminderBody(t.notes), tag: `todo-${t.id}`, url: "/?actions=open" });
      if (n) to.push(p.displayName);
      else {
        // (no phone of theirs took it — Wander's notices never allowed, or the phone gone: a card the next time they open
        // Wander instead, so the reminder still reaches them on its day; Ken, Dec 12 2026, a reminder for someone whose phone never allowed notices)
        const { reminderCard } = await import("./tripAlerts.js");
        await reminderCard(t.tripId, { id: t.id, action: t.action, notes: t.notes, createdBy: t.createdBy, remindAt: t.remindAt! }, p);
        cards.push(p.displayName);
      }
      console.log(`[todo-reminder] "${t.action}" → ${p.displayName}: ${n ? `sent to ${n} phone(s)` : "no phone took it; a card waits in Wander"}`);
    }
    out.push({ todo: t.action, to, ...(cards.length ? { cards } : {}) });
  }
  return out;
}

/** Which of the people a to-do is for have a phone that takes Wander's notices (each: first name, yes or no) */
export async function phonesFor(tripId: string, owner: string, fromHerSheet: boolean): Promise<{ name: string; phone: boolean }[]> {
  const names = reminderNames(owner, fromHerSheet);
  const members = await prisma.tripMember.findMany({ where: { tripId, role: { notIn: ["reviewer", "follower"] } }, select: { traveler: { select: { id: true, displayName: true } } } });
  const firstName = (n: string) => n.trim().split(/\s+/)[0].toLowerCase();
  const who = members.map((m) => m.traveler).filter((p) => !names || names.some((n) => firstName(n) === firstName(p.displayName)));
  return Promise.all(who.map(async (p) => ({ name: p.displayName.trim().split(/\s+/)[0], phone: (await prisma.pushSubscription.count({ where: { travelerId: p.id } })) > 0 })));
}

/** A reminder time as said on that day's own clock ("2026-12-24T08:00"): the moment, and the clock. "" or null clears.
 *  Refused: a time that isn't one, or one already past. */
export async function reminderMoment(tripId: string, local: unknown, now = Date.now()): Promise<{ at: Date; zone: string } | { clear: true } | { error: string }> {
  if (local === null || local === "") return { clear: true };
  const s = typeof local === "string" ? local.trim() : "";
  const well = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) && !isNaN(Date.parse(`${s}:00Z`)) && new Date(`${s}:00Z`).toISOString().slice(0, 16) === s;
  if (!well) return { error: "The reminder time must be the date and time on that day's own clock, as YYYY-MM-DDTHH:MM." };
  const { dayZone } = await import("./dayCountry.js");
  const zone = await dayZone(tripId, s.slice(0, 10));
  const at = zonedMoment(s.slice(0, 10), Number(s.slice(11, 13)) * 60 + Number(s.slice(14, 16)), zone);
  if (at.getTime() <= now) return { error: "That time has already passed." };
  return { at, zone };
}

/** The reminder said the way a person reads it: "Thu, Dec 24, 8:00 AM Vietnam time" */
export function reminderWords(at: Date, zone: string): string {
  return `${at.toLocaleString("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ${zoneWords(zone)}`;
}

export function startTodoReminders(): void {
  // (WARMERS=off: a local test server — it never sends to real phones)
  if (process.env.VITEST_WORKER_ID || process.env.WARMERS === "off") return;
  const tick = () => { remindNow().catch((e) => console.warn("[todo-reminder]", e?.message || e)); };
  setInterval(tick, 60_000);
  setTimeout(tick, 30_000);
}
