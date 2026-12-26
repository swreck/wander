/**
 * Batch 254 on the phone (Dec 26 2026): the form that finds a real place, the line that draws it, and who added it.
 * Written before the code, and run failing on b3a5334.
 *
 * Ken at lunch in Hué types "Cà Phê Muối", taps "Find this place", picks the café, sets 3:00 PM and adds it. Larisa
 * opens today at 2:40 PM and sees the line: its photo, that Sunday's hours, directions to that exact place, Copy
 * address, Paste in Grab, About this place, and that Ken added it and she is welcome to come along.
 * The phone's logic lives in lib files read here; the screens are walked in the browser (scratch b254/walk).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => (fs.existsSync(`${SRC}/${p}`) ? fs.readFileSync(`${SRC}/${p}`, "utf-8") : "");
const lib = async (p: string): Promise<any> => (fs.existsSync(`${SRC}/${p}`) ? import(`${SRC}/${p}`) : {});

const SUN = "2026-12-27";
const every = (open: string, close: string) => [0, 1, 2, 3, 4, 5, 6].map((d) => ({ open: { day: d, time: open }, close: { day: d, time: close } }));
const H = (periods: any[], status: string | null = "OPERATIONAL", dated: any[] = []) => ({ weekly: periods, dated, status, at: 0 });
const LATE = [{ open: { day: 6, time: "1800" }, close: { day: 0, time: "0200" } }, { open: { day: 0, time: "1800" }, close: { day: 1, time: "0200" } }];
const HOURS = [
  H(every("0700", "2200")), H(every("0730", "2215")), H(LATE), H([{ open: { day: 1, time: "0700" }, close: { day: 1, time: "2200" } }]),
  H([{ open: { day: 0, time: "0000" } }]), H([]), H([], "CLOSED_PERMANENTLY"), H([], "CLOSED_TEMPORARILY"), null,
  H([{ open: { day: 0, time: "0700" }, close: { day: 0, time: "1100" } }, { open: { day: 0, time: "1400" }, close: { day: 0, time: "2200" } }]),
  H(every("0700", "2200"), "OPERATIONAL", [{ open: { date: SUN, time: "0900" }, close: { date: SUN, time: "1200" } }]),
];
const TIMES = [null, "00:30", "01:00", "03:00", "06:30", "07:00", "11:30", "15:00", "21:59", "22:00", "23:30"];

describe("The phone says the hours and the warnings in the server's very words (Scout's read-back matches the line)", () => {
  it("dayHoursWords, closedWords and planNearWords agree, case for case", async () => {
    const phone = await lib("lib/placeDay.ts");
    const server: any = await import("../src/services/dayPlace.js").catch(() => ({}));
    expect(typeof phone.dayHoursWords).toBe("function");
    for (const h of HOURS) {
      expect(phone.dayHoursWords(h, SUN)).toBe(server.dayHoursWords(h, SUN));
      for (const t of TIMES) expect(phone.closedWords(h, SUN, t)).toBe(server.closedWords(h, SUN, t));
    }
    const lines = [{ time: "14:30", title: "Cooking class" }, { time: "19:00", title: "Dinner at Made Up House" }];
    for (const t of TIMES) expect(phone.planNearWords(lines, t)).toBe(server.planNearWords(lines, t));
  });
});

describe("The form: \"What's the plan?\", then \"Find this place\"", () => {
  it("the link shows once three letters are typed", async () => {
    const f = await lib("lib/placeDay.ts");
    expect(f.FIND_WORDS).toBe("Find this place");
    expect(f.findShows("Cà")).toBe(false);
    expect(f.findShows("  Cà ")).toBe(false);
    expect(f.findShows("Cà Phê")).toBe(true);
  });

  it("found, none found, a link that didn't open, Maps down, and no signal: each in its own words", async () => {
    const f = await lib("lib/placeDay.ts");
    const m = { placeId: "ChIJx", name: "Cà Phê Muối", address: "10 Made Up Road, Huế", hoursWords: "Open 7 AM to 10 PM on Sunday", hours: null, howFar: "About 1.1 km from Hue Stay Hotel (0.7 miles)" };
    expect(f.findOutcome({ ok: true, body: { city: "Hué", matches: [m] } })).toEqual({ kind: "found", matches: [m] });
    expect(f.findOutcome({ ok: true, body: { city: "Hué", matches: [] } })).toEqual({ kind: "none", words: "Maps found no place by that name near Hué. You can still add it in your own words." });
    expect(f.findOutcome({ ok: true, body: { city: null, matches: [] } }).words).toBe("Maps found no place by that name. You can still add it in your own words.");
    expect(f.findOutcome({ ok: true, body: { city: "Hué", link: true, linkFailed: true, matches: [] } })).toEqual({ kind: "none", words: "Wander couldn't open that link. Type the place's name instead." });
    expect(f.findOutcome({ ok: false, signal: false })).toEqual({ kind: "none", words: "Finding a place needs a signal. Your words will still be added." });
    expect(f.findOutcome({ ok: false, signal: true })).toEqual({ kind: "none", words: "Maps didn't answer just now. Your words will still be added." });
  });

  it("what is sent: a picked place by its id, and its name as the words when none were typed; dropped, words only", async () => {
    const f = await lib("lib/placeDay.ts");
    const picked = { placeId: "ChIJx", name: "Cà Phê Muối" };
    expect(f.addBody({ date: SUN, draft: "  ", time: "15:00", picked })).toEqual({ date: SUN, text: "Cà Phê Muối", time: "15:00", placeId: "ChIJx" });
    expect(f.addBody({ date: SUN, draft: "Salt coffee with Mira", time: "", picked })).toEqual({ date: SUN, text: "Salt coffee with Mira", time: null, placeId: "ChIJx" });
    expect(f.addBody({ date: SUN, draft: "A walk by the river after dinner", time: "", picked: null })).toEqual({ date: SUN, text: "A walk by the river after dinner", time: null });
    // (never the place's name or address from the phone: the server takes them from Google by the id)
    expect(Object.keys(f.addBody({ date: SUN, draft: "", time: "15:00", picked }))).not.toEqual(expect.arrayContaining(["address"]));
  });

  it("warnings, never blocks: closed at that time, and the plan's line within the hour", async () => {
    const f = await lib("lib/placeDay.ts");
    const picked = { placeId: "ChIJx", name: "Cà Phê Muối", hours: H(every("0700", "1400")) };
    const lines = [{ time: "14:30", title: "Cooking class at Made Up Kitchen" }];
    expect(f.formWarnings({ picked, date: SUN, time: "15:00", lines })).toEqual(["Not open at 3:00 PM on Sunday.", "The plan has “Cooking class at Made Up Kitchen” at 2:30 PM."]);
    expect(f.formWarnings({ picked: null, date: SUN, time: "15:00", lines })).toEqual(["The plan has “Cooking class at Made Up Kitchen” at 2:30 PM."]);
    expect(f.formWarnings({ picked: { ...picked, hours: null }, date: SUN, time: "18:00", lines })).toEqual([]);
  });
});

describe("The line: directions to that exact place", () => {
  it("a place line's Maps link names Google's id, and Walk and Taxi go to that id", async () => {
    const f = await lib("lib/placeDay.ts");
    const { directionsHref } = await lib("lib/directions.ts");
    const href = f.placeMapsHref({ placeId: "ChIJb254SaltCoffee000001", name: "Cà Phê Muối" });
    expect(href).toBe("https://www.google.com/maps/search/?api=1&query=C%C3%A0%20Ph%C3%AA%20Mu%E1%BB%91i&query_place_id=ChIJb254SaltCoffee000001");
    expect(directionsHref(href, "walk")).toBe("https://www.google.com/maps/dir/?api=1&destination=C%C3%A0%20Ph%C3%AA%20Mu%E1%BB%91i&destination_place_id=ChIJb254SaltCoffee000001&travelmode=walking");
    // (a search link with no id is as it was)
    expect(directionsHref("https://www.google.com/maps/search/?api=1&query=Cafe%20Giang", "walk")).toBe("https://www.google.com/maps/dir/?api=1&destination=Cafe%20Giang&travelmode=walking");
  });

  it("the place line draws its photo, hours, address with Copy and Grab, About this place, and never \"Maps will search for\"", () => {
    const src = read("components/AddPlace.tsx");
    expect(src).toMatch(/export function PlaceOnLine/);
    for (const part of ["MomentPhoto", "AddressCopy", "AboutPlaceButton", "GetThere", "hoursWords", "closedWords"]) expect(src).toContain(part);
    const line = src.slice(src.indexOf("export function PlaceOnLine"));
    expect(line).not.toMatch(/search=\{/);
  });
});

describe("Who added it", () => {
  it("\"Added by you\" stays; for the others \"Added by Ken · come along if you like\"; her ideas keep their words", async () => {
    const { addedByWords } = await lib("lib/addedBy.ts");
    expect(addedByWords({ addedBy: "Ken", text: "Cà Phê Muối" }, "Ken", "Larisa")).toBe("Added by you");
    expect(addedByWords({ addedBy: "Ken", text: "Cà Phê Muối" }, "Larisa", "Larisa")).toBe("Added by Ken · come along if you like");
    expect(addedByWords({ addedBy: "Mira", text: "Cà Phê Muối" }, "Ken", "Larisa")).toBe("Added by Mira · come along if you like");
    // (a plan whose words name the reader is theirs: no invitation)
    expect(addedByWords({ addedBy: "Ken", text: "Larisa and Ken: salt coffee" }, "Larisa", "Larisa")).toBe("Added by Ken");
    expect(addedByWords({ addedBy: "Ken", fromGuideIdea: true, text: "Omen" }, "Larisa", "Larisa")).toBe("Put on this day by Ken · one of Larisa's ideas");
    expect(addedByWords({ addedBy: "Ken", _pending: true, text: "x" }, "Ken", "Larisa")).toBe("Saved on this phone — waiting for signal");
  });
});

describe("Where the form is found", () => {
  it("the day page's button reads \"+ Add a place or a plan\"; the old words are gone", () => {
    const day = read("pages/DayPage.tsx");
    expect(day).toContain("+ Add a place or a plan");
    expect(day).not.toContain("+ Add a plan for this day\n");
    expect(read("components/AddPlace.tsx")).toContain("What's the plan?");
    expect(read("components/AddPlace.tsx")).toContain("None of these");
    expect(read("components/AddPlace.tsx")).toContain("Not this place");
  });

  it("Home's today card ends with one quiet link that opens today with the form open", () => {
    const home = read("components/HomeFirst.tsx") + read("components/TripGlance.tsx");
    expect(home).toContain("+ Add a place or a plan");
    expect(read("components/TripGlance.tsx")).toMatch(/#add/);
    expect(read("pages/DayPage.tsx")).toMatch(/location\.hash === "#add"/);
  });

  it("every hook in the form sits above its first early return", () => {
    const src = read("components/AddPlace.tsx");
    expect(src.length).toBeGreaterThan(0);
    for (const fn of src.split(/\nexport (?:default )?function /).slice(1)) {
      const body = fn.slice(0, fn.indexOf("\n}\n") > 0 ? fn.indexOf("\n}\n") : fn.length);
      const firstReturn = body.search(/\n\s+if \([^)]*\) return /);
      if (firstReturn < 0) continue;
      expect(body.slice(firstReturn)).not.toMatch(/\buse(State|Effect|Memo|Ref|Context|Callback)\(/);
    }
  });
});
