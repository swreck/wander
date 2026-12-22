/**
 * Batch 232r PART TWO, the lead's ruling on the direction buttons to two places. Met by reading the diff: one Scout
 * answer can hold up to three direction buttons (ChatBubble.tsx, msg.routes; chat.ts keeps three), and they can go to
 * different places (two directions calls in one answer; places_near_me, then directions somewhere else). Each read only
 * "Walking directions in Maps", so a person could not tell which button went where, and a wrong tap sent them to the
 * wrong place.
 * Fixed means: when all of an answer's buttons go to one place (one destination in Maps), the labels stay as built.
 * When they go to more than one place, each button names its place ("Walking directions to {place}", "Driving
 * directions to {place}", "Transit directions to {place}"), the place as the old label had it: the name before the
 * first comma, or Google's name. No two buttons in one answer read the same. Each route carries its place as one added
 * field; the phone chooses the words. Scout's plan-trip words say the same. Japan's prompt and tools are untouched.
 * Rules from frontend/src (B232Q_SRC points at the commit before, to see them fail); backend words from backend/src
 * (B232Q_BSRC).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const BSRC = process.env.B232Q_BSRC || new URL("../src", import.meta.url).pathname;
const D: any = await import(`${SRC}/lib/directionLabels.ts`).catch(() => ({}));
const bubble = fs.readFileSync(`${SRC}/components/ChatBubble.tsx`, "utf-8");
const chat = fs.readFileSync(`${BSRC}/routes/chat.ts`, "utf-8");
const P: any = await import(`${BSRC}/services/planTrip.ts`);

const labels = (routes: unknown[]) => (typeof D.directionLabels === "function" ? D.directionLabels(routes) : []);
/** A route as chat.ts makes it: Google's link to a destination (a name Maps searches, an address, or a point) */
const route = (label: string, destination: string, travelmode: string, place?: string) => ({
  label,
  apple: `https://maps.apple.com/?daddr=${encodeURIComponent(destination)}`,
  google: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}&travelmode=${travelmode}`,
  ...(place ? { place } : {}),
});
const HOTEL = "La Siesta Premium Hang Be Hotel & Spa";
const HOTEL_AT = "27 Hang Be, Hoan Kiem, Hanoi, Vietnam";

describe("two places in one answer: each button names its place", () => {
  it("walking to the hotel and walking to a café Google found: each names where it goes", () => {
    expect(labels([
      route("Walking directions in Maps", HOTEL_AT, "walking", HOTEL),
      route("Walking directions in Maps", "21.0335,105.8540", "walking", "Cong Caphe"),
    ])).toEqual([`Walking directions to ${HOTEL}`, "Walking directions to Cong Caphe"]);
  });
  it("three buttons, two places: driving and transit say so too", () => {
    expect(labels([
      route("Driving directions in Maps", HOTEL_AT, "driving", HOTEL),
      route("Transit directions in Maps", HOTEL_AT, "transit", HOTEL),
      route("Walking directions in Maps", "Hoan Kiem Lake, Hanoi, Vietnam", "walking", "Hoan Kiem Lake"),
    ])).toEqual([`Driving directions to ${HOTEL}`, `Transit directions to ${HOTEL}`, "Walking directions to Hoan Kiem Lake"]);
  });
  it("one name, two places Maps searches: the two still read differently", () => {
    const got = labels([
      route("Walking directions in Maps", "Glitch Coffee, Meieki, Japan", "walking", "Glitch Coffee"),
      route("Walking directions in Maps", "Glitch Coffee, Ginza, Japan", "walking", "Glitch Coffee"),
    ]);
    expect(got).toHaveLength(2);
    expect(new Set(got).size).toBe(2);
    for (const l of got) expect(l).toMatch(/^Walking directions to Glitch Coffee/);
  });
});

describe("one place: the labels stay as built", () => {
  it("walk and taxi to one hotel", () => {
    expect(labels([
      route("Walking directions in Maps", HOTEL_AT, "walking", HOTEL),
      route("Driving directions in Maps", HOTEL_AT, "driving", HOTEL),
    ])).toEqual(["Walking directions in Maps", "Driving directions in Maps"]);
  });
  it("one destination said two ways (her address found both times): still one place", () => {
    expect(labels([
      route("Walking directions in Maps", HOTEL_AT, "walking", "La Siesta"),
      route("Driving directions in Maps", HOTEL_AT, "driving", HOTEL),
    ])).toEqual(["Walking directions in Maps", "Driving directions in Maps"]);
  });
  it("a single button", () => {
    expect(labels([route("Transit directions in Maps", HOTEL_AT, "transit", HOTEL)])).toEqual(["Transit directions in Maps"]);
  });
  it("an answer saved before the buttons carried a place reads as it was kept", () => {
    expect(labels([
      route("Walk to Cong Caphe", "21.0335,105.8540", "walking"),
      route("Taxi to Hoan Kiem Lake", "Hoan Kiem Lake, Hanoi, Vietnam", "driving"),
    ])).toEqual(["Walk to Cong Caphe", "Taxi to Hoan Kiem Lake"]);
  });
});

describe("where the words come from", () => {
  it("Scout's answer shows each button by these words", () => {
    // (241 round three: searchSaidHere comes from the same file)
    expect(bubble).toMatch(/import \{ directionLabels(, searchSaidHere)? \} from "\.\.\/lib\/directionLabels"/);
    expect(bubble).toContain("directionLabels(msg.routes)");
    expect(bubble).toMatch(/routes\?: \{ label: string; apple: string; google: string; search\?: string; place\?: string \}\[\]/);
  });
  it("both of Scout's route makers carry the place the old label named", () => {
    expect(chat).toContain('place: dest.split(",")[0].trim(),');
    expect(chat).toContain("place: p.name,");
  });
  it("Scout's plan-trip words name the buttons as they read when they go to more than one place", () => {
    const [, now] = P.GETTING_THERE_SWAPS[1];
    expect(now).toContain('just say the button below ("Walking directions in Maps", "Driving directions in Maps" or "Transit directions in Maps") gives the route from where they\'re standing.');
    expect(now).toContain('When your buttons go to more than one place, each names its place instead ("Walking directions to" the place).');
  });
  it("the near-me button's note to Scout reads as plain words", () => {
    expect(chat).not.toContain("a button with ${r.label.toLowerCase()} directions");
  });
});
