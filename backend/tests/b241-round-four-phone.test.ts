/**
 * BATCH 241 ROUND FOUR, the phone and the money hint (the lead, Tue Dec 22 2026, from a fresh reader of moments 7 and 11
 * of walk-0a608aa). Written before the code, and run failing on 0a608aa. Invented people only.
 *
 * A. On the plan trip, following a button in Scout's answer closes Scout completely: no small bar over the page (it said
 *    the page's own fact again, and made a third way into Scout). A button for the page already behind the sheet only
 *    closes the sheet. The bar stays for the chevron. Japan as before.
 * B. Scout reopened on a later day: every earlier day folds into one "Earlier" row at the top of the log, opened in place
 *    by a tap; folded, no earlier message, mark or button is in the log, and it stays folded after a new question. A
 *    person with any earlier message opens on the "Today" mark, "Ask me anything about the trip." and the questions,
 *    never the first-time paragraph; on Budget the first question is "Who pays next?".
 * C. An empty Budget: Scout says no payments have been added yet, and that a payment just made can be added in Budget or
 *    told to Scout. Never "whoever picks up the next thing can just pay it".
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const mod = async (p: string): Promise<any> => import(`${SRC}/${p}`);

describe("A. following a button in Scout's answer closes Scout on the plan trip", () => {
  it("the answer's buttons say they were followed", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("<button key={s.path} onClick={() => openScreen(s.path, s.headline, true)}");
  });
  it("followed on a plan trip: Scout closes, no bar, nothing to go back to; the page already behind only closes the sheet", () => {
    const c = read("components/ChatBubble.tsx");
    const at = c.indexOf("if (followed && isPlanTrip()) {");
    expect(at).toBeGreaterThan(0);
    const branch = c.slice(at, c.indexOf("return;\n    }\n    setOpen(false);", at));
    expect(branch).toContain("setOpen(false);");
    expect(branch).toContain("setDocked(false);");
    expect(branch).toContain("setReturnTo(null);");
    expect(branch).not.toContain("setDocked(true)");
    expect(branch).not.toContain("justMoved");
    expect(branch).toContain("if (path === here || path === window.location.pathname) return;");
  });
  it("the chevron still leaves the bar, and Scout's own moves (\"show me…\") are as before", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("if (messages.length > 0) setDocked(true);");
    expect(c).toContain("openScreen(goTo.path, goTo.headline);");
  });
});

describe("B. earlier days fold into one row", () => {
  const at = (iso: string) => new Date(iso);
  const now = at("2026-12-24T19:00:00");
  it("one earlier day: named, every message of it folded", async () => {
    const m = await mod("lib/scoutDayMarks.ts");
    expect(typeof m.earlierFold).toBe("function");
    const tue = [{ at: "2026-12-22T18:00:00" }, { at: "2026-12-22T18:00:20" }];
    expect(m.earlierFold(tue, now)).toEqual({ count: 2, words: "Earlier · Tue, Dec 22" });
    // (after a question today: still folded, today's own messages after it)
    expect(m.earlierFold([...tue, { at: "2026-12-24T19:01:00" }, { at: "2026-12-24T19:01:20" }], now)).toEqual({ count: 2, words: "Earlier · Tue, Dec 22" });
    // (a message with no time goes with the one before it)
    expect(m.earlierFold([...tue, {}, { at: "2026-12-24T19:01:00" }], now)).toEqual({ count: 3, words: "Earlier · Tue, Dec 22" });
  });
  it("yesterday, as the day marks say it; several days, plain \"Earlier\"", async () => {
    const m = await mod("lib/scoutDayMarks.ts");
    expect(m.earlierFold([{ at: "2026-12-23T09:00:00" }], now)).toEqual({ count: 1, words: "Earlier · Yesterday" });
    expect(m.earlierFold([{ at: "2026-12-21T09:00:00" }, { at: "2026-12-23T09:00:00" }], now)).toEqual({ count: 2, words: "Earlier" });
  });
  it("nothing from an earlier day: no fold", async () => {
    const m = await mod("lib/scoutDayMarks.ts");
    expect(m.earlierFold([], now)).toBe(null);
    expect(m.earlierFold([{ at: "2026-12-24T08:00:00" }], now)).toBe(null);
    expect(m.earlierFold([{}], now)).toBe(null);
  });
  it("the log: the row at its top, the folded messages not drawn at all, opened by a tap, folded again at the next opening; plan trip only", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("const fold = isPlanTrip() ? earlierFold(messages) : null;");
    expect(c).toContain("useEffect(() => { if (!open) setShowEarlier(false); }, [open]);");
    expect(c).toContain("const hidden = fold && !showEarlier ? fold.count : 0;");
    expect(c).toContain("<button data-scout-earlier onClick={() => setShowEarlier(true)}");
    expect(c).toContain("{messages.map((msg, i) => i < hidden ? null : (");
    // (the hooks sit above the component's early return)
    expect(c.indexOf("const [showEarlier, setShowEarlier] = useState(false);")).toBeLessThan(c.indexOf("  if (!open) {"));
  });
  it("a returning person's opening: the Today mark, one short sentence, the questions; never the first-time paragraph", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("Today</p>{welcomeBack}</div>}");
    const back = c.slice(c.indexOf("const welcomeBack = ("), c.indexOf("const onSheetTouchStart"));
    expect(back).toContain("<p data-scout-opening>Ask me anything about the trip.</p>");
    expect(back).not.toContain("I'm Scout");
    expect(back).not.toContain("Tap the camera");
    expect(back).toContain('askChips(location.pathname === "/money" ? ["Who pays next?", ...ASK_CHIPS.slice(0, 3)] : ASK_CHIPS)');
    // (the first-time paragraph only for a person with no messages at all)
    expect(c).toContain("{messages.length === 0 && welcome}");
  });
});

describe("C. an empty Budget: no payments in Wander yet, and how to add one just made", () => {
  it("the hint Scout gets with an empty Budget", async () => {
    const m = await import("../src/services/scoutFamilyMoney.js");
    const say: string = (m as any).NO_PAYMENTS_SAY;
    expect(typeof say).toBe("string");
    expect(say).toContain("no payments have been added yet");
    expect(say).toContain("if they have just paid for something, they can add it in Budget (the button under your answer) or tell you the amount");
    expect(say).toContain("Never say who should pay next, nor that whoever pays next can just pay it");
    expect(say).not.toMatch(/\bkept\b(?!")/);
  });
});
