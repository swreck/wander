/**
 * Batch 260: a summary at any length, on the phone (plan trip-data/december-plan/batch-260-notes.md, section 4, "Phone
 * test"). Ken, on his iPhone 17 Pro (402 pt), in Hoi An at night: he drags one control toward short and each day folds
 * to its one best sentence and one photo, the day he was reading staying under his thumb; he taps a day's heading and
 * that day opens whole; he pushes to the far end and sees every note as he wrote it; he sends a line a day to a friend.
 *
 * Drawn for real: Wander's own SummaryPage, by Vite from frontend/src with the app's styles, in Chrome with touch, signed
 * in as a made-up traveler, talking to Wander's own server here on this suite's database copy, the writer and its order
 * answering from the canned fixture (SUMMARY_STUB=1: the order is the longest sentence first; nothing is paid). The made-up
 * days of the exam (tests/fixtures/summary-exam.ts), and a made-up sixteen-day trip for the timing bars. Pictures go to
 * trip-data/december-plan/batch-260-pictures/phone-test/. The same checks run on the real app's build on the walk copy:
 * trip-data/session-tools/december/b260-walk.mjs.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import { seedExam, PHOTOS, type Seeded } from "./fixtures/summary-exam.js";
import { PrismaClient } from "@prisma/client";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

process.env.JWT_SECRET = "test-secret-summary-260-phone";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const W = await import("../src/services/tripSummaries/write.js");
const prisma = new PrismaClient() as any;

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const PICS = new URL("../../trip-data/december-plan/batch-260-pictures/phone-test", import.meta.url).pathname;
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-b260-"));
const TAG = `b260p-${Date.now()}`;
const LAKE = "We walked around the lake after dinner and the whole city seemed to be out on scooters.";
/** The top of the app's bottom bar at 402 by 874 (nav.wander-bar, measured on the real app's build, Dec 30 2026); this
 *  harness draws the summary page alone */
const BOTTOM_BAR_TOP = 817;
let api: http.Server, apiBase = "", server: any, browser: any, base = "";
let ken: { id: string; name: string; tok: string }, ex: Seeded, facts = "", longTrip = "", longSum = "";
const errors: string[] = [];

const person = async (n: string) => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
  return { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
};
/** A summary written through Wander's own route, waited for until done and ordered */
async function written(tripId: string, body: object): Promise<string> {
  const r = await fetch(`${apiBase}/api/trip-summaries/trip/${tripId}`, { method: "POST", headers: { Authorization: `Bearer ${ken.tok}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const { id } = await r.json() as { id: string };
  for (const v of await prisma.tripSummaryVersion.findMany({ where: { summaryId: id } })) await W.settled(v.id);
  return id;
}

beforeAll(async () => {
  fs.mkdirSync(PICS, { recursive: true });
  api = http.createServer(app);
  await new Promise<void>((r) => api.listen(0, "127.0.0.1", () => r()));
  const apiPort = (api.address() as any).port;
  apiBase = `http://127.0.0.1:${apiPort}`;
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  const harness = {
    name: "summary-harness",
    configureServer(s: any) {
      s.middlewares.use(async (req: any, res: any, next: any) => {
        if (!/^\/summaries(\/|\?|$)/.test(String(req.url))) return next();
        const html = await s.transformIndexHtml(req.url, `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="root"></div>
<script type="module">
import "/src/index.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "/src/contexts/AuthContext.tsx";
import SummaryPage from "/src/pages/SummaryPage.tsx";
const h = React.createElement;
createRoot(document.getElementById("root")).render(h(AuthProvider, null, h(BrowserRouter, null, h(Routes, null,
  h(Route, { path: "/summaries", element: h(SummaryPage) }), h(Route, { path: "/summaries/:id", element: h(SummaryPage) })))));
</script></body></html>`);
        res.setHeader("Content-Type", "text/html"); res.end(html);
      });
    },
  };
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind(), harness],
    server: { host: "127.0.0.1", port: 5260, strictPort: false, hmr: false, proxy: { "/api": apiBase } } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  // (each made-up photo drawn here: a colour of its own and its label, so a picture says which it is)
  const p0 = await browser.newPage();
  const drawn: Record<string, string> = await p0.evaluate((list: { label: string; takenAt: string | null; day: string }[]) => {
    const out: Record<string, string> = {};
    list.forEach((p, i) => {
      const c = document.createElement("canvas"); c.width = 1200; c.height = 900;
      const g = c.getContext("2d")!;
      g.fillStyle = `hsl(${(i * 47) % 360} 45% 55%)`; g.fillRect(0, 0, 1200, 900);
      g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 120px sans-serif"; g.fillText(p.label, 80, 240);
      out[p.label] = c.toDataURL("image/jpeg", 0.8).split(",")[1];
    });
    return out;
  }, PHOTOS);
  await p0.close();
  const pic = (label: string) => { const b = Buffer.from(drawn[label], "base64"); return { image: b, thumb: b, width: 1200, height: 900 }; };
  ken = await person("Ken");
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.name, picture: pic });
  facts = await written(ex.tripId, { spanKind: "trip", kind: "facts" });
  // (a made-up sixteen-day trip, three notes and three photos a day, for the timing bars)
  const POOL = ["We walked along the river before breakfast while the city was still waking up.", "Bea found a tiny shop that sold nothing but brooms and paper lanterns.", "Lunch was noodles on plastic stools, and it was the best meal of the week.", "It rained hard for an hour.", "The guide told us his grandfather had carried rice along this road.", "Everyone was tired by four.", "The market smelled of fish sauce, lemongrass and wet stone.", "We took the long way back so we could see the lanterns come on.", "The temple was quiet except for a cat asleep on the steps.", "Dinner went on until the restaurant put the chairs on the tables."];
  const t = await prisma.trip.create({ data: { name: `${TAG} sixteen days`, status: "active", timeZone: "Asia/Ho_Chi_Minh" } });
  longTrip = t.id;
  await prisma.tripMember.create({ data: { tripId: t.id, travelerId: ken.id, role: "planner" } });
  for (let d = 0; d < 16; d++) {
    const day = new Date(Date.UTC(2026, 11, 10 + d)).toISOString().slice(0, 10);
    for (let n = 0; n < 3; n++) {
      const text = Array.from({ length: 2 + ((d + n) % 3) }, (_, k) => POOL[(d * 7 + (n * 3 + k) * 5) % POOL.length]).join(" ");
      await prisma.tripNote.create({ data: { tripId: t.id, travelerId: ken.id, authorName: ken.name, clientId: `${TAG}-${d}-${n}`, original: text, text, dayDate: day, city: "Hoi An", createdAt: new Date(`${day}T1${n}:10:00+07:00`) } });
      const p = pic(PHOTOS[(d * 3 + n) % PHOTOS.length].label);
      await prisma.tripPhoto.create({ data: { tripId: t.id, travelerId: ken.id, authorName: ken.name, dayDate: day, takenAt: `${day}T1${n}:30`, image: p.image, thumb: p.thumb, width: 1200, height: 900 } });
    }
  }
  longSum = await written(t.id, { spanKind: "trip", kind: "facts" });
}, 300_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  await new Promise((r) => api?.close(() => r(null)));
  await prisma.trip.deleteMany({ where: { id: { in: [ex?.tripId, longTrip].filter(Boolean) } } });
  await prisma.traveler.deleteMany({ where: { id: ken?.id } });
  await prisma.$disconnect();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

/** Ken's phone: the line about the control already seen unless `hint`; `init` adds scripts before the page's own */
async function phone(o: { w?: number; h?: number; hint?: boolean; tripId?: string; init?: (() => void)[] } = {}) {
  const context = await browser.newContext({ viewport: { width: o.w || 402, height: o.h || 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await context.addInitScript((a: { tok: string; name: string; id: string; trip: string; hint: boolean }) => {
    localStorage.setItem("wander_token", a.tok);
    localStorage.setItem("wander_user", a.name);
    localStorage.setItem("wander_me", JSON.stringify({ code: a.name, displayName: a.name, travelerId: a.id }));
    localStorage.setItem("wander:last-trip-id", a.trip);
    if (!a.hint) localStorage.setItem("wander:summary-length-seen", "1");
    (window as any).__copied = null;
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    try { (navigator as any).clipboard.writeText = async (t: string) => { (window as any).__copied = t; }; } catch { /* no clipboard */ }
  }, { tok: ken.tok, name: ken.name, id: ken.id, trip: o.tripId || ex.tripId, hint: !!o.hint });
  for (const s of o.init || []) await context.addInitScript(s);
  const page = await context.newPage();
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  return { context, page };
}
const open = async (page: any, id: string) => {
  await page.goto(`${base}/summaries/${id}`);
  await page.locator("[data-summary-section]").first().waitFor({ timeout: 120_000 });
  await page.waitForTimeout(900);
};
const shot = (page: any, name: string) => page.screenshot({ path: path.join(PICS, `${name}.png`) });
const lenNow = (page: any) => page.locator("[data-summary-length-input]").inputValue().then(Number);
/** The control moved as the keyboard or VoiceOver moves it (no settling) */
const setLen = (page: any, v: number) => page.locator("[data-summary-length-input]").evaluate((el: HTMLInputElement, x: number) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, String(x));
  el.dispatchEvent(new Event("input", { bubbles: true }));
}, v);
const line = (page: any) => page.locator("[data-summary-length-line]").innerText();
/** Each day: its key, the sentences and photos that show, "Planned:" and "Edit" */
const look = (page: any) => page.evaluate(() => [...document.querySelectorAll("[data-summary-section]")].map((s) => ({
  key: s.getAttribute("data-summary-section"),
  sents: [...s.querySelectorAll("[data-sent]")].filter((e) => e.checkVisibility()).map((e) => e.textContent!.trim()),
  photos: [...s.querySelectorAll("[data-summary-photo]")].filter((e) => e.checkVisibility()).length,
  planned: !!s.querySelector("[data-summary-planned]"), edit: !!s.querySelector("[data-summary-edit]"),
  far: !!s.querySelector("[data-summary-far]"), text: (s as HTMLElement).innerText,
})));

describe("at 402 pt, Ken's iPhone", () => {
  it("the bar on a finished summary, at the whole summary, solid; the line said once; a layout that does not jump; his first sentence on the first screen", async () => {
    const { context, page } = await phone({ hint: true });
    try {
      await page.goto(`${base}/summaries/${facts}`);
      await page.locator("[data-summary-section]").first().waitFor({ timeout: 120_000 });
      await page.evaluate(() => { (window as any).__ls = []; new PerformanceObserver((l) => { for (const e of l.getEntries() as any[]) if (!e.hadRecentInput) (window as any).__ls.push(e.value); }).observe({ type: "layout-shift", buffered: true }); });
      await page.waitForTimeout(1500);
      expect(await page.evaluate(() => (window as any).__ls.reduce((a: number, b: number) => a + b, 0))).toBeLessThan(0.1);
      expect(await page.locator("[data-summary-length]").count()).toBe(1);
      expect(await lenNow(page)).toBe(200);
      expect(await line(page)).toMatch(/^The whole summary · (under a minute|about \d+ minutes) to read$/);
      // (the bar is solid at its lower edge: no letters show through it)
      expect(await page.evaluate(() => getComputedStyle(document.querySelector("[data-summary-bar]")!).backgroundColor)).toBe("rgb(250, 248, 245)");
      expect(await page.locator("[data-summary-length-input]").getAttribute("aria-label")).toBe("How long it reads");
      expect(await page.locator("[data-summary-length-input]").getAttribute("aria-valuetext")).toBe(await line(page));
      expect(await page.locator("[data-summary-length-hint]").innerText()).toBe("Slide the bar at the top to read this shorter or longer. A pinch on the page does the same.");
      // (3.6: the first day's heading and three lines of its words above the bottom bar on first open)
      const m = await page.evaluate(() => {
        const sec = document.querySelector("[data-summary-section]")!;
        const tops = new Set<number>();
        for (const p of sec.querySelectorAll("[data-summary-words]")) { if (!(p as HTMLElement).checkVisibility()) continue; const r = document.createRange(); r.selectNodeContents(p); for (const x of r.getClientRects()) if (x.height > 5) tops.add(Math.round(x.bottom)); }
        return { head: sec.querySelector("[data-summary-heading]")!.getBoundingClientRect().bottom, third: [...tops].sort((a, b) => a - b)[2] ?? Infinity };
      });
      expect(m.head).toBeLessThanOrEqual(BOTTOM_BAR_TOP);
      expect(m.third).toBeLessThanOrEqual(BOTTOM_BAR_TOP);
      // (the notes left out are at the end of the reading now, just above "Ask Scout to change it")
      const order = await page.evaluate(() => { const a = document.querySelector("[data-summary-sections]")!, b = document.querySelector("[data-summary-left-block]")!, c = document.querySelector("#summary-ask")!; return !!(a.compareDocumentPosition(b) & 4) && !!(b.compareDocumentPosition(c) & 4); });
      expect(order).toBe(true);
      expect(await page.locator("#summary-ask").getAttribute("placeholder")).toBe("More about the food. As a letter to my kids.");
      await shot(page, "hint-402");
      // (it goes for good the first time the length changes; the length is remembered)
      await setLen(page, 190);
      await page.waitForTimeout(200);
      expect(await page.locator("[data-summary-length-hint]").count()).toBe(0);
      await page.reload();
      await page.locator("[data-summary-section]").first().waitFor();
      await page.waitForTimeout(800);
      expect(await page.locator("[data-summary-length-hint]").count()).toBe(0);
      expect(await lenNow(page)).toBe(190);
    } finally { await context.close(); }
  }, 180_000);

  it("absent while one writes; there once it is written", async () => {
    const { context, page } = await phone();
    try {
      process.env.SUMMARY_STUB_MS = "900";
      const r = await fetch(`${apiBase}/api/trip-summaries/trip/${ex.tripId}`, { method: "POST", headers: { Authorization: `Bearer ${ken.tok}`, "Content-Type": "application/json" }, body: JSON.stringify({ spanKind: "days", spanFrom: "2026-12-16", spanTo: "2026-12-18", kind: "facts" }) });
      const { id } = await r.json() as { id: string };
      await page.goto(`${base}/summaries/${id}`);
      await page.locator("[data-summary-wait]").waitFor({ timeout: 30_000 });
      expect(await page.locator("[data-summary-length]").count()).toBe(0);
      await page.waitForFunction(() => !document.querySelector("[data-summary-wait]"), null, { timeout: 60_000 });
      await page.waitForTimeout(600);
      expect(await page.locator("[data-summary-length]").count()).toBe(1);
    } finally { process.env.SUMMARY_STUB_MS = "0"; await context.close(); }
  }, 120_000);

  it("a line a day: one sentence and at most one photo a day, no \"Planned:\", no \"Edit\"; Send has one sentence a day", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await setLen(page, 0);
      await page.waitForTimeout(400);
      for (const s of await look(page)) {
        expect(s.sents.length, s.key).toBe(s.key === "2026-12-19" ? 0 : 1);
        expect(s.photos, s.key).toBeLessThanOrEqual(1);
        expect(s.planned || s.edit, s.key).toBe(false);
      }
      expect((await look(page)).find((s: any) => s.key === "2026-12-16").sents[0]).toBe(LAKE);
      expect(await line(page)).toMatch(/^A line a day · (under a minute|about \d+ minutes) to read$/);
      expect(await page.getByText("The words, or a PDF with your photos, at the length you're reading.").count()).toBe(1);
      await shot(page, "facts-0-402");
      await page.locator("[data-summary-send]").click();
      await page.locator("[data-send-words]").click();
      await page.waitForTimeout(300);
      const sent: string = await page.evaluate(() => (window as any).__copied || "");
      const head = `The whole trip\nDec 16 to 21\n\nWed, Dec 16 · Hanoi\n${LAKE}\n\n`;
      expect(sent.slice(0, head.length)).toBe(head);
      for (const day of sent.split("\n\n").slice(1)) expect(day.split("\n").length, day).toBeLessThanOrEqual(2);
      expect(sent).not.toContain("Room 412");
      expect(await page.locator("[data-send-words]").innerText()).toContain("Copied.");
    } finally { await context.close(); }
  }, 120_000);

  it("THE HOLD: the third day's heading at 40% of the reading area stays within 2 px as the length steps 200 → 0 → 100 → 200 in tens", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      // (the fix round, Dec 30: what is held is what sits nearest 40% of the height between the bar and the screen's
      // foot, where the eye is; the reader lost the day in the middle when the top was held)
      const d = await page.evaluate(() => {
        const h = document.querySelectorAll("[data-summary-section]")[2].querySelector("[data-summary-heading]")!;
        const bar = document.querySelector("[data-summary-bar]")!.getBoundingClientRect().bottom;
        return h.getBoundingClientRect().top - (bar + 0.4 * (window.innerHeight - bar));
      });
      await page.evaluate((y: number) => window.scrollBy({ top: y, behavior: "instant" as ScrollBehavior }), d);
      await page.waitForTimeout(200);
      const top3 = () => page.evaluate(() => document.querySelectorAll("[data-summary-section]")[2].querySelector("[data-summary-heading]")!.getBoundingClientRect().top);
      const want = await top3();
      // (and across the two places the photos change size: 40 → 60 and 190 → 210, both ways)
      const steps = [...Array.from({ length: 20 }, (_, i) => 190 - i * 10), ...Array.from({ length: 10 }, (_, i) => 10 + i * 10), ...Array.from({ length: 10 }, (_, i) => 110 + i * 10), 210, 190, 210, 190, 60, 40, 60, 40, 60, 190, 210];
      for (const v of steps) {
        await setLen(page, v);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
        expect(Math.abs((await top3()) - want), `at ${v}`).toBeLessThanOrEqual(2);
      }
    } finally { await context.close(); }
  }, 120_000);

  it("THE HOLD by a finger: a day's heading in the middle of the screen, the bar dragged and the page pinched 0 → 240, 240 → 0, 100 → 200 and back; the thing held moves 8 pt at most a step; never the whole summary's name while the row of photos shows", async () => {
    for (const [sid, tripId, key] of [[facts, ex.tripId, "2026-12-18"], [longSum, longTrip, "2026-12-12"]] as const) {
      const { context, page } = await phone({ tripId });
      try {
        await open(page, sid);
        const cdp = await context.newCDPSession(page);
        const touch = (type: string, pts: number[][]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1, radiusX: 4, radiusY: 4, force: 1 })) });
        const tops = () => page.evaluate(() => {
          const out: Record<string, number> = {};
          for (const el of document.querySelectorAll("[data-sent], [data-summary-heading]")) { const r = el.getBoundingClientRect(); if (r.width || r.height) out[el.getAttribute("data-sent") ?? "h:" + el.getAttribute("data-summary-heading")] = r.top; }
          const held = document.querySelector("[data-summary-held]");
          const strip = [...document.querySelectorAll('[data-summary-photo-look="strip"]')].some((e) => (e as HTMLElement).checkVisibility());
          return { out, held: held ? (held.getAttribute("data-sent") ?? "h:" + held.getAttribute("data-summary-heading")) : null, y: window.scrollY, max: document.documentElement.scrollHeight - window.innerHeight, strip, line: document.querySelector("[data-summary-length-line]")!.textContent || "" };
        });
        for (const how of ["drag", "pinch"]) for (const [from, to, n] of [[0, 240, 24], [240, 0, 24], [100, 200, 10], [200, 100, 10]]) {
          await setLen(page, from);
          await page.waitForTimeout(250);
          const dy = await page.evaluate((key: string) => { const h = document.querySelector(`[data-summary-section="${key}"] [data-summary-heading]`)!; const bar = document.querySelector("[data-summary-bar]")!.getBoundingClientRect().bottom; return h.getBoundingClientRect().top - (bar + window.innerHeight) / 2; }, key);
          await page.evaluate((y: number) => window.scrollBy({ top: y, behavior: "instant" as ScrollBehavior }), dy);
          await page.waitForTimeout(150);
          const t = await page.locator("[data-summary-length-track]").boundingBox();
          const x = (v: number) => t.x + 14 + (t.width - 28) * (v / 300), ty = t.y + t.height / 2;
          const cy = await page.evaluate(() => { const bar = document.querySelector("[data-summary-bar]")!.getBoundingClientRect().bottom; return (bar + window.innerHeight) / 2; });
          const dist = (v: number) => 30 * 2 ** ((v - from) / 170);
          if (how === "drag") { await page.mouse.move(x(from), ty); await page.mouse.down(); } else await touch("touchStart", [[201, cy - dist(from)], [202, cy + dist(from)]]);
          for (let k = 1; k <= n; k++) {
            const v = from + ((to - from) * k) / n;
            const a = await tops();
            if (how === "drag") await page.mouse.move(x(v), ty); else await touch("touchMove", [[201, cy - dist(v)], [202, cy + dist(v)]]);
            await page.waitForTimeout(30);
            const b = await tops();
            const tag = `${key} ${how} ${from}→${to} step ${k}`;
            expect(b.held, tag).not.toBeNull();
            const atEnd = b.y <= 0.5 || b.y >= b.max - 0.5;
            if (!atEnd && a.out[b.held!] !== undefined) expect(Math.abs(b.out[b.held!] - a.out[b.held!]), tag).toBeLessThanOrEqual(8);
            if (b.strip) expect(b.line, tag).not.toMatch(/^The whole summary/);
          }
          if (how === "drag") await page.mouse.up(); else await touch("touchEnd", []);
          await page.waitForTimeout(300);
        }
      } finally { await context.close(); }
    }
  }, 300_000);

  it("Edit at the whole summary opens its box 12 pt under the bar, with Save and Cancel on the screen, at 402 and 375", async () => {
    for (const [w, h] of [[402, 874], [375, 667]]) {
      const { context, page } = await phone({ w, h });
      try {
        await open(page, facts);
        const e = page.locator('[data-summary-section="2026-12-16"] [data-summary-edit]');
        const dy = await e.evaluate((el: Element) => el.getBoundingClientRect().bottom - (window.innerHeight - 20));
        await page.evaluate((y: number) => window.scrollBy({ top: y, behavior: "instant" as ScrollBehavior }), dy);
        await page.waitForTimeout(200);
        await e.tap();
        await page.waitForTimeout(400);
        const r = await page.evaluate(() => {
          const bar = document.querySelector("[data-summary-bar]")!.getBoundingClientRect().bottom;
          const box = document.querySelector("[data-summary-editing] textarea")!.getBoundingClientRect();
          const btns = [...document.querySelectorAll("[data-summary-editing] button")].map((b) => b.getBoundingClientRect());
          return { bar, top: box.top, bottoms: btns.map((b) => b.bottom), h: window.innerHeight };
        });
        expect(Math.abs(r.top - (r.bar + 12)), `${w}`).toBeLessThanOrEqual(2);
        expect(r.bottoms.length).toBe(2);
        for (const b of r.bottoms) expect(b, `${w}`).toBeLessThanOrEqual(r.h);
        if (w === 402) await shot(page, "edit-402-open");
      } finally { await context.close(); }
    }
  }, 120_000);

  it("a line never begins with Scout's joining word when the sentence before it is hidden, and begins with a capital; the screen and Send agree", async () => {
    const { context, page } = await phone({ tripId: longTrip });
    try {
      await open(page, longSum);
      // (the canned writer joins a later paragraph with "Later, " in Scout's words, so the long trip has them)
      expect(await page.evaluate(() => document.body.innerText.includes("Later, "))).toBe(true);
      await setLen(page, 0);
      await page.waitForTimeout(400);
      const firsts: string[] = await page.evaluate(() => [...document.querySelectorAll("[data-summary-section]")].map((s) => ([...s.querySelectorAll("[data-sent]")].find((e) => (e as HTMLElement).checkVisibility())?.textContent || "").trim()).filter(Boolean));
      expect(firsts.length).toBe(16);
      for (const f of firsts) { expect(f).not.toMatch(/^Later,/); expect(f).toMatch(/^[A-Z0-9“"]/); }
      await page.locator("[data-summary-send]").click();
      await page.locator("[data-send-words]").click();
      await page.waitForTimeout(300);
      const sent: string = await page.evaluate(() => (window as any).__copied || "");
      expect(sent).not.toMatch(/\nLater, /);
      for (const f of firsts) expect(sent).toContain(f);
    } finally { await context.close(); }
  }, 120_000);

  it("a line a day shows the whole trip quickly: each photo a 72 pt square beside its sentence, four days or more on a screen of the sixteen-day summary", async () => {
    const { context, page } = await phone({ tripId: longTrip });
    try {
      await open(page, longSum);
      await setLen(page, 0);
      await page.waitForTimeout(400);
      const thumbs = await page.evaluate(() => [...document.querySelectorAll("[data-summary-photo]")].filter((e) => (e as HTMLElement).checkVisibility()).map((e) => { const r = e.getBoundingClientRect(); return { w: r.width, h: r.height, thumb: e.hasAttribute("data-summary-thumb") }; }));
      expect(thumbs.length).toBeGreaterThan(0);
      for (const t of thumbs) { expect(t.thumb).toBe(true); expect(Math.abs(t.w - 72)).toBeLessThanOrEqual(0.5); expect(Math.abs(t.h - 72)).toBeLessThanOrEqual(0.5); }
      // (one scroll past the title: the first day's heading just under the bar; then the headings whose top is on the screen)
      const d = await page.evaluate(() => document.querySelector("[data-summary-section] [data-summary-heading]")!.getBoundingClientRect().top - document.querySelector("[data-summary-bar]")!.getBoundingClientRect().bottom - 12);
      await page.evaluate((y: number) => window.scrollBy({ top: y, behavior: "instant" as ScrollBehavior }), d);
      await page.waitForTimeout(200);
      const heads = await page.evaluate(() => {
        const bar = document.querySelector("[data-summary-bar]")!.getBoundingClientRect().bottom;
        return [...document.querySelectorAll("[data-summary-heading]")].filter((h) => { const t = h.getBoundingClientRect().top; return t >= bar - 1 && t < window.innerHeight; }).length;
      });
      expect(heads).toBeGreaterThanOrEqual(4);
      await shot(page, "long-0-402");
    } finally { await context.close(); }
  }, 120_000);

  it("a heading tapped at a line a day opens that day whole; a second tap folds it; moving the control folds every day", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await setLen(page, 0);
      await page.waitForTimeout(300);
      const d18 = '[data-summary-section="2026-12-18"]';
      await page.locator(`${d18} [data-summary-open]`).tap();
      await page.waitForTimeout(300);
      let s18 = (await look(page)).find((s: any) => s.key === "2026-12-18");
      expect(s18.sents.length).toBe(await page.locator(`${d18} [data-sent]`).count());
      expect(s18.planned && s18.edit).toBe(true);
      expect(await page.locator(`${d18} [data-summary-open]`).getAttribute("aria-expanded")).toBe("true");
      expect(await page.locator(`${d18} [data-summary-open]`).innerText()).toContain("⌃");
      expect((await look(page)).filter((s: any) => !["2026-12-18", "2026-12-19"].includes(s.key)).every((s: any) => s.sents.length === 1)).toBe(true);
      await page.locator(`${d18} [data-summary-open]`).scrollIntoViewIfNeeded();
      await shot(page, "facts-0-opened-402");
      await page.locator(`${d18} [data-summary-open]`).tap();
      await page.waitForTimeout(300);
      s18 = (await look(page)).find((s: any) => s.key === "2026-12-18");
      expect(s18.sents.length).toBe(1);
      await page.locator(`${d18} [data-summary-open]`).tap();
      await page.locator('[data-summary-section="2026-12-16"] [data-summary-open]').tap();
      await setLen(page, 50);
      await page.waitForTimeout(300);
      expect(await page.locator("[data-summary-section][data-opened]").count()).toBe(0);
    } finally { await context.close(); }
  }, 120_000);

  it("the far end: each day's notes word for word by the clock, a left-out note marked at its time; back to the whole summary, the written words; Send sends the notes in the same order", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await setLen(page, 300);
      await page.waitForTimeout(500);
      const far = await look(page);
      expect(far.filter((s: any) => s.key !== "2026-12-19").every((s: any) => s.far)).toBe(true);
      const d16 = far.find((s: any) => s.key === "2026-12-16");
      expect(d16.text).toContain("First night. We walked around the lake after dinner");
      expect(d16.text).not.toContain("Left out of the summary");
      expect(d16.text).toContain("Room 412. Door code 7731#. Breakfast is on the 2nd floor from 6:30.");
      // (by the clock: each day's time lines in order, the left-out one marked "· left out of the summary")
      const times: string[][] = await page.evaluate(() => [...document.querySelectorAll("[data-summary-section]")].map((s) => [...s.querySelectorAll("[data-summary-far] [data-summary-note]")].map((n) => n.querySelector("p")!.textContent!.trim())));
      const mins = (t: string) => { const m = t.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/)!; return ((+m[1] % 12) + (m[3] === "PM" ? 12 : 0)) * 60 + +m[2] + (/next day/.test(t) ? 1440 : 0); };
      for (const day of times) for (let i = 1; i < day.length; i++) expect(mins(day[i]), day.join(" | ")).toBeGreaterThanOrEqual(mins(day[i - 1]));
      expect(times.flat().filter((t) => / · left out of the summary$/.test(t)).length).toBeGreaterThan(0);
      const d16words: string[] = await page.evaluate(() => [...document.querySelectorAll('[data-summary-section="2026-12-16"] [data-summary-far] [data-summary-note]')].map((n) => n.querySelectorAll("p")[1].textContent!.trim()));
      expect(far.every((s: any) => !s.edit)).toBe(true);
      expect(await page.getByText("1,969 islands").count()).toBe(0);
      expect(await line(page)).toMatch(/^Every word you wrote · /);
      await shot(page, "facts-300-402");
      await page.locator("[data-summary-send]").click();
      await page.locator("[data-send-words]").click();
      await page.waitForTimeout(300);
      const sent: string = await page.evaluate(() => (window as any).__copied || "");
      expect(sent).toContain("Room 412. Door code 7731#.");
      expect(sent).toContain("He tipped us over at the mouth of it and lost his sunglasses. Laughed for an hour.");
      expect(sent).toContain(`Wed, Dec 16 · Hanoi\n${d16words.join("\n\n")}`);
      await setLen(page, 200);
      await page.waitForTimeout(400);
      const back = await look(page);
      expect(back.every((s: any) => !s.far)).toBe(true);
      expect(back.find((s: any) => s.key === "2026-12-16").sents.length).toBe(4);
      expect(await page.getByText("Room 412").count()).toBe(0);
    } finally { await context.close(); }
  }, 120_000);

  it("let go, it settles: 191 on 200, 262 on 300; a tap on the track takes it there; the arrow keys go stop to stop", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      const t = await page.locator("[data-summary-length-track]").boundingBox();
      const x = (v: number) => t.x + 14 + (t.width - 28) * (v / 300), y = t.y + t.height / 2;
      await page.mouse.move(x(200), y); await page.mouse.down(); await page.mouse.move(x(150), y, { steps: 5 }); await page.mouse.move(x(191), y, { steps: 3 }); await page.mouse.up();
      await page.waitForTimeout(200);
      expect(await lenNow(page)).toBe(200);
      await page.mouse.move(x(200), y); await page.mouse.down(); await page.mouse.move(x(262), y, { steps: 5 }); await page.mouse.up();
      await page.waitForTimeout(200);
      expect(await lenNow(page)).toBe(300);
      await page.mouse.click(x(60), y);
      await page.waitForTimeout(200);
      expect(Math.abs((await lenNow(page)) - 60)).toBeLessThanOrEqual(2);
      await page.locator("[data-summary-length-input]").focus();
      await page.keyboard.press("ArrowRight");
      expect(await lenNow(page)).toBe(100);
      await page.keyboard.press("ArrowLeft");
      expect(await lenNow(page)).toBe(0);
    } finally { await context.close(); }
  }, 120_000);

  it("a pinch: apart reads longer, together shorter, one that begins on a photo too; one and a half times is about one stop; the page never zooms; one finger still scrolls; a tap on a photo opens it", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await setLen(page, 100);
      await page.waitForTimeout(300);
      const cdp = await context.newCDPSession(page);
      const touch = (type: string, pts: number[][]) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i + 1, radiusX: 4, radiusY: 4, force: 1 })) });
      // (where two fingers can start: on a sentence (or, at the far end, a note's words) in the reading column, both points clear of a photo, found again
      // after each change of length, since the page's words and photos move)
      const spot = (dy: number) => page.evaluate((dy) => {
        const ok = (x: number, y: number) => { const e = document.elementFromPoint(x, y); return !!e && !!e.closest("[data-summary-sections]") && !e.closest("[data-summary-photo]"); };
        for (const e of document.querySelectorAll("[data-sent], [data-summary-far] p")) {
          if (!e.checkVisibility()) continue;
          const r = e.getBoundingClientRect(), x = Math.round(r.left + 40), y = Math.round(r.top + 10);
          if (y - dy < 200 || y + dy > window.innerHeight - 120) continue;
          if (ok(x, y - dy) && ok(x + 30, y + dy)) return { x, y };
        }
        return null;
      }, dy);
      const pinchBy = async (at: { x: number; y: number }, from: number, step: number) => {
        await touch("touchStart", [[at.x, at.y - from], [at.x + 30, at.y + from]]);
        for (let k = 1; k <= 8; k++) { await touch("touchMove", [[at.x, at.y - from - k * step], [at.x + 30, at.y + from + k * step]]); await page.waitForTimeout(30); }
        await touch("touchEnd", []);
        await page.waitForTimeout(250);
        return lenNow(page);
      };
      const at = (await spot(30))!;
      expect(at).not.toBeNull();
      // (apart, short of the far end; then together, from a point found again)
      const apart = await pinchBy(at, 30, 3);
      expect(apart).toBeGreaterThan(100);
      expect(apart).toBeLessThan(300);
      const at2 = (await spot(70))!;
      expect(at2).not.toBeNull();
      const together = await pinchBy(at2, 70, -7);
      expect(together).toBeLessThan(apart);
      // (apart all the way to "Every word you wrote": the words under the fingers change as they move, and the lift of
      // a finger over words that have gone was never heard, so every pinch after it did nothing. Then together reads
      // shorter, and so does a pinch together begun at 300)
      await setLen(page, 100);
      await page.waitForTimeout(400);
      const at4 = (await spot(30))!;
      expect(await pinchBy(at4, 30, 6)).toBe(300);
      const at5 = (await spot(70))!;
      expect(at5).not.toBeNull();
      expect(await pinchBy(at5, 70, -7)).toBeLessThan(300);
      await setLen(page, 300);
      await page.waitForTimeout(400);
      const at3 = (await spot(70))!;
      expect(at3).not.toBeNull();
      expect(await pinchBy(at3, 70, -7)).toBeLessThan(300);
      expect(await page.evaluate(() => window.visualViewport!.scale)).toBe(1);
      const y0 = await page.evaluate(() => window.scrollY);
      await touch("touchStart", [[at.x, 600]]);
      for (let k = 1; k <= 10; k++) { await touch("touchMove", [[at.x, 600 - k * 30]]); await page.waitForTimeout(16); }
      await touch("touchEnd", []);
      await page.waitForTimeout(600);
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(y0 + 50);
      // (the fix round: a pinch begun on a photo works as anywhere else; at the whole summary photos fill most of the
      // screen. It opens no photo; a one-finger tap on a photo still does)
      await setLen(page, 200);
      await page.waitForTimeout(400);
      await page.evaluate(() => { const e = [...document.querySelectorAll("[data-summary-photo]")].find((x) => (x as HTMLElement).checkVisibility() && x.getBoundingClientRect().height > 200)!; window.scrollBy({ top: e.getBoundingClientRect().top - 200, behavior: "instant" as ScrollBehavior }); });
      await page.waitForTimeout(200);
      const ph = await page.evaluate(() => { const e = [...document.querySelectorAll("[data-summary-photo]")].find((x) => (x as HTMLElement).checkVisibility() && x.getBoundingClientRect().height > 200 && x.getBoundingClientRect().top > 120)!; const r = e.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + r.height / 2) }; });
      const onPhoto = await pinchBy({ x: ph.x - 15, y: ph.y }, 70, -7);
      expect(onPhoto).toBeLessThan(200);
      expect(await page.locator('[role="dialog"]').count()).toBe(0);
      // (slower: fingers spread to one and a half times from 100 read about one stop on)
      await setLen(page, 100);
      await page.waitForTimeout(400);
      const at6 = (await spot(40))!;
      expect(at6).not.toBeNull();
      await touch("touchStart", [[at6.x, at6.y - 40], [at6.x + 1, at6.y + 40]]);
      for (let k = 1; k <= 10; k++) { const d = 40 * (1 + 0.05 * k); await touch("touchMove", [[at6.x, at6.y - d], [at6.x + 1, at6.y + d]]); await page.waitForTimeout(30); }
      const spread = await lenNow(page);
      await touch("touchEnd", []);
      await page.waitForTimeout(300);
      expect(spread).toBeGreaterThanOrEqual(180);
      expect(spread).toBeLessThanOrEqual(220);
      expect(await lenNow(page)).toBe(200);
      await setLen(page, 200);
      await page.waitForTimeout(400);
      await page.evaluate(() => { const e = [...document.querySelectorAll("[data-summary-photo]")].find((x) => (x as HTMLElement).checkVisibility())!; window.scrollBy({ top: e.getBoundingClientRect().top - 250, behavior: "instant" as ScrollBehavior }); });
      await page.waitForTimeout(300);
      const tapAt = await page.evaluate(() => { const e = [...document.querySelectorAll("[data-summary-photo]")].find((x) => (x as HTMLElement).checkVisibility() && x.getBoundingClientRect().top > 150 && x.getBoundingClientRect().top < 600)!; const r = e.getBoundingClientRect(); return { x: Math.round(r.left + r.width / 2), y: Math.round(r.top + Math.min(r.height, 200) / 2) }; });
      await page.touchscreen.tap(tapAt.x, tapAt.y);
      await page.waitForTimeout(500);
      expect(await page.locator('[role="dialog"]').count()).toBe(1);
      expect(await page.evaluate(() => window.visualViewport!.scale)).toBe(1);
    } finally { await context.close(); }
  }, 120_000);

  it("a phone that refuses storage still opens at the whole summary, and the control works", async () => {
    const { context, page } = await phone({ init: [() => {
      const g = Storage.prototype.getItem, s = Storage.prototype.setItem;
      Storage.prototype.getItem = function (k: string) { if (String(k).includes("summary-length")) throw new Error("no storage"); return g.call(this, k); };
      Storage.prototype.setItem = function (k: string, v: string) { if (String(k).includes("summary-length")) throw new Error("no storage"); return s.call(this, k, v); };
    }] });
    try {
      await open(page, facts);
      expect(await lenNow(page)).toBe(200);
      await setLen(page, 0);
      await page.waitForTimeout(200);
      expect(await lenNow(page)).toBe(0);
    } finally { await context.close(); }
  }, 120_000);

  it("a sentence that appears fades in on its tint; with reduced motion it simply appears", async () => {
    for (const reduce of [false, true]) {
      const { context, page } = await phone();
      try {
        if (reduce) await page.emulateMedia({ reducedMotion: "reduce" });
        await open(page, facts);
        await setLen(page, 0);
        await page.waitForTimeout(1200);
        await setLen(page, 200);
        const running = await page.evaluate(() => [...document.querySelectorAll("[data-sent]")].reduce((n, e) => n + e.getAnimations().length, 0));
        if (reduce) expect(running).toBe(0); else expect(running).toBeGreaterThan(0);
      } finally { await context.close(); }
    }
  }, 120_000);

  it("no freeze over 0.3 s at CPU 2x while the length is stepped 0 to 300 on a sixteen-day summary", async () => {
    const { context, page } = await phone({ tripId: longTrip });
    try {
      await open(page, longSum);
      expect(await page.locator("[data-summary-section]").count()).toBe(16);
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 2 });
      await page.evaluate(() => { (window as any).__long = []; new PerformanceObserver((l) => { for (const e of l.getEntries()) (window as any).__long.push(e.duration); }).observe({ type: "longtask" }); });
      let slowest = 0;
      for (let v = 0; v <= 300; v += 10) {
        const ms = await page.evaluate(async (x: number) => {
          const el = document.querySelector("[data-summary-length-input]") as HTMLInputElement;
          const t0 = performance.now();
          Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, String(x));
          el.dispatchEvent(new Event("input", { bubbles: true }));
          await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          return performance.now() - t0;
        }, v);
        slowest = Math.max(slowest, ms);
      }
      expect(slowest).toBeLessThan(300);
      expect(await page.evaluate(() => Math.max(0, ...(window as any).__long))).toBeLessThan(300);
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    } finally { await context.close(); }
  }, 180_000);
});

describe("at 375 pt", () => {
  it("it reads at every length with nothing wider than the screen", async () => {
    const { context, page } = await phone({ w: 375, h: 667 });
    try {
      await open(page, facts);
      for (const v of [0, 100, 200, 300]) {
        await setLen(page, v);
        await page.waitForTimeout(400);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `at ${v}`).toBeLessThanOrEqual(0);
        // (beside a photo at a line a day, the sentence keeps 200 pt or more)
        if (v === 0) for (const w of await page.evaluate(() => [...document.querySelectorAll("[data-summary-line-words]")].map((e) => e.getBoundingClientRect().width))) expect(w).toBeGreaterThanOrEqual(200);
        await shot(page, `facts-${v}-375`);
      }
    } finally { await context.close(); }
  }, 120_000);
  it("no error on any page from the first tap to the last", () => {
    expect(errors).toEqual([]);
  });
});
