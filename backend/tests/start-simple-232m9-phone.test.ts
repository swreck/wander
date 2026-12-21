/**
 * Batch 232m-9: the new Home's card after the tenth reader (behind the start-simple switch; components/TripGlance,
 * components/HomeFirst). Larisa, Wed Dec 30, 9:00 AM, in Hoi An, the morning she flies to Cambodia: her own day first.
 * 1. A deadline that falls today and asks nothing (a free-cancellation window, its line "Nothing to do unless plans
 *    change.", or "Ended" once its time has passed) leaves its place above the day's lines and goes first in the
 *    deadlines block, in 232m-8's look, "Today". The block's heading: "Deadlines today and in the next few days" with
 *    later ones; "Deadline today" alone ("Deadlines today" for two or more); as before when none is today. A deadline
 *    today that asks for an action stays above the day's lines.
 * 2. The border's row outside its landing window: inside the day's lines, directly above "and N more today ›" or "See all
 *    of today ›" (it was after it). Inside the window: the card's first row, unchanged.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const card = src("components/HomeFirst.tsx");
const simpleAt = glance.indexOf("if (START_SIMPLE && simple) {");
const productionAt = glance.indexOf("\n  return (\n    <section className={card}>", simpleAt);
const branch = glance.slice(simpleAt, productionAt);
const production = glance.slice(productionAt);
const soon = branch.slice(branch.indexOf("const deadlinesSoon = "), branch.indexOf("// (a line of today's opens the day page at it"));
// DeadlineList's own row, and the new card's copy of it under today's heading
const listBody = (() => { const a = glance.indexOf("const DeadlineList = "), b = glance.indexOf("{list.map((i) => {\n", a) + "{list.map((i) => {\n".length; return glance.slice(b, glance.indexOf("        })}\n      </ul>", b)); })();
const copyBody = (() => { const a = branch.indexOf("const soonRow = (i: GuideItem) => {\n"); const b = branch.indexOf("const title = soonFirst.title;\n", a) + "const title = soonFirst.title;\n".length; return branch.slice(b, branch.indexOf("    };\n", b)); })();

describe("1. Larisa, Dec 30, 9:00 AM: a deadline today that asks nothing goes first in the deadlines block", () => {
  it("asks nothing: a free-cancellation window, the row that says \"Nothing to do unless plans change.\"", () => {
    expect(branch).toContain("const asksNothing = (i: GuideItem) => isFreeCancel(i);");
    expect(branch).toContain("{!over && isFreeCancel(i) && <span className=\"block text-xs text-[#6b5d4a] mt-0.5\">{FREE_CANCEL_WORDS}</span>}");
  });
  it("Larisa, Dec 30, after 9:59 PM: a free-cancellation window whose time has passed today (\"Ended\") stays in the block, never back above her lines", () => {
    const rule = branch.slice(branch.indexOf("const asksNothing = "), branch.indexOf("\n", branch.indexOf("const asksNothing = ")));
    expect(rule).not.toContain("deadlineOver");
    expect(rule).not.toContain("over");
    // (one that has passed today is still among today's: the card's own filter keeps it while just passed)
    expect(glance).toContain("(!deadlineOver(i, tz) || (deadlineJustPassed(i, tz) && passedForMe(i)))");
    // (in the block it is drawn by the same row, which reads "Ended" and its time, with no "Nothing to do" line)
    expect(soon).toContain("<ul>{todayQuiet.map(todayDeadlineRow)}</ul>");
    expect(branch).toContain('{over ? (startsSomething(i) ? "Started" : "Ended") : isOpening(i)');
  });
  it("above the day's lines only the deadlines today that ask for an action", () => {
    expect(branch).toContain("const todayToAct = todayDeadlines.filter((i) => !asksNothing(i));");
    expect(branch).toContain("const deadlinesToday = todayToAct.length > 0 ? <ul data-deadlines-today>{todayToAct.map(todayDeadlineRow)}</ul> : null;");
  });
  it("the ones that ask nothing first in the deadlines block, in 232m-8's row (\"Today\"), the next few days' under them", () => {
    expect(branch).toContain("const todayQuiet = todayDeadlines.filter(asksNothing);");
    expect(soon).toContain("<ul>{todayQuiet.map(todayDeadlineRow)}</ul>");
    expect(soon.indexOf("todayQuiet.map(todayDeadlineRow)")).toBeLessThan(soon.indexOf("soonFirst.list.map(soonRow)"));
    expect(soon.indexOf("data-deadlines-today-quiet")).toBeLessThan(soon.indexOf("<DeadlineList "));
    // (the same row as above the lines: its label "Today" for a free-cancellation window, 232m-7 and 232m-8)
    expect(branch).toContain('isFreeCancel(i) ? "Today" : "Deadline"}</span> · {i.title}');
  });
  it("the block's heading fits what it holds", () => {
    expect(soon).toContain('{soonFirst.list.length > 0 ? "Deadlines today and in the next few days" : todayQuiet.length > 1 ? "Deadlines today" : "Deadline today"}');
    // (with none today, the lists as before, each under its own heading)
    expect(soon).toContain("{soonLists.map((d) => todayQuiet.length > 0 && d === soonFirst ? null : <DeadlineList key={d.title} list={d.list} title={d.title} />)}");
    expect(branch).toContain('title: "Deadlines in the next few days" },');
  });
  it("the next few days' rows under it are DeadlineList's own row, character for character, its list's title with them", () => {
    expect(listBody.length).toBeGreaterThan(2000);
    expect(copyBody).toBe(listBody);
    expect(branch).toContain("const soonFirst = soonLists[0];");
  });
  it("the switch-off card is as it was: its deadlines on their day first, its DeadlineList with its own heading", () => {
    expect(production).toContain('<DeadlineList list={deadlinesAhead(tomorrow, 3).filter((i) => !deadlineOnDate(i, today) && !deadlineOver(i, tz))} title="Deadlines in the next few days" />');
    expect(production).not.toContain("Deadline today");
    expect(production).not.toContain("asksNothing");
  });
});

describe("2. Larisa, Dec 30, 9:00 AM: the border's row inside her day's lines, above the row that ends them", () => {
  // (Batch 236 round two, the lead's ruling after reader 236-A 1: one list, whether or not the day has lines of hers)
  // (Batch 236 round six: the own lines are drawn with "Before your flight" before the first jumped line, the same list)
  const ul = card.slice(card.indexOf("next.lines.map((l) => <Fragment key={l.key}>"), card.indexOf("</ul>", card.indexOf("next.lines.map((l) => <Fragment key={l.key}>")));
  it("in the list of today's lines: after the last line, directly above \"and N more today ›\" or \"See all of today ›\"", () => {
    expect(ul).toContain("{papersRow && <li>{papersRow}</li>}");
    expect(ul.indexOf("{papersRow && <li>{papersRow}</li>}")).toBeGreaterThan(ul.indexOf("next.lines.map"));
    expect(ul.indexOf("{papersRow && <li>{papersRow}</li>}")).toBeLessThan(ul.indexOf("{moreToday"));
    expect(ul.indexOf("{moreToday")).toBeLessThan(ul.indexOf("data-see-all-today"));
  });
  it("with no line of hers left today: above \"See all of today ›\"", () => {
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one list; with no line of hers it starts "Nothing on the plan for you today." and ends with the same row)
    const empty = card.slice(card.indexOf("data-next-empty"), card.indexOf("</ul>", card.indexOf("data-next-empty")));
    expect(empty.indexOf("{papersRow && <li>{papersRow}</li>}")).toBeGreaterThan(0);
    expect(empty.indexOf("{papersRow && <li>{papersRow}</li>}")).toBeLessThan(empty.indexOf("<li data-see-all-today>"));
  });
  it("drawn there only: nothing after the row that ends the lines, the kept-papers row with it, under the lines' titles", () => {
    expect(card.split("data-papers-own").length - 1).toBe(1);
    expect(card.split("{papersRow}").length - 1).toBe(1);
    expect(card).not.toContain("{papers && (");
    // (Batch 236 round two, the lead's ruling after reader 236-A 1: one left edge: under the lines' words, at the card's inner edge)
    expect(card).not.toContain('w-[4.75rem]');
  });
  it("inside the border's landing window: the card's first row, unchanged", () => {
    expect(card).toContain('{papersFirst && <div data-card-part="papers-first">{papersFirst}</div>}');
    expect(card.indexOf('data-card-part="papers-first"')).toBeLessThan(card.indexOf('data-card-part="own"'));
  });
});
