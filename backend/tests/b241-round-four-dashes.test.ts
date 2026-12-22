/**
 * Batch 241 round four (the lead, Dec 22 2026): "no dashes between clauses". The plan trip's prompt says so, twice, and
 * Scout's answer to "Where should everyone be now?" on the round's build still read "may be out now on city exploration
 * with coffee on Train Street — the plan sets no time for it." Fixed means: on the plan trip, the answer a person sees,
 * keeps and hears never joins two clauses with a dash, its Sources still find their pieces, and Japan's answers are as
 * they were. The lead's four limits, each pinned here: only the en and em dash (a hyphen is never touched); nothing in a
 * link; Sources' quotes of the plan are never mended and each piece is still found word for word; a dash between two
 * numbers or clock times is "to", one at a line's start is left alone. The people here are invented.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";
import { answerSources, type CitedDocument } from "../src/services/guide/answerSources.js";

const D: any = await import("../src/services/scoutDashes.js");
const chat = fs.readFileSync(new URL("../src/routes/chat.ts", import.meta.url).pathname, "utf-8");
const mend = (s: string) => D.withoutClauseDashes(s);

describe("a dash between two clauses becomes a full stop", () => {
  it("moment 5's answer, word for word", () => {
    const said = "The rest of your family, with Quinn and Rae, may be out now on city exploration with coffee on Train Street — the plan sets no time for it. Next for them is the cooking class at 4:00 PM.";
    expect(mend(said)).toBe("The rest of your family, with Quinn and Rae, may be out now on city exploration with coffee on Train Street. The plan sets no time for it. Next for them is the cooking class at 4:00 PM.");
  });
  it("the en dash as well as the em dash", () => {
    expect(mend("The buttons search Maps – check the spot.")).toBe("The buttons search Maps. Check the spot.");
  });
  it("two dashes in one sentence set off an aside: brackets", () => {
    expect(mend("The class — four hours with a market visit — starts at 4:00 PM.")).toBe("The class (four hours with a market visit) starts at 4:00 PM.");
  });
  it("after a colon or a comma the mark stays and no capital comes; after a full stop the capital does", () => {
    expect(mend("Two things: — the coffee.")).toBe("Two things: the coffee.");
    expect(mend("Bring cash, — the stalls take no cards.")).toBe("Bring cash, the stalls take no cards.");
    expect(mend("Bring cash. — the stalls take no cards.")).toBe("Bring cash. The stalls take no cards.");
  });
  it("each line of the answer on its own", () => {
    expect(mend("Tonight — Hotel A.\n\nTomorrow — the train.")).toBe("Tonight. Hotel A.\n\nTomorrow. The train.");
  });
  it("an answer with no dash is the same string", () => {
    const s = "Nothing on the plan is under way for them.";
    expect(mend(s)).toBe(s);
  });
});

describe("limit 1: only the en dash and the em dash; a plain hyphen is never touched", () => {
  it("addresses, dates, flight numbers, phone numbers, words, and a spaced hyphen come out byte for byte", () => {
    for (const s of [
      "The hotel is at 53-55 Phố Hàng Trống.",
      "It is on 2026-12-24.",
      "The flight is VJ-123 at 9:40 AM.",
      "Call +84 24-3825-1234 to book.",
      "Check-in is at 2:00 PM.",
      "Dinner is at 7:00 PM - bring cash.",
      "Rooms 3 - 5 are on the second floor.",
      "Hanoi—Hue by train.",
    ]) expect(mend(s)).toBe(s);
  });
  it("a hyphen beside a mended dash is still left alone", () => {
    expect(mend("Check-in at 53-55 Phố Hàng Trống — the desk is open late.")).toBe("Check-in at 53-55 Phố Hàng Trống. The desk is open late.");
  });
});

describe("limit 2: nothing inside a link or an address is touched", () => {
  it("a web address, a markdown link's words and target, inline code", () => {
    for (const s of [
      "Open https://maps.example.com/dir/Train–Street–Hanoi in Maps.",
      "Open https://maps.example.com/dir/12–24 in Maps.",
      "[Hanoi — Train Street](https://maps.example.com/?q=Train%20Street — x)",
      "Search `Train Street — Hanoi` in Maps.",
    ]) expect(mend(s)).toBe(s);
  });
  it("a clause dash after a link is mended and the link is not", () => {
    expect(mend("See https://maps.example.com/a–b — it opens Maps.")).toBe("See https://maps.example.com/a–b. It opens Maps.");
    expect(mend("Tap [Train Street – Hanoi](https://maps.example.com/a—b) — it opens Maps.")).toBe("Tap [Train Street – Hanoi](https://maps.example.com/a—b). It opens Maps.");
  });
  it("chat.ts mends only the shown answer and its pieces' text; the buttons' routes and search words never pass through it", () => {
    expect(chat.match(/mendAnswer\(/g)!.length).toBe(1);
    expect(chat).toContain("const mended = planTripNow ? mendAnswer(finalReply, answerPieces.map((p) => p.text)) : null;");
    expect(chat).not.toMatch(/withoutClauseDashes|mendAnswer\([^)]*route/);
  });
});

describe("limit 4: between two numbers or clock times a dash is \"to\"; one at a line's start is left alone", () => {
  it("ranges, spaced or not, em or en", () => {
    expect(mend("The class runs 4:00–5:30 PM.")).toBe("The class runs 4:00 to 5:30 PM.");
    expect(mend("The class runs 4:00 – 5:30 PM.")).toBe("The class runs 4:00 to 5:30 PM.");
    expect(mend("The class runs 4:00 — 5:30 PM.")).toBe("The class runs 4:00 to 5:30 PM.");
    expect(mend("Hanoi is 51–65°F today.")).toBe("Hanoi is 51 to 65°F today.");
  });
  it("a list's marks at the start of a line stay", () => {
    for (const s of ["— Pack a jacket\n— Bring cash", "– Pack a jacket\n– Bring cash", "  — Pack a jacket", "- Pack a jacket\n- Bring cash"])
      expect(mend(s)).toBe(s);
    expect(mend("Bring:\n— a jacket — it gets cold after dark")).toBe("Bring:\n— a jacket. It gets cold after dark");
  });
});

describe("limit 3: Sources' quotes are never mended; each piece is found in the answer shown, word for word", () => {
  // (the plan as Scout reads it, with a dash in its own words)
  const plan: CitedDocument = {
    title: "December plan",
    lines: [
      { text: "Tue, Dec 22 · City exploration — coffee on Train Street", src: { type: "plan", words: "Tue, Dec 22 · City exploration — coffee on Train Street\nFor Quinn, Rae & Sol" } as any },
      { text: "Tue, Dec 22 · 4:00 PM · Cooking class – market visit first", src: { type: "plan", words: "Tue, Dec 22 · 4:00 PM · Cooking class – market visit first\nFor Quinn, Rae & Sol" } as any },
    ],
  };
  const cite = (i: number, words: string) => ({ type: "content_block_location", document_index: 0, document_title: "December plan", start_block_index: i, end_block_index: i + 1, cited_text: words });
  const raw = [
    "I can't see where anyone actually is, only what the plan says.\n\n",
    "The rest of your family, with Quinn and Rae, may be out now on city exploration with coffee on Train Street",
    " — the plan sets no time for it. ",
    "Next for them is the cooking class at 4:00 PM",
    " — the plan holds no address for it.",
  ];
  const pieces = [
    { text: raw[0], citations: [] },
    { text: raw[1], citations: [cite(0, "Tue, Dec 22 · City exploration — coffee on Train Street")] },
    { text: raw[2], citations: [] },
    { text: raw[3], citations: [cite(1, "Tue, Dec 22 · 4:00 PM · Cooking class – market visit first")] },
    { text: raw[4], citations: [] },
  ];
  // (read when a test asks for it, so the code before the limits fails test by test)
  const mended = () => D.mendAnswer(raw.join(""), pieces.map((p) => p.text));
  const m = { get reply() { return mended().reply; }, get pieces() { return mended().pieces; } };
  const shown = (s: string) => s.replace(/\s+/g, " ").trim();
  it("the answer is mended", () => {
    expect(m.reply).toBe("I can't see where anyone actually is, only what the plan says.\n\nThe rest of your family, with Quinn and Rae, may be out now on city exploration with coffee on Train Street. The plan sets no time for it. Next for them is the cooking class at 4:00 PM. The plan holds no address for it.");
  });
  it("every piece, mended, is in the answer shown word for word", () => {
    for (const p of m.pieces) expect(shown(m.reply)).toContain(shown(p));
    expect(m.pieces[2].trim()).toBe("The plan sets no time for it.");
    expect(m.pieces[4]).toBe("The plan holds no address for it.");
  });
  it("Sources lists both claims, their plan words exactly as the plan has them, dashes and all", () => {
    const s = answerSources(m.reply, pieces.map((p, i) => ({ ...p, text: m.pieces[i] })), [plan], "December plan");
    expect(s.claims.map((c) => c.said)).toEqual([
      "The rest of your family, with Quinn and Rae, may be out now on city exploration with coffee on Train Street",
      "Next for them is the cooking class at 4:00 PM",
    ]);
    expect(s.claims[0].sources).toEqual([plan.lines[0].src]);
    expect(s.claims[1].sources).toEqual([plan.lines[1].src]);
    expect(JSON.stringify(s.claims)).toContain("City exploration — coffee on Train Street");
    expect(JSON.stringify(s.claims)).toContain("Cooking class – market visit first");
    expect(s.ownWords).toContain("The plan sets no time for it.");
    expect(s.ownWords.join(" ")).not.toMatch(/[—–]/);
  });
  it("the pieces mended one by one would have lost a claim: cut from the answer, none is lost", () => {
    // (a piece that ends on the dash)
    const r = ["They may be out now on city exploration with coffee on Train Street —", " the plan sets no time for it."];
    const mm = D.mendAnswer(r.join(""), r);
    expect(mm.reply).toBe("They may be out now on city exploration with coffee on Train Street. The plan sets no time for it.");
    for (const p of mm.pieces) expect(mm.reply).toContain(p.trim());
    expect(mm.pieces[0]).toBe("They may be out now on city exploration with coffee on Train Street");
  });
  it("a piece not found in the answer is mended on its own", () => {
    expect(D.mendAnswer("Plain answer.", ["Elsewhere — here."]).pieces).toEqual(["Elsewhere — here."]);
    expect(D.mendAnswer("A — b.", ["Elsewhere — here."]).pieces).toEqual(["Elsewhere. Here."]);
  });
});

describe("the answer path: plan trip only, after the unasked draft, before Sources", () => {
  it("chat.ts order", () => {
    const at = chat.indexOf("finalReply = withoutUnaskedDraft(");
    const m = chat.indexOf("const mended = planTripNow ? mendAnswer(");
    const set = chat.indexOf("if (mended) finalReply = mended.reply;");
    const sources = chat.indexOf("const sources0 = finalReply ? answerSources(finalReply, piecesShown,");
    expect(at).toBeGreaterThan(0);
    expect(m).toBeGreaterThan(at);
    expect(set).toBeGreaterThan(m);
    expect(sources).toBeGreaterThan(set);
    expect(chat).toContain("const piecesShown = mended ? answerPieces.map((p, i) => ({ ...p, text: mended.pieces[i] })) : answerPieces;");
  });
});
