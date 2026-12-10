// Batch 162 (Dec 9 2026), the learning walk's plan, item 3: a card that has finished hands the rest of the visit to one
// other ask. Before this batch a new person's first visit went to "Set up Face ID", every other ask found the visit
// taken for 20 minutes, and the tour's offer waited for a second open.
//
// The answers were written from lib/visitAsks.ts's own sentence before running: "Only `to` may take it; every other ask
// still finds the visit taken. Nothing happens unless `from` holds the visit now."
// (No phone storage here, so the rule runs on the page's own memory, as it does in a private window. Each test starts
// more than a visit after the one before.)
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { visitAsk, takeVisitAsk, passVisitAsk } from "../../frontend/src/lib/visitAsks";

const MIN = 60_000;
const T0 = Date.parse("2026-12-09T09:00:00-08:00");
const read = (p: string) => fs.readFileSync(path.resolve(__dirname, p), "utf-8");

describe("one ask per visit, and a card that hands it on", () => {
  it("as before: the first ask has the visit, and no other ask may take it for 20 minutes", () => {
    const t = T0;
    expect(visitAsk(t)).toBeNull();
    expect(takeVisitAsk("faceid", t)).toBe(true);
    expect(takeVisitAsk("tour", t + MIN)).toBe(false);
    expect(takeVisitAsk("egg", t + MIN)).toBe(false);
    expect(visitAsk(t + 19 * MIN)).toBe("faceid");
    expect(visitAsk(t + 20 * MIN)).toBeNull();
  });
  it("the Face ID card hands the visit to the tour: the tour may take it, the day's mint may not", () => {
    const t = T0 + 60 * MIN;
    expect(takeVisitAsk("faceid", t)).toBe(true);
    expect(passVisitAsk("faceid", "tour", t + MIN)).toBe(true);
    expect(visitAsk(t + MIN)).toBe("faceid");
    expect(takeVisitAsk("egg", t + MIN)).toBe(false);
    expect(takeVisitAsk("tour", t + 2 * MIN)).toBe(true);
    expect(visitAsk(t + 2 * MIN)).toBe("tour");
    expect(takeVisitAsk("egg", t + 3 * MIN)).toBe(false);
  });
  it("the tour, once it has the visit, hands it to no one by itself: the pass was for one ask", () => {
    const t = T0 + 120 * MIN;
    takeVisitAsk("faceid", t);
    passVisitAsk("faceid", "tour", t);
    takeVisitAsk("tour", t);
    expect(takeVisitAsk("faceid", t + MIN)).toBe(false);
    expect(takeVisitAsk("egg", t + MIN)).toBe(false);
  });
  it("nothing happens unless the one passing holds the visit: no one holds it", () => {
    const t = T0 + 180 * MIN;
    expect(passVisitAsk("faceid", "tour", t)).toBe(false);
    expect(visitAsk(t)).toBeNull();
  });
  it("nothing happens unless the one passing holds the visit: the leaving card holds it, and the tour still waits", () => {
    const t = T0 + 240 * MIN;
    expect(takeVisitAsk("leaving", t)).toBe(true);
    expect(passVisitAsk("faceid", "tour", t + MIN)).toBe(false);
    expect(takeVisitAsk("tour", t + MIN)).toBe(false);
    expect(visitAsk(t + MIN)).toBe("leaving");
  });
  it("a pass doesn't lengthen the visit: 20 minutes after the card took it, the visit is over for everyone", () => {
    const t = T0 + 300 * MIN;
    takeVisitAsk("faceid", t);
    expect(passVisitAsk("faceid", "tour", t + 19 * MIN)).toBe(true);
    expect(visitAsk(t + 19 * MIN)).toBe("faceid");
    expect(visitAsk(t + 20 * MIN)).toBeNull();
    expect(takeVisitAsk("egg", t + 20 * MIN)).toBe(true);
  });
});

describe("the cards read it (Batch 162)", () => {
  it("\"Not now\" on the Home Screen card and on the Face ID card each hand the visit to the tour", () => {
    expect(read("../../frontend/src/components/AddToHomeScreen.tsx")).toMatch(/passVisitAsk\("faceid", "tour"\);/);
    expect(read("../../frontend/src/components/FaceIdSetup.tsx")).toMatch(/if \(variant === "card"\) passVisitAsk\("faceid", "tour"\);/);
  });
  it("Face ID set up: the visit goes to the tour only when the Home Screen card isn't coming next", () => {
    expect(read("../../frontend/src/components/FaceIdSetup.tsx")).toMatch(/if \(variant === "card" && !homeScreenCardDue\(\)\) passVisitAsk\("faceid", "tour"\);/);
  });
  it("the tour's offer looks again when a card hands the visit on", () => {
    const w = read("../../frontend/src/components/WelcomeOnce.tsx");
    expect(w).toMatch(/window\.addEventListener\(VISIT_ASK_PASSED, on\);/);
    expect(w).toMatch(/window\.removeEventListener\(VISIT_ASK_PASSED, on\);/);
  });
});
