/**
 * Under a plan someone added in Wander, who put it there, in the day page's own words (Batch 241 round three, the lead:
 * Home's row for the coffee another person added had no sign of who added it, while the day page said "Added by …").
 * One helper, so Home's row and the day page never say it two ways.
 */
/**
 * Whether a plan added in Wander is the reader's own on Home (Batch 243 G, the backlog after Batch 241: a coffee one person
 * added showed on another's Home under "Next for you", where they could think they were expected). What the data holds:
 * a plan added in Wander has its words, a time, a day and who added it, and nothing more: no "for whom", and the form
 * tells the one adding it only that everyone on the trip sees it. So it is the reader's own when they added it, or when
 * its words name them (a whole first name) or everyone; any other is another person's, drawn with "Added by …".
 */
export function choiceIsFor(c: { addedBy: string; text: string }, me: string | null | undefined): boolean {
  if (!me) return true;
  const first = me.trim().split(/\s+/)[0]?.toLowerCase();
  if (!first || c.addedBy.trim().toLowerCase() === me.trim().toLowerCase() || c.addedBy.trim().split(/\s+/)[0]?.toLowerCase() === first) return true;
  const words = c.text.toLowerCase();
  const named = new RegExp(`(^|[^\\p{L}])${first.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^\\p{L}]|$)`, "u").test(words);
  return named || /\b(everyone|everybody|all of us)\b/.test(words);
}

export function addedByWords(c: { addedBy: string; fromGuideIdea?: boolean; _pending?: boolean }, me: string | null | undefined, owner: string): string {
  if (c._pending) return "Saved on this phone — waiting for signal";
  if (c.fromGuideIdea) return `Put on this day by ${c.addedBy} · one of ${owner}'s ideas`;
  return `Added by ${me && c.addedBy === me ? "you" : c.addedBy}`;
}
