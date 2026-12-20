// Batch 162 (Dec 9 2026), the learning walk's plan, item 3: the day's mint waits for the tour's offer. Before this
// batch a new person's first open went to the Face ID card and then to the day's mint, so "Want a quick look around?"
// was met only on a second open, and one of two walkers never met it on arrival.
//
// The answers were written from the plan's sentence before running: the mint holds back until the offer has been
// answered once ("Show me around", "Next time" and "No thanks" each count), and never for more than 20 minutes from
// the first time this phone held one back.
import { describe, it, expect, afterEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { mintWaits, mintWaitsForTour, MINT_WAITS_AT_MOST, TOUR_OFFER_OPEN, tourKey, offerUp, offerAnswered, offerLeftOpen, OFFER_STAYS_OPEN } from "../../frontend/src/lib/tourOffer";

const MIN = 60_000;
const T0 = Date.parse("2026-12-09T09:00:00-08:00");
const read = (p: string) => fs.readFileSync(path.resolve(__dirname, p), "utf-8");

describe("whether the day's mint holds back", () => {
  it("a new person, nothing known of the tour on this phone yet: it waits", () => {
    expect(mintWaits(null, false, null, T0)).toBe(true);
  });
  it("the tour's record is here and no offer has been made: it waits", () => {
    expect(mintWaits({ offers: 0 }, false, null, T0)).toBe(true);
  });
  it("the offer is on Home, not yet answered: it waits", () => {
    expect(mintWaits({ offers: 1 }, true, T0, T0 + MIN)).toBe(true);
  });
  it("\"Next time\": the offer was made once and is closed, so the mint shows", () => {
    expect(mintWaits({ offers: 1 }, false, T0, T0 + MIN)).toBe(false);
  });
  it("\"Show me around\" and \"No thanks\": the mint shows", () => {
    expect(mintWaits({ offers: 1, status: "taken" }, false, T0, T0 + MIN)).toBe(false);
    expect(mintWaits({ offers: 1, status: "declined" }, false, T0, T0 + MIN)).toBe(false);
  });
  it("someone who answered the tour long ago (Larisa took it, Andy declined) never waits, first wait or not", () => {
    expect(mintWaits({ offers: 2, status: "taken" }, false, null, T0)).toBe(false);
    expect(mintWaits({ offers: 3, status: "declined" }, false, null, T0)).toBe(false);
  });
  it("someone offered it before who never answered (Ken, Julie: three offers) doesn't wait", () => {
    expect(mintWaits({ offers: 3 }, false, null, T0)).toBe(false);
  });
  it("the wait ends 20 minutes after this phone first held a mint back, whatever the offer did", () => {
    expect(MINT_WAITS_AT_MOST).toBe(20 * MIN);
    expect(mintWaits(null, false, T0, T0 + 19 * MIN + 59_000)).toBe(true);
    expect(mintWaits(null, false, T0, T0 + 20 * MIN)).toBe(false);
    expect(mintWaits({ offers: 0 }, false, T0, T0 + 3 * 24 * 60 * MIN)).toBe(false);
    // (even with an offer still open on Home: a mint is never lost to an offer that isn't answered)
    expect(mintWaits({ offers: 1 }, true, T0, T0 + 20 * MIN)).toBe(false);
  });
});

describe("the same, read from what the phone keeps", () => {
  const phone = () => {
    const kept = new Map<string, string>(), visit = new Map<string, string>();
    const store = (m: Map<string, string>) => ({ getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); } });
    vi.stubGlobal("localStorage", store(kept));
    vi.stubGlobal("sessionStorage", store(visit));
    return { kept, visit };
  };
  afterEach(() => { vi.unstubAllGlobals(); });

  it("a new person's first open: the mint waits, and the phone keeps when that wait began", () => {
    const { kept } = phone();
    expect(mintWaitsForTour("andy", T0)).toBe(true);
    expect(kept.get("wander:mint-waits-for-tour:andy")).toBe(String(T0));
  });
  it("the wait's start is kept once: a later look doesn't move it, and 20 minutes from the first the mint shows", () => {
    const { kept } = phone();
    mintWaitsForTour("andy", T0);
    expect(mintWaitsForTour("andy", T0 + 10 * MIN)).toBe(true);
    expect(kept.get("wander:mint-waits-for-tour:andy")).toBe(String(T0));
    expect(mintWaitsForTour("andy", T0 + 20 * MIN)).toBe(false);
    expect(mintWaitsForTour("andy", T0 + 2 * 24 * 60 * MIN)).toBe(false);
  });
  it("it is kept per person: a second person on the same phone has a wait of their own", () => {
    phone();
    mintWaitsForTour("andy", T0);
    expect(mintWaitsForTour("andy", T0 + 21 * MIN)).toBe(false);
    expect(mintWaitsForTour("maya", T0 + 21 * MIN)).toBe(true);
  });
  it("the offer open on Home: it waits; answered with \"Next time\" (one offer, closed): it shows", () => {
    const { kept, visit } = phone();
    kept.set(tourKey("andy"), JSON.stringify({ offers: 1 }));
    visit.set(TOUR_OFFER_OPEN, "1");
    expect(mintWaitsForTour("andy", T0)).toBe(true);
    visit.delete(TOUR_OFFER_OPEN);
    expect(mintWaitsForTour("andy", T0 + MIN)).toBe(false);
  });
  // The walk of Batch 162 (Dec 9 2026, the fresh agent as a new person): they closed Safari on the offer without tapping a
  // button; a minute later the day's mint came in its place and the offer was gone for the day.
  it("Wander closed on an unanswered offer: a minute later it is still open on this phone, and the mint waits", () => {
    const { kept, visit } = phone();
    expect(mintWaitsForTour("julie", T0)).toBe(true);
    kept.set(tourKey("julie"), JSON.stringify({ offers: 1, lastAt: new Date(T0 + 1000).toISOString() }));
    visit.set(TOUR_OFFER_OPEN, "1");
    offerUp("julie", T0 + 1000);
    visit.clear();
    expect(offerLeftOpen("julie", T0 + MIN)).toBe(true);
    expect(mintWaitsForTour("julie", T0 + MIN)).toBe(true);
  });
  it("…until a button is tapped: then it is answered, and the mint shows", () => {
    const { kept } = phone();
    kept.set(tourKey("julie"), JSON.stringify({ offers: 1, lastAt: new Date(T0).toISOString() }));
    offerUp("julie", T0);
    offerAnswered("julie");
    expect(offerLeftOpen("julie", T0 + MIN)).toBe(false);
    expect(mintWaitsForTour("julie", T0 + MIN)).toBe(false);
  });
  it("…and for 12 hours only: after that it is a new offer's turn, and the mint doesn't wait on the old one", () => {
    const { kept } = phone();
    kept.set(tourKey("julie"), JSON.stringify({ offers: 1, lastAt: new Date(T0).toISOString() }));
    offerUp("julie", T0);
    expect(offerLeftOpen("julie", T0 + OFFER_STAYS_OPEN - MIN)).toBe(true);
    expect(offerLeftOpen("julie", T0 + OFFER_STAYS_OPEN)).toBe(false);
    expect(mintWaitsForTour("julie", T0 + OFFER_STAYS_OPEN)).toBe(false);
  });
  it("…and never past the 20 minutes: 25 minutes after the mint first waited, it shows with the offer still open", () => {
    const { kept } = phone();
    expect(mintWaitsForTour("julie", T0)).toBe(true);
    kept.set(tourKey("julie"), JSON.stringify({ offers: 1, lastAt: new Date(T0).toISOString() }));
    offerUp("julie", T0);
    expect(mintWaitsForTour("julie", T0 + 25 * MIN)).toBe(false);
  });
  it("it is kept per person, and no one signed in has none", () => {
    phone();
    offerUp("julie", T0);
    expect(offerLeftOpen("andy", T0 + MIN)).toBe(false);
    expect(offerLeftOpen(null, T0 + MIN)).toBe(false);
  });
  it("someone who answered the tour: the mint shows, and the phone keeps no wait", () => {
    const { kept } = phone();
    kept.set(tourKey("larisa"), JSON.stringify({ offers: 1, status: "taken" }));
    expect(mintWaitsForTour("larisa", T0)).toBe(false);
    expect(kept.has("wander:mint-waits-for-tour:larisa")).toBe(false);
  });
  it("a phone that saw the old one-time welcome card: that was the first offer, so the mint shows", () => {
    const { kept } = phone();
    kept.set("wander:welcome-seen", "1");
    expect(mintWaitsForTour("andy", T0)).toBe(false);
  });
  it("no one signed in: no wait", () => {
    phone();
    expect(mintWaitsForTour(null, T0)).toBe(false);
    expect(mintWaitsForTour(undefined, T0)).toBe(false);
    expect(mintWaitsForTour("", T0)).toBe(false);
  });
  it("a phone that can keep nothing (a private window): the mint shows as it always did", () => {
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } });
    vi.stubGlobal("sessionStorage", { getItem: () => { throw new Error("denied"); } });
    expect(mintWaitsForTour("andy", T0)).toBe(false);
  });
  it("what the phone kept of the tour is unreadable: the mint shows", () => {
    const { kept } = phone();
    kept.set(tourKey("andy"), "{not json");
    expect(mintWaitsForTour("andy", T0)).toBe(false);
  });
});

describe("the cards read it (Batch 162)", () => {
  const egg = read("../../frontend/src/components/EggCard.tsx");
  const welcome = read("../../frontend/src/components/WelcomeOnce.tsx");
  it("the day's mint asks whether to wait, for the person signed in, and looks again when the tour's record changes", () => {
    // (Batch 229: behind the start-simple switch it also gives way to Scout's nightly ask or a tip; switch off, as it was)
    // (Batch 232: and first, never on a person's first two visits to Home)
    expect(egg).toMatch(/const waits = START_SIMPLE\n\s+\? \(\) => !mintMayShow\(homeVisitsSeen\(tripId, me \|\| user\?\.displayName\)\) \|\| \(flow && path\.current !== "\/"\) \|\| mintWaitsForTour\(me\) \|\| /);
    expect(egg).toMatch(/\n\s+: \(\) => mintWaitsForTour\(me\);/);
    expect(egg).toMatch(/window\.addEventListener\(TOUR_CHANGED, seen\);/);
    expect(egg).toMatch(/window\.removeEventListener\(TOUR_CHANGED, seen\)/);
  });
  it("a mint set while the tour is up is hidden from its first frame, so it is recorded as shown only once the tour ends", () => {
    // (Batch 223: coveredNow() is covered() and a moment after, so the same hiding from the first frame)
    expect(egg).toMatch(/setHidden\(coveredNow\(\)\);\n\s+setCard\(\(c\) => c \|\| next\);/);
    expect(egg).toMatch(/const coveredNow = useCallback\(\(\) => \{\n\s+if \(covered\(\)\) \{/);
    expect(egg).toMatch(/const onScreen = START_SIMPLE \? [^\n]* : !!card && !hidden && !blocked;/);
  });
  it("the offer marks itself up and answered, and comes back uncounted when Wander closed on it", () => {
    const src = read("../../frontend/src/components/WelcomeOnce.tsx");
    expect(src).toMatch(/offerUp\(id\);/);
    expect(src).toMatch(/offerAnswered\(id\);/);
    // (Batch 229, behind the start-simple switch: back in its own visit only; switch off, as it was)
    expect(src).toMatch(/const left = START_SIMPLE\n\s+\? [^\n]*offerLeftOpen\(id\) && visitAsk\(\) === "tour"\n\s+: [^\n]*offerLeftOpen\(id\);/);
    expect(src).toMatch(/if \(left\) \{ setShowing\(true\); return; \}/);
  });
  it("the mint, once gone, hands the visit to the tour's offer", () => {
    expect(read("../../frontend/src/components/EggCard.tsx")).toMatch(/passVisitAsk\("egg", "tour"\);/);
  });
  it("the tour's offer says so when its record changes on this phone and when it is answered", () => {
    expect(welcome).toMatch(/function keepLocal\(id: string, t: Tour\) \{[\s\S]{0,200}tourChanged\(\);/);
    expect(welcome).toMatch(/sessionStorage\.removeItem\(TOUR_OFFER_OPEN\)/);
    expect(welcome).toMatch(/else tourChanged\(\);/);
  });
});
