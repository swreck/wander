/**
 * What "Sources" shows under a Scout answer on a trip built from a plan (Batch 241, J1, Dec 22 2026). Every heading has
 * the source's own words under it, and a heading with nothing under it never shows:
 *   - "The plan": the plan line's own words, as Wander holds them. A plan trip keeps no cell of Larisa's sheet, so her
 *     name never heads anything here: Wander's reading of her cell is the plan's, never hers.
 *   - "Added by Wander": what Wander added to that line (an address found online), apart from the plan's words, with
 *     where it was found when the plan records it.
 *   - "The forecast": the forecast's own lines, for a temperature Scout gave.
 * Scout's sentence itself is shown above them, headed "Scout said"; what Scout said with no source sits under "Scout's
 * own words" (ScoutSources.tsx). A Guide trip (Japan) is drawn as it always was, her cells word for word: this returns
 * null for it.
 */
export type PlanSource =
  | { type: "plan"; words: string; added?: { words: string; foundAt: string | null }[]; wanderNotes?: string[] }
  | { type: "forecast"; lines: string[] }
  | { type: "guide"; label: string; cells: unknown[]; wanderNotes?: string[] }
  | { type: string; [k: string]: unknown };

export interface SourceBlock { heading: string; words: string[]; note?: string }

/** Blocks for one source on a plan trip; null when the source keeps its own drawing (a web page, a document, a person's
 *  added plan, something Scout worked out). An empty list: nothing to show under any heading. */
export function planSourceBlocks(s: PlanSource): SourceBlock[] | null {
  const words = (xs: unknown[]) => xs.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim());
  if (s.type === "plan") {
    const p = s as Extract<PlanSource, { type: "plan" }>;
    const out: SourceBlock[] = [{ heading: "The plan", words: words([p.words]) }];
    for (const a of p.added || []) out.push({ heading: "Added by Wander", words: words([a.words]), ...(a.foundAt ? { note: `Found on ${a.foundAt}.` } : {}) });
    return out.filter((b) => b.words.length);
  }
  if (s.type === "forecast") {
    const f = s as Extract<PlanSource, { type: "forecast" }>;
    const lines = words(Array.isArray(f.lines) ? f.lines : []);
    return lines.length ? [{ heading: "The forecast", words: lines }] : [];
  }
  // (answers kept from before J1: a plan line was filed under the name of the sheet it was read from, with no words of
  // hers under it. On a plan trip that heading is never shown; any note of Wander's on the line still is.)
  if (s.type === "guide" && Array.isArray((s as any).cells) && !(s as any).cells.length) return [];
  return null;
}

/** The headings over Scout's own sentences on a plan trip (the lead, after the walk of the 241 build: two blocks both
 *  headed "Scout's own words" beside a third headed "... no source" read oddly). A sentence with a source is "Scout
 *  said", its source's heading and words beneath; one with none is "Scout's own words", as J1 words it. */
export const SCOUT_SAID = "Scout said";
export const SCOUT_OWN_WORDS = "Scout's own words";
/** Under a sentence of an answer kept before J1, whose source was filed with no words: said plainly, never a bare heading */
export const OLDER_ANSWER_NOTE = "From the plan. Its words weren't kept with this older answer.";

/** True when nothing at all would be drawn under a sentence's sources on a plan trip (an answer kept from before J1) */
export function claimShowsNothing(sources: PlanSource[]): boolean {
  return sources.length > 0 && sources.every((s) => {
    const b = planSourceBlocks(s);
    const notes = (s as { wanderNotes?: unknown }).wanderNotes;
    return b !== null && !b.length && !(Array.isArray(notes) && notes.length);
  });
}
