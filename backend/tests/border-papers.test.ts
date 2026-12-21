/**
 * PAPERS FOR THE BORDER (Batch 189, Dec 12 2026). Ken: "can we somehow link to the immigration documents in a way that can
 * actually be used at immigration?"; on his yes: "think through the actual experience and use case of the person arriving
 * and the timing of needing certain documents… including showing the QR code in case they scan that at immigration".
 * - which borders a person crosses, from their own flights (a change of planes crosses none) and, where no flight is in
 *   Wander, the first day in another country; and when each is near (three days before; the landing, two hours before to
 *   three after)
 * - a paper kept for a border is Just me, keeps no printed words, and lists in the order kept; the keeper alone takes it
 *   off; Scout's lines say what it is and never its words; Scout's keep_paper takes border on a plan trip only
 * - the QR finder finds a code on a screenshot, a page and a tilted photo, and nothing on a page with none
 * Flights in the plan's own shapes (Dec 12 production, read-only); people are Ken and Larisa or invented.
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { PrismaClient } from "@prisma/client";

process.env.JWT_SECRET = "test-secret-border-papers";
const { bordersFor, borderNow, deskAnswers } = await import("../../frontend/src/lib/borders.ts");
const { operatedBy } = await import("../../frontend/src/lib/guideDisplay.ts");
const { findQr } = await import("../../frontend/src/lib/qrFind.ts");
const QR = (await import("../../frontend/node_modules/qrcode/lib/index.js")).default as { create: (t: string, o?: unknown) => { modules: { size: number; data: Uint8Array } } };

let n = 0;
const item = (date: string, time: string | null, zone: string, kind: string, title: string, detail: string | null, forWhom = "Ken & Larisa") =>
  ({ id: `b${++n}`, date: `${date}T00:00:00.000Z`, time, timeZone: zone, kind, title, detail, forWhom, place: null, confirmation: null, link: null, source: "Plan", sourceRef: `p!${n}`, endTime: null } as any);
const FLIGHTS = [
  item("2026-12-14", "11:45", "America/Los_Angeles", "flight", "DL 7861 · San Francisco (SFO) → Seoul Incheon (ICN)", "Delta One · DL 7861, operated by Korean Air\nLands at Seoul Incheon (ICN) Tue, Dec 15, 5:40 PM Korea time"),
  item("2026-12-15", "17:40", "Asia/Seoul", "flight", "Land at Seoul Incheon (ICN) · DL 7861", "Takes off from San Francisco (SFO) Mon, Dec 14, 11:45 AM California time"),
  item("2026-12-15", "18:45", "Asia/Seoul", "flight", "DL 7807 · Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", "Delta One · DL 7807, operated by Korean Air\nLands at Hanoi Noi Bai (HAN) Tue, Dec 15, 9:45 PM Vietnam time\n1 h 5 min between flights in Seoul."),
  item("2026-12-18", "10:00", "Asia/Ho_Chi_Minh", "flight", "VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3", "Lands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:15 PM Vietnam time"),
  item("2026-12-20", "19:00", "Asia/Ho_Chi_Minh", "flight", "VN 258 · Ho Chi Minh City (SGN), Terminal 3 → Hanoi Noi Bai (HAN), Terminal 1", "Lands at Hanoi Noi Bai (HAN), Terminal 1 Sun, Dec 20, 9:10 PM Vietnam time"),
  item("2026-12-23", "09:10", "Asia/Seoul", "flight", "Seoul Incheon (ICN) → Hanoi Noi Bai (HAN)", "Lands at Hanoi Noi Bai (HAN) Wed, Dec 23, 12:10 PM Vietnam time", "Andy"),
  item("2026-12-30", null, "Asia/Ho_Chi_Minh", "travel", "Flight to Siem Reap, 2 hours (the time can change)", "Backroads books it", "Everyone"),
  item("2027-01-01", "19:25", "Asia/Phnom_Penh", "flight", "PG908 · Siem Reap–Angkor (SAI) → Bangkok Suvarnabhumi (BKK)", "Lands at Bangkok Suvarnabhumi (BKK) Fri, Jan 1, 8:50 PM Thailand time", "Ken, Larisa & Andy"),
  item("2027-01-01", "22:05", "Asia/Bangkok", "flight", "JL034 · Bangkok Suvarnabhumi (BKK) → Tokyo Haneda (HND), Terminal 3", "Lands at Tokyo Haneda (HND), Terminal 3 Sat, Jan 2, 5:40 AM Japan time\n1 h 15 min between flights in Bangkok.", "Ken, Larisa & Andy"),
  item("2027-01-02", "05:40", "Asia/Tokyo", "flight", "Land at Tokyo Haneda (HND), Terminal 3 · JL034", "Takes off from Bangkok Suvarnabhumi (BKK) Fri, Jan 1, 10:05 PM Thailand time", "Ken, Larisa & Andy"),
  item("2027-01-08", "21:25", "Asia/Tokyo", "flight", "ZIPAIR ZG026 · Tokyo Narita (NRT), Terminal 1 → San Francisco (SFO)", "Lands at San Francisco (SFO) Fri, Jan 8, 1:45 PM California time"),
];
const CITIES = [{ id: "han", country: "Vietnam" }, { id: "rep", country: "Cambodia" }, { id: "shiga", country: "Japan" }];
const DAYS = (() => {
  const out: { date: string; cityId: string }[] = [];
  for (let t = Date.parse("2026-12-14"); t <= Date.parse("2027-01-08"); t += 86400_000) {
    const d = new Date(t).toISOString().slice(0, 10);
    out.push({ date: `${d}T00:00:00.000Z`, cityId: d < "2026-12-30" ? "han" : d < "2027-01-02" ? "rep" : "shiga" });
  }
  return out;
})();
const TRIP = { items: FLIGHTS, days: DAYS, trip: { cities: CITIES } } as any;
const at = (iso: string) => new Date(iso);

describe("the borders a person crosses", () => {
  it("Ken: Hanoi on Dec 15 (not Seoul), Cambodia on Dec 30 (no flight in Wander), Tokyo on Jan 2 (not Bangkok); never home", () => {
    const b = bordersFor(TRIP, "Ken", "Asia/Ho_Chi_Minh");
    expect(b.map((x) => [x.country, x.airport, x.date, x.lands?.toISOString() ?? null])).toEqual([
      ["Vietnam", "Hanoi Noi Bai (HAN)", "2026-12-15", "2026-12-15T14:45:00.000Z"],
      ["Cambodia", null, "2026-12-30", null],
      ["Japan", "Tokyo Haneda (HND)", "2027-01-02", "2027-01-01T20:40:00.000Z"],
    ]);
    // (Larisa flies the same flights)
    expect(bordersFor(TRIP, "Larisa", "Asia/Ho_Chi_Minh").map((x) => x.country)).toEqual(["Vietnam", "Cambodia", "Japan"]);
  });
  it("someone else's flight is not yours; someone with no flight in Wander crosses on the trip's first day", () => {
    const k = bordersFor(TRIP, "Andy", "Asia/Ho_Chi_Minh");
    expect(k[0]).toMatchObject({ country: "Vietnam", date: "2026-12-23", airport: "Hanoi Noi Bai (HAN)" });
    const nobody = bordersFor({ ...TRIP, items: [] }, "Julie", "Asia/Ho_Chi_Minh");
    expect(nobody.map((x) => [x.country, x.date])).toEqual([["Vietnam", "2026-12-14"], ["Cambodia", "2026-12-30"], ["Japan", "2027-01-02"]]);
  });
  // (Batch 212, Dec 17 2026, the experience walk: two people going only to Vietnam and Cambodia, with no flight in Wander,
  // were offered a backup of their papers for "Cambodia and Japan". The days before they join had put their Vietnam
  // border on the trip's first day, already past, and the days after they leave had given them Japan's.)
  it("someone who joins later and leaves earlier crosses only inside their own days", () => {
    const own = { status: { mine: { from: "2026-12-25", to: "2027-01-01" } } };
    const joins = bordersFor({ ...TRIP, items: [], ...own }, "Julie", "Asia/Ho_Chi_Minh");
    expect(joins.map((x) => [x.country, x.date])).toEqual([["Vietnam", "2026-12-25"], ["Cambodia", "2026-12-30"]]);
    expect(joins[0].leaves).toMatchObject({ date: "2026-12-30", country: "Cambodia" });
    // (their own flight still decides its border; the days fill in the rest, inside their days)
    const flies = bordersFor({ ...TRIP, items: FLIGHTS.filter((x: any) => x.forWhom === "Andy"), status: { mine: { from: "2026-12-23", to: "2027-01-01" } } }, "Andy", "Asia/Ho_Chi_Minh");
    expect(flies.map((x) => [x.country, x.date, x.airport])).toEqual([["Vietnam", "2026-12-23", "Hanoi Noi Bai (HAN)"], ["Cambodia", "2026-12-30", null]]);
    // (own days that are the whole trip, or an end outside it, change nothing)
    const whole = bordersFor({ ...TRIP, status: { mine: { from: "2026-12-14", to: "2027-01-08" } } }, "Ken", "Asia/Ho_Chi_Minh");
    expect(whole.map((x) => x.country)).toEqual(["Vietnam", "Cambodia", "Japan"]);
    expect(bordersFor({ ...TRIP, items: [], status: { mine: { from: null, to: "2027-03-01" } } }, "Julie", "Asia/Ho_Chi_Minh").map((x) => x.country)).toEqual(["Vietnam", "Cambodia", "Japan"]);
  });
  it("a long stop is a border: 13 hours in Seoul before the onward flight", () => {
    const late = FLIGHTS.map((f) => f.title.startsWith("DL 7807") ? { ...f, date: "2026-12-16T00:00:00.000Z", time: "06:45", detail: "Lands at Hanoi Noi Bai (HAN) Wed, Dec 16, 9:45 AM Vietnam time" } : f);
    expect(bordersFor({ ...TRIP, items: late }, "Ken", "Asia/Ho_Chi_Minh").map((x) => x.country).slice(0, 2)).toEqual(["South Korea", "Vietnam"]);
  });
});

// Batch 199 (Dec 14 2026): his declaration and the airport's boards say KE 447; Wander's card said only DL 7807
describe("the flight an officer asks about", () => {
  const withKe = FLIGHTS.map((f) => f.title.startsWith("DL 7807") ? { ...f, detail: f.detail.replace("operated by Korean Air", "operated by Korean Air as KE 447") } : f);
  const flown = (items: any[]) => deskAnswers({ items, stays: [] }, "Ken", bordersFor({ ...TRIP, items }, "Ken", "Asia/Ho_Chi_Minh")[0]).find((x: any) => x.ask === "The flight you came on");
  it("leads with the number the airline flew it under, and says the number it was booked as", () => {
    expect(flown(withKe)).toEqual({ ask: "The flight you came on", words: "KE 447 from Seoul Incheon (ICN)", more: "Korean Air, booked as DL 7807", copy: "KE 447" });
  });
  it("with no such number in the plan the booked number stays, with who flies it", () => {
    expect(flown(FLIGHTS)).toEqual({ ask: "The flight you came on", words: "DL 7807 from Seoul Incheon (ICN)", more: "Operated by Korean Air", copy: "DL 7807" });
  });
  it("a flight nobody else flies says nothing more", () => {
    const own = FLIGHTS.map((f) => f.title.startsWith("DL 7807") ? { ...f, detail: "Lands at Hanoi Noi Bai (HAN) Tue, Dec 15, 9:45 PM Vietnam time" } : f);
    expect(flown(own)).toEqual({ ask: "The flight you came on", words: "DL 7807 from Seoul Incheon (ICN)", more: null, copy: "DL 7807" });
  });
  it("reads the plan's words and her sheet's", () => {
    expect(operatedBy("Delta One · DL 7807, operated by Korean Air as KE 447\nLands at Hanoi Noi Bai (HAN) Tue, Dec 15, 9:45 PM Vietnam time")).toEqual({ by: "Korean Air", number: "KE 447" });
    expect(operatedBy("Delta One · DL 7807, operated by Korean Air as KE447")).toEqual({ by: "Korean Air", number: "KE 447" });
    expect(operatedBy("Delta One · DL 7861, operated by Korean Air\nLands at Seoul Incheon (ICN) Tue, Dec 15, 5:40 PM Korea time")).toEqual({ by: "Korean Air", number: null });
    expect(operatedBy("Delta DL 7861(operated by Korean Air) / Boeing 787-10 Dreamliner")).toEqual({ by: "Korean Air", number: null });
    expect(operatedBy("Lands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:45 PM Vietnam time")).toBeNull();
    expect(operatedBy(null)).toBeNull();
  });
});

describe("when a border's papers show", () => {
  const b = bordersFor(TRIP, "Ken", "Asia/Ho_Chi_Minh");
  const near = (iso: string) => { const r = borderNow(b, at(iso)); return r ? `${r.border.country} ${r.phase}` : null; };
  it("Vietnam: from three days before, then at the top from two hours before the 9:45 PM landing to three hours after", () => {
    expect(near("2026-12-12T12:00:00Z")).toBe(null);                    // Sat Dec 12, 4 AM California
    expect(near("2026-12-13T06:00:00Z")).toBe("Vietnam soon");          // Sat Dec 12, 10 PM California
    expect(near("2026-12-14T19:45:00Z")).toBe("Vietnam soon");          // taking off from SFO
    expect(near("2026-12-15T12:44:00Z")).toBe("Vietnam soon");          // 7:44 PM Vietnam time, over the sea
    expect(near("2026-12-15T12:45:00Z")).toBe("Vietnam landing");       // 7:45 PM Vietnam time
    expect(near("2026-12-15T17:44:00Z")).toBe("Vietnam landing");       // 12:44 AM, in the taxi
    expect(near("2026-12-15T17:46:00Z")).toBe(null);
  });
  it("Cambodia, with no time known: three days before noon on Dec 30, then noon to 3 AM; then Japan's three days", () => {
    expect(near("2026-12-27T04:00:00Z")).toBe(null);                    // Dec 27, 11 AM Vietnam time
    expect(near("2026-12-27T06:00:00Z")).toBe("Cambodia soon");         // Dec 27, 1 PM
    expect(near("2026-12-30T05:00:00Z")).toBe("Cambodia landing");      // Dec 30, noon
    expect(near("2026-12-30T19:59:00Z")).toBe("Cambodia landing");      // Dec 31, 2:59 AM
    expect(near("2026-12-30T20:01:00Z")).toBe("Japan soon");            // Dec 31, 3:01 AM in Siem Reap
  });
  it("Japan: at the top from 3:40 AM on Jan 2 (in the air from Bangkok) to 8:40 AM; nothing after, the flight home included", () => {
    expect(near("2027-01-01T18:39:00Z")).toBe("Japan soon");
    expect(near("2027-01-01T18:40:00Z")).toBe("Japan landing");
    expect(near("2027-01-01T23:39:00Z")).toBe("Japan landing");
    expect(near("2027-01-01T23:41:00Z")).toBe(null);
    expect(near("2027-01-08T12:00:00Z")).toBe(null);
  });
});

/** A grey picture with a QR code drawn on it: `mod` pixels a module, at (x, y), turned by `deg`; and some print-like bars */
function page(w: number, h: number, text: string, x: number, y: number, mod: number, deg = 0, noise = 0) {
  const m = QR.create(text, { errorCorrectionLevel: "M" }).modules;
  const g = new Uint8Array(w * h).fill(250);
  // (lines of "words": short dark bars, as a form's printing)
  let seed = 7;
  const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  for (let row = 40; row < h - 40; row += 34) for (let col = 30; col < w - 60;) {
    const len = 8 + Math.floor(rnd() * 40);
    if (rnd() < 0.7) for (let yy = row; yy < row + 14; yy++) for (let xx = col; xx < Math.min(w, col + len); xx++) if (rnd() < 0.55) g[yy * w + xx] = 40;
    col += len + 10;
  }
  const size = (m.size + 8) * mod, c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180);
  const cx = x + size / 2, cy = y + size / 2;
  for (let py = Math.floor(cy - size); py < cy + size; py++) for (let px = Math.floor(cx - size); px < cx + size; px++) {
    if (px < 0 || py < 0 || px >= w || py >= h) continue;
    // (back into the code's own square)
    const u = c * (px - cx) + s * (py - cy) + size / 2, v = -s * (px - cx) + c * (py - cy) + size / 2;
    if (u < 0 || v < 0 || u >= size || v >= size) continue;
    const mx = Math.floor(u / mod) - 4, my = Math.floor(v / mod) - 4;
    const dark = mx >= 0 && my >= 0 && mx < m.size && my < m.size && m.data[my * m.size + mx];
    g[py * w + px] = dark ? 20 : 250;
  }
  if (noise) for (let i = 0; i < g.length; i++) g[i] = Math.max(0, Math.min(255, g[i] + Math.round((rnd() - 0.5) * noise)));
  return { g, box: { x, y, size } };
}
const holds = (found: { x: number; y: number; w: number; h: number } | null, b: { x: number; y: number; size: number }, slack = 0) =>
  !!found && found.x <= b.x + slack && found.y <= b.y + slack && found.x + found.w >= b.x + b.size - slack && found.y + found.h >= b.y + b.size - slack;

describe("the QR finder", () => {
  it("a phone's screenshot of an arrival QR code", () => {
    const { g, box } = page(1170, 2532, "VN-ARRIVAL-0000-TEST-CODE-FOR-WANDER", 285, 900, 12);
    const f = findQr(g, 1170, 2532);
    expect(holds(f, box)).toBe(true);
    // (and not half the screen: the code and its margin)
    expect(f!.w).toBeLessThan(box.size * 1.6);
  });
  it("a small code in a corner of a printed page (an e-visa PDF drawn at 2x)", () => {
    const { g, box } = page(1224, 1584, "https://example.invalid/evisa/check?id=TEST1234567890", 960, 120, 5);
    expect(holds(findQr(g, 1224, 1584), box)).toBe(true);
  });
  it("a tilted photo with grain", () => {
    const { g, box } = page(1000, 1400, "CUSTOMS-TEST-0001", 300, 500, 9, 8, 50);
    // (tilted: the box holds the code's square turned, so allow its corners a little)
    expect(holds(findQr(g, 1000, 1400), box, box.size * 0.08)).toBe(true);
  });
  it("a small, soft code on a photo of a page (Ken's own Vietnam paper: about 3 pixels a square), with the forgiving look", () => {
    const { g, box } = page(1176, 1568, "VN-PRE-ARRIVAL-TEST-0003-A-LONGER-LINE-OF-WORDS", 790, 310, 3, 0, 30);
    // (softened, as a camera does: each pixel the mean of its 3 × 3)
    const soft = new Uint8Array(g.length);
    for (let y = 1; y < 1567; y++) for (let x = 1; x < 1175; x++) {
      let s = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) s += g[(y + dy) * 1176 + x + dx];
      soft[y * 1176 + x] = s / 9;
    }
    expect(holds(findQr(soft, 1176, 1568, { tol: 0.7, offset: 12 }), box, 2)).toBe(true);
  });
  it("nothing on a page with no code", () => {
    const { g } = page(1000, 1400, "X", -5000, -5000, 9);
    expect(findQr(g, 1000, 1400)).toBe(null);
    // (nor with the forgiving looks)
    expect(findQr(g, 1000, 1400, { tol: 0.7, offset: 12 })).toBe(null);
    expect(findQr(g, 1000, 1400, { tol: 0.7, offset: 5 })).toBe(null);
  });
});

// ── The server: keeping one, listing them, taking one off ──
const prisma = new PrismaClient();
const { app } = await import("../src/index.js");
const { signToken } = await import("../src/middleware/auth.js");
const { paperLines } = await import("../src/services/papers.js");
const { planTools } = await import("../src/services/planTrip.js");
const ids: Record<string, string> = {};
const tok: Record<string, string> = {};
let tripId = "";
const as = (who: string) => ({ Authorization: `Bearer ${tok[who]}` });
const JPEG = "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/";
const keep = (who: string, border?: unknown) => request(app).post(`/api/papers/trip/${tripId}`).set(as(who)).send({ file: { mediaType: "image/jpeg", data: JPEG, name: "qr.jpg" }, today: "2031-10-05", ...(border !== undefined ? { border } : {}) });

beforeAll(async () => {
  for (const who of ["BPKeeper", "BPOther"]) {
    const t = (await prisma.traveler.findFirst({ where: { displayName: who } })) || await prisma.traveler.create({ data: { displayName: who } });
    ids[who] = t.id; tok[who] = signToken({ code: who, displayName: who, travelerId: t.id });
  }
  tripId = (await prisma.trip.create({ data: { name: "BP Trip", status: "archived", timeZone: "Asia/Ho_Chi_Minh", startDate: new Date("2031-10-05"), endDate: new Date("2031-10-20") } })).id;
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.BPKeeper, role: "planner", joinedAt: new Date("2031-01-01") } });
  await prisma.tripMember.create({ data: { tripId, travelerId: ids.BPOther, joinedAt: new Date("2031-01-02") } });
});
afterAll(async () => {
  await prisma.trip.delete({ where: { id: tripId } }).catch(() => {});
  await prisma.$disconnect();
});

describe("a paper kept for a border", () => {
  let first = "", second = "", plain = "";
  it("kept for Vietnam: Just me, no printed words; a made-up country is no border; a plain paper is none", async () => {
    const a = await keep("BPKeeper", "Vietnam");
    expect(a.status).toBe(200);
    expect(a.body.paper.border).toBe("Vietnam");
    first = a.body.paper.id;
    const row = await prisma.tripPaper.findUnique({ where: { id: first }, select: { share: true, text: true, border: true } });
    expect(row).toEqual({ share: "me", text: null, border: "Vietnam" });
    const bad = await keep("BPKeeper", "<script>alert(1)</script>");
    expect(bad.status).toBe(200);
    expect(bad.body.paper.border).toBe(null);
    plain = bad.body.paper.id;
    second = (await keep("BPKeeper", "Vietnam")).body.paper.id;
  });
  it("listed for the border alone, in the order kept, with its country and which copy it is; nobody else sees it", async () => {
    const r = await request(app).get(`/api/papers/trip/${tripId}?border=1`).set(as("BPKeeper"));
    expect(r.status).toBe(200);
    expect(r.body.papers.map((p: any) => [p.id, p.border, p.share, typeof p.version])).toEqual([[first, "Vietnam", "me", "string"], [second, "Vietnam", "me", "string"]]);
    expect((await request(app).get(`/api/papers/trip/${tripId}?border=1`).set(as("BPOther"))).body.papers).toEqual([]);
    // (the whole list still has all three)
    expect((await request(app).get(`/api/papers/trip/${tripId}`).set(as("BPKeeper"))).body.papers.length).toBe(3);
  });
  it("every list says whose a border paper is, as printed on it; its reading goes with the border's list alone (Batch 201)", async () => {
    await prisma.tripPaper.update({ where: { id: second }, data: { desk: { kind: "visa", fields: [{ label: "Visa number", value: "X1 SAMPLE" }], text: "E-VISA SAMPLE PERSON X1 SAMPLE", people: ["SAMPLE PERSON", 7, " "] } } });
    const whole = (await request(app).get(`/api/papers/trip/${tripId}`).set(as("BPKeeper"))).body.papers;
    const one = whole.find((p: any) => p.id === second);
    expect(one.people).toEqual(["SAMPLE PERSON"]);
    expect(one.desk).toBeUndefined();
    // (a value with a space: a signed file link in the list can never hold it by chance)
    expect(JSON.stringify(whole)).not.toContain("X1 SAMPLE");
    expect(whole.find((p: any) => p.id === first).people).toBeUndefined();
    const atDesk = (await request(app).get(`/api/papers/trip/${tripId}?border=1`).set(as("BPKeeper"))).body.papers.find((p: any) => p.id === second);
    expect(atDesk.people).toEqual(["SAMPLE PERSON"]);
    expect(atDesk.desk.fields[0].value).toBe("X1 SAMPLE");
    // (nobody else gets the names either: the paper is Just me)
    expect(JSON.stringify((await request(app).get(`/api/papers/trip/${tripId}`).set(as("BPOther"))).body)).not.toContain("SAMPLE PERSON");
  });
  it("Scout reads what it is, never its words", async () => {
    await prisma.tripPaper.update({ where: { id: plain }, data: { text: "Wi-Fi: GUEST / pass1234" } });
    const lines = await paperLines(tripId, ids.BPKeeper);
    const mine = lines.find((l) => l.includes(first))!;
    expect(mine).toContain("for immigration in Vietnam");
    expect(mine).not.toContain("Printed on it");
    expect(lines.find((l) => l.includes(plain))).toContain("Printed on it: Wi-Fi: GUEST / pass1234");
  });
  it("only its keeper takes it off or puts one on; bad values and made-up ids are refused; becoming one drops its words", async () => {
    expect((await request(app).post(`/api/papers/${first}/border`).set(as("BPOther")).send({ border: null })).status).toBe(403);
    expect((await request(app).post(`/api/papers/${first}/border`).set(as("BPKeeper")).send({ border: 5 })).status).toBe(400);
    expect((await request(app).post(`/api/papers/${first}/border`).set(as("BPKeeper")).send({})).status).toBe(400);
    expect((await request(app).post(`/api/papers/no-such/border`).set(as("BPKeeper")).send({ border: null })).status).toBe(404);
    const off = await request(app).post(`/api/papers/${first}/border`).set(as("BPKeeper")).send({ border: null });
    expect(off.body).toEqual({ ok: true, border: null });
    expect((await request(app).get(`/api/papers/trip/${tripId}?border=1`).set(as("BPKeeper"))).body.papers.map((p: any) => p.id)).toEqual([second]);
    const on = await request(app).post(`/api/papers/${plain}/border`).set(as("BPKeeper")).send({ border: "Japan" });
    expect(on.body.border).toBe("Japan");
    expect((await prisma.tripPaper.findUnique({ where: { id: plain }, select: { text: true } }))!.text).toBe(null);
  });
});

describe("Scout's keep_paper and paper_for_border", () => {
  const offered = [{ name: "keep_paper", description: "Keep the photo.", input_schema: { type: "object", properties: { title: { type: "string" } } } }, { name: "add_todo", description: "A to-do.", input_schema: { type: "object", properties: {} } }];
  it("on a plan trip: keep_paper takes a border, and paper_for_border follows it; the Japan trip's tools are as they were", () => {
    const plan = planTools(offered as any) as any[];
    const k = plan.find((t) => t.name === "keep_paper");
    expect(Object.keys(k.input_schema.properties)).toEqual(["title", "border"]);
    expect(k.description).toContain("A paper for a border");
    expect(plan.map((t) => t.name).slice(0, 2)).toEqual(["keep_paper", "paper_for_border"]);
    expect(offered[0].input_schema.properties).toEqual({ title: { type: "string" } });
    expect(offered[0].description).toBe("Keep the photo.");
    expect(offered.map((t) => t.name)).toEqual(["keep_paper", "add_todo"]);
  });
  it("paper_for_border: the keeper puts one on (Just me, its words gone) and takes it off; nobody else; a made-up country is refused", async () => {
    const { executeTool } = await import("../src/routes/chat.js");
    const who = (n: string) => ({ code: n, displayName: n, travelerId: ids[n] });
    const id = (await prisma.tripPaper.create({ data: { tripId, travelerId: ids.BPKeeper, authorName: "BPKeeper", dayDate: "2031-10-06", title: "Arrival QR", summary: "A QR code.", text: "Passport X", share: "group", mimeType: "image/jpeg", bytes: Buffer.from(JPEG, "base64") } })).id;
    expect((await executeTool("paper_for_border", { tripId, paperId: id, border: "Japan" }, who("BPOther") as any)).result.error).toMatch(/Only the person/);
    expect((await executeTool("paper_for_border", { tripId, paperId: id, border: "<b>" }, who("BPKeeper") as any)).result.error).toMatch(/country's name/);
    expect((await executeTool("paper_for_border", { tripId: "other-trip", paperId: id, border: "Japan" }, who("BPKeeper") as any)).result.error).toMatch(/No such paper/);
    const on = await executeTool("paper_for_border", { tripId, paperId: id, border: "Japan" }, who("BPKeeper") as any);
    expect(on.result.forImmigrationIn).toBe("Japan");
    expect(await prisma.tripPaper.findUnique({ where: { id }, select: { border: true, share: true, text: true } })).toEqual({ border: "Japan", share: "me", text: null });
    const off = await executeTool("paper_for_border", { tripId, paperId: id, border: "" }, who("BPKeeper") as any);
    expect(off.result.takenOff).toBe(true);
    expect((await prisma.tripPaper.findUnique({ where: { id }, select: { border: true } }))!.border).toBe(null);
  });
  it("put on from the screen's side too: Just me", async () => {
    const id = (await prisma.tripPaper.create({ data: { tripId, travelerId: ids.BPKeeper, authorName: "BPKeeper", title: "Visa", summary: "A visa.", share: "group", mimeType: "image/jpeg", bytes: Buffer.from(JPEG, "base64") } })).id;
    await request(app).post(`/api/papers/${id}/border`).set(as("BPKeeper")).send({ border: "Cambodia" });
    expect(await prisma.tripPaper.findUnique({ where: { id }, select: { border: true, share: true } })).toEqual({ border: "Cambodia", share: "me" });
  });
});
