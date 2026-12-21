/**
 * Batch 232m: what the new Home had dropped, and one note for a person who knew the old one (behind the start-simple
 * switch). Names are Ken, Larisa, Andy, Julie or made up.
 * A. Deadlines stay on Home: production's lines, in its words, for the people it shows them to, over its span of days. A
 *    deadline on its day is first in the card, above "Next for you"; the next few days' are at the card's foot, after the
 *    others' plans. The rows are the switch-off card's own (a copy, kept the same here) and its DeadlineList.
 * C. The note: shown once, on the first open of the new Home, on a phone where Home had been drawn before (Ken and Larisa);
 *    never to a new person. "Got it", or a tap outside it, closes it for good. The lead's words.
 * D. The To-dos and deadlines row with nothing that asks something of Larisa, beside her free-cancellation deadline on
 *    Home: "Nothing for you to do right now", in both builds (232m-2). Its count is unchanged.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

// (a phone that has drawn production's Home: its copy of the to-dos, and nothing of the new Home's yet)
const store = new Map<string, string>([["wander:actions-copy:trip-a", "{\"list\":[]}"]]);
(globalThis as Record<string, unknown>).localStorage = {
  get length() { return store.size; },
  key: (k: number) => [...store.keys()][k] ?? null,
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => { store.set(k, String(v)); },
  removeItem: (k: string) => { store.delete(k); },
};
const H = await import("../../frontend/src/lib/homeFirst.ts");
const fn = (name: string) => (H as Record<string, unknown>)[name] as ((...a: unknown[]) => unknown) | undefined;
const read = (p: string) => fs.readFileSync(new URL(`../../frontend/src/${p}`, import.meta.url), "utf-8");
const glance = read("components/TripGlance.tsx");
const first = read("components/HomeFirst.tsx");
const overview = read("pages/TripOverview.tsx");
const lib = read("lib/homeFirst.ts");

describe("A. Larisa on Dec 26 and Dec 30: her deadline stays on Home", () => {
  const simpleAt = glance.indexOf("if (START_SIMPLE && simple) {");
  const simple = glance.slice(simpleAt, glance.indexOf("\n  return (\n    <section className={card}>", simpleAt));
  const production = glance.slice(glance.indexOf("\n  return (\n    <section className={card}>", simpleAt));
  const rowsOf = (s: string) => { const a = s.indexOf("{todayDeadlines.map((i) => {"); return a < 0 ? "" : s.slice(a, s.indexOf("\n            })}", a)); };
  // (232m-9: the new card's row is one function, todayDeadlineRow, drawn above the lines and in the deadlines block)
  const simpleRows = simple.slice(simple.indexOf("const todayDeadlineRow = "), simple.indexOf("const asksNothing = "));
  it("on its day: the switch-off card's own rows, the same words but for one, for the same people", () => {
    expect(simple.length).toBeGreaterThan(1000);
    expect(rowsOf(production).length).toBeGreaterThan(1500);
    // (232m-7: a free-cancellation window on its day reads "Today" in the new card, "Last day" in the switch-off card.
    // 232m-8: the new card draws them in DeadlineList's look, so the two copies keep the same words and logic, line by
    // line, not the same markup)
    const label = (w: string) => `isFreeCancel(i) ? "${w}" : "Deadline"}</span>`;
    expect(rowsOf(production)).toContain(label("Last day"));
    const own = rowsOf(production);
    const words = [
      own.match(/const time = [^\n]+/)![0],
      own.match(/const opensAt = [^\n]+/)![0],
      own.match(/const openNow = [^\n]+/)![0],
      own.match(/onClick=\{\(\) => \{ const t = rowToOpen\(i, data\.items\); openDay\(ymd\(t\.date\), t\.id\); \}\}/)![0],
      own.match(/\{over \? \(startsSomething\(i\)[^\n]+?\}<\/span>/)![0].replace(label("Last day"), label("Today")),
      "{i.title}",
      own.match(/\{\[over && startsSomething\(i\)[^\n]+/)![0],
      own.match(/\{over && \/reconfirm[^\n]+/)![0],
      "{!over && isFreeCancel(i) && <span",
      "{FREE_CANCEL_WORDS}</span>}",
    ];
    expect(simpleRows.length).toBeGreaterThan(1500);
    for (const w of words) expect(simpleRows).toContain(w);
    expect(simpleRows).not.toContain(label("Last day"));
    // (todayDeadlines is production's own list: on its day, not marked done, and theirs)
    expect(glance).toContain("const todayDeadlines = data.items.filter((i) => deadlineOnDate(i, today) && !doneMarks.has(deadlineKey(i)) && deadlineIsMine(i, data.items, me));");
  });
  it("the next few days: production's three lists, its filters and its headings", () => {
    for (const [filter, title] of [
      ["!deadlineOnDate(i, today) && !deadlineOver(i, tz)", "Deadlines in the next few days"],
      ["!deadlineOnDate(i, today) && deadlineOver(i, tz) && !startsSomething(i)", "Just passed"],
      ["!deadlineOnDate(i, today) && deadlineOver(i, tz) && startsSomething(i)", "Now in effect"],
    ]) {
      expect(production).toContain(`<DeadlineList list={deadlinesAhead(tomorrow, 3).filter((i) => ${filter})} title="${title}" />`);
      expect(simple).toContain(`{ list: deadlinesAhead(tomorrow, 3).filter((i) => ${filter}), title: "${title}" }`);
    }
    // (232m-9: with a deadline today that asks nothing, the first list is drawn under it, in DeadlineList's row)
    expect(simple).toContain("{soonLists.map((d) => todayQuiet.length > 0 && d === soonFirst ? null : <DeadlineList key={d.title} list={d.list} title={d.title} />)}");
  });
  it("both reach the card", () => {
    expect(simple).toContain("deadlinesToday={deadlinesToday}");
    expect(simple).toContain("deadlinesSoon={deadlinesSoon}");
  });
  it("in the card: on its day first, above \"Next for you\"; the next few days after the others' plans, before tomorrow (232m-7)", () => {
    const card = first.slice(first.indexOf("export function FirstCard("));
    const at = (s: string) => { const k = card.indexOf(s); expect(k, s).toBeGreaterThan(-1); return k; };
    expect(at("{band(weatherLines.length")).toBeLessThan(at("data-card-part=\"deadlines-today\""));
    expect(at("data-card-part=\"deadlines-today\"")).toBeLessThan(at("<div data-card-part=\"own\""));
    expect(at("<div data-card-part=\"own\"")).toBeLessThan(at("{cardHeading(next.lines, next.outOfOrder)}"));
    // (Batch 236 round four, the lead's ruling after reader 236-c 8: the person's own deadlines of the next few days before the others' plans)
    // (Batch 240, the lead after three fresh readers: the others' plans today stand with today's things, after Tonight and above Tomorrow)
    expect(at("data-card-part=\"others\"")).toBeLessThan(at("data-card-part=\"deadlines-soon\""));
    // (Batch 236 round three, the lead's ruling after reader 236-b 9: the bottom Tomorrow in the card's one form for Tomorrow)
    expect(at("data-tomorrow-first")).toBeLessThan(at("data-card-part=\"deadlines-soon\""));
  });
});

describe("B. Larisa's WanderMint on a later visit to Home", () => {
  // (Scout's "ask" tip never shows on Home under the switch: Scout's card is there, and ScoutTip is drawn with scoutCard.
  // The mint and Face ID's card read the tip without that, and gave way, on every visit, to a tip that never came.)
  it("the mint and the first steps read Scout's tips as Home shows them", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 12: the new Home draws no Scout tip, so Home shows none; the mint still asks the tip's own rule)
    expect(overview).not.toContain("<ScoutTip");
    expect(read("components/EggCard.tsx")).toContain("tipDue: !!user?.displayName && !!tipNow(tripId, user.displayName, usedNow(me || \"\"), true),");
    expect(read("lib/firstStepsHere.ts")).toContain("return !!me && !!id && !!tripId && !!tipNow(tripId, me, usedNow(id), true);");
  });
});

describe("C. The note: Larisa's first open of the new Home", () => {
  it("its words are the lead's, its title never \"What changed\", one button", () => {
    expect(H.NEW_HOME_NOTE).toEqual({
      title: "Home has a new look",
      lines: [
        "Your own plans for today come first. What the others are doing is right under them.",
        "Ask Scout anything from the row near the top.",
        "History is now called What changed.",
        "The plan itself is the same.",
      ],
      button: "Got it",
    });
    expect(H.NEW_HOME_NOTE.title).not.toMatch(/what changed/i);
    // (Batch 236 B: the row that followed the note in the file is gone; the visit's one offer follows it now)
    const note = first.slice(first.indexOf("export function NewHomeNote()"), first.indexOf("/** The visit's one offer"));
    expect(note.length).toBeGreaterThan(200);
    expect(note.match(/<button/g)?.length).toBe(1);
  });
  it("whose phone: one where Home was drawn before and the new Home never was", () => {
    const rule = fn("firstOpenOfNewHome")!;
    // (Larisa's phone: production's Home has kept her to-dos; the new Home has counted nothing)
    expect(rule(["wander_token", "wander:last-trip-id", "wander:actions-copy:trip-a", "wander:guide-copy:trip-a"])).toBe(true);
    // (a new person, opened from the invitation: nothing of Home kept yet, though the plan's copy may be)
    expect(rule([])).toBe(false);
    expect(rule(["wander_token", "wander_user", "wander:last-trip-id", "wander:guide-copy:trip-a"])).toBe(false);
    // (the new Home drawn here before, whoever it was for: not its first open)
    expect(rule(["wander:actions-copy:trip-a", "wander:home-visits:trip-a:person-1"])).toBe(false);
    expect(rule(["wander:home-visits:trip-a:person-1"])).toBe(false);
  });
  it("decided before the new Home counts its first visit; shown until closed, then never again", () => {
    // (the greeting counts the visit as Home draws: the rule is read first, so the count it writes never hides the note)
    expect(fn("homeVisitNow")!("trip-a", "person-1")).toBe(1);
    expect(store.has("wander:home-visits:trip-a:person-1")).toBe(true);
    expect(fn("newHomeFirstOpen")!()).toBe(true);
    expect(fn("newHomeNoteDue")!()).toBe(true);
    fn("newHomeNoteClosed")!();
    expect(fn("newHomeNoteDue")!()).toBe(false);
    const visitNow = lib.slice(lib.indexOf("export function homeVisitNow("));
    expect(visitNow.indexOf("newHomeFirstOpen();")).toBeLessThan(visitNow.indexOf("localStorage.setItem(key"));
  });
  it("\"Got it\", a tap outside it and Escape each close it for good; it takes the visit's one ask", () => {
    const note = first.slice(first.indexOf("export function NewHomeNote()"), first.indexOf("/** The visit's one offer"));
    expect(note).toContain("if (due) takeVisitAsk(NEW_HOME_ASK);");
    expect(note).toContain("const close = () => { newHomeNoteClosed(); setOpen(false); };");
    expect(note).toContain("bg-black/20\" onClick={close} data-new-home-note>");
    expect(note).toContain("onClick={(e) => e.stopPropagation()}");
    expect(note).toContain("<button type=\"button\" onClick={close} data-new-home-note-close");
    expect(note).toContain("if (e.key === \"Escape\") { newHomeNoteClosed(); setOpen(false); }");
    // (hooks above the early return)
    expect(note.indexOf("useEffect(")).toBeLessThan(note.indexOf("if (!open) return null;"));
  });
  it("only on the new Home, above the greeting that counts the visit", () => {
    // (Batch 236 A: the greeting is row 1 of the top, HomeTop, which counts nothing; the visit is counted by the offer's
    // spot further down the page, so the note still decides this phone's first open before Home's first visit is counted)
    // (Batch 236 round four, the lead's ruling after reader 236-c 4: the fade before the bar stands beside the note, the new Home's only)
    expect(overview).toContain("{simple ? <><NewHomeNote /><HomeBarFade />\n          <HomeTop tripId={trip!.id}");
    expect(overview.indexOf("<NewHomeNote />")).toBeLessThan(overview.indexOf("{simple && <OfferSpot tripId={trip!.id}>"));
    expect(read("components/HomeFirst.tsx")).toMatch(/export function OfferSpot\([^)]*\) \{\n  const visit = useHomeVisit\(tripId\);/);
    expect(overview).toContain("const simple = START_SIMPLE && !fromHome;");
  });
});

describe("D. The To-dos and deadlines row beside a deadline that asks nothing (232m-2)", () => {
  const links = read("components/HomeLinks.tsx");
  const summary = read("lib/todoSummary.ts");
  it("says there is nothing for her to do, in both builds", () => {
    expect(links).toContain('if (!s.count) return "Nothing for you to do right now";');
    expect(links).not.toContain('"Nothing for you right now"');
    expect(links).not.toMatch(/START_SIMPLE[^\n]*Nothing for you/);
  });
  it("counts as before: only what asks something of her", () => {
    expect(summary).toMatch(/isMyDeadline\(i, me\) && asksSomething\(i\)/);
  });
});
