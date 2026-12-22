/**
 * Under a plan someone added in Wander, who put it there, in the day page's own words (Batch 241 round three, the lead:
 * Home's row for the coffee another person added had no sign of who added it, while the day page said "Added by …").
 * One helper, so Home's row and the day page never say it two ways.
 */
export function addedByWords(c: { addedBy: string; fromGuideIdea?: boolean; _pending?: boolean }, me: string | null | undefined, owner: string): string {
  if (c._pending) return "Saved on this phone — waiting for signal";
  if (c.fromGuideIdea) return `Put on this day by ${c.addedBy} · one of ${owner}'s ideas`;
  return `Added by ${me && c.addedBy === me ? "you" : c.addedBy}`;
}
