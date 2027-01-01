/**
 * A TRAVELER'S NAME, HEARD BY A MICROPHONE, IS SPELLED THE TRIP'S WAY (Batch 266). Ken, Jan 1 2027: "when I dictate
 * into Scout, it's almost always two S's, and I would prefer if it were not."
 * Fixed means:
 * (a) the rule (frontend/src/lib/spellNames.ts): a capitalized word of four letters or more that differs from one
 *     person's first name only in letters written once or twice becomes that name; a possessive keeps its ending; a
 *     word that is itself someone on the trip, a short name, a lower-case word and a name two people would both claim
 *     are never touched;
 * (b) in a real browser at 402 pt: what Wander's microphone hears lands in Scout's box with the name the trip's way;
 * (c) words written into the box with the other spelling (as the iPhone keyboard's own microphone writes them) stay
 *     as written in the box, and go to Scout, and show in the person's own bubble, with the name the trip's way.
 * The people are made up. Wander's own ChatBubble, drawn by Vite from frontend/src; the speech recognizer is a
 * stand-in. Only Ken's iPhone shows what its own dictation writes.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";
import { spellNames, namesFrom } from "../../frontend/src/lib/spellNames.js";

const PEOPLE = ["Larisa Rivers", "Allison", "Ken", "Bea", "Andy"];

describe("the rule", () => {
  it("a name heard with a letter doubled, or written once where the trip doubles it, is spelled the trip's way", () => {
    expect(spellNames("Ask Larissa about dinner", PEOPLE)).toBe("Ask Larisa about dinner");
    expect(spellNames("Alison and Larissa are at the market", PEOPLE)).toBe("Allison and Larisa are at the market");
    expect(spellNames("LARISSA", PEOPLE)).toBe("Larisa");
  });
  it("a possessive keeps its ending", () => {
    expect(spellNames("Is Larissa's ceramics class today? Larissa’s bag is here.", PEOPLE)).toBe("Is Larisa's ceramics class today? Larisa’s bag is here.");
  });
  it("the trip's own spelling, a short name, a lower-case word and other words are left alone", () => {
    const same = "Larisa and Allison met Ken, Kenn, Bea and Beea. The larissa ferry leaves at noon. Andy is early.";
    expect(spellNames(same, PEOPLE)).toBe(same);
  });
  it("a word that is itself someone on the trip is never changed; two names that read alike claim no other word", () => {
    expect(spellNames("Allan and Alan and Allann", ["Allan", "Alan"])).toBe("Allan and Alan and Allann");
  });
  it("nobody known yet: nothing is changed", () => {
    expect(spellNames("Ask Larissa", [])).toBe("Ask Larissa");
  });
  it("the names come from everyone People lists: those with Wander and those only on the trip's list", () => {
    expect(namesFrom({ people: [{ name: "Larisa Rivers" }, { name: "Ken" }], notInvited: ["Allison Stone"], alsoOnTrip: ["Bea"] })).toEqual(["Larisa", "Ken", "Allison", "Bea"]);
    expect(namesFrom({})).toEqual([]);
  });
});

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const W = 402, H = 874;
let server: any, browser: any, base = "";
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-names-"));

beforeAll(async () => {
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  const harness = {
    name: "names-harness",
    configureServer(s: any) {
      s.middlewares.use(async (req: any, res: any, next: any) => {
        if (req.url !== "/names-harness.html") return next();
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
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind(), harness], server: { host: "127.0.0.1", port: 5199, strictPort: false, hmr: false } });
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

async function openScout(peopleAnswers = true) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const sent: string[] = [];
  const errors: string[] = [];
  let askedPeople = 0;
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  await page.addInitScript(() => {
    localStorage.setItem("wander_token", "made-up-token");
    localStorage.setItem("wander_user", "Pat");
    localStorage.setItem("wander_me", JSON.stringify({ code: "pat", displayName: "Pat", travelerId: "made-up-traveler" }));
    localStorage.setItem("wander:last-trip-id", "made-up-trip");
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
    if (/\/api\/people\/made-up-trip/.test(req.url())) {
      askedPeople++;
      if (!peopleAnswers) return route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "made-up failure" }) });
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ people: [{ name: "Pat", isMe: true }, { name: "Larisa" }], canSendLinks: false, notInvited: [], alsoOnTrip: ["Allison Stone"] }) });
    }
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not here" }) });
  });
  await page.goto(`${base}/names-harness.html`, { waitUntil: "load" });
  await page.waitForFunction(() => {
    if (document.querySelector("[data-scout-mic]")) return true;
    window.dispatchEvent(new CustomEvent("wander-open-chat", { detail: {} }));
    return false;
  }, undefined, { timeout: 100_000, polling: 500 });
  // (the panel asks People for the trip's names as it opens)
  await expect.poll(() => askedPeople, { timeout: 10_000 }).toBeGreaterThan(0);
  await page.waitForTimeout(400);
  return { page, sent, errors, asked: () => askedPeople };
}
const boxWords = (page: any): Promise<string> => page.evaluate(() => (document.querySelector("textarea") as HTMLTextAreaElement | null)?.value ?? "");
async function tap(page: any, sel: string) {
  const b = await page.locator(sel).first().boundingBox();
  await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  await page.waitForTimeout(300);
}

describe("on a phone, in Scout", () => {
  it("what Wander's microphone hears lands in the box with the name the trip's way", async () => {
    const { page, sent, errors, asked } = await openScout();
    try {
      await tap(page, "[data-scout-mic]");
      expect(await page.evaluate(() => (window as any).__say("What is Larissa's plan with Alison tomorrow?"))).toBe(true);
      await page.waitForTimeout(300);
      expect(await boxWords(page)).toBe("What is Larisa's plan with Allison tomorrow?");
      // (the phone hears on, word by word: each new hearing replaces the last)
      for (const more of ["What is Larissa's plan with Alison tomorrow? And", "What is Larissa's plan with Alison tomorrow? And where", "What is Larissa's plan with Alison tomorrow? And where is Larissa now?"]) {
        await page.evaluate((w: string) => (window as any).__say(w), more);
        await page.waitForTimeout(120);
      }
      expect(await boxWords(page)).toBe("What is Larisa's plan with Allison tomorrow? And where is Larisa now?");
      await tap(page, "[data-scout-mic]");
      expect(await boxWords(page)).toBe("What is Larisa's plan with Allison tomorrow? And where is Larisa now?");
      expect(sent, "something was sent to Scout before Send").toEqual([]);
      // (People is asked once, not at every word)
      expect(asked()).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      await page.context().close();
    }
  }, 120_000);

  it("People does not answer: the words land as heard, and People is not asked again at every word", async () => {
    const { page, errors, asked } = await openScout(false);
    try {
      await tap(page, "[data-scout-mic]");
      for (const heard of ["Ask", "Ask Larissa", "Ask Larissa about", "Ask Larissa about dinner"]) {
        expect(await page.evaluate((w: string) => (window as any).__say(w), heard)).toBe(true);
        await page.waitForTimeout(150);
      }
      expect(await boxWords(page)).toBe("Ask Larissa about dinner");
      expect(asked()).toBe(1);
      expect(errors).toEqual([]);
    } finally {
      await page.context().close();
    }
  }, 120_000);

  it("words written into the box with the other spelling go to Scout, and show as the person's own, the trip's way", async () => {
    const { page, sent, errors } = await openScout();
    try {
      await page.locator("textarea").first().fill("Where is Larissa going with Ken?");
      await page.waitForTimeout(200);
      // (the box is never rewritten under a keyboard: it reads as written until Send)
      expect(await boxWords(page)).toBe("Where is Larissa going with Ken?");
      await tap(page, '[aria-label="Send message"]');
      await expect.poll(() => sent.length, { timeout: 10_000 }).toBeGreaterThan(0);
      expect(sent[0]).toContain("Where is Larisa going with Ken?");
      expect(sent[0]).not.toContain("Larissa");
      await expect.poll(() => page.evaluate(() => document.body.innerText.includes("Where is Larisa going with Ken?")), { timeout: 10_000 }).toBe(true);
      expect(await page.evaluate(() => document.body.innerText.includes("Larissa"))).toBe(false);
      expect(errors).toEqual([]);
    } finally {
      await page.context().close();
    }
  }, 120_000);
});
