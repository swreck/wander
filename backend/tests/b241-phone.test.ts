/**
 * BATCH 241 on the phone (the lead's brief, Dec 22 2026: what three fresh readers found in the walk of fac0aed). Written
 * before the code, and run failing on 97c4c07. The pictures that show each on a phone are named in the hand-back.
 *
 * A. Talking to Scout with no keyboard: opening Scout never puts the cursor in the box on a phone; Home's Scout row has a
 *    mic that opens Scout already listening; Scout's welcome says the mic exists.
 * B. Scout's old money words beside newer money: the strip stops repeating a money answer older than a change to the
 *    payments; the day mark of the messages in view stays pinned at the list's top; the strip's Back names where it goes.
 * C. The tie said once, with one amount (the server's half: b241-money.test.ts).
 * D. Budget's small things: "No payments added yet.", the "Log" link named, the tab's "$" always, the split line in view
 *    with the keys up, "Start fresh" whole.
 * E. The others' lines that are over leave Home; a moved time for tomorrow stands above them; What changed names the
 *    newest change for everyone.
 * F. An answer that fits the tall sheet with its question and buttons grows it; the question shows above its answer.
 * G. Walk and Taxi on a place that is only words say that Maps will search for them.
 * H. The bar: Scout's tab dark only while open, "Ask Scout"; "See all of Today ›".
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B232Q_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const read = (p: string) => fs.readFileSync(`${SRC}/${p}`, "utf-8");
const has = (p: string) => fs.existsSync(`${SRC}/${p}`);
const lib = async (p: string): Promise<any> => (has(p) ? import(`${SRC}/${p}`) : {});
/** where the component's first early return is: every hook stands above it */
const firstEarlyReturn = (c: string) => c.indexOf("  if (!open) {\n    // Scout stepped aside");

describe("A1. on a phone, opening Scout never puts the cursor in the box", () => {
  it("one rule: a computer gets the box ready, a phone does not", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain('const boxReadyOnOpen = (): boolean => typeof window !== "undefined" && !window.matchMedia?.("(pointer: coarse)").matches;');
  });
  it("Home's row, the bar's tab and a chip's question (wander-open-chat): no focus on a phone", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toMatch(/if \(detail\?\.read\) return;\s*\/\/ \(a phone: no cursor in the box until it is tapped; Batch 241 A1\)\s*if \(!boxReadyOnOpen\(\)\) return;\s*const el = inputRef\.current;/);
  });
  it("\"Ask that\" (a question waiting in the box): no focus on a phone; the slim bar's own box still takes it", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain('      setInput(q);\n      openPanel("draft");');
    expect(c).toContain('if (how === "type" || boxReadyOnOpen()) inputRef.current?.focus();');
  });
});

describe("A2. Home's Scout row has a mic that opens Scout listening", () => {
  it("the row: a mic at its right end, read aloud as \"Talk to Scout\", where the phone can listen", () => {
    const h = read("components/HomeFirst.tsx");
    expect(h).toContain('{canTalk && (\n          <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(SCOUT_LISTEN))} data-scout-row-mic aria-label="Talk to Scout"');
    expect(h).toContain("const canTalk = voiceSupported();");
  });
  it("Scout hears it: opened to listen, and the mic started, inside the tap", async () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain('const listen = () => { openPanelRef.current("listen"); if (!voiceLiveRef.current) toggleVoiceRef.current(); };');
    expect(c).toContain("window.addEventListener(SCOUT_LISTEN, listen);");
    expect(c.indexOf("window.addEventListener(SCOUT_LISTEN, listen);")).toBeLessThan(firstEarlyReturn(c));
    expect((await lib("lib/scoutBubble.ts")).SCOUT_LISTEN).toBe("wander:scout-listen");
  });
});

describe("A3. Scout's welcome says the mic exists", () => {
  it("the lead's sentence, after \"Ask me anything about the trip.\", where the phone can listen", () => {
    const c = read("components/ChatBubble.tsx");
    // (Batch 242 G2: the sentence is the welcome's quiet line under the four questions now, lib/scoutWelcome howToWords)
    expect(c).toContain("howToWords({ speech: hasSpeechRecognition, computer: onComputer })");
    expect(read("lib/scoutWelcome.ts")).toContain('export const MIC_WORDS = "Tap the mic to talk; your words wait in the box until you send them.";');
    expect(read("lib/scoutWelcome.ts")).toContain("[o.speech ? MIC_WORDS : null,");
  });
});

describe("B1. the strip stops repeating a money answer older than a change to the payments", () => {
  it("adding, changing, taking off or putting back a payment records when", () => {
    const e = read("lib/expenses.ts");
    expect(e).toContain("export const moneyEntriesChangedAt = (): number => entriesChangedAt;");
    expect(e.match(/entriesChanged\(\);/g)).toHaveLength(4);
  });
  it("a money answer older than that is not the strip's words", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain('const moneyOld = !!latestGood?.shows?.some((x) => x.path === "/money") && moneyEntriesChangedAt() > (latestGood.at ? Date.parse(latestGood.at) : 0);');
    expect(c).toContain("const lastGood = moneyOld ? undefined : latestGood;");
    expect(c).toContain("window.addEventListener(MONEY_CHANGED, moved);");
  });
});

describe("B2. the day mark of the messages in view stays at the list's top", () => {
  it("pinned, on the panel's own ground", () => {
    const c = read("components/ChatBubble.tsx");
    // (241 round two: pinned at the list's very top edge, -12 px for its py-3; b241-round-two-phone.test.ts)
    expect(c).toContain('{marks[i] && <p data-day-mark className="sticky -top-3 z-[1] bg-[#faf8f5] py-1 text-center text-[12px] font-medium text-[#7a6b55]">{marks[i]}</p>}');
  });
  it("an answer scrolled to the top stands under the pinned mark, never behind it", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("box.scrollTop += target.getBoundingClientRect().top - box.getBoundingClientRect().top - 8 - pinnedMarkOver(box, target);");
  });
});

describe("B3. the strip's Back names the screen it returns to", () => {
  it("in the words of the tab or the page", async () => {
    const { backToWords } = await lib("lib/backTo.ts");
    expect(backToWords?.("/", "/day/2026-12-24")).toBe("Home");
    expect(backToWords?.("/money", "/day/2026-12-24")).toBe("Budget");
    expect(backToWords?.("/day/2026-12-24", "/day/2026-12-24")).toBe("Today");
    expect(backToWords?.("/day/2026-12-22", "/day/2026-12-24")).toBe("Tue, Dec 22");
    expect(backToWords?.("/somewhere", "/day/2026-12-24")).toBeNull();
    expect(backToWords?.(undefined, "/day/2026-12-24")).toBeNull();
  });
  it("\"↩ Back to Home\", by the screen one step back", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("↩ Back{backTo ? ` to ${backTo}` : \"\"}");
    expect(c).toContain("const backTo = returnTo ? backToWords(pathAt.current[historyIdx() - 1], todayPath()) : null;");
    expect(c.indexOf("useEffect(() => { pathAt.current[historyIdx()] = location.pathname; }")).toBeLessThan(firstEarlyReturn(c));
  });
});

describe("C2. Budget says the tie once", () => {
  it("no line on what each has paid against its share; ONE line with the amount once", () => {
    const b = read("pages/FamilyBudget.tsx");
    expect(b).not.toContain("evenOnesLine");
    expect(b).toContain("...(tiedTo && tiedAmount !== null ? [`each would pay ${tiedTo} ${usd(tiedAmount)}.`] : []),");
  });
});

describe("D. Budget's small things (the new Home)", () => {
  it("D1. \"No payments added yet.\"", () => {
    expect(read("pages/FamilyBudget.tsx")).toContain('{START_SIMPLE ? "No payments added yet." : "Nothing kept yet"}');
  });
  it("D2. the link at the foot named for what it opens, and its sheet's title", () => {
    const b = read("pages/FamilyBudget.tsx");
    expect(b).toContain('const EVERY_CHANGE_LINK = "See every change";');
    expect(b).toContain("{START_SIMPLE ? EVERY_CHANGE_LINK : \"Log\"}");
    expect(read("pages/MoneyPage.tsx")).toContain('<h2 className="text-[17px] font-medium text-[#3a3128]">{title}</h2>');
  });
  it("D3. Budget's tab is the \"$\" always: no family's initials there", () => {
    const n = read("components/BottomNav.tsx");
    // (241 round two: on the plan trip only; Japan's mark as before 241, in b241-round-two-phone.test.ts)
    expect(n).toContain("const dollarsAlways = START_SIMPLE && isPlanTrip();");
    expect(n).toContain('{tab.path === "/money" && payNext && !dollarsAlways ? (');
    expect(n).toContain(': tab.path === "/money" && (dollarTrip || dollarsAlways) ? (isActive ? DOLLAR_ICON_ON : DOLLAR_ICON)');
  });
  it("D4. with the keys up, the split line stands right above them, said once", () => {
    const b = read("pages/FamilyBudget.tsx");
    expect(b).toContain("const splitAboveKeys = START_SIMPLE && padOpen && !!forLine && !forLine.red;");
    expect(b).toContain("between={splitAboveKeys ? <p data-for-line data-split-above-keys");
    expect(b).toContain("{forLine && !splitAboveKeys && !error?.startsWith(forLine.words) && <p data-for-line");
  });
  it("D5. \"Start fresh\" in the panel's header, whole; its question at the conversation's end", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain("<button data-start-fresh onClick={() => { setConfirmingClear(true);");
    expect(c.match(/>\s*Start fresh\s*</g)).toHaveLength(1);
    expect(c).toContain("Clear this conversation on all your devices?");
  });
});

describe("E1. the others' lines that are over leave Home", () => {
  it("a timed line two hours after its start, with no end; at its end when it has one", async () => {
    const { othersOver } = await lib("lib/homeFirst.ts");
    const day = [{ key: "class", at: 16 * 60, end: null, who: "Bzq & Bzr" }, { key: "dinner", at: 19 * 60, end: 21 * 60, who: "Bzq & Bzr" }];
    expect([...(othersOver?.(day, 17 * 60) ?? ["?"])]).toEqual([]);
    expect([...(othersOver?.(day, 18 * 60) ?? [])]).toEqual(["class"]);
    expect([...(othersOver?.(day, 20 * 60 + 59) ?? [])]).toEqual(["class"]);
    expect([...(othersOver?.(day, 21 * 60) ?? [])]).toEqual(["class", "dinner"]);
  });
  it("an untimed line once a later timed line of the same people has begun; another family's line doesn't end it", async () => {
    const { othersOver } = await lib("lib/homeFirst.ts");
    const day = [{ key: "explore", at: null, end: null, who: "Bzq & Bzr" }, { key: "class", at: 16 * 60, end: null, who: "Bzq & Bzr" }, { key: "walk", at: null, end: null, who: "Bzs" }];
    expect([...(othersOver?.(day, 15 * 60) ?? ["?"])]).toEqual([]);
    expect([...(othersOver?.(day, 16 * 60) ?? [])]).toEqual(["explore"]);
  });
  it("Home's card uses it for \"The others today\"", () => {
    const t = read("components/TripGlance.tsx");
    // (Batch 242 F: and those their own people's card holds behind, lib/homeFirst othersBehind)
    expect(t).toContain("const theirLines = v.plan ? todays.filter((i) => theirs(i) && !partOfDayOver(i.title, tripNow) && !theirsOver.has(i.id) && !theirsBehind.has(i.id)) : [];");
  });
});

describe("E2 (replaced by Batch 242 A). \"The others today\" stands above Tomorrow, a moved time included", () => {
  it("one place for the others' part, above Tomorrow (Batch 242 A: tomorrow above this afternoon broke \"Next goes by the clock\"; b242-home-order-phone draws it)", () => {
    const h = read("components/HomeFirst.tsx");
    expect(h).not.toContain("tomorrowFirst");
    expect(h.match(/\{othersPart\}/g)).toHaveLength(1);
    expect(h.indexOf("{othersPart}")).toBeLessThan(h.indexOf("data-tomorrow-ahead"));
  });
});

describe("E3. What changed names the newest change for everyone", () => {
  it("the feed is read for every person, and the row names its newest line", () => {
    const l = read("components/HomeLinks.tsx");
    expect(l).toContain("const feed = useActivity(tripId, on);");
    // (a moved time still to come for this person names it first: b241-j-phone.test.ts, E3)
    expect(l).toContain("START_SIMPLE && feed[0] ? oneLine(activityWords(feed[0]))");
  });
});

describe("F. Scout's answer and its buttons in view", () => {
  it("F1. an answer longer than the half sheet with its question and buttons grows it to tall, once per answer", () => {
    const c = read("components/ChatBubble.tsx");
    // (the lead's second answer: whenever it is longer than the half sheet holds, a long one included)
    expect(c).toContain("if (need > box.clientHeight) setSize(\"full\");");
    expect(c).not.toContain("Math.round(visible * 0.9) - Math.round(visible * 0.58)) setSize");
    // (never with the keyboard up, never on a computer)
    expect(c).toContain("if (!box || size !== \"half\" || (vp?.kb ?? 0) > 80 || window.matchMedia?.(\"(min-width: 640px)\").matches) return;");
    expect(c).toContain("if (grownFor.current === key) return;");
    expect(c.indexOf("const grownFor = useRef<string | null>(null);")).toBeLessThan(firstEarlyReturn(c));
  });
  it("F2. the question shows above its answer", () => {
    const c = read("components/ChatBubble.tsx");
    expect(c).toContain('const target = first > 0 && bubbles[first - 1].dataset.msg === "user" ? bubbles[first - 1] : bubbles[first];');
  });
});

describe("G1. Walk and Taxi on a place that is only words", () => {
  it("say that Maps will search for the words, as Scout's buttons do", () => {
    const g = read("components/GetThere.tsx");
    expect(g).toContain("export const wordsOnly = (q: string | null | undefined): boolean => !!q && !/\\d/.test(q);");
    expect(g).toContain("Maps will search for “{search}”. Check it's the right place before you go.");
  });
  it("an added plan's place, and a line of the plan with no street", () => {
    const d = read("pages/DayPage.tsx");
    expect(d).toContain("<GetThere href={mapsLink(placeQ)} name={c.text} search={placeQ} />");
    expect(d).toContain('<GetThere href={goHref} name={i.title} mapOnly={far} search={!herMap && i.kind !== "checkin" && wordsOnly(q) ? q : null} />');
  });
});

describe("H. the bar", () => {
  it("H1. Scout's tab is dark only while its panel is open; at rest, an outline bubble like the other tabs", () => {
    const n = read("components/BottomNav.tsx");
    expect(n).toContain(': tab.path === "__scout__" && START_SIMPLE ? (isActive ? tab.icon : SCOUT_AT_REST)');
    expect(n).toContain('tab.path === "__scout__" && !START_SIMPLE ? "font-semibold text-[#3a3128]" : barWeight(isActive)');
  });
  it("H2. one name for one thing: the tab reads \"Ask Scout\", and Home's row leads with the tab's bubble", async () => {
    expect((await lib("lib/scoutBubble.ts")).SCOUT_TAB_WORDS).toBe("Ask Scout");
    expect(read("components/HomeFirst.tsx")).toContain("<path d={SCOUT_BUBBLE_PATH} />");
    expect(read("components/BottomNav.tsx")).toContain("const SCOUT_AT_REST = line(<path d={SCOUT_BUBBLE_PATH} />");
  });
  it("H3. \"See all of Today ›\", the tab's word", async () => {
    expect((await lib("lib/homeFirst.ts")).SEE_ALL_TODAY).toBe("See all of Today ›");
    expect(read("components/TripGlance.tsx")).toContain("full plan for today ›` : SEE_ALL_TODAY,");
  });
});
