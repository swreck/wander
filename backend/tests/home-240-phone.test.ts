/**
 * Batch 240: seven things three fresh readers found on the new Home (Mon Dec 21 2026, the walk of the eleven moments),
 * the new Home only (behind the start-simple switch); the older Home is unchanged. Names are Ken, Larisa, Andy, Julie;
 * places are made up. The drawn result is pictured in the walks; these hold the rules.
 *  1. The chip "Where is everyone right now?" reads "Where should everyone be now?": Wander cannot see people, and a
 *     question it offers may not suggest it can.
 *  2. From 6 PM to 11 PM the chip row's first chip is "Who pays next?", asked of Scout as the others are.
 *  3. "What the others do today" stands above Tomorrow, with today's things; a Tomorrow with nothing for the person says
 *     so beside the city.
 *  4. Scout's nightly ask on the new Home only from 5 PM, its second sentence plain.
 *  5. A begun thing with no end leads the card for two hours from its start; one with an end, until its end.
 *  6. On the map's dark label, "start" and "end" are readable.
 *  7. The questions' row fades out before its edge, at every width.
 * Rules from frontend/src (B240_SRC points at 2.0's bad9cef to see them fail).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B240_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (f: string) => { try { return fs.readFileSync(`${SRC}/${f}`, "utf-8"); } catch { return ""; } };
const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  get length() { return store.size; }, key: (k: number) => [...store.keys()][k] ?? null,
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
const H: Record<string, any> = await import(`${SRC}/lib/homeFirst.ts`);
const first = read("components/HomeFirst.tsx");
const glance = read("components/TripGlance.tsx");
const nudge = read("components/EveningNudgeOffer.tsx");
const map = read("components/HomeTripMap.tsx");
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };
const card = between(first, "export function FirstCard(", "\n}\n");

describe("1. a question Wander offers never suggests it sees people", () => {
  it("by day: \"Where should everyone be now?\", and nothing asks where anyone is", () => {
    expect(H.scoutQuestions(10 * 60, false)).toEqual(["What should I wear today?", "Where should everyone be now?", "What's for dinner tonight?", "What are we doing tomorrow?"]);
    for (const m of [8 * 60, 12 * 60, 16 * 60 + 59, 18 * 60, 21 * 60]) for (const q of H.scoutQuestions(m, false)) expect(q).not.toMatch(/where is everyone|right now/i);
  });
});

describe("2. the evening: \"Who pays next?\" first, from 6 PM to 11 PM", () => {
  it("first in the row at 6:00 PM, 9:00 PM and 10:59 PM; not at 5:59 PM or 11:00 PM", () => {
    for (const m of [18 * 60, 21 * 60, 22 * 60 + 59]) expect(H.scoutQuestions(m, false)[0]).toBe("Who pays next?");
    for (const m of [12 * 60, 17 * 60 + 59, 23 * 60, 23 * 60 + 30]) expect(H.scoutQuestions(m, false)).not.toContain("Who pays next?");
  });
  it("on a last evening too, before the flight home's two; never after the trip", () => {
    expect(H.scoutQuestions(19 * 60, true, true)).toEqual(["Who pays next?", "When is my flight home?", "How do I get to the airport?"]);
    expect(H.scoutQuestions(19 * 60, true, false)).toEqual(["Who pays next?"]);
    expect(H.scoutQuestions(19 * 60, false, false, true)).toEqual([]);
  });
  it("a chip asks Scout, as every chip does", () => {
    expect(first).toContain("<button key={q} type=\"button\" onClick={() => ask(q)} data-scout-question");
  });
});

describe("3. the others' plans today with today's things; a Tomorrow with nothing for you says so", () => {
  it("\"What the others do today\" stands above Tomorrow on the card", () => {
    // (Batch 241 E2: the others' part is drawn here unless the person's tomorrow holds a changed time; then after Tomorrow)
    const others = card.indexOf("{!tomorrowFirst && othersPart}"), tomorrow = card.indexOf('data-card-part="tomorrow"');
    expect(others).toBeGreaterThan(-1);
    expect(others).toBeLessThan(tomorrow);
    // (after Tonight, the last of today's things)
    expect(card.indexOf('data-card-part="tonight"')).toBeLessThan(others);
  });
  it("Tomorrow with nothing for the person: the city, then Wander's plain words", () => {
    expect(H.NOTHING_TOMORROW).toBe("Nothing on the plan for you tomorrow.");
    expect(H.tomorrowCityWords("Hanoi")).toBe("Hanoi · Nothing on the plan for you tomorrow.");
    expect(glance).toContain("tomorrowCityWords(");
  });
});

describe("4. the nightly ask on the new Home: from 5 PM, in plain words", () => {
  it("in Scout's card only from 5 PM on the phone's clock; the older Home's offer as it was", () => {
    expect(H.NIGHTLY_ASK_FROM_HOUR).toBe(17);
    expect(nudge).toContain("const askHourCome = !inScout || nightlyAskHourCome(new Date().getHours());");
    expect(H.nightlyAskHourCome(16)).toBe(false);
    expect(H.nightlyAskHourCome(17)).toBe(true);
    expect(nudge).toContain('const NUDGE_MORE = "A notification at 9 PM opens your notes for that day. Your phone will also buzz when one of my answers is ready.";');
  });
  it("its second sentence says what the phone does, plainly", () => {
    expect(nudge).toContain("more: NUDGE_MORE_HOME");
    const m = nudge.match(/const NUDGE_MORE_HOME = "([^"]+)";/);
    expect(m?.[1]).toBe("A notification at 9 PM opens your notes for that day. If Scout takes a while to answer a question of yours, your phone will tell you when the answer is ready.");
  });
});

describe("5. next goes by the clock: a begun thing leads for two hours, or until its end", () => {
  it("no end: two hours from its start; an end: until it", () => {
    expect(H.STARTED_LEADS_MIN).toBe(120);
    expect(H.leadsUntil(15 * 60, null)).toBe(17 * 60);
    expect(H.leadsUntil(15 * 60, 16 * 60 + 30)).toBe(16 * 60 + 30);
  });
  it("the card leaves a begun line out once it no longer leads", () => {
    expect(glance).toContain(".filter((l) => { const u = leadUntilOf(l); return u === null || tripNow < u; })");
  });
});

describe("6. the map's dark label: \"start\" and \"end\" readable", () => {
  const lum = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  it("on the new Home's map, the word on today's dark label in a light colour, 4.5 to 1 or more", () => {
    expect(map).toContain('const tagOn = (past: boolean) => (soloHere && cap ? DARK_LABEL_TAG : past ? "text-[#a39886]" : "text-[#6b5d4a]");');
    const tag = map.match(/const DARK_LABEL_TAG = "text-\[(#[0-9a-f]{6})\]";/)?.[1];
    expect(tag).toBeTruthy();
    expect(ratio(tag!, "#514636")).toBeGreaterThanOrEqual(4.5);
    // (before: the same brown on the dark label)
    expect(ratio("#6b5d4a", "#514636")).toBeLessThan(1.5);
  });
});

describe("7. the questions' row fades out before its edge", () => {
  it("clear for its last 8 pt, fading over the 40 before, at every width (the left edge the same once moved)", () => {
    expect(first).toContain('const CHIPS_FADE = "linear-gradient(to right, #000 calc(100% - 48px), transparent calc(100% - 8px))";');
    expect(first).toContain('const CHIPS_FADE_BOTH = "linear-gradient(to right, transparent 8px, #000 48px, #000 calc(100% - 48px), transparent calc(100% - 8px))";');
  });
});
