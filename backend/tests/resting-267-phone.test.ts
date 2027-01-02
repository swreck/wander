/**
 * Batch 267, a second piece (plan trip-data/december-plan/batch-267-resting.md): a Wander page nobody is looking at
 * sends nothing to the server, and the moment its person is back it is current again with no tap asked of them.
 *
 * Found on Railway's request log: a Wander page left open in Safari on a Mac nobody sat at kept production's database
 * awake 266 of 300 minutes, through its live stream (opened again each time Railway ended it) and the phone keeper's
 * half-hourly timer. Ken: "I am the main user… absolutely it should not stay awake."
 *
 * Drawn for real: the whole of Wander (frontend/index.html, main.tsx, App) by Vite from frontend/src, in Chrome with
 * touch at 402 pt, signed in as a made-up traveler on a made-up trip, talking to Wander's own server on this suite's
 * database copy. The page's clock is Playwright's fake one, so 90 minutes pass in moments. Every request that leaves the
 * page is counted. The service worker is a stand-in whose update asks for /sw.js, so the half-hourly and one-minute
 * update checks are counted too. "Hidden" is the page's own visibilityState and its visibilitychange event.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import { seedExam, ZONE, type Seeded } from "./fixtures/summary-exam.js";
import { PrismaClient } from "@prisma/client";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

process.env.JWT_SECRET = "test-secret-resting-267-phone";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const ROOT = new URL("../../frontend", import.meta.url).pathname;
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-b267r-"));
const TAG = `b267r-${Date.now()}`;
let api: http.Server, server: any, browser: any, base = "";
let ken: { id: string; name: string; tok: string }, ex: Seeded;
let context: any, page: any;
const sent: string[] = [];
const errors: string[] = [];
const MIN = 60_000;

const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** The page's streams: how many it has made, and how many are not closed */
const streams = () => page.evaluate(() => ({ made: (window as any).__es.length, open: (window as any).__es.filter((e: EventSource) => e.readyState !== 2).length }));
const changed = () => page.evaluate(() => (window as any).__changed as number);
const seen = (v: boolean) => page.evaluate((shown: boolean) => {
  Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (shown ? "visible" : "hidden") });
  Object.defineProperty(document, "hidden", { configurable: true, get: () => !shown });
  document.dispatchEvent(new Event("visibilitychange"));
}, v);
/** Time passes on the page's clock, then a real moment for any request it started to be seen */
const pass = async (ms: number) => { await page.clock.runFor(ms); await pause(400); };
const since = (mark: number) => sent.slice(mark);
const keeperRan = (list: string[]) => list.some((u) => /\/api\/papers\/trip\/[^/?]+\?phone=1/.test(u));

beforeAll(async () => {
  api = http.createServer(app);
  await new Promise<void>((r) => api.listen(0, "127.0.0.1", () => r()));
  const apiPort = (api.address() as any).port;
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind()],
    server: { host: "127.0.0.1", port: 5268, strictPort: false, hmr: false, proxy: { "/api": { target: `http://127.0.0.1:${apiPort}` } } } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-Ken` } });
  ken = { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.name });

  context = await browser.newContext({ viewport: { width: 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: ZONE });
  await context.addInitScript((a: { tok: string; name: string; id: string; trip: string }) => {
    localStorage.setItem("wander_token", a.tok);
    localStorage.setItem("wander_user", a.name);
    localStorage.setItem("wander_me", JSON.stringify({ code: a.name, displayName: a.name, travelerId: a.id }));
    localStorage.setItem("wander:last-trip-id", a.trip);
    // (every stream the page makes, to see it open and close)
    const ES = window.EventSource;
    (window as any).__es = [];
    (window as any).EventSource = class extends ES { constructor(u: string | URL, o?: EventSourceInit) { super(u, o); (window as any).__es.push(this); } };
    (window as any).__changed = 0;
    window.addEventListener("wander:data-changed", () => { (window as any).__changed++; });
    // (a stand-in service worker: its update asks for /sw.js, as the real one's does)
    const reg = { update: () => fetch("/sw.js").catch(() => null), addEventListener: () => {}, removeEventListener: () => {}, waiting: null, installing: null };
    const sw = { register: () => Promise.resolve(reg), ready: Promise.resolve(reg), controller: null, addEventListener: () => {}, removeEventListener: () => {} };
    Object.defineProperty(navigator, "serviceWorker", { configurable: true, get: () => sw });
  }, { tok: ken.tok, name: ken.name, id: ken.id, trip: ex.tripId });
  page = await context.newPage();
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  page.on("request", (r: any) => { const u = r.url(); if (/^https?:/.test(u)) sent.push(u.replace(base, "")); });
  await page.clock.install({ time: Date.now() });
}, 300_000);

afterAll(async () => {
  await context?.close().catch(() => null);
  await closeChrome(browser);
  await server?.close();
  await new Promise((r) => api?.close(() => r(null)));
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: ken?.id } });
  await prisma.$disconnect();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

describe("a Wander page nobody is looking at stops asking the server", () => {
  it("visible and touched: the stream is open and the keeper runs, as today", async () => {
    const opened = page.waitForRequest((r: any) => r.url().includes("/api/sse/trip/"), { timeout: 60_000 });
    await page.goto(`${base}/`);
    await opened;
    await pass(4_000);
    await pause(1_500);
    expect(keeperRan(sent)).toBe(true);
    expect((await streams()).open).toBe(1);
    // (35 minutes, touched every 10: the keeper's half-hourly run comes round again)
    const mark = sent.length;
    for (let i = 0; i < 4; i++) { await page.keyboard.press("Shift"); await pass(9 * MIN); }
    await pause(1_500);
    expect(keeperRan(since(mark))).toBe(true);
    expect((await streams()).open).toBe(1);
  }, 180_000);

  it("hidden 2 minutes: the stream is closed, and over the next 90 minutes not one request leaves the page", async () => {
    await seen(false);
    await pass(119_000);
    expect((await streams()).open).toBe(1);
    await pass(1_000);
    expect((await streams()).open).toBe(0);
    const mark = sent.length;
    await pass(90 * MIN);
    await pause(1_000);
    expect(since(mark)).toEqual([]);
  }, 180_000);

  it("visible again: the stream opens within a second and one wander:data-changed goes out", async () => {
    const c0 = await changed();
    const made0 = (await streams()).made;
    const opened = page.waitForRequest((r: any) => r.url().includes("/api/sse/trip/"), { timeout: 10_000 });
    await seen(true);
    await page.clock.runFor(1_000);
    await opened;
    await pause(1_000);
    const s = await streams();
    expect(s.made).toBe(made0 + 1);
    expect(s.open).toBe(1);
    expect((await changed()) - c0).toBe(1);
  }, 60_000);

  it("visible and untouched for 60 minutes: the same silence; one tap ends it", async () => {
    await pass(59 * MIN);
    expect((await streams()).open).toBe(1);
    await pass(MIN + 30_000);
    expect((await streams()).open).toBe(0);
    const mark = sent.length;
    await pass(90 * MIN);
    await pause(1_000);
    expect(since(mark)).toEqual([]);
    const where = page.url();
    const opened = page.waitForRequest((r: any) => r.url().includes("/api/sse/trip/"), { timeout: 10_000 });
    await page.touchscreen.tap(201, 2);
    await page.clock.runFor(1_000);
    await opened;
    await pause(500);
    expect((await streams()).open).toBe(1);
    expect(page.url()).toBe(where);
  }, 240_000);

  it("hidden for 90 seconds and back: the stream never closed", async () => {
    const before = await streams();
    await seen(false);
    await pass(90_000);
    await seen(true);
    await pass(1_000);
    const after = await streams();
    expect(after).toEqual(before);
    expect(after.open).toBe(1);
  }, 60_000);

  for (const [what, at] of [["Notes", "/notes"], ["a day of the trip", "/day/2026-12-17"]] as const) {
    it(`on ${what}: hidden 2 minutes, then 90 minutes with not one request; shown again, the stream is back`, async () => {
      const opened = page.waitForRequest((r: any) => r.url().includes("/api/sse/trip/"), { timeout: 60_000 });
      await page.goto(`${base}${at}`);
      await opened;
      await pass(5_000);
      await seen(false);
      await pass(2 * MIN);
      expect((await streams()).open).toBe(0);
      const mark = sent.length;
      await pass(90 * MIN);
      await pause(1_000);
      expect(since(mark)).toEqual([]);
      const back = page.waitForRequest((r: any) => r.url().includes("/api/sse/trip/"), { timeout: 10_000 });
      await seen(true);
      await page.clock.runFor(1_000);
      await back;
      await pause(500);
      expect((await streams()).open).toBe(1);
    }, 240_000);
  }

  it("no error on the page through all of it", () => {
    expect(errors).toEqual([]);
  });
});
