import prisma from "./db.js";
import type { AuthPayload } from "../middleware/auth.js";
import { broadcastChange } from "../routes/sse.js";
import { isReviewerOn } from "./logLines.js";

interface LogParams {
  user: AuthPayload;
  tripId: string;
  actionType: string;
  entityType: string;
  entityId: string;
  entityName: string;
  description: string;
  previousState?: unknown;
  newState?: unknown;
  /** No notice over other people's screens (a paper that is its owner's alone); their screens still catch up */
  quiet?: boolean;
}

export async function logChange(params: LogParams) {
  const entry = await prisma.changeLog.create({
    data: {
      tripId: params.tripId,
      userCode: params.user.code,
      userDisplayName: params.user.displayName,
      actionType: params.actionType,
      entityType: params.entityType,
      entityId: params.entityId,
      entityName: params.entityName,
      description: params.description,
      previousState: params.previousState as any,
      newState: params.newState as any,
    },
  });

  // Notify other connected clients via SSE
  // (quiet for a line that isn't everyone's: the notice names who did what on every open screen. A reviewer account's
  // actions are for whoever plans the trip, Batch 162, Dec 9 2026: services/logLines.ts)
  const quiet = params.quiet || (await isReviewerOn(params.tripId, params.user.travelerId));
  broadcastChange(params.tripId, {
    userCode: params.user.code,
    displayName: params.user.displayName,
    description: params.description,
    ...(quiet ? { quiet: true } : {}),
  });

  return entry;
}
