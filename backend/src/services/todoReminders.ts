/**
 * A to-do's reminder, on the lock screen at the time it names (Ken, Dec 11 2026, on the flight home: "please add
 * the following and confirm whether you can remind me at the right time"). Each minute: an open to-do whose reminder
 * time has come, not yet sent, goes once to each phone that allowed Wander's notices, for the people the to-do is for.
 * Tapping it opens their to-dos, where the whole note is. The person asked for this one, so the trip's at-home rule
 * (services/abroad.ts pushAllowed) doesn't hold it back; a reviewer account is never sent one.
 *
 * Late: a reminder whose time passed while Wander was down is sent when it's back, up to six hours late; later than
 * that it is marked sent and logged, never sent (a "check-in opened" notice the next day is noise, not help).
 */
import prisma from "./db.js";
import { sendToPhones } from "./push.js";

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
export async function remindNow(at = new Date()): Promise<{ todo: string; to: string[]; late?: boolean }[]> {
  const due = await prisma.planningAction.findMany({
    where: { remindAt: { lte: at }, remindedAt: null, status: "open" },
    select: { id: true, tripId: true, action: true, owner: true, notes: true, sheetRowRef: true, remindAt: true },
  });
  const out: { todo: string; to: string[]; late?: boolean }[] = [];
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
    const members = await prisma.tripMember.findMany({ where: { tripId: t.tripId, role: { not: "reviewer" } }, select: { traveler: { select: { id: true, displayName: true } } } });
    const firstName = (n: string) => n.trim().split(/\s+/)[0].toLowerCase();
    const who = members.map((m) => m.traveler).filter((p) => !names || names.some((n) => firstName(n) === firstName(p.displayName)));
    const to: string[] = [];
    for (const p of who) {
      const n = await sendToPhones(p.id, { title: t.action, body: reminderBody(t.notes), tag: `todo-${t.id}`, url: "/?actions=open" });
      if (n) to.push(p.displayName);
      console.log(`[todo-reminder] "${t.action}" → ${p.displayName}: ${n ? `sent to ${n} phone(s)` : "no phone took it"}`);
    }
    out.push({ todo: t.action, to });
  }
  return out;
}

export function startTodoReminders(): void {
  // (WARMERS=off: a local test server — it never sends to real phones)
  if (process.env.VITEST_WORKER_ID || process.env.WARMERS === "off") return;
  const tick = () => { remindNow().catch((e) => console.warn("[todo-reminder]", e?.message || e)); };
  setInterval(tick, 60_000);
  setTimeout(tick, 30_000);
}
