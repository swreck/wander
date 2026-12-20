/**
 * Batch 232r, the 2d notes: a city photo's caption cut to "I…". The caption was one line: the place's words shrank to
 * nothing beside the photographer's credit, which never gives way (Google's credit is the photographer's due). Fixed
 * means: never a cut inside a word; the caption takes two lines before anything is cut; then the place's last whole
 * words give way, marked "…"; the credit stays whole; a place with no whole word left goes, and its dot with it.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const B: any = await import(`${SRC}/lib/bandCaption.ts`).catch(() => ({}));
// (two lines of the band, as a stand-in measure: forty letters)
const fits = (t: string) => t.length <= 40;
const CREDIT = "Photo: Nguyen Van An";

describe("a band's caption", () => {
  it("whole when it fits in two lines", () => {
    expect(B.captionWords("Hoan Kiem Lake", CREDIT, fits)).toBe("Hoan Kiem Lake · Photo: Nguyen Van An");
    expect(B.captionWords(null, CREDIT, fits)).toBe(CREDIT);
    expect(B.captionWords("Hoan Kiem Lake", null, fits)).toBe("Hoan Kiem Lake");
  });
  it("too long: the place's last whole words give way, marked \"…\"; the credit stays whole", () => {
    const t = B.captionWords("Imperial Citadel of Thang Long", CREDIT, fits);
    expect(t).toBe("Imperial Citadel… · Photo: Nguyen Van An");
    expect(fits(t)).toBe(true);
  });
  it("never a cut inside a word: no whole word fits, and the place goes with its dot", () => {
    const t = B.captionWords("Imperial Citadel of Thang Long", "Photo: Nguyen Van An Thanh Long Binh", fits);
    expect(t).toBe("Photo: Nguyen Van An Thanh Long Binh");
    for (const x of [t, B.captionWords("Imperial Citadel of Thang Long", CREDIT, fits)]) expect(x).not.toMatch(/\b\w{1,2}…/);
  });
  it("the day page's band and the card's band draw it through one component that measures two lines", () => {
    const c = read("components/BandCaption.tsx");
    expect(c).toMatch(/captionWords\(place, credit, fits\)/);
    expect(c).toMatch(/new ResizeObserver\(fit\)/);
    expect(read("pages/DayPage.tsx")).toMatch(/<BandCaption place=\{cap\.place\} credit=\{cap\.credit\}/);
    expect(read("components/CityPhotoBand.tsx")).toMatch(/<BandCaption place=\{cap\.place && cap\.place\.length > 34 \? cap\.place\.split\(","\)\[0\] : cap\.place\} credit=\{cap\.credit\}/);
    // (the one-line rules are gone: nothing truncates a caption's words)
    expect(read("components/CityPhotoBand.tsx")).not.toMatch(/data-band-caption[^>]*whitespace-nowrap/);
    expect(read("pages/DayPage.tsx")).not.toMatch(/whitespace-nowrap pointer-events-none" data-band-caption/);
  });
});
