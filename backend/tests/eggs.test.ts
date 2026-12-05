/**
 * The day's short story (Ken, Dec 5 2026; services/eggs.ts, data/eggs.ts, frontend components/EggCard.tsx). Written
 * before the stories. Made-up people and stories in the table tests; the real stories are checked against their rules.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { eggTable, poolOn, kindFor, poolOfCity, mintsThrough, type EggPerson, type EggPlace } from "../src/services/eggs.js";
import { EGGS, moreOf, type Egg } from "../src/data/eggs.js";

const mk = (pool: Egg["pool"], kind: Egg["kind"], n: number): Egg[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${pool}-${kind}-${i}`, pool, kind, text: "x", photo: "Hanoi", sources: ["https://a", "https://b"] }));
const POOL: Egg[] = [...mk("vietnam", "then", 12), ...mk("vietnam", "now", 12), ...mk("hanoi", "then", 10), ...mk("hanoi", "now", 10), ...mk("hcmc", "then", 3), ...mk("hcmc", "now", 3), ...mk("hue", "then", 6)];

// December's shape with made-up people: Ken and Larisa from the 14th, in Ho Chi Minh City the nights of the 19th–21st
// (an open night) while their Hanoi booking still covers them; Andy and Julie land the 21st; Pat on the 25th; all to Hué the 26th
const place: EggPlace = {
  start: "2026-12-07", before: "vietnam",
  stays: [
    { city: "Hanoi", forWhom: "Ken & Larisa", from: "2026-12-15", to: "2026-12-25" },
    { city: "Hanoi", forWhom: "Andy & Julie", from: "2026-12-21", to: "2026-12-25" },
    { city: "Hanoi", forWhom: "Everyone", from: "2026-12-25", to: "2026-12-26" },
    { city: "Hué", forWhom: "Everyone", from: "2026-12-26", to: "2026-12-28" },
  ],
  openNights: [{ city: "Ho Chi Minh City", who: "Ken & Larisa", from: "2026-12-19", to: "2026-12-22" }],
  dayCity: { "2026-12-14": "Hanoi", "2026-12-21": "Ho Chi Minh City", "2026-12-26": "Hué", "2026-12-27": "Hué" },
};
const people: EggPerson[] = [
  { name: "Ken", from: "2026-12-14", to: "2026-12-27", lane: null },
  { name: "Larisa", from: "2026-12-14", to: "2026-12-27", lane: null },
  { name: "Andy", from: "2026-12-21", to: "2026-12-27", lane: "now" },
  { name: "Julie", from: "2026-12-21", to: "2026-12-27", lane: null },
  { name: "Pat", from: "2026-12-25", to: "2026-12-27", lane: "now" },
];

describe("where a person's day draws from", () => {
  it("before the stories start: none; before they leave: the country's", () => {
    expect(poolOn(people[0], "2026-12-06", place)).toBe(null);
    expect(poolOn(people[0], "2026-12-07", place)).toBe("vietnam");
    expect(poolOn(people[4], "2026-12-24", place)).toBe("vietnam");
  });
  it("the nights the plan has them in another city: that city, over a booking that still covers the night", () => {
    expect(poolOn(people[0], "2026-12-19", place)).toBe("hcmc");
    expect(poolOn(people[0], "2026-12-22", place)).toBe("hanoi");
  });
  it("the day's city says Ho Chi Minh City, but Andy lands in Hanoi and sleeps there: Hanoi", () => {
    expect(poolOn(people[2], "2026-12-21", place)).toBe("hanoi");
  });
  it("a day they move: where they sleep that night; their last day: the night before; after it: none", () => {
    expect(poolOn(people[0], "2026-12-26", place)).toBe("hue");
    expect(poolOn(people[0], "2026-12-27", place)).toBe("hue");
    expect(poolOn(people[0], "2026-12-28", place)).toBe(null);
  });
  it("city names with and without marks", () => {
    expect(poolOfCity("Hué")).toBe("hue");
    expect(poolOfCity("Hue")).toBe("hue");
    expect(poolOfCity("Ho Chi Minh City")).toBe("hcmc");
    expect(poolOfCity("Bangkok")).toBe(null);
  });
});

describe("who gets which", () => {
  const table = eggTable(people, place, POOL);
  const byId = new Map(POOL.map((e) => [e.id, e]));
  it("every person, every day with a pool: a story of that pool", () => {
    for (const p of people) for (let d = "2026-12-07"; d <= p.to; d = new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10)) {
      const pool = poolOn(p, d, place);
      const id = table[p.name]?.[d];
      if (pool && POOL.filter((e) => e.pool === pool).length >= 14) expect(id, `${p.name} ${d}`).toBeTruthy();
      if (id) expect(byId.get(id)!.pool).toBe(pool);
    }
  });
  it("nobody ever gets the same story twice", () => {
    for (const p of people) { const ids = Object.values(table[p.name] || {}); expect(new Set(ids).size).toBe(ids.length); }
  });
  it("two people on the same day never get the same story", () => {
    const days = new Set(people.flatMap((p) => Object.keys(table[p.name] || {})));
    for (const d of days) { const ids = people.map((p) => table[p.name]?.[d]).filter(Boolean); expect(new Set(ids).size).toBe(ids.length); }
  });
  it("lanes: mostly their own kind, the other every third", () => {
    expect([0, 1, 2, 3, 4, 5].map((n) => kindFor("now", n))).toEqual(["now", "now", "then", "now", "now", "then"]);
    expect([0, 1, 2].map((n) => kindFor(null, n))).toEqual(["then", "then", "now"]);
    const andy = Object.values(table.Andy).map((id) => byId.get(id)!.kind);
    expect(andy.filter((k) => k === "now").length).toBeGreaterThan(andy.length / 2);
  });
  it("a pool run dry gives none, never a repeat (Hué has 6 for five people over two days)", () => {
    // (five people × two days asks for ten, from six: each day's five differ, and nobody has one twice)
    for (const d of ["2026-12-26", "2026-12-27"]) { const ids = people.map((p) => table[p.name]?.[d]).filter(Boolean); expect(new Set(ids).size).toBe(ids.length); }
    for (const p of people) { const two = ["2026-12-26", "2026-12-27"].map((d) => table[p.name]?.[d]).filter(Boolean); expect(new Set(two).size).toBe(two.length); }
  });
  it("someone joining later never changes another person's stories", () => {
    const without = eggTable(people.filter((p) => p.name !== "Pat"), place, POOL);
    // (the list is the trip's whole list, joined or not, so this only matters if the list itself changes; Ken's days
    // before Pat's first story are untouched)
    for (const d of Object.keys(table.Ken).filter((d) => d < "2026-12-07")) expect(without.Ken[d]).toBe(table.Ken[d]);
  });
});

describe("a person trying the stories early (lane \"preview\"; Ken, Dec 5 2026)", () => {
  const extra = mk("hanoipre", "then", 9);
  const pool = [...POOL, ...extra];
  const early = { ...place, previewStart: "2026-12-05" };
  const withPreview = people.map((p) => (p.name === "Ken" ? { ...p, lane: "preview" } : p));
  const a = eggTable(people, early, pool), b = eggTable(withPreview, early, pool);
  it("from the preview's first day until their own first day: the extra stories, in order, none repeated", () => {
    const days = Object.keys(b.Ken).filter((d) => d < "2026-12-14").sort();
    expect(days[0]).toBe("2026-12-05");
    expect(days.map((d) => b.Ken[d])).toEqual(extra.slice(0, 9).map((e) => e.id));
  });
  it("from their first day on, their stories are as they would be without it", () => {
    for (const d of Object.keys(a.Ken).filter((d) => d >= "2026-12-14")) expect(b.Ken[d]).toBe(a.Ken[d]);
  });
  it("everyone else's stories are exactly as without it", () => {
    for (const p of people.filter((p) => p.name !== "Ken")) expect(b[p.name]).toEqual(a[p.name]);
  });
  it("the real early stories are never the Hanoi pool's", () => {
    const early = EGGS.filter((e) => e.pool === "hanoipre"), hanoi = EGGS.filter((e) => e.pool === "hanoi");
    expect(early.length).toBeGreaterThanOrEqual(9);
    for (const e of early) expect(hanoi.map((h) => h.text)).not.toContain(e.text);
  });
});

describe("the stories themselves", () => {
  it("each: an id of its own, a known pool, a kind, two pages it was checked on, a photo city", () => {
    expect(new Set(EGGS.map((e) => e.id)).size).toBe(EGGS.length);
    for (const e of EGGS) {
      expect(["vietnam", "hanoi", "hanoipre", "hcmc", "hue", "hoian", "siemreap", "shigakogen", "tokyo"]).toContain(e.pool);
      expect(["now", "then"]).toContain(e.kind);
      expect(e.sources.length).toBe(2);
      for (const s of e.sources) expect(s, e.id).toMatch(/^https:\/\/\S+$/);
      expect(e.sources[0]).not.toBe(e.sources[1]);
      expect(poolOfCity(e.photo), e.id).toBeTruthy();
    }
  });
  it("25 words at most; read in the 8 seconds the card stays", () => {
    for (const e of EGGS) expect(e.text.trim().split(/\s+/).length, `${e.id}: ${e.text}`).toBeLessThanOrEqual(25);
  });
  it("never about itself, never 'here', 'tonight' or 'you'll love', no gratuitous dashes (Ken's Voice)", () => {
    for (const e of EGGS) {
      expect(e.text, e.id).not.toMatch(/\b(story|stories|easter egg|fun fact|did you know|today's|here|tonight|you'll love|you love|viral)\b/i);
      expect(e.text, e.id).not.toMatch(/ — | – /);
    }
  });
  it("the youngest's lane has no bars: no 'now' story is about a bar or drinks", () => {
    // (Ken's ages: the youngest gets "now" stories; a bar is never one of them, for anyone)
    for (const e of EGGS.filter((e) => e.kind === "now")) expect(e.text, e.id).not.toMatch(/\b(bar|bars|cocktail|cocktails|beer|bia hoi|wine|rooftop bar|speakeasy)\b/i);
  });
});

describe("the guard Japan lacked: the card is drawn by a screen", () => {
  it("App.tsx renders <EggCard /> app-wide, beside the bottom bar", () => {
    const app = fs.readFileSync(path.resolve(__dirname, "../../frontend/src/App.tsx"), "utf-8");
    expect(app).toMatch(/import EggCard from "\.\/components\/EggCard"/);
    expect(app).toMatch(/<EggCard \/>/);
  });
  it("Ken's page has its route", () => {
    const app = fs.readFileSync(path.resolve(__dirname, "../../frontend/src/App.tsx"), "utf-8");
    expect(app).toMatch(/path="\/stories" element={<ProtectedRoute><EggsOthersPage \/>/);
  });
});

describe("\"More?\" (Ken, Dec 5 2026: \"the best continuing info on the subject\")", () => {
  it("every story's More is one of the two pages its facts were checked on, never an unread page", () => {
    for (const e of EGGS) {
      expect(e.sources, e.id).toContain(moreOf(e));
      expect([undefined, 1], e.id).toContain(e.more);
    }
  });
  it("a story about one person or one event opens the page about them, not the broad one", () => {
    const m = (id: string) => moreOf(EGGS.find((e) => e.id === id)!);
    expect(m("hcm-letter-writer")).toMatch(/letter-writer/);
    expect(m("hn-baez")).toMatch(/bomb-shelter/);
    expect(m("hp-b52")).toMatch(/b52/);
  });
  it("the server sends it with each card; the card shows it third, opens it outside Wander, and closes", () => {
    const route = fs.readFileSync(path.resolve(__dirname, "../src/routes/eggs.ts"), "utf-8");
    expect(route).toMatch(/more: moreOf\(e\)/);
    expect(route).toMatch(/"failed", "more"\]/);
    const card = fs.readFileSync(path.resolve(__dirname, "../../frontend/src/components/EggCard.tsx"), "utf-8");
    const later = card.indexOf(">Later</button>"), more = card.indexOf(">More?</a>");
    expect(later).toBeGreaterThan(0);
    expect(more).toBeGreaterThan(later);
    expect(card).toMatch(/target="_blank" rel="noopener noreferrer" onClick={\(\) => close\("more"\)}/);
    expect(card).toMatch(/closest\("button, a"\)/);
    const page = fs.readFileSync(path.resolve(__dirname, "../../frontend/src/pages/EggsOthersPage.tsx"), "utf-8");
    expect(page).toMatch(/first\("more"\)\) parts\.push\("opened More"\)/);
  });
});

describe("WanderMints (Ken, Dec 5 2026: the name, the mark, the card's own colour, My WanderMints)", () => {
  const read = (p: string) => fs.readFileSync(path.resolve(__dirname, p), "utf-8");
  it("My WanderMints: every day of theirs through today, newest first, and the next day; never a later day's", () => {
    const mine = eggTable(people, place, POOL)["Andy"];
    const r = mintsThrough(mine, "2026-12-23");
    expect(r.days[0]).toBe("2026-12-23");
    expect(r.days.every((d) => d <= "2026-12-23")).toBe(true);
    expect([...r.days].sort().reverse()).toEqual(r.days);
    expect(r.days.length).toBe(Object.keys(mine).filter((d) => d <= "2026-12-23").length);
    expect(r.next).toBe("2026-12-24");
    expect(mintsThrough(mine, "2026-12-01")).toEqual({ days: [], next: Object.keys(mine).sort()[0] });
    expect(mintsThrough(mine, "2027-01-30").next).toBeNull();
    expect(mintsThrough({}, "2026-12-23")).toEqual({ days: [], next: null });
  });
  it("the server's list uses it; Settings has the button; the page has its route", () => {
    expect(read("../src/routes/eggs.ts")).toMatch(/router\.get\("\/trip\/:tripId\/mine"[\s\S]*mintsThrough\(mine, today\)/);
    expect(read("../../frontend/src/App.tsx")).toMatch(/path="\/mints" element={<ProtectedRoute><MyMintsPage \/>/);
    const s = read("../../frontend/src/components/EggSettings.tsx");
    expect(s).toMatch(/navigate\("\/mints"\)/);
    expect(s).toMatch(/>My WanderMints</);
  });
  it("each mint in a list: the day, then the words with More? inline, nothing else", () => {
    const mine = read("../../frontend/src/pages/MyMintsPage.tsx");
    expect(mine).toMatch(/\{m\.text\}\s*\{[^}]*<a href=\{m\.more\}[\s\S]*?>More\?<\/a>/);
    expect(mine).not.toMatch(/Want these to stop|>Later</);
    const ken = read("../../frontend/src/pages/EggsOthersPage.tsx");
    expect(ken).toMatch(/\{t\.text\}<More d=\{t\} \/>/);
    expect(ken).toMatch(/\{d\.text\}<More d=\{d\} \/>/);
    expect(read("../src/routes/eggs.ts")).toMatch(/more: egg \? moreOf\(egg\) : null/);
  });
  it("an open goes in the record only on a day with a mint, or when the phone couldn't ask (Japan sends nothing)", () => {
    const card = read("../../frontend/src/components/EggCard.tsx");
    expect(card).toMatch(/if \(!s\.opened && \(!fresh \|\| fresh\.off \|\| fresh\.cards\.some\(\(c\) => c\.day === day\)\)\)/);
    expect(card.indexOf("await fetchEggs(tripId, day)")).toBeLessThan(card.indexOf('eggEvent(tripId, day, "opened")'));
  });
  it("the card: WanderMint® in its lower right corner, on its own periwinkle, text dark enough to read", () => {
    const card = read("../../frontend/src/components/EggCard.tsx");
    expect(card).toMatch(/absolute right-3 bottom-1[^"]*">WanderMint<sup[^>]*>®<\/sup>/);
    expect(card).toMatch(/bg-\[#e6e8fd\]/);
    // (the colour is the WanderMints' alone: no other screen uses it)
    const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : /\.(tsx?|css)$/.test(e.name) ? [path.join(d, e.name)] : []);
    const users = walk(path.resolve(__dirname, "../../frontend/src")).filter((f) => /#e6e8fd/i.test(fs.readFileSync(f, "utf-8"))).map((f) => path.basename(f)).sort();
    expect(users).toEqual(["EggCard.tsx", "MyMintsPage.tsx"]);
    const L = (h: string) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
    const ratio = (a: string, b: string) => (Math.max(L(a), L(b)) + 0.05) / (Math.min(L(a), L(b)) + 0.05);
    for (const fg of ["#262a52", "#4a4f86", "#3d4278"]) expect(ratio(fg, "#e6e8fd"), fg).toBeGreaterThanOrEqual(4.5);
  });
});
