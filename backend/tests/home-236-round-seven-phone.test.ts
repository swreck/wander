/**
 * Batch 236, round seven: the lead's one ruling after reader 236-f (the new Home only, behind the start-simple switch).
 * In Scout's card the evening question and the nightly ask stood 16.5 pt under their hairline (words from 362.5, the line
 * at 345 to 346) while their buttons ended 12.5 pt above the card's edge. The two the same: 12 to 13 pt each, within half
 * a point. Measured on what is drawn in the walks (scratchpad steps log); this holds the padding that makes it.
 * Rules from frontend/src (B236_SRC points at 2.0's 5347bc5 to see it fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B236_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const first = read("components/HomeFirst.tsx");
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };
const asks = between(first, "<div data-scout-asks={asks.name}", "</div>\n      )}");

describe("the evening question and the nightly ask: as much space above as below", () => {
  // (the question's 15 pt words on their 20.6 pt line draw their first pixel 4.5 pt under the line's top, measured: 16.5
  // drawn with 12 of padding; the outlined answers draw to their box's edge, and the card's 1 pt border sits under them)
  const WORDS_TOP = 4.5, BORDER = 0.5;
  const pad = (name: string) => Number(asks.match(new RegExp(`\\b${name}-(\\d+(?:\\.\\d+)?)\\b`))?.[1]) * 4;
  it("8 pt over the words, 12 under the answers: 12.5 drawn each side", () => {
    expect(asks).toContain('className="border-t border-[#efe9df] px-4 pt-2 pb-3"');
    const above = pad("pt") + WORDS_TOP, below = pad("pb") + BORDER;
    expect(above).toBeGreaterThanOrEqual(12);
    expect(above).toBeLessThanOrEqual(13);
    expect(below).toBeGreaterThanOrEqual(12);
    expect(below).toBeLessThanOrEqual(13);
    expect(Math.abs(above - below)).toBeLessThanOrEqual(0.5);
  });
  it("nothing else in the block moves: the words, the second line and the answers' row as they were", () => {
    expect(asks).toContain('<p className="text-[15px] leading-snug text-[#3a3128]" data-scout-asks-words>{asks.words}</p>');
    expect(asks).toContain('<div className="flex flex-wrap gap-2 mt-2">');
  });
});
