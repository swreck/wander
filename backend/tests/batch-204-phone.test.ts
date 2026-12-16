/**
 * Batch 204 (Dec 15 2026), a fit-and-finish pass: three display helpers. The stored words are never changed; these
 * shape what a screen shows. Invented people and flights; no network, no database.
 */
import { describe, it, expect } from "vitest";

const gd = await import("../../frontend/src/lib/guideDisplay.ts");

describe("landsLine: the airport set apart from the day and time", () => {
  it("puts a dot between a terminal and the day", () => {
    expect(gd.landsLine("Lands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:45 PM Vietnam time"))
      .toBe("Lands at Ho Chi Minh City (SGN), Terminal 3 · Fri, Dec 18, 12:45 PM Vietnam time");
  });
  it("and between an airport and the day when there is no terminal", () => {
    expect(gd.landsLine("Lands at Seoul Incheon (ICN) Tue, Dec 15, 5:40 PM Korea time")).toBe("Lands at Seoul Incheon (ICN) · Tue, Dec 15, 5:40 PM Korea time");
  });
  it("leaves words it doesn't know alone, and the schedule reader still reads the stored words", () => {
    expect(gd.landsLine("Lands at Narita")).toBe("Lands at Narita");
    expect(gd.landsLine("Seats 12A and 12B")).toBe("Seats 12A and 12B");
    const stored = "Lands at Ho Chi Minh City (SGN), Terminal 3 Fri, Dec 18, 12:45 PM Vietnam time";
    expect(gd.scheduledLanding(stored, 2026)).toBeInstanceOf(Date);
  });
});

describe("briefFlight: a flight where there is one line for it", () => {
  it("drops airport codes and terminals, keeps the number and both towns", () => {
    expect(gd.briefFlight("VN 247 · Hanoi Noi Bai (HAN), Terminal 1 → Ho Chi Minh City (SGN), Terminal 3")).toBe("VN 247 · Hanoi Noi Bai → Ho Chi Minh City");
  });
  it("leaves a train and a plain title as they are", () => {
    expect(gd.briefFlight("Kagayaki 525 · Tokyo Station → Nagano")).toBe("Kagayaki 525 · Tokyo Station → Nagano");
    expect(gd.briefFlight("Lunch at the market (ABC), Terminal 2 food hall")).toBe("Lunch at the market (ABC), Terminal 2 food hall");
  });
});

describe("ownSheetWords: the plan's words about the reader's own sheet", () => {
  const line = "The airline moved this flight. It was 10:00 AM, as Hana's sheet still shows.";
  it("says 'your sheet' to the person whose sheet it is", () => {
    expect(gd.ownSheetWords(line, "Hana")).toBe("The airline moved this flight. It was 10:00 AM, as your sheet still shows.");
  });
  it("starts a sentence with 'Your'", () => {
    expect(gd.ownSheetWords("Hana's notes give 3:00 PM. Hana's notebook has the address.", "Hana")).toBe("Your notes give 3:00 PM. Your notebook has the address.");
  });
  it("leaves everyone else's reading, two names, and other nouns alone", () => {
    expect(gd.ownSheetWords(line, "Taro")).toBe(line);
    expect(gd.ownSheetWords(line, null)).toBe(line);
    expect(gd.ownSheetWords("From Taro and Hana's sheet", "Hana")).toBe("From Taro and Hana's sheet");
    expect(gd.ownSheetWords("Hana's seat is 47K", "Hana")).toBe("Hana's seat is 47K");
  });
});
