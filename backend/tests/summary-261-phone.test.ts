/**
 * Batch 261: a summary as a PDF with its photos, at the length on screen (plan trip-data/december-plan/batch-261-notes.md,
 * sections 2 to 4). Ken, the last evening, has dragged the bar to Short so his sister gets the words and the pictures in
 * one thing she can open in Messages: the send button, "A PDF with your photos", a few seconds watching it count his
 * photos, "Send or save it", and the iPhone's share sheet has a file named for his trip.
 *
 * Drawn for real as the Batch 260 test draws it: Wander's own SummaryPage by Vite from frontend/src, in Chrome with touch,
 * signed in as a made-up traveler, on Wander's own server and this suite's database copy, the writer canned (nothing
 * paid). The PDF is read back in Node by pdf.js (the words, their sizes, every picture's place on its page) and pdf-lib
 * (which pictures are photos). Pictures go to trip-data/december-plan/batch-261-pictures/phone-test/.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import { seedExam, PHOTOS, type Seeded } from "./fixtures/summary-exam.js";
import { PrismaClient } from "@prisma/client";
import http from "node:http";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

process.env.JWT_SECRET = "test-secret-summary-261-phone";
process.env.SUMMARY_STUB = "1";
process.env.SUMMARY_STUB_MS = "0";
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const W = await import("../src/services/tripSummaries/write.js");
const prisma = new PrismaClient() as any;

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const PICS = new URL("../../trip-data/december-plan/batch-261-pictures/phone-test", import.meta.url).pathname;
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-b261-"));
const TAG = `b261p-${Date.now()}`;
/** The proof of 3 B: Vietnamese Inter writes, and three runs it can't (an emoji, kanji, Khmer) */
const PROOF = "Phở ở Hà Nội, Đà Nẵng, bánh mì 🍜 京都 សៀមរាប";
const LENGTHS = [0, 60, 100, 150, 200, 260, 300];
let api: http.Server, apiBase = "", server: any, browser: any, base = "";
let ken: { id: string; name: string; tok: string }, ex: Seeded;
let facts = "", themes = "", own = "", longTrip = "", longSum = "", bareTrip = "", bareSum = "";
let tripName = "", longName = "";
const errors: string[] = [];

const person = async (n: string) => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${n}` } });
  return { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
};
async function written(tripId: string, body: object): Promise<string> {
  const r = await fetch(`${apiBase}/api/trip-summaries/trip/${tripId}`, { method: "POST", headers: { Authorization: `Bearer ${ken.tok}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const { id } = await r.json() as { id: string };
  for (const v of await prisma.tripSummaryVersion.findMany({ where: { summaryId: id } })) await W.settled(v.id);
  return id;
}

// ── Reading a PDF back ──
const pdfjsP = import(`${MODULES}/pdfjs-dist/legacy/build/pdf.mjs`);
const pdfLibP = import(`${MODULES}/pdf-lib/cjs/index.js`);
type Item = { str: string; size: number; x: number; y: number };
type Rect = { x: number; y: number; w: number; h: number };
type Read = { pages: { items: Item[]; images: Rect[] }[]; jpegs: number; pngs: number; title: string; author: string };
async function readPdf(bytes: Uint8Array): Promise<Read> {
  const pdfjs: any = await pdfjsP;
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), isEvalSupported: false, useSystemFonts: false }).promise;
  const pages: Read["pages"] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pg = await doc.getPage(n);
    const tc = await pg.getTextContent();
    const items: Item[] = tc.items.filter((i: any) => typeof i.str === "string" && i.str.length).map((i: any) => ({ str: i.str, size: Math.round(Math.hypot(i.transform[0], i.transform[1]) * 100) / 100, x: i.transform[4], y: i.transform[5] }));
    // (each picture's place: the current matrix when it is painted; pdf-lib draws one as q, cm w 0 0 h x y, Do, Q)
    const ops = await pg.getOperatorList();
    const OPS = pdfjs.OPS;
    const stack: number[][] = [];
    let m = [1, 0, 0, 1, 0, 0];
    const mul = (a: number[], b: number[]) => [a[0] * b[0] + a[1] * b[2], a[0] * b[1] + a[1] * b[3], a[2] * b[0] + a[3] * b[2], a[2] * b[1] + a[3] * b[3], a[4] * b[0] + a[5] * b[2] + b[4], a[4] * b[1] + a[5] * b[3] + b[5]];
    const images: Rect[] = [];
    ops.fnArray.forEach((fn: number, k: number) => {
      if (fn === OPS.save) stack.push(m);
      else if (fn === OPS.restore) m = stack.pop() || [1, 0, 0, 1, 0, 0];
      else if (fn === OPS.transform) m = mul(ops.argsArray[k], m);
      else if (fn === OPS.paintImageXObject) images.push({ x: m[4], y: m[5], w: m[0], h: m[3] });
    });
    pages.push({ items, images });
  }
  // (which pictures are photos: JPEG; the runs Inter can't write are PNG)
  const lib: any = await pdfLibP;
  const d = await lib.PDFDocument.load(bytes);
  let jpegs = 0, pngs = 0;
  for (const [, obj] of d.context.enumerateIndirectObjects()) {
    const dict = obj?.dict;
    if (!dict || String(dict.get(lib.PDFName.of("Subtype"))) !== "/Image") continue;
    if (dict.get(lib.PDFName.of("SMask")) === undefined && String(dict.get(lib.PDFName.of("ColorSpace"))) === "/DeviceGray") continue;
    if (String(dict.get(lib.PDFName.of("Filter"))) === "/DCTDecode") jpegs++; else if (dict.get(lib.PDFName.of("SMask")) !== undefined) pngs++;
  }
  return { pages, jpegs, pngs, title: d.getTitle() || "", author: d.getAuthor() || "" };
}
const near = (a: number, b: number) => Math.abs(a - b) < 0.2;
/** The words of the summary in a PDF: the headings (13 pt) and the words (10.5 pt), in order, white space taken out */
const pdfWords = (r: Read, skipHeadings: string[]) => {
  const skip = [...skipHeadings];
  const out: string[] = [];
  for (const p of r.pages) for (const i of p.items) {
    if (!(near(i.size, 13) || near(i.size, 10.5))) continue;
    out.push(i.str);
  }
  // (a day of photos alone has its heading in the PDF and nothing in Send: its heading, once, in order, is not counted)
  let text = squash(out.join(""));
  for (const h of skip) text = text.replace(squash(h), "");
  return text;
};
const squash = (t: string) => t.normalize("NFC").replace(/\s+/g, "");
/** A page's lines, top to bottom: the words on one baseline at one size joined, and each picture (its top), the foot left
 *  out */
type Thing = { top: number; bottom: number; text: string | null; size: number };
const things = (p: Read["pages"][number]): Thing[] => {
  const lines: Thing[] = [];
  for (const i of p.items.filter((x) => x.y > 40)) {
    const l = lines.find((x) => x.text !== null && Math.abs(x.bottom - i.y) < 0.5 && near(x.size, i.size));
    if (l) l.text += i.str; else lines.push({ top: i.y + i.size * 0.75, bottom: i.y, text: i.str, size: i.size });
  }
  return [...lines, ...p.images.map((im) => ({ top: im.y + im.h, bottom: im.y, text: null, size: 0 }))].sort((a, b) => b.top - a.top);
};
const isCont = (t: Thing | undefined) => !!t && t.text !== null && near(t.size, 8.5) && /, continued$/.test(t.text.trim());
/** Fix 1: every page opens with the title (22 pt), a heading (13 pt) or a "…, continued" line; and no page but the last
 *  ends with more than a third of its height empty while the next opens with that day's photos. The faults, in words */
function pageFaults(r: Read): string[] {
  const out: string[] = [];
  const all = r.pages.map(things);
  all.forEach((t, k) => {
    const first = t[0];
    if (!first) return;
    const ok = first.text !== null && (near(first.size, 22) || near(first.size, 13) || isCont(first));
    if (!ok) out.push(`page ${k + 1} opens with ${first.text === null ? "a photo" : `"${first.text.slice(0, 40)}" at ${first.size} pt`}`);
    const next = all[k + 1];
    if (next && isCont(next[0]) && next[1] && next[1].text === null) {
      const empty = Math.min(...t.map((x) => x.bottom)) - 46;
      if (empty > 612 / 3) out.push(`page ${k + 1} ends ${Math.round(empty)} pt empty before page ${k + 2} opens with that day's photos`);
    }
  });
  return out;
}

beforeAll(async () => {
  fs.mkdirSync(PICS, { recursive: true });
  api = http.createServer(app);
  await new Promise<void>((r) => api.listen(0, "127.0.0.1", () => r()));
  apiBase = `http://127.0.0.1:${(api.address() as any).port}`;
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
    server: { host: "127.0.0.1", port: 5261, strictPort: false, hmr: false, proxy: { "/api": apiBase } } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  // (photos like a phone's: 1800 px at 0.82 and a 480 px copy at 0.75, with grain, so their size is a real photo's)
  const p0 = await browser.newPage();
  const draw = (labels: string[]) => p0.evaluate((list: string[]) => {
    const out: Record<string, { image: string; thumb: string }> = {};
    list.forEach((label, i) => {
      const make = (W: number, H: number, q: number) => {
        const c = document.createElement("canvas"); c.width = W; c.height = H;
        const g = c.getContext("2d")!;
        const gr = g.createLinearGradient(0, 0, W, H);
        gr.addColorStop(0, `hsl(${(i * 47) % 360} 45% 62%)`); gr.addColorStop(1, `hsl(${(i * 47 + 80) % 360} 40% 38%)`);
        g.fillStyle = gr; g.fillRect(0, 0, W, H);
        const img = g.getImageData(0, 0, W, H);
        let s = i * 9973 + 1;
        for (let k = 0; k < img.data.length; k += 4) { s = (s * 1103515245 + 12345) & 0x7fffffff; const n = (s % 41) - 20; img.data[k] += n; img.data[k + 1] += n; img.data[k + 2] += n; }
        g.putImageData(img, 0, 0);
        g.fillStyle = "rgba(255,255,255,.92)"; g.font = `bold ${Math.round(W / 9)}px sans-serif`; g.fillText(label, W / 15, H / 3.5);
        return c.toDataURL("image/jpeg", q).split(",")[1];
      };
      out[label] = { image: make(1800, 1350, 0.82), thumb: make(480, 360, 0.75) };
    });
    return out;
  }, labels);
  const drawn: Record<string, { image: string; thumb: string }> = await draw([...PHOTOS.map((p) => p.label), ...Array.from({ length: 60 }, (_, k) => `L${k + 1}`)]);
  await p0.close();
  const pic = (label: string) => ({ image: Buffer.from(drawn[label].image, "base64"), thumb: Buffer.from(drawn[label].thumb, "base64"), width: 1800, height: 1350 });
  ken = await person("Ken");
  ex = await seedExam(prisma, { tag: TAG, travelerId: ken.id, authorName: ken.name, picture: pic });
  tripName = (await prisma.trip.findUnique({ where: { id: ex.tripId } })).name;
  facts = await written(ex.tripId, { spanKind: "trip", kind: "facts" });
  themes = await written(ex.tripId, { spanKind: "trip", kind: "themes" });
  own = await written(ex.tripId, { spanKind: "trip", kind: "own", ownWords: "A short letter to my kids about the bay." });
  // (a made-up sixteen-day trip with sixty photos: four a day for twelve days, three for four)
  const POOL = ["We walked along the river before breakfast while the city was still waking up.", "Bea found a tiny shop that sold nothing but brooms and paper lanterns.", "Lunch was noodles on plastic stools, and it was the best meal of the week.", "It rained hard for an hour.", "The guide told us his grandfather had carried rice along this road.", "Everyone was tired by four.", "The market smelled of fish sauce, lemongrass and wet stone.", "We took the long way back so we could see the lanterns come on.", "The temple was quiet except for a cat asleep on the steps.", "Dinner went on until the restaurant put the chairs on the tables."];
  const t = await prisma.trip.create({ data: { name: `${TAG} sixteen days`, status: "active", timeZone: "Asia/Ho_Chi_Minh" } });
  longTrip = t.id; longName = t.name;
  await prisma.tripMember.create({ data: { tripId: t.id, travelerId: ken.id, role: "planner" } });
  let L = 0;
  for (let d = 0; d < 16; d++) {
    const day = new Date(Date.UTC(2026, 11, 10 + d)).toISOString().slice(0, 10);
    for (let n = 0; n < 3; n++) {
      const text = Array.from({ length: 2 + ((d + n) % 3) }, (_, k) => POOL[(d * 7 + (n * 3 + k) * 5) % POOL.length]).join(" ");
      await prisma.tripNote.create({ data: { tripId: t.id, travelerId: ken.id, authorName: ken.name, clientId: `${TAG}-${d}-${n}`, original: text, text, dayDate: day, city: "Hoi An", createdAt: new Date(`${day}T1${n}:10:00+07:00`) } });
    }
    for (let n = 0; n < (d < 12 ? 4 : 3); n++) {
      const p = pic(`L${++L}`);
      await prisma.tripPhoto.create({ data: { tripId: t.id, travelerId: ken.id, authorName: ken.name, dayDate: day, takenAt: `${day}T1${n}:30`, image: p.image, thumb: p.thumb, width: 1800, height: 1350 } });
    }
  }
  longSum = await written(t.id, { spanKind: "trip", kind: "facts" });
  // (a trip of notes and no photos)
  const b = await prisma.trip.create({ data: { name: `${TAG} no photos`, status: "active", timeZone: "Asia/Ho_Chi_Minh" } });
  bareTrip = b.id;
  await prisma.tripMember.create({ data: { tripId: b.id, travelerId: ken.id, role: "planner" } });
  for (let d = 0; d < 2; d++) {
    const day = `2026-12-1${6 + d}`;
    await prisma.tripNote.create({ data: { tripId: b.id, travelerId: ken.id, authorName: ken.name, clientId: `${TAG}-bare-${d}`, original: POOL[d], text: `${POOL[d]} ${POOL[d + 3]}`, dayDate: day, city: "Hanoi", createdAt: new Date(`${day}T20:10:00+07:00`) } });
  }
  bareSum = await written(b.id, { spanKind: "trip", kind: "facts" });
}, 600_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  await new Promise((r) => api?.close(() => r(null)));
  await prisma.trip.deleteMany({ where: { id: { in: [ex?.tripId, longTrip, bareTrip].filter(Boolean) } } });
  await prisma.traveler.deleteMany({ where: { id: ken?.id } });
  await prisma.$disconnect();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

/** Ken's phone. `share`: the iPhone's share sheet, which takes files and records them; without it, no share sheet */
async function phone(o: { w?: number; tripId?: string; share?: boolean } = {}) {
  const context = await browser.newContext({ viewport: { width: o.w || 402, height: 874 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true });
  await context.addInitScript((a: { tok: string; name: string; id: string; trip: string; share: boolean }) => {
    localStorage.setItem("wander_token", a.tok);
    localStorage.setItem("wander_user", a.name);
    localStorage.setItem("wander_me", JSON.stringify({ code: a.name, displayName: a.name, travelerId: a.id }));
    localStorage.setItem("wander:last-trip-id", a.trip);
    localStorage.setItem("wander:summary-length-seen", "1");
    (window as any).__copied = null;
    (window as any).__files = null;
    if (a.share) {
      Object.defineProperty(navigator, "canShare", { value: (d: any) => !!d?.files?.length, configurable: true });
      Object.defineProperty(navigator, "share", { value: async (d: any) => { (window as any).__files = d.files ? d.files.map((f: File) => ({ name: f.name, type: f.type, size: f.size })) : null; (window as any).__shared = d; }, configurable: true });
    } else {
      Object.defineProperty(navigator, "share", { value: undefined, configurable: true });
    }
    try { (navigator as any).clipboard.writeText = async (t: string) => { (window as any).__copied = t; }; } catch { /* no clipboard */ }
  }, { tok: ken.tok, name: ken.name, id: ken.id, trip: o.tripId || ex.tripId, share: !!o.share });
  const page = await context.newPage();
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  return { context, page };
}
const open = async (page: any, id: string) => {
  await page.goto(`${base}/summaries/${id}`);
  await page.locator("[data-summary-section]").first().waitFor({ timeout: 120_000 });
  await page.waitForTimeout(700);
};
const shot = (page: any, name: string) => page.screenshot({ path: path.join(PICS, `${name}.png`) });
const setLen = (page: any, v: number) => page.locator("[data-summary-length-input]").evaluate((el: HTMLInputElement, x: number) => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, String(x));
  el.dispatchEvent(new Event("input", { bubbles: true }));
}, v);
const sheet = (page: any) => page.locator('[data-summary-sheet="send"]');
const openSheet = async (page: any) => { await page.locator("[data-summary-send-top]").tap(); await sheet(page).waitFor({ timeout: 5000 }); };
/** "A PDF with your photos", waited for until it is ready */
const makePdf = async (page: any) => {
  await page.locator("[data-send-pdf]").tap();
  await page.locator("[data-send-pdf-ready]").waitFor({ timeout: 60_000 });
};
/** With no share sheet: "Save it", and the file it saves */
const savePdf = async (page: any): Promise<{ name: string; bytes: Uint8Array }> => {
  const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 30_000 }), page.locator("[data-send-pdf-go]").tap()]);
  return { name: dl.suggestedFilename(), bytes: new Uint8Array(fs.readFileSync(await dl.path())) };
};
/** What the page's own code says of a summary at a length: Send's words, the PDF's sections, the photos on the screen */
const truth = (page: any, id: string, v: number) => page.evaluate(async (a: { id: string; v: number }) => {
  // (the page's own module, imported in the page: Vitest rewrites an import() written here, so it is built from words)
  const L = await new Function("p", "return import(p)")("/src/lib/summaryLength.ts");
  const r = await fetch(`/api/trip-summaries/${a.id}`, { headers: { Authorization: `Bearer ${localStorage.getItem("wander_token")}` } });
  const view = await r.json();
  const secs = L.pdfSections(view, a.v);
  // (each section's paragraphs joined, against the words Send gives for it)
  const same = secs.filter((s: any) => s.look !== "far").every((s: any) => {
    const sec = view.version.sections.find((x: any) => x.key === s.key);
    const want = L.sectionWordsAt(sec, view, a.v, new Set());
    const got = s.items.filter((i: any) => i.kind === "words").map((i: any) => i.runs.map((x: any) => x.t).join("")).join("\n\n");
    return want === got;
  });
  // (the photos on the screen: those drawn, and those behind a "+N")
  const shown = [...document.querySelectorAll("[data-summary-photo]")].filter((e) => (e as HTMLElement).checkVisibility()).length
    + [...document.querySelectorAll("[data-summary-photo] span")].reduce((n, e) => n + (Number((e.textContent || "").replace("+", "")) || 0), 0);
  // (fix 3: any of Scout's words in it; fix 7: the notes the summary left out that this length holds)
  const scout = secs.some((s: any) => s.items.some((i: any) => i.kind === "words" && i.runs.some((r: any) => !r.his && r.t.trim())));
  const left = a.v >= L.EVERY_WORD ? view.version.sections.reduce((n: number, s: any) => n + L.farList(s, view.notes, view.version.leftOut).filter((x: any) => x.left && x.note.words.trim()).length, 0) : 0;
  return { send: L.shareText(view, a.v).text, photoOnly: secs.filter((s: any) => !s.words && s.heading).map((s: any) => s.heading), count: L.pdfPhotoCount(view, a.v), same, shown, scout, left };
}, { id, v });
/** Fix 3: the line on whose words are whose, as the PDF's page one should carry it, or none */
const whoseWords = (label: string, scout: boolean) => {
  const who = ken.name.split(/\s+/)[0];
  if (label === "themes") return scout ? `${who}'s words are dark. The headings and the lighter words are Scout's.` : `The headings are Scout's. The words under them are ${who}'s.`;
  return scout ? `${who}'s words are dark. The lighter words are Scout's.` : null;
};

describe("the send sheet, at 402 pt", () => {
  it("the send button opens \"Send this summary\": the words, and a PDF at the length he is reading with its count of photos", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await setLen(page, 100);
      await page.waitForTimeout(400);
      await openSheet(page);
      expect(await sheet(page).locator("h2").innerText()).toBe("Send this summary");
      expect(await page.locator("[data-send-words]").innerText()).toBe("The words\nAs text, at the length you're reading.");
      const t = await truth(page, facts, 100);
      expect(await page.locator("[data-send-pdf]").innerText()).toBe(`A PDF with your photos\nAt the length you're reading: Short. ${t.count} photos.`);
      // (each row a whole tap target)
      for (const sel of ["[data-send-words]", "[data-send-pdf]"]) expect((await page.locator(sel).boundingBox()).height).toBeGreaterThanOrEqual(44);
      await shot(page, "sheet-402");
      // (The words does what Send did: with no share sheet the words are copied, the title once)
      await page.locator("[data-send-words]").tap();
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => (window as any).__copied)).toBe(t.send);
      expect(await page.locator("[data-send-words]").innerText()).toContain("Copied.");
    } finally { await context.close(); }
  }, 120_000);

  it("three taps from a written summary to the iPhone's share sheet with one file, named for the trip; counting photos while it works", async () => {
    const { context, page } = await phone({ share: true });
    try {
      await open(page, facts);
      await setLen(page, 100);
      await page.waitForTimeout(400);
      await page.route("**/api/trip-photos/**", async (route: any) => { await new Promise((r) => setTimeout(r, 250)); await route.continue(); });
      await page.locator("[data-summary-send-top]").tap();                                    // 1
      await page.locator("[data-send-pdf]").tap();                                            // 2
      await page.locator("[data-send-pdf-making]").waitFor({ timeout: 10_000 });
      await page.waitForFunction(() => /^Making the PDF… photo [1-9]\d* of \d+$/.test(document.querySelector("[data-send-pdf-making] [data-send-pdf-count]")?.textContent || ""), null, { timeout: 20_000 });
      expect(await page.locator("[data-send-pdf-making] [role=progressbar]").count()).toBe(1);
      expect(await page.locator("[data-send-pdf-cancel]").innerText()).toBe("Cancel");
      await shot(page, "sheet-making-402");
      await page.locator("[data-send-pdf-ready]").waitFor({ timeout: 60_000 });
      expect(await page.locator("[data-send-pdf-ready]").innerText()).toMatch(/^The PDF is ready · \d+ pages?\n/);
      expect(await page.locator("[data-send-pdf-go]").innerText()).toBe("Send or save it");
      await shot(page, "sheet-ready-402");
      await page.locator("[data-send-pdf-go]").tap();                                         // 3
      await page.waitForTimeout(300);
      const files = await page.evaluate(() => (window as any).__files);
      expect(files).toHaveLength(1);
      expect(files[0].name).toBe(`${tripName}, Dec 16 to 21, 2026.pdf`);
      expect(files[0].type).toBe("application/pdf");
    } finally { await context.close(); }
  }, 120_000);

  it("E: at every length and style, the words in the PDF are the words Send gives, in order, and its photos are the photos on the screen", async () => {
    const { context, page } = await phone();
    try {
      for (const [label, id] of [["facts", facts], ["themes", themes], ["own", own]] as const) {
        await open(page, id);
        for (const v of LENGTHS) {
          await setLen(page, v);
          await page.waitForTimeout(350);
          const t = await truth(page, id, v);
          expect(t.same, `${label} ${v}: each section's words, as Send gives them`).toBe(true);
          await openSheet(page);
          await makePdf(page);
          const { name, bytes } = await savePdf(page);
          if (v === 100 || v === 300) fs.writeFileSync(path.join(PICS, `${label}-${v}.pdf`), bytes);
          const r = await readPdf(bytes);
          const want = squash(t.send.split("\n").slice(2).join("\n"));
          expect(squash(pdfWords(r, t.photoOnly)), `${label} at ${v}`).toBe(want);
          expect(r.jpegs, `${label} at ${v}: photos`).toBe(t.count);
          expect(t.shown, `${label} at ${v}: photos on the screen`).toBe(t.count);
          expect(r.pngs, `${label} at ${v}: no run drawn as a picture`).toBe(0);
          // (fix 6: the year, in the file's name, its title and the who-and-when line, now 12 pt)
          expect(name).toBe(`${tripName}, Dec 16 to 21, 2026.pdf`);
          expect(r.title).toBe(`${tripName}, Dec 16 to 21, 2026`);
          expect(r.author).toBe(ken.name);
          // (the name and whose notes at the top of page one)
          const top = r.pages[0].items.filter((i) => near(i.size, 22) || near(i.size, 12)).map((i) => i.str).join("");
          expect(squash(top)).toBe(squash(`${tripName}${ken.name}'s notes and photos · Dec 16 to 21, 2026`));
          // (fix 3: whose words are whose, on page one under the who-and-when line, only when Scout's words are in it)
          const whose = whoseWords(label, t.scout);
          const p1 = things(r.pages[0]);
          // (the made-up traveler's long name runs the who-and-when line onto two lines: the last of them)
          const at = p1.findLastIndex((x) => x.text !== null && near(x.size, 12));
          const lines = r.pages.flatMap((p) => things(p)).filter((x) => x.text !== null && /words are|headings are/.test(x.text)).map((x) => x.text);
          if (whose) {
            // (its 8.5 pt lines straight under the who-and-when line, joined: the long made-up name runs it onto two)
            const under: string[] = [];
            // (until the sentence is whole: a section's own 8.5 pt "From Dec 16…" line can follow it)
            for (let k = at + 1; k < p1.length && p1[k].text !== null && near(p1[k].size, 8.5) && under.join(" ").length < whose.length; k++) under.push(p1[k].text as string);
            expect(under.join(" "), `${label} at ${v}: whose words, under the who-and-when line`).toBe(whose);
            const all = squash(r.pages.flatMap((p) => things(p)).map((x) => x.text || "").join(""));
            expect(all.split(squash(whose)).length - 1, `${label} at ${v}: said once`).toBe(1);
          } else expect(lines, `${label} at ${v}: no line on whose words`).toEqual([]);
          // (fix 1: every page opens with a title, a heading or "…, continued")
          expect(pageFaults(r), `${label} at ${v}`).toEqual([]);
          await page.goBack();
          await page.waitForFunction(() => !document.querySelector('[data-summary-sheet="send"]'), null, { timeout: 5000 });
        }
      }
    } finally { await context.close(); }
  }, 600_000);

  it("fix 7: at \"Every word you wrote\" the sheet says how many notes the summary left out go with it; the PDF gives each its time alone", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await setLen(page, 300);
      await page.waitForTimeout(400);
      const t = await truth(page, facts, 300);
      expect(t.left).toBeGreaterThan(0);
      await openSheet(page);
      expect(await page.locator("[data-send-left]").innerText()).toBe(`At this length it includes ${t.left} ${t.left === 1 ? "note" : "notes"} the summary left out.`);
      await shot(page, "sheet-every-word-402");
      await makePdf(page);
      const { bytes } = await savePdf(page);
      fs.writeFileSync(path.join(PICS, "facts-300-left.pdf"), bytes);
      const r = await readPdf(bytes);
      const text = r.pages.flatMap((p) => things(p)).filter((x) => x.text !== null).map((x) => x.text as string);
      expect(text.filter((x) => x.includes("left out of the summary"))).toEqual([]);
      // (each note's time alone, as many as the notes)
      const times = text.filter((x) => /^\d{1,2}:\d{2} [AP]M$/.test(x.trim()));
      expect(times.length).toBeGreaterThanOrEqual(t.left);
      // (the screen keeps its mark)
      expect(await page.evaluate(() => document.body.innerText.includes("left out of the summary"))).toBe(true);
      await page.goBack();
      await setLen(page, 200);
      await page.waitForTimeout(400);
      await openSheet(page);
      expect(await page.locator("[data-send-left]").count()).toBe(0);
    } finally { await context.close(); }
  }, 180_000);
});

describe("the wrong turns", () => {
  it("fix 4: a finger dragging on the dimmed page leaves the summary behind where it was, at 402 and 375", async () => {
    for (const w of [402, 375]) {
      const { context, page } = await phone({ w });
      try {
        await open(page, facts);
        await page.evaluate(() => window.scrollTo(0, 600));
        await page.waitForTimeout(200);
        await openSheet(page);
        const before = await page.evaluate(() => window.scrollY);
        const cdp = await context.newCDPSession(page);
        await cdp.send("Input.synthesizeScrollGesture", { x: Math.round(w / 2), y: 150, yDistance: -500, gestureSourceType: "touch", speed: 1200 });
        await page.waitForTimeout(400);
        expect(await page.evaluate(() => window.scrollY), `at ${w}`).toBe(before);
        // (closed, the page scrolls again)
        await page.goBack();
        await page.waitForFunction(() => !document.querySelector('[data-summary-sheet="send"]'), null, { timeout: 5000 });
        await cdp.send("Input.synthesizeScrollGesture", { x: Math.round(w / 2), y: 400, yDistance: -300, gestureSourceType: "touch", speed: 1200 });
        await page.waitForTimeout(400);
        expect(await page.evaluate(() => window.scrollY), `at ${w}, closed`).toBeGreaterThan(before);
      } finally { await context.close(); }
    }
  }, 120_000);

  it("the bar moved, a day opened, or an edit saved after the PDF is made: the ready PDF is dropped, never sent stale", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await setLen(page, 100);
      await page.waitForTimeout(300);
      await openSheet(page);
      await makePdf(page);
      await page.goBack();
      // (closed and opened again with nothing changed: still ready)
      await openSheet(page);
      expect(await page.locator("[data-send-pdf-ready]").count()).toBe(1);
      await page.goBack();
      await setLen(page, 0);
      await page.waitForTimeout(300);
      await openSheet(page);
      expect(await page.locator("[data-send-pdf-ready]").count()).toBe(0);
      expect(await page.locator("[data-send-pdf]").innerText()).toMatch(/^A PDF with your photos\nAt the length you're reading: A line a day\. \d+ photos?\.$/);
      await makePdf(page);
      await page.goBack();
      await page.locator('[data-summary-open="2026-12-17"]').tap();
      await page.waitForTimeout(300);
      await openSheet(page);
      expect(await page.locator("[data-send-pdf-ready]").count()).toBe(0);
      await makePdf(page);
      await page.goBack();
      // (an edit saved: a new writing)
      await setLen(page, 200);
      await page.waitForTimeout(300);
      await page.locator('[data-summary-section="2026-12-21"] [data-summary-edit]').tap();
      await page.locator("[data-summary-editing] textarea").fill("Hué in the rain. I liked it more than I expected.");
      await page.locator("[data-summary-save]").tap();
      await page.waitForFunction(() => !document.querySelector("[data-summary-editing]"), null, { timeout: 20_000 });
      await page.waitForTimeout(800);
      await openSheet(page);
      expect(await page.locator("[data-send-pdf-ready]").count()).toBe(0);
    } finally { await context.close(); }
  }, 180_000);

  it("Back mid-make: the sheet closes, the making stops, the summary is as it was; Cancel does the same in place", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await page.route("**/api/trip-photos/**", async (route: any) => { await new Promise((r) => setTimeout(r, 700)); await route.continue().catch(() => {}); });
      await openSheet(page);
      await page.locator("[data-send-pdf]").tap();
      await page.locator("[data-send-pdf-making]").waitFor();
      await page.goBack();
      await page.waitForFunction(() => !document.querySelector('[data-summary-sheet="send"]'), null, { timeout: 5000 });
      expect(page.url()).toContain(`/summaries/${facts}`);
      await page.waitForTimeout(2500);
      await openSheet(page);
      expect(await page.locator("[data-send-pdf-ready]").count()).toBe(0);
      expect(await page.locator("[data-send-pdf-making]").count()).toBe(0);
      await page.locator("[data-send-pdf]").tap();
      await page.locator("[data-send-pdf-making]").waitFor();
      await page.locator("[data-send-pdf-cancel]").tap();
      await page.waitForTimeout(300);
      expect(await page.locator("[data-send-pdf-making]").count()).toBe(0);
      expect(await page.locator("[data-send-pdf]").count()).toBe(1);
      expect(await sheet(page).count()).toBe(1);
    } finally { await context.close(); }
  }, 120_000);

  it("no connection: it says that it needs one, and the summary stays as it was", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      await openSheet(page);
      await context.setOffline(true);
      await page.locator("[data-send-pdf]").tap();
      await page.locator("[data-send-pdf-said]").waitFor({ timeout: 20_000 });
      expect(await page.locator("[data-send-pdf-said]").innerText()).toBe("Making the PDF needs a connection. Try again when you have a signal.");
      await shot(page, "sheet-offline-402");
      await context.setOffline(false);
      await page.goBack();
      expect(await page.locator("[data-summary-section]").count()).toBeGreaterThan(3);
    } finally { await context.close(); }
  }, 120_000);

  it("a summary with no photos: \"A PDF\", no count, and a PDF of words alone", async () => {
    const { context, page } = await phone({ tripId: bareTrip });
    try {
      await open(page, bareSum);
      await openSheet(page);
      expect(await page.locator("[data-send-pdf]").innerText()).toBe("A PDF\nAt the length you're reading: The whole summary.");
      await makePdf(page);
      const { bytes } = await savePdf(page);
      const r = await readPdf(bytes);
      expect(r.jpegs).toBe(0);
      expect(r.pages.length).toBe(1);
    } finally { await context.close(); }
  }, 120_000);

  it("fix 5: while Scout writes it the first time, both rows stay, quiet, \"When Scout has finished writing.\", and nothing half-written goes out", async () => {
    const { context, page } = await phone();
    try {
      // (each call to the canned writer 5 s here, so the sheet is read and tapped while days are still being written)
      process.env.SUMMARY_STUB_MS = "5000";
      const r = await fetch(`${apiBase}/api/trip-summaries/trip/${ex.tripId}`, { method: "POST", headers: { Authorization: `Bearer ${ken.tok}`, "Content-Type": "application/json" }, body: JSON.stringify({ spanKind: "days", spanFrom: "2026-12-16", spanTo: "2026-12-21", kind: "facts" }) });
      const { id } = await r.json() as { id: string };
      await page.goto(`${base}/summaries/${id}`);
      await page.locator("[data-summary-wait]").waitFor({ timeout: 30_000 });
      await page.locator("[data-summary-send-top]").waitFor({ timeout: 30_000 });
      await openSheet(page);
      for (const sel of ["[data-send-words]", "[data-send-pdf]"]) {
        expect(await page.locator(sel).getAttribute("aria-disabled"), sel).toBe("true");
        expect((await page.locator(sel).innerText()).split("\n")[1], sel).toBe("When Scout has finished writing.");
      }
      // (force: Playwright waits for an aria-disabled button to come back before it taps; a finger does not wait)
      await page.locator("[data-send-words]").tap({ force: true });
      await page.locator("[data-send-pdf]").tap({ force: true });
      await page.waitForTimeout(400);
      const still = await (await fetch(`${apiBase}/api/trip-summaries/${id}`, { headers: { Authorization: `Bearer ${ken.tok}` } })).json() as any;
      expect(still.version?.status, "still writing").toBe("writing");
      expect(await page.evaluate(() => (window as any).__copied)).toBe(null);
      expect(await page.locator("[data-send-pdf-making]").count()).toBe(0);
      await shot(page, "sheet-writing-402");
    } finally { process.env.SUMMARY_STUB_MS = "0"; await context.close(); }
  }, 120_000);

  it("fix 5: while Scout rewrites it, the words already written still go out, and the PDF row waits, quiet, with its line", async () => {
    const { context, page } = await phone({ tripId: bareTrip });
    try {
      await open(page, bareSum);
      process.env.SUMMARY_STUB_MS = "6000";
      const r = await fetch(`${apiBase}/api/trip-summaries/${bareSum}/change`, { method: "POST", headers: { Authorization: `Bearer ${ken.tok}`, "Content-Type": "application/json" }, body: JSON.stringify({ ask: "Shorter, please." }) });
      expect(r.status).toBe(201);
      await page.reload();
      await page.locator("[data-summary-section]").first().waitFor({ timeout: 30_000 });
      await page.waitForFunction(() => document.body.innerText.includes("Scout is rewriting it"), null, { timeout: 10_000 });
      await openSheet(page);
      expect(await page.locator("[data-send-pdf]").getAttribute("aria-disabled")).toBe("true");
      expect(await page.locator("[data-send-pdf]").innerText()).toBe("A PDF\nWhen Scout has finished writing.");
      expect(await page.locator("[data-send-words]").getAttribute("aria-disabled")).toBe(null);
      await page.locator("[data-send-words]").tap();
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => (window as any).__copied)).toContain("We walked along the river before breakfast");
    } finally { process.env.SUMMARY_STUB_MS = "0"; await context.close(); }
  }, 120_000);
});

describe("the page itself", () => {
  it("B: Vietnamese in Inter, and an emoji, kanji and Khmer drawn by the phone into the line: nothing dropped, no empty box", async () => {
    const { context, page } = await phone();
    try {
      await open(page, facts);
      const made = await page.evaluate(async (proof: string) => {
        const P = await new Function("p", "return import(p)")("/src/lib/summaryPdf.ts");
        const view = { summary: { title: "Proof", dates: "Dec 16", kind: "facts" }, photos: [], notes: [],
          version: { leftOut: [], sections: [{ key: "2026-12-16", day: "2026-12-16", heading: "Wed, Dec 16 · Hanoi", noteIds: [], from: null, planned: null, blocks: [{ type: "words", runs: [{ t: proof, his: true }] }] }] } };
        const m = await P.makeSummaryPdf({ view: view as any, v: 200, name: "Phở and 京都", person: "Ken", dates: "Dec 16" });
        let b = ""; for (const x of m.bytes) b += String.fromCharCode(x);
        return { b64: btoa(b), pictures: m.pictures };
      }, PROOF);
      const bytes = new Uint8Array(Buffer.from(made.b64, "base64"));
      fs.writeFileSync(path.join(PICS, "proof.pdf"), bytes);
      const r = await readPdf(bytes);
      const text = r.pages[0].items.map((i) => i.str).join("");
      for (const w of ["Phở", "ở", "Hà", "Nội,", "Đà", "Nẵng,", "bánh", "mì"]) expect(text.normalize("NFC")).toContain(w);
      // (the three runs Inter can't write, each a picture once, in the body; and 京都 in the name, at the top and the foot)
      expect(r.pngs).toBe(made.pictures);
      expect(r.pages[0].images.length).toBeGreaterThanOrEqual(3);
      expect(text).not.toMatch(/[\u{1F35C}京都ក-៿]/u);
    } finally { await context.close(); }
  }, 120_000);

  it("sixteen days with sixty photos at the whole summary: under 15 MB and 20 seconds, the page usable while it works; no cut photo, no heading at a page's foot", async () => {
    const { context, page } = await phone({ tripId: longTrip });
    try {
      await open(page, longSum);
      await setLen(page, 200);
      await page.waitForTimeout(400);
      await openSheet(page);
      const t = await truth(page, longSum, 200);
      expect(t.count).toBe(60);
      // (the longest the page goes without drawing a frame while it works)
      await page.evaluate(() => { const w = window as any; w.__gap = 0; let last = performance.now(); const f = (n: number) => { w.__gap = Math.max(w.__gap, n - last); last = n; w.__raf = requestAnimationFrame(f); }; w.__raf = requestAnimationFrame(f); });
      const t0 = Date.now();
      await makePdf(page);
      const secs = (Date.now() - t0) / 1000;
      const gap = await page.evaluate(() => { const w = window as any; cancelAnimationFrame(w.__raf); return w.__gap; });
      const { name, bytes } = await savePdf(page);
      fs.writeFileSync(path.join(PICS, "long-200.pdf"), bytes);
      const r = await readPdf(bytes);
      console.log(`[b261] sixty photos: ${(bytes.length / 1e6).toFixed(2)} MB, ${secs.toFixed(1)} s, ${r.pages.length} pages, longest frame gap ${Math.round(gap)} ms`);
      expect(name).toBe(`${longName}, Dec 10 to 25, 2026.pdf`);
      expect(bytes.length).toBeLessThan(15e6);
      expect(secs).toBeLessThan(20);
      expect(gap).toBeLessThan(1000);
      expect(r.jpegs).toBe(60);
      // (every photo whole inside the page's margins; nothing but the foot under the last line)
      for (const [k, p] of r.pages.entries()) {
        for (const im of p.images) {
          expect(im.y, `page ${k + 1}`).toBeGreaterThanOrEqual(46 - 0.5);
          expect(im.y + im.h, `page ${k + 1}`).toBeLessThanOrEqual(612 - 40 + 0.5);
        }
        const body = [...p.items.filter((i) => i.y > 40).map((i) => ({ y: i.y, head: near(i.size, 13) })), ...p.images.map((i) => ({ y: i.y, head: false }))];
        const lowest = body.sort((a, b) => a.y - b.y)[0];
        expect(lowest?.head, `page ${k + 1} ends on a heading`).toBe(false);
        // (the foot: the name at the left and the page number at the right, 8 pt)
        const foot = p.items.filter((i) => i.y < 40);
        expect(foot.some((i) => near(i.size, 8) && i.str === String(k + 1))).toBe(true);
      }
      // (fix 1: a day's photos stay with the day)
      expect(pageFaults(r)).toEqual([]);
      expect(errors).toEqual([]);
    } finally { await context.close(); }
  }, 300_000);

  it("fix 1: the sixteen days at every look: each page opens with a title, a heading or \"…, continued\"; no page ends a third empty before that day's photos", async () => {
    const { context, page } = await phone({ tripId: longTrip });
    try {
      await open(page, longSum);
      for (const v of [0, 100, 300]) {
        await setLen(page, v);
        await page.waitForTimeout(400);
        await openSheet(page);
        await makePdf(page);
        const { bytes } = await savePdf(page);
        fs.writeFileSync(path.join(PICS, `long-${v}.pdf`), bytes);
        const r = await readPdf(bytes);
        expect(pageFaults(r), `at ${v}`).toEqual([]);
        // ("continued" carries the day's own heading)
        for (const t of r.pages.flatMap((p) => things(p)).filter(isCont)) expect(t.text, `at ${v}`).toMatch(/^\w{3}, Dec \d+ · .+, continued$/);
        await page.goBack();
        await page.waitForFunction(() => !document.querySelector('[data-summary-sheet="send"]'), null, { timeout: 5000 });
      }
    } finally { await context.close(); }
  }, 300_000);
});
