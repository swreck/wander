/**
 * The hotel's phone on the night's card (Dec 3 2026). The plan writes it once, on the stay's check-in line
 * ("Phone: +84…"); the card of every night there reads it from that line. Pure function read straight from
 * frontend/src, as the other *-phone tests do. Made-up people, hotels and numbers.
 */
import { describe, it, expect } from "vitest";

const G = await import("../../frontend/src/lib/guideDisplay.ts");

const stay = (o: Record<string, unknown>) => ({ id: String(o.planKey), name: "Lantern House Hotel", checkInDate: "2026-12-20T00:00:00.000Z", checkOutDate: "2026-12-25T00:00:00.000Z", forWhom: "Pat", ...o }) as any;
const row = (o: Record<string, unknown>) => ({ id: String(o.sourceRef), kind: "checkin", title: "Check in · Lantern House Hotel", detail: null, date: "2026-12-20T00:00:00.000Z", ...o }) as any;

const pats = stay({ planKey: "lantern" });
const sams = stay({ planKey: "lantern-sam", forWhom: "Sam" });
const items = [
  row({ sourceRef: "plan:stay:lantern:in", detail: "Room: Suite with Balcony\nPhone: +84123456789\nWas the Harbor Inn." }),
  row({ sourceRef: "plan:stay:lantern:out", kind: "checkout", title: "Check out · Lantern House Hotel", detail: "Phone: +84000000000" }),
  row({ sourceRef: "plan:stay:lantern-sam:in", detail: "Tentative" }),
  row({ sourceRef: "plan:stay:harbor:in", title: "Check in · Harbor Inn", detail: "Phone: +81-3-1234-5678" }),
];

describe("the hotel's phone, for the night's card", () => {
  it("is the number on that stay's own check-in line", () => {
    // (Batch 171: a Vietnamese number written as one run of digits is spaced the way it is said)
    expect(G.stayPhone(pats, items)).toBe("+84 123 456 789");
  });
  it("keeps a number as the plan wrote it", () => {
    expect(G.stayPhone(stay({ planKey: "harbor", name: "Harbor Inn" }), items)).toBe("+81-3-1234-5678");
  });
  it("is nothing when the check-in line has no phone: never another stay's", () => {
    expect(G.stayPhone(sams, items)).toBeNull();
  });
  it("is nothing for a stay the plan did not write (Japan's Guide), or with no check-in line", () => {
    expect(G.stayPhone(stay({ planKey: null }), items)).toBeNull();
    expect(G.stayPhone(stay({ planKey: "nowhere" }), items)).toBeNull();
  });
  it("a tap dials it: the card's words split into the label and a number to call", () => {
    const parts = G.withPhoneLinks(`Phone: ${G.stayPhone(pats, items)}`);
    expect(parts).toEqual([{ text: "Phone: " }, { text: "+84 123 456 789", tel: "+84123456789" }]);
  });
});
