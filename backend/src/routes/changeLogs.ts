import { Router } from "express";
import prisma from "../services/db.js";
import { requireAuth, type AuthRequest } from "../middleware/auth.js";
import { tripMemberParam } from "../middleware/role.js";
import { logLinesNotFor, withoutPaperStates } from "../services/logLines.js";

const router = Router();
router.use(requireAuth);
// A route naming a trip is for that trip's own people (Sep 30 2026)
router.param("tripId", tripMemberParam);
router.get("/trip/:tripId", async (req: AuthRequest, res) => {
  const { limit = "50", offset = "0", search } = req.query;

  // (a reviewer account's lines, and a line about a paper that is its owner's alone, are not everyone's: services/logLines.ts)
  const where: any = { tripId: req.params.tripId as string, ...(await logLinesNotFor(req.params.tripId as string, req.user)) };

  if (search && typeof search === "string") {
    where.OR = [
      { description: { contains: search, mode: "insensitive" } },
      { entityName: { contains: search, mode: "insensitive" } },
      { userDisplayName: { contains: search, mode: "insensitive" } },
      { actionType: { contains: search, mode: "insensitive" } },
    ];
  }

  const [logs, total] = await Promise.all([
    prisma.changeLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: parseInt(limit as string),
      skip: parseInt(offset as string),
    }),
    prisma.changeLog.count({ where }),
  ]);

  res.json({ logs: logs.map(withoutPaperStates), total });
});

export default router;
