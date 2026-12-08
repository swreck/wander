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
  it("the phone shows the countries in place of the count, in words", async () => {
    const { readFileSync } = await import("fs");
    const page = readFileSync(new URL("../../frontend/src/pages/JoinPage.tsx", import.meta.url), "utf8");
    expect(page).toMatch(/tripInfo\.countries && tripInfo\.countries\.length > 0 \? \(/);
    expect(page).toMatch(/tripInfo\.countries\.length <= 2 \? tripInfo\.countries\.join\(" and "\) : `\$\{tripInfo\.countries\.slice\(0, -1\)\.join\(", "\)\} and \$\{tripInfo\.countries\[tripInfo\.countries\.length - 1\]\}`/);
  });
});
