/**
 * Batch 232r, Q12: a city photo's caption is never another photo's. Found in 232p: the phone keeps a city photo's details
 * (its picture's address, its place and its credit) for ever, while the server picks the city's photo again each week
 * and its picture's address answers with whatever photo it holds now (routes/cityPhoto, the "?v=" is only a name). A
 * phone's picture lasts a week; after that, the old address brought the new photo under the old caption.
 * Fixed means: details the server confirmed in the last six days are drawn at once (offline, whatever is kept); older
 * ones are asked again before anything is drawn; and online, the server's details are asked each time Wander opens and,
 * when they name another picture, the photo and its caption change together. A caption is only ever drawn with the
 * picture it came with.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const C: any = await import(`${SRC}/components/CityArrival.tsx`);
const read = (f: string) => fs.readFileSync(`${SRC}/${f}`, "utf-8");
const DAY = 24 * 3600_000, NOW = Date.parse("2026-12-21T00:00:00Z");
// (the copy's older pick and the newer photo: made-up captions)
const OLD = { image: "/api/city-photo/c1/image?v=aaaaaaaaaa", place: "Old Quarter", credit: "A. Walker", at: NOW - 8 * DAY };
const NEW = { image: "/api/city-photo/c1/image?v=bbbbbbbbbb", place: "Hoan Kiem Lake", credit: "B. Rivers" };

describe("a kept caption is drawn only with its own picture", () => {
  it("kept details the server confirmed in the last six days are drawn at once; older ones wait for the server", () => {
    expect(C.KEPT_TRUSTED_MS).toBe(6 * DAY);
    expect(C.keptDrawsNow({ ...OLD, at: NOW - 5 * DAY }, NOW, true)).toBe(true);
    expect(C.keptDrawsNow(OLD, NOW, true)).toBe(false);
    // (kept before this batch, with no date: as old)
    expect(C.keptDrawsNow({ image: OLD.image, place: OLD.place, credit: OLD.credit }, NOW, true)).toBe(false);
    // (no signal: what the phone has is all there is, and its picture is the one it holds)
    expect(C.keptDrawsNow(OLD, NOW, false)).toBe(true);
    expect(C.keptDrawsNow(null, NOW, true)).toBe(false);
  });
  it("the copy's older pick against a newer photo: the newer photo comes with its own caption, never the older one's", () => {
    expect(C.photoToDraw(OLD, NEW)).toEqual({ src: NEW.image, place: NEW.place, credit: NEW.credit });
    expect(C.photoToDraw(OLD, null)).toEqual({ src: OLD.image, place: OLD.place, credit: OLD.credit });
    expect(C.photoToDraw(null, { image: null })).toBeNull();
  });
  it("the band and the first-time photo ask the server each time Wander opens, and keep its answer with the day it came", () => {
    const a = read("components/CityArrival.tsx");
    expect(a).toMatch(/localStorage\.setItem\(infoKey\(cityId\), JSON\.stringify\(\{ \.\.\.i, at: Date\.now\(\) \}\)\)/);
    expect(a).toMatch(/const confirmed = new Set<string>\(\);/);
    // (the band draws kept details at once only by the rule above, then asks the server and draws its answer whole)
    expect(a).toMatch(/keptDrawsNow\(kept, Date\.now\(\), navigator\.onLine !== false\) \? Promise\.resolve\(draw\(photoToDraw\(kept, null\)\)\)/);
    // (Batch 236 C: an answer with no picture also says no photo is coming, for the new card's band)
    expect(a).toMatch(/if \(online && !confirmed\.has\(cityId\)\) askInfo\(cityId\)\.then\(\(fresh\) => first\.then\(\(\) => \{ const s = photoToDraw\(null, fresh\); if \(!s\) markNoBandPhoto\(cityId\); return draw\(s\); \}\)\)/);
    // (the first-time photo, shown once: from what the server gave since Wander opened, else asked for now)
    expect(a).toMatch(/const info: Promise<Info \| null> = confirmed\.has\(cityId\) && kept\?\.image \? Promise\.resolve\(kept\) : askInfo\(cityId, controller\.signal\);/);
  });
});
