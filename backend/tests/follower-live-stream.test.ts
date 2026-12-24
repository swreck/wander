/**
 * Batch 222 (Dec 2026): what the trip's live stream (routes/sse.ts) sends an open screen about a change.
 * Someone following from home "is sent no notice" (services/follower.ts) and follows only the planners (Ken, Dec 18
 * 2026: "they're only following [Larisa and] me, not the others"). Since Batch 220 their open screen was still sent
 * the name of whoever changed anything and the words for it. Now it is told only to ask again: no name, no code, no
 * words, and no notice over the screen. A traveler's screen is sent what it always was.
 * Invented names, nothing real.
 */
import { describe, it, expect } from "vitest";

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret-follower-live-stream";
const sse: any = await import("../src/routes/sse.js");

const change = { userCode: "QuinnCode", displayName: "Quinn", description: "added a note to Monday" };

describe("the live stream's news of a change", () => {
  it("tells a follower's open screen only to ask again", () => {
    const sent = sse.changeNewsFor({ follower: true }, change, 1234);
    expect(sent).toEqual({ type: "change", quiet: true, timestamp: 1234 });
    expect(JSON.stringify(sent)).not.toMatch(/Quinn|note|Monday/);
  });

  it("tells a traveler's open screen who and what, as before", () => {
    expect(sse.changeNewsFor({ follower: false }, change, 1234)).toEqual({ type: "change", userCode: "QuinnCode", displayName: "Quinn", description: "added a note to Monday", timestamp: 1234 });
    expect(sse.changeNewsFor({ follower: false }, { ...change, quiet: true }, 1234).quiet).toBe(true);
  });
});
