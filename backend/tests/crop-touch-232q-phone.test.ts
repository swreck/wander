/**
 * Batch 232q (the lead's addition C): the photo editor's corners and sides under a real finger, in a real browser, at
 * 402 pt (Ken's and Larisa's iPhone 17 Pro). Ken (Sun Dec 20 2026, about 11:05 PM Vietnam): "Small detail: the paper
 * cropping lines are good. Thank you. But note the corners no longer work. Please make both work."
 * Batch 232p fixed it (lib/cropBox pickHandle) and proved it with a touch walk; its standing test called pickHandle
 * directly (crop-corners-232p-phone, kept beside this one). This drives the editor itself: Wander's own PaperEdit, drawn by
 * Vite from frontend/src with the app's own styles, opened on a made-up photo of a paper on a table, and touched through
 * Chrome's touch events (touchStart, touchMove, touchEnd, a fingertip 22 pt across), as an iPhone sends them.
 * Each part: all four corners and all four sides, the photo upright and turned, and the box at its smallest.
 * Batch 257 (Ken, Tue Dec 29 2026: "A detail: corners don't work on the paper photo"; his real finger still failed where
 * these made-up ones passed): every ring 28 pt or more from the screen's sides; a finger 34 pt in on a corner's diagonal
 * moves the corner, and 30 pt inside a side's middle that side; the photo's area refuses the phone's own gestures; each
 * finger sends one "crop" phone report (the page is given a made-up sign-in so the report is sent, and it is caught here).
 * Batch 258 (Ken, Tue Dec 29 2026, about 4:45 PM Vietnam: "The active points in the middle of each side move the entire
 * side. The active points in the corner move only that corner in exactly the way you originally implemented it."): on a
 * paper a corner moves by itself and the other three stay; a side's middle moves that side alone. A trip photo
 * (?kind=photo) keeps its straight box, where a corner brings its two sides.
 * B232Q_SRC points at an older frontend/src, to see it fail (before Batch 232p, a finger 30 or 50 pt from a corner along
 * its edge moved one side only).
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const W = 402, H = 874;

type Pt = { x: number; y: number };
type Box = Pt[];
let server: any, browser: any, page: any, cdp: any, base = "";
const pageErrors: string[] = [];
const reports: Record<string, unknown>[] = [];
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-crop-touch-"));

beforeAll(async () => {
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  // one page: the app's styles and PaperEdit on a 1200 × 1800 photo (a phone photo held upright) of a white paper on a table
  const harness = {
    name: "crop-harness",
    configureServer(s: any) {
      s.middlewares.use(async (req: any, res: any, next: any) => {
        if (!String(req.url).startsWith("/crop-harness.html")) return next();
        const html = await s.transformIndexHtml(req.url, `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div>
<script type="module">
import "/src/index.css";
import React from "react";
import { createRoot } from "react-dom/client";
import PaperEdit from "/src/components/PaperEdit.tsx";
const c = document.createElement("canvas"); c.width = 1200; c.height = 1800;
const g = c.getContext("2d"); g.fillStyle = "#7a6a55"; g.fillRect(0, 0, 1200, 1800);
g.fillStyle = "#fff"; g.fillRect(200, 300, 800, 1200); g.fillStyle = "#222"; g.font = "bold 60px sans-serif"; g.fillText("MADE-UP PAPER", 260, 420);
c.toBlob((b) => { createRoot(document.getElementById("root")).render(React.createElement(PaperEdit, { src: URL.createObjectURL(b), mode: "new", kind: new URLSearchParams(location.search).get("kind") === "photo" ? "photo" : "paper", onKeep: (e) => { const im = new Image(); im.onload = () => { const k = document.createElement("canvas"); k.width = im.naturalWidth; k.height = im.naturalHeight; const q = k.getContext("2d"); q.drawImage(im, 0, 0); const px = (x, y) => Array.from(q.getImageData(x, y, 1, 1).data).slice(0, 3); window.__saved = { w: k.width, h: k.height, px: [px(10, 10), px(k.width - 11, 10), px(k.width - 11, k.height - 11), px(10, k.height - 11), px(Math.round(k.width / 2), Math.round(k.height / 2))] }; }; im.src = "data:image/jpeg;base64," + e.data; }, onAsIs: () => {}, onCancel: () => {} })); }, "image/png");
</script></body></html>`);
        res.setHeader("Content-Type", "text/html"); res.end(html);
      });
    },
  };
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind(), harness], server: { host: "127.0.0.1", port: 5196, strictPort: false, hmr: false } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  page = await context.newPage();
  // (Batch 257: a made-up sign-in, so the editor sends its "crop" reports; each is caught here and never leaves this Mac)
  await context.addInitScript(() => { try { localStorage.setItem("wander_token", "made-up"); } catch { /* no storage */ } });
  await page.route("**/api/phone-reports", (route: any) => { try { reports.push(JSON.parse(route.request().postData() || "{}")); } catch { /* not ours */ } return route.fulfill({ status: 204, body: "" }); });
  page.on("pageerror", (e: Error) => pageErrors.push(e.message.slice(0, 200)));
  await page.goto(`${base}/crop-harness.html`, { waitUntil: "load" });
  await page.locator('[data-paper-edit] [data-corner="0"]').waitFor({ timeout: 60_000 });
  await page.waitForTimeout(600);
  cdp = await context.newCDPSession(page);
}, 180_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

const NAMES = ["top-left", "top-right", "bottom-right", "bottom-left"], SIDES = ["top", "right", "bottom", "left"];
const SIDE_CORNERS = [[0, 1], [1, 2], [2, 3], [3, 0]];
/** The box's four corners on screen, where each corner's ring is drawn */
const corners = (): Promise<Box> => page.evaluate(() => [0, 1, 2, 3].map((i) => {
  const r = document.querySelector(`[data-paper-edit] [data-corner="${i}"] span`)!.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}));
const sideMiddle = (s: number): Promise<Pt> => page.evaluate((s: number) => {
  const r = document.querySelector(`[data-paper-edit] [data-side="${s}"]`)!.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, s);
/** A finger: down at (x, y), ten moves to (x + dx, y + dy), up */
async function touchDrag(x: number, y: number, dx: number, dy: number) {
  const pt = (px: number, py: number) => [{ x: px, y: py, radiusX: 11, radiusY: 11, force: 1, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: pt(x, y) });
  for (let k = 1; k <= 10; k++) { await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: pt(x + (dx * k) / 10, y + (dy * k) / 10) }); await page.waitForTimeout(16); }
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await page.waitForTimeout(200);
}
const near = (a: number, b: number, t = 3) => Math.abs(a - b) <= t;
const same = (a: Pt, b: Pt, t = 1) => near(a.x, b.x, t) && near(a.y, b.y, t);
const at = (p: Pt) => `(${Math.round(p.x)}, ${Math.round(p.y)})`;
/** Put the box back where it was, each corner by its own ring (Batch 258: a paper's corner moves by itself) */
async function restore(was: Box) {
  for (let i = 0; i < 4; i++) {
    const now = await corners(), dx = was[i].x - now[i].x, dy = was[i].y - now[i].y;
    if (Math.abs(dx) + Math.abs(dy) > 1) await touchDrag(now[i].x, now[i].y, dx, dy);
  }
}
/** The corners other than `i` that moved, by name ("" for none) */
const othersMoved = (before: Box, after: Box, i: number) => [0, 1, 2, 3].filter((k) => k !== i && !same(after[k], before[k])).map((k) => NAMES[k]).join(", ");

/** Every touch on one shape of photo: what did not do what a finger meant */
async function walkShape(shape: string): Promise<string[]> {
  const missed: string[] = [];
  // a fingertip near a corner but off its ring: 30 and 50 pt along each of its two edges, 22 pt in on the diagonal, and
  // 4 pt off its centre. Each drags the corner in by (30, 36): the corner must follow, and the other three stay (Batch 258).
  for (let i = 0; i < 4; i++) {
    const inX = i === 0 || i === 3 ? 1 : -1, inY = i < 2 ? 1 : -1;
    for (const [ax, ay, what] of [[30, 0, "30 pt along the top or bottom edge"], [50, 0, "50 pt along the top or bottom edge"], [0, 30, "30 pt along the left or right edge"], [0, 50, "50 pt along the left or right edge"], [16, 16, "22 pt in on the diagonal"], [4, 4, "4 pt off its centre"]] as const) {
      const before = await corners(), c = before[i];
      await touchDrag(c.x + ax * inX, c.y + ay * inY, 30 * inX, 36 * inY);
      const after = await corners();
      if (!same(after[i], { x: c.x + 30 * inX, y: c.y + 36 * inY }, 3)) missed.push(`${shape}: a finger ${what} from the ${NAMES[i]} corner: the corner went ${at(c)} → ${at(after[i])}`);
      if (othersMoved(before, after, i)) missed.push(`${shape}: a finger ${what} from the ${NAMES[i]} corner also moved the ${othersMoved(before, after, i)}`);
      await restore(before);
    }
  }
  // each side, from 4 pt off its middle, 40 pt in: its two corners follow; the other two stay
  for (let s = 0; s < 4; s++) {
    const before = await corners(), m = await sideMiddle(s), [dx, dy] = [[0, 40], [-40, 0], [0, -40], [40, 0]][s];
    await touchDrag(m.x + 4, m.y + 4, dx, dy);
    const after = await corners(), mine = SIDE_CORNERS[s], others = [0, 1, 2, 3].filter((k) => !mine.includes(k));
    const ok = mine.every((k) => same(after[k], { x: before[k].x + dx, y: before[k].y + dy }, 3)) && others.every((k) => same(after[k], before[k]));
    if (!ok) missed.push(`${shape}: a finger on the ${SIDES[s]} side's middle: ${JSON.stringify(after.map(at))} from ${JSON.stringify(before.map(at))}`);
    await restore(before);
  }
  // the photo's middle, far from every edge: nothing moves
  {
    const before = await corners();
    const ph = await page.evaluate(() => { const r = document.querySelector('[data-paper-edit] canvas[aria-label="The photo"]')!.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await touchDrag(ph.x, ph.y, 30, 30);
    const after = await corners();
    if (!after.every((p, k) => same(p, before[k]))) missed.push(`${shape}: a finger in the photo's middle moved the box`);
  }
  return missed;
}

describe("the photo editor at 402 pt, under a real finger", () => {
  it("the editor opens on the photo, with a ring at each corner and a bar on each side", async () => {
    const cs = await corners();
    expect(cs).toHaveLength(4);
    expect(cs[1].x - cs[0].x).toBeGreaterThan(300);
    expect(await page.locator("[data-paper-edit] [data-side]").count()).toBe(4);
  });

  it("Batch 257: each finger tells Wander what it did, in one \"crop\" report", async () => {
    // (the first two fingers of this opening: one on the top-left corner, one in the photo's middle)
    const before = await corners(), c = before[0];
    await touchDrag(c.x + 4, c.y + 4, 20, 20);
    const ph = await page.evaluate(() => { const r = document.querySelector('[data-paper-edit] canvas[aria-label="The photo"]')!.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
    await touchDrag(ph.x, ph.y, 10, 10);
    await page.waitForTimeout(300);
    expect(reports).toHaveLength(2);
    expect(reports[0]).toMatchObject({ what: "crop", kind: "paper", took: "corner", end: "up", straight: false, n: 1, w: W });
    expect(reports[0].moved as number).toBeGreaterThan(20);
    expect(reports[0].off as number).toBeLessThanOrEqual(8);
    expect(reports[1]).toMatchObject({ what: "crop", kind: "paper", took: "none", end: "nothing", n: 2 });
    await restore(before);
  }, 60_000);

  it("upright: each corner follows a finger near it, each side a finger on it, the middle moves nothing", async () => {
    expect(await walkShape("upright")).toEqual([]);
  }, 120_000);

  it("Batch 257: every corner's ring is 28 pt or more from the screen's left and right", async () => {
    const cs = await corners();
    expect(Math.round(Math.min(...cs.map((p) => Math.min(p.x, W - p.x))))).toBeGreaterThanOrEqual(28);
  });

  it("Batch 257: a finger 34 pt in on a corner's diagonal moves the corner; 30 pt inside a side's middle moves that side", async () => {
    const missed: string[] = [];
    for (let i = 0; i < 4; i++) {
      const inX = i === 0 || i === 3 ? 1 : -1, inY = i < 2 ? 1 : -1;
      const before = await corners(), c = before[i];
      await touchDrag(c.x + 34 * inX, c.y + 34 * inY, 30 * inX, 36 * inY);
      const after = await corners();
      if (!same(after[i], { x: c.x + 30 * inX, y: c.y + 36 * inY }, 3)) missed.push(`a finger 34 pt in on the diagonal from the ${NAMES[i]} corner: the corner went ${at(c)} → ${at(after[i])}`);
      if (othersMoved(before, after, i)) missed.push(`a finger 34 pt in on the diagonal from the ${NAMES[i]} corner also moved the ${othersMoved(before, after, i)}`);
      await restore(before);
    }
    for (let s = 0; s < 4; s++) {
      const before = await corners(), m = await sideMiddle(s), [dx, dy] = [[0, 40], [-40, 0], [0, -40], [40, 0]][s];
      const [ix, iy] = [[0, 30], [-30, 0], [0, -30], [30, 0]][s];
      await touchDrag(m.x + ix, m.y + iy, dx, dy);
      const after = await corners(), mine = SIDE_CORNERS[s], others = [0, 1, 2, 3].filter((k) => !mine.includes(k));
      const ok = mine.every((k) => same(after[k], { x: before[k].x + dx, y: before[k].y + dy }, 3)) && others.every((k) => same(after[k], before[k]));
      if (!ok) missed.push(`a finger 30 pt inside the ${SIDES[s]} side's middle: ${JSON.stringify(after.map(at))} from ${JSON.stringify(before.map(at))}`);
      await restore(before);
    }
    expect(missed).toEqual([]);
  }, 120_000);

  it("Batch 258: after one corner has moved, the two sides beside it still move", async () => {
    // (the box on the photo's edges: each of those sides has its other corner on the photo's own corner)
    const before = await corners();
    await touchDrag(before[0].x + 4, before[0].y + 4, 30, 36);
    const one = await corners();
    const top = await sideMiddle(0); await touchDrag(top.x, top.y + 3, 0, 30);
    const two = await corners();
    expect(two[0].y - one[0].y).toBeGreaterThan(24);
    expect(two[1].y - one[1].y).toBeGreaterThan(24);
    expect(same(two[2], one[2]) && same(two[3], one[3])).toBe(true);
    const left = await sideMiddle(3); await touchDrag(left.x + 3, left.y, 30, 0);
    const three = await corners();
    expect(three[0].x - two[0].x).toBeGreaterThan(24);
    expect(three[3].x - two[3].x).toBeGreaterThan(24);
    expect(same(three[1], two[1]) && same(three[2], two[2])).toBe(true);
    await restore(before);
    expect((await corners()).map((p, k) => same(p, before[k], 2))).toEqual([true, true, true, true]);
  }, 60_000);

  it("Batch 257: the photo's area keeps a finger from the phone's own gestures", async () => {
    await page.evaluate(() => { (window as any).__kept = null; window.addEventListener("touchstart", (e) => { (window as any).__kept = e.defaultPrevented; }, { once: true }); });
    const cs = await corners();
    await touchDrag(cs[0].x, cs[0].y, 0, 0);
    expect(await page.evaluate(() => (window as any).__kept)).toBe(true);
  });

  it("turned a quarter turn: the same", async () => {
    await page.getByRole("button", { name: "Turn the photo a quarter turn" }).click();
    await page.waitForTimeout(700);
    expect(await walkShape("turned")).toEqual([]);
  }, 120_000);

  it("the box at its smallest: a finger on each corner moves that corner, on each side's middle that side alone", async () => {
    // (first in from the photo's top and left, so every corner and side has room to move out; then pushed as small as it goes)
    const m0 = await sideMiddle(0); await touchDrag(m0.x, m0.y, 0, 50);
    const m3 = await sideMiddle(3); await touchDrag(m3.x, m3.y, 50, 0);
    const m1 = await sideMiddle(1); await touchDrag(m1.x, m1.y, -3000, 0);
    const m2 = await sideMiddle(2); await touchDrag(m2.x, m2.y, 0, -3000);
    const small = await corners();
    expect(Math.round(small[1].x - small[0].x)).toBeLessThanOrEqual(100);
    expect(Math.round(small[3].y - small[0].y)).toBeLessThanOrEqual(100);
    const missed: string[] = [];
    for (let i = 0; i < 4; i++) {
      const b = await corners(), c = b[i], outX = i === 0 || i === 3 ? -1 : 1, outY = i < 2 ? -1 : 1;
      await touchDrag(c.x, c.y, 12 * outX, 12 * outY);
      const a = await corners();
      if (!same(a[i], { x: c.x + 12 * outX, y: c.y + 12 * outY }, 2)) missed.push(`the ${NAMES[i]} corner: ${at(c)} → ${at(a[i])}`);
      if (othersMoved(b, a, i)) missed.push(`the ${NAMES[i]} corner also moved the ${othersMoved(b, a, i)}`);
      await restore(b);
    }
    for (let s = 0; s < 4; s++) {
      const b = await corners(), m = await sideMiddle(s), [dx, dy] = [[0, -12], [12, 0], [0, 12], [-12, 0]][s];
      await touchDrag(m.x, m.y, dx, dy);
      const a = await corners(), mine = SIDE_CORNERS[s], others = [0, 1, 2, 3].filter((k) => !mine.includes(k));
      if (!(mine.every((k) => same(a[k], { x: b[k].x + dx, y: b[k].y + dy }, 2)) && others.every((k) => same(a[k], b[k])))) missed.push(`the ${SIDES[s]} side`);
      await restore(b);
    }
    expect(missed).toEqual([]);
  }, 120_000);

  it("Batch 258: a paper has one crop box and no second way to crop: the words say what a side and a corner do", async () => {
    expect(await page.locator("[data-paper-edit] [data-fit-tilt]").count()).toBe(0);
    expect(await page.locator("[data-paper-edit] [data-fit-hint]").innerText()).toBe("Drag a side to crop. Drag a corner to fit a page shot at an angle.");
  });

  it("the photo opened, and no error on the page from the first touch to the last", async () => {
    expect(await page.locator("[data-paper-edit] [role=status]").count()).toBe(0);
    expect(pageErrors).toEqual([]);
  });

  it("Batch 258: four corners dragged one at a time onto the paper, askew, then Save: the kept picture is the paper and no table", async () => {
    // (the made-up paper is the photo's middle: a sixth in from each edge. The far corners first, so none crosses another)
    const ph = await page.evaluate(() => { const r = document.querySelector('[data-paper-edit] canvas[aria-label="The photo"]')!.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
    const L = ph.x + ph.w / 6 + 6, Rr = ph.x + (ph.w * 5) / 6 - 6, T = ph.y + ph.h / 6 + 6, Bm = ph.y + (ph.h * 5) / 6 - 6;
    const want: Box = [{ x: L + 30, y: T + 20 }, { x: Rr, y: T }, { x: Rr - 12, y: Bm }, { x: L, y: Bm - 16 }];
    for (const i of [2, 1, 3, 0]) { const now = await corners(); await touchDrag(now[i].x, now[i].y, want[i].x - now[i].x, want[i].y - now[i].y); }
    const got = await corners();
    expect(got.map((g, i) => same(g, want[i], 3))).toEqual([true, true, true, true]);
    await page.locator("[data-paper-edit]").getByRole("button", { name: "Save", exact: true }).click();
    await page.waitForFunction(() => (window as any).__saved, null, { timeout: 30_000 });
    const saved = await page.evaluate(() => (window as any).__saved);
    expect(saved.w).toBeGreaterThan(300);
    expect(saved.h).toBeGreaterThan(300);
    // (the table is brown, its red 37 above its blue; the paper is white. Every corner and the middle of what was kept is paper)
    for (const [r, g, b] of saved.px) { expect(Math.abs(r - b)).toBeLessThan(15); expect(g).toBeGreaterThan(200); }
    expect(pageErrors).toEqual([]);
  }, 120_000);

  it("Batch 258: a trip photo keeps its straight box: a corner brings its two sides, a side moves alone", async () => {
    await page.goto(`${base}/crop-harness.html?kind=photo`, { waitUntil: "load" });
    await page.locator('[data-paper-edit][data-photo-crop] [data-corner="0"]').waitFor({ timeout: 60_000 });
    await page.waitForTimeout(600);
    expect(await page.locator("[data-paper-edit] [data-fit-hint]").innerText()).toBe("Drag a side or a corner to crop.");
    const b = await corners();
    await touchDrag(b[0].x + 4, b[0].y + 4, 30, 36);
    const a = await corners();
    expect(same(a[0], { x: b[0].x + 30, y: b[0].y + 36 }, 3)).toBe(true);
    expect(same(a[1], { x: b[1].x, y: b[1].y + 36 }, 3)).toBe(true);
    expect(same(a[3], { x: b[3].x + 30, y: b[3].y }, 3)).toBe(true);
    expect(same(a[2], b[2])).toBe(true);
    const m = await sideMiddle(1);
    await touchDrag(m.x, m.y, -40, 9);
    const c = await corners();
    expect(same(c[1], { x: a[1].x - 40, y: a[1].y }, 3)).toBe(true);
    expect(same(c[2], { x: a[2].x - 40, y: a[2].y }, 3)).toBe(true);
    expect(same(c[0], a[0]) && same(c[3], a[3])).toBe(true);
    expect(pageErrors).toEqual([]);
  }, 120_000);
});
