/**
 * Batch 236 C: the new Home's day card with no empty bands (behind the start-simple switch). Ken, Dec 21 2026: "A lot of
 * extra space." Met: the day's band with no photo kept its photo's height, its words 30 pt under its top and an empty
 * caption row under them; tonight's box stacked "Show a driver the address" over "Directions in Maps ↗"; 32 pt between
 * the card's parts.
 * Fixed means:
 * - The band with no photo coming: its words with 12 pt above and 12 pt below, no caption row. While the photo's answer is
 *   out, the band keeps the photo's height, so a photo arriving moves nothing; a band with its photo is as it was.
 * - Tonight's box: the driver's button and "Directions in Maps ↗" on one row, as "Until you leave" has them.
 * - The gap between the card's parts is 24 pt; rows keep 44 pt to tap.
 * Rules from frontend/src (B236_SRC points at the commit before, to see them fail). Names are Ken, Larisa, Andy, Julie.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B236_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const band = read("components/CityPhotoBand.tsx");
const arrival = read("components/CityArrival.tsx");
const first = read("components/HomeFirst.tsx");
const card = first.slice(first.indexOf("export function FirstCard"));

describe("the day's band, as Ken opens Home on a day whose city has no photo", () => {
  it("Wander learns a city has no band photo to come: the server answered with none, or the answer or its picture failed", () => {
    expect(arrival).toMatch(/export const BAND_PHOTO_NONE = "wander:band-photo-none";/);
    // (Batch 236 round two, the lead's ruling after reader 236-A 8: the answer is also kept on the phone, so a later open draws the band closed at once)
    expect(arrival).toMatch(/export const bandPhotoNone = \(cityId: string\) => \(noBandPhoto\.has\(cityId\) \|\| noneKept\(cityId\)\) && !cityPhotoKept\(cityId\);/);
    expect(arrival).toMatch(/const s = photoToDraw\(null, fresh\); if \(!s\) markNoBandPhoto\(cityId\); return draw\(s\);/);
    expect(arrival).toMatch(/\.catch\(\(\) => \{ markNoBandPhoto\(cityId\);/);
    // (a photo the phone keeps, or one drawn already, is never "none")
    expect(arrival).toMatch(/function markNoBandPhoto\(cityId: string\) \{\n\s+if \(cityPhotoKept\(cityId\)\) return;/);
  });
  it("the new card's band with no photo coming: 12 pt above its words and 12 below, no caption row", () => {
    expect(band).toMatch(/const bare = simpleBand && mayPhoto && !photo\?\.src && !cityPhotoKept\(city\.id\) && \(offline \|\| bandPhotoNone\(city\.id\)\);/);
    expect(band).toMatch(/\.\.\.\(bare \? \{ paddingTop: 12, minHeight: 0 \} : \{\}\)/);
    expect(band).toMatch(/\$\{bare \? "pb-3" : "pb-2\.5"\}/);
    expect(band).toMatch(/\{mayPhoto && !bare && <BandCaption /);
  });
  it("while the photo's answer is out, the band keeps its photo's height; with its photo, as it was", () => {
    expect(band).toContain("{ paddingTop: 30, minHeight: height }");
    expect(band).toMatch(/const simpleBand = START_SIMPLE && !plain && height !== undefined;/);
  });
  it("the band hears the answer, every hook above the early return", () => {
    expect(band).toMatch(/window\.addEventListener\(BAND_PHOTO_NONE, on\);/);
    const fn = band.slice(band.indexOf("export default function CityPhotoBand"));
    const ret = fn.indexOf("if (photoOnly && !photo?.src && !cityPhotoKept(city.id)) return null;");
    expect(ret).toBeGreaterThan(0);
    for (const h of ["useCityBandPhoto(", "useState<GalleryStop | null>", "useState(0)", "useEffect("]) {
      expect(fn.indexOf(h)).toBeGreaterThan(0);
      expect(fn.indexOf(h)).toBeLessThan(ret);
    }
  });
});

describe("tonight's box", () => {
  it("\"Show a driver the address\" and \"Directions ↗\" on one row, as \"Until you leave\" has them", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 4: "Directions ↗" is a second button of the driver's button's style and height)
    // (Batch 236 round three, the lead's ruling after reader 236-b 7: the two fill the box, each in proportion to its words, on one row that never wraps)
    expect(card).toMatch(/<div className="flex items-center gap-2 mt-2" data-tonight-actions>\{driverButton\}\{tonightLinks\}<\/div>/);
    const links = card.slice(card.indexOf("const tonightLinks = directionsHref && ("), card.indexOf("// The way from the airport (Batch 232l"));
    expect(links).toMatch(/<a href=\{directionsHref\}[^>]*data-tonight-links[\s\S]*className=\{SMALL_BUTTON\} style=\{growBy\(DIRECTIONS_WORDS\)\}>\{DIRECTIONS_WORDS\}<\/a>/);
  });
  it("the link's words fit beside the button at 393 pt: \"Directions ↗\", the full words for a screen reader; \"Until you leave\" the same", () => {
    // ("Show a driver the address" 194 pt and "Directions in Maps ↗" 134 pt need 344 pt with their gap; the box holds 312
    // at 402 pt and 303 at 393 pt. "Directions ↗" is 82 pt)
    expect(H.DIRECTIONS_WORDS).toBe("Directions ↗");
    expect(card).toMatch(/data-tonight-links aria-label=\{`Directions to \$\{driver\?\.name \|\| "tonight's hotel"\} in Maps`\}/);
    expect(card).toMatch(/data-woke-directions aria-label=\{`Directions to \$\{wokeIn\.name\} in Maps`\}\n\s+className=\{SMALL_BUTTON\} style=\{growBy\(DIRECTIONS_WORDS\)\}>\{DIRECTIONS_WORDS\}<\/a>/);
  });
  it("the box: the hotel, its address, that row, then the way from the airport when it is shown", () => {
    const box = card.slice(card.indexOf("data-tonight-box"), card.indexOf("{driver && sheet === \"tonight\""));
    const order = ["{tonight}", "data-tonight-address", "data-tonight-actions", "{curb}"].map((k) => box.indexOf(k));
    for (const n of order) expect(n).toBeGreaterThan(0);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });
});

describe("the card's parts", () => {
  it("22 pt between parts; rows keep 44 pt to tap", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: 24 pt read as an empty band; parts are 22 pt apart and marked by their own heading or box)
    expect(H.PART_GAP).toBe(22);
    expect(Math.max(H.ROW_MIN, H.ROW_PAD * 2 + 19.25)).toBeGreaterThanOrEqual(44);
    expect(H.partMargin(H.ROW_PAD, 0)).toBe(22 - H.ROW_PAD);
  });
});
