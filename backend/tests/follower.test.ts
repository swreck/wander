/**
 * Following a trip from home (Batch 220, Dec 18 2026). Ken: "No" to bookings, papers and Budget for them; Scout "Yes,
 * but only about travel itinerary logistics for Larisa and Ken"; the others on the trip are not shown that they follow.
 *
 * Written from the follower's taps: they open Home, a day, the weather; they tap a bookmark of a paper; a traveler's
 * screen on their phone tries to save something; they open the trip they travelled on themselves. No database and no
 * model call: the gate's reads are stood in for here.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

const members = vi.fn();
const current = vi.fn();
vi.mock("../src/services/db.js", () => ({ default: { tripMember: { findMany: (...a: unknown[]) => members(...a) } } }));
vi.mock("../src/middleware/auth.js", () => ({ verifyToken: (t: string) => ({ travelerId: t }) }));
vi.mock("../src/services/currentTrip.js", () => ({ currentTripIdFor: (...a: unknown[]) => current(...a) }));

import {
  followerGate, followerRefuses, followerRequest, withoutBookings, withoutCodes, summaryForFollower, followerScoutOn, followerScoutLine,
  FOLLOWER_TOOLS, FOLLOWER_REFUSAL, NEVER_READ, MAY_CHANGE, notOfTheTrip,
} from "../src/services/follower.js";
import * as phone from "../../frontend/src/lib/following.ts";

const FOLLOWED = "cfollowedtrip0000000000001"; // the trip they follow from home
const OWN = "cowntrip00000000000000002"; // a trip they travelled on themselves

/** One request through the gate: what the phone got back, and whether the route was reached */
async function ask(method: string, path: string, opts: { who?: string; answer?: unknown } = {}) {
  const out: { status: number; body: any; reached: boolean; following?: boolean } = { status: 200, body: undefined, reached: false };
  const res: any = { status(n: number) { out.status = n; return res; }, json(b: unknown) { out.body = b; return res; } };
  const req: any = { method, path, originalUrl: `/api${path}`, headers: opts.who ? { authorization: `Bearer ${opts.who}` } : {} };
  await followerGate(req, res, () => { out.reached = true; out.following = followerRequest()?.following; if (opts.answer !== undefined) res.json(opts.answer); });
  return out;
}

beforeEach(() => {
  members.mockReset(); current.mockReset();
  members.mockResolvedValue([{ tripId: FOLLOWED, role: "follower" }, { tripId: OWN, role: "member" }]);
  current.mockResolvedValue(FOLLOWED);
});

describe("following from home: what a follower's taps reach", () => {
  it("they open Home, a day and the weather: the plan is theirs to read", async () => {
    for (const path of [`/trips/${FOLLOWED}`, `/guide/trip/${FOLLOWED}`, `/weather/days/${FOLLOWED}`, "/trips", "/auth/me", `/people/${FOLLOWED}`]) {
      const r = await ask("GET", path, { who: "t1" });
      expect([path, r.reached, r.status]).toEqual([path, true, 200]);
      expect(r.following).toBe(true);
    }
  });

  it("a paper, a booking, Budget, a note, a phrase card: refused in plain words, the route never reached", async () => {
    for (const path of [`/papers/${FOLLOWED}`, `/traveler-documents?tripId=${FOLLOWED}`.split("?")[0], "/vault", `/expenses/${FOLLOWED}`, `/reservations/trip/${FOLLOWED}`, `/trip-notes/${FOLLOWED}`, `/phrases/${FOLLOWED}`, "/tell-ken", `/maybes/${FOLLOWED}`]) {
      const r = await ask("GET", path, { who: "t1" });
      expect([path, r.reached, r.status]).toEqual([path, false, 403]);
      expect(r.body).toEqual({ error: FOLLOWER_REFUSAL, following: true });
    }
  });

  // (Batch 221: Ken, Dec 18 2026, "yes to andy and Julie". The photos route answers them only what Ken and Larisa
  // shared: backend tests/follower-photos.test.ts. Adding, sharing, keeping back and deleting stay refused here.)
  it("the trip's photos list is reached, and the route decides what is in it; any change to a photo is refused", async () => {
    const r = await ask("GET", `/trip-photos/trip/${FOLLOWED}`, { who: "t1" });
    expect([r.reached, r.status, r.following]).toEqual([true, 200, true]);
    for (const [method, path] of [["POST", `/trip-photos/trip/${FOLLOWED}`], ["PATCH", `/trip-photos/trip/${FOLLOWED}/share`], ["PATCH", "/trip-photos/p1"], ["DELETE", "/trip-photos/p1"]]) {
      const w = await ask(method, path, { who: "t1" });
      expect([method, path, w.reached, w.status]).toEqual([method, path, false, 403]);
    }
    expect(followerRefuses("GET", "/trip-photos/trip/x")).toBe(false);
    expect(followerRefuses("PATCH", "/trip-photos/trip/x/share")).toBe(true);
  });

  // (Batch 222: a reaction is a follower's ONLY new write; the photos route decides which photos they may react to —
  // backend tests/follower-photo-reactions.test.ts. Words, and saying when they last looked, stay refused here.)
  it("a reaction to a photo is reached; words under a photo, removing words, and the seen stamp are refused", async () => {
    for (const [method, path] of [["PUT", "/trip-photos/p1/reaction"], ["DELETE", "/trip-photos/p1/reaction"]]) {
      const w = await ask(method, path, { who: "t1" });
      expect([method, path, w.reached]).toEqual([method, path, true]);
    }
    for (const [method, path] of [["POST", "/trip-photos/p1/words"], ["DELETE", "/trip-photos/words/w1"], ["POST", "/trip-photos/seen"], ["PUT", "/trip-photos/p1/reaction/extra"], ["PUT", "/trip-photos/trip/x/reaction/y"]]) {
      const w = await ask(method, path, { who: "t1" });
      expect([method, path, w.reached, w.status]).toEqual([method, path, false, 403]);
    }
    expect(followerRefuses("PUT", "/trip-photos/p1/reaction")).toBe(false);
    expect(followerRefuses("DELETE", "/trip-photos/p1/reaction/")).toBe(false);
    expect(followerRefuses("POST", "/trip-photos/p1/reaction")).toBe(false);
    expect(followerRefuses("POST", "/trip-photos/p1/words")).toBe(true);
  });

  it("nothing of the trip's can be changed from home; their own Wander can", async () => {
    for (const [method, path] of [["POST", "/trip-notes"], ["POST", "/expenses"], ["PATCH", `/trips/${FOLLOWED}`], ["DELETE", `/guide/items/abc`], ["POST", `/trips/${FOLLOWED}/invite`], ["PUT", "/phrases/prefs"], ["POST", "/eggs/found"]]) {
      const r = await ask(method, path, { who: "t1" });
      expect([method, path, r.reached, r.status]).toEqual([method, path, false, 403]);
    }
    for (const [method, path] of [["POST", "/auth/passkey/register-options"], ["POST", "/chat"], ["POST", `/trips/${OWN}/activate`], ["POST", `/trips/${FOLLOWED}/activate`], ["POST", "/push/subscribe"], ["POST", "/phone-reports"], ["POST", "/alerts/a1/seen"], ["POST", "/place-photos/lookup"]]) {
      const r = await ask(method, path, { who: "t1" });
      expect([method, path, r.reached]).toEqual([method, path, true]);
    }
  });

  it("whatever a route answers them, its booking codes and prices are not sent, and the route's own object is untouched", async () => {
    const kept = { items: [{ title: "Flight to Hanoi", confirmation: "AB12CD", cost: 420, detail: "Confirmation: AB12CD. Gate closes 7:40 PM." }], stays: [{ hotel: "Hotel by the lake", confirmationNumber: "9981", priceAmount: 300, paidBy: "Ken" }] };
    const r = await ask("GET", `/guide/trip/${FOLLOWED}`, { who: "t1", answer: kept });
    expect(r.body).toEqual({ items: [{ title: "Flight to Hanoi", detail: "Confirmation: …. Gate closes 7:40 PM." }], stays: [{ hotel: "Hotel by the lake" }] });
    expect(kept.items[0].confirmation).toBe("AB12CD");
    expect(kept.stays[0].priceAmount).toBe(300);
  });

  it("the trip they travelled on themselves stays whole while their Wander is on the one they follow", async () => {
    const own = { items: [{ title: "Train to Kyoto", confirmation: "ZX9", cost: 90 }] };
    const r = await ask("GET", `/expenses/${OWN}`, { who: "t1", answer: own });
    expect([r.reached, r.status, r.following]).toEqual([true, 200, undefined]);
    expect(r.body).toBe(own);
    expect((await ask("POST", `/trip-notes/${OWN}`, { who: "t1" })).reached).toBe(true);
  });

  it("the followed trip stays read-only while their Wander is on another trip", async () => {
    current.mockResolvedValue(OWN);
    expect((await ask("GET", `/papers/${FOLLOWED}`, { who: "t1" })).status).toBe(403);
    expect((await ask("POST", `/trips/${FOLLOWED}/invite`, { who: "t1" })).status).toBe(403);
    // an address that names no trip goes by the trip their Wander is on: their own
    expect((await ask("GET", "/vault", { who: "t1" })).reached).toBe(true);
    expect((await ask("POST", "/trip-notes", { who: "t1" })).reached).toBe(true);
  });

  it("someone who follows no trip is never touched: one read, every route reached, answers as the route gave them", async () => {
    members.mockResolvedValue([{ tripId: OWN, role: "member" }, { tripId: FOLLOWED, role: "planner" }]);
    const body = { confirmation: "AB12CD" };
    const r = await ask("GET", `/papers/${FOLLOWED}`, { who: "t2", answer: body });
    expect([r.reached, r.following, r.body]).toEqual([true, undefined, body]);
    expect(current).not.toHaveBeenCalled();
    expect((await ask("POST", "/expenses", { who: "t2" })).reached).toBe(true);
  });

  it("signed out, or the lookup fails: the gate steps aside and the route's own checks answer", async () => {
    expect((await ask("GET", `/papers/${FOLLOWED}`)).reached).toBe(true);
    expect(members).not.toHaveBeenCalled();
    members.mockRejectedValue(new Error("database away"));
    expect((await ask("GET", `/papers/${FOLLOWED}`, { who: "t1" })).reached).toBe(true);
  });
});

describe("following from home: the rule, in one place and held alike on the phone", () => {
  it("the phone's two lists are the server's own", () => {
    expect(phone.NEVER_READ.source).toBe(NEVER_READ.source);
    expect(phone.MAY_CHANGE.map((r) => r.source)).toEqual(MAY_CHANGE.map((r) => r.source));
    expect(phone.FOLLOWER_REFUSAL).toBe(FOLLOWER_REFUSAL);
  });

  it("reads: the plan yes, what is kept back no; changes: only their own Wander", () => {
    expect(followerRefuses("GET", "/guide/trip/x")).toBe(false);
    expect(followerRefuses("GET", "/weather/days/x/")).toBe(false);
    expect(followerRefuses("GET", "/papers")).toBe(true);
    expect(followerRefuses("GET", "/papers/x/")).toBe(true);
    expect(followerRefuses("HEAD", "/expenses/x")).toBe(true);
    expect(followerRefuses("GET", "/paperwork")).toBe(false); // only the whole word
    expect(followerRefuses("POST", "/guide/items")).toBe(true);
    expect(followerRefuses("POST", "/trips/x/activate")).toBe(false);
    expect(followerRefuses("POST", "/trips/x/activate/more")).toBe(true);
    expect(followerRefuses("POST", "/alerts/a1/dismiss")).toBe(true);
  });

  it("a follower is in no list of who is on the trip", () => {
    expect(notOfTheTrip({ role: "follower" })).toBe(true);
    expect(notOfTheTrip({ role: "member" })).toBe(false);
    expect(notOfTheTrip({ role: "owner" })).toBe(false);
  });
});

describe("following from home: booking codes and prices", () => {
  it("fields that hold a code, a price or who paid are dropped at any depth; everything else stays", () => {
    const day = { date: "2026-12-20", items: [{ title: "Dinner", time: "8:45 PM", bookingReference: "R-7781", totalCost: 120, people: [{ name: "Ken", amount: 60 }] }], when: new Date("2026-12-20T00:00:00Z") };
    const out = withoutBookings(JSON.parse(JSON.stringify(day)));
    expect(out).toEqual({ date: "2026-12-20", items: [{ title: "Dinner", time: "8:45 PM", people: [{ name: "Ken" }] }], when: "2026-12-20T00:00:00.000Z" });
  });

  it("the plan's deadlines are dropped: a cancel-by date is a booking's, for the travelers", () => {
    const plan = { items: [{ kind: "event", title: "Dinner" }, { kind: "deadline", title: "Free cancellation ends · Hanoi Solis Hotel" }, { kind: "stay", title: "Hanoi Solis Hotel" }] };
    expect(withoutBookings(JSON.parse(JSON.stringify(plan)))).toEqual({ items: [{ kind: "event", title: "Dinner" }, { kind: "stay", title: "Hanoi Solis Hotel" }] });
  });

  it("a code said in words goes and the words stay", () => {
    expect(withoutCodes("Confirmation: AB12CD")).toBe("Confirmation: …");
    expect(withoutCodes("booking ref 4471902, two rooms")).toBe("booking ref …, two rooms");
    expect(withoutCodes("PNR: KXJQRT")).toBe("PNR: …");
    expect(withoutCodes("Confirmation # 55-1029 for the driver")).toBe("Confirmation # … for the driver");
    expect(withoutCodes("e-ticket number 2201234567890")).toBe("e-ticket number …");
  });

  it("words that only look like one are left as written", () => {
    for (const s of ["Confirmation needed by Friday", "reservation at 8:45 PM", "booking 2026-12-20", "Confirmation 2026-12-20 from the hotel", "Ticket office opens at 9", "Flight VN 255 lands 9:10 PM", "Meet in the lobby at 7:30"]) expect(withoutCodes(s)).toBe(s);
  });
});

describe("following from home: a day's summary, read about them", () => {
  it("your is their, and a sentence that sends the reader to a booking is left out with the gap it was about", () => {
    expect(summaryForFollower("Pick-up is at 8:00 AM at your hotel. The plan has no meeting place for it. Look in the booking confirmation."))
      .toBe("Pick-up is at 8:00 AM at their hotel.");
    expect(summaryForFollower("Your day starts late. Check in the confirmation for the pier.")).toBe("Their day starts late.");
    expect(summaryForFollower("A free morning, then the cooking class at 3 PM.")).toBe("A free morning, then the cooking class at 3 PM.");
    expect(summaryForFollower("The plan has no time for it.")).toBe("");
  });
});

describe("following from home: Scout", () => {
  it("is not offered to a follower until its paid check has Ken's yes", () => {
    const was = process.env.FOLLOWER_SCOUT;
    delete process.env.FOLLOWER_SCOUT;
    expect(followerScoutOn()).toBe(false);
    process.env.FOLLOWER_SCOUT = "on";
    expect(followerScoutOn()).toBe(true);
    if (was === undefined) delete process.env.FOLLOWER_SCOUT; else process.env.FOLLOWER_SCOUT = was;
  });

  it("the tools it may run for them only read the plan, a place, the weather or the web", () => {
    for (const t of FOLLOWER_TOOLS) expect(t).toMatch(/^(get_|search_|lookup_|directions$|show_in_wander$|convert_money$|web_)/);
    for (const t of ["add_note", "add_phrase", "add_expense", "tell_ken", "get_reservations", "get_papers", "add_todo", "remember"]) expect(FOLLOWER_TOOLS.has(t)).toBe(false);
  });

  it("its rule names who asks, whose itinerary, the trip's clock, and what is never given", () => {
    const line = followerScoutLine("Andy", ["Ken", "Larisa"], "Sunday, Dec 20, 8:00 PM in Vietnam");
    expect(line).toContain("Andy is NOT on this trip");
    expect(line).toContain("following Ken and Larisa's trip");
    expect(line).toContain("On the trip it is now Sunday, Dec 20, 8:00 PM in Vietnam");
    expect(line).toContain("Answer ONLY about the travel itinerary of Ken and Larisa");
    expect(line).toMatch(/NEVER give Andy: a booking or confirmation code/);
    expect(line).toMatch(/a price, a payment or who owes what/);
  });
});
