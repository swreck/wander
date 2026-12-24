/**
 * Batch 246, second round: on the Khmer allergy card the Khmer is the main writing. A server in Siem Reap is handed the
 * phone and reads the Khmer; the English block at the card's foot is for staff who read English and for the person
 * holding the phone. Before, the Khmer body was the smallest writing on the card (15.2 px at 393 × 852) and the English
 * under it looked larger. Fixed means: at 393 × 852 the card fits one screen with no scroll, the Khmer body is at least
 * 16.6 px (the old card's), and the English block is plainly smaller (about 0.8 of the Khmer, line height 1.35, the same
 * dark colour). The Vietnamese and the Japanese cards draw as they did.
 *
 * Drawn for real: Wander's own PhraseCard, by Vite from frontend/src with the app's own styles, in Chrome at 393 × 852
 * (an iPhone 16), signed in as a made-up traveler on a made-up trip, the server's answers stood in for; Show large is
 * tapped on the card's row, as a person does. Written before the change and shown failing on ea13921 (B246_SRC points at
 * that commit's frontend/src). The cards' words are the shape the trip's cards have; no traveler is named.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { closeChrome } from "./fixtures/close-chrome.js";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

const SRC = process.env.B246_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const ROOT = path.dirname(SRC);
const MODULES = new URL("../../frontend/node_modules", import.meta.url).pathname;
const O: Record<string, any> = await import(`${SRC}/lib/phraseOrder.ts`);
const W = 393, H = 852;

type Line = { country: string; english: string; romaji: string; script: string; headline: string };
const CARDS: Record<string, Line> = {
  "vietnam": {
    "country": "vietnam",
    "english": "Shellfish allergy",
    "romaji": "Food allergy. I am severely allergic to crustaceans and shelled molluscs, including shrimp, crab, clams, scallops, oysters, mussels, squid and octopus. Fish sauce is still fine. Please note: don't use these in any form, including in sauces, broths and seasonings. No shrimp paste, ba khía (fermented crab), crab paste or any fermented paste made from the seafood above. No cross-contact while cooking. Thank you for your help.",
    "script": "Nước mắm (Fish Sauce) vẫn sử dụng được.\n\nVui lòng lưu ý:\n• Không sử dụng các nguyên liệu trên dưới bất kỳ hình thức nào, kể cả trong nước sốt, nước dùng và gia vị.\n• Không sử dụng mắm tôm, ba khía, mắm cua hoặc bất kỳ loại mắm nào được chế biến từ các loại hải sản kể trên.\n• Không lẫn chéo trong quá trình chế biến.\n\nXin cảm ơn các bạn đã hỗ trợ.",
    "headline": "DỊ ỨNG THỰC PHẨM\nTôi bị dị ứng nặng với động vật giáp xác và động vật thân mềm có vỏ, bao gồm:\n\n🚫 🦐 🦀 🦞 🦑 🐙 🦪 🐚\nTÔM · CUA · NGHÊU\nSÒ ĐIỆP · HÀU · VẸM\nMỰC · BẠCH TUỘC"
  },
  "cambodia": {
    "country": "cambodia",
    "english": "Shellfish allergy",
    "romaji": "Food allergy. I have a severe allergy. I cannot eat: shrimp, crab, lobster, squid, snails, oysters. I can eat fish sauce. Please do not add shrimp paste, dried shrimp or oyster sauce. Please do not add hard-shelled seafood. It can endanger life. Thank you. Then the same in English.",
    "script": "ខ្ញុំអាចញ៉ាំទឹកត្រីបាន។\n\n• សូមកុំដាក់ កាពិ · បង្គាក្រៀម · ទឹកប្រេងខ្យង\n• សូមកុំដាក់ អាហារសមុទ្រមានសំបករឹង\n• អាចបង្កគ្រោះថ្នាក់ដល់ជីវិត។\n\nអរគុណ\n\nSHELLFISH ALLERGY\nNo shrimp, crab, lobster, squid, octopus, clams, oysters, mussels, scallops or snails. Fish sauce is fine. No shrimp paste, dried shrimp or oyster sauce. No food that touched them. A reaction can be life-threatening. Thank you.",
    "headline": "អាលែកហ្ស៊ីអាហារ\nខ្ញុំមានអាលែកហ្ស៊ីធ្ងន់ធ្ងរ។ ខ្ញុំមិនអាចញ៉ាំ៖\n\n🚫 🦐 🦀 🦞 🦑 🐙 🦪 🐚\nបង្គា · ក្ដាម · បង្កង\nត្រីមឹក · ខ្យង · អយស្ទ័រ"
  },
  "japan": {
    "country": "japan",
    "english": "Shellfish allergy",
    "romaji": "Food allergy. Shrimp, crab, squid, octopus, shellfish: I cannot eat them. I have a severe food allergy. To avoid an allergic reaction that could endanger my life, I must avoid food that contains or has touched crustaceans, mollusks and shellfish: shrimp, crab, lobster, squid, octopus, clams, oysters, mussels, scallops, abalone. If you aren't sure what is in the food, please tell me. Thank you.",
    "script": "私には、深刻な食物アレルギーがあります。命に危険を及ぼす可能性のあるアレルギー反応を避けるため、甲殻類・軟体動物・貝類（えび、かに、ロブスター、いか、たこ、あさり、はまぐり、かき、ムール貝、ほたて、あわび）に触れた、またはこれらを含む食品を避けなければなりません。\n食事に何が含まれているか不明な場合には、私に教えてください。\nよろしくお願いします。",
    "headline": "食物アレルギー\n\n🚫 🦐 🦀 🦞 🦑 🐙 🦪 🐚\nえび・かに・いか\nたこ・貝類\n食べられません"
  }
};

let server: any, browser: any, base = "";
const CACHE = fs.mkdtempSync(path.join(os.tmpdir(), "wander-b246c-"));

beforeAll(async () => {
  const { createServer } = await import(`${MODULES}/vite/dist/node/index.js`);
  const react = (await import(`${MODULES}/@vitejs/plugin-react/dist/index.js`)).default;
  const tailwind = (await import(`${MODULES}/@tailwindcss/vite/dist/index.mjs`)).default;
  // one page: the app's styles and the phrase sheet, signed in as a made-up traveler
  const harness = {
    name: "phrase-harness",
    configureServer(s: any) {
      s.middlewares.use(async (req: any, res: any, next: any) => {
        if (req.url !== "/phrase-harness.html") return next();
        const html = await s.transformIndexHtml(req.url, `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body><div id="root"></div>
<script type="module">
import "/src/index.css";
import React from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "/src/contexts/AuthContext.tsx";
import PhraseCard from "/src/components/PhraseCard.tsx";
const h = React.createElement;
createRoot(document.getElementById("root")).render(h(AuthProvider, null, h(MemoryRouter, { initialEntries: ["/"] }, h(PhraseCard, { mode: "sheet" }))));
</script></body></html>`);
        res.setHeader("Content-Type", "text/html"); res.end(html);
      });
    },
  };
  server = await createServer({ configFile: false, root: ROOT, cacheDir: CACHE, logLevel: "silent", plugins: [react(), tailwind(), harness], server: { host: "127.0.0.1", port: 5246, strictPort: false, hmr: false } });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, "");
  const { chromium } = await import(`${MODULES}/playwright/index.mjs`);
  browser = await chromium.launch({ channel: "chrome", headless: true });
  // (a fresh Vite root finds and bundles the app's modules on its first page, which then does not draw: one page first,
  // its answer not used, so each card below opens on a warm server)
  await showCard("vietnam").catch(() => null);
}, 300_000);

afterAll(async () => {
  await closeChrome(browser);
  await server?.close();
  fs.rmSync(CACHE, { recursive: true, force: true });
});

type Drawn = { scrolls: boolean; body: { px: number; lh: number; color: string; text: string; lang: string } | null; english: { px: number; lh: number; color: string; text: string; lang: string; inCard: boolean } | null; paragraphs: number };

/** A fresh phone: the phrase sheet on `country`'s tab, Show large tapped on the allergy card's row; what the card draws */
async function showCard(country: string): Promise<Drawn> {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (e: Error) => errors.push(e.message.slice(0, 200)));
  await page.addInitScript(() => {
    localStorage.setItem("wander_token", "made-up-token");
    localStorage.setItem("wander_user", "Pat");
    localStorage.setItem("wander_me", JSON.stringify({ code: "pat", displayName: "Pat", travelerId: "made-up-traveler" }));
    localStorage.setItem("wander:last-trip-id", "made-up-trip");
  });
  const c = CARDS[country];
  await page.route("**/api/**", async (route: any) => {
    const url = route.request().url();
    if (/\/api\/auth\/me/.test(url)) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ code: "pat", displayName: "Pat", travelerId: "made-up-traveler" }) });
    if (/\/api\/phrases\/trip\/made-up-trip\/mine/.test(url)) return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ order: [], hidden: [] }) });
    if (/\/api\/phrases\/trip\/made-up-trip\?/.test(url)) {
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify([{ id: `card-${country}`, english: c.english, romaji: c.romaji, script: c.script, headline: c.headline, country, followUps: [], addedBy: "Pat" }]) });
    }
    return route.fulfill({ status: 404, contentType: "application/json", body: JSON.stringify({ error: "not here" }) });
  });
  try {
    await page.goto(`${base}/phrase-harness.html`, { waitUntil: "load" });
    // (the sheet opens when a button asks; it draws nothing until it has a signed-in person and a language)
    const row = page.locator('[data-must-see] button:has-text("Show large")');
    await page.waitForFunction(({ country }: { country: string }) => {
      if (document.querySelector("[data-must-see] button")) return true;
      window.dispatchEvent(new CustomEvent("wander-open-phrases", { detail: { countries: [country], tripId: "made-up-trip" } }));
      return false;
    }, { country }, { timeout: 100_000, polling: 500 });   // (a first draw at a fresh Vite root can take a minute)
    await row.first().click();
    await page.locator("div[data-large-card]").waitFor({ timeout: 10_000 });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(800);
    const drawn: Drawn = await page.evaluate(() => {
      const card = document.querySelector("div[data-large-card]") as HTMLElement;
      const box = card.parentElement as HTMLElement;
      const read = (p: Element | null) => {
        if (!p) return null;
        const s = getComputedStyle(p);
        return { px: parseFloat(s.fontSize), lh: parseFloat(s.lineHeight) / parseFloat(s.fontSize), color: s.color, text: (p as HTMLElement).innerText, lang: p.getAttribute("lang") || "" };
      };
      const ps = [...card.querySelectorAll("p")];
      const body = ps.find((p) => !p.hasAttribute("data-large-title") && !p.hasAttribute("data-large-headline") && !p.hasAttribute("data-large-english")) || null;
      const english = document.querySelector("[data-large-english]");
      return {
        scrolls: box.scrollHeight > box.clientHeight + 1,
        body: read(body),
        english: english ? { ...read(english)!, inCard: card.contains(english) } : null,
        paragraphs: ps.length,
      };
    });
    expect(errors).toEqual([]);
    return drawn;
  } finally {
    await context.close();
  }
}

describe("the English block at the foot of a card: found only where it is plain English after a blank line", () => {
  it("the Khmer card's English block is found, and the Khmer before it is kept whole", () => {
    const b = O.englishBlock?.(CARDS.cambodia.script);
    expect(b, "no englishBlock in lib/phraseOrder").toBeTruthy();
    expect(b.english.startsWith("SHELLFISH ALLERGY\n")).toBe(true);
    expect(CARDS.cambodia.script.endsWith(b.english)).toBe(true);
    expect(b.before.endsWith("អរគុណ")).toBe(true);
    expect(CARDS.cambodia.script.startsWith(b.before)).toBe(true);
    expect(/[A-Za-z]/.test(b.before)).toBe(false);
  });
  it("no other card or line has one: Vietnam's, Japan's, their emergency lines, an all-English line, no blank line", () => {
    expect(O.englishBlock?.(CARDS.vietnam.script)).toBeNull();
    expect(O.englishBlock?.(CARDS.japan.script)).toBeNull();
    expect(O.englishBlock?.("救急車を呼んでください。\n119")).toBeNull();
    expect(O.englishBlock?.("អាលែកហ្ស៊ីធ្ងន់ធ្ងរ\nសូមជួយហៅឡានពេទ្យ 119")).toBeNull();
    expect(O.englishBlock?.("អរគុណ\n\nCall 119")).toBeNull();
    expect(O.englishBlock?.("Thank you.\n\nThank you.")).toBeNull();
    expect(O.englishBlock?.("អរគុណ")).toBeNull();
  });
});

describe("Show large on the Khmer card, at 393 × 852: the Khmer is the main writing, and all of it is on one screen", () => {
  it("the Khmer body is at least 16.6 px; the English block is about 0.8 of it, line height 1.35, the same colour, inside the card; nothing to scroll", async () => {
    const d = await showCard("cambodia");
    expect(d.scrolls, "the card scrolls").toBe(false);
    expect(d.body?.lang).toBe("km");
    expect(d.body!.px, `Khmer body ${d.body?.px} px`).toBeGreaterThanOrEqual(16.6);
    expect(d.english, "no English block drawn of its own").toBeTruthy();
    expect(d.english!.lang).toBe("en");
    expect(d.english!.inCard).toBe(true);
    const ratio = d.english!.px / d.body!.px;
    expect(ratio, `English ${d.english!.px} px against Khmer ${d.body!.px} px`).toBeGreaterThan(0.75);
    expect(ratio).toBeLessThan(0.85);
    expect(d.english!.lh).toBeCloseTo(1.35, 2);
    expect(d.english!.color).toBe(d.body!.color);
    expect(d.english!.text.trim()).toBe(O.englishBlock(CARDS.cambodia.script).english);
    // (the Khmer before it is all there, and no English in it)
    expect(d.body!.text.trim()).toBe(O.englishBlock(CARDS.cambodia.script).before);
  }, 200_000);
  for (const country of ["vietnam", "japan"]) {
    it(`${country === "vietnam" ? "the Vietnamese" : "the Japanese"} card draws as before: one paragraph of its words, whole, and no English block`, async () => {
      const d = await showCard(country);
      expect(d.english).toBeNull();
      expect(d.paragraphs).toBe(3);
      expect(d.body!.text.replace(/\s+/g, "")).toBe(CARDS[country].script.replace(/\s+/g, ""));
      expect(d.scrolls).toBe(false);
    }, 200_000);
  }
});
