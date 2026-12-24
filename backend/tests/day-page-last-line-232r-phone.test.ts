/**
 * Batch 232r round two: at 7:05 PM Ken was on the 6:00 PM food tour, and the day page had folded it into "Earlier
 * today" while Home still showed it. Fixed means (the lead's ruling): the day page and Home use one shared rule. The
 * person's last timed line of the day stays open on the day page, quieter as a begun line is, three hours from its
 * start, then folds. Every other line of a day folds exactly as it did at 5535c39.
 * The check: nine made-up days ("Kai"), every five minutes of the day, against the folds 5535c39 gave (recorded below
 * with RECORD=1 and B232Q_SRC at 5535c39's frontend/src). The only differences allowed are the ones the ruling makes.
 */
import { describe, it, expect, beforeEach } from "vitest";

const store = new Map<string, string>();
(globalThis as any).localStorage = {
  getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); }, clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const P: any = await import(`${SRC}/lib/planTrip.ts`);
const G: any = await import(`${SRC}/lib/guideDisplay.ts`);

const VN = "Asia/Ho_Chi_Minh", KR = "Asia/Seoul";
const line = (date: string) => (id: string, kind: string, title: string, o: any = {}): any =>
  ({ id, kind, title, detail: null, time: null, endTime: null, timeZone: VN, forWhom: "Kai", source: "Larisa's sheet", sortOrder: Number(id.slice(1)), date: `${date}T00:00:00.000Z`, ...o });
const at = (h: number, m = 0) => h * 60 + m;

// The days, each as the day page reads it (sortDay for Kai), with whether Kai sleeps somewhere tonight
const a = line("2026-12-21"), b = line("2026-12-22"), c = line("2026-12-23"), d = line("2026-12-25"), e = line("2026-12-18");
const f = line("2026-12-24"), g = line("2027-01-01"), h = line("2026-12-26"), k = line("2026-12-27");
const DAYS: Record<string, { lines: any[]; staysTonight: boolean }> = {
  // Ken's Dec 21: a morning with no hour, a class at 4:00 PM, the food tour at 6:00 PM
  A: { staysTonight: true, lines: [a("A1", "plan", "Morning: the market and the silk street"), a("A2", "tour", "Cooking class", { time: "16:00" }), a("A3", "tour", "Food tour and train station", { time: "18:00" })] },
  // two timed lines an hour apart: a tour at 5:00 PM, dinner at 6:00 PM
  B: { staysTonight: true, lines: [b("B1", "plan", "Morning: the temple"), b("B2", "tour", "Lantern walk", { time: "17:00" }), b("B3", "meal", "Dinner at the river", { time: "18:00" })] },
  // Batch 171's day: a flight from Seoul, the aquarium, a tour at 5:00 PM
  C: { staysTonight: false, lines: [c("C1", "flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", { time: "09:10", timeZone: KR }), c("C2", "plan", "Aquarium and shopping at the mall", { forWhom: null }), c("C3", "tour", "Foodie tour", { time: "17:00", forWhom: null })] },
  // Dec 25: the 10:30 meeting, then the tour's orientation with no hour (lived after the meeting)
  D: { staysTonight: true, lines: [d("D1", "meeting", "Meet the leaders", { time: "10:30" }), d("D2", "tour", "Trip orientation")] },
  // Dec 18: a 6:00 PM tour and a check-in from 3:00 PM
  E: { staysTonight: true, lines: [e("E1", "tour", "Michelin food tour", { time: "18:00" }), e("E2", "checkin", "Check in · Riverside Hotel", { time: "15:00" })] },
  // a last line with its own end
  F: { staysTonight: true, lines: [f("F1", "plan", "Morning: the old quarter"), f("F2", "tour", "Water puppets", { time: "14:00", endTime: "16:00" })] },
  // the last timed line is a flight home
  G: { staysTonight: false, lines: [g("G1", "checkout", "Check out · Riverside Hotel", { time: "11:00" }), g("G2", "plan", "Lunch near the market"), g("G3", "flight", "Siem Reap (SAI) → Tokyo Narita (NRT)", { time: "19:25" })] },
  // a check-out, a walk, lunch with no hour, a museum at 1:00 PM
  H: { staysTonight: true, lines: [h("H1", "checkout", "Check out · Old Town Hotel", { time: "10:00" }), h("H2", "tour", "Walk by the lake", { time: "10:00" }), h("H3", "meal", "Lunch"), h("H4", "plan", "Museum of Ethnology", { time: "13:00" }), h("H5", "checkin", "Check in · Lakeside Hotel")] },
  // Kai's last line is at 3:00 PM; someone else's tour at 5:00 PM is not his
  I: { staysTonight: true, lines: [k("I1", "tour", "Pottery class", { time: "15:00" }), k("I2", "tour", "Night market tour", { time: "17:00", forWhom: "Ana" })] },
};
const sorted = (name: string) => G.sortDay(DAYS[name].lines, VN, true, "Kai");
const foldsAt = (name: string, t: number) => [...G.doneThrough(sorted(name), "Kai", t, { tripZone: VN, staysTonight: DAYS[name].staysTonight })].sort().join(",");
// A day's folds through the day: [minute, the lines folded from then on], at each change
const timeline = (name: string) => {
  const out: [number, string][] = [];
  for (let t = 0; t < 24 * 60; t += 5) { const now = foldsAt(name, t); if (!out.length || out[out.length - 1][1] !== now) out.push([t, now]); }
  return out;
};
const at5535 = (name: string, t: number) => { let s = ""; for (const [m, v] of AT_5535C39[name]) if (m <= t) s = v; return s; };

// What 5535c39 folded (RECORD=1 with B232Q_SRC at 5535c39's frontend/src prints this)
const AT_5535C39: Record<string, [number, string][]> = {
  A: [[0, ""], [960, "A1"], [1020, "A1,A2"], [1140, "A1,A2,A3"]],
  B: [[0, ""], [1020, "B1"], [1080, "B1,B2"], [1140, "B1,B2,B3"]],
  C: [[0, ""], [430, "C1"], [1020, "C1,C2"], [1080, "C1,C2,C3"]],
  D: [[0, ""], [630, "D1"], [1080, "D1,D2"]],
  E: [[0, ""], [1080, "E2"], [1140, "E1,E2"]],
  F: [[0, ""], [840, "F1"], [960, "F1,F2"]],
  G: [[0, ""], [660, "G1"], [1165, "G1,G3"]],
  H: [[0, ""], [600, "H1,H3,H5"], [660, "H1,H2,H3,H5"], [840, "H1,H2,H3,H4,H5"]],
  I: [[0, ""], [960, "I1"]],
};
// The ruling's differences: the day's last timed line, open from its second hour to its third. And, since Batch 250, D's
// meeting, which a line with no time follows: under way its first thirty minutes, where 5535c39 folded it at once.
const HELD: Record<string, [string, number, number]> = { A: ["A3", at(19), at(21)], B: ["B3", at(19), at(21)], C: ["C3", at(18), at(20)], D: ["D1", at(10, 30), at(11)], E: ["E1", at(19), at(21)], H: ["H4", at(14), at(16)], I: ["I1", at(16), at(18)] };

beforeEach(() => { store.clear(); P.forgetPlanTripsInMemory(); store.set("wander:last-trip-id", "t1"); P.notePlanTrip("t1", true, ["Larisa's sheet"], []); });

if (process.env.RECORD) it("records", () => { console.log(JSON.stringify(Object.fromEntries(Object.keys(DAYS).map((n) => [n, timeline(n)])))); });
else describe("the day page's folds, against 5535c39", () => {
  it("at 7:05 PM Ken's 6:00 PM food tour is open on the day page; at 9:00 PM it folds", () => {
    expect(foldsAt("A", at(19, 5)).split(",")).not.toContain("A3");
    expect(foldsAt("A", at(20, 55)).split(",")).not.toContain("A3");
    expect(foldsAt("A", at(21)).split(",")).toContain("A3");
    // (the class before it keeps its hour, as at 5535c39)
    expect(foldsAt("A", at(17, 5)).split(",")).toContain("A2");
  });
  it("two timed lines an hour apart: the first folds when the second begins; the second stays three hours", () => {
    expect(foldsAt("B", at(18, 5)).split(",")).toContain("B2");
    expect(foldsAt("B", at(20, 30)).split(",")).not.toContain("B3");
    expect(foldsAt("B", at(21)).split(",")).toContain("B3");
  });
  for (const name of Object.keys(DAYS)) {
    it(`day ${name}: every five minutes, the same folds as 5535c39 except the ruling's`, () => {
      expect(AT_5535C39[name], "recorded").toBeTruthy();
      for (let t = 0; t < 24 * 60; t += 5) {
        let want = at5535(name, t).split(",").filter(Boolean);
        const held = HELD[name];
        if (held && t >= held[1] && t < held[2]) {
          expect(want, `${name} at ${t}: 5535c39 had folded ${held[0]}`).toContain(held[0]);
          want = want.filter((id) => id !== held[0]);
        }
        expect(foldsAt(name, t), `${name} at ${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`).toBe(want.join(","));
      }
    });
  }
});
