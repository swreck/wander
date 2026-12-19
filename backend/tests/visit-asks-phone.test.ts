// Batch 162 (Dec 9 2026), the learning walk's plan, item 3: a card that has finished hands the rest of the visit to one
// other ask. Before this batch a new person's first visit went to "Set up Face ID", every other ask found the visit
// taken for 20 minutes, and the tour's offer waited for a second open.
//
// The answers were written from lib/visitAsks.ts's own sentence before running: "Only `to` may take it; every other ask
// still finds the visit taken. Nothing happens unless `from` holds the visit now."
// (No phone storage here, so the rule runs on the page's own memory, as it does in a private window. Each test starts
// more than a visit after the one before.)
import { describe, it, expect, afterEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { visitAsk, takeVisitAsk, passVisitAsk } from "../../frontend/src/lib/visitAsks";
import * as tourOffer from "../../frontend/src/lib/tourOffer";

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
  // (Batch 223 changed where these hand the visit: to the tour while one is owed, else to the day's mint)
  it("\"Not now\" on the Home Screen card and on the Face ID card each hand the visit on", () => {
    expect(read("../../frontend/src/components/AddToHomeScreen.tsx")).toMatch(/passVisitAsk\("faceid", askAfterSetup\(user\?\.travelerId\)\);/);
    expect(read("../../frontend/src/components/FaceIdSetup.tsx")).toMatch(/if \(variant === "card"\) passVisitAsk\("faceid", askAfterSetup\(user\?\.travelerId\)\);/);
  });
  it("Face ID set up: the visit is handed on only when the Home Screen card isn't coming next", () => {
    expect(read("../../frontend/src/components/FaceIdSetup.tsx")).toMatch(/if \(variant === "card" && !homeScreenCardDue\(\)\) passVisitAsk\("faceid", askAfterSetup\(user\?\.travelerId\)\);/);
  });
  it("the tour's offer looks again when a card hands the visit on", () => {
    const w = read("../../frontend/src/components/WelcomeOnce.tsx");
    expect(w).toMatch(/window\.addEventListener\(VISIT_ASK_PASSED, on\);/);
    expect(w).toMatch(/window\.removeEventListener\(VISIT_ASK_PASSED, on\);/);
  });
});

// Batch 223 (Dec 18 2026): floating asks never share the screen. Written from the plan (december-plan/start-simple-plan.md,
// "Batch 223") before building. What happened: Ken, tour finished long ago, opened Wander on a phone without his Face ID.
// The Face ID card took the visit as "faceid" and handed it to "tour"; nobody took "tour"; the day's mint called
// takeVisitAsk("egg"), ignored the "no", and showed over the Face ID card's place.
describe("Batch 223: who has the visit after a setup card", () => {
  // (a phone's storage, as lib/tourOffer reads it; each test far from the last, so the page's own memory has lapsed)
  const store = (kv: Record<string, string> = {}) => {
    const m = new Map(Object.entries(kv));
    return { getItem: (k: string) => (m.has(k) ? m.get(k)! : null), setItem: (k: string, v: string) => { m.set(k, String(v)); }, removeItem: (k: string) => { m.delete(k); } };
  };
  const phone = (kept: Record<string, string> = {}) => { vi.stubGlobal("localStorage", store(kept)); vi.stubGlobal("sessionStorage", store()); };
  afterEach(() => { vi.unstubAllGlobals(); });
  const ID = "traveler-1";
  const tourOf = (t: object) => ({ [tourOffer.tourKey(ID)]: JSON.stringify(t) });

  it("Ken, tour finished long ago: Face ID hands the visit to the day's mint, and the mint may take it", () => {
    const t = T0 + 1000 * MIN;
    phone(tourOf({ offers: 3, status: "taken", lastAt: "2026-10-08T04:37:58.512Z" }));
    expect(tourOffer.askAfterSetup(ID, t)).toBe("egg");
    expect(takeVisitAsk("faceid", t)).toBe(true);
    expect(passVisitAsk("faceid", tourOffer.askAfterSetup(ID, t), t + MIN)).toBe(true);
    expect(takeVisitAsk("tour", t + MIN)).toBe(false);
    expect(takeVisitAsk("egg", t + MIN)).toBe(true);
    expect(visitAsk(t + MIN)).toBe("egg");
  });
  it("offered three times and never answered (as Ken's record reads): the mint, not the tour", () => {
    phone(tourOf({ offers: 3, lastAt: "2026-10-08T04:37:58.512Z" }));
    expect(tourOffer.askAfterSetup(ID, T0 + 1100 * MIN)).toBe("egg");
  });
  it("\"Next time\" tapped once: the mint, not the tour", () => {
    phone(tourOf({ offers: 1, lastAt: "2026-12-18T10:00:00.000Z" }));
    expect(tourOffer.askAfterSetup(ID, T0 + 1200 * MIN)).toBe("egg");
  });
  it("a brand-new person, the tour never offered: Face ID hands the visit to the tour, and the mint may not take it", () => {
    const t = T0 + 1300 * MIN;
    phone();
    expect(tourOffer.askAfterSetup(ID, t)).toBe("tour");
    expect(takeVisitAsk("faceid", t)).toBe(true);
    expect(passVisitAsk("faceid", tourOffer.askAfterSetup(ID, t), t + MIN)).toBe(true);
    expect(takeVisitAsk("egg", t + MIN)).toBe(false);
    expect(takeVisitAsk("tour", t + MIN)).toBe(true);
  });
  it("the tour's offer up and not yet answered: the tour", () => {
    phone(tourOf({ offers: 1, lastAt: "2026-12-18T10:00:00.000Z" }));
    vi.stubGlobal("sessionStorage", store({ [tourOffer.TOUR_OFFER_OPEN]: "1" }));
    expect(tourOffer.askAfterSetup(ID, T0 + 1400 * MIN)).toBe("tour");
  });
  it("no one signed in, or a phone that keeps nothing: the mint (it shows as it always did)", () => {
    phone();
    expect(tourOffer.askAfterSetup(null, T0 + 1500 * MIN)).toBe("egg");
    vi.stubGlobal("localStorage", { getItem: () => { throw new Error("denied"); }, setItem: () => { throw new Error("denied"); } });
    expect(tourOffer.askAfterSetup(ID, T0 + 1500 * MIN)).toBe("egg");
  });
  it("the tour, answered, hands the visit to the mint; nothing else may take it", () => {
    const t = T0 + 1600 * MIN;
    expect(takeVisitAsk("tour", t)).toBe(true);
    expect(passVisitAsk("tour", "egg", t + MIN)).toBe(true);
    expect(takeVisitAsk("faceid", t + MIN)).toBe(false);
    expect(takeVisitAsk("evening", t + MIN)).toBe(false);
    expect(takeVisitAsk("egg", t + MIN)).toBe(true);
  });
  it("\"egg\" is refused while \"faceid\" holds the visit, and while a planner's alert does", () => {
    const t = T0 + 1700 * MIN;
    expect(takeVisitAsk("faceid", t)).toBe(true);
    expect(takeVisitAsk("egg", t + MIN)).toBe(false);
    expect(takeVisitAsk("alert", T0 + 1800 * MIN)).toBe(true);
    expect(takeVisitAsk("egg", T0 + 1801 * MIN)).toBe(false);
  });
});

describe("Batch 223: the cards obey the answer", () => {
  const src = (f: string) => read(`../../frontend/src/components/${f}`);
  it("the day's mint shows only when it has the visit; refused, it looks again when a card hands the visit on", () => {
    const egg = src("EggCard.tsx");
    expect(egg).toMatch(/if \(!takeVisitAsk\("egg"\)\) return;/);
    expect(egg).toMatch(/window\.addEventListener\(VISIT_ASK_PASSED, seen\);/);
    expect(egg).toMatch(/window\.removeEventListener\(VISIT_ASK_PASSED, seen\);/);
  });
  it("a mint handed the visit waits for the screen to change, or 20 seconds", () => {
    const egg = src("EggCard.tsx");
    expect(egg).toMatch(/const HANDED_WAITS_MS = 20_000;/);
    expect(egg).toMatch(/visitAskPassedTo\(\) === "egg"/);
  });
  it("the tour's offer, answered, hands the visit to the mint", () => {
    // (Batch 229, behind the start-simple switch: to Face ID's card when it waited for the tour; the mint otherwise)
    expect(src("WelcomeOnce.tsx")).toMatch(/passVisitAsk\("tour", START_SIMPLE && faceIdWaitsForTour\(\) \? "faceid" : "egg"\);/);
  });
  it("the tour's offer, handed the visit, comes a second later (the walk: 41 ms after Face ID's \"Not now\", in the same place)", () => {
    const w = src("WelcomeOnce.tsx");
    expect(w).toMatch(/const HANDED_AFTER_MS = 1000;/);
    expect(w).toMatch(/if \(visitAskPassedTo\(\) === "tour"\) \{ const t = setTimeout\(offer, HANDED_AFTER_MS\); return \(\) => clearTimeout\(t\); \}/);
  });
  it("the Home Screen steps take the visit as Face ID's next step, and show only when they have it", () => {
    expect(src("AddToHomeScreen.tsx")).toMatch(/takeVisitAsk\("faceid"\)/);
  });
  it("each floating ask carries its name, and the planner's alert its own mark", () => {
    for (const [f, name] of [["LeavingSoonCard.tsx", "leaving"], ["FaceIdSetup.tsx", "faceid"], ["WelcomeOnce.tsx", "tour"], ["EggCard.tsx", "egg"], ["AddToHomeScreen.tsx", "homescreen"], ["EveningQuestion.tsx", "evening"], ["EveningNudgeOffer.tsx", "nudge"]]) {
      expect(src(f), f).toMatch(new RegExp(`data-floating-ask="${name}"`));
    }
    expect(src("FaceIdSetup.tsx")).toMatch(/data-visit-ask/);
    expect(src("WelcomeOnce.tsx")).toMatch(/data-visit-ask/);
    expect(src("TripAlerts.tsx")).toMatch(/data-trip-alert/);
  });
  it("while a planner's alert shows, no floating ask does", () => {
    expect(read("../../frontend/src/index.css")).toMatch(/body:has\(\[data-trip-alert\]\) \[data-floating-ask\]/);
  });
});

// Batch 223b (Dec 18 2026): the evening cards hand the visit on as Face ID does (to the tour while one is owed, else to
// the day's mint), and a mint under a planner's alert waits for it to go. Written before the change; the first test
// failed on f8aa328 (both evening cards handed the visit to "tour" alone). The second passed there: the mint has counted
// the alert as cover since Dec 5 (through scoutUp); it pins that.
describe("Batch 223b: the evening cards, and a mint under an alert", () => {
  const src = (f: string) => read(`../../frontend/src/components/${f}`);
  it("\"Not tonight\" and an answer to the nightly question hand the visit on through askAfterSetup", () => {
    const q = src("EveningQuestion.tsx");
    expect(q).toMatch(/import \{ askAfterSetup \} from "\.\.\/lib\/tourOffer";/);
    expect(q).toMatch(/passVisitAsk\("evening", askAfterSetup\(user\?\.travelerId\)\);/);
    expect(q).not.toMatch(/passVisitAsk\("evening", "tour"\)/);
    const n = src("EveningNudgeOffer.tsx");
    expect(n).toMatch(/import \{ askAfterSetup \} from "\.\.\/lib\/tourOffer";/);
    expect(n).toMatch(/const \{ user \} = useAuth\(\);/);
    // (Batch 229, behind the start-simple switch: to Face ID's card first when it gave way to this ask)
    expect(n).toMatch(/passVisitAsk\("nudge", START_SIMPLE && faceIdWaitsForTour\(\) \? "faceid" : askAfterSetup\(user\?\.travelerId\)\);/);
    expect(n).not.toMatch(/passVisitAsk\("nudge", "tour"\)/);
  });
  it("a planner's alert covers the mint: it hides, and is neither counted as shown nor fading, until the alert goes", () => {
    const egg = src("EggCard.tsx");
    const scoutUp = egg.match(/const scoutUp = \(\) => (.*);/)?.[1] || "";
    const covered = egg.match(/const covered = \(\) => (.*);/)?.[1] || "";
    expect(scoutUp + covered).toMatch(/\[data-trip-alert\]/);
    expect(covered).toMatch(/^scoutUp\(\) \|\|/);
    // (hidden while covered; "shown" is recorded and the fade armed only while on screen)
    expect(egg).toMatch(/const onScreen = START_SIMPLE \? [^\n]* : !!card && !hidden && !blocked;/);
    expect(egg).toMatch(/if \(!onScreen \|\| !card\) return;\n    const s = eggDay/);
    expect(egg).toMatch(/if \(!onScreen \|\| !card\) return;\n    arm\(\);/);
  });
});

// Batch 223c (Dec 19 2026): after a planner's alert, the day's mint still comes that visit. What happened on bb2ad94: an
// alert up when Wander opens took the visit as "alert" and never handed it on, so after "Got it" the mint, which now
// obeys, stayed away until the next open after the 20-minute visit (Larisa's reminder of Dec 24 is that alert).
// Written before the change, from the lead's words: when the last alert on screen is answered ("Got it", "Remind me" or
// "Tell Scout") and "alert" holds the visit, it is handed on through askAfterSetup, as Face ID's "Not now" does.
describe("Batch 223c: the last alert answered hands the visit on", () => {
  const store = (kv: Record<string, string> = {}) => {
    const m = new Map(Object.entries(kv));
    return { getItem: (k: string) => (m.has(k) ? m.get(k)! : null), setItem: (k: string, v: string) => { m.set(k, String(v)); }, removeItem: (k: string) => { m.delete(k); } };
  };
  const phone = (kept: Record<string, string> = {}) => { vi.stubGlobal("localStorage", store(kept)); vi.stubGlobal("sessionStorage", store()); };
  afterEach(() => { vi.unstubAllGlobals(); });
  const ID = "traveler-1";
  const tourOf = (t: object) => ({ [tourOffer.tourKey(ID)]: JSON.stringify(t) });
  const alerts = () => read("../../frontend/src/components/TripAlerts.tsx");

  it("Ken, tour finished: the alert held the visit; answered, the mint may take it and the tour may not", () => {
    const t = T0 + 2000 * MIN;
    phone(tourOf({ offers: 3, status: "taken", lastAt: "2026-10-08T04:37:58.512Z" }));
    expect(takeVisitAsk("alert", t)).toBe(true);
    expect(takeVisitAsk("egg", t + MIN)).toBe(false);
    expect(passVisitAsk("alert", tourOffer.askAfterSetup(ID, t + 2 * MIN), t + 2 * MIN)).toBe(true);
    expect(takeVisitAsk("tour", t + 2 * MIN)).toBe(false);
    expect(takeVisitAsk("egg", t + 2 * MIN)).toBe(true);
  });
  it("a person still owed the tour: answered, the tour may take it and the mint may not", () => {
    const t = T0 + 2100 * MIN;
    phone();
    expect(takeVisitAsk("alert", t)).toBe(true);
    expect(passVisitAsk("alert", tourOffer.askAfterSetup(ID, t + MIN), t + MIN)).toBe(true);
    expect(takeVisitAsk("egg", t + MIN)).toBe(false);
    expect(takeVisitAsk("tour", t + MIN)).toBe(true);
  });
  it("Face ID's card held the visit under the alert: the pass does nothing, and Face ID keeps it", () => {
    const t = T0 + 2200 * MIN;
    phone();
    expect(takeVisitAsk("faceid", t)).toBe(true);
    expect(takeVisitAsk("alert", t + MIN)).toBe(false);
    expect(passVisitAsk("alert", tourOffer.askAfterSetup(ID, t + 2 * MIN), t + 2 * MIN)).toBe(false);
    expect(visitAsk(t + 2 * MIN)).toBe("faceid");
    expect(takeVisitAsk("egg", t + 2 * MIN)).toBe(false);
  });
  it("TripAlerts hands the visit on through askAfterSetup once the last alert is answered", () => {
    const s = alerts();
    expect(s).toMatch(/import \{ takeVisitAsk, passVisitAsk \} from "\.\.\/lib\/visitAsks";/);
    expect(s).toMatch(/import \{ askAfterSetup \} from "\.\.\/lib\/tourOffer";/);
    expect(s).toMatch(/passVisitAsk\("alert", askAfterSetup\(user\?\.travelerId\)\);/);
    // (only when none is left on screen, and only after one was answered here: a list that empties on its own passes nothing)
    expect(s).toMatch(/if \(alerts\.length \|\| !answered\.current\) return;/);
    expect(s).toMatch(/answered\.current = true;/);
  });
  it("the hand-on sits above the early return (every hook above every early return)", () => {
    const s = alerts();
    const pass = s.indexOf('passVisitAsk("alert"');
    const early = s.indexOf("if (!a || hidden || !user");
    expect(pass).toBeGreaterThan(0);
    expect(early).toBeGreaterThan(pass);
  });
  it("the alert still shows whether or not it got the visit", () => {
    expect(alerts()).toMatch(/if \(list\.length\) takeVisitAsk\("alert"\);/);
    expect(alerts()).not.toMatch(/if \(!takeVisitAsk\("alert"\)\)/);
  });
});
