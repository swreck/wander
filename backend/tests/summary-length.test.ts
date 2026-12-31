/**
 * Batch 260: a summary at any length (plan trip-data/december-plan/batch-260-notes.md, section 4, the unit tests). Ken
 * (Dec 30 2026): "From the earliest days of hypermedia I've been taken by idea of adjustable length." A shorter length
 * only SELECTS his own sentences; it never rewrites them. The same pure code runs on the server (Scout's read) and on the
 * phone (the screen and Send): both copies are run here against ONE table of cases worked out by hand from the plan's
 * rules (fixtures/summary-length-cases.json), and held to be the same text.
 */
import { describe, it, expect } from "vitest";
import fs from "node:fs";

const BACK = new URL("../src/services/tripSummaries/length.ts", import.meta.url).pathname;
const FRONT = new URL("../../frontend/src/lib/summaryLength.ts", import.meta.url).pathname;
const T = JSON.parse(fs.readFileSync(new URL("./fixtures/summary-length-cases.json", import.meta.url), "utf8"));
const back = await import("../src/services/tripSummaries/length.js");
const front = await import("../../frontend/src/lib/summaryLength.ts");

describe("the two copies are one", () => {
  it("the phone's copy is the server's, word for word, from the shared line to the phone's own", () => {
    const MARK = "// ── shared (";
    const b = fs.readFileSync(BACK, "utf8"), f = fs.readFileSync(FRONT, "utf8");
    const shared = b.slice(b.indexOf(MARK)).trimEnd();
    const phone = f.slice(f.indexOf(MARK), f.indexOf("\n// ── the phone's own (")).trimEnd();
    expect(b.indexOf(MARK)).toBeGreaterThan(0);
    expect(phone.length).toBeGreaterThan(5000);
    expect(phone).toBe(shared);
    // (no imports in either: the backend's tests load the phone's copy, and the phone never splits text itself)
    expect(shared).not.toMatch(/^import /m);
    expect(f).not.toMatch(/^import /m);
  });
});

for (const [name, L] of [["the server's copy", back], ["the phone's copy", front]] as const) {
  describe(name, () => {
    it("splitSentences: abbreviations, numbers, a closing quote, line breaks, a fragment, no end mark, an ellipsis, a.m.", () => {
      for (const c of T.split) {
        const s = L.splitSentences(c.text);
        expect(s.map((o: number, i: number) => c.text.slice(o, s[i + 1] ?? c.text.length)), c.name).toEqual(c.sentences);
      }
    });
    it("splitSentences: a quotation mark that closes only after 400 characters is a stray (the guard)", () => {
      const walk = "We walked on. ".repeat(40);
      const text = `A " stray mark. ${walk}" The end.`;
      const s = L.splitSentences(text);
      expect(s.length).toBe(42);
      expect(text.slice(s[0], s[1])).toBe("A \" stray mark. ");
      expect(text.slice(s[41])).toBe("\" The end.");
      // (and one that closes inside 400 holds)
      const near = `He said "${"We walked on. ".repeat(20).trim()}" The end.`;
      expect(L.splitSentences(near).length).toBe(2);
    });
    it("plainOrder: the first sentence of six words, the first of every other paragraph, then page order", () => {
      for (const c of T.plain) {
        const p = L.plainOrder(c.section);
        expect(p.ordered).toBe("plain");
        expect(p.blocks.map((b: any) => (b.type === "words" ? b.sents.map((x: number[]) => x[1]) : null)), c.name).toEqual(c.ranks);
      }
    });
    it("applyOrder: a bad order falls back; a need moves the one it needs before it; the first sentence and its one need share rank 1; a loop of needs ends; always is rank 0", () => {
      for (const c of T.apply) expect(L.applyOrder(c.n, c.answer), c.name).toEqual(c.ranks);
    });
    it("how many sentences show: N of 0, 1, 2, 3, 7, 12 and 20 at each value", () => {
      for (const c of T.k) expect(L.kAt(c.n, c.v), `N ${c.n} at ${c.v}`).toBe(c.k);
    });
    it("what a section shows and says at each value: sentences, paragraphs, photos by the three counts, a hidden paragraph's photos, photos only, a letter's always", () => {
      for (const c of T.length) {
        const sec = T.sections[c.section];
        expect(L.atLength(sec, c.v), `${c.section} at ${c.v}`).toEqual(c.shown);
        expect(L.textAt(sec, c.v), `${c.section} at ${c.v}`).toBe(c.text);
      }
    });
    it("each shorter length is a subset of the longer one (StretchText)", () => {
      for (const key of Object.keys(T.sections)) {
        let was: string[] = [];
        for (const v of [300, 250, 200, 175, 150, 125, 100, 75, 50, 25, 0]) {
          const shown = L.atLength(T.sections[key], v).flatMap((x: any, bi: number) => ("s" in x ? x.s.map((on: boolean, i: number) => (on ? `${bi}:${i}` : "")) : x.ids.map((id: string) => `p:${id}`))).filter(Boolean);
          if (v < 300) for (const s of shown.filter((x: string) => !x.startsWith("p:"))) expect(was, `${key} at ${v}`).toContain(s);
          was = shown;
        }
      }
    });
    it("where the control settles when let go", () => {
      for (const [v, want] of T.settle) expect(L.settleAt(v), `from ${v}`).toBe(want);
    });
    it("Scout's joining word at the head of a line whose sentence before is hidden: not shown, and the next letter a capital; kept where the sentence before shows, alone, first, or unmarked", () => {
      for (const c of T.lead) {
        expect(L.leadCuts(c.section, L.atLength(c.section, c.v)), c.name).toEqual(c.cuts);
        expect(L.textAt(c.section, c.v), c.name).toBe(c.text);
      }
      expect(L.liftHead("bea found")).toBe("Bea found");
      expect(L.liftHead("“we're late")).toBe("“We're late");
      expect(L.liftHead("3 boats")).toBe("3 boats");
    });
    it("Batch 261 fix 2: his word after Scout's joining word is small only when it is a plain opener; I and a name keep their capital", () => {
      for (const c of T.joinCase) expect(L.textAt(c.section, c.v), c.name).toBe(c.text);
    });
    it("the far end: a day's notes and its notes left out as only details, by the clock, each marked", () => {
      for (const c of T.far) expect(L.farList(c.section, c.notes, c.leftOut).map((x: any) => [x.note.id, x.left]), c.name).toEqual(c.list);
    });
    it("a section stored with offsets that do not fit its words is read in plain order, never broken", () => {
      const sec = { blocks: [{ type: "words", runs: [{ t: "Short one. Another sentence that is long enough here." }], sents: [[0, 1], [400, 2]] }] };
      expect(L.withSents(sec as any).ordered).toBe("plain");
      expect(L.textAt(sec as any, 0)).toBe("Another sentence that is long enough here.");
    });
  });
}

describe("the phone's Send and its line under the control", () => {
  const view = {
    summary: { title: "The whole trip", dates: "Dec 16 to 18", kind: "facts" },
    version: {
      sections: [
        { key: "2026-12-16", day: "2026-12-16", heading: "Wed, Dec 16 · Hanoi", noteIds: ["n2"], blocks: [
          { type: "words", runs: [{ t: "First night. We walked around the lake after dinner. Bea counted eleven people." }], sents: [[0, 2], [13, 1], [53, 3]] },
          { type: "photos", ids: ["p1", "p2"] },
        ] },
        { key: "2026-12-18", day: "2026-12-18", heading: "Fri, Dec 18 · Ha Long Bay", noteIds: ["n6"], blocks: [
          { type: "words", runs: [{ t: "Kayaked into a cave with Dorian. He tipped us over." }], sents: [[0, 1], [33, 2]] },
        ] },
        { key: "2026-12-19", day: "2026-12-19", heading: "Sat, Dec 19 · Ha Long Bay", noteIds: [], blocks: [{ type: "photos", ids: ["p5"] }] },
        { key: "more", day: null, heading: "More photos from these days", noteIds: [], blocks: [{ type: "photos", ids: ["p9"] }] },
      ],
      leftOut: [{ noteId: "n1", why: "logistics" }, { noteId: "n5", why: "scout" }],
    },
    notes: [
      { id: "n1", day: "2026-12-16", words: "Room 412. Door code 7731#.", written: "4:10 PM", source: "typed", at: "2026-12-16T16:10" },
      { id: "n2", day: "2026-12-16", words: "First night. We walked around the lake after dinner. Bea counted eleven people.", written: "9:40 PM", source: "evening", at: "2026-12-16T21:40" },
      { id: "n5", day: "2026-12-18", words: "Ha Long Bay's limestone formed over millions of years.", written: "8:00 AM", source: "scout-answer", at: "2026-12-18T08:00" },
      { id: "n6", day: "2026-12-18", words: "Kayaked into a cave with Dorian. He tipped us over and lost his sunglasses.", written: "9:10 PM", source: "typed", at: "2026-12-18T21:10" },
    ],
  };
  it("at 0: one sentence a day under its heading", () => {
    expect(front.shareText(view, 0).text).toBe("The whole trip\nDec 16 to 18\n\nWed, Dec 16 · Hanoi\nWe walked around the lake after dinner.\n\nFri, Dec 18 · Ha Long Bay\nKayaked into a cave with Dorian.");
  });
  it("at 100 and at 200: the sentences that show, in page order", () => {
    expect(front.shareText(view, 100).text).toBe("The whole trip\nDec 16 to 18\n\nWed, Dec 16 · Hanoi\nFirst night. We walked around the lake after dinner.\n\nFri, Dec 18 · Ha Long Bay\nKayaked into a cave with Dorian. He tipped us over.");
    expect(front.shareText(view, 200).text).toBe("The whole trip\nDec 16 to 18\n\nWed, Dec 16 · Hanoi\nFirst night. We walked around the lake after dinner. Bea counted eleven people.\n\nFri, Dec 18 · Ha Long Bay\nKayaked into a cave with Dorian. He tipped us over.");
  });
  it("a section opened whole is sent whole at a short length", () => {
    expect(front.shareText(view, 0, new Set(["2026-12-16"])).text).toBe("The whole trip\nDec 16 to 18\n\nWed, Dec 16 · Hanoi\nFirst night. We walked around the lake after dinner. Bea counted eleven people.\n\nFri, Dec 18 · Ha Long Bay\nKayaked into a cave with Dorian.");
  });
  it("at 300: the notes word for word under each heading, the day's details among them by the clock; Scout's kept answer is not his words", () => {
    const t = front.shareText(view, 300).text;
    expect(t).toBe("The whole trip\nDec 16 to 18\n\nWed, Dec 16 · Hanoi\nRoom 412. Door code 7731#.\n\nFirst night. We walked around the lake after dinner. Bea counted eleven people.\n\nFri, Dec 18 · Ha Long Bay\nKayaked into a cave with Dorian. He tipped us over and lost his sunglasses.");
    expect(t).not.toContain("limestone");
  });
  it("a day with no words at that length is left out, heading and all", () => {
    for (const v of [0, 100, 200, 300]) expect(front.shareText(view, v).text, `at ${v}`).not.toContain("Dec 19");
    expect(front.shareText(view, 200).text).not.toContain("More photos");
  });
  it("the line under the control: its name changes where the page changes its look (50, 200, 250), and the minutes to read what shows", () => {
    expect([0, 49, 50, 149, 150, 199, 200, 249, 250, 300].map((v) => front.lengthName(v, "facts"))).toEqual(["A line a day", "A line a day", "Short", "Short", "Short", "Short", "The whole summary", "The whole summary", "Every word you wrote", "Every word you wrote"]);
    expect(front.lengthName(0, "themes")).toBe("The shortest");
    expect(front.lengthName(0, "own")).toBe("The shortest");
    expect([0, 1, 220, 221, 440, 441, 1540].map(front.readingTime)).toEqual(["under a minute to read", "under a minute to read", "under a minute to read", "about 2 minutes to read", "about 2 minutes to read", "about 3 minutes to read", "about 7 minutes to read"]);
    expect(front.wordsShowing(view, 0, new Set())).toBe(13);
    expect(front.lengthLine(0, "facts", 13)).toBe("A line a day · under a minute to read");
  });
});
