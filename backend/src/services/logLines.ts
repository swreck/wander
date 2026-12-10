/**
 * Which of a trip's log lines a person isn't shown (Batch 162, Dec 9 2026). One copy of the rule, read by History and
 * Home's Recent activity (routes/changeLogs.ts, routes/activityFeed.ts) and by Scout's own reading (get_change_log).
 *
 * 1. A reviewer account's lines are for whoever plans the trip, and the account itself (services/reviewer.ts).
 * 2. A line about a paper that is its owner's alone is for its owner and whoever wrote the line. Home showed "Ken added
 *    a ticket document for Larisa" to everyone, for a ticket only Larisa sees (Ken's screen, Dec 9 2026). A paper that
 *    is gone is judged by what the line saved of it; one still kept, by how it is kept now (shared later, its line shows).
 */
import prisma from "./db.js";
import { REVIEWER } from "./reviewer.js";

export interface LogViewer { travelerId?: string | null; code?: string | null; displayName?: string | null }

const PAPER = "traveler_document";

/** What is held back: the names of accounts whose lines aren't this person's, and single lines by id */
export interface LinesHeld { userDisplayName?: { notIn: string[] }; id?: { notIn: string[] } }

/** A Prisma `where` piece to AND into a read of this trip's log lines for this person; `{}` when nothing is held back */
export async function logLinesNotFor(tripId: string, viewer: LogViewer | null | undefined): Promise<LinesHeld> {
  const [members, paperLines] = await Promise.all([
    prisma.tripMember.findMany({ where: { tripId }, select: { role: true, travelerId: true, traveler: { select: { displayName: true } } } }),
    prisma.changeLog.findMany({ where: { tripId, entityType: PAPER }, select: { id: true, entityId: true, userCode: true, previousState: true, newState: true } }),
  ]);
  const where: LinesHeld = {};

  const me = viewer?.travelerId ? members.find((m) => m.travelerId === viewer.travelerId) : undefined;
  const seesReviewer = me?.role === "owner" || me?.role === "planner" || me?.role === REVIEWER;
  const reviewers = seesReviewer ? [] : members.filter((m) => m.role === REVIEWER).map((m) => m.traveler.displayName);
  if (reviewers.length) where.userDisplayName = { notIn: reviewers };

  if (paperLines.length) {
    const saved = (l: (typeof paperLines)[number]) => ((l.newState ?? l.previousState) as { isPrivate?: unknown; profileId?: unknown } | null) || {};
    const kept = await prisma.travelerDocument.findMany({ where: { id: { in: [...new Set(paperLines.map((l) => l.entityId))] } }, select: { id: true, isPrivate: true, profileId: true } });
    const keptById = new Map(kept.map((d) => [d.id, d]));
    const profileIds = new Set<string>();
    for (const l of paperLines) { const p = keptById.get(l.entityId)?.profileId ?? saved(l).profileId; if (typeof p === "string") profileIds.add(p); }
    const profiles = new Map((await prisma.travelerProfile.findMany({ where: { id: { in: [...profileIds] } }, select: { id: true, userCode: true, displayName: true } })).map((p) => [p.id, p]));
    const hidden: string[] = [];
    for (const l of paperLines) {
      const now = keptById.get(l.entityId);
      const isPrivate = now ? now.isPrivate : saved(l).isPrivate === true;
      if (!isPrivate) continue;
      if (viewer?.code && l.userCode === viewer.code) continue;
      const pid = now?.profileId ?? saved(l).profileId;
      const owner = typeof pid === "string" ? profiles.get(pid) : undefined;
      if (owner && ((viewer?.code && owner.userCode === viewer.code) || (viewer?.displayName && owner.displayName === viewer.displayName))) continue;
      hidden.push(l.id);
    }
    if (hidden.length) where.id = { notIn: hidden };
  }
  return where;
}

/** What a paper's line saved of the paper (its data: a booking reference, a passport's number) never leaves the server:
 *  no screen reads it, and History handed it to every member's phone */
export function withoutPaperStates<T extends { entityType: string; previousState?: unknown; newState?: unknown }>(line: T): T {
  return line.entityType === PAPER ? { ...line, previousState: null, newState: null } : line;
}

/** Whether this account is a reviewer on this trip (its actions pop no notice over anyone's screen) */
export async function isReviewerOn(tripId: string, travelerId: string | null | undefined): Promise<boolean> {
  if (!travelerId) return false;
  const m = await prisma.tripMember.findUnique({ where: { tripId_travelerId: { tripId, travelerId } }, select: { role: true } }).catch(() => null);
  return m?.role === REVIEWER;
}
