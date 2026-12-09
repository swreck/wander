// Batch 160 (Dec 8 2026): Home's Face ID card after "Not now". Before this batch one "Not now" stored "1" and the card
// never came back, so a person who said it never saw the Home Screen steps, which wait for Face ID.
import { describe, it, expect } from "vitest";
import { faceIdOfferHeld, faceIdOfferAfterNotNow, FACE_ID_AGAIN_AFTER } from "../../frontend/src/lib/faceIdOffer";

const T0 = Date.parse("2026-12-08T09:00:00-08:00");
const HOUR = 60 * 60 * 1000;

describe("Home's Face ID card after Not now", () => {
  it("a phone that has never said Not now is offered the card", () => {
    expect(faceIdOfferHeld(null, T0)).toBe(false);
    expect(faceIdOfferHeld("", T0)).toBe(false);
  });
  it("Not now holds the card for 12 hours, and then it is offered again", () => {
    const once = faceIdOfferAfterNotNow(null, T0);
    expect(faceIdOfferHeld(once, T0)).toBe(true);
    expect(faceIdOfferHeld(once, T0 + 11 * HOUR + 59 * 60 * 1000)).toBe(true);
    expect(faceIdOfferHeld(once, T0 + FACE_ID_AGAIN_AFTER)).toBe(false);
    expect(faceIdOfferHeld(once, T0 + 13 * HOUR)).toBe(false);
  });
  it("three offers in all: after the third Not now the card stays away", () => {
    const once = faceIdOfferAfterNotNow(null, T0);
    const twice = faceIdOfferAfterNotNow(once, T0 + 13 * HOUR);
    expect(faceIdOfferHeld(twice, T0 + 14 * HOUR)).toBe(true);
    expect(faceIdOfferHeld(twice, T0 + 26 * HOUR)).toBe(false);
    const thrice = faceIdOfferAfterNotNow(twice, T0 + 26 * HOUR);
    expect(JSON.parse(thrice).n).toBe(3);
    expect(faceIdOfferHeld(thrice, T0 + 30 * 24 * HOUR)).toBe(true);
  });
  it("a Not now from before this batch stays final, and saying it again keeps it so", () => {
    expect(faceIdOfferHeld("1", T0 + 365 * 24 * HOUR)).toBe(true);
    expect(faceIdOfferAfterNotNow("1", T0)).toBe("1");
  });
  it("what the phone kept is unreadable: the card is offered, and Not now starts the count at one", () => {
    expect(faceIdOfferHeld("{not json", T0)).toBe(false);
    expect(faceIdOfferHeld(JSON.stringify({ n: "2" }), T0)).toBe(false);
    expect(JSON.parse(faceIdOfferAfterNotNow("{not json", T0))).toEqual({ n: 1, at: T0 });
  });
});
