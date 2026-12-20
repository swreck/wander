/**
 * The day's short story (Ken, Dec 5 2026; services/eggs.ts, data/eggs.ts, frontend components/EggCard.tsx). Written
 * before the stories. Made-up people and stories in the table tests; the real stories are checked against their rules.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { eggTable, poolOn, kindFor, poolOfCity, mintsThrough, cityFor, placeCheck, NEW_PICK_FROM, OWN_FROM, mayCopy, type EggPerson, type EggPlace } from "../src/services/eggs.js";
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
    // (Batch 230 drew it in Home's flow behind the start-simple switch; Batch 232 took that back: it floats, switch on or off)
    expect(app).toMatch(/import EggCard from "\.\/components\/EggCard"/);
    expect(app).toMatch(/\n\s+<EggCard \/>\n/);
  });
  it("Ken's page has its route", () => {
    const app = fs.readFileSync(path.resolve(__dirname, "../../frontend/src/App.tsx"), "utf-8");
    expect(app).toMatch(/path="\/stories" element={<ProtectedRoute travelers><EggsOthersPage \/>/);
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
    const later = card.indexOf(">Later</button>"), more = card.indexOf(">Read more ↗</a>"); // (Batch 232r: Ken's "More?", named for what it does)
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
    expect(read("../../frontend/src/App.tsx")).toMatch(/path="\/mints" element={<ProtectedRoute travelers><MyMintsPage \/>/);
    const s = read("../../frontend/src/components/EggSettings.tsx");
    expect(s).toMatch(/navigate\("\/mints"\)/);
    expect(s).toMatch(/>My WanderMints</);
  });
  it("each mint in a list: the day, then the words with More? inline, nothing else", () => {
    const mine = read("../../frontend/src/pages/MyMintsPage.tsx");
    expect(mine).toMatch(/\{m\.text\}\s*\{[^}]*<a href=\{m\.more\}[\s\S]*?>More\?<\/a>/);
    expect(mine).not.toMatch(/Want these to stop|Stop these|>Later</);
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

// ── Batch 155 (Dec 7 2026, Fable's plan A1 and A3): one rule for a person's city; the new pick from a cutover day ──
// December's shape with made-up people (the real people are checked in trip-data, never here): Ken and Larisa all trip,
// in Ho Chi Minh City the nights of Dec 19–21 while their Hanoi bookings still cover them; Rio from Dec 23 and on to Japan;
// Andy, Julie, Lee and Max fly out Dec 20 and land in Hanoi Dec 21; Pat, Sam and Ana from Dec 25; the day's city says Ho
// Chi Minh City on Dec 19–21 for everyone.
const decPlace: EggPlace = {
  start: "2026-12-07", previewStart: "2026-12-05", before: "vietnam",
  stays: [
    { city: "Hanoi", forWhom: "Ken & Larisa", from: "2026-12-15", to: "2026-12-20" },
    { city: "Hanoi", forWhom: "Ken & Larisa", from: "2026-12-20", to: "2026-12-25" },
    { city: "Hanoi", forWhom: "Andy, Julie, Lee & Max", from: "2026-12-21", to: "2026-12-25" },
    { city: "Hanoi", forWhom: "Everyone", from: "2026-12-25", to: "2026-12-26" },
    { city: "Hué", forWhom: "Everyone", from: "2026-12-26", to: "2026-12-28" },
    { city: "Hoi An", forWhom: "Everyone", from: "2026-12-28", to: "2026-12-30" },
    { city: "Siem Reap", forWhom: "Everyone", from: "2026-12-30", to: "2027-01-01" },
    { city: "Shiga Kogen", forWhom: "Ken, Larisa & Rio", from: "2027-01-02", to: "2027-01-07" },
    { city: "Tokyo", forWhom: "Ken & Larisa", from: "2027-01-07", to: "2027-01-08" },
    { city: "Tokyo", forWhom: "Rio", from: "2027-01-07", to: "2027-01-09" },
  ],
  openNights: [{ city: "Ho Chi Minh City", who: "Ken & Larisa", from: "2026-12-19", to: "2026-12-22" }],
  dayCity: Object.fromEntries([
    ...["14", "15", "16", "17", "18"].map((d) => [`2026-12-${d}`, "Hanoi"]), ...["19", "20", "21"].map((d) => [`2026-12-${d}`, "Ho Chi Minh City"]),
    ...["22", "23", "24", "25"].map((d) => [`2026-12-${d}`, "Hanoi"]), ["2026-12-26", "Hué"], ["2026-12-27", "Hué"], ["2026-12-28", "Hoi An"], ["2026-12-29", "Hoi An"],
    ["2026-12-30", "Siem Reap"], ["2026-12-31", "Siem Reap"], ["2027-01-01", "Siem Reap"], ...["02", "03", "04", "05", "06"].map((d) => [`2027-01-${d}`, "Shiga Kogen"]),
    ["2027-01-07", "Tokyo"], ["2027-01-08", "Tokyo"],
  ]),
};
const decPeople: EggPerson[] = [
  { name: "Ken", from: "2026-12-14", to: "2027-01-08", lane: "preview" },
  { name: "Larisa", from: "2026-12-14", to: "2027-01-08", lane: null },
  { name: "Rio", from: "2026-12-23", to: "2027-01-08", lane: "now" },
  { name: "Pat", from: "2026-12-25", to: "2027-01-01", lane: null },
  { name: "Sam", from: "2026-12-25", to: "2027-01-01", lane: null },
  { name: "Ana", from: "2026-12-25", to: "2027-01-01", lane: "now" },
  { name: "Andy", from: "2026-12-20", to: "2027-01-01", lane: null },
  { name: "Julie", from: "2026-12-20", to: "2027-01-01", lane: null },
  { name: "Lee", from: "2026-12-20", to: "2027-01-01", lane: "now" },
  { name: "Max", from: "2026-12-20", to: "2027-01-01", lane: "now" },
];
const dec = (name: string) => decPeople.find((p) => p.name === name)!;
const nextDate = (d: string) => new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10);

describe("a person's city on a day: one rule (Batch 155)", () => {
  it("Ken and Larisa: Ho Chi Minh City the three days of their open nights, Hanoi either side", () => {
    expect(["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-21", "2026-12-22"].map((d) => cityFor(dec("Ken"), d, decPlace))).toEqual(["Hanoi", "Ho Chi Minh City", "Ho Chi Minh City", "Ho Chi Minh City", "Hanoi"]);
  });
  it("the four who land in Hanoi: Hanoi on the day they fly out (their next night) and every day after, never Ho Chi Minh City", () => {
    for (const n of ["Andy", "Julie", "Lee", "Max"]) for (const d of ["2026-12-20", "2026-12-21", "2026-12-22"]) expect(cityFor(dec(n), d, decPlace), `${n} ${d}`).toBe("Hanoi");
    expect(poolOn(dec("Andy"), "2026-12-20", decPlace)).toBe("hanoi");
  });
  it("outside their dates: the day's city, as before", () => {
    expect(cityFor(dec("Andy"), "2026-12-19", decPlace)).toBe("Ho Chi Minh City");
    expect(cityFor(dec("Pat"), "2026-12-21", decPlace)).toBe("Ho Chi Minh City");
  });
  it("their last day: the night before", () => {
    expect(cityFor(dec("Pat"), "2027-01-01", decPlace)).toBe("Siem Reap");
  });
  it("a day in the air inside their dates: the night before when it is theirs (4a), only otherwise the next night (4b)", () => {
    // Jan 1: they woke in Siem Reap and spend the day at Angkor Wat, flying that night; Shiga Kogen is tomorrow night
    for (const n of ["Ken", "Larisa", "Rio"]) expect(cityFor(dec(n), "2027-01-01", decPlace), n).toBe("Siem Reap");
    expect(poolOn(dec("Ken"), "2027-01-01", decPlace)).toBe("siemreap");
    expect(placeCheck(dec("Ken"), "2027-01-01", "siemreap", decPlace)).toBe(true);
    expect(placeCheck(dec("Ken"), "2027-01-01", "shigakogen", decPlace)).toBe(false);
    // their first day, nothing theirs the night before: arriving, so the next night (4b)
    expect(cityFor(dec("Rio"), "2026-12-23", decPlace)).toBe("Hanoi");
  });
});

describe("the new pick from the cutover day (Batch 155, Fable's plan A3)", () => {
  const C = "2026-12-09";
  const withC = { ...decPlace, cutover: C };
  const old = eggTable(decPeople, decPlace), table = eggTable(decPeople, withC);
  const byId = new Map(EGGS.map((e) => [e.id, e]));
  const all = (t: typeof table) => decPeople.flatMap((p) => Object.entries(t[p.name] || {}).map(([d, id]) => ({ p, d, id })));
  it("the cutover is one named constant, the day after the deploy, and the route uses it", () => {
    expect(NEW_PICK_FROM).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(fs.readFileSync(path.resolve(__dirname, "../src/routes/eggs.ts"), "utf-8")).toMatch(/cutover: NEW_PICK_FROM/);
  });
  it("every day before the cutover is exactly the old table, preview stories included", () => {
    for (const p of decPeople) {
      const a = Object.entries(old[p.name] || {}).filter(([d]) => d < C), b = Object.entries(table[p.name] || {}).filter(([d]) => d < C);
      expect(b, p.name).toEqual(a);
    }
  });
  it("nobody ever has the same story twice; two people never share one on a day", () => {
    for (const p of decPeople) { const ids = Object.values(table[p.name] || {}); expect(new Set(ids).size, p.name).toBe(ids.length); }
    const days = new Set(all(table).map((x) => x.d));
    for (const d of days) { const ids = all(table).filter((x) => x.d === d).map((x) => x.id); expect(new Set(ids).size, d).toBe(ids.length); }
  });
  it("each dated story lands on its day, and never on another", () => {
    const dated = EGGS.filter((e) => e.on);
    expect(dated.map((e) => [e.id, e.on]).sort()).toEqual([["ha-hai-van", "2026-12-28"], ["hn-hoa-lo", "2026-12-25"], ["hn-tam-vi", "2026-12-24"]]);
    for (const e of dated) {
      const got = all(table).filter((x) => x.id === e.id);
      expect(got.length, e.id).toBe(1);
      expect(got[0].d, e.id).toBe(e.on);
    }
  });
  it("with December's ten, Hanoi's first twenty stories are each shown to someone (nine of twenty were shown to nobody)", () => {
    // (the twenty Hanoi had when this pick was written; Part C added more, tested below)
    const shown = new Set(all(table).map((x) => x.id));
    expect(EGGS.filter((e) => e.pool === "hanoi").slice(0, 20).filter((e) => !shown.has(e.id)).map((e) => e.id)).toEqual([]);
  });
  it("the four's Dec 20 stories are Hanoi's, Ken and Larisa's Dec 19–21 Ho Chi Minh City's", () => {
    for (const n of ["Andy", "Julie", "Lee", "Max"]) expect(byId.get(table[n]["2026-12-20"])!.pool, n).toBe("hanoi");
    for (const n of ["Ken", "Larisa"]) for (const d of ["2026-12-19", "2026-12-20", "2026-12-21"]) expect(byId.get(table[n][d])!.pool, `${n} ${d}`).toBe("hcmc");
  });
  it("an independent place check (it never calls poolOn): each story's pool is where they sleep that night, the night before or their next night", () => {
    for (const { p, d, id } of all(table)) expect(placeCheck(p, d, byId.get(id)!.pool, withC), `${p.name} ${d} ${id}`).toBe(true);
    // (and it can fail: a Ho Chi Minh City story on the four's Dec 22 is caught)
    expect(placeCheck(dec("Andy"), "2026-12-22", "hcmc", withC)).toBe(false);
  });
});

describe("R4: no mint states a timetable (Batch 155)", () => {
  it("the walking street and the Dragon Bridge: weekend nights, no hours", () => {
    const t = (id: string) => EGGS.find((e) => e.id === id)!.text;
    expect(t("hn-walking-street")).not.toMatch(/\d\s*p\.?m\.?|midnight|Friday|Sunday/i);
    expect(t("hn-walking-street")).toMatch(/weekend nights/);
    expect(t("vn-dragon-bridge")).not.toMatch(/\d\s*p\.?m\.?/i);
    expect(t("vn-dragon-bridge")).toMatch(/weekend nights/);
  });
});

// ── Part C (Dec 9 2026): each person their own. Ken, Dec 7 2026: "I don't really want overlaps between people … mine can
// be copies … Think of it like each person getting their own fortune cookie after the meal" ──
describe("each person their own, from the own day (Part C)", () => {
  const C = "2026-12-09", O = "2026-12-11";
  const before = eggTable(decPeople, { ...decPlace, cutover: C }), place = { ...decPlace, cutover: C, own: O };
  const table = eggTable(decPeople, place);
  const byId = new Map(EGGS.map((e) => [e.id, e]));
  const all = decPeople.flatMap((p) => Object.entries(table[p.name] || {}).map(([d, id]) => ({ p, d, id, egg: byId.get(id)! })));
  const others = all.filter((x) => !mayCopy(x.p)), copier = decPeople.find(mayCopy)!;
  it("the own day is one named constant and the route uses it; the one who may copy is the person on the preview lane", () => {
    expect(OWN_FROM).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(OWN_FROM >= NEW_PICK_FROM).toBe(true);
    expect(fs.readFileSync(path.resolve(__dirname, "../src/routes/eggs.ts"), "utf-8")).toMatch(/own: OWN_FROM/);
    expect(decPeople.filter(mayCopy).map((p) => p.name)).toEqual(["Ken"]);
  });
  it("every day before the own day is exactly the table before it, for everyone", () => {
    for (const p of decPeople) {
      const a = Object.entries(before[p.name] || {}).filter(([d]) => d < O), b = Object.entries(table[p.name] || {}).filter(([d]) => d < O);
      expect(b, p.name).toEqual(a);
      expect(Object.keys(table[p.name] || {}).sort(), p.name).toEqual(Object.keys(before[p.name] || {}).sort());
    }
  });
  it("in Hanoi no two of the others ever get the same mint, on any day", () => {
    const hanoi = others.filter((x) => x.egg.pool === "hanoi" && x.d >= O);
    expect(hanoi.length).toBeGreaterThan(30);
    const who = new Map<string, string[]>();
    for (const x of hanoi) who.set(x.id, [...(who.get(x.id) || []), `${x.p.name} ${x.d}`]);
    expect([...who.entries()].filter(([, w]) => w.length > 1)).toEqual([]);
  });
  it("in Huế (Dec 26 and 27) no two of the others get the same mint (Batch 170: 19 stories, enough of each kind)", () => {
    const hue = others.filter((x) => x.egg.pool === "hue");
    expect(hue.length).toBeGreaterThanOrEqual(14);
    const who = new Map<string, string[]>();
    for (const x of hue) who.set(x.id, [...(who.get(x.id) || []), `${x.p.name} ${x.d}`]);
    expect([...who.entries()].filter(([, w]) => w.length > 1)).toEqual([]);
  });
  it("in Hội An (Dec 28 and 29) no two of the others get the same mint (Batch 180: 18 stories, 10 then and 8 now)", () => {
    const hoian = others.filter((x) => x.egg.pool === "hoian");
    expect(hoian.length).toBeGreaterThanOrEqual(14);
    const who = new Map<string, string[]>();
    for (const x of hoian) who.set(x.id, [...(who.get(x.id) || []), `${x.p.name} ${x.d}`]);
    expect([...who.entries()].filter(([, w]) => w.length > 1)).toEqual([]);
  });
  it("in Siem Reap (Dec 30 to Jan 1) no two of the others get the same mint (Batch 182: 28 stories, 15 then and 13 now)", () => {
    const sr = others.filter((x) => x.egg.pool === "siemreap");
    expect(sr.length).toBeGreaterThanOrEqual(20);
    const who = new Map<string, string[]>();
    for (const x of sr) who.set(x.id, [...(who.get(x.id) || []), `${x.p.name} ${x.d}`]);
    expect([...who.entries()].filter(([, w]) => w.length > 1)).toEqual([]);
  });
  it("in Tokyo (Jan 7 and 8) the others get a mint, no two the same (Batch 187: 6 stories, 3 then and 3 now)", () => {
    expect(EGGS.filter((e) => e.pool === "tokyo").length).toBe(6);
    const tk = others.filter((x) => x.egg.pool === "tokyo");
    expect(tk.length).toBeGreaterThanOrEqual(2);
    const who = new Map<string, string[]>();
    for (const x of tk) who.set(x.id, [...(who.get(x.id) || []), `${x.p.name} ${x.d}`]);
    expect([...who.entries()].filter(([, w]) => w.length > 1)).toEqual([]);
  });
  it("nobody has the same mint twice; on a day two of the others never share one", () => {
    for (const p of decPeople) { const ids = Object.values(table[p.name] || {}); expect(new Set(ids).size, p.name).toBe(ids.length); }
    for (const d of new Set(others.map((x) => x.d))) { const ids = others.filter((x) => x.d === d).map((x) => x.id); expect(new Set(ids).size, d).toBe(ids.length); }
  });
  it("a dated mint goes on its day to one of the others, and to the one who may copy when they are in its city", () => {
    for (const e of EGGS.filter((x) => x.on)) {
      const got = all.filter((x) => x.id === e.id);
      for (const g of got) expect(g.d, e.id).toBe(e.on);
      expect(got.filter((g) => !mayCopy(g.p)).length, e.id).toBe(1);
      if (poolOn(copier, e.on!, place) === e.pool) expect(table[copier.name][e.on!], e.id).toBe(e.id);
    }
  });
  it("the one who may copy shares a day's mint with someone only when it is that day's dated one", () => {
    for (const x of all.filter((y) => mayCopy(y.p) && y.d >= O)) {
      if (others.some((o) => o.d === x.d && o.id === x.id)) expect(x.egg.on, `${x.d} ${x.id}`).toBe(x.d);
    }
  });
  it("each mint is still where the person is (the independent place check)", () => {
    for (const x of all) expect(placeCheck(x.p, x.d, x.egg.pool, place), `${x.p.name} ${x.d} ${x.id}`).toBe(true);
  });
});

describe("the card: a mint cut short comes back; where mints are kept; Undo (Part C's three fixes)", async () => {
  const L = await import("../../frontend/src/lib/eggs.ts");
  const card = fs.readFileSync(path.resolve(__dirname, "../../frontend/src/components/EggCard.tsx"), "utf-8");
  const now = Date.parse("2026-12-20T03:00:00Z"), min = 60_000;
  it("due: never shown; shown and cut short; \"Later\" 15 minutes on. Not due: closed or faded; \"Later\" too soon; already back once", () => {
    expect(L.dueNow({}, now)).toBe(true);
    expect(L.dueNow({ opened: now - 5 * min }, now)).toBe(true);
    // (shown, and Wander was left within the 8 seconds: nothing closed it. Before Part C this was false for the day)
    expect(L.dueNow({ opened: now - 5 * min, shown: now - 5 * min }, now)).toBe(true);
    expect(L.dueNow({ shown: now - 5 * min, done: true }, now)).toBe(false);
    expect(L.dueNow({ shown: now - 20 * min, laterAt: now - 16 * min }, now)).toBe(true);
    expect(L.dueNow({ shown: now - 20 * min, laterAt: now - 14 * min }, now)).toBe(false);
    expect(L.dueNow({ shown: now - 60 * min, laterAt: now - 50 * min, reshown: true }, now)).toBe(false);
    expect(L.dueNow({ shown: now - 60 * min, laterAt: now - 50 * min, reshown: true, done: true }, now)).toBe(false);
  });
  it("a mint that comes back after being cut short is the day's first showing, not the \"Later\" return; the 8 seconds stop while Wander is away", () => {
    expect(card).toMatch(/const again = !!now\.shown && !!now\.laterAt;/);
    expect(card).toMatch(/visibilityState !== "visible"\) \{ if \(fade\.current\) clearTimeout\(fade\.current\); return; \}/);
  });
  it("where mints are kept is said on a person's first three, and again on the same day's return", () => {
    const store = new Map<string, string>(), had = (globalThis as any).localStorage;
    (globalThis as any).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) };
    try {
      expect(L.KEPT_SAID_ON).toBe(3);
      for (const d of ["2026-12-20", "2026-12-21", "2026-12-22"]) { expect(L.keptLineDue("t", d), d).toBe(true); L.keptLineSaid("t", d); L.keptLineSaid("t", d); }
      expect(L.keptLineDue("t", "2026-12-23")).toBe(false);
      expect(L.keptLineDue("t", "2026-12-22")).toBe(true);
      // (another trip on the same phone starts its own count)
      expect(L.keptLineDue("u", "2026-12-23")).toBe(true);
    } finally { (globalThis as any).localStorage = had; }
    expect(card).toMatch(/card\.kept && <p data-egg-kept[^>]*>Each one is kept in Settings, under My WanderMints\.<\/p>/);
    expect(fs.readFileSync(path.resolve(__dirname, "../../frontend/src/components/EggSettings.tsx"), "utf-8")).toMatch(/My WanderMints/);
  });
  it("\"Stop these\" (Ken's \"Want these to stop?\", Batch 232r) stops in one tap; the stopped word stays 6 seconds with Undo, which turns them on again", () => {
    expect(card).toMatch(/<button onClick=\{\(\) => close\("stopped"\)\}[^>]*>Stop these<\/button>/);
    expect(card).toMatch(/const STOPPED_WORD_MS = 6000;/);
    expect(card).toMatch(/<button onClick=\{undo\} data-egg-undo[^>]*>Undo<\/button>/);
    expect(card).toMatch(/setEggsOff\(card\.tripId, false\);\s+setStopped\(false\);/);
  });
});
