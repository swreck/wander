/**
 * The three phone files that launch Google Chrome close it through closeChrome: a close that never ends costs at most
 * the cap, a close that ends returns at once, a refused close is not an error, and no browser is nothing to do.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { closeChrome } from "./fixtures/close-chrome.js";

describe("closeChrome", () => {
  it("a close that never ends: back after the cap", async () => {
    const t0 = Date.now();
    expect(await closeChrome({ close: () => new Promise<void>(() => {}) }, 300)).toBe("capped");
    expect(Date.now() - t0).toBeLessThan(2000);
  });
  it("a close that ends: back at once; a refused close and no browser are not errors", async () => {
    const t0 = Date.now();
    expect(await closeChrome({ close: async () => {} }, 5000)).toBe("closed");
    expect(await closeChrome({ close: async () => { throw new Error("gone"); } }, 5000)).toBe("closed");
    expect(await closeChrome(null)).toBe("closed");
    expect(Date.now() - t0).toBeLessThan(1000);
  });
  it("every test file that launches Google Chrome closes it through closeChrome, never browser.close() in afterAll", () => {
    const dir = import.meta.dirname;
    const chrome = fs.readdirSync(dir).filter((f) => f.endsWith(".test.ts") && f !== "close-chrome.test.ts" && /channel: "chrome"/.test(fs.readFileSync(path.join(dir, f), "utf-8")));
    expect(chrome.length).toBeGreaterThanOrEqual(3);
    for (const f of chrome) {
      const after = fs.readFileSync(path.join(dir, f), "utf-8").split(/^afterAll\(/m)[1]?.split(/^\}\);?$/m)[0] ?? "";
      expect({ f, closes: /closeChrome\(browser\)/.test(after), bare: /browser\?*\.close\(\)/.test(after) }).toEqual({ f, closes: true, bare: false });
    }
  });
});
