/**
 * Batch 247 (Dec 2026): a collage from trip photos, and the day's collage made for the person (frontend/src/lib/collage.ts).
 * Ken (Dec 24 2026): "Yes on collage" and "make photos impress me." Each line here is a line of the batch's plan.
 */
import { describe, it, expect } from "vitest";
import {
  LAYOUTS, layoutsFor, largestFrame, cutOf, arrange, firstLayout, refit, shuffled, coverRect, dragFocus, collageSize, frameRects,
  dayLine, collageDay, collageOffer, TOO_MANY, dayCollageShown, dayPicks, looksLikeCollage, dayCandidates, BAND, MOST, DAY_LINK,
  type Frame,
} from "../../frontend/src/lib/collage.ts";
import { dayHeading } from "../../frontend/src/lib/photosPage.ts";

const overlap = (a: Frame, b: Frame) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1e-9 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1e-9;

describe("layouts", () => {
  it("each count from 2 to 9 has at least two, and the same count always gives the same list", () => {
    for (let n = 2; n <= 9; n++) {
      expect(layoutsFor(n).length).toBeGreaterThanOrEqual(2);
      for (const l of layoutsFor(n)) expect(l.frames.length).toBe(n);
      expect(layoutsFor(n)).toEqual(layoutsFor(n));
      expect(JSON.stringify(layoutsFor(n))).toBe(JSON.stringify(LAYOUTS[n]));
    }
    expect(layoutsFor(1)).toEqual([]);
    expect(layoutsFor(10)).toEqual([]);
    expect(MOST).toBe(9);
  });
  it("frames cover the whole picture, none overlap, none thinner than a fifth of the short side", () => {
    for (let n = 2; n <= 9; n++) for (const l of layoutsFor(n)) {
      const sum = l.frames.reduce((s, f) => s + f.w * f.h, 0);
      expect(sum, l.id).toBeCloseTo(1, 9);
      for (const f of l.frames) {
        expect(f.x, l.id).toBeGreaterThanOrEqual(-1e-9); expect(f.y, l.id).toBeGreaterThanOrEqual(-1e-9);
        expect(f.x + f.w, l.id).toBeLessThanOrEqual(1 + 1e-9); expect(f.y + f.h, l.id).toBeLessThanOrEqual(1 + 1e-9);
        expect(Math.min(f.w, f.h), l.id).toBeGreaterThanOrEqual(0.2 - 1e-9);
      }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) expect(overlap(l.frames[i], l.frames[j]), `${l.id} ${i} ${j}`).toBe(false);
    }
  });
  it("frames are listed as they are read: top to bottom, left to right", () => {
    for (let n = 2; n <= 9; n++) for (const l of layoutsFor(n)) {
      for (let i = 1; i < n; i++) {
        const a = l.frames[i - 1], b = l.frames[i];
        expect(a.y < b.y - 1e-9 || (Math.abs(a.y - b.y) < 1e-9 && a.x < b.x), l.id).toBe(true);
      }
    }
  });
  it("names the one largest frame, or none when frames are alike", () => {
    expect(largestFrame(LAYOUTS[4][0])).toBe(null);            // 2 × 2
    expect(largestFrame(LAYOUTS[4][1])).toBe(0);               // one across the top
    expect(largestFrame(LAYOUTS[6][0])).toBe(0);               // one large in the corner
    for (const n of [4, 5, 6]) expect(layoutsFor(n).some((l) => largestFrame(l) !== null), String(n)).toBe(true);
  });
  it("the saved picture: 2048 on its longest side, the band under the photos when the day's line is on", () => {
    expect(collageSize(false)).toEqual({ w: 2048, h: 2048, band: 0 });
    const on = collageSize(true);
    expect(on.h).toBe(2048);
    expect(on.w).toBe(Math.round(2048 / (1 + BAND)));
    expect(on.band).toBe(on.h - on.w);
  });
  it("frame rects keep an even gap around and between the photos", () => {
    const r = frameRects(LAYOUTS[2][0], 1000);
    expect(r[0].x).toBeCloseTo(10, 6); expect(r[0].y).toBeCloseTo(10, 6);
    expect(r[1].x - (r[0].x + r[0].w)).toBeCloseTo(10, 6);
    expect(1000 - (r[1].x + r[1].w)).toBeCloseTo(10, 6);
    expect(r[0].h).toBeCloseTo(980, 6);
  });
});

const WIDE = 4 / 3, TALL = 3 / 4, SQUARE = 1;
describe("fitting", () => {
  it("cuts nothing when the shapes match, and more the further apart they are", () => {
    expect(cutOf(1, { x: 0, y: 0, w: 0.5, h: 0.5 })).toBeCloseTo(0, 9);
    expect(cutOf(WIDE, { x: 0, y: 0, w: 0.5, h: 1 })).toBeGreaterThan(cutOf(WIDE, { x: 0, y: 0, w: 1, h: 1 }));
  });
  it("tall photos land in tall frames when a layout has them", () => {
    // (4, one large on the left: a tall frame there, three squares on the right; the tall photo is the last taken)
    const l = LAYOUTS[4][2];
    const { order } = arrange(l, [WIDE, WIDE, WIDE, 9 / 16]);
    expect(order[0]).toBe(3);
    expect(order.slice(1)).toEqual([0, 1, 2]);
    // (2 side by side: two tall frames; 2 stacked: two wide ones)
    expect(firstLayout([TALL, TALL]).layout).toBe(0);
    expect(firstLayout([WIDE * 1.4, WIDE * 1.4]).layout).toBe(1);
  });
  it("the least-cut arrangement is the first, and the order taken stands where moving costs nothing", () => {
    const l = LAYOUTS[4][1];                                    // one across the top, three below
    const aspects = [SQUARE, SQUARE, 2, SQUARE];                 // the third is wide
    const r = arrange(l, aspects);
    expect(r.order[0]).toBe(2);
    expect(r.order.slice(1)).toEqual([0, 1, 3]);
    // (every permutation cuts at least as much)
    const perms = (a: number[]): number[][] => (a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p])));
    for (const p of perms([0, 1, 2, 3])) {
      const c = p.reduce((s, j, i) => s + cutOf(aspects[j], l.frames[i]), 0);
      expect(c).toBeGreaterThanOrEqual(r.cut - 1e-9);
    }
    // (all of one shape: the order taken, frame by frame)
    expect(arrange(LAYOUTS[9][0], Array(9).fill(WIDE)).order).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(arrange(LAYOUTS[6][0], Array(6).fill(WIDE)).order).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it("the first layout is the count's that cuts least, the first listed on a tie", () => {
    for (let n = 2; n <= 9; n++) {
      const aspects = Array.from({ length: n }, (_, i) => (i % 3 === 0 ? TALL : WIDE));
      const f = firstLayout(aspects);
      const cuts = layoutsFor(n).map((l) => arrange(l, aspects).cut);
      expect(cuts[f.layout]).toBeLessThanOrEqual(Math.min(...cuts) + 0.01 + 1e-9);
      expect([...f.order].sort((a, b) => a - b)).toEqual(Array.from({ length: n }, (_, i) => i));
    }
    expect(firstLayout(Array(4).fill(SQUARE)).layout).toBe(0);
  });
  it("a top pick takes the largest frame, and only layouts with one are weighed", () => {
    const aspects = [WIDE, WIDE, WIDE, WIDE, WIDE, WIDE];
    const f = firstLayout(aspects, 4);
    const l = LAYOUTS[6][f.layout];
    expect(largestFrame(l)).not.toBe(null);
    expect(f.order[largestFrame(l)!]).toBe(4);
    expect(f.order.filter((j) => j !== 4)).toEqual([0, 1, 2, 3, 5]);
    // (another layout, the top pick still in its largest frame)
    const l4 = LAYOUTS[4][2];
    expect(refit(l4, [WIDE, WIDE, WIDE, WIDE], 3)[largestFrame(l4)!]).toBe(3);
  });
  it("Shuffle changes places, never into the order showing, and keeps every photo", () => {
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let n = 2; n <= 9; n++) {
      const now = Array.from({ length: n }, (_, i) => i);
      for (let k = 0; k < 30; k++) {
        const s = shuffled(now, rand);
        expect(s).not.toEqual(now);
        expect([...s].sort((a, b) => a - b)).toEqual(now);
      }
    }
    // (a rand that always gives back the same order still changes it)
    expect(shuffled([0, 1, 2], () => 0.9999)).not.toEqual([0, 1, 2]);
  });
});

describe("a photo moved inside its frame", () => {
  it("shows the middle at first, and never an empty edge however far it is dragged", () => {
    const m = coverRect(4000, 3000, 100, 100);
    expect(m.sw).toBeCloseTo(3000, 6); expect(m.sx).toBeCloseTo(500, 6); expect(m.sy).toBeCloseTo(0, 6);
    let f = { x: 0.5, y: 0.5 };
    f = dragFocus(f, 10_000, 0, 4000, 3000, 100, 100);
    expect(f.x).toBe(0);
    expect(coverRect(4000, 3000, 100, 100, f).sx).toBe(0);
    f = dragFocus(f, -10_000, 0, 4000, 3000, 100, 100);
    expect(f.x).toBe(1);
    const far = coverRect(4000, 3000, 100, 100, f);
    expect(far.sx + far.sw).toBeCloseTo(4000, 6);
    // (a wide photo in a square frame has nothing to show above or below: it does not move up or down)
    expect(dragFocus({ x: 0.5, y: 0.5 }, 0, 40, 4000, 3000, 100, 100).y).toBe(0.5);
  });
  it("follows the finger: a drag to the right shows more of the photo's left", () => {
    // (a 4000 × 3000 photo in a 100 × 100 frame is drawn 133.3 wide: 33.3 to spare)
    const f = dragFocus({ x: 0.5, y: 0.5 }, 10, 0, 4000, 3000, 100, 100);
    expect(f.x).toBeCloseTo(0.5 - 10 / (400 / 3 - 100), 6);
  });
});

describe("the day line", () => {
  const city = (d: string) => (d === "2026-12-23" ? "Hanoi" : null);
  it("is shown for photos of one day, in the words the Photos page heads that day with", () => {
    expect(dayLine([{ dayDate: "2026-12-23" }, { dayDate: "2026-12-23" }], city)).toBe("Wed, Dec 23 · Hanoi");
    expect(dayLine([{ dayDate: "2026-12-23" }], city)).toBe(dayHeading("2026-12-23", "Hanoi"));
    expect(dayLine([{ dayDate: "2026-12-22" }, { dayDate: "2026-12-22" }], city)).toBe(dayHeading("2026-12-22", null));
  });
  it("is absent for photos of several days", () => {
    expect(dayLine([{ dayDate: "2026-12-23" }, { dayDate: "2026-12-22" }], city)).toBe(null);
    expect(dayLine([], city)).toBe(null);
  });
  it("a collage is kept on the day of its newest photo", () => {
    expect(collageDay([{ dayDate: "2026-12-21" }, { dayDate: "2026-12-23" }, { dayDate: "2026-12-22" }])).toBe("2026-12-23");
  });
});

describe("the select bar", () => {
  it("offers Make a collage at 2 and at 9, not at 1 or at 10, never to someone following from home", () => {
    expect(collageOffer(2, false)).toEqual({ button: true, line: null });
    expect(collageOffer(9, false)).toEqual({ button: true, line: null });
    expect(collageOffer(1, false)).toEqual({ button: false, line: null });
    expect(collageOffer(0, false)).toEqual({ button: false, line: null });
    expect(collageOffer(10, false)).toEqual({ button: false, line: "A collage holds up to 9 photos." });
    expect(TOO_MANY).toBe("A collage holds up to 9 photos.");
    for (const n of [1, 2, 5, 9, 10]) expect(collageOffer(n, true)).toEqual({ button: false, line: null });
  });
});

// ── the day's collage ──
type P = { id: string; dayDate: string; takenAt: string | null; createdAt: string; mine: boolean; shared: boolean; authorName: string;
  width: number | null; height: number | null; caption?: string | null; reactions?: { name: string; mine: boolean; emoji: string; at: string }[]; words?: { id: string }[] };
const D = "2026-12-23";
const ph = (id: string, time: string, o: Partial<P> = {}): P => ({ id, dayDate: D, takenAt: `${D}T${time}`, createdAt: `${D}T15:00:00.000Z`, mine: true, shared: true, authorName: "Ken", width: 1800, height: 1350, ...o });
const re = (...names: string[]) => names.map((n) => ({ name: n, mine: n === "me", emoji: "❤️", at: `${D}T16:00:00.000Z` }));

describe("the link at a day's heading", () => {
  const base = { count: 4, date: D, today: "2026-12-24", hour: 9, selecting: false, following: false };
  it("shows on a day of four or more once it is over, or after 6 PM on the trip's clock", () => {
    expect(dayCollageShown(base)).toBe(true);
    expect(dayCollageShown({ ...base, count: 9 })).toBe(true);
    expect(dayCollageShown({ ...base, today: D, hour: 18 })).toBe(true);
    expect(dayCollageShown({ ...base, today: D, hour: 17 })).toBe(false);
    expect(dayCollageShown({ ...base, today: "2026-12-22", hour: 20 })).toBe(false);   // a day not yet come
    expect(DAY_LINK).toBe("This day as a collage");
  });
  it("is absent with fewer than four, while choosing, and for someone following from home", () => {
    expect(dayCollageShown({ ...base, count: 3 })).toBe(false);
    expect(dayCollageShown({ ...base, selecting: true })).toBe(false);
    expect(dayCollageShown({ ...base, following: true })).toBe(false);
  });
});

describe("Wander's picks for a day", () => {
  it("under four: none; 4 → 4, 5 → 5, 6 or more → 6", () => {
    const day = (n: number) => Array.from({ length: n }, (_, i) => ph(`p${i}`, `${String(8 + i).padStart(2, "0")}:00`));
    expect(dayPicks(day(3), D)).toBe(null);
    expect(dayPicks(day(4), D)!.ids.length).toBe(4);
    expect(dayPicks(day(5), D)!.ids.length).toBe(5);
    expect(dayPicks(day(6), D)!.ids.length).toBe(6);
    expect(dayPicks(day(12), D)!.ids.length).toBe(6);
    expect(dayPicks(day(12), "2026-12-22")).toBe(null);
  });
  it("only photos this person may see: their own (just-for-them too) and others' shared ones; never another's unshared", () => {
    const list = [ph("a", "08:00", { shared: false }), ph("b", "09:00"), ph("c", "10:00", { mine: false, authorName: "Larisa" }),
      ph("d", "11:00", { mine: false, shared: false, authorName: "Larisa" }), ph("e", "12:00", { mine: false, authorName: "Larisa" })];
    expect(dayCandidates(list, D).map((p) => p.id)).toEqual(["a", "b", "c", "e"]);
    expect(dayPicks(list, D)!.ids).toEqual(["a", "b", "c", "e"]);
  });
  it("most reactions from different people first, then words under them, then the rest by the clock", () => {
    const list = [
      ph("t1", "08:00"), ph("t2", "09:00"), ph("t3", "10:00"), ph("t4", "11:00"), ph("t5", "12:00"), ph("t6", "13:00"),
      ph("w1", "14:00", { words: [{ id: "x" }] }), ph("c1", "15:00", { caption: "The lake" }),
      ph("r2", "16:00", { reactions: re("Larisa", "Andy") }), ph("r1", "17:00", { reactions: re("Larisa") }),
      // (two reactions from one person count once)
      ph("rr", "18:00", { reactions: [...re("Larisa"), ...re("Larisa")] }),
    ];
    const r = dayPicks(list, D)!;
    expect(r.top).toBe("r2");
    expect(new Set(r.ids)).toEqual(new Set(["r2", "r1", "rr", "w1", "c1", "t1"]));
    // (in the order taken)
    expect(r.ids).toEqual(["t1", "w1", "c1", "r2", "r1", "rr"]);
  });
  it("of two taken within two minutes, the one with more reactions goes ahead, the other waits until nothing else is left", () => {
    const list = [ph("a", "08:00"), ph("b", "08:01", { reactions: re("Larisa") }), ph("c", "09:00"), ph("d", "10:00"), ph("e", "11:00")];
    const r = dayPicks(list, D)!;
    expect(r.ids.length).toBe(5);                 // five photos: all are used, the near one last of all
    const four = dayPicks([...list.slice(0, 4), ph("e", "11:00"), ph("f", "12:00"), ph("g", "13:00")], D)!;
    expect(four.ids).not.toContain("a");
    expect(four.ids).toContain("b");
  });
  it("of two within two minutes with as many reactions, the first taken goes ahead", () => {
    const list = [ph("a", "08:00"), ph("b", "08:02"), ph("c", "09:00"), ph("d", "10:00"), ph("e", "11:00"), ph("f", "12:00"), ph("g", "13:00")];
    const r = dayPicks(list, D)!;
    expect(r.ids).toContain("a");
    expect(r.ids).not.toContain("b");
    // (three minutes apart: not near)
    const far = dayPicks([ph("a", "08:00"), ph("b", "08:03"), ...list.slice(2)], D)!;
    expect(far.ids).toContain("b");
  });
  it("with two or more takers, no more than half from one person while others remain", () => {
    const ken = Array.from({ length: 8 }, (_, i) => ph(`k${i}`, `${String(8 + i).padStart(2, "0")}:00`, { reactions: re("Larisa", "Andy") }));
    const lar = [ph("l1", "08:30", { mine: false, authorName: "Larisa" }), ph("l2", "12:30", { mine: false, authorName: "Larisa" }), ph("l3", "17:30", { mine: false, authorName: "Larisa" }), ph("l4", "18:30", { mine: false, authorName: "Larisa" })];
    const r = dayPicks([...ken, ...lar], D)!;
    expect(r.ids.filter((id) => id.startsWith("k")).length).toBe(3);
    expect(r.ids.filter((id) => id.startsWith("l")).length).toBe(3);
    // (Larisa has one: Ken's fill the rest once hers are used)
    const one = dayPicks([...ken, lar[0]], D)!;
    expect(one.ids.length).toBe(6);
    expect(one.ids).toContain("l1");
    // (one taker: no limit)
    expect(dayPicks(ken, D)!.ids.length).toBe(6);
  });
  it("the same photos give the same picks each time, whatever order they come in", () => {
    const list = [ph("a", "08:00", { reactions: re("Larisa") }), ph("b", "09:00"), ph("c", "10:00", { mine: false, authorName: "Larisa" }), ph("d", "11:00"), ph("e", "12:00", { words: [{ id: "w" }] }), ph("f", "13:00"), ph("g", "14:00")];
    const one = dayPicks(list, D);
    expect(dayPicks([...list].reverse(), D)).toEqual(one);
    expect(dayPicks(list, D)).toEqual(one);
  });
  it("a collage Wander saved is never picked, so it never lands inside the next", () => {
    const sq = ph("sq", "", { takenAt: null, width: 1800, height: 1800 });
    const band = ph("bd", "", { takenAt: null, width: Math.round(1800 / (1 + BAND)), height: 1800 });
    expect(looksLikeCollage(sq)).toBe(true);
    expect(looksLikeCollage(band)).toBe(true);
    expect(looksLikeCollage(ph("x", "08:00", { width: 1800, height: 1800 }))).toBe(false);   // a square photo with its own clock
    expect(looksLikeCollage(ph("y", "", { takenAt: null }))).toBe(false);                     // a 4:3 photo with none
    const list = [sq, band, ph("a", "08:00"), ph("b", "09:00"), ph("c", "10:00")];
    expect(dayPicks(list, D)).toBe(null);
  });
});
