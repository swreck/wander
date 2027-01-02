/**
 * Batch 267: every length of Scout's story is its own version, on the phone (plan trip-data/december-plan/
 * batch-267-notes.md, section 2, b to f). Ken, on his iPhone 17 Pro (402 pt), opens Scout's story of his trip: the long
 * story shows every sentence, with one line above it and one button, "Tell a new version". He asks for a shorter one,
 * lively; Scout writes it; he finds every version in a list; a day later the long story has grown past his version.
 *
 * Drawn for real: Wander's own SummaryPage by Vite from frontend/src with the app's styles, in Chrome with touch, signed
 * in as a made-up traveler, talking to Wander's own server here on this suite's database copy, every telling by the
 * canned teller (SUMMARY_STUB=1: nothing is paid, no model is called). The made-up days of tests/fixtures/
 * summary-exam.ts, a picture drawn for each photo, and a note that brings one sentence of Scout's own knowledge.
 *
 * Walked: the five-stop bar, "Tell it lively" and Voice are gone; the line and the button; the sheet's readout at three
 * slider positions; Plain and Lively; the background switch; the writing line; the version with its line and "All
 * versions"; the list's rows word for word, its check mark, a version being written and one that failed; the version
 * remembered on this phone; "This version ends …" with the long story's own line first when it is behind; nothing
 * scrolls sideways at 402 or 375. Pictures go to trip-data/december-plan/batch-267-pictures/.
 * B267_BEFORE=1 takes only the picture of the page as it was before this batch (b, before) and stops.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import { seedExam, PHOTOS, hanoi, ZONE, type Seeded } from "./fixtures/summary-exam.js";
import { PrismaClient } from "@prisma/client";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

process.env.JWT_SECRET = "test-secret-story-versions-267-phone";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const BEFORE = process.env.B267_BEFORE === "1";
const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const PICS = new URL("../../trip-data/december-plan/batch-267-pictures", import.meta.url).pathname;
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-b267-"));
const TAG = `b267p-${Date.now()}`;
let api: http.Server, server: any, browser: any, base = "";
type P = { id: string; name: string; tok: string };
let ken: P, ex: Seeded, SID = "";
const errors: string[] = [];

const note = (tripId: string, who: P, day: string, city: string, text: string, hhmm = "21:00") =>
  prisma.tripNote.create({ data: { tripId, travelerId: who.id, authorName: who.name, clientId: `${TAG}-${day}-${Math.random().toString(36).slice(2, 10)}`, original: text, text, source: "typed", dayDate: day, city, createdAt: hanoi(day, hhmm) } });
const addDay = async (tripId: string, date: string, city: string) => {
  const c = await prisma.city.findFirst({ where: { tripId, name: city } });
  await prisma.day.create({ data: { tripId, cityId: c.id, date: new Date(`${date}T00:00:00Z`) } });
  await prisma.trip.update({ where: { id: tripId }, data: { endDate: new Date(`${date}T00:00:00Z`) } });
};

beforeAll(async () => {
  fs.mkdirSync(PICS, { recursive: true });
  api = http.createServer(app);
  await new Promise<void>((r) => api.listen(0, "127.0.0.1", () => r()));
  const apiPort = (api.address() as any).port;
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  const harness = {
    name: "story-harness",
    configureServer(s: any) {
      s.middlewares.use(async (req: any, res: any, next: any) => {
        if (!/^\/(summaries|notes)(\/|\?|$)/.test(String(req.url))) return next();
        const html = await s.transformIndexHtml(req.url, `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="root"></div>
<script type="module">
import "/src/index.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "/src/contexts/AuthContext.tsx";
import SummaryPage from "/src/pages/SummaryPage.tsx";
import NotesPage from "/src/pages/NotesPage.tsx";
const h = React.createElement;
createRoot(document.getElementById("root")).render(h(AuthProvider, null, h(BrowserRouter, null, h(Routes, null,
  h(Route, { path: "/summaries", element: h(SummaryPage) }), h(Route, { path: "/summaries/:id", element: h(SummaryPage) }),
  h(Route, { path: "/notes", element: h(NotesPage) })))));
</script></body></html>`);
        res.setHeader("Content-Type", "text/html"); res.end(html);
      });
    },
  };
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind(), harness],
    server: { host: "127.0.0.1", port: 5267, strictPort: false, hmr: false, proxy: { "/api": `http://127.0.0.1:${apiPort}` } } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const p0 = await browser.newPage();
  const drawn: Record<string, string> = await p0.evaluate((list: { label: string; takenAt: string | null; day: string }[]) => {
    const out: Record<string, string> = {};
    list.forEach((p, i) => {
      const c = document.createElement("canvas"); c.width = 1200; c.height = 900;
      const g = c.getContext("2d")!;
      g.fillStyle = `hsl(${(i * 47) % 360} 45% 55%)`; g.fillRect(0, 0, 1200, 900);
      g.fillStyle = "rgba(255,255,255,.9)"; g.font = "bold 120px sans-serif"; g.fillText(p.label, 80, 240);
      g.font = "64px sans-serif"; g.fillText(`${p.day.slice(5)} ${p.takenAt || "no clock"}`, 80, 360);
      out[p.label] = c.toDataURL("image/jpeg", 0.8).split(",")[1];
    });
    return out;
  }, PHOTOS);
  await p0.close();
  const pic = (label: string) => { const b = Buffer.from(drawn[label], "base64"); return { image: b, thumb: b, width: 1200, height: 900 }; };
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-Ken` } });
  ken = { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.name, picture: pic });
  await note(ex.tripId, ken, "2026-12-16", "Hanoi", "We walked the old walls at dusk. STUB-KNOWS", "22:00");
}, 300_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  await new Promise((r) => api?.close(() => r(null)));
  await prisma.trip.deleteMany({ where: { id: ex?.tripId } });
  await prisma.traveler.deleteMany({ where: { id: ken?.id } });
  await prisma.$disconnect();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

async function phone(who: P, tripId: string, w = 402, h = 874) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: ZONE });
  await context.addInitScript((a: { tok: string; name: string; id: string; trip: string }) => {
    localStorage.setItem("wander_token", a.tok);
    localStorage.setItem("wander_user", a.name);
    localStorage.setItem("wander_me", JSON.stringify({ code: a.name, displayName: a.name, travelerId: a.id }));
    localStorage.setItem("wander:last-trip-id", a.trip);
  }, { tok: who.tok, name: who.name, id: who.id, trip: tripId });
  const page = await context.newPage();
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  return { context, page };
}
const shot = (page: any, name: string, full = false) => page.screenshot({ path: path.join(PICS, `${name}.png`), fullPage: full });
const text = (page: any, sel: string) => page.locator(sel).first().innerText().then((t: string) => t.trim());
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));
const sideways = (page: any): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
const call = (page: any, url: string, method = "GET", body?: any) => page.evaluate(async (a: any) => {
  const r = await fetch(a.url, { method: a.method, headers: { Authorization: `Bearer ${localStorage.getItem("wander_token")}`, "Content-Type": "application/json" }, body: a.body ? JSON.stringify(a.body) : undefined });
  return { status: r.status, body: await r.json() };
}, { url, method, body });
const waitStoryDone = async (page: any) => { for (let i = 0; i < 200 && (await call(page, `/api/trip-summaries/${SID}`)).body.status !== "done"; i++) await pause(250); };
const visible = (page: any): Promise<string[]> => page.evaluate(() => [...document.querySelectorAll("[data-story-view] .story-s")].filter((e) => (e as HTMLElement).checkVisibility()).map((e) => (e.textContent || "").trim()));
const setLen = async (page: any, n: number) => {
  await page.locator("[data-new-len]").evaluate((el: HTMLInputElement, x: number) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, String(x)); el.dispatchEvent(new Event("input", { bubbles: true })); }, n);
  await pause(150);
};

// ── the plan's numbers, worked here on their own (plan 2b, 2c, 2e) ──
const words = (t: string) => t.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const num = (n: number) => n.toLocaleString("en-US");
const minutes = (n: number) => { const m = Math.max(1, Math.round(n / 230)); return m === 1 ? "about 1 minute to read" : `about ${m} minutes to read`; };
const unit = (n: number) => (n < 200 ? 10 : n < 1000 ? 50 : 100);
const range = (long: number) => ({ min: 40, max: Math.max(40, Math.floor(long * 0.7)) });
const rounded = (n: number, r: { min: number; max: number }) => {
  const u = unit(n);
  let x = Math.round(n / u) * u;
  if (x > r.max) x = Math.floor(r.max / u) * u;
  if (x < r.min) x = Math.ceil(r.min / u) * u;
  return Math.min(r.max, Math.max(r.min, x));
};
const atPos = (p: number, r: { min: number; max: number }) => rounded(Math.exp(Math.log(r.min) + (p / 1000) * (Math.log(r.max) - Math.log(r.min))), r);
const readout = (n: number) => `About ${num(n)} words · ${minutes(n)}`;
const zoneParts = (iso: string) => Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: ZONE, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
const toldDay = (iso: string) => { const p = zoneParts(iso); return `${p.weekday} ${p.month} ${p.day}`; };
const toldAt = (iso: string) => { const p = zoneParts(iso); return `${p.weekday} ${p.month} ${p.day}, ${p.hour}:${p.minute} ${p.dayPeriod}`; };
const longWordsOf = (v: any) => words(v.stretches.flatMap((s: any) => s.blocks).filter((b: any) => b.type === "para").flatMap((b: any) => b.sents.map((s: any) => s.t)).join(" "));

let pg: any, ctx: any;

describe.skipIf(!BEFORE)("before this batch: the long story as it read (b, before)", () => {
  it("the story told, at The story, with the five-stop bar", async () => {
    ({ context: ctx, page: pg } = await phone(ken, ex.tripId));
    await pg.goto(`${base}/summaries`);
    await pg.locator("[data-story-tell]").waitFor({ timeout: 120_000 });
    await pg.locator("[data-story-tell]").tap();
    await pg.waitForURL(/\/summaries\/[a-z0-9]+$/, { timeout: 20_000 });
    SID = new URL(pg.url()).pathname.split("/").pop() as string;
    await waitStoryDone(pg);
    await pg.reload();
    await pg.locator("[data-story-bar]").waitFor({ timeout: 30_000 });
    await pause(800);
    await shot(pg, "b-before-402");
    await ctx.close();
  }, 240_000);
});

describe.skipIf(BEFORE)("at 402 pt, Ken's iPhone", () => {
  beforeAll(async () => { ({ context: ctx, page: pg } = await phone(ken, ex.tripId)); }, 60_000);
  afterAll(async () => { await ctx?.close(); });
  let longWords = 0, v1 = "", asked1 = 0;

  it("b: the long story shows every sentence; one line and one button above it; the bar's stops, the pinch and Tell it lively are gone", async () => {
    await pg.goto(`${base}/summaries`);
    await pg.locator("[data-story-tell]").waitFor({ timeout: 120_000 });
    await pg.locator("[data-story-tell]").tap();
    await pg.waitForURL(/\/summaries\/[a-z0-9]+$/, { timeout: 20_000 });
    SID = new URL(pg.url()).pathname.split("/").pop() as string;
    await waitStoryDone(pg);
    await pg.locator("[data-story-long-line]").waitFor({ timeout: 30_000 });
    await pause(500);
    const v = (await call(pg, `/api/trip-summaries/${SID}`)).body;
    longWords = longWordsOf(v);
    expect(await text(pg, "[data-story-long-line]")).toBe(`Everything Scout found · ${num(longWords)} words · ${minutes(longWords)}`);
    expect(await text(pg, "[data-story-new]")).toBe("Tell a new version");
    expect(await pg.locator("[data-story-all]").count()).toBe(0);
    // (every sentence of the long story shows: levels 4 and 5 too, background with its switch on)
    const all = v.stretches.flatMap((s: any) => s.blocks).filter((b: any) => b.type === "para").flatMap((b: any) => b.sents.map((s: any) => s.t));
    expect((await visible(pg)).sort()).toEqual([...all].sort());
    expect((await visible(pg)).some((t) => /had more after that/.test(t))).toBe(true);
    expect(await pg.locator("[data-story-len]").count()).toBe(0);
    expect(await pg.locator("[data-story-stop]").count()).toBe(0);
    await pg.locator("[data-story-more]").tap();
    await pg.locator("[data-story-sheet]").waitFor({ timeout: 5000 });
    const sheet = await text(pg, "[data-story-sheet]");
    for (const w of ["Photos", "One a day", "Scout's choice", "Every photo", "About the places"]) expect(sheet).toContain(w);
    for (const w of ["Voice", "Lively", "Tell it lively"]) expect(sheet).not.toContain(w);
    expect(await pg.locator("[data-story-bg]").getAttribute("aria-disabled")).not.toBe("true");
    await pg.locator("[data-story-more]").tap();
    await pause(300);
    expect(await pg.evaluate(() => document.body.innerText)).not.toMatch(/Tell it lively|A line a day/);
    expect(await sideways(pg)).toBe(false);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await shot(pg, "b-after-402");
  }, 240_000);

  it("c: the sheet A new version: How long with its live readout at three places, Voice, the background switch, Tell it", async () => {
    await pg.locator("[data-story-new]").tap();
    await pg.locator("[data-new-sheet]").waitFor({ timeout: 5000 });
    expect(await text(pg, "[data-new-sheet] h2")).toBe("A new version");
    expect(await text(pg, "[data-new-how]")).toBe("How long");
    const r = range(longWords);
    const start = rounded(Math.min(r.max, Math.max(150, longWords / 5)), r);
    expect(await text(pg, "[data-new-readout]")).toBe(readout(start));
    expect(await text(pg, '[data-new-end="left"]')).toBe("A few lines");
    expect(await text(pg, '[data-new-end="right"]')).toBe("Long");
    for (const p of [0, 500, 1000]) {
      await setLen(pg, p);
      expect(await text(pg, "[data-new-readout]")).toBe(readout(atPos(p, r)));
    }
    expect(atPos(0, r)).toBe(40);
    await setLen(pg, 0);
    expect(await text(pg, "[data-new-readout]")).toBe("About 40 words · about 1 minute to read");
    expect(await text(pg, "[data-new-voice-h]")).toBe("Voice");
    expect(await pg.locator('[data-new-voice="plain"]').getAttribute("aria-pressed")).toBe("true");
    expect(await text(pg, '[data-new-voice="lively"]')).toBe("Lively");
    expect(await text(pg, "[data-new-bg-t]")).toBe("A little background on famous places");
    expect(await pg.locator("[data-new-bg]").getAttribute("aria-checked")).toBe("true");
    expect(await text(pg, "[data-new-go]")).toBe("Tell it");
    expect(await text(pg, "[data-new-under]")).toBe("Scout writes it new at this length, from everything it found. About a minute. The versions you have stay.");
    await setLen(pg, 700);
    asked1 = atPos(700, r);
    await pg.locator('[data-new-voice="lively"]').tap();
    expect(await pg.locator('[data-new-voice="lively"]').getAttribute("aria-pressed")).toBe("true");
    expect(await sideways(pg)).toBe(false);
    await shot(pg, "c-new-version-402");
  }, 60_000);

  it("d: Tell it: the sheet closes, the page says Scout is writing, then the version with its line and All versions", async () => {
    process.env.SUMMARY_STUB_MS = "900";
    await pg.locator("[data-new-go]").tap();
    await pg.locator("[data-version-writing]").waitFor({ timeout: 10_000 });
    expect(await pg.locator("[data-new-sheet]").count()).toBe(0);
    expect(await text(pg, "[data-version-writing]")).toBe(`Scout is writing about ${num(asked1)} words…`);
    await shot(pg, "d-writing-402");
    await pg.locator("[data-version-line]").waitFor({ timeout: 30_000 });
    process.env.SUMMARY_STUB_MS = "0";
    await pause(500);
    const l = (await call(pg, `/api/trip-summaries/${SID}/tellings`)).body;
    const row = l.rows[0];
    v1 = row.id;
    expect(row.asked).toEqual({ words: asked1, voice: "lively", background: true });
    expect(await text(pg, "[data-version-line]")).toBe(`${num(row.words)} words · lively · told ${toldDay(row.at)} ›`);
    expect(await text(pg, "[data-story-all]")).toBe("All versions (2)");
    expect(await pg.locator("[data-version-view] .story-s").count()).toBeGreaterThan(0);
    expect(await pg.locator("[data-story-bar]").count()).toBe(0);
    expect(await pg.locator("[data-version-ends]").count()).toBe(0);
    expect(await sideways(pg)).toBe(false);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await shot(pg, "d-version-402");
  }, 60_000);

  it("e: the list, newest first, the long story last, rows word for word, the check mark; a row opens its version and the phone remembers it", async () => {
    // (a version being written and one that failed, as the list shows them)
    const mk = async (state: string, wordsAsked: number, msAhead: number) => {
      const row = await prisma.tripSummary.create({ data: { tripId: ex.tripId, travelerId: ken.id, kind: "telling", spanKind: "days", spanFrom: "2026-12-16", spanTo: "2026-12-21", createdAt: new Date(Date.now() + msAhead) } });
      await prisma.tripSummaryVersion.create({ data: { summaryId: row.id, number: 1, status: state, how: "telling", ask: JSON.stringify({ words: wordsAsked, voice: "plain", background: true }), sections: { blocks: [], words: 0, concept: "", base: { versionId: "x", through: "2026-12-21", background: 1 }, told: null, ...(state === "couldnt" ? { why: "down" } : {}) }, leftOut: [], noteIds: [], photoIds: [] } });
      return row.id;
    };
    const failed = await mk("couldnt", 60, 0);
    const writing = await mk("writing", 80, 1000);
    await pg.locator("[data-story-all]").tap();
    await pg.locator("[data-versions-sheet]").waitFor({ timeout: 5000 });
    await pause(400);
    expect(await text(pg, "[data-versions-sheet] h2")).toBe("Versions of your story");
    const l = (await call(pg, `/api/trip-summaries/${SID}/tellings`)).body;
    expect(l.rows.map((r: any) => r.id)).toEqual([writing, failed, v1, SID]);
    const rows = await pg.evaluate(() => [...document.querySelectorAll("[data-version-row]")].map((e) => ({ id: e.getAttribute("data-version-row"), t: (e as HTMLElement).innerText.trim(), open: e.getAttribute("aria-current") === "true", mark: !!e.querySelector("[data-row-check]") })));
    const r1 = l.rows[2], long = l.rows[3];
    expect(rows.map((r: any) => r.id)).toEqual([writing, failed, v1, SID]);
    expect(rows[0].t).toBe("Scout is writing about 80 words…");
    expect(rows[1].t).toBe(`Scout couldn't write this one. Try again ›\nAsked for about 60 words, plain, with background · ${toldAt(l.rows[1].at)}`);
    expect(rows[2].t).toBe(`${num(r1.words)} words · ${minutes(r1.words)}\nAsked for about ${num(asked1)} words, lively, with background · Dec 16 to 21 · told ${toldAt(r1.at)}`);
    const n = long.notes, ph = long.photos;
    expect(rows[3].t).toBe(`Everything Scout found · ${num(longWords)} words · ${minutes(longWords)}\nDec 16 to 21 · from ${n} notes and ${ph} photos · told ${toldDay(long.at)}`);
    expect(rows.map((r: any) => [r.open, r.mark])).toEqual([[false, false], [false, false], [true, true], [false, false]]);
    expect(await text(pg, "[data-versions-new]")).toBe("Tell a new version");
    expect(await sideways(pg)).toBe(false);
    await shot(pg, "e-list-402");
    // (the long story's row opens the long story; the phone remembers it)
    await pg.locator(`[data-version-row="${SID}"]`).tap();
    await pg.locator("[data-story-long-line]").waitFor({ timeout: 5000 });
    expect(await text(pg, "[data-story-all]")).toBe("All versions (4)");
    await pg.reload();
    await pg.locator("[data-story-long-line]").waitFor({ timeout: 20_000 });
    // (the version's row opens it; reloaded, the phone still has it open)
    await pg.locator("[data-story-all]").tap();
    await pg.locator(`[data-version-row="${v1}"]`).tap();
    await pg.locator("[data-version-line]").waitFor({ timeout: 10_000 });
    await pg.reload();
    await pg.locator("[data-version-line]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-version-line]")).toContain("lively");
    // (Try again on the failed row: a new version with the same asks, the failed one kept; the made-up run being
    // written goes first, since one version is written at a time)
    await prisma.tripSummary.deleteMany({ where: { id: writing } });
    await pg.locator("[data-story-all]").tap();
    await pg.locator(`[data-version-row="${failed}"]`).tap();
    await pg.locator("[data-version-writing], [data-version-line]").first().waitFor({ timeout: 10_000 });
    const after = (await call(pg, `/api/trip-summaries/${SID}/tellings`)).body.rows;
    expect(after.map((r: any) => r.id)).toContain(failed);
    expect(after[0].asked).toEqual({ words: 60, voice: "plain", background: true });
    for (let i = 0; i < 80 && (await call(pg, `/api/trip-summaries/${SID}/tellings`)).body.rows[0].state === "writing"; i++) await pause(250);
    // (back to the lively version for what follows)
    await pg.locator("[data-story-all]").tap();
    await pg.locator(`[data-version-row="${v1}"]`).tap();
    await pg.locator("[data-version-line]").waitFor({ timeout: 10_000 });
  }, 90_000);

  it("f: days finished since the version was told and the long story told them: This version ends, and Tell it again", async () => {
    await addDay(ex.tripId, "2026-12-22", "Hué");
    await addDay(ex.tripId, "2026-12-23", "Hué");
    await note(ex.tripId, ken, "2026-12-22", "Hué", "Rain again, and a long lunch by the river.");
    await note(ex.tripId, ken, "2026-12-23", "Hué", "The tombs in the morning, quiet and green.");
    // (the long story is behind first: its own line and button come first, above the version)
    await pg.reload();
    await pg.locator("[data-version-line]").waitFor({ timeout: 20_000 });
    await pg.locator("[data-story-more-days]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-story-more-days] p")).toBe("2 more days are over since Scout told this.");
    expect(await text(pg, "[data-story-tell-more]")).toBe("Tell those days");
    expect(await pg.locator("[data-version-ends]").count()).toBe(0);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await shot(pg, "f-long-behind-402");
    await call(pg, `/api/trip-summaries/trip/${ex.tripId}`, "POST");
    await waitStoryDone(pg);
    // (one more day over, untold: the long story's line first, then the version's)
    await addDay(ex.tripId, "2026-12-24", "Hué");
    await note(ex.tripId, ken, "2026-12-24", "Hué", "A slow morning, then the train south.");
    await pg.reload();
    await pg.locator("[data-version-ends]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-version-ends] p")).toBe("This version ends Dec 21. The story now goes to Dec 23.");
    expect(await text(pg, "[data-version-again]")).toBe("Tell it again to Dec 23");
    expect(await text(pg, "[data-story-more-days] p")).toBe("1 more day is over since Scout told this.");
    const order = await pg.evaluate(() => { const a = document.querySelector("[data-story-more-days]")!, b = document.querySelector("[data-version-ends]")!; return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); });
    expect(order).toBe(true);
    expect(await sideways(pg)).toBe(false);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await shot(pg, "f-ends-402");
    const before = (await call(pg, `/api/trip-summaries/${SID}/tellings`)).body.rows.length;
    await pg.locator("[data-version-again]").tap();
    await pg.waitForFunction(() => !document.querySelector("[data-version-ends]") && !!document.querySelector("[data-version-line]"), null, { timeout: 30_000 });
    await pause(500);
    const rows = (await call(pg, `/api/trip-summaries/${SID}/tellings`)).body.rows;
    expect(rows.length).toBe(before + 1);
    expect(rows[0]).toMatchObject({ state: "done", asked: { words: asked1, voice: "lively", background: true }, to: "2026-12-23" });
    expect(rows.map((r: any) => r.id)).toContain(v1);
    expect(await pg.locator("[data-version-ends]").count()).toBe(0);
    expect(errors).toEqual([]);
  }, 120_000);
});

describe.skipIf(BEFORE)("at 375 pt, the smallest iPhone", () => {
  it("the long story, the sheet, a version and the list: nothing scrolls sideways", async () => {
    const { context, page } = await phone(ken, ex.tripId, 375, 667);
    await page.goto(`${base}/summaries/${SID}`);
    await page.locator("[data-story-all]").waitFor({ timeout: 60_000 });
    await pause(500);
    expect(await sideways(page)).toBe(false);
    await page.locator("[data-story-all]").tap();
    await page.locator("[data-versions-sheet]").waitFor({ timeout: 5000 });
    expect(await sideways(page)).toBe(false);
    await shot(page, "e-list-375");
    await page.locator(`[data-version-row="${SID}"]`).tap();
    await page.locator("[data-story-new]").tap();
    await page.locator("[data-new-sheet]").waitFor({ timeout: 5000 });
    expect(await sideways(page)).toBe(false);
    await shot(page, "c-new-version-375");
    await context.close();
    expect(errors).toEqual([]);
  }, 120_000);
});
