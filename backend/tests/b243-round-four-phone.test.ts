/**
 * Batch 243, round four (the second fresh reader's findings; Dec 23 2026).
 * 1. "See everyone's day" under "Nothing on the plan for you today." opens the day page with the others' plans open,
 *    as "What the others do today (n) ›" already does; every other way into the day leaves them closed.
 * 2. Someone following the trip from home is not arriving anywhere: no papers card for a country and no "You arrive in
 *    …" sentence, on any screen that draws them. Their screens are the followed person's (AuthContext viewerOf), so the
 *    plan's lines are "for" them; the fact that tells them apart is the sign-in's "follows" (lib/following).
 * Pure functions are read straight from frontend/src; made-up people and flights only.
 */
import { describe, it, expect, beforeEach } from "vitest";
import fs from "node:fs";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const SRC = process.env.B243_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const B: any = await import(`${SRC}/lib/borders.ts`);

const VN = "Asia/Ho_Chi_Minh", KH = "Asia/Phnom_Penh";
let n = 0;
const item = (date: string, time: string | null, zone: string, title: string, detail: string | null, forWhom: string | null) =>
  ({ id: `f${++n}`, date: `${date}T00:00:00.000Z`, time, timeZone: zone, kind: "flight", title, detail, forWhom, place: null, confirmation: null, link: null, source: "Wander's plan", sourceRef: `p!${n}`, endTime: null } as any);
// A group flight with no names on it (the plan's Dec 30 leg into Cambodia is everyone's), and one of Pat's own
const GROUP = item("2027-03-10", "15:40", VN, "XB 210 · Da Nang (DAD) → Siem Reap–Angkor (SAI)", "Lands at Siem Reap–Angkor (SAI) Wed, Mar 10, 5:30 PM Cambodia time", null);
const PAT = item("2027-03-05", "23:05", VN, "Land at Hanoi Noi Bai (HAN) · XA 101", "From Osaka Kansai (KIX)", "Pat");
const CITIES = [{ id: "han", country: "Vietnam" }, { id: "rep", country: "Cambodia" }];
const DAYS = (() => {
  const out: { date: string; cityId: string }[] = [];
  for (let t = Date.parse("2027-03-01"); t <= Date.parse("2027-03-15"); t += 86400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    out.push({ date: `${d}T00:00:00.000Z`, cityId: d < "2027-03-10" ? "han" : "rep" });
  }
  return out;
})();
const trip = { items: [GROUP, PAT], days: DAYS, trip: { cities: CITIES } } as any;
const countries = (bs: any[]) => bs.map((b) => b.country);

beforeEach(() => { store.clear(); });

describe("2. papers only for the people who go there", () => {
  it("the traveler still has the crossings the plan gives them, as before", () => {
    expect(countries(B.bordersFor(trip, "Pat", VN))).toEqual(["Vietnam", "Cambodia"]);
    expect(B.papersBorders(trip, "Pat", VN, false)).toEqual(B.bordersFor(trip, "Pat", VN));
  });
  it("someone following Pat from home reads Pat's screens, and has no crossing at all", () => {
    expect(B.papersBorders(trip, "Pat", VN, true)).toEqual([]);
  });
  it("by default it asks the sign-in saved on this phone", () => {
    store.set("wander_me", JSON.stringify({ displayName: "Robin", follows: "Pat" }));
    expect(B.papersBorders(trip, "Pat", VN)).toEqual([]);
    store.set("wander_me", JSON.stringify({ displayName: "Pat" }));
    expect(countries(B.papersBorders(trip, "Pat", VN))).toEqual(["Vietnam", "Cambodia"]);
  });
  it("every papers screen takes its crossings from papersBorders, none from bordersFor directly", () => {
    const papers = read("components/BorderPapers.tsx");
    expect(papers).not.toMatch(/\bbordersFor\(/);
    expect(papers.split("papersBorders(").length - 1).toBe(7);
    // (the day page's own card was already kept from them)
    expect(read("pages/DayPage.tsx")).toContain("{tripId && data && !fromHome && <BorderPapers ");
  });
});

describe("1. \"See everyone's day\" opens everyone's day", () => {
  const card = read("components/HomeFirst.tsx");
  const glance = read("components/TripGlance.tsx");
  it("the row that reads \"See everyone's day ›\" opens the others' plans; any other words open the day as before", () => {
    expect(card).toContain("open={seeAllOpen(seeAll, next)}");
    expect(card).toContain("function seeAllOpen(seeAll: { words: string; open: () => void; everyone?: () => void }, next: NextForYou): () => void {\n  return seeAllWords(seeAll.words, next) === SEE_EVERYONES_DAY && seeAll.everyone ? seeAll.everyone : seeAll.open;");
  });
  it("Home hands it the same address as \"What the others do today (n) ›\"", () => {
    expect(glance).toContain("everyone: () => navigate(`/day/${today}#others`)");
    expect(glance).toContain("others={othersWords ? { words: othersWords, open: () => navigate(`/day/${today}#others`) } : null}");
  });
});
