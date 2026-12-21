/**
 * Batch 232r, a city photo's caption. The 2d notes: a caption read "I…" (the place's words shrank to nothing beside the
 * photographer's credit). Round two, the fresh reader: laid over the photo, the caption lay on "TODAY · MONDAY, DEC 21"
 * on Home and printed over the forecast line on the day page. Fixed means (the lead's ruling): the caption has a row of
 * its own in the band's flow, under the band's words, small and to the right; it is never positioned over other words;
 * it wraps at whole words, with no "…" and no line clamp; the row holds one line's height from the first frame
 * wherever a photo may come, so a usual caption arriving moves nothing.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
// (the caption's own element: its class list)
const captionClass = (src: string) => (src.match(/<p data-band-caption className="([^"]*)"/) || [])[1] ?? "";

describe("a band's caption", () => {
  it("is one row in the band's flow: never positioned, never cut, never clamped, one line held", () => {
    const c = read("components/BandCaption.tsx");
    const k = captionClass(c);
    expect(k).not.toBe("");
    for (const bad of [/\babsolute\b/, /\bfixed\b/, /\btruncate\b/, /line-clamp/, /whitespace-nowrap/, /text-ellipsis/, /break-all/, /overflow-wrap:anywhere/]) expect(k).not.toMatch(bad);
    expect(k).toMatch(/\btext-right\b/);
    expect(k).toMatch(/min-h-\[14px\]/);
    expect(k).toMatch(/leading-\[14px\]/);
    // (no measuring and no cutting: the words are the place and the credit, whole)
    expect(c).not.toMatch(/ResizeObserver|useLayoutEffect|captionWords|…/);
    expect(c).toMatch(/\.join\(" · "\)/);
    expect(fs.existsSync(`${SRC}/lib/bandCaption.ts`)).toBe(false);
  });
  it("Home's band and the day page's band draw it after their own words, wherever a photo may come", () => {
    const band = read("components/CityPhotoBand.tsx");
    // (after the city's name, inside the words' block; held when the city may have a photo, with no words until it is drawn)
    // (Batch 236 C: not on the new card's band when no photo is coming: no empty caption row under its words)
    expect(band).toMatch(/\{name \|\| city\.name\}<\/p>\}\n(?:.*\n){0,4}\s*\{mayPhoto && !bare && <BandCaption /);
    expect(band).toMatch(/const shownCap = photo\?\.src \? cap : null;/);
    expect(band).not.toMatch(/<BandCaption[^>]*className=/);
    const day = read("pages/DayPage.tsx");
    expect(day).toMatch(/\{weather\}\n(?:.*\n){0,4}\s*\{bandMayPhoto && <BandCaption place=\{bandPhoto\?\.src \? cap\.place : null\} credit=\{bandPhoto\?\.src \? cap\.credit : null\} \/>\}/);
    expect(day).not.toMatch(/<BandCaption[^>]*className=/);
  });
  it("round two: the story's city cover draws it the same way, on its own row under the city's words", () => {
    const story = read("pages/TripStoryPage.tsx");
    // (no caption of its own laid over the photo)
    expect(story).not.toMatch(/<p data-band-caption/);
    expect(story).toMatch(/import BandCaption from "\.\.\/components\/BandCaption";/);
    // (inside the words' block, after the days line)
    expect(story).toMatch(/\{days\} day\{days === 1 \? "" : "s"\}<\/p>\n(?:.*\n){0,3}\s*\{!!cityId && <BandCaption /);
    // (the words' block is in the cover's flow, never positioned over the photo's words)
    const words = (story.match(/<div className=\{`([^`]*)`\}>\n\s*<h2 className="text-2xl font-light/) || [])[1] ?? "";
    expect(words).not.toBe("");
    expect(words).not.toMatch(/\babsolute\b/);
    expect(story).toMatch(/data-story-cover className=\{`[^`]*min-h-\[132px\][^`]*flex items-end/);
  });
});
