/**
 * services/sharedJob.ts: one slow piece of work shared by everyone asking, answering "writing" instead of holding a
 * phone's request (Ken, Dec 2 2026: "About this place" said to try again while the piece was still being written).
 * No database, no Google or Claude call.
 */
import { describe, it, expect } from "vitest";
import { sharedJobs } from "../src/services/sharedJob.js";

type Piece = { name: string };
const later = <T,>(ms: number, v: T) => new Promise<T>((ok) => setTimeout(() => ok(v), ms));

describe("a slow piece of work, shared", () => {
  it("two people asking while it is written get the one piece, written once", async () => {
    const jobs = sharedJobs<Piece>("couldn't");
    let starts = 0;
    const start = () => { starts++; return later(60, { name: "A hotel" }); };
    const [a, b] = await Promise.all([jobs.ask("p1", start), jobs.ask("p1", start)]);
    expect(starts).toBe(1);
    expect(a).toEqual({ name: "A hotel" });
    expect(b).toEqual({ name: "A hotel" });
    expect(jobs.isRunning("p1")).toBe(false);
  });

  it("a phone that asks to be answered soon is told it is being written, and the next ask gets the piece", async () => {
    const jobs = sharedJobs<Piece>("couldn't");
    let starts = 0;
    const start = () => { starts++; return later(120, { name: "A hotel" }); };
    const first = await jobs.ask("p1", start, { soonMs: 20 });
    expect(first).toEqual({ writing: true });
    expect(jobs.isRunning("p1")).toBe(true);
    const second = await jobs.ask("p1", start, { soonMs: 20 });
    expect(second).toEqual({ writing: true });
    const third = await jobs.ask("p1", start, { soonMs: 500 });
    expect(third).toEqual({ name: "A hotel" });
    expect(starts).toBe(1);
  });

  it("the phone lets go and nobody is listening: the work still finishes, once", async () => {
    const jobs = sharedJobs<Piece>("couldn't");
    let starts = 0, finished = 0;
    const start = async () => { starts++; await later(60, 0); finished++; return { name: "A hotel" }; };
    await jobs.ask("p1", start, { soonMs: 10 });
    await later(120, 0);
    expect(finished).toBe(1);
    expect(jobs.isRunning("p1")).toBe(false);
    expect(starts).toBe(1);
  });

  it("a failure reaches whoever is waiting; a screen asking again by itself does not start it again; Try again does", async () => {
    const jobs = sharedJobs<Piece>("couldn't");
    let starts = 0;
    const fail = async () => { starts++; return { error: "Wander couldn't write this just now. Try again in a minute." }; };
    expect(await jobs.ask("p1", fail, { soonMs: 200 })).toEqual({ error: "Wander couldn't write this just now. Try again in a minute." });
    expect(await jobs.ask("p1", fail, { soonMs: 200 })).toEqual({ error: "Wander couldn't write this just now. Try again in a minute." });
    expect(starts).toBe(1);
    const good = async () => { starts++; return { name: "A hotel" }; };
    expect(await jobs.ask("p1", good, { soonMs: 200, fresh: true })).toEqual({ name: "A hotel" });
    expect(starts).toBe(2);
  });

  it("a remembered failure is forgotten after its time, and after a success", async () => {
    const jobs = sharedJobs<Piece>("couldn't", 30);
    let starts = 0;
    const fail = async () => { starts++; return { error: "no" }; };
    await jobs.ask("p1", fail, { soonMs: 100 });
    await later(50, 0);
    await jobs.ask("p1", fail, { soonMs: 100 });
    expect(starts).toBe(2);
  });

  it("work that throws is said in Wander's words, never left hanging", async () => {
    const jobs = sharedJobs<Piece>("Wander couldn't write this just now. Try again in a minute.");
    const r = await jobs.ask("p1", async () => { throw new Error("socket hang up"); });
    expect(r).toEqual({ error: "Wander couldn't write this just now. Try again in a minute." });
    expect(jobs.isRunning("p1")).toBe(false);
  });

  it("an older Wander (no 'soon') waits for the whole piece and always starts the work, as before", async () => {
    const jobs = sharedJobs<Piece>("couldn't");
    let starts = 0;
    const fail = async () => { starts++; return { error: "no" }; };
    await jobs.ask("p1", fail);
    await jobs.ask("p1", fail);
    expect(starts).toBe(2);
    const slow = () => { starts++; return later(80, { name: "A hotel" }); };
    expect(await jobs.ask("p2", slow)).toEqual({ name: "A hotel" });
  });

  it("two places are two pieces of work", async () => {
    const jobs = sharedJobs<Piece>("couldn't");
    const [a, b] = await Promise.all([jobs.ask("p1", () => later(20, { name: "A" })), jobs.ask("p2", () => later(20, { name: "B" }))]);
    expect([a, b]).toEqual([{ name: "A" }, { name: "B" }]);
  });
});
