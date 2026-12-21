/**
 * Batch 232r PART TWO, Q5 (finding 3). Met: "Taxi to Hanoi Solis Hotel ↗" and "Train to Hanoi Solis Hotel ↗" both opened
 * Google Maps' directions, and "Train" from the airport at 11:20 PM offered a train that does not exist. Fixed means: the
 * buttons are named for what opens ("Walking directions in Maps", "Driving directions in Maps", "Transit directions in
 * Maps"; the phone adds " ↗"); on a plan trip Scout offers transit only when the plan or a page it opened names it, never
 * by default, and its words name the buttons as they read. Japan's prompt stays byte for byte (scout-japan-unchanged).
 * B232Q_BSRC points at the commit before, to see it fail.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const BSRC = process.env.B232Q_BSRC || new URL("../src", import.meta.url).pathname;
const chat = fs.readFileSync(`${BSRC}/routes/chat.ts`, "utf-8");
const P: any = await import(`${BSRC}/services/planTrip.ts`);

describe("Scout's direction buttons say what opens", () => {
  it("the three names", () => {
    expect(chat).toContain('export const DIRECTIONS_BUTTON = { walk: "Walking directions in Maps", train: "Transit directions in Maps", taxi: "Driving directions in Maps" } as const;');
  });
  it("the directions tool's button and the near-me button both use them, never \"Taxi to\" a place", () => {
    expect(chat).toContain("label: DIRECTIONS_BUTTON[way],");
    expect(chat).toContain('label: DIRECTIONS_BUTTON[way === "train" ? "train" : way === "taxi" ? "taxi" : "walk"],');
    expect(chat).not.toMatch(/label: `\$\{how\.verb\}/);
  });
});

describe("on a plan trip, transit only when it is grounded; Scout names the buttons as they read", () => {
  it("Scout's GETTING THERE rule holds both sentences the plan trip's words replace", () => {
    const rule = chat.slice(chat.indexOf("GETTING THERE:"), chat.indexOf("\n", chat.indexOf("GETTING THERE:")));
    for (const [was] of P.GETTING_THERE_SWAPS) expect(rule).toContain(was);
  });
  it("the plan trip's prompt: no transit by default, the buttons by their names", () => {
    const base = ["You are Scout.", "", `GETTING THERE: ${P.GETTING_THERE_SWAPS.map(([was]: [string, string]) => was).join(" ")}`].join("\n");
    const swapped = P.GETTING_THERE_SWAPS.reduce((s: string, [was, now]: [string, string]) => s.replace(was, now), base);
    expect(swapped).toContain("otherwise call it twice, walk and taxi. Transit (way: train) only when the plan names a train, bus or metro for that leg, or a page you opened while answering does; never by default.");
    expect(swapped).toContain('just say the button below ("Walking directions in Maps", "Driving directions in Maps" or "Transit directions in Maps") gives the route');
    expect(swapped).not.toContain("walk and train");
  });
});
