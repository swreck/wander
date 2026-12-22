/**
 * Batch 238: the new Home's map on a phone that kept a view from the older Home. Ken's iPhone, Mon Dec 21 2026, 10:19 PM
 * Vietnam: the 180 pt map cut Hanoi's marker and its "start" at the map's top edge, Hanoi to Ho Chi Minh City about
 * 147 pt apart, where a fresh fit draws them about 109 pt apart with Hanoi clear of the edge. His phone had kept the
 * map's view ("wander:map-views") when the older Home drew it 216 to 234 pt tall; the new Home used that zoom in its
 * 180 pt box, and kept it again on every visit.
 * The rule: a kept view is used only in a box of the height it was fitted for. The new Home (its map capped at one
 * height) fits afresh over a view kept at another height, and what it keeps is kept for its cap, so the next visit draws
 * the same view. The older Home (no cap) is as it was.
 * A real browser at 402 by 874 as Ken, on Wander's own pages from frontend/src (Vite), the real Google map, and the walk
 * server over this Mac's local copy of the trip (never production; no paid key). Skipped where those tools are absent.
 * B238_SRC points at an older frontend/src, to see it fail. B238_SHOTS: a folder for pictures of Home's top.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { spawn, execFileSync, type ChildProcess } from "node:child_process";

const SRC = process.env.B238_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const REPO = path.resolve(import.meta.dirname, "../..");
const MAIN = REPO.includes("/.claude/worktrees/") ? REPO.slice(0, REPO.indexOf("/.claude/worktrees/")) : REPO;
const TOOLS = path.join(MAIN, "trip-data/session-tools/december");
const have = fs.existsSync(path.join(TOOLS, "walk-server.mjs")) && fs.existsSync(path.join(TOOLS, "walk-token.mts"))
  && /^VITE_GOOGLE_MAPS_API_KEY=./m.test((() => { try { return fs.readFileSync(path.join(ROOT, ".env"), "utf-8"); } catch { return ""; } })());
const W = 402, H = 874, API = 3011, WEB = 5193, AT = "2026-12-21T22:19:00+07:00";
const SHOTS = process.env.B238_SHOTS;

type Box = { top: number; bottom: number; left: number; right: number };
type Mark = { label: string; dot: Box; name: Box | null };
type Look = { map: Box & { h: number }; marks: Mark[]; views: Record<string, { height: number; zoom: number; center: { lat: number; lng: number } }> };

let server: ChildProcess | null = null, browser: any, token = "", tripId = "";
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-map-238-"));

beforeAll(async () => {
  if (!have) return;
  server = spawn("node", [path.join(TOOLS, "walk-server.mjs"), path.join(REPO, "backend"), "--port", String(API), "--origin", `http://localhost:${WEB}`, "--db", "wander_firstscreen", "--at", AT],
    { cwd: REPO, detached: true, stdio: "ignore" });
  for (let k = 0; k < 90; k++) { try { if ((await fetch(`http://localhost:${API}/api/health`)).status > 0) break; } catch { /* not yet */ } await new Promise((r) => setTimeout(r, 1000)); }
  token = execFileSync(path.join(MAIN, "backend/node_modules/.bin/tsx"), [path.join(TOOLS, "walk-token.mts"), "Ken", "90d"], { encoding: "utf-8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  tripId = JSON.parse(fs.readFileSync(path.join(TOOLS, "screen-words.mjs"), "utf-8").match(/const TRIPS = (\{[^}]+\})/)![1].replace(/(\w+):/g, '"$1":')).december;
  await fetch(`http://localhost:${API}/api/trips/${tripId}/activate`, { method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, body: "{}" });
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
}, 180_000);

afterAll(async () => {
  await closeChrome(browser);
  if (server?.pid) { try { process.kill(-server.pid, "SIGTERM"); } catch { /* gone */ } }
  fs.rmSync(CACHE, { recursive: true, force: true });
});

/** Wander's pages from frontend/src, the start-simple switch at `simple`, the API through to the walk server */
async function app(simple: string) {
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  process.env.VITE_START_SIMPLE = simple;
  const vite = await createServer({ configFile: false, root: ROOT, cacheDir: path.join(CACHE, simple || "off"), logLevel: "silent", plugins: [react(), tailwind()],
    server: { host: "localhost", port: WEB, strictPort: true, hmr: false, proxy: { "/api": `http://localhost:${API}` } } });
  await vite.listen();
  return vite;
}

/** A phone at 402 by 874 as Ken at 10:19 PM in Hanoi, signed in, with `seed` in its storage before Wander starts */
async function phone(seed: Record<string, string> = {}) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: "Asia/Ho_Chi_Minh", locale: "en-US", serviceWorkers: "block" });
  await context.addInitScript(([t, id, s]: [string, string, Record<string, string>]) => {
    try {
      if (localStorage.getItem("wander_token")) return;
      localStorage.setItem("wander_token", t); localStorage.setItem("wander_user", "Ken"); localStorage.setItem("wander:last-trip-id", id); localStorage.setItem("wander:signed-in-with", "passkey");
      for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v);
    } catch { /* storage refused */ }
  }, [token, tripId, seed]);
  // (Scout and the forecast are not asked: nothing paid, and a page that is the same on every walk)
  await context.route("**/api/chat**", (r: any) => r.abort());
  await context.route("**/api/weather/**", (r: any) => r.abort());
  const page = await context.newPage();
  await page.clock.install({ time: new Date(AT) });
  return { context, page };
}

/** Home's map: its box, and each marker's dot and name, once the map has settled */
async function look(page: any): Promise<Look> {
  await page.waitForFunction(() => document.querySelectorAll("[data-home-map] button[aria-label*=', stop ']").length > 0, null, { timeout: 90_000 });
  // (settled: the markers where they were a second and a half ago, at most 20 s)
  let last = "";
  for (let k = 0; k < 14; k++) {
    await page.waitForTimeout(1500);
    const now = await page.evaluate(() => [...document.querySelectorAll("[data-home-map] button[aria-label*=', stop '] span.rounded-full")].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.top)},${Math.round(r.left)}`; }).join(" "));
    if (k > 0 && now === last) break;
    last = now;
  }
  return page.evaluate(() => {
    const m = document.querySelector("[data-home-map]")!;
    const box = (r: DOMRect) => ({ top: r.top, bottom: r.bottom, left: r.left, right: r.right });
    const r = m.getBoundingClientRect();
    const marks = [...m.querySelectorAll("button[aria-label*=', stop ']")].map((b) => {
      const dot = b.querySelector("span.rounded-full")!.getBoundingClientRect(), name = b.querySelector("span[aria-hidden].absolute")?.getBoundingClientRect();
      return { label: b.getAttribute("aria-label")!.split(",")[0], dot: box(dot), name: name ? box(name) : null };
    });
    let views = {};
    try { views = JSON.parse(localStorage.getItem("wander:map-views") || "{}"); } catch { /* none */ }
    return { map: { ...box(r), h: r.height }, marks, views };
  });
}
const inside = (b: Box | null, m: Box) => !!b && b.top >= m.top - 0.5 && b.bottom <= m.bottom + 0.5 && b.left >= m.left - 0.5 && b.right <= m.right + 0.5;
/** The older Home's view as it kept it: 234 pt tall, zoomed in by as much as 234 is to 180, the same middle */
const asTheOlderHomeKept = (v: { zoom: number; center: { lat: number; lng: number } }) => ({ height: 234, zoom: v.zoom + Math.log2(234 / 180), center: v.center });

describe.skipIf(!have)("Batch 238: the new Home's map on a phone that kept the older Home's view", () => {
  let olderKey = "", fresh: Look, seeded: Record<string, string> = {};
  it("the older Home keeps its view under its own key (empty storage)", async () => {
    const vite = await app("");
    try {
      const { context, page } = await phone();
      await page.goto(`http://localhost:${WEB}/`, { waitUntil: "load" });
      const o = await look(page);
      olderKey = Object.keys(o.views)[0];
      expect(olderKey).toBeTruthy();
      await context.close();
    } finally { await vite.close(); }
  }, 240_000);

  it("Ken at 402 pt with the older Home's view kept: every Vietnam and Cambodia stop and its name inside the map, Hanoi's too; the same after leaving Home and coming back", async () => {
    const vite = await app("Ken");
    try {
      // (empty storage: the fresh fit, as production draws it; its stops inside the box are the trip's opening part)
      const a = await phone();
      await a.page.goto(`http://localhost:${WEB}/`, { waitUntil: "load" });
      fresh = await look(a.page);
      await a.context.close();
      const ours = fresh.marks.filter((k) => inside(k.dot, fresh.map) && inside(k.name, fresh.map)).map((k) => k.label);
      expect(ours).toContain("Hanoi");
      expect(ours.length).toBeGreaterThanOrEqual(4);
      expect(fresh.map.h).toBe(180);
      // (what the new Home kept, made into the older Home's view, under the older Home's key and every key it kept)
      const v = Object.values(fresh.views)[0];
      const views = Object.fromEntries([olderKey, ...Object.keys(fresh.views)].map((k) => [k, asTheOlderHomeKept(v)]));
      seeded = { "wander:map-views": JSON.stringify(views) };
      const b = await phone(seeded);
      await b.page.goto(`http://localhost:${WEB}/`, { waitUntil: "load" });
      const s = await look(b.page);
      if (SHOTS) await b.page.screenshot({ path: path.join(SHOTS, "home-top-402-seeded.png"), clip: { x: 0, y: 0, width: W, height: 300 } });
      expect(s.map.h).toBe(180);
      for (const label of ours) {
        const k = s.marks.find((x) => x.label === label)!;
        expect({ label, dot: inside(k?.dot ?? null, s.map), name: inside(k?.name ?? null, s.map) }).toEqual({ label, dot: true, name: true });
      }
      // (leave Home for Today and come back: the same view, no refit, no jump)
      await b.page.locator("nav.wander-bar").getByText("Today", { exact: true }).click();
      await b.page.waitForTimeout(1500);
      await b.page.locator("nav.wander-bar").getByText("Home", { exact: true }).click();
      // (a moment after the markers are drawn, and again once settled: no refit, no jump)
      await b.page.waitForFunction(() => document.querySelectorAll("[data-home-map] button[aria-label*=', stop ']").length > 0, null, { timeout: 30_000 });
      await b.page.waitForTimeout(400);
      const early: Record<string, Box> = await b.page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-home-map] button[aria-label*=', stop ']")]
        .map((x) => { const r = x.querySelector("span.rounded-full")!.getBoundingClientRect(); return [x.getAttribute("aria-label")!.split(",")[0], { top: r.top, bottom: r.bottom, left: r.left, right: r.right }]; })));
      const again = await look(b.page);
      for (const label of ours) {
        const k1 = s.marks.find((x) => x.label === label)!.dot;
        for (const [when, k2] of [["at once", early[label]], ["settled", again.marks.find((x) => x.label === label)!.dot]] as const) {
          const moved = Math.max(Math.abs(k1.top - k2.top), Math.abs(k1.left - k2.left));
          expect({ label, when, within1pt: moved <= 1, moved: Math.round(moved * 10) / 10 }).toMatchObject({ label, when, within1pt: true });
        }
      }
      await b.context.close();
    } finally { await vite.close(); }
  }, 300_000);

  it("the older Home with the same storage is as it was: drawn at the height it kept, 234 pt", async () => {
    const vite = await app("");
    try {
      const { context, page } = await phone(seeded);
      await page.goto(`http://localhost:${WEB}/`, { waitUntil: "load" });
      const o = await look(page);
      expect(Math.round(o.map.h)).toBe(234);
      await context.close();
    } finally { await vite.close(); }
  }, 240_000);
});
