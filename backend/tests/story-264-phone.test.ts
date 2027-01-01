/**
 * Batch 264: Scout's story of your trip, on the phone (plan trip-data/december-plan/batch-264-notes.md, 2.12's phone list
 * and 2.14 g's). Ken, on his iPhone 17 Pro (402 pt), opens "Scout's story of your trip" under Notes for the first time, at
 * night after four days: two lines that say what Scout will do and what it looks at, one button, then the story, with a
 * slim bar at the bottom for its length and "More" for photos, background and voice.
 *
 * Drawn for real: Wander's own SummaryPage, NotesPage and PhotosPage, by Vite from frontend/src with the app's styles,
 * in Chrome with touch, signed in as made-up travelers, talking to Wander's own server running here on this suite's
 * database copy, the story told by its canned teller (SUMMARY_STUB=1: nothing is paid, no model is called). The made-up
 * days of tests/fixtures/summary-exam.ts, with a picture drawn here for every photo, fourteen more photos a minute apart
 * on Dec 17 (so the story's 24-photo cap leaves some for "Every photo"), a note that brings one sentence of Scout's own
 * knowledge, and a made-up tour's days.
 *
 * Walked: each state of 2.8 by its exact words (the Notes and Photos rows; never told; telling; told; more days over;
 * changed; stopped; couldn't; nothing to tell from; no finished day yet; the trip under way); the five stops by name;
 * sentences arriving in place with the reading place held; the swap between "Short" and "The story"; "More" at both
 * kinds of stop; the three photo stops; background off; the lively states by their exact words; a photo opens, steps and
 * closes; the notes fold; no sideways scroll; none of "summary", "your own words", "PDF", "How long it reads". 402 first,
 * then 375. Pictures go to trip-data/december-plan/batch-264-pictures/phone/.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import { seedExam, PHOTOS, hanoi, ZONE, type Seeded } from "./fixtures/summary-exam.js";
import { PrismaClient } from "@prisma/client";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

process.env.JWT_SECRET = "test-secret-story-264-phone";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient() as any;

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const PICS = new URL("../../trip-data/december-plan/batch-264-pictures/phone", import.meta.url).pathname;
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-b264-"));
const TAG = `b264p-${Date.now()}`;
const FORBIDDEN = [/summar/i, /your own words/i, /\bPDF\b/, /How long it reads/i];
let api: http.Server, server: any, browser: any, base = "";
type P = { id: string; name: string; tok: string };
let ken: P, empty: P, ex: Seeded, nothingTrip = "", laterTrip = "", sofarTrip = "";
const errors: string[] = [];

const person = async (n: string): Promise<P> => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
  return { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
};
/** A day in Hanoi's calendar, `n` days from today */
const dayFromToday = (n: number) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(Date.now() + n * 86_400_000));
const note = (tripId: string, who: P, day: string, city: string, text: string, hhmm = "21:00") =>
  prisma.tripNote.create({ data: { tripId, travelerId: who.id, authorName: who.name, clientId: `${TAG}-${day}-${Math.random().toString(36).slice(2, 10)}`, original: text, text, source: "typed", dayDate: day, city, createdAt: hanoi(day, hhmm) } });
const addDay = async (tripId: string, date: string, city: string) => {
  const c = await prisma.city.findFirst({ where: { tripId, name: city } });
  await prisma.day.create({ data: { tripId, cityId: c.id, date: new Date(`${date}T00:00:00Z`) } });
  await prisma.trip.update({ where: { id: tripId }, data: { endDate: new Date(`${date}T00:00:00Z`) } });
};
const latest = (summaryId: string) => prisma.tripSummaryVersion.findFirst({ where: { summaryId }, orderBy: { number: "desc" } });
const trip = async (who: P, name: string, days: string[]) => {
  const t = await prisma.trip.create({ data: { name: `${TAG} ${name}`, status: "active", timeZone: ZONE, startDate: new Date(`${days[0]}T00:00:00Z`), endDate: new Date(`${days[days.length - 1]}T00:00:00Z`) } });
  await prisma.tripMember.create({ data: { tripId: t.id, travelerId: who.id, role: "planner" } });
  const c = await prisma.city.create({ data: { tripId: t.id, name: "Hanoi", country: "Vietnam", sequenceOrder: 0, timeZone: ZONE } });
  for (const d of days) await prisma.day.create({ data: { tripId: t.id, cityId: c.id, date: new Date(`${d}T00:00:00Z`) } });
  return t.id;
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
        if (!/^\/(summaries|notes|photos)(\/|\?|$)/.test(String(req.url))) return next();
        const html = await s.transformIndexHtml(req.url, `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body><div id="root"></div>
<script type="module">
import "/src/index.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "/src/contexts/AuthContext.tsx";
import SummaryPage from "/src/pages/SummaryPage.tsx";
import NotesPage from "/src/pages/NotesPage.tsx";
import PhotosPage from "/src/pages/PhotosPage.tsx";
const h = React.createElement;
createRoot(document.getElementById("root")).render(h(AuthProvider, null, h(BrowserRouter, null, h(Routes, null,
  h(Route, { path: "/summaries", element: h(SummaryPage) }), h(Route, { path: "/summaries/:id", element: h(SummaryPage) }),
  h(Route, { path: "/notes", element: h(NotesPage) }), h(Route, { path: "/photos", element: h(PhotosPage) })))));
</script></body></html>`);
        res.setHeader("Content-Type", "text/html"); res.end(html);
      });
    },
  };
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind(), harness],
    server: { host: "127.0.0.1", port: 5264, strictPort: false, hmr: false, proxy: { "/api": `http://127.0.0.1:${apiPort}` } } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  // (each made-up photo drawn here: a colour of its own and its label and clock, so a picture says which it is)
  const burst = Array.from({ length: 14 }, (_, i) => ({ label: `b${i + 1}`, day: "2026-12-17", takenAt: `11:${String(i).padStart(2, "0")}` }));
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
  }, [...PHOTOS, ...burst]);
  await p0.close();
  const pic = (label: string) => { const b = Buffer.from(drawn[label], "base64"); return { image: b, thumb: b, width: 1200, height: 900 }; };
  ken = await person("Ken");
  empty = await person("Empty");
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.name, picture: pic });
  let k = 100;
  for (const b of burst) await prisma.tripPhoto.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: ken.name, dayDate: b.day, takenAt: `${b.day}T${b.takenAt}`, shared: false, ...pic(b.label), createdAt: new Date(Date.parse("2026-12-22T00:00:00Z") + k++ * 1000) } });
  await note(ex.tripId, ken, "2026-12-16", "Hanoi", "We walked the old walls at dusk. STUB-KNOWS", "22:00");
  await prisma.sheetSyncConfig.create({ data: { tripId: ex.tripId, spreadsheetId: "", lastSyncAt: new Date(), lastSyncStatus: "success", tabMappings: { storySources: {
    tour: "Trailways", owner: "Jo", days: { "2026-12-16": { tour: "Trailways' printed day: arrive and settle in." }, "2026-12-17": { tour: "Trailways' printed day: the cooking class." } } } } } });
  nothingTrip = await trip(empty, "nothing", ["2026-12-16", "2026-12-17", "2026-12-18"]);
  laterTrip = await trip(ken, "later", ["2099-03-01", "2099-03-02", "2099-03-03"]);
  sofarTrip = await trip(ken, "so far", [-2, -1, 0, 1, 2].map(dayFromToday));
  await note(sofarTrip, ken, dayFromToday(-2), "Hanoi", "A slow first morning by the lake.");
}, 300_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  await new Promise((r) => api?.close(() => r(null)));
  await prisma.trip.deleteMany({ where: { id: { in: [ex?.tripId, nothingTrip, laterTrip, sofarTrip].filter(Boolean) } } });
  await prisma.traveler.deleteMany({ where: { id: { in: [ken?.id, empty?.id].filter(Boolean) } } });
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
const setStop = async (page: any, n: number) => {
  await page.locator("[data-story-len]").evaluate((el: HTMLInputElement, x: number) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, String(x)); el.dispatchEvent(new Event("input", { bubbles: true })); }, n);
  await pause(450);
};
const visible = (page: any): Promise<string[]> => page.evaluate(() => [...document.querySelectorAll("[data-story-view] .story-s")].filter((e) => (e as HTMLElement).checkVisibility()).map((e) => (e.textContent || "").trim()));
const tiles = (page: any): Promise<number> => page.evaluate(() => [...document.querySelectorAll("[data-story-view] [data-story-photo]")].filter((e) => (e as HTMLElement).checkVisibility()).length);
const sideways = (page: any): Promise<boolean> => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
const clean = async (page: any) => {
  const w: string = await page.evaluate(() => document.body.innerText);
  for (const r of FORBIDDEN) expect(w).not.toMatch(r);
  expect(await sideways(page)).toBe(false);
};
const view = (page: any, id: string) => page.evaluate(async (i: string) => (await fetch(`/api/trip-summaries/${i}`, { headers: { Authorization: `Bearer ${localStorage.getItem("wander_token")}` } })).json(), id);
const waitTold = (page: any, ms = 60_000) => page.waitForFunction(() => !document.querySelector("[data-story-status]") && !!document.querySelector("[data-story-bar]"), null, { timeout: ms }).then(() => pause(600));
const waitDone = async (page: any, id: string) => { for (let i = 0; i < 120 && (await view(page, id)).status !== "done"; i++) await pause(250); };
const more = async (page: any, open: boolean) => {
  if (((await page.locator("[data-story-more]").getAttribute("aria-expanded")) === "true") !== open) await page.locator("[data-story-more]").tap();
  if (open) await page.locator("[data-story-sheet]").waitFor({ timeout: 5000 });
  await pause(250);
};
/** The stretches' `told`, added: what the one line at the story's foot counts */
const sumTold = (v: any) => v.stretches.filter((s: any) => s.told).reduce((a: any, s: any) => ({
  notes: a.notes + s.told.notes, photosIn: a.photosIn + s.told.photosIn, photosAll: a.photosAll + s.told.photosAll,
  tour: a.tour || s.told.tour, tourName: a.tourName || s.told.tourName, background: a.background || s.told.background,
}), { notes: 0, photosIn: 0, photosAll: 0, tour: false, tourName: null, background: false });
/** The line at the story's foot, built here from `told` by the plan's rule (2.8, 2.14 e) */
const toldWords = (t: any, bg: boolean) => {
  const parts = ["the plan"];
  if (t.tour && t.tourName) parts.push(`${t.tourName}${/s$/.test(t.tourName) ? "'" : "'s"} days`);
  if (t.notes) parts.push(t.notes === 1 ? "your note" : `your ${t.notes} notes`);
  if (t.photosIn) parts.push(t.photosIn === t.photosAll ? `your ${t.photosIn} photos` : `${t.photosIn} of your ${t.photosAll} photos`);
  const out = [`Scout told this from ${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}.`, bg && t.background ? "Every sentence about your days comes from one of those." : "Every sentence comes from one of those."];
  if (bg && t.background) out.push("What it says about the places themselves is Scout's own knowledge.");
  const rest = t.photosAll - t.photosIn;
  if (rest > 0) out.push(rest === 1 ? "The other photo is still in Photos." : `The other ${rest} photos are still in Photos.`);
  return out.join(" ");
};

let SID = "";
let pg: any, ctx: any;

describe("at 402 pt, Ken's iPhone", () => {
  beforeAll(async () => { ({ context: ctx, page: pg } = await phone(ken, ex.tripId)); }, 60_000);
  afterAll(async () => { await ctx?.close(); });

  it("the ways in, before anything is told: the Notes row says what Scout does; the Photos row", async () => {
    await pg.goto(`${base}/photos`);
    await pg.locator('[data-summary-way-in="photos"]').waitFor({ timeout: 120_000 });
    expect(await text(pg, '[data-summary-way-in="photos"]')).toBe("Scout's story of your trip, with these photos ›");
    await pg.goto(`${base}/notes`);
    await pg.locator('[data-summary-way-in="notes"]').waitFor({ timeout: 60_000 });
    await pg.waitForFunction(() => (document.querySelector("[data-summary-way-in-line]")?.textContent || "").length > 0, null, { timeout: 15_000 });
    expect(await text(pg, '[data-summary-way-in="notes"] span')).toBe("Scout's story of your trip ›");
    expect(await text(pg, "[data-summary-way-in-line]")).toBe("Scout tells it from the plan, your notes and your photos.");
    await shot(pg, "01-notes-row-never-told-402");
  }, 180_000);

  it("the first open: the heading, two lines that say what Scout reads and looks at, one button, how long it takes", async () => {
    await pg.locator('[data-summary-way-in="notes"]').tap();
    await pg.locator("[data-story-intro]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-story-top] p")).toBe("Scout's story");
    expect(await text(pg, "[data-story-first] h1")).toBe("Your trip, as Scout tells it");
    expect(await text(pg, "[data-story-intro]")).toBe("Scout tells the story of your trip, from the plan, your notes and your photos. To do that, Scout reads your notes and looks at each of your photos. Your notes stay in Notes, word for word.");
    expect(await text(pg, "[data-story-tell]")).toBe("Tell the story of the trip");
    expect(await text(pg, "[data-story-tell-under]")).toBe("Four days take about seven minutes. You can leave and come back.");
    await clean(pg);
    await shot(pg, "02-first-open-402");
  }, 30_000);

  it("a tap tells it: the telling said in words, a stretch at a time, then the story at The story", async () => {
    process.env.SUMMARY_STUB_MS = "700";
    await pg.locator("[data-story-tell]").tap();
    await pg.waitForURL(/\/summaries\/[a-z0-9]+$/, { timeout: 20_000 });
    SID = new URL(pg.url()).pathname.split("/").pop() as string;
    await pg.locator("[data-story-status]").waitFor({ timeout: 10_000 });
    expect(await text(pg, "[data-story-status] p")).toBe("Scout is telling Dec 16 to 21 now. It takes about 11 minutes. You can leave and come back.");
    expect(await pg.locator("[data-story-telling-lines]").count()).toBe(1);
    await clean(pg);
    await shot(pg, "03-telling-402");
    await waitTold(pg);
    process.env.SUMMARY_STUB_MS = "0";
    expect(await text(pg, "[data-story-stop]")).toBe("The story");
    expect(await pg.locator("[data-story-len]").inputValue()).toBe("3");
    expect(await text(pg, '[data-stretch="s:2026-12-16"] h2')).toBe("Hanoi and Ha Long Bay");
    expect(await text(pg, '[data-stretch="s:2026-12-16"] h2 + p')).toBe("Wednesday Dec 16 to Saturday Dec 19");
    expect(await text(pg, '[data-day="2026-12-16"] .story-marker')).toBe("Wednesday, Dec 16 · Hanoi");
    const vis = await visible(pg);
    expect(vis.some((t) => /had more after that/.test(t))).toBe(false);
    expect(vis).toContain("The old walls were built in the nineteenth century.");
    const v = await view(pg, SID);
    expect(v.stretches[0].told.photosIn).toBeLessThan(v.stretches[0].told.photosAll);
    // (what Scout told it from: once, at the story's foot, the stretches' counts added; never under each stretch)
    expect(await pg.locator("[data-story-told]").count()).toBe(1);
    expect(await pg.locator("[data-stretch] [data-story-told]").count()).toBe(0);
    expect(await text(pg, "[data-story-told]")).toBe(toldWords(sumTold(v), true));
    await clean(pg);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await shot(pg, "04-told-402");
  }, 90_000);

  it("the five stops by name; a sentence being read stays put; the swap between Short and The story keeps the day", async () => {
    const mark = () => pg.evaluate(() => {
      document.querySelectorAll("[data-held]").forEach((e) => e.removeAttribute("data-held"));
      const top = document.querySelector("[data-story-top]")!.getBoundingClientRect().bottom;
      const s = [...document.querySelectorAll("[data-story-view] .story-s:not([hidden])")].find((e) => { const r = e.getBoundingClientRect(); return r.width && r.bottom > top + 4 && r.top < innerHeight - 140; })!;
      s.setAttribute("data-held", "");
      return s.getBoundingClientRect().top;
    });
    const held = () => pg.evaluate(() => document.querySelector("[data-held]")?.getBoundingClientRect().top ?? null);
    const dayTop = () => pg.evaluate(() => document.querySelector('[data-story-view] [data-day="2026-12-18"]')?.getBoundingClientRect().top ?? null);
    const toDay = (gap: number) => pg.evaluate((g: number) => { const d = document.querySelector('[data-day="2026-12-18"]')!; window.scrollTo(0, window.scrollY + d.getBoundingClientRect().top - g); }, gap);
    await toDay(260); await pause(300);
    let top = await mark();
    await setStop(pg, 4);
    expect(Math.abs((await held()) - top)).toBeLessThan(2);
    expect(await text(pg, "[data-story-stop]")).toBe("Longer");
    expect((await visible(pg)).some((t) => /had more after that/.test(t))).toBe(true);
    top = await mark();
    await setStop(pg, 5);
    expect(Math.abs((await held()) - top)).toBeLessThan(2);
    expect(await text(pg, "[data-story-stop]")).toBe("Everything");
    await shot(pg, "05-everything-402");
    await setStop(pg, 3);
    await toDay(200); await pause(300);
    let before = await dayTop();
    await setStop(pg, 2); await pause(400);
    expect(Math.abs((await dayTop()) - before)).toBeLessThan(2);
    expect(await text(pg, "[data-story-stop]")).toBe("Short");
    const s2 = await visible(pg);
    expect(s2.some((t) => /, in a line\.$/.test(t)) && s2.some((t) => !/, in a line\.$/.test(t))).toBe(true);
    await setStop(pg, 1);
    const s1 = await visible(pg);
    expect(s1.length).toBeGreaterThan(0);
    expect(s1.every((t) => /, in a line\.$/.test(t))).toBe(true);
    expect(await text(pg, "[data-story-stop]")).toBe("A line a day");
    await shot(pg, "06-a-line-a-day-402");
    await toDay(200); await pause(300);
    before = await dayTop();
    await setStop(pg, 3); await pause(400);
    expect(Math.abs((await dayTop()) - before)).toBeLessThan(2);
    expect(await text(pg, "[data-story-stop]")).toBe("The story");
  }, 60_000);

  it("More: Photos, About the places and Voice; at A line a day the switch is greyed and says where it works", async () => {
    await pg.evaluate(() => window.scrollTo(0, 0));
    await more(pg, true);
    const sheet = await text(pg, "[data-story-sheet]");
    for (const w of ["Photos", "One a day", "Scout's choice", "Every photo", "About the places", "What Scout knows about the places you were.", "Voice", "Plain", "Lively"]) expect(sheet).toContain(w);
    expect(await pg.locator('[data-story-photo-mode="scout"]').getAttribute("aria-pressed")).toBe("true");
    expect(await pg.locator('[data-story-voice="plain"]').getAttribute("aria-pressed")).toBe("true");
    await clean(pg);
    await shot(pg, "07-more-402");
    await more(pg, false);
    await setStop(pg, 1);
    await more(pg, true);
    expect(await text(pg, "[data-story-bg-row] .c")).toBe("In the story and longer.");
    expect(await pg.locator("[data-story-bg]").getAttribute("aria-disabled")).toBe("true");
    await shot(pg, "08-more-at-a-line-a-day-402");
    await more(pg, false);
    await setStop(pg, 3);
  }, 30_000);

  it("the three photo stops: every photo of the days, one a day, Scout's choice", async () => {
    const v = await view(pg, SID);
    const all = v.stretches.reduce((n: number, s: any) => n + s.photosAll.length, 0);
    const scout = await tiles(pg);
    await more(pg, true);
    await pg.locator('[data-story-photo-mode="every"]').tap(); await pause(400);
    expect(await tiles(pg)).toBe(all);
    expect(all).toBeGreaterThan(scout);
    await pg.locator('[data-story-photo-mode="one"]').tap(); await pause(400);
    expect(await tiles(pg)).toBe(v.stretches.flatMap((s: any) => s.blocks.filter((b: any) => b.type === "day" && b.photo)).length);
    await pg.locator('[data-story-photo-mode="scout"]').tap(); await pause(300);
    await more(pg, false);
    expect(await tiles(pg)).toBe(scout);
  }, 30_000);

  it("About the places off: Scout's own knowledge goes, and the line at the story's foot no longer speaks of it", async () => {
    await more(pg, true);
    await pg.locator("[data-story-bg]").tap(); await pause(400);
    expect(await pg.locator("[data-story-bg]").getAttribute("aria-checked")).toBe("false");
    expect(await visible(pg)).not.toContain("The old walls were built in the nineteenth century.");
    expect(await text(pg, "[data-story-told]")).not.toContain("Scout's own knowledge");
    await pg.locator("[data-story-bg]").tap(); await pause(300);
    await more(pg, false);
    expect(await visible(pg)).toContain("The old walls were built in the nineteenth century.");
  }, 30_000);

  it("a photo opens over the story's photos, steps to the next and closes on the story", async () => {
    await pg.evaluate(() => window.scrollTo(0, 0));
    await pg.locator("[data-story-view] [data-story-photo]").first().tap();
    await pg.locator('[aria-modal="true"]').waitFor({ timeout: 8000 });
    expect(await pg.locator('[aria-modal="true"]').innerText()).toMatch(/1 of \d+/);
    await shot(pg, "09-photo-open-402");
    await pg.keyboard.press("ArrowRight"); await pause(300);
    expect(await pg.locator('[aria-modal="true"]').innerText()).toMatch(/2 of \d+/);
    await pg.keyboard.press("Escape"); await pause(400);
    expect(await pg.locator('[aria-modal="true"]').count()).toBe(0);
    expect(new URL(pg.url()).pathname).toBe(`/summaries/${SID}`);
  }, 30_000);

  it("under a day's telling, its notes fold open word for word with their written time", async () => {
    const t = pg.locator('[data-day="2026-12-16"] [data-story-notes-toggle]');
    expect(await t.innerText()).toBe("Your 3 notes from this day ›");
    await t.tap(); await pause(300);
    const n = await text(pg, '[data-day="2026-12-16"] [data-story-notes]');
    expect(n).toContain("First night. We walked around the lake after dinner");
    expect(n).toContain("9:40 PM");
    await shot(pg, "10-notes-fold-402");
    await t.tap();
  }, 30_000);

  it("Lively: not yet told, telling with the plain telling still readable, told", async () => {
    process.env.SUMMARY_STUB_MS = "400";
    await more(pg, true);
    await pg.locator('[data-story-voice="lively"]').tap(); await pause(300);
    expect(await text(pg, "[data-story-lively-line]")).toBe("Scout tells your story again with more life. Four days take about seven minutes.");
    expect(await text(pg, "[data-story-tell-lively]")).toBe("Tell it lively");
    expect((await visible(pg)).some((t) => / spent (Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\b/.test(t))).toBe(true);
    await shot(pg, "11-lively-not-yet-402");
    await pg.locator("[data-story-tell-lively]").tap();
    await pg.waitForFunction(() => (document.querySelector("[data-story-lively-line]")?.textContent || "").startsWith("Scout is telling it lively now"), null, { timeout: 10_000 });
    expect(await text(pg, "[data-story-lively-line]")).toBe("Scout is telling it lively now. You can keep reading.");
    await more(pg, false);
    expect(await text(pg, "[data-story-lively-now]")).toBe("Scout is telling it lively now. You can keep reading.");
    expect((await visible(pg)).some((t) => / spent (Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\b/.test(t))).toBe(true);
    await pg.waitForFunction(() => document.querySelectorAll('[data-stretch][data-voice="lively"]').length === 2 && !document.querySelector("[data-story-lively-now]"), null, { timeout: 60_000 });
    process.env.SUMMARY_STUB_MS = "0";
    expect((await visible(pg)).some((t) => /^On Wednesday, /.test(t))).toBe(true);
    await shot(pg, "12-lively-told-402");
    await more(pg, true);
    expect(await pg.locator("[data-story-lively-line]").count()).toBe(0);
    await pg.locator('[data-story-voice="plain"]').tap();
    await more(pg, false);
    expect((await visible(pg)).some((t) => / spent (Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\b/.test(t))).toBe(true);
  }, 90_000);

  it("two more days over: said after the story, on the Notes row, and told with one tap", async () => {
    await addDay(ex.tripId, "2026-12-22", "Hué");
    await addDay(ex.tripId, "2026-12-23", "Hué");
    await note(ex.tripId, ken, "2026-12-22", "Hué", "Rain again, and a long lunch by the river.");
    await note(ex.tripId, ken, "2026-12-23", "Hué", "The tombs in the morning, quiet and green.");
    await pg.reload();
    await pg.locator("[data-story-tell-more]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-story-more-days] p")).toBe("2 more days are over since Scout told this.");
    expect(await text(pg, "[data-story-tell-more]")).toBe("Tell those days");
    // (what a person sees first is the story: the line comes after the last stretch)
    const order = await pg.evaluate(() => { const a = document.querySelector('[data-stretch="s:2026-12-20"]')!, b = document.querySelector("[data-story-more-days]")!; return !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING); });
    expect(order).toBe(true);
    await shot(pg, "13-more-days-402");
    await pg.goto(`${base}/notes`);
    await pg.waitForFunction(() => /Told through/.test(document.querySelector("[data-summary-way-in-line]")?.textContent || ""), null, { timeout: 20_000 });
    expect(await text(pg, "[data-summary-way-in-line]")).toBe("Told through Monday, Dec 21. 2 more days are over.");
    await pg.goto(`${base}/summaries/${SID}`);
    await pg.locator("[data-story-tell-more]").waitFor({ timeout: 20_000 });
    process.env.SUMMARY_STUB_MS = "500";
    await pg.locator("[data-story-tell-more]").tap();
    await pg.locator("[data-story-status]").waitFor({ timeout: 10_000 });
    expect(await text(pg, "[data-story-status] p")).toBe("Scout is telling Dec 22 to 23 now. It takes about 4 minutes. You can leave and come back.");
    const p2 = await ctx.newPage();
    await p2.goto(`${base}/notes`);
    await p2.waitForFunction(() => (document.querySelector("[data-summary-way-in-line]")?.textContent || "") === "Scout is telling it now.", null, { timeout: 15_000 });
    await p2.close();
    await waitTold(pg);
    process.env.SUMMARY_STUB_MS = "0";
    await waitDone(pg, SID);
    expect(await text(pg, '[data-stretch="s:2026-12-22"] h2')).toBe("Hué");
    expect(await text(pg, '[data-stretch="s:2026-12-22"] h2 + p')).toBe("Tuesday Dec 22 to Wednesday Dec 23");
  }, 120_000);

  it("stopped partway: said with Try again, which tells the rest", async () => {
    const v = await latest(SID);
    const secs = v.sections as any[];
    const last = secs[secs.length - 1];
    const n = await prisma.tripSummaryVersion.create({ data: { summaryId: SID, number: v.number + 1, status: "writing", how: "new-days", sections: secs.map((x: any) => (x.key === last.key ? { ...x, state: "writing", blocks: [], short: null, told: null } : x)), leftOut: [], noteIds: [], photoIds: [] } });
    await prisma.$executeRaw`UPDATE trip_summary_versions SET updated_at = now() - interval '7 minutes' WHERE id = ${n.id}`;
    await pg.reload();
    await pg.locator("[data-story-rest]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-story-status] p")).toBe("Scout stopped partway through Dec 22 to 23.");
    expect(await text(pg, "[data-story-rest]")).toBe("Try again");
    expect(await pg.locator("[data-story-telling-lines]").count()).toBe(0);
    await clean(pg);
    await shot(pg, "14-stopped-402");
    await pg.locator("[data-story-rest]").tap();
    await waitTold(pg);
    await waitDone(pg, SID);
    expect(await pg.locator('[data-stretch="s:2026-12-22"]').count()).toBe(1);
  }, 90_000);

  it("a note added to told days: that stretch has changed, with its button; the Notes row says so", async () => {
    await note(ex.tripId, ken, "2026-12-17", "Hanoi", "A second coffee by the lake.", "19:00");
    await pg.reload();
    await pg.locator('[data-story-changed="s:2026-12-16"]').waitFor({ timeout: 20_000 });
    expect(await text(pg, '[data-story-changed="s:2026-12-16"] p')).toBe("Your notes or photos from these days have changed since Scout told them.");
    expect(await text(pg, '[data-story-changed="s:2026-12-16"] button')).toBe("Tell these days again");
    await shot(pg, "15-changed-402");
    await pg.goto(`${base}/notes`);
    await pg.waitForFunction(() => /changed/.test(document.querySelector("[data-summary-way-in-line]")?.textContent || ""), null, { timeout: 20_000 });
    expect(await text(pg, "[data-summary-way-in-line]")).toBe("Your notes or photos have changed since Scout told it.");
    await pg.goto(`${base}/summaries/${SID}`);
  }, 60_000);

  it("a day Scout couldn't tell: said with Try again, and offered once", async () => {
    await addDay(ex.tripId, "2026-12-24", "Hué");
    await note(ex.tripId, ken, "2026-12-24", "Hué", "STUB-BROKEN");
    await pg.reload();
    await pg.locator("[data-story-tell-more]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-story-more-days] p")).toBe("1 more day is over since Scout told this.");
    expect(await text(pg, "[data-story-tell-more]")).toBe("Tell that day");
    process.env.SUMMARY_STUB_MS = "500";
    await pg.locator("[data-story-tell-more]").tap();
    await pg.locator("[data-story-status]").waitFor({ timeout: 10_000 });
    expect(await text(pg, "[data-story-status] p")).toBe("Scout is telling Dec 24 now.");
    await pg.locator("[data-story-couldnt]").waitFor({ timeout: 60_000 });
    process.env.SUMMARY_STUB_MS = "0";
    await pause(600);
    expect(await text(pg, "[data-story-couldnt] p")).toBe("Scout couldn't tell Dec 24 this time. The rest of your story is as it was.");
    expect(await text(pg, "[data-story-couldnt] button")).toBe("Try again");
    expect(await pg.locator("[data-story-more-days]").count()).toBe(0);
    await clean(pg);
    await shot(pg, "16-couldnt-402");
  }, 90_000);

  it("Lively that couldn't be told, with none before: the plain telling shows, said once, with Try again", async () => {
    await waitDone(pg, SID);
    const v = await latest(SID);
    await prisma.tripSummaryVersion.update({ where: { id: v.id }, data: { sections: (v.sections as any[]).map((x: any) => (x.key === "s:2026-12-20" ? { ...x, lively: { state: "couldnt", why: "check", blocks: [], short: null, told: null, at: new Date().toISOString() } } : x)) } });
    await pg.reload();
    await pg.locator("[data-story-bar]").waitFor({ timeout: 20_000 });
    await more(pg, true);
    await pg.locator('[data-story-voice="lively"]').tap();
    await more(pg, false);
    await pg.locator('[data-story-lively-couldnt="s:2026-12-20"]').waitFor({ timeout: 5000 });
    expect(await text(pg, '[data-story-lively-couldnt="s:2026-12-20"] p')).toBe("Scout couldn't tell Dec 20 to 21 this time. The rest of your story is as it was.");
    expect(await text(pg, '[data-story-lively-couldnt="s:2026-12-20"] button')).toBe("Try again");
    expect(await pg.locator('[data-stretch="s:2026-12-20"]').getAttribute("data-voice")).toBe("plain");
    expect(await pg.locator('[data-story-lively-couldnt="s:2026-12-24"]').count()).toBe(0);
    await shot(pg, "17-lively-couldnt-402");
    await more(pg, true);
    await pg.locator('[data-story-voice="plain"]').tap();
    await more(pg, false);
    expect(errors).toEqual([]);
  }, 60_000);
});

describe("the other first opens", () => {
  it("nothing to tell from: what Scout needs, and a note offered; no model call", async () => {
    const { context, page } = await phone(empty, nothingTrip);
    await page.goto(`${base}/summaries`);
    await page.locator('[data-story-none="nothing"]').waitFor({ timeout: 60_000 });
    expect(await text(page, '[data-story-none="nothing"]')).toBe("Scout tells the story from what you wrote and what you photographed. Write a note or add a photo on any day, and Scout has a story to tell.");
    expect(await text(page, "[data-story-first] button")).toBe("Write a note ›");
    await clean(page);
    await shot(page, "18-nothing-402");
    expect(await prisma.tripSummary.count({ where: { travelerId: empty.id } })).toBe(0);
    await context.close();
  }, 90_000);
  it("no finished day yet", async () => {
    const { context, page } = await phone(ken, laterTrip);
    await page.goto(`${base}/summaries`);
    await page.locator('[data-story-none="no-day"]').waitFor({ timeout: 60_000 });
    expect(await text(page, '[data-story-none="no-day"]')).toBe("Scout tells each day once it is over. Come back tomorrow.");
    await context.close();
  }, 90_000);
  it("the trip under way: Tell the story so far", async () => {
    const { context, page } = await phone(ken, sofarTrip);
    await page.goto(`${base}/summaries`);
    await page.locator("[data-story-tell]").waitFor({ timeout: 60_000 });
    expect(await text(page, "[data-story-intro]")).toBe("Scout tells the story of your trip so far, from the plan, your notes and your photos. To do that, Scout reads your notes and looks at each of your photos. Your notes stay in Notes, word for word.");
    expect(await text(page, "[data-story-tell]")).toBe("Tell the story so far");
    await shot(page, "19-so-far-402");
    await context.close();
  }, 90_000);
});

describe("at 375 pt, the smallest iPhone", () => {
  it("the first open, the story at each stop, More and every photo: nothing scrolls sideways", async () => {
    const f = await phone(ken, sofarTrip, 375, 667);
    await f.page.goto(`${base}/summaries`);
    await f.page.locator("[data-story-tell]").waitFor({ timeout: 60_000 });
    await clean(f.page);
    await shot(f.page, "20-first-open-375");
    await f.context.close();
    const { context, page } = await phone(ken, ex.tripId, 375, 667);
    await page.goto(`${base}/summaries/${SID}`);
    await page.locator("[data-story-bar]").waitFor({ timeout: 60_000 });
    await pause(600);
    await clean(page);
    await shot(page, "21-told-375");
    for (const n of [1, 2, 4, 5]) { await setStop(page, n); expect(await sideways(page)).toBe(false); }
    await setStop(page, 3);
    await more(page, true);
    await clean(page);
    await shot(page, "22-more-375");
    await page.locator('[data-story-photo-mode="every"]').tap();
    await more(page, false);
    expect(await sideways(page)).toBe(false);
    await context.close();
    expect(errors).toEqual([]);
  }, 120_000);
});
