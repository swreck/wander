import { Router } from "express";
import { verifyToken, type AuthRequest } from "../middleware/auth.js";
import prisma from "../services/db.js";
import { isFollower } from "../services/follower.js";
import type { Response } from "express";

const router = Router();

interface SSEClient {
  res: Response;
  userCode: string;
  clientId: string;
  /** Someone following from home (services/follower.ts): told only to ask again, never who did what */
  follower: boolean;
}

type ChangeNews = { userCode: string; displayName: string; description: string; quiet?: boolean };

/**
 * What one open screen is sent about a change. Someone following from home "is sent no notice" and follows only the
 * planners (Ken, Dec 18 2026: "they're only following [Larisa and] me, not the others"), so their screen is told only
 * to ask again: no name, no code, no words, nothing shown over the screen (Batch 222; since Batch 220 it had been sent
 * every change's name and words).
 */
export function changeNewsFor(client: { follower: boolean }, data: ChangeNews, now: number = Date.now()) {
  if (client.follower) return { type: "change", quiet: true, timestamp: now };
  return {
    type: "change",
    userCode: data.userCode,
    displayName: data.displayName,
    description: data.description,
    // (quiet: open screens catch up, with no notice over them — a photo shared or taken back, Oct 15 2026)
    ...(data.quiet ? { quiet: true } : {}),
    timestamp: now,
  };
}

// In-memory connection registry: tripId → set of connected clients
const connections = new Map<string, Set<SSEClient>>();

// SSE endpoint — uses query param token since EventSource doesn't support headers
router.get("/trip/:tripId", async (req: AuthRequest, res) => {
  const token = req.query.token as string;
  if (!token) { res.status(401).json({ error: "Token required" }); return; }
  try {
    req.user = verifyToken(token);
  } catch {
    res.status(401).json({ error: "Invalid token" }); return;
  }

  const tripId = req.params.tripId as string;
  const userCode = req.user!.code;

  // Verify trip membership
  const member = await prisma.tripMember.findFirst({
    where: { tripId, travelerId: req.user!.travelerId },
  });
  if (!member) { res.status(403).json({ error: "Not a trip member" }); return; }
  const clientId = (req.query.clientId as string) || Math.random().toString(36).slice(2);

  // Set up SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no"); // Disable nginx buffering
  res.flushHeaders();

  const client: SSEClient = { res, userCode, clientId, follower: isFollower(member) };

  if (!connections.has(tripId)) {
    connections.set(tripId, new Set());
  }
  connections.get(tripId)!.add(client);

  // Send initial connection event
  res.write(`data: ${JSON.stringify({ type: "connected", clientId })}\n\n`);

  // Heartbeat every 30s to keep Railway connection alive
  const heartbeat = setInterval(() => {
    res.write(": heartbeat\n\n");
  }, 30000);

  // Clean up on disconnect
  req.on("close", () => {
    clearInterval(heartbeat);
    const clients = connections.get(tripId);
    if (clients) {
      clients.delete(client);
      if (clients.size === 0) connections.delete(tripId);
    }
  });
});

export function broadcastChange(
  tripId: string,
  data: ChangeNews,
) {
  const clients = connections.get(tripId);
  if (!clients || clients.size === 0) return;

  const now = Date.now();
  for (const client of clients) {
    // Don't send to the user who made the change
    if (client.userCode === data.userCode) continue;
    try {
      client.res.write(`data: ${JSON.stringify(changeNewsFor(client, data, now))}\n\n`);
    } catch {
      // Client disconnected — will be cleaned up on 'close'
    }
  }
}

export default router;
