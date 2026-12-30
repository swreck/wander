/**
 * Vitest Setup File (runs inside each worker process)
 *
 * Reads the Neon branch URL written by globalSetup and
 * overrides DATABASE_URL before any test code imports Prisma.
 * Also verifies connectivity from this worker process.
 */

import { readFileSync, existsSync } from "fs";
import { join } from "path";
import { Client } from "pg";

const BRANCH_URL_FILE = join(import.meta.dirname, ".neon-branch-url");

// (never a real phone's buzz from a test: the test database is a copy of production, Ken's phone address included —
// empty keys, which dotenv won't fill in; Oct 23)
process.env.VAPID_PUBLIC_KEY = "";
process.env.VAPID_PRIVATE_KEY = "";
// (the free run, by default: no model or Maps key reaches a test, so a run never charges Ken's bills — Dec 13 2026,
// the suite started in backend/, as rules/deploy-and-tests.md says, had loaded the production model key and called
// Sonnet about 12 times. The tests that need a real answer skip with their reason; WANDER_PAID_TESTS=1 runs them,
// only on Ken's yes, CLAUDE.md §9)
if (process.env.WANDER_PAID_TESTS !== "1") {
  process.env.ANTHROPIC_API_KEY = "";
  process.env.GOOGLE_MAPS_API_KEY = "";
}

if (existsSync(BRANCH_URL_FILE)) {
  const branchUrl = readFileSync(BRANCH_URL_FILE, "utf-8").trim();
  if (branchUrl) {
    process.env.DATABASE_URL = branchUrl;

    // Verify connectivity with retries — Neon endpoints can be slow to accept connections
    // from new processes, even after verification from the parent process.
    for (let attempt = 0; attempt < 10; attempt++) {
      try {
        // (the local test database has no SSL — tests/local-db.ts)
        const client = new Client({ connectionString: branchUrl, ssl: /sslmode=require/.test(branchUrl) ? { rejectUnauthorized: false } : false });
        await client.connect();
        await client.query("SELECT 1");
        // (Batch 260: every summary writing now asks the day's allowance of model calls (usage.ts, ai.summary, 240 a
        // day) once more, for the order of its sentences. The canned writer is counted too, and the test copy keeps a
        // day's count from run to run, so a second run in one day could reach the ceiling and fail for that alone. Each
        // file starts with today's count of it cleared, on the test copy only; a test of the ceiling sets CEILINGS itself)
        await client.query("DELETE FROM service_usage WHERE kind = 'ai.summary'").catch(() => undefined);
        await client.end();
        break;
      } catch {
        if (attempt < 9) {
          await new Promise(r => setTimeout(r, 2000));
        }
      }
    }
  }
}
