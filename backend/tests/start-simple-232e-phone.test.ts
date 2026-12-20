/**
 * Batch 232e: the first screen of Home, three small changes from the lead's look at 232d (behind the start-simple switch;
 * lib/homeFirst, components/HomeFirst, components/TripGlance):
 * 1. On the day a person's stay at tonight's hotel begins, and it is not a landing day, the "Tonight" row carries the
 *    hotel's address under it, as the landing day's box does. Not on the later nights of the same stay.
 * 2. The last evening: "Your flight home isn't in Wander." stays; the card's "Ask Scout ›" under it goes (Scout's own card
 *    sits right under the card, and Scout cannot know the flight either).
 * 3. A person's own landing whose time has passed reads on the card as it did before it passed ("You land at …", its
 *    time, its flight number where the plan holds one), never "You were due to land at …". Nothing else changes.
 * Names are Ken, Larisa, Andy, Julie or made up; hotels and flights are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const H = await import("../../frontend/src/lib/homeFirst.ts");
const G = await import("../../frontend/src/lib/guideDisplay.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const first = src("components/HomeFirst.tsx");
/** TripGlance's switched branch: from "if (START_SIMPLE && simple) {" to the switch-off card's return */
const branch = glance.slice(glance.indexOf("if (START_SIMPLE && simple) {"), glance.indexOf("return (\n    <section className={card}>"));
const card = first.slice(first.indexOf("export function FirstCard"));
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;

describe("1. The address under \"Tonight\" on the day the stay begins", () => {
  it("the day the stay begins, not a landing day: yes", () => {
    const shows = fn("checkinDayAddress");
    expect(shows).toBeTypeOf("function");
    expect(shows!("2026-12-30T00:00:00.000Z", "2026-12-30", false)).toBe(true);
    expect(shows!("2027-01-07", "2027-01-07", false)).toBe(true);
  });
  it("a later night of the same stay: no (the driver's button has it)", () => {
    expect(fn("checkinDayAddress")?.("2026-12-20T00:00:00.000Z", "2026-12-22", false)).toBe(false);
  });
  it("a landing day: no (the box for tonight already gives it), and a stay with no check-in date: no", () => {
    expect(fn("checkinDayAddress")?.("2026-12-20T00:00:00.000Z", "2026-12-20", true)).toBe(false);
    expect(fn("checkinDayAddress")?.(null, "2026-12-20", false)).toBe(false);
  });
  it("TripGlance says so from tonight's one hotel's own check-in date", () => {
    expect(branch).toContain("tonightAddress={!!one && checkinDayAddress(one.checkInDate, today, landingDay)}");
  });
  it("the card draws the address under the Tonight row and above the driver's button (Batch 232g: in the one box)", () => {
    const rest = card.slice(card.indexOf("{tonight}"));
    expect(rest).toContain("{(landing || tonightAddress) && driver && <p");
    expect(rest.indexOf("data-tonight-address")).toBeGreaterThan(-1);
    expect(rest.indexOf("data-tonight-address")).toBeLessThan(rest.indexOf("{driverButton}"));
  });
});

describe("2. The last evening: the line stays, its \"Ask Scout ›\" goes", () => {
  it("\"Your flight home isn't in Wander.\" and nothing to tap under it", () => {
    expect(H.NO_FLIGHT_HOME).toBe("Your flight home isn't in Wander.");
    const at = card.indexOf("data-no-flight-home");
    expect(at).toBeGreaterThan(-1);
    const block = card.slice(at, card.indexOf("{tonight && (", at));
    expect(block).toContain("{NO_FLIGHT_HOME}");
    expect(block).not.toContain("{ASK_SCOUT}");
    expect(block).not.toContain("wander-open-chat");
    expect(block).not.toContain("<button");
  });
});

describe("3. A person's own landing that has passed reads as it did before", () => {
  it("\"You were due to land at …\" becomes \"You land at …\", the flight number kept", () => {
    const asPlanned = fn("ownLandingAsPlanned");
    expect(asPlanned).toBeTypeOf("function");
    expect(asPlanned!("You were due to land at Example Airport (EXA)")).toBe("You land at Example Airport (EXA)");
    expect(asPlanned!("You were due to land at Example Airport (EXA) · XX 123")).toBe("You land at Example Airport (EXA) · XX 123");
  });
  it("the words are the ones the line had before its time: the same as landingTitle's before it passes", () => {
    const land = { id: "l1", kind: "flight", title: "Land at Example Airport (EXA) · XX 123", date: "2020-01-05T00:00:00.000Z", time: "22:25", timeZone: "Asia/Tokyo", forWhom: "Ken & Larisa" };
    const past = G.landingTitle(land as never, "Ken");
    expect(past).toBe("You were due to land at Example Airport (EXA) · XX 123");
    const ahead = G.landingTitle({ ...land, date: "2099-01-05T00:00:00.000Z" } as never, "Ken");
    expect(fn("ownLandingAsPlanned")!(past)).toBe(ahead);
  });
  it("nothing else changes: another person's landing, everyone's, a take-off, any other line", () => {
    const asPlanned = fn("ownLandingAsPlanned")!;
    for (const t of ["Andy was due to land at Example Airport (EXA)", "They were due to land at Example Airport (EXA)", "Landing was due at Example Airport (EXA)",
      "You land at Example Airport (EXA)", "XX 123 · Here (HER) → There (THR)", "Check in · Hotel Example"]) expect(asPlanned(t)).toBe(t);
  });
  it("the card's lines use it; the later days' lines (not passed) and every other screen do not", () => {
    // (Batch 232l: through ownLandingLine, the number first once its time has passed; with no number, "Landing at …",
    // Batch 232l-2)
    expect(branch).toContain("const title = ownLandingLine(landingTitle(r.guide, me, itemTitle(r.guide, data.stays, today)));");
    expect(glance.split("ownLandingLine(").length - 1).toBe(1);
    expect(G.landVerb("You", true)).toBe("were due to land");
  });
});
