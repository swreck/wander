/**
 * Batch 254 (Dec 26 2026): a real place on today. Written before the code, and run failing on b3a5334.
 *
 * The moment: Sunday Dec 27, Hué, lunch. Someone read about the salt coffee here and says "let's go at 3". Ken has
 * Wander; he types the name, finds the place, and it sits on today at 3:00 PM for everyone as a real place: its name,
 * its address, its hours that Sunday, how far it is from the hotel, a photo, directions that open that exact place.
 *
 * Each test starts from what a traveler types, taps or asks Scout. Google is faked (no network, nothing paid); the model
 * is never called. Invented trip, places and people; Ken and Larisa as the organizers.
 */
import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-b254-place";
// (a key the fake Google below answers to: nothing leaves this Mac)
process.env.GOOGLE_MAPS_API_KEY = "fake-key-b254";

// ── Google, faked. Every request is recorded; an address the fake doesn't know is refused, never sent. ──
const google = vi.hoisted(() => ({ calls: [] as string[], down: new Set<string>(), unknown: new Set<string>() }));
const ID = { salt: "ChIJb254SaltCoffee000001", uncle: "ChIJb254SaltCoffee000002", shut: "ChIJb254SaltCoffee000003", hanoi: "ChIJb254SaltCoffee000004", late: "ChIJb254SaltCoffee000005", sixth: "ChIJb254SaltCoffee000006", hoian: "ChIJb254HoiAnCoffee00007" };
const HUE = { lat: 16.4637, lng: 107.5909 };
const HOTEL = { lat: 16.47, lng: 107.6 };
const HOIAN = { lat: 15.8801, lng: 108.338 };
const every = (open: string, close: string) => [0, 1, 2, 3, 4, 5, 6].map((d) => ({ open: { day: d, time: open }, close: { day: d, time: close } }));
const PLACES: Record<string, any> = {
  [ID.salt]: { place_id: ID.salt, name: "Cà Phê Muối", formatted_address: "10 Nguyễn Lương Bằng, Phú Hội, Huế, Vietnam", geometry: { location: { lat: 16.4655, lng: 107.5912 } }, business_status: "OPERATIONAL", types: ["cafe", "food"], opening_hours: { periods: every("0700", "2200") } },
  [ID.uncle]: { place_id: ID.uncle, name: "Cà Phê Muối Chú Long", formatted_address: "3 Lê Lợi, Huế, Vietnam", geometry: { location: { lat: 16.46, lng: 107.58 } }, business_status: "OPERATIONAL", types: ["cafe"] },
  [ID.shut]: { place_id: ID.shut, name: "Cà Phê Muối Cũ", formatted_address: "9 Trần Hưng Đạo, Huế, Vietnam", geometry: { location: { lat: 16.468, lng: 107.587 } }, business_status: "CLOSED_PERMANENTLY", types: ["cafe"] },
  [ID.hanoi]: { place_id: ID.hanoi, name: "Cà Phê Muối Hà Nội", formatted_address: "1 Hàng Bạc, Hà Nội, Vietnam", geometry: { location: { lat: 21.034, lng: 105.852 } }, business_status: "OPERATIONAL", types: ["cafe"] },
  [ID.late]: { place_id: ID.late, name: "Salt Coffee Late", formatted_address: "22 Phạm Ngũ Lão, Huế, Vietnam", geometry: { location: { lat: 16.471, lng: 107.594 } }, business_status: "OPERATIONAL", types: ["cafe", "bar"],
    // (past midnight: Saturday 6 PM to Sunday 2 AM, Sunday 6 PM to Monday 2 AM)
    opening_hours: { periods: [{ open: { day: 6, time: "1800" }, close: { day: 0, time: "0200" } }, { open: { day: 0, time: "1800" }, close: { day: 1, time: "0200" } }] } },
  [ID.sixth]: { place_id: ID.sixth, name: "Muối Coffee Garden", formatted_address: "5 Đống Đa, Huế, Vietnam", geometry: { location: { lat: 16.466, lng: 107.6 } }, business_status: "OPERATIONAL", types: ["cafe"] },
  [ID.hoian]: { place_id: ID.hoian, name: "Hoi An Salt Coffee", formatted_address: "8 Trần Phú, Hội An, Vietnam", geometry: { location: { lat: 15.877, lng: 108.33 } }, business_status: "OPERATIONAL", types: ["cafe"], opening_hours: { periods: every("0800", "1800") } },
};
const SHARE_LINK = "https://maps.app.goo.gl/b254SaltLink";
const SHARE_TO = `https://www.google.com/maps/place/C%C3%A0+Ph%C3%AA+Mu%E1%BB%91i/@16.4655,107.5912,17z/data=!3m1!4b1!4m6!3m5!1s0x0:0x0!8m2!3d16.4655!4d107.5912`;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
function fakeGoogle(raw: string): Response {
  const u = new URL(raw);
  if (u.hostname === "maps.app.goo.gl") {
    if (u.pathname === "/b254SaltLink") return new Response(null, { status: 302, headers: { location: SHARE_TO } });
    if (u.pathname === "/b254Elsewhere") return new Response(null, { status: 302, headers: { location: "https://b254-elsewhere.example.com/landing" } });
    return new Response("not found", { status: 404 });
  }
  if (u.hostname !== "maps.googleapis.com") throw new TypeError(`b254 fake: refused ${u.hostname}`);
  if (u.searchParams.get("key") !== "fake-key-b254") return json({ status: "REQUEST_DENIED" });
  const at = (u.searchParams.get("location") || "").split(",").map(Number);
  if (u.pathname.endsWith("/textsearch/json")) {
    const q = u.searchParams.get("query") || "";
    if (/nowhere/i.test(q)) return json({ status: "ZERO_RESULTS", results: [] });
    if (/Chú Long/.test(q)) return json({ status: "OK", results: [PLACES[ID.uncle]] });
    // (a name and its street: the one place, as Scout asks once the person has said which)
    if (/Nguyễn Lương Bằng/.test(q)) return json({ status: "OK", results: [PLACES[ID.salt]].map(({ opening_hours, ...r }) => ({ ...r, opening_hours: { open_now: true } })) });
    // (Hội An's search: its own café first; Huế's: every Huế café and the two that must be left out)
    const list = at[0] && at[0] < 16.2 ? [PLACES[ID.hoian]] : [PLACES[ID.salt], PLACES[ID.shut], PLACES[ID.hanoi], PLACES[ID.uncle], PLACES[ID.late], PLACES[ID.sixth]];
    return json({ status: "OK", results: list.map(({ opening_hours, ...r }) => ({ ...r, opening_hours: opening_hours ? { open_now: true } : undefined })) });
  }
  if (u.pathname.endsWith("/details/json")) {
    const id = u.searchParams.get("place_id") || "";
    if (google.down.has(id)) throw new TypeError("fetch failed");
    if (google.unknown.has(id) || !PLACES[id]) return json({ status: "NOT_FOUND" });
    return json({ status: "OK", result: PLACES[id] });
  }
  if (u.pathname.endsWith("/findplacefromtext/json")) {
    // (the hotel's point: the Huế hotel has its own in the plan; Hội An's has none and Google finds none)
    return json({ status: "ZERO_RESULTS", candidates: [] });
  }
  return json({ status: "INVALID_REQUEST" });
}
const realFetch = globalThis.fetch;
vi.spyOn(globalThis, "fetch").mockImplementation(async (input: any, init?: any) => {
  const raw = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
  if (/^https?:\/\/(127\.0\.0\.1|localhost)/.test(raw)) return realFetch(input, init);
  google.calls.push(raw);
  return fakeGoogle(raw);
});

const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { executeTool, scoutTools } = await import("../src/routes/chat.js");
const { planTools, PLAN_BLOCK } = await import("../src/services/planTrip.js");
const dp: any = await import("../src/services/dayPlace.js").catch(() => ({}));
const prisma = new PrismaClient();

const TAG = `b254-${Date.now()}`;
const ids = { travelers: [] as string[], trips: [] as string[] };
const at0 = (s: string) => new Date(`${s}T00:00:00Z`);
const person = async (who: string) => {
  const t = await prisma.traveler.create({ data: { displayName: `${TAG}-${who}` } });
  ids.travelers.push(t.id);
  return { id: t.id, name: t.displayName, tok: signToken({ code: t.displayName, displayName: t.displayName, travelerId: t.id }) };
};
type Person = Awaited<ReturnType<typeof person>>;
const as = (p: Person) => ({ code: p.name, displayName: p.name, travelerId: p.id });
const auth = (p: Person) => ({ Authorization: `Bearer ${p.tok}` });
const SUN = "2026-12-27", MON = "2026-12-28";

let ken: Person, larisa: Person, mira: Person, outsider: Person;
let trip = "", other = "";

beforeAll(async () => {
  ken = await person("Ken"); larisa = await person("Larisa"); mira = await person("Mira"); outsider = await person("Outsider");
  const t = await prisma.trip.create({ data: { name: `${TAG} trip`, status: "active", startDate: at0("2026-12-26"), endDate: at0(MON), timeZone: "Asia/Ho_Chi_Minh" } });
  trip = t.id; ids.trips.push(t.id);
  for (const [i, p] of [ken, larisa, mira].entries()) await prisma.tripMember.create({ data: { tripId: trip, travelerId: p.id, role: i < 2 ? "planner" : "traveler", joinedAt: new Date(Date.now() - (10 - i) * 60_000) } });
  const hue = await prisma.city.create({ data: { tripId: trip, name: "Hué", country: "Vietnam", timeZone: "Asia/Ho_Chi_Minh", sequenceOrder: 0, planKey: "hue", latitude: HUE.lat, longitude: HUE.lng } });
  const hoian = await prisma.city.create({ data: { tripId: trip, name: "Hội An", country: "Vietnam", timeZone: "Asia/Ho_Chi_Minh", sequenceOrder: 1, planKey: "hoi-an", latitude: HOIAN.lat, longitude: HOIAN.lng } });
  await prisma.day.create({ data: { tripId: trip, cityId: hue.id, date: at0("2026-12-26") } });
  await prisma.day.create({ data: { tripId: trip, cityId: hue.id, date: at0(SUN) } });
  await prisma.day.create({ data: { tripId: trip, cityId: hoian.id, date: at0(MON) } });
  await prisma.accommodation.create({ data: { tripId: trip, cityId: hue.id, name: "Hue Stay Hotel", address: "1 Made Up Road, Huế", latitude: HOTEL.lat, longitude: HOTEL.lng, checkInDate: at0("2026-12-26"), checkOutDate: at0(MON), forWhom: "Everyone" } });
  await prisma.accommodation.create({ data: { tripId: trip, cityId: hoian.id, name: "Old Town Stay", checkInDate: at0(MON), checkOutDate: at0("2026-12-29"), forWhom: "Everyone" } });
  const snap = await prisma.guideSnapshot.create({ data: { tripId: trip, sourceName: "A plan", sourceKind: "wander_plan", contentHash: `${TAG}-plan`, status: "current", tabs: [] as any, importedBy: "test" } });
  await prisma.guideItem.create({ data: { tripId: trip, snapshotId: snap.id, date: at0(SUN), time: "14:30", kind: "tour", title: "Cooking class at Made Up Kitchen", forWhom: "Everyone", source: "Larisa's notes", sourceRef: "plan:day:2026-12-27:line:1", sortOrder: 0 } });
  const o = await prisma.trip.create({ data: { name: `${TAG} other trip`, status: "active", startDate: at0(SUN), endDate: at0(SUN) } });
  other = o.id; ids.trips.push(o.id);
  await prisma.tripMember.create({ data: { tripId: other, travelerId: ken.id, role: "planner" } });
  const oc = await prisma.city.create({ data: { tripId: other, name: "Elsewhere", sequenceOrder: 0 } });
  await prisma.day.create({ data: { tripId: other, cityId: oc.id, date: at0(SUN) } });
});

afterAll(async () => {
  vi.restoreAllMocks();
  await prisma.placePhoto.deleteMany({ where: { query: { in: Object.values(ID).map((x) => `place:${x}`) } } }).catch(() => {});
  await prisma.dayChoice.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.changeLog.deleteMany({ where: { tripId: { in: ids.trips } } }).catch(() => {});
  await prisma.accommodation.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.day.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.guideItem.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.guideSnapshot.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.city.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.tripMember.deleteMany({ where: { tripId: { in: ids.trips } } });
  await prisma.trip.deleteMany({ where: { id: { in: ids.trips } } });
  await prisma.traveler.deleteMany({ where: { id: { in: ids.travelers } } });
  await prisma.$disconnect();
});

const find = (p: Person, words: string, date = SUN, tripId = trip) =>
  request(app).get(`/api/day-choices/${tripId}/find`).query({ date, words }).set(auth(p));
const add = (p: Person, body: Record<string, unknown>, tripId = trip) => request(app).post(`/api/day-choices/${tripId}`).set(auth(p)).send(body);
const list = (p: Person, date = SUN) => request(app).get(`/api/day-choices/${trip}`).query({ date }).set(auth(p));
const noKeyIn = (x: unknown) => expect(JSON.stringify(x)).not.toMatch(/fake-key-b254|key=/);

describe("Ken types the coffee place's name and taps \"Find this place\" (Sunday, Hué)", () => {
  it("up to three matches, all near Hué: a closed-for-good café and one in Hanoi are left out", async () => {
    const r = await find(ken, "Cà Phê Muối");
    expect(r.status).toBe(200);
    expect(r.body.city).toBe("Hué");
    expect(r.body.matches.map((m: any) => m.placeId)).toEqual([ID.salt, ID.uncle, ID.late]);
    // (searched near that day's city)
    const search = google.calls.find((c) => c.includes("/textsearch/"))!;
    expect(new URL(search).searchParams.get("location")).toBe(`${HUE.lat},${HUE.lng}`);
    noKeyIn(r.body);
  });

  it("each match: its name, its address, that Sunday's hours in words, and how far it is from the hotel", async () => {
    const r = await find(ken, "Cà Phê Muối");
    const [salt, uncle, late] = r.body.matches;
    expect(salt).toMatchObject({ name: "Cà Phê Muối", address: "10 Nguyễn Lương Bằng, Phú Hội, Huế, Vietnam", hoursWords: "Open 7 AM to 10 PM on Sunday" });
    expect(salt.howFar).toMatch(/^About 1\.\d km from Hue Stay Hotel \(0\.\d miles\)$/);
    // (no hours known: nothing about hours, never "open")
    expect(uncle.hoursWords).toBeNull();
    // (open past midnight: Sunday's own hours)
    expect(late.hoursWords).toBe("Open 6 PM to 2 AM on Sunday");
  });

  it("a day in another city searches near that city; a hotel with no point gives no distance", async () => {
    google.calls.length = 0;
    const r = await find(ken, "salt coffee", MON);
    expect(r.status).toBe(200);
    expect(r.body.city).toBe("Hội An");
    expect(new URL(google.calls.find((c) => c.includes("/textsearch/"))!).searchParams.get("location")).toBe(`${HOIAN.lat},${HOIAN.lng}`);
    expect(r.body.matches).toHaveLength(1);
    expect(r.body.matches[0]).toMatchObject({ placeId: ID.hoian, hoursWords: "Open 8 AM to 6 PM on Monday", howFar: null });
  });

  it("a name Maps can't find: no matches, the city named for the phone's words", async () => {
    const r = await find(ken, "Nowhere Coffee Hut");
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ city: "Hué", matches: [] });
  });

  it("a Google Maps share link is read first: the one place it points at", async () => {
    google.calls.length = 0;
    const r = await find(ken, `Mira sent this ${SHARE_LINK}`);
    expect(r.status).toBe(200);
    expect(r.body.link).toBe(true);
    expect(r.body.matches.map((m: any) => m.placeId)).toEqual([ID.salt]);
    // (the link first, then the search by the name it gives, near the point it gives)
    const search = google.calls.findIndex((c) => c.includes("/textsearch/"));
    expect(google.calls.indexOf(SHARE_LINK)).toBeGreaterThanOrEqual(0);
    expect(google.calls.indexOf(SHARE_LINK)).toBeLessThan(search);
    expect(new URL(google.calls[search]).searchParams.get("query")).toBe("Cà Phê Muối");
    expect(new URL(google.calls[search]).searchParams.get("location")).toBe("16.4655,107.5912");
  });

  it("a google.com/maps link that names the place's id opens that place directly", async () => {
    const r = await find(ken, `https://www.google.com/maps/search/?api=1&query=Ca+Phe+Muoi&query_place_id=${ID.salt}`);
    expect(r.body.matches.map((m: any) => m.placeId)).toEqual([ID.salt]);
  });

  it("a link to any other host is never opened, and neither is a share link that leads elsewhere", async () => {
    google.calls.length = 0;
    const r1 = await find(ken, "https://b254-elsewhere.example.com/maps/place/x");
    expect(r1.status).toBe(200);
    expect(r1.body).toMatchObject({ link: true, linkFailed: true, matches: [] });
    const r2 = await find(ken, "https://maps.app.goo.gl/b254Elsewhere");
    expect(r2.body).toMatchObject({ link: true, linkFailed: true, matches: [] });
    expect(google.calls.filter((c) => c.includes("example.com"))).toEqual([]);
  });

  it("only the trip's own people may search; fewer than three letters is not a search", async () => {
    expect((await find(outsider, "Cà Phê Muối")).status).toBe(403);
    expect((await find(ken, "Cà")).status).toBe(400);
    expect((await find(ken, "Cà Phê Muối", "2027-03-01")).status).toBe(400);
  });
});

describe("Ken picks Cà Phê Muối and adds it at 3:00 PM", () => {
  let choiceId = "";
  it("the plan holds the place by Google's id; its name, address and point are Google's, never the phone's", async () => {
    const r = await add(ken, { date: SUN, time: "15:00", text: "", placeId: ID.salt,
      name: "A name the phone made up", address: "A street the phone made up", placeName: "Phone's", placeAddress: "Phone St", lat: 1, lng: 1 });
    expect(r.status).toBe(201);
    choiceId = r.body.id;
    // (no words of their own: the words are the place's name)
    expect(r.body.text).toBe("Cà Phê Muối");
    expect(r.body.place).toMatchObject({ placeId: ID.salt, name: "Cà Phê Muối", address: "10 Nguyễn Lương Bằng, Phú Hội, Huế, Vietnam", lat: 16.4655, lng: 107.5912 });
    const row = await prisma.dayChoice.findUniqueOrThrow({ where: { id: choiceId } }) as any;
    expect(row).toMatchObject({ placeIdGoogle: ID.salt, placeName: "Cà Phê Muối", placeAddress: "10 Nguyễn Lương Bằng, Phú Hội, Huế, Vietnam", placeLat: 16.4655, placeLng: 107.5912, travelerId: ken.id });
  });

  it("Larisa's day page: the list gives the place, its photo row, that Sunday's hours, and no warning at 3:00 PM", async () => {
    const r = await list(larisa);
    const c = r.body.find((x: any) => x.id === choiceId);
    expect(c).toMatchObject({ time: "15:00", text: "Cà Phê Muối", addedBy: ken.name, canTakeOff: false });
    expect(c.place).toMatchObject({ placeId: ID.salt, name: "Cà Phê Muối", hoursWords: "Open 7 AM to 10 PM on Sunday", closedWords: null });
    const photoRow = await prisma.placePhoto.findUniqueOrThrow({ where: { query: `place:${ID.salt}` } });
    expect(photoRow).toMatchObject({ placeId: ID.salt, verdict: "yes", name: "Cà Phê Muối" });
    expect(c.place.rowId).toBe(photoRow.id);
    expect(c.place.hit).toMatchObject({ id: photoRow.id });
    noKeyIn(r.body);
  });

  it("Ken may take it off; Larisa, who didn't add it and isn't the first member, may not", async () => {
    const mine = (await list(ken)).body.find((x: any) => x.id === choiceId);
    expect(mine.canTakeOff).toBe(true);
    expect((await request(app).delete(`/api/day-choices/${trip}/${choiceId}`).set(auth(larisa))).status).toBe(403);
  });

  it("the same place at the same time again is the same plan, never a second line", async () => {
    const r = await add(larisa, { date: SUN, time: "15:00", text: "Salt coffee", placeId: ID.salt });
    expect([200, 201]).toContain(r.status);
    expect(r.body.id).toBe(choiceId);
    expect(r.body.already).toBe(true);
    expect(await prisma.dayChoice.count({ where: { tripId: trip, placeIdGoogle: ID.salt } as any })).toBe(1);
  });

  it("a time outside the hours is said on the line: 10:30 PM", async () => {
    const r = await add(mira, { date: SUN, time: "22:30", text: "Late salt coffee", placeId: ID.salt });
    expect(r.status).toBe(201);
    const c = (await list(ken)).body.find((x: any) => x.id === r.body.id);
    expect(c.place.closedWords).toBe("Not open at 10:30 PM on Sunday.");
    // (Mira added it: "Take off this day" for Mira and for Ken, the trip's first member)
    expect(c.canTakeOff).toBe(true);
    await request(app).delete(`/api/day-choices/${trip}/${r.body.id}`).set(auth(mira)).expect(200);
  });

  it("a place id that isn't one is refused; one Google doesn't know is refused in words", async () => {
    expect((await add(ken, { date: SUN, text: "x", placeId: "<script>" })).status).toBe(400);
    google.unknown.add(ID.sixth);
    const r = await add(ken, { date: SUN, text: "Garden coffee", placeId: ID.sixth });
    expect(r.status).toBe(400);
    expect(r.body.error).toMatch(/Maps/);
    google.unknown.delete(ID.sixth);
  });

  it("Google out of reach when a queued add arrives: the plan is kept with its words and the place's id, and filled in later", async () => {
    // (a café the finder never looked up in detail, so nothing of it is kept from before)
    google.down.add(ID.sixth);
    const r = await add(ken, { date: SUN, time: "16:00", text: "Muối Coffee Garden", placeId: ID.sixth });
    expect(r.status).toBe(201);
    expect(r.body.text).toBe("Muối Coffee Garden");
    expect(r.body.place).toMatchObject({ placeId: ID.sixth, name: null });
    google.down.delete(ID.sixth);
    const c = (await list(ken)).body.find((x: any) => x.id === r.body.id);
    expect(c.place).toMatchObject({ placeId: ID.sixth, name: "Muối Coffee Garden", address: "5 Đống Đa, Huế, Vietnam" });
    await request(app).delete(`/api/day-choices/${trip}/${r.body.id}`).set(auth(ken)).expect(200);
  });
});

describe("A plan in words still goes on the day as it always has", () => {
  it("\"A walk by the river after dinner\": no place, nothing new in its way", async () => {
    const r = await add(larisa, { date: SUN, text: "A walk by the river after dinner" });
    expect(r.status).toBe(201);
    expect(r.body).toMatchObject({ text: "A walk by the river after dinner", time: null, addedBy: larisa.name });
    expect(r.body.place ?? null).toBeNull();
    const c = (await list(ken)).body.find((x: any) => x.id === r.body.id);
    expect(c.place ?? null).toBeNull();
  });
});

describe("G: a body can't add as someone else, or to another trip", () => {
  it("a travelerId in the body is ignored: Larisa's add is Larisa's, never Ken's", async () => {
    const r = await add(larisa, { date: SUN, text: `${TAG} coffee`, travelerId: ken.id });
    expect(r.status).toBe(201);
    const row = await prisma.dayChoice.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(row.travelerId).toBe(larisa.id);
    expect(r.body.addedBy).toBe(larisa.name);
  });
  it("a tripId in the body is ignored: the plan goes on the trip the address names", async () => {
    // (a trip that isn't the caller's is already refused by the body guard, middleware/tripGuard.ts; this is one of theirs)
    const r = await add(ken, { date: SUN, text: `${TAG} tea`, tripId: other });
    expect(r.status).toBe(201);
    const row = await prisma.dayChoice.findUniqueOrThrow({ where: { id: r.body.id } });
    expect(row.tripId).toBe(trip);
    expect(await prisma.dayChoice.count({ where: { tripId: other } })).toBe(0);
  });
});

describe("Hours in words, the line's warning and the plan's line near that time", () => {
  const H = (periods: any[], status: string | null = "OPERATIONAL") => ({ weekly: periods, dated: [], status, at: Date.now() });
  it("that day's hours", () => {
    expect(dp.dayHoursWords(H(every("0700", "2200")), SUN)).toBe("Open 7 AM to 10 PM on Sunday");
    expect(dp.dayHoursWords(H(every("0730", "2215")), SUN)).toBe("Open 7:30 AM to 10:15 PM on Sunday");
    expect(dp.dayHoursWords(H([{ open: { day: 0, time: "0700" }, close: { day: 0, time: "1100" } }, { open: { day: 0, time: "1400" }, close: { day: 0, time: "2200" } }]), SUN))
      .toBe("Open 7 AM to 11 AM and 2 PM to 10 PM on Sunday");
    expect(dp.dayHoursWords(H([{ open: { day: 1, time: "0700" }, close: { day: 1, time: "2200" } }]), SUN)).toBe("Closed on Sunday");
    expect(dp.dayHoursWords(H([{ open: { day: 0, time: "0000" } }]), SUN)).toBe("Open 24 hours");
    expect(dp.dayHoursWords(null, SUN)).toBeNull();
    expect(dp.dayHoursWords(H([]), SUN)).toBeNull();
    expect(dp.dayHoursWords(H([], "CLOSED_PERMANENTLY"), SUN)).toBe("Google lists it as permanently closed.");
    expect(dp.dayHoursWords(H([], "CLOSED_TEMPORARILY"), SUN)).toBe("Google lists it as temporarily closed.");
  });
  it("closed at the time, said plainly; silence when it's open or nothing is known", () => {
    const h = H(every("0700", "2200"));
    expect(dp.closedWords(h, SUN, "15:00")).toBeNull();
    expect(dp.closedWords(h, SUN, "06:30")).toBe("Not open at 6:30 AM on Sunday.");
    expect(dp.closedWords(h, SUN, "22:00")).toBe("Not open at 10:00 PM on Sunday.");
    expect(dp.closedWords(H([{ open: { day: 1, time: "0700" }, close: { day: 1, time: "2200" } }]), SUN, "15:00")).toBe("Closed all day on Sunday.");
    expect(dp.closedWords(null, SUN, "15:00")).toBeNull();
    expect(dp.closedWords(H([]), SUN, "15:00")).toBeNull();
    expect(dp.closedWords(h, SUN, null)).toBeNull();
    expect(dp.closedWords(H([{ open: { day: 0, time: "0000" } }]), SUN, "03:00")).toBeNull();
  });
  it("open past midnight: Saturday's late hours cover Sunday's small hours", () => {
    const late = H(PLACES[ID.late].opening_hours.periods);
    expect(dp.closedWords(late, SUN, "01:00")).toBeNull();
    expect(dp.closedWords(late, SUN, "03:00")).toBe("Not open at 3:00 AM on Sunday.");
    expect(dp.closedWords(late, SUN, "23:30")).toBeNull();
    expect(dp.closedWords(late, SUN, "15:00")).toBe("Not open at 3:00 PM on Sunday.");
  });
  it("a day's own hours, when Google gives them for that date, come first", () => {
    const h = { weekly: every("0700", "2200"), dated: [{ open: { date: SUN, time: "0900" }, close: { date: SUN, time: "1200" } }, { open: { date: MON, time: "0700" }, close: { date: MON, time: "2200" } }], status: "OPERATIONAL", at: Date.now() };
    expect(dp.dayHoursWords(h, SUN)).toBe("Open 9 AM to 12 PM on Sunday");
    expect(dp.closedWords(h, SUN, "15:00")).toBe("Not open at 3:00 PM on Sunday.");
  });
  it("the plan's line within an hour of the time", () => {
    const lines = [{ time: "14:30", title: "Cooking class at Made Up Kitchen" }, { time: "19:00", title: "Dinner" }];
    expect(dp.planNearWords(lines, "15:00")).toBe("The plan has “Cooking class at Made Up Kitchen” at 2:30 PM.");
    expect(dp.planNearWords(lines, "16:31")).toBeNull();
    expect(dp.planNearWords(lines, null)).toBeNull();
  });
});

describe("Scout: \"Mira read about the salt coffee place in Hué, Cà Phê Muối. Can we go at 3 today?\"", () => {
  it("on a plan trip, lookup_place takes the day and the time, and add_same_day_plan takes the place's id; Japan's tools are unchanged", () => {
    const tools = planTools(scoutTools as any[]) as any[];
    const lookup = tools.find((t) => t.name === "lookup_place");
    expect(Object.keys(lookup.input_schema.properties)).toEqual(expect.arrayContaining(["query", "tripId", "date", "time"]));
    const addTool = tools.find((t) => t.name === "add_same_day_plan");
    expect(addTool.input_schema.properties.placeId).toBeTruthy();
    const japanLookup = (scoutTools as any[]).find((t) => t.name === "lookup_place");
    expect(Object.keys(japanLookup.input_schema.properties)).toEqual(["query", "location"]);
    expect((scoutTools as any[]).find((t) => t.name === "add_same_day_plan").input_schema.properties.placeId).toBeUndefined();
  });

  it("lookup_place gives the place's id, that day's hours and how far from the hotel: the same words as the form's finder", async () => {
    // (one clear match: the name with its street, as Scout asks once the person has said which; round two)
    const { result, placeCards } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối, 10 Nguyễn Lương Bằng", date: SUN, time: "15:00" }, as(ken));
    const form = (await find(ken, "Cà Phê Muối")).body.matches[0];
    expect(result).toMatchObject({ found: true, placeId: ID.salt, name: form.name, address: form.address, hoursWords: form.hoursWords, howFar: form.howFar, closedWords: null });
    // (the plan has a line within the hour: said so the read-back can say it)
    expect(result.planNear).toBe("The plan has “Cooking class at Made Up Kitchen” at 2:30 PM.");
    // (its photo comes by Wander's place-photos route; no key reaches a phone)
    expect(placeCards?.[0]?.photoUrl).toMatch(/^\/api\/place-photos\/[a-z0-9]+\/0\?v=\d+&size=small$/);
    noKeyIn({ result, placeCards });
  });

  it("asked with where the phone is: how far from where they are, not the hotel", async () => {
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối, 10 Nguyễn Lương Bằng", date: SUN }, as(ken), undefined, undefined, { here: { lat: 16.4655, lng: 107.5812 } } as any);
    expect(result.howFar).toMatch(/^About 1\.\d km from where you are \(0\.\d miles\)$/);
  });

  it("no hours known: none given, and Scout is told never to call it open", async () => {
    google.calls.length = 0;
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối Chú Long", date: SUN }, as(ken));
    expect(result.placeId).toBe(ID.uncle);
    expect(result.hoursWords).toBeNull();
    expect(result.say).toMatch(/never say it is open/i);
  });

  it("on \"yes\": add_same_day_plan with the place's id gives the very line the form gives", async () => {
    const r = (await executeTool("add_same_day_plan", { tripId: trip, date: SUN, time: "15:30", text: "Cà Phê Muối", placeId: ID.salt }, as(mira))).result;
    expect(r.saved).toBe(true);
    expect(r.choice.place).toMatchObject({ placeId: ID.salt, name: "Cà Phê Muối", address: "10 Nguyễn Lương Bằng, Phú Hội, Huế, Vietnam" });
    const c = (await list(larisa)).body.find((x: any) => x.id === r.choice.id);
    expect(c.place).toMatchObject({ placeId: ID.salt, hoursWords: "Open 7 AM to 10 PM on Sunday" });
    expect(c.addedBy).toBe(mira.name);
  });

  it("a pasted Maps link Scout can't open: it says so and asks for the name", async () => {
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "https://maps.app.goo.gl/b254Elsewhere", date: SUN }, as(ken));
    expect(result.found).toBe(false);
    expect(result.say).toMatch(/couldn't open that link/i);
  });

  it("the plan trip's prompt holds the rule for a named place on a day", () => {
    expect(PLAN_BLOCK).toContain("- A named place on a day (\"can we go to the salt coffee place at 3?\"): lookup_place with the day and the time.");
  });
});

// ── Round two (Dec 27 2026), written before its code and run failing on ba6c556 ──

describe("Round two: Scout's words carry no second time (the day showed \"… at 3:00 PM\" beside 3:00 PM)", () => {
  it("a time at the end of the words that is the plan's own time is dropped; any other is kept", () => {
    expect(dp.dropSaidTime?.("Cà phê Muối, the salt coffee place in Huế, at 3:00 PM", "15:00")).toBe("Cà phê Muối, the salt coffee place in Huế");
    expect(dp.dropSaidTime?.("Salt coffee at 3 PM", "15:00")).toBe("Salt coffee");
    expect(dp.dropSaidTime?.("Salt coffee at 15:00", "15:00")).toBe("Salt coffee");
    expect(dp.dropSaidTime?.("Salt coffee, 3pm.", "15:00")).toBe("Salt coffee");
    expect(dp.dropSaidTime?.("Salt coffee at 3:30 PM", "15:30")).toBe("Salt coffee");
    // (another time is the person's own words: kept)
    expect(dp.dropSaidTime?.("Salt coffee at 4:00 PM", "15:00")).toBe("Salt coffee at 4:00 PM");
    expect(dp.dropSaidTime?.("Salt coffee at 3:00 AM", "15:00")).toBe("Salt coffee at 3:00 AM");
    // (words with no time, a time in the middle, and words that are only the time: untouched)
    expect(dp.dropSaidTime?.("A walk by the river after dinner", "20:00")).toBe("A walk by the river after dinner");
    expect(dp.dropSaidTime?.("At 3 PM salt coffee with Ken", "15:00")).toBe("At 3 PM salt coffee with Ken");
    expect(dp.dropSaidTime?.("at 3:00 PM", "15:00")).toBe("at 3:00 PM");
  });
  it("Scout's add with the time in its words puts the words on the day without it", async () => {
    const r = (await executeTool("add_same_day_plan", { tripId: trip, date: SUN, time: "16:00", text: "Salt coffee with the group, at 4:00 PM" }, as(ken))).result;
    expect(r.saved).toBe(true);
    expect(r.choice.text).toBe("Salt coffee with the group");
    expect(r.choice.time).toBe("16:00");
  });
  it("the form's words keep a time that isn't the plan's", async () => {
    const r = await add(larisa, { date: SUN, time: "17:00", text: `${TAG} drinks, then dinner at 7 PM` });
    expect(r.status).toBe(201);
    expect(r.body.text).toBe(`${TAG} drinks, then dinner at 7 PM`);
  });
  it("on a plan trip, add_same_day_plan's words are told to leave the time out when it is given", () => {
    const addTool = (planTools(scoutTools as any[]) as any[]).find((t) => t.name === "add_same_day_plan");
    expect(addTool.input_schema.properties.text.description).toMatch(/never the time/i);
  });
});

describe("Round two: Scout and places that share a name (three \"Cà Phê Muối\" in Huế; the wrong café is the worst outcome)", () => {
  it("two places by the same name: Scout gets each by its street and distance, and no one place to add", async () => {
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối", date: SUN, time: "15:00" }, as(ken));
    expect(result.found).toBe(true);
    expect(result.choose).toBe(true);
    expect(result.placeId).toBeUndefined();
    const form = (await find(ken, "Cà Phê Muối")).body.matches;
    expect(result.matches.map((m: any) => m.placeId)).toEqual([ID.salt, ID.uncle]);
    expect(result.matches[0]).toMatchObject({ name: "Cà Phê Muối", street: "10 Nguyễn Lương Bằng", hoursWords: form[0].hoursWords, howFar: form[0].howFar });
    expect(result.matches[1]).toMatchObject({ name: "Cà Phê Muối Chú Long", street: "3 Lê Lợi", hoursWords: null, howFar: form[1].howFar });
    // (a café by another name is not offered as one of them)
    expect(result.matches.some((m: any) => m.placeId === ID.late)).toBe(false);
    expect(result.say).toMatch(/street/i);
    expect(result.say).toMatch(/which/i);
    expect(result.say).toMatch(/add nothing until they choose/i);
    noKeyIn(result);
  });
  it("one clear match: read back and asked as before", async () => {
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối Chú Long", date: SUN }, as(ken));
    expect(result.choose).toBeUndefined();
    expect(result.placeId).toBe(ID.uncle);
  });
  it("names alike: the same name, a name inside a longer one, coffee's words aside; different names are not", () => {
    expect(dp.alikeNames?.("Cà Phê Muối", "Cà phê Muối - Đặc sản Huế")).toBe(true);
    expect(dp.alikeNames?.("Cà Phê Muối", "Cafe Muối")).toBe(true);
    expect(dp.alikeNames?.("Cà Phê Muối", "Cà Phê Muối Chú Long")).toBe(true);
    expect(dp.alikeNames?.("Cà Phê Muối", "Salt Coffee Late")).toBe(false);
    expect(dp.alikeNames?.("Cà Phê Muối", "Cộng Cà Phê")).toBe(false);
  });
  it("the plan trip's prompt: name each by its street and distance, ask which, add nothing until they choose", () => {
    expect(PLAN_BLOCK.replace(/\s+/g, " ")).toMatch(/When lookup_place gives choose, name each place in one short line by its street, how far it is/);
    expect(PLAN_BLOCK.replace(/\s+/g, " ")).toMatch(/add nothing until they choose/);
  });
});

// ── Round three (Dec 27 2026), from the fresh reader; written before its code and run failing on 09a8a60 ──

describe("Round three: Larisa at 2:40 PM chooses Walk or Taxi by how far the café is", () => {
  it("the day's line of an added place says how far it is from that night's hotel, in the finder's own words", async () => {
    const r = await add(ken, { date: SUN, time: "15:00", text: "", placeId: ID.salt });
    expect([200, 201]).toContain(r.status);
    const form = (await find(ken, "Cà Phê Muối")).body.matches.find((m: any) => m.placeId === ID.salt);
    const c = (await list(larisa)).body.find((x: any) => x.id === r.body.id);
    expect(c.place.howFar).toMatch(/^About 1\.\d km from Hue Stay Hotel \(0\.\d miles\)$/);
    expect(c.place.howFar).toBe(form.howFar);
    // (Ken's own view says the same)
    expect((await list(ken)).body.find((x: any) => x.id === r.body.id).place.howFar).toBe(form.howFar);
  });
  it("no point for that night's hotel: no line", async () => {
    const r = await add(ken, { date: MON, time: "10:00", text: "", placeId: ID.hoian });
    expect(r.status).toBe(201);
    const c = (await list(larisa, MON)).body.find((x: any) => x.id === r.body.id);
    expect(c.place.placeId).toBe(ID.hoian);
    expect(c.place.howFar).toBeNull();
    await request(app).delete(`/api/day-choices/${trip}/${r.body.id}`).set(auth(ken)).expect(200);
  });
});

describe("Round three: a time outside the hours reads as not open then, never as a closing time", () => {
  const H = (periods: any[]) => ({ weekly: periods, dated: [], status: "OPERATIONAL", at: Date.now() });
  it("\"Not open at 11:30 PM on Sunday.\"; a day it never opens keeps \"Closed all day\"", () => {
    expect(dp.closedWords(H(every("0700", "2200")), SUN, "23:30")).toBe("Not open at 11:30 PM on Sunday.");
    expect(dp.closedWords(H(every("0700", "2200")), SUN, "06:30")).toBe("Not open at 6:30 AM on Sunday.");
    expect(dp.closedWords(H([{ open: { day: 1, time: "0700" }, close: { day: 1, time: "2200" } }]), SUN, "15:00")).toBe("Closed all day on Sunday.");
  });
  it("the line and Scout say it in the same words", async () => {
    const r = await add(mira, { date: SUN, time: "23:30", text: "Late salt coffee", placeId: ID.salt });
    expect(r.status).toBe(201);
    expect((await list(larisa)).body.find((x: any) => x.id === r.body.id).place.closedWords).toBe("Not open at 11:30 PM on Sunday.");
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối, 10 Nguyễn Lương Bằng", date: SUN, time: "23:30" }, as(ken));
    expect(result.closedWords).toBe("Not open at 11:30 PM on Sunday.");
    await request(app).delete(`/api/day-choices/${trip}/${r.body.id}`).set(auth(mira)).expect(200);
  });
});

describe("Round three: the plan's line near the time is quoted, so its words read as its own", () => {
  it("The plan has “Cooking class at Made Up Kitchen” at 2:30 PM.", async () => {
    const lines = [{ time: "16:00", title: "Optional: shuttle from the lobby for a short tour of the Citadel" }];
    expect(dp.planNearWords(lines, "15:00")).toBe("The plan has “Optional: shuttle from the lobby for a short tour of the Citadel” at 4:00 PM.");
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối, 10 Nguyễn Lương Bằng", date: SUN, time: "15:00" }, as(ken));
    expect(result.planNear).toBe("The plan has “Cooking class at Made Up Kitchen” at 2:30 PM.");
  });
});

describe("Round three: Scout names each same-named café with its hours that day (the reader's R8 failure)", () => {
  it("the choose answer tells Scout to give each one's street, how far, and its hours that day, or that it isn't open then", async () => {
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối", date: SUN, time: "15:00" }, as(ken));
    expect(result.choose).toBe(true);
    expect(result.matches[0].hoursWords).toBe("Open 7 AM to 10 PM on Sunday");
    const say = String(result.say);
    expect(say).toMatch(/street, how far it is, and its hours that day/);
    expect(say).toMatch(/closedWords/);
    expect(say).toMatch(/no hoursWords, say nothing about its hours, and never say it is open/);
  });
  it("asked at 11:30 PM: the café that isn't open then carries the words that say so", async () => {
    const { result } = await executeTool("lookup_place", { tripId: trip, query: "Cà Phê Muối", date: SUN, time: "23:30" }, as(ken));
    expect(result.matches[0].closedWords).toBe("Not open at 11:30 PM on Sunday.");
    // (no hours known for the other: nothing is said for it)
    expect(result.matches[1].closedWords).toBeNull();
  });
  it("the plan trip's prompt and the tool's words say the same", () => {
    const block = PLAN_BLOCK.replace(/\s+/g, " ");
    expect(block).toMatch(/name each place in one short line by its street, how far it is, and its hours that day/);
    expect(block).toMatch(/for a place with no hoursWords say nothing about its hours and never call it open/);
    const lookup = (planTools(scoutTools as any[]) as any[]).find((t) => t.name === "lookup_place");
    expect(lookup.description).toMatch(/each with its street, howFar, hoursWords/);
  });
});
