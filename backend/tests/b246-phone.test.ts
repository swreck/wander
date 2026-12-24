/**
 * Batch 246: Khmer a person can show (Dec 2026). A visitor's spoken Khmer is rarely understood, so the line that works
 * at a market stall or with a driver is the one they can show. Each section is one change, written before it and shown
 * failing on 2b1f6a7 (B246_SRC points at that commit's frontend/src). Pure rules are read from frontend/src/lib; where
 * the card draws them, PhraseCard.tsx's source is read. The large card's own words are the trip's (not in this repo).
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import crypto from "node:crypto";

const SRC = process.env.B246_SRC || new URL("../../frontend/src", import.meta.url).pathname;
const O: Record<string, any> = await import(`${SRC}/lib/phraseOrder.ts`);
const card = fs.readFileSync(`${SRC}/components/PhraseCard.tsx`, "utf-8");
const cps = (s: string) => [...s].map((c) => c.codePointAt(0)!.toString(16)).join(" ");

describe("A. the seven everyday Khmer lines carry their writing, to show large", () => {
  // Each checked against a dictionary and a phrase page in real text (batch notes, "As built"); copied by code point
  const KHMER: Record<string, string> = {
    Hello: "ជម្រាបសួរ",
    "Thank you": "អរគុណ",
    Yes: "បាទ / ច៎ា",
    No: "អត់ទេ",
    "How much?": "ថ្លៃប៉ុន្មាន?",
    "Excuse me": "សុំទោស",
    "Delicious!": "ឆ្ងាញ់!",
  };
  it("each of the Khmer card's seven everyday lines has its writing, letter for letter", () => {
    const w = O.EVERYDAY_WRITING?.cambodia || {};
    for (const [english, script] of Object.entries(KHMER)) expect(cps(w[english]?.script || ""), english).toBe(cps(script));
    // (the titles are the card's own: each writing belongs to a line the card has)
    const block = card.slice(card.indexOf("  cambodia: {"), card.indexOf("  portugal: {"));
    const titles = [...block.matchAll(/\{ english: "([^"]+)", local: "/g)].map((m) => m[1]);
    expect(titles).toEqual(Object.keys(KHMER));
  });
  it("the Vietnamese and Japanese everyday lines get no writing: their tabs do not change", () => {
    expect(Object.keys(O.EVERYDAY_WRITING || {})).toEqual(["cambodia"]);
    // (the Japanese and Vietnamese lines as 2b1f6a7 has them, byte for byte)
    const jv = card.slice(card.indexOf("  japan: {"), card.indexOf("  cambodia: {"));
    expect(crypto.createHash("sha256").update(jv).digest("hex").slice(0, 16)).toBe("c3f863013c642166");
  });
  it("the list draws an everyday line's writing and its Show large with the same row a line added with writing has", () => {
    // (the everyday rows take the open tab's writing; the row that draws writing and Show large is the existing one)
    expect(card).toMatch(/const writing = EVERYDAY_WRITING\[activeCountry\]\?\.\[p\.english\];/);
    expect(card).toMatch(/script: writing\?\.script, largeEnglish: writing \? writing\.english \?\? "" : undefined/);
    expect(card).toMatch(/showLarge\(\{ title: p\.english, english: p\.largeEnglish \?\? \(writtenAsSaid\(p\) \? "" : p\.local\), script: p\.script!/);
  });
  it("Show large of an everyday line: the English title says what it shows; Yes says which word is whose", () => {
    const w = O.EVERYDAY_WRITING?.cambodia || {};
    for (const english of ["Hello", "Thank you", "No", "How much?", "Excuse me", "Delicious!"]) expect(w[english]?.english ?? "", english).toBe("");
    expect(w.Yes?.english).toBe("Men say the first word, women the second.");
  });
});
