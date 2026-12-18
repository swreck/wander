/**
 * Two parties in one hotel, and a stay the plan holds as tentative (Dec 3 2026). Pure functions read straight from
 * frontend/src, as the other *-phone tests do. Made-up people and hotels.
 *
 * What a person saw before the fix, on the morning both parties left the same hotel:
 *   "Check out · Lantern House Hotel or Lantern House Hotel (the plan lists both)"
 */
import { describe, it, expect } from "vitest";

const G = await import("../../frontend/src/lib/guideDisplay.ts");

const stay = (o: Record<string, unknown>) => ({ id: String(o.planKey), name: "Lantern House Hotel", checkInDate: "2026-12-20T00:00:00.000Z", checkOutDate: "2026-12-25T00:00:00.000Z", forWhom: "Pat", tentative: false, ...o }) as any;
const row = (o: Record<string, unknown>) => ({ id: "r", kind: "checkout", title: "Check out · Lantern House Hotel", detail: null, date: "2026-12-25T00:00:00.000Z", ...o }) as any;

const pats = stay({ planKey: "lantern", forWhom: "Pat" });
const sams = stay({ planKey: "lantern-sam", forWhom: "Sam", checkInDate: "2026-12-21T00:00:00.000Z", tentative: true });
const other = stay({ planKey: "harbor", name: "Harbor Inn", forWhom: "Sam" });

describe("two parties leaving the same hotel are one place", () => {
  it("leavingOn gives the hotel once", () => {
    const left = G.leavingOn([pats, sams], "2026-12-25");
    expect(left.map((s: any) => s.name)).toEqual(["Lantern House Hotel"]);
  });
  it("the check-out row keeps its own title: no 'or', no 'lists both'", () => {
    const t = G.itemTitle(row({ sourceRef: "plan:stay:lantern:out" }), [pats, sams], "2026-12-25");
    expect(t).toBe("Check out · Lantern House Hotel");
  });
  it("a name that differs only in capitals or spaces at its ends is the same hotel", () => {
    expect(G.leavingOn([pats, stay({ planKey: "x", name: " lantern house hotel " })], "2026-12-25")).toHaveLength(1);
  });
  it("two different hotels left on one morning are still both named, as before", () => {
    const t = G.itemTitle(row({}), [pats, other], "2026-12-25");
    expect(t).toMatch(/^Check out · Lantern House Hotel or Harbor Inn \(the (plan|Guide) lists both\)$/);
    expect(G.leavingOn([pats, other], "2026-12-25")).toHaveLength(2);
  });
  it("a stay that leaves on another day is not counted", () => {
    expect(G.leavingOn([pats, stay({ planKey: "y", name: "Harbor Inn", checkOutDate: "2026-12-26T00:00:00.000Z" })], "2026-12-25")).toHaveLength(1);
  });
});

describe("a tentative stay's check-in and check-out say so beside the hotel's name", () => {
  const stays = [pats, sams];
  it("its check-in row ends '(tentative)', and the name before it is the hotel's own", () => {
    const t = G.itemTitle(row({ kind: "checkin", title: "Check in · Lantern House Hotel", sourceRef: "plan:stay:lantern-sam:in", date: "2026-12-21T00:00:00.000Z" }), stays, "2026-12-21");
    expect(t).toBe("Check in · Lantern House Hotel (tentative)");
  });
  it("its check-out row ends '(tentative)'", () => {
    expect(G.itemTitle(row({ sourceRef: "plan:stay:lantern-sam:out" }), stays, "2026-12-25")).toBe("Check out · Lantern House Hotel (tentative)");
  });
  it("the other party's rows at the same hotel are not marked", () => {
    expect(G.itemTitle(row({ kind: "checkin", title: "Check in · Lantern House Hotel", sourceRef: "plan:stay:lantern:in", date: "2026-12-20T00:00:00.000Z" }), stays, "2026-12-20")).toBe("Check in · Lantern House Hotel");
    expect(G.itemTitle(row({ sourceRef: "plan:stay:lantern:out" }), stays, "2026-12-25")).toBe("Check out · Lantern House Hotel");
  });
  it("a row with no link to a stay, and a row of any other kind, is never marked", () => {
    expect(G.tentativeRow(row({ sourceRef: null }), stays)).toBe(false);
    expect(G.tentativeRow(row({ sourceRef: "plan:leg:lantern-sam" }), stays)).toBe(false);
    expect(G.tentativeRow(row({ sourceRef: "Itinerary (row 12)" }), stays)).toBe(false);
  });
  it("once the stay is no longer tentative the mark goes", () => {
    const settled = [pats, { ...sams, tentative: false }];
    expect(G.itemTitle(row({ sourceRef: "plan:stay:lantern-sam:out" }), settled, "2026-12-25")).toBe("Check out · Lantern House Hotel");
  });
});

// Batch 213 (Dec 17 2026). What three parties saw on the morning three bookings left one hotel: its check-out three times.
describe("several bookings at one hotel, in or out on one day, are one row of that day", () => {
  const lees = stay({ planKey: "lantern-lee", forWhom: "Lee & Robin" });
  const stays = [pats, sams, lees];
  const out = (who: string, key: string, more: Record<string, unknown> = {}) => row({ id: key, forWhom: who, sourceRef: `plan:stay:${key}:out`, ...more });
  const three = [out("Pat", "lantern"), out("Sam", "lantern-sam"), out("Lee & Robin", "lantern-lee")];
  const lunch = row({ id: "lunch", kind: "meal", title: "Lunch", forWhom: "Pat" });
  it("the reader in the first booking: their own row, the others named once, tentative beside its own people", () => {
    const got = G.oneRowEachHotel([...three, lunch], stays, "Pat");
    expect(got.map((i: any) => i.id)).toEqual(["lantern", "lunch"]);
    expect(got[0].detail).toBe("Also checking out: Sam (tentative); Lee & Robin");
  });
  it("the reader in a later booking: that row is the one kept", () => {
    const got = G.oneRowEachHotel([lunch, ...three], stays, "Robin");
    expect(got.map((i: any) => i.id)).toEqual(["lunch", "lantern-lee"]);
    expect(got[1].detail).toBe("Also checking out: Pat; Sam (tentative)");
  });
  it("the reader whose own booking is the tentative one: the mark stays off the line about the others", () => {
    const got = G.oneRowEachHotel(three, stays, "Sam");
    expect(got).toHaveLength(1);
    expect(G.itemTitle(got[0], stays, "2026-12-25")).toBe("Check out · Lantern House Hotel (tentative)");
    expect(got[0].detail).toBe("Also checking out: Pat; Lee & Robin");
  });
  it("a reader in none of them, or no reader: the first row, naming the rest", () => {
    const got = G.oneRowEachHotel(three, stays, "Dana");
    expect(got.map((i: any) => i.id)).toEqual(["lantern"]);
    expect(got[0].detail).toBe("Also checking out: Sam (tentative); Lee & Robin");
    expect(G.oneRowEachHotel(three, stays, null)).toHaveLength(1);
  });
  it("the row's own words stay first", () => {
    const got = G.oneRowEachHotel([out("Pat", "lantern", { detail: "Bags can stay at the desk." }), out("Sam", "lantern-sam")], stays, "Pat");
    expect(got[0].detail).toBe("Bags can stay at the desk.\nAlso checking out: Sam (tentative)");
  });
  it("one booking, another hotel, another day, a check-in beside a check-out, and a row naming no one are left alone", () => {
    const one = [out("Pat", "lantern"), lunch];
    expect(G.oneRowEachHotel(one, stays, "Pat")).toBe(one);
    const mixed = [
      out("Pat", "lantern"),
      out("Sam", "harbor", { title: "Check out · Harbor Inn" }),
      out("Sam", "lantern-sam", { date: "2026-12-26T00:00:00.000Z" }),
      row({ id: "in", kind: "checkin", forWhom: "Lee & Robin" }),
      row({ id: "bare" }), row({ id: "all", forWhom: "Everyone" }),
    ];
    expect(G.oneRowEachHotel(mixed, stays, "Pat")).toBe(mixed);
    expect(G.oneRowEachHotel([], stays, "Pat")).toEqual([]);
  });
  it("check-ins say 'Also checking in', and a name that differs only in capitals is the same hotel", () => {
    const ins = [row({ id: "a", kind: "checkin", title: "Check in · Lantern House Hotel", forWhom: "Pat" }), row({ id: "b", kind: "checkin", title: "check in · lantern house hotel ", forWhom: "Lee & Robin" })];
    const got = G.oneRowEachHotel(ins, stays, "Lee");
    expect(got.map((i: any) => i.id)).toEqual(["b"]);
    expect(got[0].detail).toBe("Also checking in: Pat");
  });
  it("run twice it changes nothing more, and the rows it was given are untouched", () => {
    const once = G.oneRowEachHotel(three, stays, "Pat");
    expect(G.oneRowEachHotel(once, stays, "Pat")).toBe(once);
    expect(three.map((i: any) => i.detail)).toEqual([null, null, null]);
  });
});
