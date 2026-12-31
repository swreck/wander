/**
 * Batch 263: the service worker's rule for what Wander's reads it keeps (frontend/src/sw.ts). The keeper's own list of
 * every paper (`/api/papers/trip/<id>?phone=1`) is never kept: a saved list from before a paper was kept would make the
 * keeper drop that paper's copy. Every other rule is as it was. The rule is read out of sw.ts itself and run here.
 */
import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";

const src = readFileSync(new URL("../../frontend/src/sw.ts", import.meta.url), "utf-8");
const never = src.match(/const NEVER_CACHED = (\[[^\]]*\]);/)![1];
const rule = src.match(/registerRoute\(\s*(\(\{ url, request \}\) =>[\s\S]*?),\s*freshOrSaved\(API_CACHE, apiExpiry\)/)![1];
// eslint-disable-next-line @typescript-eslint/no-implied-eval
const kept = new Function("arg", `const NEVER_CACHED = ${never}; return (${rule})(arg);`) as (a: { url: URL; request: { method: string; headers: Headers } }) => boolean;
const read = (path: string, headers: Record<string, string> = {}, method = "GET") =>
  kept({ url: new URL(`https://wander.example${path}`), request: { method, headers: new Headers(headers) } });

describe("what the service worker keeps of Wander's reads", () => {
  it("the keeper's list of every paper is never kept", () => {
    expect(read("/api/papers/trip/t1?phone=1")).toBe(false);
  });
  it("the border's list is never kept, as before", () => {
    expect(read("/api/papers/trip/t1?border=1")).toBe(false);
  });
  it("the lists screens read are kept, as before: Notes' and a day's", () => {
    expect(read("/api/papers/trip/t1")).toBe(true);
    expect(read("/api/papers/trip/t1?date=2027-01-02")).toBe(true);
  });
  it("the reads the keeper warms for the days ahead are kept", () => {
    for (const p of ["/api/guide/day-moments/t1/2027-01-02", "/api/day-choices/t1?date=2027-01-02", "/api/weather/trip/t1/day/2027-01-02",
      "/api/guide/day-summaries/t1", "/api/guide/day-panels/t1", "/api/guide/apple-guides/t1", "/api/guide/pictures/t1", "/api/people/t1",
      "/api/weather/trip/t1/watch", "/api/phrases/trip/t1?every=1"]) expect(read(p), p).toBe(true);
  });
  it("never kept, as before: sign-in, Scout, notes, summaries, photos, alerts, samples, a paper's file, the vault, a stream, a save", () => {
    for (const p of ["/api/auth/me", "/api/chat/history?tripId=t1", "/api/trip-notes/trip/t1", "/api/trip-summaries/trip/t1", "/api/trip-photos/trip/t1",
      "/api/alerts/pending", "/api/samples/t1", "/api/papers/file/p1?t=x", "/api/sse/trip/t1"]) expect(read(p), p).toBe(false);
    expect(read("/api/traveler-documents/trip/t1", { "x-vault-token": "v" })).toBe(false);
    expect(read("/api/days/trip/t1", { accept: "text/event-stream" })).toBe(false);
    expect(read("/api/days/trip/t1", {}, "POST")).toBe(false);
  });
  it("NEVER_CACHED is the list it was", () => {
    expect(JSON.parse(never.replace(/'/g, '"'))).toEqual(["/api/sse", "/api/auth/", "/api/chat", "/api/trip-notes", "/api/trip-summaries", "/api/trip-photos", "/api/alerts", "/api/samples", "/api/papers/file/"]);
  });
});
