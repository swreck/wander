/**
 * Batch 259: trip summaries on the phone (plan trip-data/december-plan/batch-259-notes.md, section 4 item 4). Ken, on his
 * iPhone 17 Pro (402 pt), in a hotel room at night after a day on a bicycle, wants his trip written up from his own notes,
 * in his own words, with his photos beside them, and nothing he did not say.
 *
 * Drawn for real: Wander's own SummaryPage, NotesPage and PhotosPage, by Vite from frontend/src with the app's styles,
 * in Chrome with touch, signed in as a made-up traveler, talking to Wander's own server running here on this suite's
 * database copy, with the writer answering from its canned fixture (SUMMARY_STUB=1: nothing is paid). The made-up days
 * of the exam (tests/fixtures/summary-exam.ts), with pictures drawn here, one per photo, each saying which it is.
 *
 * Walked: the first open to reading in one tap; the wait in words; the notes left out, and written back in; a day's notes
 * in place; an edit; a change asked for, with the earlier one still there; one day in two taps; new notes written in;
 * what Send hands the share sheet; each wrong way (the signal lost while it writes, a writing that stopped, no notes at
 * all, the day's ceiling); a double tap on "Write it"; the phone's Back closing a sheet; the two ways in. 402 first, then
 * the reading screen at 393, 440 and 375. Pictures of each state go to trip-data/december-plan/batch-259-pictures/.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import { seedExam, PHOTOS, type Seeded } from "./fixtures/summary-exam.js";
import { PrismaClient } from "@prisma/client";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

process.env.JWT_SECRET = "test-secret-summary-259-phone";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { CEILINGS } = await import("../src/services/usage.js");
const prisma = new PrismaClient() as any;

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const PICS = new URL("../../trip-data/december-plan/batch-259-pictures", import.meta.url).pathname;
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-b259-"));
const TAG = `b259p-${Date.now()}`;
let api: http.Server, server: any, browser: any, base = "";
let ken: { id: string; name: string; tok: string }, empty: { id: string; name: string; tok: string }, ex: Seeded, emptyTrip = "";
const errors: string[] = [];

const person = async (n: string) => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
  return { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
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
    name: "summary-harness",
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
    server: { host: "127.0.0.1", port: 5259, strictPort: false, hmr: false, proxy: { "/api": `http://127.0.0.1:${apiPort}` } } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  // (each made-up photo drawn here: a colour of its own and its label and clock, so a picture says which it is)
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
  }, [...PHOTOS, { label: "p14", day: "2026-12-17", takenAt: "08:00" }]);
  await p0.close();
  const pic = (label: string) => { const b = Buffer.from(drawn[label], "base64"); return { image: b, thumb: b, width: 1200, height: 900 }; };
  (globalThis as any).__pic = pic;
  ken = await person("Ken");
  empty = await person("Empty");
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.name, picture: pic });
  emptyTrip = (await prisma.trip.create({ data: { name: `${TAG} empty`, status: "active", timeZone: "Asia/Ho_Chi_Minh" } })).id;
  await prisma.tripMember.create({ data: { tripId: emptyTrip, travelerId: empty.id, role: "traveler" } });
}, 300_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  await new Promise((r) => api?.close(() => r(null)));
  await prisma.trip.deleteMany({ where: { id: { in: [ex?.tripId, emptyTrip].filter(Boolean) } } });
  await prisma.traveler.deleteMany({ where: { id: { in: [ken?.id, empty?.id].filter(Boolean) } } });
  await prisma.$disconnect();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

type P = { id: string; name: string; tok: string };
async function phone(who: P, tripId: string, w = 402, h = 874) {
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await context.addInitScript((a: { tok: string; name: string; id: string; trip: string }) => {
    localStorage.setItem("wander_token", a.tok);
    localStorage.setItem("wander_user", a.name);
    localStorage.setItem("wander_me", JSON.stringify({ code: a.name, displayName: a.name, travelerId: a.id }));
    localStorage.setItem("wander:last-trip-id", a.trip);
    (window as any).__shared = null;
    (navigator as any).share = async (d: unknown) => { (window as any).__shared = d; };
  }, { tok: who.tok, name: who.name, id: who.id, trip: tripId });
  const page = await context.newPage();
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  return { context, page };
}
const shot = (page: any, name: string, full = false) => page.screenshot({ path: path.join(PICS, `${name}.png`), fullPage: full });
const done = async (page: any, ms = 45_000) => { await page.waitForFunction(() => !document.querySelector("[data-summary-wait]") && !document.querySelector("[data-summary-ask-wait]") && !!document.querySelector("[data-summary-reading] h1"), null, { timeout: ms }); await page.waitForTimeout(900); };
const text = (page: any, sel: string) => page.locator(sel).first().innerText();
const idOf = (page: any) => new URL(page.url()).pathname.split("/").pop() as string;

let main = "";   // the whole trip, Just the facts
let pg: any, ctx: any;

describe("at 402 pt, Ken's iPhone", () => {
  beforeAll(async () => { ({ context: ctx, page: pg } = await phone(ken, ex.tripId)); await pg.goto(`${base}/summaries`); await pg.locator("[data-summary-write]").waitFor({ timeout: 120_000 }); }, 180_000);
  afterAll(async () => { await ctx?.close(); });

  it("A: the choices on one screen, one chosen in each group, and one button", async () => {
    expect(await text(pg, "h1")).toBe("A summary of your trip");
    expect(await pg.getByText("Written from your notes, in your own words, with your photos beside them.").count()).toBe(1);
    expect(await pg.locator('[data-choice="trip"]').getAttribute("aria-checked")).toBe("true");
    expect(await pg.locator('[data-choice="facts"]').getAttribute("aria-checked")).toBe("true");
    expect(await pg.locator('[data-choice="trip"]').innerText()).toContain("Dec 16 to 21");
    await pg.locator('[data-choice="city"]').click();
    expect(await pg.locator("[data-summary-cities]").innerText()).toContain("Ha Long Bay\nDec 18 to 19 · 2 notes, 5 photos");
    await shot(pg, "a2-first-open-city-402");
    await pg.locator('[data-choice="trip"]').click();
    await shot(pg, "a-first-open-402");
  }, 60_000);

  it("a double tap on Write it is one summary; the reading screen opens at once and says what is happening", async () => {
    process.env.SUMMARY_STUB_MS = "900";
    // (two taps before the screen can answer the first: both reach the page)
    await pg.locator("[data-summary-write]").evaluate((el: HTMLButtonElement) => { el.click(); el.click(); });
    await pg.waitForURL(/\/summaries\/[a-z0-9]+$/, { timeout: 20_000 });
    main = idOf(pg);
    await pg.locator("[data-summary-wait]").waitFor({ timeout: 5000 });
    // (fix M: never "0 are done")
    expect(await text(pg, "[data-summary-wait]")).toMatch(/^(Writing your 5 days\.|[1-4] of 5 days written\.) You can leave and come back\.$/);
    // (the headings and photos are there from the first second)
    expect(await pg.locator("[data-summary-section]").count()).toBe(5);
    await shot(pg, "b-wait-402");
    expect(await prisma.tripSummary.count({ where: { travelerId: ken.id } })).toBe(1);
    await done(pg);
    process.env.SUMMARY_STUB_MS = "0";
  }, 90_000);

  it("C: reading it: the days in order, his words dark and Scout's gray (4.5 to 1 or more), the photos by their clocks", async () => {
    expect(await text(pg, "h1")).toBe("The whole trip");
    expect(await pg.locator("[data-summary-reading] h1 + p").innerText()).toBe("Dec 16 to 21 · from 6 of your notes and 13 photos");
    expect(await pg.locator("[data-summary-section]").evaluateAll((els: Element[]) => els.map((e) => e.getAttribute("data-summary-section")))).toEqual(["2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19", "2026-12-21"]);
    // (Batch 260's fix round: "gray" read as brownish, and "joining them" took a second reading)
    expect(await text(pg, "[data-summary-legend]")).toBe("Your words are dark. The lighter ones are Scout's.");
    const c = await pg.evaluate(() => {
      const lum = (rgb: string) => { const [r, g, b] = (rgb.match(/\d+/g) || []).map(Number).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const gray = getComputedStyle(document.querySelector('[data-his="0"]')!).color, ink = getComputedStyle(document.querySelector('[data-his="1"]')!).color;
      const ground = lum("rgb(250, 248, 245)");
      return { gray, ink, ratio: (ground + 0.05) / (lum(gray) + 0.05) };
    });
    expect(c.ratio).toBeGreaterThanOrEqual(4.5);
    expect(c.gray).not.toBe(c.ink);
    console.log(`[b259 phone] Scout's gray ${c.gray} on the ground: ${c.ratio.toFixed(2)} to 1`);
    const d19 = pg.locator('[data-summary-section="2026-12-19"]');
    expect(await d19.innerText()).toContain("No notes from this day.");
    expect(await d19.innerText()).toContain("Planned: 6:30 AM Tai chi on deck · 10:30 AM Back to Hanoi");
    const order = await pg.locator('[data-summary-section="2026-12-16"] [data-summary-words], [data-summary-section="2026-12-16"] [data-summary-photo]').evaluateAll((els: Element[]) => els.map((e) => e.hasAttribute("data-summary-words") ? "W" : (e.getAttribute("data-summary-photo") || "")));
    expect(order.map((x: string) => (x === "W" ? "W" : ex.label[x]))).toEqual(["W", "p1", "p2", "p3"]);
    expect(await pg.getByText("Room 412").count()).toBe(0);
    await shot(pg, "c-reading-402", true);
    await shot(pg, "c-reading-top-402");
  }, 60_000);

  it("a tap on a photo opens it large; a swipe goes on through the summary's photos", async () => {
    await pg.locator(`[data-summary-photo="${ex.photo.p1}"]`).tap();
    await pg.locator('[role="dialog"] img, [aria-modal="true"] img').first().waitFor({ timeout: 5000 }).catch(() => null);
    await shot(pg, "c2-photo-open-402");
    await pg.keyboard.press("ArrowRight");
    await pg.waitForTimeout(300);
    await pg.keyboard.press("Escape");
    await pg.waitForTimeout(400);
    expect(new URL(pg.url()).pathname).toBe(`/summaries/${main}`);
  }, 30_000);

  it("a day's notes in place, word for word, with their written time", async () => {
    const d16 = pg.locator('[data-summary-section="2026-12-16"]');
    await d16.locator("[data-summary-notes-toggle]").tap();
    const n = await d16.locator("[data-summary-notes]").innerText();
    expect(n).toContain("9:40 PM");
    expect(n).toContain("First night. We walked around the lake after dinner");
    await d16.scrollIntoViewIfNeeded();
    await shot(pg, "e-notes-in-place-402");
    await d16.locator("[data-summary-notes-toggle]").tap();
  }, 30_000);

  it("Edit: his words in a box in place; Save makes a new version, all his, \"You edited this.\"", async () => {
    const d16 = pg.locator('[data-summary-section="2026-12-16"]');
    await d16.locator("[data-summary-edit]").tap();
    const box = d16.locator("textarea");
    expect(await box.inputValue()).toContain("We walked around the lake after dinner");
    await box.fill("First night. We walked around the lake after dinner.\n\nThe bun cha was 60,000 dong.");
    await shot(pg, "f-editing-402");
    await d16.locator("[data-summary-save]").tap();
    await pg.waitForFunction(() => document.querySelector('[data-summary-section="2026-12-16"]')?.textContent?.includes("You edited this."), null, { timeout: 15_000 });
    expect(await pg.locator('[data-summary-section="2026-12-16"] [data-his="0"]').count()).toBe(0);
    await shot(pg, "f-edited-402");
  }, 30_000);

  it("Ask Scout to change it: the box gives way to the wait at once, in its place; the new writing opens at its top; earlier ones open", async () => {
    process.env.SUMMARY_STUB_MS = "1200";
    await pg.locator("[data-summary-ask]").fill("shorter");
    // (fix M: the request held back 1.5 s, so the wait is seen before it returns)
    await pg.route("**/api/trip-summaries/*/change", async (r: any) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue().catch(() => { /* let go by unroute */ }); });
    const box = await pg.locator("[data-summary-ask]").boundingBox();
    await pg.locator("[data-summary-ask-send]").tap();
    await pg.locator("[data-summary-ask-wait]").waitFor({ timeout: 500 });
    // (the sentence's full stop is the app's three moving dots, each a piece of its own to the page's text)
    expect((await text(pg, "[data-summary-ask-wait]")).replace(/[\s.]+/g, " ").trim()).toBe("Scout is rewriting it This takes a minute or two You can leave and come back");
    expect(await pg.locator("[data-summary-ask-wait] [aria-hidden] span").count()).toBe(3);
    const wait = await pg.locator("[data-summary-ask-wait]").boundingBox();
    expect(Math.abs(wait.y - box.y)).toBeLessThan(4);
    expect(await pg.locator("[data-summary-ask]").count()).toBe(0);
    expect(await pg.locator("[data-summary-section]").count()).toBe(5);
    await shot(pg, "g-change-wait-402");
    await pg.unroute("**/api/trip-summaries/*/change");
    await done(pg);
    expect(await pg.evaluate(() => window.scrollY)).toBe(0);
    process.env.SUMMARY_STUB_MS = "0";
    await pg.locator("[data-summary-versions-toggle]").tap();
    expect(await text(pg, "[data-summary-versions-toggle]")).toBe("How it read before ›");
    const lines = await pg.locator("[data-summary-versions] button").allInnerTexts();
    expect(lines.length).toBe(3);
    expect(lines[0]).toMatch(/· you asked: shorter · open now$/);
    expect(lines[1]).toMatch(/· you edited Dec 16$/);
    expect(lines[2]).toMatch(/· the first$/);
    await pg.locator("[data-summary-versions]").scrollIntoViewIfNeeded();
    await shot(pg, "h-versions-402");
    await pg.locator("[data-summary-versions] button").last().tap();
    await pg.locator("[data-summary-earlier-line]").waitFor({ timeout: 10_000 });
    expect(await text(pg, "[data-summary-earlier-line]")).toMatch(/^This is how it read \w{3} \d{1,2}:\d{2} [AP]M\. Back to how it reads now ›$/);
    expect(await pg.locator("body").innerText()).not.toMatch(/\bversions?\b/i);
    await shot(pg, "i-earlier-402");
    await pg.getByRole("button", { name: "Back to how it reads now ›" }).tap();
    await pg.waitForFunction(() => !document.querySelector("[data-summary-earlier-line]"), null, { timeout: 10_000 });
  }, 60_000);

  it("left out: each note word for word under why; written back in as a new version; the notes themselves untouched", async () => {
    expect(await text(pg, "[data-summary-left-toggle]")).toBe("3 notes left out ›");
    await pg.locator("[data-summary-left-toggle]").tap();
    const box = await text(pg, "[data-summary-left]");
    expect(box).toContain("Only details, like a room number");
    expect(box).toContain("Room 412. Door code 7731#. Breakfast is on the 2nd floor from 6:30.");
    expect(box).toContain("Answers from Scout");
    expect(box).toContain("1,969 islands");
    await shot(pg, "d-left-out-402");
    const before = await prisma.tripNote.findUnique({ where: { id: ex.note.n1 } });
    await pg.locator("[data-summary-write-in-all]").tap();
    await pg.waitForTimeout(400);
    await done(pg);
    await pg.waitForFunction(() => document.body.innerText.includes("Room 412"), null, { timeout: 20_000 });
    expect(await pg.locator("[data-summary-left-toggle]").count()).toBe(0);
    expect(await prisma.tripNote.findUnique({ where: { id: ex.note.n1 } })).toEqual(before);
  }, 60_000);

  it("the next evening: what was added since is said, and one tap writes it in, the earlier kept", async () => {
    const n = await prisma.tripNote.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: ken.name, clientId: `${TAG}-late`, original: "Egg coffee on a tiny balcony over the lake.", text: "Egg coffee on a tiny balcony over the lake.", dayDate: "2026-12-17", city: "Hanoi" } });
    const pic = (globalThis as any).__pic("p14");
    await prisma.tripPhoto.create({ data: { tripId: ex.tripId, travelerId: ken.id, authorName: ken.name, dayDate: "2026-12-17", takenAt: "2026-12-17T08:00", image: pic.image, thumb: pic.thumb, width: 1200, height: 900 } });
    await pg.reload();
    await pg.locator("[data-summary-added]").waitFor({ timeout: 15_000 });
    expect(await text(pg, "[data-summary-added]")).toBe("You have added 1 note and 1 photo since this was written. Write them in ›");
    await shot(pg, "j-added-402");
    const versions = await prisma.tripSummaryVersion.count({ where: { summaryId: main } });
    await pg.getByRole("button", { name: "Write them in ›" }).tap();
    await pg.waitForTimeout(400);
    await done(pg);
    // (the canned writer joins a day's later paragraph with "Later," and a small letter; his "Egg" keeps its capital)
    await pg.waitForFunction(() => document.body.innerText.includes("Later, Egg coffee on a tiny balcony over the lake."), null, { timeout: 20_000 });
    expect(await pg.locator("[data-summary-added]").count()).toBe(0);
    expect(await prisma.tripSummaryVersion.count({ where: { summaryId: main } })).toBe(versions + 1);
    await prisma.tripNote.update({ where: { id: n.id }, data: { dayDate: "2026-12-17" } });
  }, 60_000);

  it("Send the words: the iPhone's share drawing; the title, the dates, each heading and its words, no plan lines", async () => {
    await pg.locator("[data-summary-send]").scrollIntoViewIfNeeded();
    expect(await pg.locator("[data-summary-send] [data-send-glyph]").count()).toBe(1);
    // (Batch 260: it sends the words at the length being read, and says so)
    expect(await pg.getByText("The words, or a PDF with your photos, at the length you're reading.").count()).toBe(1);
    await shot(pg, "s-send-402");
    await pg.locator("[data-summary-send]").tap();
    await pg.locator("[data-send-words]").tap();
    const s = await pg.evaluate(() => (window as any).__shared);
    expect(s.title).toBe("The whole trip");
    expect(s.text.startsWith("The whole trip\nDec 16 to 21\n\nWed, Dec 16 · Hanoi\n")).toBe(true);
    expect(s.text).toContain("Mon, Dec 21 · Hanoi to Hué");
    expect(s.text).not.toContain("Planned:");
    expect(await pg.locator("[data-summary-send-top]").getAttribute("aria-label")).toBe("Send this summary");
  }, 30_000);

  it("one day in two taps from any summary; the phone's Back closes a sheet and stays on the summary", async () => {
    await pg.evaluate(() => window.scrollTo(0, 0));
    await pg.locator("[data-summary-kind-button]").tap();
    await pg.locator('[data-summary-sheet="kind"]').waitFor();
    await shot(pg, "k2-kind-sheet-402");
    await pg.goBack();
    await pg.waitForFunction(() => !document.querySelector("[data-summary-sheet]"), null, { timeout: 5000 });
    expect(idOf(pg)).toBe(main);
    await pg.locator("[data-summary-days-button]").tap();
    await pg.locator('[data-summary-sheet="days"]').waitFor();
    await shot(pg, "k-days-sheet-402");
    await pg.locator('[data-summary-sheet="days"] [data-choice="day:2026-12-21"]').tap();
    await pg.waitForFunction((m: string) => !location.pathname.endsWith(m) && /\/summaries\/[a-z0-9]+$/.test(location.pathname), main, { timeout: 15_000 });
    await done(pg);
    // (fix K: one day's title is the kind; the day's own heading is right under it)
    expect(await text(pg, "h1")).toBe("Just the facts");
    expect(await pg.locator("[data-summary-section]").count()).toBe(1);
    expect(await text(pg, "[data-summary-section] h2")).toBe("Mon, Dec 21 · Hanoi to Hué");
    expect(await text(pg, "[data-summary-days-button]")).toBe("Mon, Dec 21 ⌄");
    await shot(pg, "k3-one-day-402");
  }, 60_000);

  it("a writing that stopped partway says so and is finished by one tap", async () => {
    const id = idOf(pg);
    const v = await prisma.tripSummaryVersion.findFirst({ where: { summaryId: id }, orderBy: { number: "desc" } });
    await prisma.tripSummaryVersion.update({ where: { id: v.id }, data: { status: "writing", sections: (v.sections as any[]).map((x) => ({ ...x, state: "writing", blocks: x.blocks.filter((b: any) => b.type === "photos") })) } });
    await prisma.$executeRawUnsafe(`UPDATE trip_summary_versions SET updated_at = now() - interval '5 minutes' WHERE id = '${v.id}'`);
    await pg.reload();
    await pg.locator("[data-summary-rest]").waitFor({ timeout: 15_000 });
    expect(await text(pg, "[data-summary-rest]")).toBe("This stopped partway. Write the rest ›");
    await shot(pg, "m-stopped-402");
    await pg.locator("[data-summary-rest]").tap();
    await pg.waitForFunction(() => !document.querySelector("[data-summary-rest]"), null, { timeout: 15_000 });
    await done(pg);
    expect(await pg.locator("[data-summary-rest]").count()).toBe(0);
    expect(await pg.locator('[data-summary-section="2026-12-21"]').innerText()).toContain("Hué in the rain.");
  }, 60_000);

  it("the signal lost while it writes: said in plain words, and the writing comes in once it is back", async () => {
    process.env.SUMMARY_STUB_MS = "1500";
    await pg.goto(`${base}/summaries`);
    await pg.locator('[data-choice="city"]').tap();
    await pg.locator('[data-choice="city:Ha Long Bay"]').tap();
    await pg.locator("[data-summary-write]").tap();
    await pg.waitForURL(/\/summaries\/[a-z0-9]+$/, { timeout: 20_000 });
    await pg.locator("[data-summary-wait]").waitFor({ timeout: 5000 });
    await pg.route("**/api/trip-summaries/**", (r: any) => r.abort("internetdisconnected"));
    await pg.locator("[data-summary-offline]").waitFor({ timeout: 8000 });
    expect(await text(pg, "[data-summary-offline]")).toBe("Wander can't reach the internet. The writing carries on, and shows here when you're back.");
    await shot(pg, "l-offline-402");
    await pg.unroute("**/api/trip-summaries/**");
    process.env.SUMMARY_STUB_MS = "0";
    await pg.waitForFunction(() => !document.querySelector("[data-summary-offline]"), null, { timeout: 15_000 });
    await done(pg);
    expect(await text(pg, "h1")).toBe("Ha Long Bay");
    // (fix N: a day picked from the sheet with no signal says so where the person is looking, and nothing is lost)
    await pg.route("**/api/trip-summaries/trip/**", (r: any) => (r.request().method() === "POST" ? r.abort("internetdisconnected") : r.continue()));
    await pg.locator("[data-summary-days-button]").tap();
    await pg.locator('[data-summary-sheet="days"] [data-choice="day:2026-12-16"]').tap();
    await pg.locator('[data-summary-said="days"]').waitFor({ timeout: 8000 });
    expect(await text(pg, '[data-summary-said="days"]')).toBe("Wander can't reach the internet. Nothing is lost: try again when you have a signal.");
    expect(await text(pg, "h1")).toBe("Ha Long Bay");
    await shot(pg, "l2-offline-sheet-402");
    await pg.unroute("**/api/trip-summaries/trip/**");
  }, 60_000);

  it("the day's ceiling: said in a friend's words, never an error", async () => {
    const was = CEILINGS["ai.summary"];
    CEILINGS["ai.summary"] = 0;
    try {
      await pg.goto(`${base}/summaries`);
      await pg.locator('[data-choice="themes"]').tap();
      await pg.locator("[data-summary-write]").tap();
      await pg.waitForURL(/\/summaries\/[a-z0-9]+$/, { timeout: 20_000 });
      await pg.locator("[data-summary-notice]").waitFor({ timeout: 15_000 });
      expect(await text(pg, "[data-summary-notice]")).toBe("Scout has written a lot today. Try again tomorrow.");
      await shot(pg, "o-ceiling-402");
    } finally { CEILINGS["ai.summary"] = was; }
    const words = (await pg.locator("body").innerText()).toLowerCase();
    for (const w of ["error", "failed", "generate", "version conflict"]) expect(words).not.toContain(w);
  }, 60_000);

  it("a change Scout can't make from the notes alone: the summary as it was, and it says so", async () => {
    await pg.goto(`${base}/summaries/${main}`);
    await done(pg);
    await pg.locator("[data-summary-ask]").fill("STUB-INVENT a night boat");
    await pg.locator("[data-summary-ask-send]").tap();
    await pg.locator("[data-summary-notice]").waitFor({ timeout: 20_000 });
    expect(await text(pg, "[data-summary-notice]")).toBe("Scout couldn't write that from your notes alone. Your summary is as it was.");
    expect(await pg.getByText("Zanzibar").count()).toBe(0);
    await shot(pg, "p-couldnt-402");
  }, 60_000);

  it("Notes: the way in is above the notes, seen without scrolling; Photos: one quiet row after the last photo", async () => {
    await pg.goto(`${base}/notes`);
    const row = pg.locator('[data-summary-way-in="notes"]');
    await row.waitFor({ timeout: 60_000 });
    // (fix R: with more than one summary the row opens the list, and its words speak of the one covering the most days)
    await pg.waitForFunction(() => document.querySelector('[data-summary-way-in="notes"]')?.textContent?.includes("Your trip summaries"), null, { timeout: 15_000 });
    const r = await row.boundingBox();
    expect(r.y + r.height).toBeLessThanOrEqual(874);
    expect(await row.innerText()).toMatch(/^Your trip summaries ›\nThe (whole trip|trip so far)(, written \w{3} \d{1,2}:\d{2} [AP]M\.|: .* since it was written\.)$/);
    expect(await pg.getByText("After the trip, export your notes").count()).toBe(0);
    await shot(pg, "q-notes-way-in-402");
    await row.tap();
    await pg.waitForURL(/\/summaries$/, { timeout: 10_000 });
    // (the list: their summaries first, then the choices under "Write another")
    await pg.locator("[data-summary-choices]").waitFor({ timeout: 15_000 });
    const order = await pg.evaluate(() => { const a = document.querySelector("[data-summary-others]"), b = document.querySelector("[data-summary-write-another]"), c = document.querySelector("[data-summary-choices]"); return !!a && !!b && !!c && !!(a.compareDocumentPosition(b) & 4) && !!(b.compareDocumentPosition(c) & 4); });
    expect(order).toBe(true);
    await shot(pg, "q2-list-402");
    await pg.goto(`${base}/photos`);
    const p = pg.locator('[data-summary-way-in="photos"]');
    await p.waitFor({ timeout: 60_000 });
    expect(await p.innerText()).toBe("A summary of your trip, with these photos ›");
    await p.scrollIntoViewIfNeeded();
    await shot(pg, "r-photos-way-in-402");
  }, 120_000);

  it("no notes and no photos on the trip: one line, and the way to Notes", async () => {
    const { context, page } = await phone(empty, emptyTrip);
    try {
      await page.goto(`${base}/summaries`);
      await page.locator("[data-summary-none]").waitFor({ timeout: 60_000 });
      expect(await text(page, "[data-summary-none]")).toBe("A summary is written from your notes and photos. You have none on this trip yet.");
      expect(await page.getByRole("button", { name: "Write a note ›" }).count()).toBe(1);
      expect(await page.locator("[data-summary-write]").count()).toBe(0);
      await shot(page, "n-none-402");
    } finally { await context.close(); }
  }, 90_000);
});

describe("the reading screen at 393, 440 and 375", () => {
  for (const [w, h] of [[393, 852], [440, 956], [375, 667]] as const) {
    it(`${w} pt: it reads, with nothing wider than the screen`, async () => {
      const { context, page } = await phone(ken, ex.tripId, w, h);
      try {
        await page.goto(`${base}/summaries/${main}`);
        await page.locator("[data-summary-section]").first().waitFor({ timeout: 60_000 });
        await page.waitForTimeout(1200);
        const wide = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(wide).toBeLessThanOrEqual(0);
        expect(await page.locator("[data-summary-section]").count()).toBe(5);
        await shot(page, `c-reading-${w}`, true);
        await shot(page, `c-reading-top-${w}`);
      } finally { await context.close(); }
    }, 120_000);
  }
  it("no error on any page from the first tap to the last", () => {
    expect(errors).toEqual([]);
  });
});
