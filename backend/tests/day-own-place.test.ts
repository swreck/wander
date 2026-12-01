/**
 * A day can be lived somewhere other than its city (Dec 1 2026). December's first day is spent in California and in the
 * air, though it is filed under the trip's first town: so the Day carries its own clock and country, and one rule reads
 * them — the day's own, else its city's, else the trip's, else Japan's. Server and phone, the same rule.
 * Invented trip, towns and people only. No network: fetch is a spy.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import { PrismaClient } from "@prisma/client";

// (every notice is recorded and none is sent: the test database is a copy of production, real phones included)
const pushed: { to: string; tag: string; url: string }[] = [];
vi.mock("../src/services/push.js", async (orig) => {
  const real: any = await orig();
  return { ...real, sendToPhones: vi.fn(async (to: string, note: { tag: string; url: string }) => { pushed.push({ to, tag: note.tag, url: note.url }); return 1; }) };
});

const { dayZone, dayCountry, tripToday, livedDay, dayIsElsewhere, countryOfDayRow, zoneOfDayRow } = await import("../src/services/dayCountry.js");
const { dayWeather } = await import("../src/services/dayWeather.js");
const { receiptDayLine } = await import("../src/services/familyReceipt.js");
const { nudgeNow } = await import("../src/services/eveningNudge.js");
const phone = await import("../../frontend/src/lib/dayZone.ts");
const prisma = new PrismaClient();

const VN = "Asia/Ho_Chi_Minh", JP = "Asia/Tokyo", CA = "America/Los_Angeles";
const TAG = `dop-${Date.now()}`;
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);
const ids = { trips: [] as string[], travelers: [] as string[] };
let dec = "", japan = "", ken = "";
const fetched: string[] = [];

beforeAll(async () => {
  const k = await prisma.traveler.create({ data: { displayName: `${TAG}-Ken` } });
  ken = k.id; ids.travelers.push(k.id);
  // A trip through Vietnam then Japan, its zone Vietnam's; its first day is lived at home in California
  const t = await prisma.trip.create({ data: { name: `${TAG} Trip A`, status: "active", startDate: at0("2026-12-14"), endDate: at0("2027-01-08"), timeZone: VN } });
  dec = t.id; ids.trips.push(t.id);
  await prisma.tripMember.create({ data: { tripId: t.id, travelerId: k.id, role: "planner" } });
  const townA = await prisma.city.create({ data: { tripId: t.id, name: "Town A", country: "Vietnam", timeZone: VN, latitude: 21.0245, longitude: 105.84117, sequenceOrder: 0 } });
  const townB = await prisma.city.create({ data: { tripId: t.id, name: "Town B", country: "Japan", timeZone: JP, latitude: 35.6895, longitude: 139.69171, sequenceOrder: 1 } });
  await prisma.day.create({ data: { tripId: t.id, cityId: townA.id, date: at0("2026-12-14"), timeZone: CA, country: "United States" } });
  await prisma.day.create({ data: { tripId: t.id, cityId: townA.id, date: at0("2026-12-15"), timeZone: VN, country: "Vietnam" } });
  await prisma.day.create({ data: { tripId: t.id, cityId: townA.id, date: at0("2026-12-16") } });
  await prisma.day.create({ data: { tripId: t.id, cityId: townB.id, date: at0("2027-01-06") } });
  await prisma.day.create({ data: { tripId: t.id, cityId: townB.id, date: at0("2027-01-07") } });
  await prisma.day.create({ data: { tripId: t.id, cityId: townB.id, date: at0("2027-01-08") } });
  // A Japan-style trip: nothing on its days or its cities, the trip's zone Tokyo's
  const j = await prisma.trip.create({ data: { name: `${TAG} Trip B`, status: "active", startDate: at0("2026-10-13"), endDate: at0("2026-10-15"), timeZone: JP } });
  japan = j.id; ids.trips.push(j.id);
  const townC = await prisma.city.create({ data: { tripId: j.id, name: "Town C", country: "Japan", latitude: 35.0116, longitude: 135.7681, sequenceOrder: 0 } });
  for (const d of ["2026-10-13", "2026-10-14", "2026-10-15"]) await prisma.day.create({ data: { tripId: j.id, cityId: townC.id, date: at0(d) } });
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any) => {
    const url = String(input);
    fetched.push(url);
    const d = url.match(/start_date=(\d{4}-\d{2}-\d{2})/)?.[1] || "2026-12-14";
    return new Response(JSON.stringify({ daily: { time: [d], temperature_2m_max: [80], temperature_2m_min: [70], precipitation_probability_max: [10], precipitation_sum: [0], weather_code: [1] } }), { status: 200, headers: { "content-type": "application/json" } });
  });
});
afterAll(async () => {
  vi.restoreAllMocks();
  await prisma.day.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.city.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.tripMember.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.trip.deleteMany({ where: { id: { in: ids.trips } } });
  await prisma.traveler.deleteMany({ where: { id: { in: ids.travelers } } });
  await prisma.$disconnect();
});

describe("C1 one rule for where a day is: the day's own, else its city's, else the trip's", () => {
  it("the first day is on California's clock and in the United States; the next days are their town's", async () => {
    expect(await dayZone(dec, "2026-12-14")).toBe(CA);
    expect(await dayCountry(dec, "2026-12-14")).toBe("United States");
    expect(await dayZone(dec, "2026-12-15")).toBe(VN);
    expect(await dayCountry(dec, "2026-12-15")).toBe("Vietnam");
    expect(await dayZone(dec, "2026-12-16")).toBe(VN);      // nothing of its own: its town's
    expect(await dayCountry(dec, "2026-12-16")).toBe("Vietnam");
    expect(await dayZone(dec, "2027-01-07")).toBe(JP);
  });
  it("a day with a zone and no country, and the reverse, each fall to the town for what they lack", () => {
    const town = { timeZone: VN, country: "Vietnam" };
    expect(zoneOfDayRow({ timeZone: CA, country: null, city: town })).toBe(CA);
    expect(countryOfDayRow({ timeZone: CA, country: null, city: town })).toBe("Vietnam");
    expect(dayIsElsewhere({ timeZone: CA, country: null, city: town })).toBe(false);
    expect(zoneOfDayRow({ timeZone: null, country: "United States", city: town })).toBe(VN);
    expect(dayIsElsewhere({ timeZone: null, country: "United States", city: town })).toBe(true);
    expect(dayIsElsewhere({ country: " vietnam ", city: town })).toBe(false);
    expect(dayIsElsewhere({ country: "  ", city: town })).toBe(false);
    expect(dayIsElsewhere(null)).toBe(false);
  });
  it("Japan's trip: nothing on its days, so its clock and country are what they were", async () => {
    expect(await dayZone(japan, "2026-10-14")).toBe(JP);
    expect(await dayCountry(japan, "2026-10-14")).toBe("Japan");
    expect(await dayZone(`${TAG}-none`, "2026-10-14")).toBe(JP);
  });
});

describe("C2 today is the date where the day is lived (P1–P3)", () => {
  it("P1 8:00 AM Dec 14 in California: Dec 14", async () => {
    expect(await tripToday(dec, new Date("2026-12-14T16:00:00Z"))).toBe("2026-12-14");
  });
  it("P2 9:30 AM Dec 14 in California, 12:30 AM Dec 15 in Vietnam: still Dec 14", async () => {
    expect(await tripToday(dec, new Date("2026-12-14T17:30:00Z"))).toBe("2026-12-14");
  });
  it("P3 11:00 PM Dec 14 in California, in the air: still Dec 14; from California's midnight, Dec 15", async () => {
    expect(await tripToday(dec, new Date("2026-12-15T07:00:00Z"))).toBe("2026-12-14");
    expect(await tripToday(dec, new Date("2026-12-15T08:00:00Z"))).toBe("2026-12-15");
  });
  it("in Vietnam the date turns at Vietnam's midnight, in Japan at Japan's", async () => {
    expect(await tripToday(dec, new Date("2026-12-15T16:59:00Z"))).toBe("2026-12-15");
    expect(await tripToday(dec, new Date("2026-12-15T17:00:00Z"))).toBe("2026-12-16");
    expect(await tripToday(dec, new Date("2027-01-07T15:30:00Z"))).toBe("2027-01-08");   // 12:30 AM Jan 8 in Japan, 10:30 PM Jan 7 in Vietnam
  });
  it("the evening before the trip, at home: California's date, not Vietnam's tomorrow", async () => {
    expect(await tripToday(dec, new Date("2026-12-14T04:00:00Z"))).toBe("2026-12-13");   // 8 PM Dec 13 in California
  });
  it("after the last day: the last day's clock", async () => {
    expect(await tripToday(dec, new Date("2027-01-08T15:30:00Z"))).toBe("2027-01-09");   // 12:30 AM Jan 9 in Japan
  });
  it("Japan's trip: Japan's date at every hour, before, during and after, as the old rule gave it", async () => {
    const old = (now: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: JP, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
    for (let h = 0; h < 24 * 6; h += 1) {
      const now = new Date(Date.parse("2026-10-11T00:00:00Z") + h * 3600_000);
      expect(await tripToday(japan, now), now.toISOString()).toBe(old(now));
    }
  });
  it("the phone's rule gives the same day and clock as the server's", () => {
    const days = [
      { date: "2026-12-14T00:00:00.000Z", timeZone: CA, country: "United States", city: { timeZone: VN, country: "Vietnam" } },
      { date: "2026-12-15T00:00:00.000Z", city: { timeZone: VN, country: "Vietnam" } },
      { date: "2027-01-08T00:00:00.000Z", city: { timeZone: JP, country: "Japan" } },
    ];
    const rows = days.map((d) => ({ ...d, date: new Date(d.date) }));
    for (const iso of ["2026-12-14T04:00:00Z", "2026-12-14T17:30:00Z", "2026-12-15T07:00:00Z", "2026-12-15T08:00:00Z", "2026-12-20T12:00:00Z", "2027-01-08T15:30:00Z"]) {
      expect(phone.livedDay(days, VN, new Date(iso)), iso).toEqual(livedDay(rows, VN, new Date(iso)));
    }
    expect(phone.livedDay(days, VN, new Date("2026-12-14T17:30:00Z"))).toEqual({ date: "2026-12-14", zone: CA });
    expect(phone.zoneOfDay(days, "2026-12-14", VN)).toBe(CA);
    expect(phone.countryOfDay(days, "2026-12-14")).toBe("United States");
    expect(phone.dayIsElsewhere(days, "2026-12-14")).toBe(true);
    expect(phone.zoneOfDay(days, "2026-12-15", VN)).toBe(VN);
    expect(phone.countryOfDay(days, "2026-12-15")).toBe("Vietnam");
    expect(phone.dayIsElsewhere(days, "2026-12-15")).toBe(false);
    // Japan's days say nothing: the trip's clock, as before
    expect(phone.livedDay([{ date: "2026-10-14T00:00:00.000Z", city: { country: "Japan" } }], JP, new Date("2026-10-13T16:00:00Z"))).toEqual({ date: "2026-10-14", zone: JP });
    expect(phone.zoneOfDay([{ date: "2026-10-14T00:00:00.000Z", city: { country: "Japan" } }], "2026-10-14", JP)).toBe(JP);
  });
});

describe("C3 a day lived outside its town's country has none of the town's (A5)", () => {
  it("Dec 14 has no forecast: the town's weather is not asked for", async () => {
    fetched.length = 0;
    const w = await dayWeather(dec, `${TAG}-Ken`, "2026-12-14", "2026-12-14", new Date("2026-12-14T16:00:00Z"));
    expect(w).toBeNull();
    expect(fetched.filter((u) => u.includes("open-meteo"))).toEqual([]);
  });
  it("Dec 15 keeps its town's forecast, asked on Vietnam's clock", async () => {
    fetched.length = 0;
    const w = await dayWeather(dec, `${TAG}-Ken`, "2026-12-15", "2026-12-15", new Date("2026-12-15T10:00:00Z"));
    expect(w).not.toBeNull();
    const urls = fetched.filter((u) => u.includes("open-meteo"));
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) expect(u).toContain("timezone=Asia%2FHo_Chi_Minh");
  });
  it("the receipt reader is told the day's own country, with no town and no money of the town's", () => {
    const town = { name: "Town A", country: "Vietnam" };
    expect(receiptDayLine({ date: at0("2026-12-14"), country: "United States", city: town }).line).toBe("2026-12-14 United States");
    expect(receiptDayLine({ date: at0("2026-12-15"), country: "Vietnam", city: town }).line).toBe("2026-12-15 Town A, Vietnam (dong)");
    expect(receiptDayLine({ date: at0("2026-12-16"), city: town }).line).toBe("2026-12-16 Town A, Vietnam (dong)");
    expect(receiptDayLine({ date: at0("2026-10-14"), city: { name: "Town C", country: "Japan" } }).line).toBe("2026-10-14 Town C, Japan (yen)");
  });
});

describe("C4 the evening question's hour is on the clock of the day being lived (P8)", () => {
  // (only this test's person: the copy of production holds real trips, whose people are never counted here)
  const ask = async (iso: string) => {
    pushed.length = 0;
    await nudgeNow(new Date(iso));
    return pushed.filter((p) => p.to === ken).map((p) => p.url);
  };
  beforeAll(async () => {
    // (the question goes to a phone that allowed notices, on a trip with a current plan)
    await prisma.pushSubscription.create({ data: { travelerId: ken, endpoint: `https://push.example/${TAG}`, p256dh: "p".repeat(24), auth: "a".repeat(12) } });
    await prisma.guideSnapshot.create({ data: { tripId: dec, sourceName: "Plan", sourceKind: "wander_plan", contentHash: TAG, status: "current", tabs: [], importedBy: "test" } });
  });
  it("the day being lived on a Japan day is on Japan's clock, though the trip's is Vietnam's", () => {
    const rows = [{ date: at0("2027-01-07"), city: { timeZone: JP, country: "Japan" } }];
    expect(livedDay(rows, VN, new Date("2027-01-07T12:05:00Z"))).toEqual({ date: "2027-01-07", zone: JP });   // 9:05 PM Japan
    expect(livedDay(rows, VN, new Date("2027-01-07T14:05:00Z"))).toEqual({ date: "2027-01-07", zone: JP });   // 11:05 PM Japan
  });
  it("Jan 6, 11:05 PM in Japan (9:05 PM in Vietnam): not asked, the window closed at 11", async () => {
    expect(await ask("2027-01-06T14:05:00Z")).toEqual([]);
  });
  it("Jan 6, 8:55 PM in Japan: not yet", async () => {
    expect(await ask("2027-01-06T11:55:00Z")).toEqual([]);
  });
  it("Jan 7, 9:05 PM in Japan (7:05 PM in Vietnam): asked, opening Notes for Jan 7", async () => {
    expect(await ask("2027-01-07T12:05:00Z")).toEqual(["/notes?from=evening&day=2027-01-07"]);
  });
  it("asked once: five minutes later, nothing more", async () => {
    expect(await ask("2027-01-07T12:10:00Z")).toEqual([]);
  });
  it("a Vietnam day keeps Vietnam's 9 PM: Dec 15 at 9:10 PM there", async () => {
    expect(await ask("2026-12-15T13:55:00Z")).toEqual([]);   // 8:55 PM in Vietnam
    expect(await ask("2026-12-15T14:10:00Z")).toEqual(["/notes?from=evening&day=2026-12-15"]);
  });
  it("the day lived at home is never asked: not at Vietnam's 9 PM, not at California's", async () => {
    expect(await ask("2026-12-14T14:05:00Z")).toEqual([]);   // 9:05 PM Dec 14 in Vietnam, 6:05 AM in California
    expect(await ask("2026-12-15T05:05:00Z")).toEqual([]);   // 9:05 PM Dec 14 in California: at home, or in the air
  });
});

describe("C5 the phone on the day lived at home", () => {
  const flight = (date: string, time: string, timeZone: string, title: string) => ({ id: title, kind: "flight", date, time, timeZone, forWhom: "Ken & Larisa", title, source: "Plan" }) as any;
  const flights = [flight("2026-12-14", "11:45", CA, "Flight to Seoul"), flight("2026-12-15", "18:45", "Asia/Seoul", "Flight to Town A")];
  it("Dec 14 is the day Ken flies, on its own clock: he is not 'still at home' with the Seoul flight as his flight out", async () => {
    const { homeOnJapanDate } = await import("../../frontend/src/lib/guideDisplay.ts");
    expect(homeOnJapanDate(flights, "Ken", "2026-12-14", CA, true)).toBeNull();
    expect(homeOnJapanDate(flights, "Ken", "2026-12-13", CA, true)?.title).toBe("Flight to Seoul");
    // (asked on the trip's clock, as every other day's page asks: the same answers)
    expect(homeOnJapanDate(flights, "Ken", "2026-12-14", VN, true)).toBeNull();
    expect(homeOnJapanDate(flights, "Ken", "2026-12-13", VN, true)?.title).toBe("Flight to Seoul");
  });
  it("a Guide trip keeps its rule: a flight on the trip's own clock is not the flight from home", async () => {
    const { homeOnJapanDate } = await import("../../frontend/src/lib/guideDisplay.ts");
    const j = [flight("2026-10-13", "12:00", CA, "Flight to Tokyo"), flight("2026-10-29", "17:00", JP, "Flight home")];
    expect(homeOnJapanDate(j, "Ken", "2026-10-13", JP, false)?.title).toBe("Flight to Tokyo");   // noon Oct 13 in California is Oct 14 in Japan
    expect(homeOnJapanDate(j, "Ken", "2026-10-14", JP, false)).toBeNull();
    expect(homeOnJapanDate([j[1]], "Ken", "2026-10-13", JP, false)).toBeNull();
  });
  it("the phone knows the day is lived away from its town, and says its country as a person would", () => {
    const days = [
      { date: "2026-12-14T00:00:00.000Z", timeZone: CA, country: "United States", city: { timeZone: VN, country: "Vietnam" } },
      { date: "2026-12-15T00:00:00.000Z", timeZone: VN, country: "Vietnam", city: { timeZone: VN, country: "Vietnam" } },
      { date: "2026-12-16T00:00:00.000Z", city: { timeZone: VN, country: "Vietnam" } },
    ];
    expect(phone.dayIsElsewhere(days, "2026-12-14")).toBe(true);
    expect(phone.dayIsElsewhere(days, "2026-12-15")).toBe(false);
    expect(phone.dayIsElsewhere(days, "2026-12-16")).toBe(false);
    expect(phone.countryOfDay(days, "2026-12-14")).toBe("United States");
    expect(phone.theCountry("United States")).toBe("the United States");
    expect(phone.theCountry("Vietnam")).toBe("Vietnam");
    expect(phone.theCountry("Japan")).toBe("Japan");
  });
});

describe("C6 a change of planes on the way in: which landing the day is about (P4, P5)", () => {
  const line = (title: string, time: string, timeZone: string, detail = "") => ({ id: title, kind: "flight", date: "2026-12-15", time, timeZone, forWhom: "Ken & Larisa", title, detail, source: "Plan" }) as any;
  const land = line("Land at Seoul Incheon (ICN) · XX 1", "17:40", "Asia/Seoul");
  const on = line("XX 2 · Seoul Incheon (ICN) → Town A Airport (TAA), Terminal 2", "18:45", "Asia/Seoul", "XX 2\nLands at Town A Airport (TAA) Tue, Dec 15, 9:45 PM Vietnam time\n1 h 5 min between flights in Seoul.");
  const items = [land, on];
  it("at the gate in Seoul (5:50 PM there): the next flight has not left; it goes to Town A, landing 9:45 PM Vietnam time", async () => {
    const { finalArrival } = await import("../../frontend/src/lib/guideDisplay.ts");
    const f = finalArrival(land, items, "Ken", VN, new Date("2026-12-15T08:50:00Z"))!;
    expect(f.left).toBe(false);
    expect(f.airport).toBe("Town A Airport (TAA)");
    expect(f.sameDay).toBe(true);
    expect(f.lands?.at.toISOString()).toBe("2026-12-15T14:45:00.000Z");
    expect(f.lands?.zone).toBe(VN);
  });
  it("8:00 PM in Vietnam, in the air: the next flight has left, and its landing is still ahead", async () => {
    const { finalArrival } = await import("../../frontend/src/lib/guideDisplay.ts");
    const now = new Date("2026-12-15T13:00:00Z");
    const f = finalArrival(land, items, "Ken", VN, now)!;
    expect(f.left).toBe(true);
    expect(now.getTime()).toBeLessThan(f.lands!.at.getTime());
  });
  it("someone it isn't for, and a landing with no flight on from it: no change of planes", async () => {
    const { finalArrival } = await import("../../frontend/src/lib/guideDisplay.ts");
    expect(finalArrival(land, items, "Andy", VN)).toBeNull();
    expect(finalArrival(land, [land], "Ken", VN)).toBeNull();
    // (a Guide trip's landing: a flight home days later is not a change of planes)
    const j = { ...land, date: "2026-10-14", timeZone: JP, title: "Land at Tokyo Narita (NRT) · XX 9" };
    const home = { ...on, date: "2026-10-29", timeZone: JP, title: "XX 8 · Tokyo Narita (NRT) → Home City (HHH)" };
    expect(finalArrival(j, [j, home], "Ken", JP)).toBeNull();
  });
  it("a next flight that lands on a later date has its own landing line there: no landing time from this one", async () => {
    const { finalArrival } = await import("../../frontend/src/lib/guideDisplay.ts");
    const next = { ...land, id: "next", date: "2026-12-16", time: "05:40", timeZone: VN, title: "Land at Town A Airport (TAA) · XX 2" };
    const f = finalArrival(land, [...items, next], "Ken", VN, new Date("2026-12-15T13:00:00Z"))!;
    expect(f.sameDay).toBe(false);
    expect(f.lands).toBeNull();
  });
  it("a phone on the clock just named has no 'your time' to add; a phone anywhere else does", async () => {
    const { phoneOnClock } = await import("../../frontend/src/lib/guideDisplay.ts");
    const was = process.env.TZ;
    const at = new Date("2026-12-15T08:40:00Z");
    try {
      process.env.TZ = "Asia/Seoul";
      expect(phoneOnClock("Asia/Seoul", at)).toBe(true);
      expect(phoneOnClock(JP, at)).toBe(true);    // the same hours from UTC: the same time on the phone
      expect(phoneOnClock(VN, at)).toBe(false);
      process.env.TZ = CA;
      expect(phoneOnClock("Asia/Seoul", at)).toBe(false);
    } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
  });
});

describe("C7 a day that crosses a border opens on the country left that morning, until 6 PM (A6; P6, P7)", () => {
  // Town D (Vietnam) is left on Dec 30, the day Town E (Cambodia) is reached. Town E is left on Jan 1 and Town F (Japan)
  // reached on Jan 2, after a night in the air: no day is lived in both, so Jan 2 is no crossing.
  const iso = (d: string) => `${d}T00:00:00.000Z`;
  const cities = [
    { name: "Town C", country: "Vietnam", arrivalDate: iso("2026-12-26"), departureDate: iso("2026-12-28"), sequenceOrder: 0 },
    { name: "Town D", country: "Vietnam", arrivalDate: iso("2026-12-28"), departureDate: iso("2026-12-30"), sequenceOrder: 1 },
    { name: "Town E", country: "Cambodia", arrivalDate: iso("2026-12-30"), departureDate: iso("2027-01-01"), sequenceOrder: 2 },
    { name: "Town F", country: "Japan", arrivalDate: iso("2027-01-02"), departureDate: iso("2027-01-08"), sequenceOrder: 3 },
  ];
  const END = "2027-01-08";
  const everyDay = () => { const out: string[] = []; for (let t = Date.parse(iso("2026-12-20")); t <= Date.parse(iso("2027-01-10")); t += 86400_000) out.push(new Date(t).toISOString().slice(0, 10)); return out; };
  let tripC = "";

  beforeAll(async () => {
    const t = await prisma.trip.create({ data: { name: `${TAG} Trip C`, status: "active", startDate: at0("2026-12-26"), endDate: at0("2027-01-08"), timeZone: VN } });
    tripC = t.id; ids.trips.push(t.id);
    const made: Record<string, string> = {};
    for (const c of cities) made[c.name] = (await prisma.city.create({ data: { tripId: t.id, name: c.name, country: c.country, sequenceOrder: c.sequenceOrder, arrivalDate: new Date(c.arrivalDate), departureDate: new Date(c.departureDate) } })).id;
    for (const [d, town] of [["2026-12-29", "Town D"], ["2026-12-30", "Town E"], ["2026-12-31", "Town E"], ["2027-01-02", "Town F"]]) await prisma.day.create({ data: { tripId: t.id, cityId: made[town], date: at0(d) } });
  });

  it("the phone finds the crossing from the towns' own dates, in any order they arrive", async () => {
    const { crossingFrom } = await import("../../frontend/src/lib/phraseCountries.ts");
    for (const list of [cities, [...cities].reverse()]) {
      const x = crossingFrom(list, "2026-12-30");
      expect([x?.from.name, x?.to.name]).toEqual(["Town D", "Town E"]);
      // (the same country, a night in the air between two countries, an ordinary day: none)
      for (const d of ["2026-12-28", "2026-12-29", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]) expect(crossingFrom(list, d), d).toBeNull();
    }
    // (a town with no country is never guessed)
    expect(crossingFrom(cities.map((c) => (c.name === "Town D" ? { ...c, country: null } : c)), "2026-12-30")).toBeNull();
    expect(crossingFrom([], "2026-12-30")).toBeNull();
  });

  it("phrases: Dec 30 at 8 AM Vietnamese, from 6 PM Khmer; Jan 1 at 8 PM still Khmer; Jan 2 at 6 AM Japanese", async () => {
    const { openingCountry } = await import("../../frontend/src/lib/phraseCountries.ts");
    expect(openingCountry(cities, "2026-12-30", END, 8)).toBe("vietnam");
    expect(openingCountry(cities, "2026-12-30", END, 17)).toBe("vietnam");
    expect(openingCountry(cities, "2026-12-30", END, 18)).toBe("cambodia");
    expect(openingCountry(cities, "2026-12-30", END, 19)).toBe("cambodia");
    expect(openingCountry(cities, "2027-01-01", END, 20)).toBe("cambodia");
    expect(openingCountry(cities, "2027-01-02", END, 6)).toBe("japan");
    expect(openingCountry(cities, "2026-12-28", END, 8)).toBe("vietnam");
    // (asked with no hour: the old answer)
    expect(openingCountry(cities, "2026-12-30", END)).toBe("cambodia");
    // (on every day but the crossing, the hour changes nothing)
    for (const d of everyDay().filter((x) => x !== "2026-12-30")) for (const h of [0, 8, 17, 18, 23]) expect(openingCountry(cities, d, END, h), `${d} ${h}`).toBe(openingCountry(cities, d, END));
  });

  it("money: Dec 30 at 8 AM dong, from 6 PM Cambodia's; Jan 2 at 6 AM yen", async () => {
    const { openingMoney } = await import("../../frontend/src/lib/convertPad.ts");
    expect(openingMoney(cities, "2026-12-30", END, 8)).toBe("VND");
    expect(openingMoney(cities, "2026-12-30", END, 17)).toBe("VND");
    expect(openingMoney(cities, "2026-12-30", END, 18)).toBe("KHR");
    expect(openingMoney(cities, "2027-01-01", END, 20)).toBe("KHR");
    expect(openingMoney(cities, "2027-01-02", END, 6)).toBe("JPY");
    expect(openingMoney(cities, "2026-12-30", END)).toBe("KHR");
    for (const d of everyDay().filter((x) => x !== "2026-12-30")) for (const h of [0, 8, 17, 18, 23]) expect(openingMoney(cities, d, END, h), `${d} ${h}`).toBe(openingMoney(cities, d, END));
  });

  it("a trip in one country, and a trip with no dates on its towns: the hour changes nothing", async () => {
    const { openingCountry } = await import("../../frontend/src/lib/phraseCountries.ts");
    const { openingMoney } = await import("../../frontend/src/lib/convertPad.ts");
    const japan = [{ name: "Tokyo", country: "Japan", arrivalDate: iso("2026-10-13"), departureDate: iso("2026-10-18"), sequenceOrder: 0 }, { name: "Kyoto", country: "Japan", arrivalDate: iso("2026-10-18"), departureDate: iso("2026-10-22"), sequenceOrder: 1 }];
    const bare = [{ name: "Town A", country: "Vietnam", sequenceOrder: 0 }, { name: "Town B", country: "Cambodia", sequenceOrder: 1 }];
    for (const [list, day] of [[japan, "2026-10-18"], [bare, "2026-12-30"]] as const) for (const h of [8, 19]) {
      expect(openingCountry(list, day, null, h)).toBe(openingCountry(list, day, null));
      expect(openingMoney(list, day, null, h)).toBe(openingMoney(list, day, null));
    }
  });

  it("the server finds the same crossing, for Budget", async () => {
    const { morningCountry } = await import("../src/services/dayCountry.js");
    const rows = cities.map((c) => ({ country: c.country as string | null, arrivalDate: new Date(c.arrivalDate) as Date | null, departureDate: new Date(c.departureDate) as Date | null, sequenceOrder: c.sequenceOrder }));
    for (const list of [rows, [...rows].reverse()]) {
      expect(morningCountry(list, "2026-12-30")).toBe("Vietnam");
      for (const d of ["2026-12-28", "2026-12-29", "2026-12-31", "2027-01-01", "2027-01-02"]) expect(morningCountry(list, d), d).toBeNull();
    }
    expect(morningCountry(rows.map((r) => ({ ...r, arrivalDate: null, departureDate: null })), "2026-12-30")).toBeNull();
    expect(morningCountry([], "2026-12-30")).toBeNull();
  });

  it("Budget's days: only the crossing day carries the morning's money", async () => {
    const { familyLedger } = await import("../src/services/familyExpenses.js");
    const roster = { families: [1], label: { 1: "The Pats" }, people: [{ name: "Pat", family: 1, abroadFrom: "2026-12-26", abroadTo: "2027-01-08" }] } as any;
    const ledger = await familyLedger(tripC, roster);
    expect(ledger.days).toEqual([
      { date: "2026-12-29", money: "VND" },
      { date: "2026-12-30", money: "KHR", morning: "VND" },
      { date: "2026-12-31", money: "KHR" },
      { date: "2027-01-02", money: "JPY" },
    ]);
    // (the first trip of this file has no dates on its towns: no day of it carries one)
    expect((await familyLedger(dec, roster)).days.some((d: any) => "morning" in d)).toBe(false);
  });

  it("Budget on the phone: the crossing day opens on the morning's money, until 6 PM of that day itself", async () => {
    const { moneyOnDay } = await import("../../frontend/src/lib/convertPad.ts");
    const days = [{ date: "2026-12-29", money: "VND" as const }, { date: "2026-12-30", money: "KHR" as const, morning: "VND" as const }, { date: "2026-12-31", money: "KHR" as const }, { date: "2027-01-05", money: null }];
    expect(moneyOnDay(days, "2026-12-30", "2026-12-30", 9)).toBe("VND");
    expect(moneyOnDay(days, "2026-12-30", "2026-12-30", 17)).toBe("VND");
    expect(moneyOnDay(days, "2026-12-30", "2026-12-30", 18)).toBe("KHR");
    // (a payment of Dec 30 written the next day: most of that day was lived in the country left)
    expect(moneyOnDay(days, "2026-12-30", "2026-12-31", 20)).toBe("VND");
    expect(moneyOnDay(days, "2026-12-29", "2026-12-29", 9)).toBe("VND");
    expect(moneyOnDay(days, "2026-12-31", "2026-12-31", 9)).toBe("KHR");
    expect(moneyOnDay(days, "2027-01-05", "2027-01-05", 9)).toBeNull();
    expect(moneyOnDay(days, "2027-02-01", "2026-12-30", 9)).toBeNull();
  });
});
