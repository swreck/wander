/**
 * BATCH 239 on the phone (the lead's ruling, Dec 21 2026). Written before the code, and run failing on d55efa9.
 *
 * 3. Scout's panel: a day mark stands between messages of different days, as Messages has it, so yesterday's answer
 *    never reads as today's (reader C: yesterday's "pays next" answer straight above today's tie).
 * 4. Scout's panel: once open, no suggested question appears late (reader B saw a third arrive when the mic took the
 *    cursor and the 52 pt kept for the iPhone keyboard's bar went: ChatBubble's iosBarLift).
 * 5. Budget's sheet: a payment for today leaves out whoever the plan has landing later than now, one line says so with
 *    the time, and one tap counts them.
 * 6. Budget, in a tie: the amount is said once, and the headline never ends a line on "or".
 * 7. The sheet's title is the button's: "+ Add a payment" opens "Add a payment".
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const has = (p: string) => fs.existsSync(`${SRC}/${p}`);
const lib = async (p: string): Promise<any> => (has(p) ? import(`${SRC}/${p}`) : {});

describe("3. a day mark between messages of different days", () => {
  const now = new Date(2026, 11, 23, 21, 0);
  const at = (d: number, h: number) => new Date(2026, 11, d, h, 0).toISOString();
  it("yesterday's answer, then today's question: each day is marked", async () => {
    const { dayMarks } = await lib("lib/scoutDayMarks.ts");
    expect(dayMarks?.([{ at: at(22, 21) }, { at: at(22, 21) }, { at: at(23, 21) }, { at: at(23, 21) }], now)).toEqual(["Yesterday", null, "Today", null]);
  });
  it("a conversation all of today has no mark; an older day is named", async () => {
    const { dayMarks } = await lib("lib/scoutDayMarks.ts");
    expect(dayMarks?.([{ at: at(23, 9) }, { at: at(23, 9) }], now)).toEqual([null, null]);
    expect(dayMarks?.([{ at: at(20, 9) }, {}, { at: at(23, 9) }], now)).toEqual(["Sun, Dec 20", null, "Today"]);
  });
  it("the panel draws them before the messages they head", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("const marks = dayMarks(messages);");
    expect(c).toMatch(/\{marks\[i\] && <p data-day-mark[^>]*>\{marks\[i\]\}<\/p>\}\s*<div data-msg=\{msg\.role\}/);
  });
});

describe("4. once the panel is open, no suggested question appears late", () => {
  it("the count only falls while it stays open, and starts again when it opens", () => {
    const c = read("components/ChatBubble.tsx");
    // (Batch 242 G3: the same rule, with the welcome's how-to line kept away the same way; not yet laid out, no cap)
    expect(c).toContain("const n = !laidOut || chipsCap.current === null ? whole : Math.min(whole, chipsCap.current);");
    expect(c).toContain("useEffect(() => { if (!open) { chipsCap.current = null; howtoCap.current = null; } }, [open]);");
    // (its hooks above the panel's first early return)
    expect(c.indexOf("const chipsCap = useRef")).toBeLessThan(c.indexOf("if (!open) {\n    // Scout stepped aside"));
  });
});

describe("5. a payment for today leaves out whoever lands later than now", () => {
  const there = ["Bzq", "Bzr", "Bzw", "Bzs"];
  const late = [{ name: "Bzw", time: "23:05", at: "11:05 PM" }];
  it("today: everyone but them, and one line with the time", async () => {
    const L = await lib("lib/landsLater.ts");
    expect(L.forByDefault?.(there, late, "2026-12-23", "2026-12-23")).toEqual({ names: ["Bzq", "Bzr", "Bzs"], late });
    expect(L.landingLine?.(late)).toBe("Bzw lands at 11:05 PM, so isn't counted.");
    expect(L.countThemWords?.(late)).toBe("Count Bzw too");
  });
  it("another day: everyone on the trip that day, as before", async () => {
    const L = await lib("lib/landsLater.ts");
    expect(L.forByDefault?.(there, late, "2026-12-22", "2026-12-23")).toEqual({ names: there, late: [] });
  });
  it("the sheet uses it: the pill, the line, the tap, and the list it sends", () => {
    const b = read("pages/FamilyBudget.tsx");
    expect(b).toContain("forByDefault(there.map((p) => p.name), f.landsLater, day, f.today)");
    expect(b).toContain("`✓ Everyone on the trip now (${byDefault.names.length})`");
    expect(b).toContain("<p data-lands-later className=\"text-[13px] text-[#514636]\">{landingLine(late)}</p>");
    // (the tap brings back the plain "Everyone on the trip that day" with them in it, and sends that whole list, since
    // the server's own default now leaves a late lander out)
    expect(b).toContain("onClick={() => setCountLate(true)} className={plain}>{countThemWords(late)}</button>");
    expect(b).toContain("!item && forSome === null && !noneYet && !countLate ? forByDefault(");
    expect(b).toContain("const forPeople = forSome ?? (noneYet ? everyoneNames : late.length ? byDefault.names : countLate ? there.map((p) => p.name) : null);");
  });
});

describe("6. in a tie the amount is said once, and no line ends on \"or\"", () => {
  const f = { balance: { "A & B": -34.54, "C & D": -34.54, "E & F": 69.08 }, even: [{ from: "A & B", to: "E & F", usd: 34.54 }, { from: "C & D", to: "E & F", usd: 34.54 }] };
  it("the families of the tie pay one family what they are behind: one sentence without the amount", async () => {
    const P = await lib("lib/payNext.ts");
    expect(P.tiedEvenTo?.(f, ["A & B", "C & D"])).toBe("E & F");
    expect(P.tiedEvenTo?.({ ...f, even: [{ from: "A & B", to: "E & F", usd: 34.54 }, { from: "C & D", to: "A & B", usd: 34.54 }] }, ["A & B", "C & D"])).toBeNull();
    const b = read("pages/FamilyBudget.tsx");
    // (Batch 241 C2: the tie said once, so the one line carries the amount once: "each would pay C & D $34.51.")
    expect(b).toContain("...(tiedTo && tiedAmount !== null ? [`each would pay ${tiedTo} ${usd(tiedAmount)}.`] : []),");
  });
  it("\"or\" sits with the family after it", () => {
    const b = read("pages/FamilyBudget.tsx");
    expect(b).toMatch(/<span className="inline-flex items-center gap-2 min-w-0">\s*\{i > 0 && i === nextOnes\.length - 1 && <span data-pays-next-or>or<\/span>\}\s*<PayNextBadge/);
  });
});

describe("7. the sheet is named as its button", () => {
  it("\"+ Add a payment\" opens \"Add a payment\"", () => {
    const b = read("pages/FamilyBudget.tsx");
    expect(b).toContain("{START_SIMPLE ? \"+ Add a payment\" : \"+ Add entry\"}");
    expect(b).toContain("const title = item ? \"Change entry\" : START_SIMPLE ? \"Add a payment\" : \"Add entry\";");
  });
});
