/**
 * Scout's mic in its panel puts no cursor in the text box (the eleven-moment walk, moment 9: Ken on Wed Dec 23 at 10 AM
 * asks Scout by voice). Met in the walk: after a tap on the panel's mic, the text box had the focus, so on an iPhone the
 * keyboard rises over half the screen while he talks. Fixed means, in a real browser at 402 pt with touch:
 * (a) a tap on the mic leaves the box without the cursor, whether Scout was opened to read or opened ready to type
 *     (then the box gives the cursor back, so the keyboard goes down while he talks);
 * (b) what is said lands in the box and waits there: nothing is sent until Send;
 * (c) the tap that stops the mic does not put the cursor in the box either;
 * (d) a tap on the box itself still gives it the cursor, as before (the keyboard rises for typing).
 * Wander's own ChatBubble, drawn by Vite from frontend/src with the app's styles; the phone's speech recognizer is a
 * stand-in that hands over words as an iPhone's does (this browser has no microphone). Only Ken's iPhone confirms the
 * keyboard itself. MIC_SRC points at an older frontend/src, to see it fail.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

const SRC = process.env.MIC_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const W = 402, H = 874;
let server: any, browser: any, base = "";
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-mic-"));

beforeAll(async () => {
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  // one page: the app's styles and Scout's panel, signed in as a made-up planner, on a made-up trip
  const harness = {
    name: "mic-harness",
    configureServer(s: any) {
      s.middlewares.use(async (req: any, res: any, next: any) => {
        if (req.url !== "/mic-harness.html") return next();
        const html = await s.transformIndexHtml(req.url, `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div>
<script type="module">
import "/src/index.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "/src/contexts/AuthContext.tsx";
import ChatBubble from "/src/components/ChatBubble.tsx";
const h = React.createElement;
createRoot(document.getElementById("root")).render(h(AuthProvider, null, h(MemoryRouter, { initialEntries: ["/"] },
  h(ChatBubble, { context: { page: "Home", tripId: "made-up-trip" }, onDataChanged: () => {}, hideBubble: true }))));
</script></body></html>`);
        res.setHeader("Content-Type", "text/html"); res.end(html);
      });
    },
  };
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind(), harness], server: { host: "127.0.0.1", port: 5198, strictPort: false, hmr: false } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
}, 180_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

/** A fresh page with Scout's panel open: "read" as from an answer's notice, "type" as from Scout's tab or its row */
async function openScout(how: "read" | "type") {
  // (a phone of its own each time: a draft kept on one phone would wait in the next one's box)
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const sent: string[] = [];
  const errors: string[] = [];
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  await page.addInitScript(() => {
    localStorage.setItem("wander_token", "made-up-token");
    localStorage.setItem("wander_user", "Pat");
    localStorage.setItem("wander_me", JSON.stringify({ code: "pat", displayName: "Pat", travelerId: "made-up-traveler" }));
    // the phone's speech recognizer, a stand-in: start and stop as an iPhone's; window.__say hands over what was heard
    let live: any = null;
    class Rec {
      continuous = false; interimResults = false; lang = "";
      onresult: any = null; onerror: any = null; onend: any = null;
      start() { live = this; }
      stop() { const me = this; setTimeout(() => { if (live === me) live = null; me.onend?.(); }, 30); }
      abort() { this.stop(); }
    }
    (window as any).webkitSpeechRecognition = Rec;
    (window as any).SpeechRecognition = Rec;
    (window as any).__say = (words: string) => { live?.onresult?.({ results: [[{ transcript: words }]] }); return !!live; };
  });
  await page.route("**/api/**", async (route: any) => {
    const req = route.request();
    if (req.method() === "POST" && /\/api\/chat(\?|$)/.test(req.url())) sent.push(req.postData() || "");
    if (/\/api\/auth\/me/.test(req.url())) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ code: "pat", displayName: "Pat", travelerId: "made-up-traveler" }) });
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not here" }) });
  });
  await page.goto(`${base}/mic-harness.html`, { waitUntil: "load" });
  // (the panel listens for "wander-open-chat" once it has drawn; closed, with no bubble, it draws nothing to wait for)
  await page.waitForFunction((read: boolean) => {
    if (document.querySelector("[data-scout-mic]")) return true;
    window.dispatchEvent(new CustomEvent("wander-open-chat", { detail: read ? { read: true } : {} }));
    return false;
  }, how === "read", { timeout: 100_000, polling: 500 });   // (a first draw at a fresh Vite root can take a minute)
  await page.waitForTimeout(400);
  return { page, sent, errors };
}
const boxFocused = (page: any): Promise<boolean> => page.evaluate(() => document.activeElement instanceof HTMLTextAreaElement);
const boxWords = (page: any): Promise<string> => page.evaluate(() => (document.querySelector("textarea") as HTMLTextAreaElement | null)?.value ?? "");
/** A finger's tap at the middle of what `sel` finds */
async function tap(page: any, sel: string) {
  const b = await page.locator(sel).first().boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(300);
}

describe("Scout's mic raises no keyboard (moment 9)", () => {
  for (const how of ["read", "type"] as const) {
    it(`opened ${how === "read" ? "to read" : "ready to type"}: the mic's tap leaves the box without the cursor; the words wait; stopping leaves it too; the box itself still takes it`, async () => {
      const { page, sent, errors } = await openScout(how);
      try {
        // (Batch 241 A1: on a phone, opening Scout never puts the cursor in the box; the keyboard rises when the box is tapped)
        expect(await boxFocused(page)).toBe(false);
        expect(await page.locator("[data-scout-mic]").getAttribute("aria-label")).toBe("Voice input");
        await tap(page, "[data-scout-mic]");
        expect(await page.locator("[data-scout-mic]").getAttribute("aria-label")).toBe("Stop listening");
        expect(await boxFocused(page), "after the mic's tap, the text box has the cursor: an iPhone raises its keyboard").toBe(false);
        expect(await page.evaluate(() => (window as any).__say("What are we doing tomorrow?"))).toBe(true);
        await page.waitForTimeout(300);
        expect(await boxWords(page)).toBe("What are we doing tomorrow?");
        expect(await boxFocused(page)).toBe(false);
        await tap(page, "[data-scout-mic]");
        await page.waitForTimeout(200);
        expect(await page.locator("[data-scout-mic]").getAttribute("aria-label")).toBe("Voice input");
        expect(await boxFocused(page), "after the tap that stops the mic, the text box has the cursor").toBe(false);
        expect(await boxWords(page)).toBe("What are we doing tomorrow?");
        await page.waitForTimeout(1500);
        expect(sent, "something was sent to Scout before Send").toEqual([]);
        await tap(page, "textarea");
        expect(await boxFocused(page), "a tap on the box itself gives it the cursor").toBe(true);
        expect(await boxWords(page)).toBe("What are we doing tomorrow?");
        expect(errors).toEqual([]);
      } finally {
        await page.context().close();
      }
    }, 120_000);
  }
});
