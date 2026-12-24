/**
 * Batch 246, part B: a card no local reader has read says so (Dec 2026). Ken (Dec 18 2026): my own translation for a
 * stranger "is called a draft on screen until a local reader has read it" (rules/tone.md, "The phrase card"). Written
 * before the change and shown failing on 2b1f6a7 (B246_SRC points at that commit's frontend/src). The rule is read from
 * frontend/src/lib; where the card draws it, PhraseCard.tsx's source is read.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const SRC = process.env.B246_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const O: Record<string, any> = await import(`${SRC}/lib/phraseOrder.ts`);
const card = fs.readFileSync(`${SRC}/components/PhraseCard.tsx`, "utf-8");

describe("B. a card no local reader has read says so, to the person holding the phone", () => {
  it("the Khmer and the Japanese allergy cards are drafts; the Vietnamese card, which a reader in Hanoi wrote, is not", () => {
    expect(O.CARD_READ_LOCALLY).toEqual(["vietnam"]);
    expect(O.draftNote?.("cambodia", "NO SHELLFISH")).toBe("No Khmer reader has checked this draft yet.");
    expect(O.draftNote?.("japan", "NO SHELLFISH")).toBe("No Japanese reader has checked this draft yet.");
    expect(O.draftNote?.("vietnam", "NO SHELLFISH")).toBeNull();
  });
  it("a line with no headline, a line to say, carries no such words", () => {
    expect(O.draftNote?.("cambodia", null)).toBeNull();
    expect(O.draftNote?.("japan", "")).toBeNull();
  });
  it("the card's list row and Show large's small English say it; the card a stranger reads never does", () => {
    // (in the row, under the line's few words)
    expect(card).toMatch(/\{draftNote\(activeCountry, p\.headline\) && <div data-draft-note className="text-xs text-\[#6b5d4a\][^"]*">\{draftNote\(activeCountry, p\.headline\)\}<\/div>\}/);
    // (on Show large, under the small English above the card, and before the box that holds the card)
    const head = card.slice(card.indexOf("{largeNow ? \"You're showing\" : shownLarge.title}"), card.indexOf("ref={largeBox}"));
    expect(head).toMatch(/\{!largeNow && draftNote\(shownLarge\.country \|\| "japan", shownLarge\.headline\) && <div data-draft-note/);
    const inCard = card.slice(card.indexOf("ref={largeBox}"), card.indexOf("{/* Ask them:"));
    expect(inCard).not.toMatch(/draftNote|data-draft-note/);
  });
});
