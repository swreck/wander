/**
 * Deploy A, what a day says (Nov 29 2026): whose hotel, "Larisa's words", the sunset's clock, short and accented city
 * names, and the importer's warning about a checker's remark. Pure functions read straight from frontend/src, as
 * plan-s3-fix-phone.test.ts does. People from another family are the made-up "Mira".
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import fs from "fs";
import path from "path";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};

const G = await import("../../frontend/src/lib/guideDisplay.ts");
const SUN = await import("../../frontend/src/lib/sun.ts");
const { fakePlan } = await import("./fixtures/fake-plan.js");

const DIR = path.resolve(import.meta.dirname, "../../trip-data/session-tools/december");
const have = fs.existsSync(path.join(DIR, "plan-lib.mts"));
const lib: any = have ? await import(path.join(DIR, "plan-lib.mts")) : null;

const KL = "Ken & Larisa";
let n = 0;
const item = (o: any): any => ({ id: `i${n++}`, detail: null, time: null, timeZone: null, forWhom: KL, source: "Plan", sortOrder: n, ...o });
const day = (d: string) => `${d}T00:00:00.000Z`;
const VN = "Asia/Ho_Chi_Minh";

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date("2026-11-29T20:00:00Z")); });
afterEach(() => { vi.useRealTimers(); });

describe("A1. a stay marked Everyone is Everyone's on a plan trip", () => {
  const flight = item({ kind: "flight", title: "DL 7861 · San Francisco (SFO) → Seoul Incheon (ICN)", date: day("2026-12-14"), time: "11:45", timeZone: "America/Los_Angeles" });
  const land = item({ kind: "flight", title: "Land at Seoul Incheon (ICN) · DL 7861", date: day("2026-12-15"), time: "17:40", timeZone: "Asia/Seoul" });
  const out = item({ kind: "flight", title: "JL034 · Bangkok (BKK) → Tokyo Haneda (HND)", date: day("2027-01-01"), time: "22:05", timeZone: "Asia/Bangkok" });
  const stay: any = { id: "s1", name: "A Made-Up Hué Hotel", forWhom: "Everyone", checkInDate: day("2026-12-26"), checkOutDate: day("2026-12-28") };
  it("the label is the stay's own for_whom, for Ken and for Mira, who is on no flight line", () => {
    const night = G.nightOf("2026-12-26", [stay], [flight, land, out], VN, false, true);
    expect(night.stays.map((s: any) => s.who)).toEqual(["Everyone"]);
    expect(G.myNight(night, "Ken").stays.length).toBe(1);
    expect(G.myNight(night, "Mira").stays.length).toBe(1);
    expect(G.myNight(night, "Mira").stays[0].stay.name).toBe("A Made-Up Hué Hotel");
  });
  it("a Japan-style call (plan false) gives what it gave: the narrowing path, here one party on the trip, so the stay's own words", () => {
    const night = G.nightOf("2026-12-26", [stay], [flight, land, out], VN, false, false);
    expect(night.stays.length).toBe(1);
    expect(night.stays[0].who).toBe("Everyone");
  });
  it("plan false with no party on the trip that night: the stay is dropped, as before (the narrowing plan trips no longer use)", () => {
    expect(G.nightOf("2026-12-26", [stay], [flight, land, out], VN, false, false).stays.length).toBe(1);
    const late: any = { ...stay, checkInDate: day("2027-01-03"), checkOutDate: day("2027-01-05") };
    expect(G.nightOf("2027-01-03", [late], [flight, land, out], VN, false, false).stays.length).toBe(0);
    expect(G.nightOf("2027-01-03", [late], [flight, land, out], VN, false, true).stays.length).toBe(1);
  });
  it("a stay marked for one party is that party's on both kinds of trip", () => {
    const own: any = { ...stay, forWhom: KL };
    expect(G.nightOf("2026-12-26", [own], [flight], VN, false, true).stays[0].who).toBe(KL);
    expect(G.nightOf("2026-12-26", [own], [flight], VN, false, false).stays[0].who).toBe(KL);
  });
});

describe("A2. nobody's 'Larisa's words' on a plan trip with no guide owner", () => {
  const line = "Dinner on your own at the hotel's restaurant";
  it("plan trip, no owner, viewer Ken: false, and inHerVoice prints the words plain", () => {
    expect(G.speaksAsHer(line, "Ken", null, true)).toBe(false);
    expect(G.speaksAsHer(line, "Mira", undefined, true)).toBe(false);
  });
  it("Japan: owner Larisa, viewer Ken: true as before; viewer Larisa false; no owner and not a plan trip: true as before", () => {
    expect(G.speaksAsHer(line, "Ken", "Larisa", false)).toBe(true);
    expect(G.speaksAsHer(line, "Larisa", "Larisa", false)).toBe(false);
    expect(G.speaksAsHer(line, "Ken", null, false)).toBe(true);
  });
  it("a plan trip that does have an owner keeps the label for someone else", () => {
    expect(G.speaksAsHer(line, "Ken", "Larisa", true)).toBe(true);
  });
});

describe("A3. the sunset on the day's own clock", () => {
  const at = (min: number | null) => min as number;
  it("Hué on Dec 26 2026 with offset 420 is between 5:15 PM and 5:35 PM", () => {
    const m = at(SUN.sunsetMinutes(16.4637, 107.5909, "2026-12-26", 420));
    expect(m).toBeGreaterThanOrEqual(17 * 60 + 15);
    expect(m).toBeLessThanOrEqual(17 * 60 + 35);
    expect(SUN.clockWords(m)).toMatch(/^5:\d\d\s+PM$/);
  });
  it("Tokyo on Oct 15 2026 is the same with the default and with 540", () => {
    const a = at(SUN.sunsetMinutes(35.68, 139.76, "2026-10-15"));
    expect(SUN.sunsetMinutes(35.68, 139.76, "2026-10-15", 540)).toBe(a);
    // (the brief said 5:15 to 5:35 PM; Tokyo's sunset on Oct 15 is about 5:07 PM, so the band here is 5:00 to 5:20 PM)
    expect(a).toBeGreaterThanOrEqual(17 * 60);
    expect(a).toBeLessThanOrEqual(17 * 60 + 20);
  });
  it("without the day's offset Hué would read on Japan's clock (the old fault)", () => {
    expect(at(SUN.sunsetMinutes(16.4637, 107.5909, "2026-12-26"))).toBeGreaterThan(19 * 60);
  });
});

describe("C3a. a line that gets you to a city, accents and short names", () => {
  const cases: [string, string, boolean][] = [
    ["Flight to Hué, 1 hour", "Hué", true],
    ["Flight to Hue, 1 hour", "Hué", true],
    ["Flight to Siem Reap, 2 hours", "Siem Reap", true],
    ["Shinkansen to Kyoto", "Kyoto", true],
    ["Check out · Azerai La Residence", "Hué", false],
    ["Lunch in Hanoi", "Hoi An", false],
    ["Shuttle to Danang airport", "Hoi An", false],
    ["Shuttle to Hanoi airport", "Hanoi", true],
  ];
  for (const [title, city, want] of cases) it(`("${title}", "${city}") is ${want}`, () => expect(G.getsYouTo(title, city)).toBe(want));
  it("an empty city is false", () => expect(G.getsYouTo("Flight to Hué", "")).toBe(false));
});

describe.skipIf(!have)("A8w. the importer warns about a checker's remark and still writes it", () => {
  it("warns for each phrase, writes the text unchanged", () => {
    const warns = (note: string, service?: string) => {
      const p = fakePlan();
      const leg = p.legs.find((l: any) => l.key === "leg-2");
      leg.note = note; if (service !== undefined) leg.service = service;
      const want = lib.buildDesired(p);
      return { warned: want.held.filter((h: string) => /leg leg-2: WARNING/.test(h)), item: want.items.find((i: any) => String(i.sourceRef).startsWith("plan:leg:leg-2") || String(i.detail || "").includes(note)) };
    };
    expect(warns("Larisa's notes say reservations open Dec 7.").warned.length).toBe(1);
    expect(warns("Her text is later than the pictures.").warned.length).toBe(1);
    expect(warns("The seat numbers are in her ticket.").warned.length).toBe(1);
    expect(warns("Pictures in the notes show earlier trains.").warned.length).toBe(1);
    expect(warns("A morning flight.", "(Larisa's ticket prints it as Z Air 41)").warned.length).toBe(1);
    expect(warns("A morning flight, about 2 hours.").warned.length).toBe(0);
    expect(warns("Not booked; reservations open Dec 7.").warned.length).toBe(0);
  });
  it("the words are still written as they were", () => {
    const p = fakePlan();
    p.legs.find((l: any) => l.key === "leg-2").note = "Larisa's notes say reservations open Dec 7.";
    const want = lib.buildDesired(p);
    expect(want.items.some((i: any) => String(i.detail || "").includes("Larisa's notes say reservations open Dec 7."))).toBe(true);
  });
});
