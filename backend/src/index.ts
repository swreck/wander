import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { makeApiLimiter, makeChatLimiter, makeLoginLimiter, makeJoinPageLimiter, makePictureLimiter } from "./lib/rateLimits.js";
import path from "path";
import { fileURLToPath } from "url";
import authRoutes from "./routes/auth.js";
import { seedTravelers } from "./services/seedTravelers.js";
import tripRoutes from "./routes/trips.js";
import cityRoutes from "./routes/cities.js";
import dayRoutes from "./routes/days.js";
import routeSegmentRoutes from "./routes/routeSegments.js";
import experienceRoutes from "./routes/experiences.js";
import accommodationRoutes from "./routes/accommodations.js";
import reservationRoutes from "./routes/reservations.js";
import changeLogRoutes from "./routes/changeLogs.js";
import importRoutes from "./routes/import.js";
import geocodingRoutes from "./routes/geocoding.js";
import captureRoutes from "./routes/capture.js";
import travelTimeRoutes from "./routes/travelTime.js";
import observationRoutes from "./routes/observations.js";
import chatRoutes from "./routes/chat.js";
import travelerDocumentRoutes from "./routes/travelerDocuments.js";
import culturalNotesRoutes from "./routes/culturalNotes.js";

import trainScheduleRoutes from "./routes/trainSchedules.js";
import transitStatusRoutes from "./routes/transitStatus.js";
import interestRoutes from "./routes/interests.js";
import phraseRoutes from "./routes/phrases.js";
import decisionRoutes from "./routes/decisions.js";
import learningRoutes from "./routes/learnings.js";
import approvalRoutes from "./routes/approvals.js";
import restoreRoutes from "./routes/restore.js";
import personalItemRoutes from "./routes/personalItems.js";
import reactionRoutes from "./routes/reactions.js";
import experienceNoteRoutes from "./routes/experienceNotes.js";
import scoutRoutes from "./routes/scout.js";
import activityFeedRoutes from "./routes/activityFeed.js";
import reflectionRoutes from "./routes/reflections.js";
import sseRoutes from "./routes/sse.js";
import travelAdvisoryRoutes from "./routes/travelAdvisory.js";
import dedupRoutes from "./routes/dedup.js";
import vaultRoutes from "./routes/vault.js";
import sheetsSyncRoutes from "./routes/sheetsSync.js";
import sourceRoutes from "./routes/sources.js";
import { startSourceRefresher } from "./services/sources/refresh.js";
import guideRoutes from "./routes/guide.js";
import peopleRoutes from "./routes/people.js";
import dayChoiceRoutes from "./routes/dayChoices.js";
import actionMarkRoutes from "./routes/actionMarks.js";
import maybeRoutes from "./routes/maybes.js";
import { followerGate } from "./services/follower.js";
import { bodyTripGuard } from "./middleware/tripGuard.js";
import tripNoteRoutes from "./routes/tripNotes.js";
import tripSummaryRoutes from "./routes/tripSummaries.js";
import alertRoutes from "./routes/alerts.js";
import tellKenRoutes from "./routes/tellKen.js";
import wanderIdeaRoutes from "./routes/wanderIdeas.js";
import expenseRoutes from "./routes/expenses.js";
import tripPhotoRoutes from "./routes/tripPhotos.js";
import placePhotoRoutes from "./routes/placePhotos.js";
import cityPhotoRoutes from "./routes/cityPhoto.js";
import phoneReportRoutes from "./routes/phoneReports.js";
import pushRoutes from "./routes/push.js";
import paperRoutes from "./routes/papers.js";
import eggRoutes from "./routes/eggs.js";
import sampleRoutes from "./routes/samples.js";
import weatherRoutes from "./routes/weather.js";
import rateRoutes from "./routes/rates.js";
import { startMyMapReader } from "./services/guide/googleMyMap.js";
import { startHelloWarmer } from "./services/scoutHello.js";
import { noteActivity } from "./services/activity.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// ── Security ──────────────────────────────────────────────────
app.use(helmet({
  contentSecurityPolicy: false, // CSP would block Google Maps — rely on other headers
}));
app.use(cors({
  origin: process.env.NODE_ENV === "production"
    ? ["https://wander.up.railway.app"]
    : true, // Allow all origins in dev
  credentials: true,
}));

// Trust Railway's proxy so rate-limiter reads real client IP from X-Forwarded-For
app.set("trust proxy", 1);

// Rate limiting — strict on login, moderate on API, tight on AI chat
// Disabled during tests (all requests come from 127.0.0.1)
if (!process.env.VITEST) {
  // (the limits, and why each is what it is, are in lib/rateLimits.ts; Nov 29 2026)
  const loginLimiter = makeLoginLimiter();
  app.use("/api/auth/login", loginLimiter);
  app.use("/api/auth/join", loginLimiter);
  app.use("/api/auth/join", makeJoinPageLimiter());
  app.use("/api/chat", makeChatLimiter());
  app.use("/api", makePictureLimiter());
  app.use("/api", makeApiLimiter());
}

// (Scout takes files dragged in or pasted — a few PDFs and pictures with one question; services/attachments.ts)
app.use("/api/chat", express.json({ limit: "25mb" }));
// (a phone's report is a few numbers — never read more; verify9 sent 9 MB and it was read)
app.use("/api/phone-reports", express.json({ limit: "2kb" }));
// (a paper: a photo or a PDF up to 10 MB, sent as text — Oct 12)
app.use("/api/papers", express.json({ limit: "15mb" }));
// (an idea for Wander: up to six screenshots, each shrunk on the phone — Oct 15)
app.use("/api/wander-ideas", express.json({ limit: "20mb" }));
// (one photo at a time: ~1800 px and a small copy, as base64)
app.use("/api/trip-photos", express.json({ limit: "8mb" }));
app.use(express.json({ limit: "10mb" })); // Reduced from 50mb
// (when anyone last used Wander — background readers rest while nobody is, and the database sleeps; services/activity.ts)
app.use("/api", (_req, _res, next) => { noteActivity(); next(); });

// API routes
// Someone following a trip from home changes nothing on it and is never sent its papers, bookings or money (Batch 220)
app.use("/api", followerGate);
app.use("/api/auth", authRoutes);

// The Home Screen icon for someone opening their invite: the same web app manifest, but it starts
// at their invite link, so the icon opens Wander signed in as them (a Home Screen app on an iPhone
// keeps its own storage, separate from Safari). Only /join/<code> starts are allowed.
app.get("/api/manifest.json", (req, res) => {
  const start = typeof req.query.start === "string" && /^\/join\/[A-Za-z0-9_-]{8,64}$/.test(req.query.start) ? req.query.start : "/";
  res.type("application/manifest+json").set("Cache-Control", "no-store").json({
    name: "Wander", short_name: "Wander", description: "Our trip, from Larisa's Guide",
    start_url: start, scope: "/", display: "standalone",
    background_color: "#faf8f5", theme_color: "#514636",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  });
});
// A sample is never acted on (S2c, Nov 17 2026): a write that names one by its id (a path segment, or a string under `id` or a
// key ending in Id / Ids, in the body to depth 4) is refused before any route sees it. A note whose TEXT begins "sample: " is
// not an id: only those keys are read, and an id is "sample:" followed by the row's own id.
const SAMPLE_ID = /^sample:/;
const namesSample = (v: unknown, key: string, depth: number): boolean => {
  if (typeof v === "string") return (key === "id" || /Ids?$/.test(key)) && SAMPLE_ID.test(v);
  if (!v || typeof v !== "object") return false;
  if (Array.isArray(v)) return v.some((x) => namesSample(x, key, depth));          // (a list is the same level as the key that holds it)
  return depth < 4 && Object.entries(v).some(([k, x]) => namesSample(x, k, depth + 1));
};
app.use("/api", (req, res, next) => {
  if (req.method === "GET") { next(); return; }
  const segments = req.originalUrl.split("?")[0].split("/").map((s) => { try { return decodeURIComponent(s); } catch { return s; } });
  if (segments.some((s) => SAMPLE_ID.test(s)) || namesSample(req.body, "", 0)) { res.status(404).json({ error: "A sample. Nothing is planned here yet." }); return; }
  next();
});
// Everything below: a trip, city, day, experience or decision named in a request is the caller's own (Oct 1 2026)
app.use("/api", bodyTripGuard);
app.use("/api/trips", tripRoutes);
app.use("/api/cities", cityRoutes);
app.use("/api/days", dayRoutes);
app.use("/api/route-segments", routeSegmentRoutes);
app.use("/api/experiences", experienceRoutes);
app.use("/api/accommodations", accommodationRoutes);
app.use("/api/reservations", reservationRoutes);
app.use("/api/change-logs", changeLogRoutes);
app.use("/api/import", importRoutes);
app.use("/api/geocoding", geocodingRoutes);
app.use("/api/capture", captureRoutes);
app.use("/api/travel-time", travelTimeRoutes);
app.use("/api/observations", observationRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/traveler-documents", travelerDocumentRoutes);
app.use("/api/cultural-notes", culturalNotesRoutes);

app.use("/api/train-schedules", trainScheduleRoutes);
app.use("/api/transit-status", transitStatusRoutes);
app.use("/api/interests", interestRoutes);
app.use("/api/phrases", phraseRoutes);
app.use("/api/decisions", decisionRoutes);
app.use("/api/learnings", learningRoutes);
app.use("/api/approvals", approvalRoutes);
app.use("/api/restore", restoreRoutes);
app.use("/api/personal-items", personalItemRoutes);
app.use("/api/reactions", reactionRoutes);
app.use("/api/experience-notes", experienceNoteRoutes);
app.use("/api/scout", scoutRoutes);
app.use("/api/activity-feed", activityFeedRoutes);
app.use("/api/reflections", reflectionRoutes);
app.use("/api/sse", sseRoutes);
app.use("/api/travel-advisory", travelAdvisoryRoutes);
app.use("/api/dedup", dedupRoutes);
app.use("/api/vault", vaultRoutes);
app.use("/api/sheets-sync", sheetsSyncRoutes);
app.use("/api/guide", guideRoutes);
app.use("/api/people", peopleRoutes);
app.use("/api/day-choices", dayChoiceRoutes);
app.use("/api/action-marks", actionMarkRoutes);
app.use("/api/maybes", maybeRoutes);
app.use("/api/trip-notes", tripNoteRoutes);
app.use("/api/trip-summaries", tripSummaryRoutes);
app.use("/api/alerts", alertRoutes);
app.use("/api/tell-ken", tellKenRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/trip-photos", tripPhotoRoutes);
app.use("/api/wander-ideas", wanderIdeaRoutes);
app.use("/api/place-photos", placePhotoRoutes);
app.use("/api/city-photo", cityPhotoRoutes);
app.use("/api/phone-reports", phoneReportRoutes);
app.use("/api/push", pushRoutes);
app.use("/api/papers", paperRoutes);
app.use("/api/eggs", eggRoutes);
app.use("/api/samples", sampleRoutes);
app.use("/api/weather", weatherRoutes);
app.use("/api/rates", rateRoutes);
app.use("/api/sources", sourceRoutes);

// Global error handler for API routes — returns JSON instead of HTML stack traces
app.use("/api", (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error("[api error]", err?.message || err);
  const status = err?.status || err?.statusCode || 500;
  // Don't leak internal error details in production
  const message = process.env.NODE_ENV === "production" && status >= 500
    ? "Something went wrong on our end"
    : (err?.message || "Internal server error");
  res.status(status).json({ error: message });
});

// Serve frontend static files in production
const publicPath = path.join(__dirname, "..", "public");
// Hashed assets can be cached forever; index.html must always be fresh
app.use("/assets", express.static(path.join(publicPath, "assets"), { maxAge: "1y", immutable: true }));
app.use(express.static(publicPath, { maxAge: 0 }));
app.get("/{*splat}", (_req, res) => {
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  res.sendFile(path.join(publicPath, "index.html"));
});

export { app };

app.listen(PORT, async () => {
  console.log(`Wander API running on port ${PORT}`);
  try { await seedTravelers(); } catch (e: any) { console.error("[seed] Error:", e.message); }
  // Other sources (Ken's rail sheet): read again every few minutes, read-only
  startSourceRefresher();
  // Larisa's Google map: read again every few hours, read-only (googleMyMap.ts)
  startMyMapReader();
  // Scout's offers made from the forecast: their words ready before anyone opens Scout (scoutHello.ts)
  startHelloWarmer();
  // The storm watch for each traveler, made ahead every few minutes (stormWatch.ts)
  import("./services/stormWatch.js").then((m) => m.startWatchWarmer()).catch(() => {});
  // Scout's evening question on the lock screen at 9 PM, for the phones that allowed it (eveningNudge.ts)
  import("./services/eveningNudge.js").then((m) => m.startEveningNudge()).catch(() => {});
  // A to-do's reminder on the lock screen at the time it names (todoReminders.ts; Ken, Dec 11 2026)
  import("./services/todoReminders.js").then((m) => m.startTodoReminders()).catch(() => {});
});
