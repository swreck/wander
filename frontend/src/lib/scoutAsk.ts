/**
 * Scout's ask on the new Home (Batch 236 round three, the lead: "ONE Scout card, down the whole page, at every hour"). The
 * evening question and the nightly ask stay where they are decided, in the visit's one offer under today's card
 * (pages/TripOverview OfferSpot), so when each shows, what a tap does and how each is put away are exactly as before; on
 * the new Home each hands what it would draw to Scout's one card at the top (components/HomeFirst ScoutUnit), which draws
 * it as its first line with the answers where its questions stand. One ask at a time: the visit has one (lib/visitAsks).
 */
/** What the ask says and its answers, as Scout's card draws them */
export interface ScoutAsk {
  /** "evening" | "nudge", for the checks */
  name: string;
  /** the question, or after an answer what happened ("Thank you. At 9 each night…") */
  words: string;
  /** the line under it, small; none after an answer */
  more?: string | null;
  /** the answers, as chips where the card's questions stand; none after an answer */
  answers: { words: string; onClick: () => void; first?: boolean; disabled?: boolean }[];
  /** the ask's own name for a screen reader */
  label: string;
}

let current: ScoutAsk | null = null;
const heard = new Set<() => void>();

export function setScoutAsk(ask: ScoutAsk | null) {
  current = ask;
  for (const f of [...heard]) f();
}
export const scoutAskNow = (): ScoutAsk | null => current;
export function onScoutAsk(f: () => void): () => void {
  heard.add(f);
  return () => { heard.delete(f); };
}
