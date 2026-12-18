/**
 * Batch 157 (Dec 8 2026): the invitation's first page names the countries of the person it was made for. On a trip built
 * from a plan it read "7 cities · 8 ideas saved so far": the count took in cities the person never reaches, and nothing
 * said what an idea is. Synthetic people and towns; the rule for a person's city is services/eggs `cityFor`.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-invite-countries";
const { app } = await import("../src/index.js");
const { personCountries } = await import("../src/services/cityFor.js");
const prisma = new PrismaClient();

const TAG = `ic-${Date.now()}`;
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);
const trips: string[] = [];
let plan = "", sheet = "";
const link = (who: string) => `${TAG}-${who}`;

async function build(name: string, isPlan: boolean) {
  const t = await prisma.trip.create({ data: { name: `${TAG} ${name}`, status: "archived", startDate: at0("2031-12-19"), endDate: at0("2032-01-04"), timeZone: "Asia/Ho_Chi_Minh" } });
  trips.push(t.id);
  const towns: Record<string, string> = {};
  for (const [i, [town, country]] of [["Icsouth", "Vietnam"], ["Icnorth", "Vietnam"], ["Ictemple", "Cambodia"], ["Icsnow", "Japan"]].entries())
    towns[town] = (await prisma.city.create({ data: { tripId: t.id, name: town, country, sequenceOrder: i } })).id;
  // Dec 19–21 the south (two people only), Dec 22–28 the north, Dec 29–Jan 1 the temples, Jan 2–4 the snow
  for (let d = at0("2031-12-19").getTime(); d <= at0("2032-01-04").getTime(); d += 86400000) {
    const day = new Date(d).toISOString().slice(0, 10);
    const town = day <= "2031-12-21" ? "Icsouth" : day <= "2031-12-28" ? "Icnorth" : day <= "2032-01-01" ? "Ictemple" : "Icsnow";
    await prisma.day.create({ data: { tripId: t.id, cityId: towns[town], date: at0(day) } });
  }
  const stay = (town: string, forWhom: string, from: string, to: string) =>
    prisma.accommodation.create({ data: { tripId: t.id, cityId: towns[town], name: `${town} hotel`, forWhom, checkInDate: at0(from), checkOutDate: at0(to) } });
  await stay("Icsouth", "Icken & Iclara", "2031-12-19", "2031-12-22");
  await stay("Icnorth", "Icmira & Ickai", "2031-12-20", "2031-12-22");
  await stay("Icnorth", "Everyone", "2031-12-22", "2031-12-29");
  await stay("Ictemple", "Everyone", "2031-12-29", "2032-01-02");
  await stay("Icsnow", "Icken & Iclara", "2032-01-02", "2032-01-04");
  const people: [string, number, string, string][] = [
    ["Icken", 1, "2031-12-19", "2032-01-04"], ["Iclara", 1, "2031-12-19", "2032-01-04"],
    ["Icmira", 2, "2031-12-20", "2032-01-01"], ["Ickai", 2, "2031-12-20", "2032-01-01"],
    ["Iczed", 3, "2031-12-29", "2032-01-01"],
  ];
  for (const [i, [who, family, abroadFrom, abroadTo]] of people.entries())
    await prisma.tripPerson.create({ data: { tripId: t.id, name: who, family, familyLabel: `Family ${family}`, abroadFrom, abroadTo, sortOrder: i } });
  for (const who of ["Icken", "Icmira", "Iczed", "Icstranger"])
    await prisma.tripInvite.create({ data: { tripId: t.id, expectedName: who, inviteToken: `${link(who)}-${isPlan ? "plan" : "sheet"}` } });
  if (isPlan) await prisma.guideSnapshot.create({ data: { tripId: t.id, sourceName: "Plan", sourceKind: "wander_plan", contentHash: `${TAG}-${name}`, status: "current", tabs: [], importedBy: "test" } });
  return t.id;
}

beforeAll(async () => {
  plan = await build("Plan Trip", true);
  sheet = await build("Sheet Trip", false);
});

afterAll(async () => {
  for (const id of trips) await prisma.trip.delete({ where: { id } }).catch(() => {});
  await prisma.$disconnect();
});

describe("a person's own countries, in the order they reach them", () => {
  it("the two who go everywhere: all three", async () => {
    expect(await personCountries(plan, "Icken")).toEqual(["Vietnam", "Cambodia", "Japan"]);
  });
  it("someone who flies home from the temples: no Japan", async () => {
    expect(await personCountries(plan, "Icmira")).toEqual(["Vietnam", "Cambodia"]);
  });
  it("someone who joins at the temples: only that country", async () => {
    expect(await personCountries(plan, "Iczed")).toEqual(["Cambodia"]);
  });
  it("a name the list doesn't have, and a trip that doesn't exist: none", async () => {
    expect(await personCountries(plan, "Icstranger")).toEqual([]);
    expect(await personCountries("no-such-trip", "Icken")).toEqual([]);
  });
});

describe("the link's first page", () => {
  const page = (who: string, kind: "plan" | "sheet") => request(app).get(`/api/auth/join/${link(who)}-${kind}`);
  it("a trip built from a plan names their countries", async () => {
    const mira = await page("Icmira", "plan");
    expect(mira.status).toBe(200);
    expect(mira.body.plan).toBe(true);
    expect(mira.body.countries).toEqual(["Vietnam", "Cambodia"]);
    // (her own days come with them: the page shows these alone under her countries)
    expect(mira.body.myDateRange).toBe("December 20 – January 1, 2032");
    const ken = await page("Icken", "plan");
    expect(ken.body.myDateRange).toBeNull();
    expect(ken.body.dateRange).toBe("December 19 – January 4, 2032");
    expect((await page("Icken", "plan")).body.countries).toEqual(["Vietnam", "Cambodia", "Japan"]);
    expect((await page("Iczed", "plan")).body.countries).toEqual(["Cambodia"]);
  });
  it("a name the list doesn't have: no countries, and the page keeps its old line", async () => {
    const r = await page("Icstranger", "plan");
    expect(r.status).toBe(200);
    expect(r.body.countries).toEqual([]);
    expect(r.body.cityCount).toBe(4);
  });
  it("her Guide's trip: no countries; the count of cities as before", async () => {
    const r = await page("Icmira", "sheet");
    expect(r.status).toBe(200);
    expect(r.body.plan).toBe(false);
    expect(r.body.countries).toEqual([]);
    expect(r.body.cityCount).toBe(4);
  });
  it("the phone's title is their countries in words; the trip's name only when there are none (Batch 158)", async () => {
    const { readFileSync } = await import("fs");
    const page = readFileSync(new URL("../../frontend/src/pages/JoinPage.tsx", import.meta.url), "utf8");
    expect(page).toMatch(/const ownCountries = tripInfo\.countries && tripInfo\.countries\.length > 0 \? namesInWords\(tripInfo\.countries\) : "";/);
    expect(page).toMatch(/const ownTrip = ownCountries \|\| tripInfo\.tripName;/);
    // the title, and the line a person reads when the link is already theirs
    // (Batch 220: a link to follow from home is titled with the people followed; every other link as before)
    expect(page).toMatch(/<h1[^>]*data-invite-title>\s*\{theirs \|\| ownTrip\}\s*<\/h1>/);
    expect(page).toMatch(/const theirs = tripInfo\.following\?\.length \? /);
    expect(page).toMatch(/This opens <span data-invite-title>\{theirs \|\| ownTrip\}<\/span>/);
    // each fact once: with the countries in the title, no line under the dates repeats them or counts every city
    // (Batch 220: a link to follow from home has the followed people in its title, so there alone the countries are a line)
    expect(page.match(/data-invite-countries/g)?.length).toBe(1);
    expect(page).toMatch(/\{theirs && ownCountries && <p data-invite-countries>\{ownCountries\}<\/p>\}/);
    expect(page).toMatch(/\{!ownCountries && \(tripInfo\.cityCount \?\? 0\) > 0 && \(/);
    // under their own countries, their own days alone; the whole trip's dates stay with the trip's name
    expect(page).toMatch(/const ownDates = ownCountries && tripInfo\.myDateRange \? tripInfo\.myDateRange : null;/);
    expect(page).toMatch(/\{ownDates \? <p data-invite-dates>\{ownDates\}<\/p> : \(/);
    expect(page).toMatch(/\(\$\{ownDates \|\| tripInfo\.dateRange\}\)/);
  });
});

describe("the message that carries a link names the same countries (Batch 158)", () => {
  let planner = "";
  beforeAll(async () => {
    const { signToken } = await import("../src/middleware/auth.js");
    const t = await prisma.traveler.create({ data: { displayName: `${TAG} planner` } });
    for (const tripId of [plan, sheet]) await prisma.tripMember.create({ data: { tripId, travelerId: t.id, role: "planner" } });
    planner = signToken({ code: `${TAG} planner`, displayName: `${TAG} planner`, travelerId: t.id });
  });
  afterAll(async () => {
    await prisma.tripMember.deleteMany({ where: { traveler: { displayName: { startsWith: TAG } } } }).catch(() => {});
    await prisma.traveler.deleteMany({ where: { displayName: { startsWith: TAG } } }).catch(() => {});
    await prisma.traveler.deleteMany({ where: { displayName: { in: ["Icmira", "Iczed", "Icstranger"] } } }).catch(() => {});
  });
  const add = (tripId: string, name: string) => request(app).post(`/api/people/${tripId}/add`).set("Authorization", `Bearer ${planner}`).send({ name });
  it("adding someone on a trip built from a plan: their countries come back with the link", async () => {
    const mira = await add(plan, "Icmira");
    expect(mira.status).toBe(201);
    expect(mira.body.countries).toEqual(["Vietnam", "Cambodia"]);
    expect((await add(plan, "Iczed")).body.countries).toEqual(["Cambodia"]);
  });
  it("a name the plan doesn't list, and her Guide's trip: none, and the message keeps the trip's name", async () => {
    expect((await add(plan, "Icstranger")).body.countries).toEqual([]);
    const r = await add(sheet, "Icmira");
    expect(r.body.countries).toEqual([]);
    const sheetWords = (await import("fs")).readFileSync(new URL("../../frontend/src/components/InviteSheet.tsx", import.meta.url), "utf8");
    expect(sheetWords).toMatch(/here's your link to \$\{ownTrip \|\| tripName\} in Wander/);
  });
  it("a fresh link for someone already in Wander says their countries too", async () => {
    const t = await prisma.traveler.create({ data: { displayName: "Icmira" } }).catch(async () => (await prisma.traveler.findFirst({ where: { displayName: "Icmira" } }))!);
    const r = await request(app).post(`/api/people/${plan}/link`).set("Authorization", `Bearer ${planner}`).send({ travelerId: t.id });
    expect(r.status).toBe(200);
    expect(r.body.countries).toEqual(["Vietnam", "Cambodia"]);
  });
});
