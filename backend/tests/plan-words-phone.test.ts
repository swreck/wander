/**
 * S2d D1-D3, D5-D8 (Nov 17 2026): the screens' words on a trip built from a plan. A plan trip never says Guide, sheet,
 * spreadsheet, tab, cell, "her Itinerary" or "rail sheet"; every sheet trip's words stay exactly as they were (the
 * sheet-trip expectations below are the literal strings of build 7145670, and two fixtures saved from it). Read straight
 * from the phone's own files, as samples-phone.test.ts does. Invented people and plan lines; no network.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { readFileSync } from "fs";
import { execFileSync } from "child_process";
import { join } from "path";

// A phone's storage
const store = new Map<string, string>();
let storageBroken = false;
const fakeStorage = {
  getItem: (k: string) => { if (storageBroken) throw new Error("private mode"); return store.get(k) ?? null; },
  setItem: (k: string, v: string) => { if (storageBroken) throw new Error("private mode"); store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
  clear: () => store.clear(), key: (i: number) => [...store.keys()][i] ?? null, get length() { return store.size; },
};
(globalThis as any).localStorage = fakeStorage;

const ROOT = new URL("../..", import.meta.url).pathname;
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

const P = await import("../../frontend/src/lib/planTrip.ts");
const G = await import("../../frontend/src/lib/guideDisplay.ts");
const { sectionsFor } = await import("../../frontend/src/lib/helpSections.ts");
const { dayText, sleepNames } = await import("../../frontend/src/components/SendOut.tsx");

beforeEach(() => { store.clear(); storageBroken = false; P.forgetPlanTripsInMemory(); });

describe("D1 voiceFor", () => {
  const sheet = (them: boolean) => ({
    guide: them ? "Larisa's Guide" : "your Guide", Guide: them ? "Larisa's Guide" : "Your Guide",
    herGuide: them ? "her Guide" : "your Guide", HerGuide: them ? "Her Guide" : "Your Guide",
    ownersPlan: them ? "Larisa's plan" : "your plan", OwnersPlan: them ? "Larisa's plan" : "Your plan",
    herPlan: them ? "her plan" : "your plan", HerPlan: them ? "Her plan" : "Your plan",
    her: them ? "her" : "your", Her: them ? "Her" : "Your", owners: them ? "Larisa's" : "your", Owners: them ? "Larisa's" : "Your",
    checkWith: them ? "worth checking with Larisa" : "worth a second look", mine: !them,
  });
  const plan = (them: boolean) => ({
    ...sheet(them), guide: "the plan", Guide: "The plan", herGuide: "the plan", HerGuide: "The plan",
    ownersPlan: "the plan", OwnersPlan: "The plan", herPlan: "the plan", HerPlan: "The plan",
  });
  for (const [me, them] of [["Ken", true], [null, true], ["Larisa", false]] as const) {
    it(`a sheet trip says what the glued words said, to ${me ?? "nobody"}`, () => {
      const v = G.voiceFor(me, "Larisa", false);
      expect(v).toMatchObject(sheet(them));
      expect(v.plan).toBe(false);
    });
    it(`a plan trip says "the plan" in every whole-phrase field, to ${me ?? "nobody"}`, () => {
      const v = G.voiceFor(me, "Larisa", true);
      expect(v).toMatchObject(plan(them));
      expect(v.plan).toBe(true);
    });
  }
  it("the sheet fields are what the old sites glued together", () => {
    for (const me of ["Ken", "Larisa", null]) {
      const v = G.voiceFor(me, "Larisa", false);
      expect(v.Guide).toBe(v.guide.charAt(0).toUpperCase() + v.guide.slice(1));
      expect(v.herGuide).toBe(`${v.her} Guide`);
      expect(v.HerGuide).toBe(`${v.Her} Guide`);
      expect(v.ownersPlan).toBe(`${v.owners} plan`);
      expect(v.OwnersPlan).toBe(`${v.Owners} plan`);
      expect(v.herPlan).toBe(`${v.her} plan`);
      expect(v.HerPlan).toBe(`${v.Her} plan`);
    }
  });
  it("say is the same on either kind of trip", () => {
    for (const me of ["Ken", "Larisa"]) {
      const text = "Larisa's Guide says the stop her tab lists; worth checking with Larisa";
      expect(G.voiceFor(me, "Larisa", true).say(text)).toBe(G.voiceFor(me, "Larisa", false).say(text));
    }
  });
  it("with no third argument it asks the phone about the open trip", () => {
    store.set("wander:last-trip-id", "trip-p");
    expect(G.voiceFor("Ken").plan).toBe(false);
    P.notePlanTrip("trip-p", true, ["Larisa's notes"]);
    expect(G.voiceFor("Ken").plan).toBe(true);
    expect(G.voiceFor("Ken").guide).toBe("the plan");
  });
});

describe("D2 friendlySource", () => {
  // five real source strings from Japan (the local copy of the trip), and what 7145670 said of each
  const JAPAN: [string, string, string][] = [
    ["Tokyo Day 1 Ginza · Tokyo Day 1: Ginza (Relaxed Start) - Japanese Sporting Goods & Stationary", "the Tokyo Day 1 Ginza tab", "a"],
    ["Screenshot in Tokyo Hotel Info", "a screenshot in the Tokyo Hotel Info tab", "b"],
    ["1027 & 1028 Four Seasons (pasted text)", "the 1027 & 1028 Four Seasons tab", "c"],
    ["Kyoto Tue, 1027Kiyomizu-dera Te · Day 3: Tuesday 10/27 — Kiyomizu, TeamLab, Raku Museum & Ristorante Dono", "the Kyoto Tue, 1027Kiyomizu-dera… tab", "d"],
    ["Itinerary (heading)", "the Itinerary (heading) tab", "e"],
  ];
  it("a sheet trip's five Japan sources read as they did", () => {
    for (const [source, words] of JAPAN) {
      expect(G.friendlySource(source, "Ken", false)).toBe(`From Larisa's Guide — ${words}`);
      expect(G.friendlySource(source, null, false)).toBe(`From Larisa's Guide — ${words}`);
      expect(G.friendlySource(source, "Larisa", false)).toBe(`From your Guide — ${words}`);
    }
  });
  it("a plan trip names the source as stored", () => {
    expect(G.friendlySource("Larisa's notes", "Ken", true)).toBe("From Larisa's notes");
    expect(G.friendlySource("Backroads' itinerary", "Ken", true)).toBe("From Backroads' itinerary");
    expect(G.friendlySource("Larisa's notes + Backroads' itinerary", "Ken", true)).toBe("From Larisa's notes and Backroads' itinerary");
    expect(G.friendlySource("Backroads' itinerary + Larisa's notes", null, true)).toBe("From Backroads' itinerary and Larisa's notes");
  });
  it("to the person whose name starts it, it is 'your notes'", () => {
    expect(G.friendlySource("Larisa's notes", "Larisa", true)).toBe("From your notes");
    expect(G.friendlySource("Larisa's notes + Backroads' itinerary", "Larisa", true)).toBe("From your notes and Backroads' itinerary");
    expect(G.friendlySource("Backroads' itinerary", "Larisa", true)).toBe("From Backroads' itinerary");
  });
  it("says the same source once when two parts are the same", () => {
    expect(G.friendlySource("Larisa's notes + Larisa's notes", "Ken", true)).toBe("From Larisa's notes");
  });
  it("with no third argument it asks the phone about the open trip", () => {
    store.set("wander:last-trip-id", "trip-p");
    expect(G.friendlySource("Larisa's notes", "Ken")).toBe("From Larisa's Guide — the Larisa's notes tab");
    P.notePlanTrip("trip-p", true, []);
    expect(G.friendlySource("Larisa's notes", "Ken")).toBe("From Larisa's notes");
  });
  it("planSourceNames says 'Your notes' first in a heading", () => {
    expect(G.planSourceNames(["Larisa's notes", "Backroads' itinerary"], "Larisa", true)).toEqual(["Your notes", "Backroads' itinerary"]);
    expect(G.planSourceNames(["Larisa's notes", "Backroads' itinerary"], "Ken")).toEqual(["Larisa's notes", "Backroads' itinerary"]);
  });
});

describe("D3 freshness", () => {
  const SOURCES_BOTH = ["Larisa's notes", "Backroads' itinerary"];
  const SOURCES_ONE = ["Backroads' itinerary"];
  const NOW = new Date("2026-11-18T20:00:00Z");
  const withPhoneIn = (zone: string, run: () => void) => {
    const was = process.env.TZ;
    process.env.TZ = zone;
    try { run(); } finally { if (was === undefined) delete process.env.TZ; else process.env.TZ = was; }
  };
  it("a sheet trip says what it said: Japan's date, 'Japan time' when the phone is elsewhere", () => {
    withPhoneIn("America/Los_Angeles", () => {
      expect(G.freshness("2026-11-14T03:00:00Z", NOW, "Asia/Tokyo", { plan: false })).toMatchObject({ text: "Larisa's Guide, as Wander last read it on Nov 14, Japan time", old: false, days: 4, line: "" });
      expect(G.freshness("2026-11-01T03:00:00Z", NOW, "Asia/Tokyo", { plan: false })).toMatchObject({ text: "Larisa's Guide, as Wander last read it on Nov 1, Japan time", old: true });
      expect(G.freshness("2026-11-14T03:00:00Z", NOW, "Asia/Ho_Chi_Minh", { plan: false })?.text).toBe("Larisa's Guide, as Wander last read it on Nov 14, Vietnam time");
    });
    withPhoneIn("Asia/Tokyo", () => {
      expect(G.freshness("2026-11-14T03:00:00Z", NOW, "Asia/Tokyo", { plan: false })?.text).toBe("Larisa's Guide, as Wander last read it on Nov 14");
    });
  });
  it("a sheet trip with no options is the same as before (the phone is asked, and says sheet)", () => {
    withPhoneIn("America/Los_Angeles", () => {
      expect(G.freshness("2026-11-14T03:00:00Z", NOW)?.text).toBe("Larisa's Guide, as Wander last read it on Nov 14, Japan time");
    });
  });
  it("a plan trip says when the plan was last updated, in the phone's own zone, with no zone words", () => {
    withPhoneIn("America/Los_Angeles", () => {
      const f = G.freshness("2026-11-17T16:22:00Z", NOW, "Asia/Ho_Chi_Minh", { plan: true, me: "Ken", sources: SOURCES_BOTH })!;
      expect(f.line).toBe("The plan was last updated Nov 17.");
      expect(f.old).toBe(false);
    });
    withPhoneIn("Asia/Tokyo", () => {
      // (the same moment is the next day on a phone in Japan: the phone's own zone, not the trip's)
      expect(G.freshness("2026-11-17T16:22:00Z", NOW, "Asia/Ho_Chi_Minh", { plan: true, me: "Ken", sources: SOURCES_BOTH })?.line).toBe("The plan was last updated Nov 18.");
    });
  });
  it("older than 7 days, to Ken, it adds that Larisa's notes may have changed, only when they are a source", () => {
    withPhoneIn("America/Los_Angeles", () => {
      const old = "2026-11-01T16:00:00Z";
      expect(G.freshness(old, NOW, "Asia/Ho_Chi_Minh", { plan: true, me: "Ken", sources: SOURCES_BOTH })).toMatchObject({ old: true, line: "The plan was last updated Nov 1. Larisa's notes may have changed since." });
      expect(G.freshness(old, NOW, "Asia/Ho_Chi_Minh", { plan: true, me: "Ken", sources: SOURCES_ONE })).toMatchObject({ old: true, line: "The plan was last updated Nov 1." });
      expect(G.freshness(old, NOW, "Asia/Ho_Chi_Minh", { plan: true, me: "Ken", sources: [] })?.line).toBe("The plan was last updated Nov 1.");
    });
  });
  it("to Larisa nothing is added, old or not", () => {
    withPhoneIn("America/Los_Angeles", () => {
      expect(G.freshness("2026-11-01T16:00:00Z", NOW, "Asia/Ho_Chi_Minh", { plan: true, me: "Larisa", sources: SOURCES_BOTH })?.line).toBe("The plan was last updated Nov 1.");
    });
  });
  it("seven days is not yet old", () => {
    withPhoneIn("America/Los_Angeles", () => {
      expect(G.freshness("2026-11-11T20:00:00Z", NOW, "Asia/Ho_Chi_Minh", { plan: true, me: "Ken", sources: SOURCES_BOTH })).toMatchObject({ old: false, line: "The plan was last updated Nov 11." });
    });
  });
  it("no date, no line", () => {
    expect(G.freshness(null, NOW, "Asia/Tokyo", { plan: true })).toBeNull();
  });
});

describe("D5 the phone's note of which trips are plans", () => {
  it("notes a trip and reads it back, with its sources", () => {
    expect(P.isPlanTrip("trip-p")).toBe(false);
    P.notePlanTrip("trip-p", true, ["Larisa's notes", "Backroads' itinerary"]);
    expect(P.isPlanTrip("trip-p")).toBe(true);
    expect(P.planSourcesOf("trip-p")).toEqual(["Larisa's notes", "Backroads' itinerary"]);
    expect(P.isPlanTrip("trip-j")).toBe(false);
    expect(P.planSourcesOf("trip-j")).toEqual([]);
  });
  it("defaults to the open trip", () => {
    store.set("wander:last-trip-id", "trip-p");
    P.notePlanTrip("trip-p", true, ["Larisa's notes"]);
    expect(P.isPlanTrip()).toBe(true);
    expect(P.planSourcesOf()).toEqual(["Larisa's notes"]);
    store.set("wander:last-trip-id", "trip-j");
    expect(P.isPlanTrip()).toBe(false);
  });
  it("survives a new module load, from localStorage", async () => {
    P.notePlanTrip("trip-p", true, ["Larisa's notes"]);
    vi.resetModules();
    const again = await import("../../frontend/src/lib/planTrip.ts");
    expect(again.isPlanTrip("trip-p")).toBe(true);
    expect(again.planSourcesOf("trip-p")).toEqual(["Larisa's notes"]);
    // (kept as ids and source names only)
    expect(JSON.parse(store.get("wander:plan-trips")!)).toEqual({ "trip-p": ["Larisa's notes"] });
  });
  it("a trip the server says is not a plan is forgotten", () => {
    P.notePlanTrip("trip-p", true, ["Larisa's notes"]);
    P.notePlanTrip("trip-p", false);
    expect(P.isPlanTrip("trip-p")).toBe(false);
    expect(JSON.parse(store.get("wander:plan-trips")!)).toEqual({});
  });
  it("a trip list that says plan with no sources keeps the sources already known", () => {
    P.notePlanTrip("trip-p", true, ["Larisa's notes"]);
    P.notePlanTrip("trip-p", true);
    expect(P.planSourcesOf("trip-p")).toEqual(["Larisa's notes"]);
  });
  it("an answer of undefined says nothing either way", () => {
    P.notePlanTrip("trip-p", true, ["Larisa's notes"]);
    P.notePlanTrip("trip-p", undefined);
    expect(P.isPlanTrip("trip-p")).toBe(true);
  });
  it("a localStorage that throws reads as 'not a plan trip', with no error, and memory still holds what was noted", () => {
    storageBroken = true;
    P.forgetPlanTripsInMemory();
    expect(() => P.isPlanTrip("trip-p")).not.toThrow();
    expect(P.isPlanTrip("trip-p")).toBe(false);
    expect(P.isPlanTrip()).toBe(false);
    expect(() => P.notePlanTrip("trip-p", true, ["Larisa's notes"])).not.toThrow();
    expect(P.isPlanTrip("trip-p")).toBe(true);
    expect(P.planSourcesOf()).toEqual([]);
  });
  it("a stored note that is not what was written reads as none", () => {
    store.set("wander:plan-trips", "{not json");
    expect(P.isPlanTrip("trip-p")).toBe(false);
    P.forgetPlanTripsInMemory();
    store.set("wander:plan-trips", JSON.stringify(["a", "b"]));
    expect(P.isPlanTrip("a")).toBe(false);
  });
});

describe("D6 the help page", () => {
  // (Dec 17 2026: Maybes left Wander. The kept text of 7145670 is read less its three Maybes places: ", and **Maybes**,"
  // in the bottom bar's sentence, the notes section's title, and that section's paragraph that starts "**Maybes** (on Home)")
  const RAW: Record<string, { id: string; title: string; body: string }[]> = JSON.parse(read("backend/tests/fixtures/help-sheet-7145670.json"));
  const lessMaybes = (sections: { id: string; title: string; body: string }[]) => sections.map((s) => ({
    ...s,
    title: s.title === "Maybes and Your Own Notes" ? "Your Own Notes" : s.title,
    body: s.body.replace("To-dos and deadlines, and **Maybes**, open from Home.", "To-dos and deadlines open from Home.").split("\n\n").filter((p) => !p.startsWith("**Maybes** (on Home)")).join("\n\n"),
  }));
  // (Dec 18 2026, Batch 218b: Scout has a camera button on a phone. The kept text's one paperclip sentence is read as
  // today's, which names the camera first and says the photo stays out of the photo library)
  const PAPERCLIP_THEN = "Send Scout a photo or a file, like a menu, a sign, a ticket or a PDF: tap the paperclip, or paste it into the box.";
  const CAMERA_NOW = "Send Scout a photo or a file, like a menu, a sign, a ticket or a PDF. On a phone, tap the camera beside the box to take a photo. It goes to Scout and stays out of your photo library. Tap the paperclip to choose a photo or a file you already have, or paste it into the box.";
  const withCamera = (sections: { id: string; title: string; body: string }[]) => sections.map((s) => ({ ...s, body: s.body.replace(PAPERCLIP_THEN, CAMERA_NOW) }));
  // (Batch 254: the day page's button reads "+ Add a place or a plan" on every trip; the kept text's name for it is read as today's)
  const BUTTON_THEN = "**+ Add a plan for this day**";
  const BUTTON_NOW = "**+ Add a place or a plan**";
  const withButton = (sections: { id: string; title: string; body: string }[]) => sections.map((s) => ({ ...s, body: s.body.replace(BUTTON_THEN, BUTTON_NOW) }));
  // (Batch 263: what this phone keeps with no signal, with nothing to set up, and where to see it; the kept text's
  // no-signal paragraph is read as today's)
  const SIGNAL_THEN = "Wander keeps a copy of the trip on your phone. With no signal, it shows that copy and says when it was saved. Scout needs a signal to answer.";
  const SIGNAL_NOW = "Nothing to set up. Whenever Wander is open with signal, it keeps on this phone the plan for every day from today on, your notes, every paper you kept or that is shared with you, papers for immigration and the phrase card. With no signal, Wander shows them and says when they were saved; tap that line, or Settings → With no signal, to see what this phone has. Scout's answers, passport and visa details, maps and most photos need signal.";
  const withSignal = (sections: { id: string; title: string; body: string }[]) => sections.map((s) => ({ ...s, body: s.body.replace(SIGNAL_THEN, SIGNAL_NOW) }));
  it("the kept text had the no-signal paragraph once each, and today's says what the phone keeps in its place", () => {
    for (const who of ["Ken", "Larisa", "Andy"]) {
      expect(JSON.stringify(RAW[who]).split(SIGNAL_THEN).length - 1, who).toBe(1);
      expect(JSON.stringify(FIXTURE[who]).split(SIGNAL_NOW).length - 1, who).toBe(1);
    }
  });
  const FIXTURE = Object.fromEntries(Object.entries(RAW).map(([who, sections]) => [who, withSignal(withButton(withCamera(lessMaybes(sections))))]));
  it("the kept text named the day page's button once each, and today's has its new words in its place", () => {
    for (const who of ["Ken", "Larisa", "Andy"]) {
      expect(JSON.stringify(RAW[who]).split(BUTTON_THEN).length - 1, who).toBe(1);
      expect(JSON.stringify(FIXTURE[who]), who).not.toContain(BUTTON_THEN);
      expect(JSON.stringify(FIXTURE[who]).split(BUTTON_NOW).length - 1, who).toBe(1);
    }
  });
  it("the kept text had the paperclip sentence once each, and today's names the camera in its place", () => {
    for (const who of ["Ken", "Larisa", "Andy"]) {
      expect(JSON.stringify(RAW[who]).split(PAPERCLIP_THEN).length - 1, who).toBe(1);
      expect(JSON.stringify(FIXTURE[who]), who).not.toContain(PAPERCLIP_THEN);
      expect(JSON.stringify(FIXTURE[who]).split("tap the camera beside the box").length - 1, who).toBe(1);
    }
  });
  it("the kept text named Maybes in three places each, and less those it names it nowhere", () => {
    for (const who of ["Ken", "Larisa", "Andy"]) {
      expect(JSON.stringify(RAW[who]).match(/Maybes/g)?.length, who).toBe(3);
      expect(JSON.stringify(FIXTURE[who]), who).not.toMatch(/Maybes|I'm in|Interested/);
    }
  });
  const SOURCES = ["Larisa's notes", "Backroads' itinerary"];
  it("a sheet trip's text is the text of 7145670 less Maybes, to Ken, to Larisa and to Andy", () => {
    expect(sectionsFor(false, "Ken")).toEqual(FIXTURE.Ken);
    expect(sectionsFor(true, "Larisa")).toEqual(FIXTURE.Larisa);
    expect(sectionsFor(false, "Andy")).toEqual(FIXTURE.Andy);
    expect(sectionsFor(false, "Ken", false, SOURCES)).toEqual(FIXTURE.Ken);
  });
  // Allowed as whole phrases only (the lead, Nov 17): Wander's own Next and Notes tabs, a paper welcome sheet, a trip guide
  // in a person's story. A bare "tab" or "sheet" anywhere else still fails.
  const ALLOWED = [/our guide took us/gi, /the (\*\*)?Next(\*\*)? tab/gi, /the (\*\*)?Notes(\*\*)? tab/gi, /welcome sheet/gi];
  const FORBIDDEN = /\b(guide|guides|sheet|sheets|spreadsheet|spreadsheets|tab|tabs|cell|cells)\b|her itinerary/i;
  for (const [who, mine] of [["Ken", false], ["Larisa", true], ["Andy", false]] as const) {
    it(`a plan trip's help holds none of rule 2's words, to ${who}`, () => {
      const text = sectionsFor(mine, who, true, SOURCES).map((s) => `${s.title}\n${s.body}`).join("\n\n");
      let rest = text;
      for (const a of ALLOWED) rest = rest.replace(a, "");
      expect(rest.match(FORBIDDEN)?.[0] ?? null).toBeNull();
    });
  }
  it("a plan trip's help has the same sections in the same order", () => {
    const ids = (s: { id: string; title: string }[]) => s.map((x) => `${x.id}|${x.title}`);
    // (the phrases section is retitled "Phrases" on a plan trip, S3 fix 11; Batch 160 adds "WanderMints" after it; every
    // other id and title is a sheet trip's)
    expect(ids(sectionsFor(false, "Ken", true, SOURCES))).toEqual(ids(FIXTURE.Ken).flatMap((x: string) => (x === "phrases|Japanese Phrases" ? ["phrases|Phrases", "wandermints|WanderMints"] : [x])));
  });
  it("a plan trip's help says what the brief says", () => {
    const by = (who: string, mine: boolean, sources = SOURCES) => Object.fromEntries(sectionsFor(mine, who, true, sources).map((s) => [s.id, s.body]));
    const ken = by("Ken", false), larisa = by("Larisa", true);
    expect(ken["quick-start"]).toContain("Wander shows the trip's plan on your phone, arranged by day.");
    expect(ken["quick-start"]).toContain("**Budget** (what's been paid for the group, and who pays next)");
    expect(ken["quick-start"]).not.toMatch(/KL|AJ|weather/);
    expect(ken["getting-around"]).toContain("Each line says where it came from, and the bottom says when the plan was last updated.");
    expect(ken["getting-around"]).not.toMatch(/weather|Larisa wrote a detailed plan/);
    // (Batch 254: the line says who added it, "Added by Ken · come along if you like", so the help says so too)
    expect(ken["getting-around"]).toContain("**+ Add a place or a plan** puts your own plan on it");
    expect(ken["getting-around"]).toContain("tap **Find this place** to put the real place there");
    expect(ken["getting-around"]).toContain("Everyone sees it, marked as added by you.");
    expect(ken["travel-days"]).toContain("where the plan has you right now");
    expect(ken["chat"]).toContain("Scout has read the whole plan and knows what day and time it is where you are.");
    for (const q of ['"Where are we sleeping tonight?"', '"What time do we meet Backroads?"', '"When do we land in Tokyo?"', '"Anywhere for coffee near here?"']) expect(ken["chat"]).toContain(q);
    expect(ken["chat"]).toContain("Send Scout a photo or a file");
    expect(ken["the-guide"]).toBe("The plan is built from Larisa's notes and Backroads' itinerary. Wander never changes either. Where something is still open, Wander shows it as open.\n\nIf something in Wander looks different from what Larisa told you, trust Larisa. Wander may not have her latest yet.");
    expect(larisa["the-guide"]).toBe("The plan is built from your notes and Backroads' itinerary. Wander never changes either. Where something is still open, Wander shows it as open.\n\nIf something in Wander looks different from your notes, your notes are right. Wander may not have your latest yet.");
    expect(by("Ken", false, ["Backroads' itinerary"])["the-guide"]).toMatch(/^The plan is built from Backroads' itinerary\. Wander never changes it\. /);
    expect(by("Ken", false, [])["the-guide"]).toMatch(/^Wander holds the trip's plan\. Where something is still open/);
    expect(ken["notes"]).toContain('("our guide took us to her family\'s noodle shop")');
    expect(ken["notes"]).not.toContain("Arita");
    expect(ken["notes"]).not.toMatch(/Maybes|I'm in|Interested|Tell the group/);
    expect(ken["notes"]).toContain("Larisa sees yours, and you see hers.");
    expect(larisa["notes"]).toContain("Ken sees yours, and you see his.");
  });
  it("the paragraphs the brief leaves as today are today's, word for word", () => {
    const sheet = Object.fromEntries(FIXTURE.Ken.map((s: any) => [s.id, s.body]));
    const plan = Object.fromEntries(sectionsFor(false, "Ken", true, SOURCES).map((s) => [s.id, s.body]));
    for (const id of ["no-signal", "travel-info", "feedback", "getting-in"]) expect(plan[id]).toBe(sheet[id]);
    expect(plan["chat"].split("\n\n").slice(2)).toEqual(sheet["chat"].split("\n\n").slice(2));
    // (Dec 17 2026: a plan trip's notes section has one paragraph more, where photos are added, after "To write about
    // another day"; its first paragraph is its own, the test above; the rest is today's)
    const notes = plan["notes"].split("\n\n");
    // (Batch 221: and the Photos page, choosing many, and saving someone else's. Batch 222: and reacting, and words.
    // Batch 219: and cropping one's own. Batch 247: and a collage from several. Batch 248: and deleting several)
    expect(notes[2]).toBe("Your photos go on the day too. Tap **+ Add photos** at the top of Today, under the writing box in Notes, or at the bottom of a day's page, where the day's notes and photos are together. A photo is just yours unless you share it with the trip. **All photos**, beside a day's photos, shows every photo you can see, newest day first. A day of the trip with no photos yet says so there, with **Add** beside it. To share many at once, tap **Select**, then tap each photo, or **Select this day**, or **Select all**, and tap **Share with the trip** or **Keep just for me**. On a photo someone else shared, **Save to my Photos** puts a copy in your iPhone's photo library. Touch and hold a shared photo to react with any emoji. You can also write a few words under it. Open one of your own photos and tap **Crop** to pull in its sides or corners, and the whole photo is kept in case you want it back. To make one picture from several, tap **Select**, choose 2 to 9 photos, and tap **Make a collage**. To text photos home or put them in your iPhone's Photos, open one and tap the send button at the top, or tap **Select**, choose them, and tap **Send or save**. To delete several of your own photos, tap **Select**, choose them, and tap **Delete**.");
    // (Batch 264: and one paragraph on Scout's story of the trip, after the photos; it was Batch 261's summary)
    expect(notes[3]).toBe("**Scout's story of your trip**, at the top of Notes, tells each finished day from the plan, your notes and your photos, and today is told once it is over. Telling four days takes about three minutes, and the bar at the bottom of the story reads it shorter or longer, with more choices under **More**.");
    expect([notes[1], ...notes.slice(4)]).toEqual(sheet["notes"].split("\n\n").slice(1));
  });
});

describe("S3 fix 11: help sentences that match December's screens", () => {
  const SOURCES = ["Larisa's notes", "Backroads' itinerary"];
  const plan = () => Object.fromEntries(sectionsFor(false, "Ken", true, SOURCES).map((s) => [s.id, s]));
  const sheet = () => Object.fromEntries(sectionsFor(false, "Ken").map((s) => [s.id, s]));
  it("quick-start: Phrases opens a card for the country you're in", () => {
    expect(plan()["quick-start"].body).toContain("**Phrases** at the right end opens a card of phrases for the country you're in.");
    expect(plan()["quick-start"].body).not.toMatch(/日|Japanese phrases/);
  });
  it("getting-around: the word at the top left goes back", () => {
    expect(plan()["getting-around"].body).toContain("The word at the top left, like **‹ Home**, goes back where you came from.");
    expect(plan()["getting-around"].body).not.toContain("**‹ Back**");
  });
  // (Batch 143, Dec 4 2026: Next left the bar for every trip; the help says the maroon button on Today and the line it opens)
  it("travel-days: Walk and Taxi, and Train in Japan", () => {
    expect(plan()["travel-days"].body).toContain("**Walk** and **Taxi** under the line open Google Maps from where you're standing. In Japan there is **Train** as well.");
    expect(plan()["travel-days"].body).not.toContain("Get there");
  });
  it("the phrases section is titled Phrases and its button has no 日; the rest of it is today's", () => {
    expect(plan()["phrases"].title).toBe("Phrases");
    // (Batch 157: and the card's button by its own words, "Edit/Reorder")
    expect(sheet()["phrases"].body).toContain("**Edit** on the card");
    // (Batch 209: the languages at the card's top, and Add, said once, before Edit/Reorder)
    const add = "The card opens in the language of the country you're in. Tap another language at its top to change it. Tap **Add**, type what you want to say in English, and Wander finds it in the language that's open. **Add to the card** keeps it for everyone.";
    expect(plan()["phrases"].body).toBe(sheet()["phrases"].body.replace("Tap **日 Phrases** at the right end", "Tap **Phrases** at the right end").replace("\n\n**Edit** on the card", "\n\n" + add + "\n\n**Edit/Reorder** on the card").replace('"Check, please"', '"How much?"')
      // (Batch 207, Dec 17 2026: Scout changes how a line is sounded out, a plan trip's only)
      + "\n\nIs a line hard to read aloud? Tell Scout, and it writes how to say it more clearly, on everyone's card.");
    expect(plan()["phrases"].body).toContain("first on yours.\n\n" + add + "\n\n**Edit/Reorder** on the card");
    expect(plan()["phrases"].body.split("Tap **Add**").length).toBe(2);
    expect(sheet()["phrases"].body).not.toContain("Tap **Add**");
    expect(sheet()["phrases"].body).not.toContain("hard to read aloud");
    expect(plan()["phrases"].body).toMatch(/^Tap \*\*Phrases\*\* at the right end of the bar along the bottom/);
  });
  // Batch 160 (Dec 8 2026, the learning walk): the maroon button was promised on a morning Backroads leads, which has no
  // times; Convert and WanderMints were named nowhere; the Home Screen steps wait for Face ID.
  it("the maroon button comes on a day with times; Convert, the Home Screen and WanderMints are said", () => {
    expect(plan()["quick-start"].body).toContain("on a day with times a maroon button for what's next");
    expect(plan()["quick-start"].body).toContain("**Convert** says what a local price is in dollars.");
    expect(plan()["quick-start"].body).toContain("set up Face ID first: **Settings → Set up Face ID on this phone**");
    const next = Object.values(plan()).find((s) => s.body.includes("On today's page, when the day has times, the maroon button"));
    expect(next?.body).toContain("On a day Backroads leads, they set the times as the day goes, so the button comes in the evening.");
    expect(plan()["wandermints"].body).toContain("**Settings → My WanderMints**");
    expect(sheet()["wandermints"]).toBeUndefined();
    expect(sheet()["quick-start"].body).not.toContain("on a day with times");
  });
  // Batch 157 (Dec 8 2026): a new person read "Go to today" twelve days before the trip, and two who fly home before
  // Japan read about Japan's trains and landing in Tokyo.
  it("Home, before the trip and during it", () => {
    expect(plan()["quick-start"].body).toContain("**Home** opens on what matters now. Before the trip, that's your first day, and **See the day ›** opens its full page. Once you're traveling, it's today, where you sleep tonight, and tomorrow, and **Go to today ›** opens today's full page. Tap any day on the calendar to see that day.");
  });
  it("someone who flies home before Japan: no Train in Japan, no landing in Tokyo; everything else word for word", () => {
    const with_ = sectionsFor(false, "Andy", true, SOURCES), without = sectionsFor(false, "Andy", true, SOURCES, false);
    const body = (list: typeof with_, id: string) => list.find((s) => s.id === id)!.body;
    expect(body(without, "travel-days")).toContain("open Google Maps from where you're standing. In the evening,");
    expect(body(without, "chat")).toContain('"When do we fly to Hué?"');
    for (const s of without) expect(`${s.title}\n${s.body}`, s.id).not.toMatch(/Japan|Tokyo/);
    expect(body(with_, "chat")).toContain('"When do we land in Tokyo?"');
    for (const s of without) if (!["travel-days", "chat"].includes(s.id)) expect(s.body, s.id).toBe(body(with_, s.id));
    // her Guide's trip never reads it
    expect(sectionsFor(false, "Andy", false, [], false)).toEqual(sectionsFor(false, "Andy"));
  });
  it("no train that isn't booked yet in the sentence about what is open", () => {
    for (const s of Object.values(plan())) expect(s.body).not.toMatch(/isn't booked yet/);
    expect(plan()["the-guide"].body).toContain("Where something is still open, Wander shows it as open.");
  });
  it("a sheet trip's help is unchanged: 日 Phrases, ‹ Back, Get there, Japanese Phrases", () => {
    const s = sheet();
    expect(s["quick-start"].body).toContain("**日 Phrases** at the right end opens Japanese phrases.");
    expect(s["getting-around"].body).toContain("**‹ Back** goes back where you came from.");
    expect(s["travel-days"].body).toContain("**Get there** under the line opens Google Maps");
    expect(s["phrases"].title).toBe("Japanese Phrases");
    expect(s["phrases"].body).toContain("Tap **日 Phrases** at the right end");
  });
});

describe("D7 the glued words are gone from the source", () => {
  it("no {v.her} Guide, {v.Her} Guide, {v.Owners} Guide, {v.owners} plan, {v.her} plan, {v.Her} plan or a template twin", () => {
    let hits = "";
    try { hits = execFileSync("grep", ["-rnE", "\\.(her|Her|Owners|owners)\\}? (Guide|plan)\\b", "frontend/src"], { cwd: ROOT }).toString(); } catch { hits = ""; }
    expect(hits).toBe("");
  });
  it("and none of the literal 'Larisa's Guide' picked by a name test", () => {
    let hits = "";
    try { hits = execFileSync("grep", ["-rnE", "\\.mine \\? \"(Your|your) Guide\" : \"Larisa's Guide\"", "frontend/src"], { cwd: ROOT }).toString(); } catch { hits = ""; }
    expect(hits).toBe("");
  });
});

describe("D8 the day sent as text", () => {
  const line = (over: Record<string, unknown>) => ({ id: "x", date: "2026-12-17", time: null, endTime: null, timeZone: null, kind: "plan", title: "A line", detail: null, forWhom: null, place: null, confirmation: null, link: null, source: "Larisa's notes", ...over }) as any;
  const args = {
    date: "2026-12-17", city: "City A", overview: [], sleep: ["Stay A Hotel"], owner: "Larisa", tripZone: "Asia/Ho_Chi_Minh",
    plan: [], others: [
      line({ id: "a", kind: "meal", title: "Lunch at Place A", time: "12:00", source: "Larisa's notes" }),
      line({ id: "b", kind: "tour", title: "Cycle the old town", time: "14:00", source: "Backroads' itinerary" }),
    ],
  };
  it("a plan trip's day holds none of rule 2's words and ends 'from the plan for the trip'", () => {
    const text = dayText({ ...args, fromPlan: true });
    expect(text).toContain("Lunch at Place A");
    expect(text).toContain("Cycle the old town");
    expect(text).toMatch(/— from the plan for the trip$/);
    expect(text.match(/\b(guide|sheet|spreadsheet|tab|tabs|cell|cells)\b|her itinerary|rail sheet/i)?.[0] ?? null).toBeNull();
  });
  it("a Japan day, word for word (its first line has no dash: Batch 138)", () => {
    const text = dayText({ ...args, fromPlan: false });
    expect(text).toBe("Thursday, December 17: City A\n\n12:00 PM  Lunch at Place A\n2:00 PM  Cycle the old town\n\nSleeping at: Stay A Hotel\n\n— from Larisa's plan for the trip");
  });
  it("with no option it asks the phone about the open trip", () => {
    store.set("wander:last-trip-id", "trip-p");
    expect(dayText(args)).toMatch(/— from Larisa's plan for the trip$/);
    P.notePlanTrip("trip-p", true, []);
    expect(dayText(args)).toMatch(/— from the plan for the trip$/);
  });
  // (Batch 138: one hotel two families booked is named once, and a tentative booking says whose only when it can)
  const st = (name: string, tentative: boolean, who: string | null) => ({ stay: { name, tentative }, who });
  it("a hotel booked twice is named once", () => {
    expect(sleepNames([st("Stay A Hotel", false, "Family A"), st("stay a  hotel ", false, "Family B")])).toEqual(["Stay A Hotel"]);
    expect(sleepNames([st("Stay A Hotel", false, null), st("Stay B Inn", false, null)])).toEqual(["Stay A Hotel", "Stay B Inn"]);
  });
  it("every booking tentative: '(tentative)'; only some: whose", () => {
    expect(sleepNames([st("Stay A Hotel", true, "Family A"), st("Stay A Hotel", true, "Family B")])).toEqual(["Stay A Hotel (tentative)"]);
    expect(sleepNames([st("Stay A Hotel", false, "Family A"), st("Stay A Hotel", true, "P, Q, R & S")])).toEqual(["Stay A Hotel (tentative for P, Q, R & S)"]);
    expect(sleepNames([st("Stay A Hotel", false, "A"), st("Stay A Hotel", true, "B"), st("Stay A Hotel", true, "C")])).toEqual(["Stay A Hotel (tentative for B and C)"]);
    expect(sleepNames([st("Stay A Hotel", false, "A"), st("Stay A Hotel", true, "B"), st("Stay A Hotel", true, "C"), st("Stay A Hotel", true, "D")])).toEqual(["Stay A Hotel (tentative for B, C and D)"]);
  });
  it("a tentative booking with no names is never pinned on the one that has them", () => {
    expect(sleepNames([st("Stay A Hotel", false, "A"), st("Stay A Hotel", true, null)])).toEqual(["Stay A Hotel (one booking tentative)"]);
    expect(sleepNames([st("Stay A Hotel", false, "A"), st("Stay A Hotel", true, "B"), st("Stay A Hotel", true, null)])).toEqual(["Stay A Hotel (some bookings tentative)"]);
  });
});
