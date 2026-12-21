/**
 * Batch 232m-8: the new Home's card after the ninth reader (behind the start-simple switch; components/TripGlance,
 * components/BorderPapers, lib/borders). Larisa, Wed Dec 30: at 9:00 AM reading her card; at 6:00 PM at the officer's desk
 * with the sheet open.
 * 1. A deadline that falls today takes the look of a deadline under "Deadlines in the next few days": at the card's left
 *    edge, the amber label inline before its title ("Today"), its lines under it in the same sizes and colours. No left
 *    column, no indent. Its place and every word stay.
 * 2. The Tomorrow row's count on its own line under the row's words, in the rows' style: "and 5 more ›" ("30 minutes and 5
 *    more ›" at the end of a wrapped line read as a length of time). The whole row still opens tomorrow's page.
 * 3. The band: "With Backroads today, day 6 of 8. Their guides lead the day.", a comma where the dash was; the new card's
 *    copy only.
 * 4. "If the officer asks": the hotel's name on its own line, the address under it, and the button reads "Copy address" and
 *    copies the address (it read "Copy" and copied the name and address as one). Production's papers sheet draws the same
 *    answers card, so it changes there too.
 * Hotels and streets are made up.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const B = await import("../../frontend/src/lib/borders.ts");
const F = "../frontend/src";
const src = (p: string) => { try { return fs.readFileSync(new URL(`../${F}/${p}`, import.meta.url), "utf-8"); } catch { return ""; } };
const glance = src("components/TripGlance.tsx");
const papers = src("components/BorderPapers.tsx");
const simpleAt = glance.indexOf("if (START_SIMPLE && simple) {");
const productionAt = glance.indexOf("\n  return (\n    <section className={card}>", simpleAt);
const branch = glance.slice(simpleAt, productionAt);
const production = glance.slice(productionAt);
// (232m-9: the row is todayDeadlineRow, drawn above the day's lines and, for one that asks nothing, in the deadlines block)
const todayRows = branch.slice(branch.indexOf("const todayDeadlineRow = "), branch.indexOf("const asksNothing = "));
const listRow = glance.slice(glance.indexOf("const DeadlineList = "), glance.indexOf("{/* (a hotel's deadline: that hotel's photo"));
const label = (w: string) => `isFreeCancel(i) ? "${w}" : "Deadline"}</span>`;

describe("1. Larisa, Dec 30, 9:00 AM: a deadline that falls today looks like the one under \"Deadlines in the next few days\"", () => {
  it("no left column and no indent: no fixed-width label beside the words, no flex row", () => {
    expect(todayRows.length).toBeGreaterThan(1000);
    expect(todayRows).not.toContain("w-[4.75rem]");
    expect(todayRows).not.toContain("flex gap-3");
    expect(todayRows).not.toContain("flex-1 min-w-0");
  });
  it("the label amber and inline before the title, as DeadlineList draws its date", () => {
    expect(listRow).toContain('<span className="text-[#8a5a1a]">{passed ? "Passed" : deadlineWhen(i, today)}</span> · </>}{i.title}');
    expect(todayRows).toMatch(/<span className="text-\[#8a5a1a\]">\{over \? \(startsSomething\(i\) \? "Started" : "Ended"\) : isOpening\(i\) \? \(openNow \? "Open" : "Not open"\) : isFreeCancel\(i\) \? "Today" : "Deadline"\}<\/span> · \{i\.title\}/);
  });
  it("its lines in DeadlineList's sizes and colours: the title line text-sm, each line under it text-xs grey", () => {
    expect(listRow).toContain('<span className={`block text-sm ${passed ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}>');
    expect(todayRows).toContain('<span className={`block text-sm ${over ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}>');
    expect(listRow).toContain('<span className="block text-xs text-[#6b5d4a] mt-0.5">{FREE_CANCEL_WORDS}</span>');
    expect(todayRows).toContain('{!over && isFreeCancel(i) && <span className="block text-xs text-[#6b5d4a] mt-0.5">{FREE_CANCEL_WORDS}</span>}');
    expect(todayRows).toContain('<span className="block text-xs text-[#6b5d4a] mt-0.5">\n');
  });
  it("every word stays, and the switch-off card's row is as it was", () => {
    expect(todayRows).toContain(label("Today"));
    expect(production).toContain(label("Last day"));
    expect(production).toContain('<span className={`w-[4.75rem] shrink-0 text-right text-xs pt-0.5 ${isFreeCancel(i) && !over ? "text-[#6b5d4a]" : "text-[#8a5a1a]"}`}>');
  });
});

describe("2. Larisa, Dec 30: the Tomorrow row's count on its own line", () => {
  // (Batch 236 round three, the lead's ruling after reader 236-b 8 and 9: "and N more ›" is a row of its own at the card's edge, under tomorrow's first line, as "See all of
  // today ›" ends today's; it opens tomorrow's page)
  const first = src("components/HomeFirst.tsx");
  const part = first.slice(first.indexOf("data-tomorrow-first"), first.indexOf("{fresh}"));
  it("\"and N more ›\" a row of its own, in the rows' colour and size, no leading space", () => {
    expect(part).toContain("title: `and ${tomorrow.more} more ›`");
    expect(part).not.toContain("> and {more} more ›");
  });
  it("it opens tomorrow's page, as the line above it does", () => {
    const open = part.indexOf("<li><LineRow l={tomorrow.line} open={tomorrow.open} /></li>");
    expect(open).toBeGreaterThan(-1);
    expect(part.indexOf("data-tomorrow-more")).toBeGreaterThan(open);
    expect(part.slice(part.indexOf("data-tomorrow-more"))).toContain("open={tomorrow.open}");
  });
});

describe("3. Ken, Dec 26, and Larisa, Dec 30: the band's Backroads sentence has no dash", () => {
  it("the new card: a comma where the dash was", () => {
    expect(branch).toContain("With Backroads today, day {guidedDays.indexOf(today) + 1} of {guidedDays.length}. Their guides lead the day.");
    expect(branch).not.toContain("With Backroads today —");
  });
  it("the switch-off card keeps its own words", () => {
    expect(production).toContain("With Backroads today — day {guidedDays.indexOf(today) + 1} of {guidedDays.length}. Their guides lead the day.");
  });
});

describe("4. Larisa, Dec 30, 6:00 PM, at the desk: the hotel's name alone, then its address; \"Copy address\"", () => {
  const border = { date: "2026-12-30", country: "Cambodia", flight: null, leaves: null } as any;
  const stay = (address: string | null) => ({ id: "s1", name: "Example Grand Hotel", address, checkInDate: "2026-12-30T00:00:00.000Z", checkOutDate: "2027-01-01T00:00:00.000Z", forWhom: "Ken & Larisa", tentative: false } as any);
  const where = (address: string | null) => B.deskAnswers({ stays: [stay(address)], items: [] }, "Larisa", border).find((a: any) => a.ask === "Where you're staying") as any;
  it("the name on one line and the address on the next, starting with its own first word", () => {
    const a = where("1 Example Street, Example Town, Cambodia");
    expect(a.lines).toEqual(["Example Grand Hotel", "1 Example Street, Example Town, Cambodia"]);
  });
  it("the button reads \"Copy address\" and copies the address alone", () => {
    const a = where("1 Example Street, Example Town, Cambodia");
    expect(a.copyLabel).toBe("Copy address");
    expect(a.copy).toBe("1 Example Street, Example Town, Cambodia");
  });
  it("no address in the plan: the name alone, copied as before", () => {
    const a = where(null);
    expect(a.lines).toBeUndefined();
    expect(a.copy).toBe("Example Grand Hotel");
    expect(a.copyLabel).toBeUndefined();
  });
  it("the answers card draws each line as its own line, and the button's words from the answer", () => {
    const card = papers.slice(papers.indexOf("function OfficerCard"), papers.indexOf("function ShowFull"));
    expect(card).toContain("{(a.lines || [a.words]).map((w) => <dd key={w}");
    expect(card).toContain("{...(a.copyLabel ? { label: a.copyLabel } : {})}");
    // (one card: the desk sheet and production's papers sheet both draw it)
    expect(papers.split("<OfficerCard answers={answers} />").length - 1).toBe(2);
  });
});
