/**
 * BATCH 242 Round Two, Part G, on the phone (the lead's brief, Wed Dec 23 2026). Written before the code and run failing
 * on 57d7889. Scout's first open, as pictured in Part D: a person who had never opened Scout got six lines of how-to, ONE
 * suggested question, and a yellow "Tell Ken" card asking for feedback on a thing they had not used yet.
 * G1. The "Tell Ken" card never shows while the conversation is empty; from the first answer on, by its own schedule.
 * G2. The welcome in this order: "I'm Scout, your travel companion." / the opening sentence / the four questions / one
 *     quiet how-to line (smaller, the panel's secondary text style).
 * G3. The questions keep their rule (only those that fit whole); the line shows only if it fits whole under them.
 * B242_SRC points the test at another copy of the phone's source.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B242_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const has = (p: string) => fs.existsSync(`${SRC}/${p}`);
const W: any = has("lib/scoutWelcome.ts") ? await import(`${SRC}/lib/scoutWelcome.ts`) : {};
const c = fs.readFileSync(`${SRC}/components/ChatBubble.tsx`, "utf-8");
const welcome = c.slice(c.indexOf("const welcome = ("), c.indexOf("const welcomeBack = ("));

describe("G1. the \"Tell Ken\" card waits for the first answer", () => {
  const base = { due: true, open: true, answered: true, sending: false, closedThisOpening: false, questionsOnScreen: false };
  it("never while the conversation is empty", () => {
    expect(W.tellKenShows?.({ ...base, answered: false, questionsOnScreen: true })).toBe(false);
  });
  it("after an answer, on a day it is due", () => {
    expect(W.tellKenShows?.(base)).toBe(true);
    expect(W.tellKenShows?.({ ...base, due: false })).toBe(false);
  });
  it("not while an answer is on its way, once closed in this opening, or over today's questions under an older day", () => {
    expect(W.tellKenShows?.({ ...base, sending: true })).toBe(false);
    expect(W.tellKenShows?.({ ...base, closedThisOpening: true })).toBe(false);
    expect(W.tellKenShows?.({ ...base, questionsOnScreen: true })).toBe(false);
    expect(W.tellKenShows?.({ ...base, open: false })).toBe(false);
  });
  it("the panel uses it, with its own schedule (tipDue at the opening; tipShown, tipClosed as before)", () => {
    expect(c).toContain("const tellKenVisible = tellKenShows({");
    expect(c).toContain("amOrganizer().then((org) => { if (live && org === false && tipDue()) setTellKenTip(true); });");
    expect(c).toContain("useEffect(() => { if (tellKenVisible) tipShown(); }, [tellKenVisible]);");
    expect(c).toContain("tipClosed(); setTellKenTip(false); setTipClosedThisOpening(true);");
  });
  it("it is drawn in the conversation under the newest answer, not in the box's form", () => {
    const form = c.slice(c.indexOf("<form onSubmit={handleFormSubmit}"));
    expect(form).not.toContain("{tellKenVisible");
    const log = c.slice(c.indexOf('<div ref={scrollRef} role="log"'), c.indexOf("<form onSubmit={handleFormSubmit}"));
    expect(log).toContain("{tellKenVisible");
  });
});

describe("G2. the welcome: two sentences, the four questions, one quiet line", () => {
  it("the line's words on a phone, with and without the mic, and on a computer", () => {
    expect(W.howToWords?.({ speech: true, computer: false })).toBe("Tap the mic to talk; your words wait in the box until you send them. Tap the camera to show me a menu, a ticket or a sign.");
    expect(W.howToWords?.({ speech: false, computer: false })).toBe("Tap the camera to show me a menu, a ticket or a sign.");
    expect(W.howToWords?.({ speech: false, computer: true })).toBe("I can read a photo or a file too. Paste it in, tap the paperclip, or drag it here.");
    expect(W.howToWords?.({ speech: true, computer: true })).toBe("Tap the mic to talk; your words wait in the box until you send them. I can read a photo or a file too. Paste it in, tap the paperclip, or drag it here.");
  });
  it("the opening sentence ends at \"Ask me anything about the trip.\" for every branch (Batch 243 D: only with no question drawn under it)", () => {
    expect(welcome).toContain(", and I can look things up online</>}{openingEnd(questionsDrawn)}</p>");
    expect(welcome).not.toContain("Tap the camera to take a photo");
  });
  it("in order: I'm Scout, the opening sentence, the questions, the line", () => {
    const at = (s: string) => welcome.indexOf(s);
    expect(at("<p>I'm Scout, your travel companion.</p>")).toBeGreaterThan(0);
    expect(at("data-scout-opening")).toBeGreaterThan(at("<p>I'm Scout, your travel companion.</p>"));
    expect(at("{askChips(ASK_CHIPS)}")).toBeGreaterThan(at("data-scout-opening"));
    expect(at("data-scout-howto")).toBeGreaterThan(at("{askChips(ASK_CHIPS)}"));
    expect(welcome).toContain("howToWords({ speech: hasSpeechRecognition, computer: onComputer })");
  });
  it("the line is smaller and quieter: the panel's own secondary text style, no new colour", () => {
    const line = welcome.slice(welcome.indexOf("data-scout-howto"));
    expect(line.slice(0, 300)).toContain('className="mt-2 text-xs text-[#6b5d4a]"');
  });
  it("no space of its own above \"I'm Scout\" on a first open (G3: the room goes to the questions and the line)", () => {
    expect(welcome).toContain('${helloBlock ? "py-3" : "pb-8"}');
  });
});

describe("G3. the questions win the room; the line shows only if it fits whole under them", () => {
  it("measured with the questions that stay, and kept away for the rest of the opening once it doesn't fit", () => {
    // (Batch 243 E: the line, then its short form, whole or absent; the state is the form drawn)
    expect(c).toContain("const [howto, setHowto] = useState<HowToForm>(\"full\");");
    expect(c).toContain("fullWhole = line.getBoundingClientRect().bottom <= bottom + 0.5;");
    expect(c).toContain("style={howto === \"full\" ? undefined : { display: \"none\" }}");
  });
  it("its hooks sit above the panel's early return", () => {
    expect(c.indexOf("const [howto, setHowto]")).toBeGreaterThan(0);
    expect(c.indexOf("const howtoRef = ")).toBeGreaterThan(0);
    expect(c.indexOf("const [howto, setHowto]")).toBeLessThan(c.indexOf("  if (!open) {"));
    expect(c.indexOf("const howtoShortRef = ")).toBeLessThan(c.indexOf("  if (!open) {"));
    expect(c.indexOf("const tellKenWas = ")).toBeLessThan(c.indexOf("  if (!open) {"));
    expect(c.indexOf("const howtoRef = ")).toBeLessThan(c.indexOf("  if (!open) {"));
  });
});
