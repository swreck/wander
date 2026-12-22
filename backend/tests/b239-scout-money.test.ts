/**
 * BATCH 239 (the lead's ruling, Dec 21 2026, after the walk was judged): Scout's words, and money. Written before the
 * code, and run failing on d55efa9.
 *
 * 1. Scout's words. Asked where everyone was at 10:30 AM, Scout said the plan "gives no place" for a line whose own words
 *    are "City exploration, coffee on Train Street", that "nothing's under way yet", called it "today's untimed line",
 *    and named the people "for you, …, with …". WHY: the line Wander sends with the question (RIGHT NOW, services/
 *    planUnderWay.ts) said ", a line the plan gives no place" of every line whose place field is empty, whatever its
 *    words, and "nothing under way; none of today's timed lines has begun" while that line, which has no time, was
 *    first in the day; the prompt then told Scout to say "the plan gives no place" and give no button. Fixed means: a
 *    place in a line's own words is sent as that place, with directions as a search for those words; a line with no
 *    time is never said to be on or off; the people come family by family, the asker's own as "the rest of your
 *    family"; the prompt says all of that. Japan's prompt and tools stay as they were (scout-japan-unchanged.test.ts).
 * 2. "Who pays next?" ends with the way to add a payment: a button to Budget (show_in_wander's target "budget", a plan
 *    trip's only), and money_so_far tells Scout to put it there.
 * 5. A payment for today, kept with no one named, leaves out whoever the plan has landing later than now, and says so.
 * 6. In a tie, the amount is said once.
 *
 * The people are invented. No model and no network are reached.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { PrismaClient } from "@prisma/client";
import request from "supertest";

vi.mock("@anthropic-ai/sdk", async (orig) => {
  const real: any = await orig();
  class Fake extends real.default {
    constructor(o?: any) { super({ apiKey: "test", ...o }); (this as any).messages = { create: async () => ({ id: "stub", type: "message", role: "assistant", model: "stub", stop_reason: "end_turn", stop_sequence: null, content: [{ type: "text", text: "(stub)", citations: null }], usage: { input_tokens: 0, output_tokens: 0 } }) }; }
  }
  return { ...real, default: Fake };
});
process.env.JWT_SECRET = "test-secret-b239";
const U: any = await import("../src/services/planUnderWay.js");
const { PLAN_BLOCK, planTools } = await import("../src/services/planTrip.js");
const { executeTool, scoutTools } = await import("../src/routes/chat.js");
const M: any = await import("../src/services/scoutFamilyMoney.js");
const F: any = await import("../src/services/familyExpenses.js");
const { forgetRates } = await import("../src/services/rates.js");
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const prisma = new PrismaClient();

const ZONE = "Asia/Ho_Chi_Minh";
const DAY = "2026-12-22";
let n = 0;
const line = (o: Record<string, any>) => ({ id: `b239-${++n}`, date: `${DAY}T00:00:00.000Z`, time: null, endTime: null, timeZone: null, kind: "tour", title: "", detail: null, forWhom: null, place: null, source: "Plan · Dec 22", sourceRef: null, ...o });
const hm = (h: number, m = 0) => h * 60 + m;
const one = (s: string) => s.replace(/\n  /g, " ");

// Moment 5's day, with invented people: Quinn and Rae (family 1); Sam, Tess, Uma and Vic (family 3, Vic asking);
// Wes, Xan and Yul (family 2) have no line today
const day = [
  line({ title: "City exploration, coffee on Train Street", forWhom: "Quinn, Rae, Sam, Tess, Uma & Vic", sourceRef: "plan:day:2026-12-22:line:1" }),
  line({ title: "Cooking class", time: "16:00", forWhom: "Quinn, Rae, Sam, Tess, Uma & Vic", sourceRef: "plan:day:2026-12-22:line:2" }),
];
const people = [
  ["Quinn", 1], ["Rae", 1], ["Wes", 2], ["Xan", 2], ["Yul", 2], ["Sam", 3], ["Tess", 3], ["Uma", 3], ["Vic", 3],
].map(([name, family]) => ({ name: name as string, family: family as number, from: "2026-12-14", to: "2027-01-03", staysTonight: true }));

describe("1. where the others are: what Wander sends Scout", () => {
  const words = () => U.othersNowWords(day, people, "Vic", DAY, ZONE, hm(10, 30));
  it("a place named in a line's own words is sent as that place, with directions as a search for those words", () => {
    expect(U.placeInWords("City exploration, coffee on Train Street")).toBe("Train Street");
    expect(U.placeInWords("Aquarium and shopping at Lotte Mall West Lake")).toBe("Lotte Mall West Lake");
    expect(U.placeInWords("Lunch at Bun Cha 34")).toBe("Bun Cha 34");
    expect(U.placeInWords("Lantern walk")).toBeNull();
    expect(U.placeInWords("City exploration")).toBeNull();
    expect(words()).toContain("City exploration, coffee on Train Street. The plan sets no time for it. Its own words name the place: Train Street. The plan holds no address for it, so directions to Train Street are a Maps search for those words.");
    expect(words()).not.toMatch(/Train Street",? a line the plan gives no place/);
  });
  it("a line with no time is never said to be on or off: they may be on it now", () => {
    expect(words()).not.toContain("nothing under way");
    expect(words()).toContain("may be out now on City exploration, coffee on Train Street. The plan sets no time for it.");
    expect(words()).not.toMatch(/untimed/i);
  });
  it("the people as a guide says them: the rest of the asker's family first, then the others, never the asker", () => {
    expect(words()).toContain("The rest of your family (Sam, Tess and Uma), with Quinn and Rae, may be out now on ");
    expect(words()).toContain("The plan has nothing today for Wes, Xan and Yul.");
    expect(words()).not.toContain("Vic");
  });
  it("a line whose words name no place: the plan holds no address for it (round two's words)", () => {
    const walk = [line({ title: "Lantern walk", time: "15:00", forWhom: "Sam & Tess" })];
    expect(U.othersNowWords(walk, people, "Quinn", DAY, ZONE, hm(15, 30))).toContain("Lantern walk. It began at 3:00 PM. The plan holds no address for it.");
  });
});

describe("1. the prompt (December's only)", () => {
  const bullet = () => one(PLAN_BLOCK).slice(one(PLAN_BLOCK).indexOf('- "Where is everyone?"'), one(PLAN_BLOCK).indexOf('- "What are we doing today?"'));
  it("a place in a line's own words is said in those words, with a button that searches for them", () => {
    expect(bullet()).toContain(`A line whose own words name a place ("coffee on Train Street"): say the place in those words`);
    // (round four: the buttons carry the Maps caution, so Scout never says it too)
    expect(bullet()).toContain("never that the plan names no place, and call directions with those words and the town. The buttons under your answer carry the caution that Maps searches those words, so never say it yourself.");
  });
  it("a line with no time: never under way or not, never \"nothing's under way\", never \"untimed\"", () => {
    expect(bullet()).toContain(`A line the plan gives no time has no time: say that it has none and that they may be on it now, never that it is or isn't under way, never "nothing's under way", and never the word "untimed".`);
  });
  it("the people as RIGHT NOW names them, as a guide says them aloud", () => {
    expect(bullet()).toContain("the people said as RIGHT NOW names them, the way a guide says them aloud");
  });
  it("no dash inside a sentence", () => {
    expect(bullet()).not.toMatch(/[–—]| - /);
  });
});

describe("2. who pays next ends with the way to add a payment", () => {
  it("a plan trip's show_in_wander can open Budget; Japan's tool is as it was", () => {
    const plan = planTools(scoutTools as any[]).find((t: any) => t.name === "show_in_wander") as any;
    expect(plan.input_schema.properties.target.enum).toContain("budget");
    expect(plan.description).toContain("Budget (who pays next, and where a payment is added)");
    const japan = (scoutTools as any[]).find((t) => t.name === "show_in_wander");
    expect(japan.input_schema.properties.target.enum).not.toContain("budget");
  });
  it("the button opens Budget", async () => {
    const r: any = await executeTool("show_in_wander", { tripId: "", target: "budget", go: false }, { code: "x", displayName: "Nobody239" });
    expect(r.navigate).toMatchObject({ path: "/money", label: "Open Budget", go: false });
  });
  it("money_so_far tells Scout to end on that button", () => {
    expect(M.ADD_A_PAYMENT).toContain("call show_in_wander with target budget and go false");
  });
});

describe("6. in a tie the amount is said once", () => {
  const tie = { next: "A & B", parties: ["A & B", "C & D", "E & F"], here: ["A & B", "C & D", "E & F"], settled: false,
    balance: { "A & B": -34.54, "C & D": -34.54, "E & F": 69.08 },
    even: [{ from: "A & B", to: "E & F", usd: 34.54 }, { from: "C & D", to: "E & F", usd: 34.54 }] };
  // (Batch 241, the lead: the tie said once; the sentence on what each has paid against its share went, and the one
  // amount is in the one sentence that says who they would pay)
  it("one sentence, with the amount once", () => {
    const s: any = M.moneyStanding(tie);
    expect(s.whoPaysNext).toBe("A & B or C & D");
    expect(s.tiedSentence).toBeUndefined();
    expect(s.toBeEven).toEqual(["Each would pay E & F $34.54 to be even."]);
    expect(JSON.stringify(s).match(/\$34\.54/g)).toHaveLength(1);
  });
  it("not a tie of that kind: each family's own sentence, as before", () => {
    const s = M.moneyStanding({ ...tie, balance: { "A & B": -30, "C & D": -30.5, "E & F": 60.5 }, even: [{ from: "A & B", to: "E & F", usd: 30 }, { from: "C & D", to: "E & F", usd: 30.5 }] });
    expect(s.toBeEven).toEqual(["A & B would pay E & F $30.00.", "C & D would pay E & F $30.50."]);
  });
});

describe("5. a payment for today leaves out whoever lands later than now", () => {
  const today = "2026-12-23";
  let tripId = "";
  const ids: Record<string, string> = {};
  const L1 = "Bzq & Bzr", L2 = "Bzs & Bzt", L3 = "Bzu & Bzv";
  beforeAll(async () => {
    forgetRates();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-23T14:00:00Z"));   // 9:00 PM in Hanoi
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any) => {
      if (String(input).includes("open.er-api.com")) return new Response(JSON.stringify({ result: "success", time_last_update_utc: "Sun, 20 Dec 2026 00:02:31 +0000", base_code: "USD", rates: { USD: 1, JPY: 160, VND: 25000, KHR: 4000 } }), { status: 200, headers: { "content-type": "application/json" } });
      return new Response("{}", { status: 200, headers: { "content-type": "application/json" } });
    });
    for (const nm of ["Bzq", "Bzs"]) ids[nm] = ((await prisma.traveler.findFirst({ where: { displayName: nm } })) || await prisma.traveler.create({ data: { displayName: nm } })).id;
    for (const t of await prisma.trip.findMany({ where: { name: "B239 Families" }, select: { id: true } })) await prisma.trip.delete({ where: { id: t.id } }).catch(() => {});
    tripId = (await prisma.trip.create({ data: { name: "B239 Families", status: "archived", timeZone: ZONE, startDate: new Date("2026-12-14T00:00:00Z"), endDate: new Date("2027-01-03T00:00:00Z"), datesKnown: true } })).id;
    for (const nm of ["Bzq", "Bzs"]) await prisma.tripMember.create({ data: { tripId, travelerId: ids[nm], role: nm === "Bzq" ? "planner" : "member" } });
    const c = await prisma.city.create({ data: { tripId, name: "Bz Town", country: "Vietnam", timeZone: ZONE, sequenceOrder: 0, planKey: "bz-0" } });
    for (const d of ["2026-12-22", today]) await prisma.day.create({ data: { tripId, cityId: c.id, date: new Date(`${d}T00:00:00Z`), dayType: "free" } });
    const rows: [string, number, string, string][] = [["Bzq", 1, L1, "2026-12-14"], ["Bzr", 1, L1, "2026-12-14"], ["Bzw", 1, L1, today],
      ["Bzs", 2, L2, "2026-12-14"], ["Bzt", 2, L2, "2026-12-14"], ["Bzx", 2, L2, today],
      ["Bzu", 3, L3, "2026-12-14"], ["Bzv", 3, L3, "2026-12-14"]];
    for (const [i, [name, family, familyLabel, abroadFrom]] of rows.entries()) await prisma.tripPerson.create({ data: { tripId, name, family, familyLabel, abroadFrom, abroadTo: "2027-01-03", sortOrder: i } });
    // Bzw lands at 11:05 PM (later than 9:00 PM); Bzx landed at 6:40 PM (earlier)
    const snapshotId = (await prisma.guideSnapshot.create({ data: { tripId, sourceName: "The plan", sourceKind: "wander_plan", contentHash: `b239-${Math.random()}`, status: "current", tabs: [] as any, importedBy: "test" } })).id;
    await prisma.guideItem.create({ data: { tripId, snapshotId, date: new Date(`${today}T00:00:00Z`), time: "23:05", timeZone: ZONE, kind: "flight", title: "Land at Bz Airport (BZA) · BZ 897", forWhom: "Bzw", source: "Plan", sourceRef: "plan:leg:in-bzw" } });
    await prisma.guideItem.create({ data: { tripId, snapshotId, date: new Date(`${today}T00:00:00Z`), time: "18:40", timeZone: ZONE, kind: "flight", title: "Land at Bz Airport (BZA) · BZ 123", forWhom: "Bzx", source: "Plan", sourceRef: "plan:leg:in-bzx" } });
  });
  afterAll(async () => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    forgetRates();
    if (tripId) await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
    await prisma.$disconnect();
  });
  it("Budget's ledger names who lands later than now, with the time", async () => {
    const l = await F.familyLedger(tripId, await F.rosterOf(tripId));
    expect(l.landsLater).toEqual([{ name: "Bzw", time: "23:05", at: "11:05 PM" }]);
  });
  it("kept for today with no one named: everyone on the trip but them, and said so", async () => {
    const r = await executeTool("add_expense", { tripId, paidBy: "we", amount: 2400000, currency: "VND", what: "dinner" }, { code: "Bzu", displayName: "Bzs", travelerId: ids.Bzs });
    expect((r as any).result.kept).toBe(true);
    expect((r as any).result.leftOut).toBe("Bzw lands at 11:05 PM, so isn't counted.");
    const row = await prisma.tripExpense.findFirst({ where: { tripId }, orderBy: { createdAt: "desc" } });
    expect([...(row!.forPeople as string[])].sort()).toEqual(["Bzq", "Bzr", "Bzs", "Bzt", "Bzu", "Bzv", "Bzx"]);
  });
  it("kept for another day: everyone on the trip that day, as before", async () => {
    const r = await executeTool("add_expense", { tripId, paidBy: "we", amount: 100, currency: "USD", date: "2026-12-22" }, { code: "Bzs", displayName: "Bzs", travelerId: ids.Bzs });
    expect((r as any).result.leftOut).toBeUndefined();
    const row = await prisma.tripExpense.findFirst({ where: { tripId, dayDate: "2026-12-22" } });
    expect(row!.forPeople).toBeNull();
  });
  // (round two, the lead: what a sheet showed is what is kept. An older phone's sheet says "Everyone on the trip that
  // day" and sends no list: the server keeps everyone on the trip that day, the late lander too. Only Scout's add
  // leaves a late lander out by default)
  const post = async (body: Record<string, unknown>) => {
    const tok = signToken({ code: "Bzs", displayName: "Bzs", travelerId: ids.Bzs });
    const r = await request(app).post(`/api/expenses/trip/${tripId}`).set("Authorization", `Bearer ${tok}`).send({ paidBy: "Bzs", amount: 300000, currency: "VND", ...body });
    expect(r.status).toBe(200);
    return prisma.tripExpense.findUnique({ where: { id: r.body.id } });
  };
  it("a sheet that sends no list (an older phone's \"Everyone\"): everyone on the trip that day, the late lander too", async () => {
    const row = await post({ what: "older sheet" });
    expect(row!.forPeople).toBeNull();
  });
  it("the new sheet's default with a late lander: the list it showed, without them", async () => {
    const row = await post({ what: "new sheet", forPeople: ["Bzq", "Bzr", "Bzs", "Bzt", "Bzu", "Bzv", "Bzx"] });
    expect([...(row!.forPeople as string[])].sort()).toEqual(["Bzq", "Bzr", "Bzs", "Bzt", "Bzu", "Bzv", "Bzx"]);
  });
  it("the new sheet after \"Count Bzw too\": the whole day's list, the late lander in it", async () => {
    const row = await post({ what: "counted", forPeople: ["Bzq", "Bzr", "Bzs", "Bzt", "Bzu", "Bzv", "Bzw", "Bzx"] });
    expect([...(row!.forPeople as string[])].sort()).toEqual(["Bzq", "Bzr", "Bzs", "Bzt", "Bzu", "Bzv", "Bzw", "Bzx"]);
  });
});

describe("round two, 1. a place in a line's own words: only a real one", () => {
  it("a booking site after \"booked on\" is no place; the next \"at\" in the line is tried", () => {
    expect(U.placeInWords("Ninh Binh private tour, booked on Viator")).toBeNull();
    expect(U.placeInWords("Street food tour, booked on Viator, pick-up at the Hôtel des Arts")).toBe("Hôtel des Arts");
    expect(U.placeInWords("Cooking class, reserved at Klook")).toBeNull();
    expect(U.placeInWords("Tickets, bought on GetYourGuide")).toBeNull();
    expect(U.placeInWords("Dinner, paid at Counter")).toBeNull();
  });
  it("a name runs through de, des, du, la, le, of, the, and, & when a capitalised word follows", () => {
    expect(U.placeInWords("Breakfast at Hôtel des Arts")).toBe("Hôtel des Arts");
    expect(U.placeInWords("Morning at the Temple of Literature")).toBe("Temple of Literature");
    expect(U.placeInWords("Drinks at Maison de la Mer")).toBe("Maison de la Mer");
    expect(U.placeInWords("Lunch at Pho & Co")).toBe("Pho & Co");
    expect(U.placeInWords("Coffee at Cafe Giang and then a walk")).toBe("Cafe Giang");
  });
  it("a weekday, a month or a lone generic word is no place", () => {
    expect(U.placeInWords("Dinner together on Monday")).toBeNull();
    expect(U.placeInWords("Party on Dec 25")).toBeNull();
    expect(U.placeInWords("Rest at Hotel")).toBeNull();
    expect(U.placeInWords("Breakfast at Hôtel")).toBeNull();
    expect(U.placeInWords("Evening at Home")).toBeNull();
    expect(U.placeInWords("Meet at the Airport")).toBeNull();
    expect(U.placeInWords("Wait at Station")).toBeNull();
  });
  it("the places that read right still read the same", () => {
    expect(U.placeInWords("City exploration, coffee on Train Street")).toBe("Train Street");
    expect(U.placeInWords("Aquarium and shopping at Lotte Mall West Lake")).toBe("Lotte Mall West Lake");
    expect(U.placeInWords("Morning at Quán Thánh Temple")).toBe("Quán Thánh Temple");
    expect(U.placeInWords("Blessing at Wat Thmey")).toBe("Wat Thmey");
    expect(U.placeInWords("Lunch at Bun Cha 34")).toBe("Bun Cha 34");
  });
});

describe("round two, 2. a line whose words name no place: the plan holds no address for it", () => {
  it("RIGHT NOW says no address, never \"no place\"", () => {
    const walk = [line({ title: "Ninh Binh private tour", time: "08:00", forWhom: "Sam & Tess" })];
    const w = U.othersNowWords(walk, people, "Quinn", DAY, ZONE, hm(9, 0));
    expect(w).toContain("Ninh Binh private tour. It began at 8:00 AM. The plan holds no address for it.");
    expect(w).not.toMatch(/no place/);
  });
  it("three families on one line: one run of names after \"with\", never \"… and … and …\"", () => {
    const walk = [line({ title: "Ninh Binh private tour", time: "08:00", forWhom: "Sam & Tess" })];
    const w = U.othersNowWords(walk, people, "Quinn", DAY, ZONE, hm(9, 0));
    expect(w).toContain("The plan has nothing today for the rest of your family (Rae), with Wes, Xan, Yul, Uma and Vic.");
  });
  it("the December prompt says the same", () => {
    const b = one(PLAN_BLOCK).slice(one(PLAN_BLOCK).indexOf('- "Where is everyone?"'), one(PLAN_BLOCK).indexOf('- "What are we doing today?"'));
    expect(b).toContain("A line whose words name no place: say the line and that the plan holds no address for it, never a guess at where it is and never a button for it.");
    expect(b).not.toMatch(/gives no place/);
  });
});
