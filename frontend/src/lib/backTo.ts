/**
 * The screen Scout's "↩ Back" returns to, in the words of its own tab or page (Batch 241 B3, the lead: Budget reached from
 * Scout showed two controls both reading "Back", the page's "‹ Back" and the strip's "↩ Back"). Null for a screen with no
 * plain name: the button then reads "↩ Back" as before.
 */
const DAY = /^\/day\/(\d{4}-\d{2}-\d{2})$/;
const NAMED: Record<string, string> = {
  "/": "Home", "/money": "Budget", "/notes": "Notes", "/weather": "Weather", "/people": "People",
  "/whole-trip": "the whole trip", "/history": "What changed", "/guide": "How Wander works", "/settings": "Settings",
};

export function backToWords(path: string | null | undefined, todayAt: string): string | null {
  if (!path) return null;
  if (NAMED[path]) return NAMED[path];
  if (path === todayAt) return "Today";
  const d = path.match(DAY);
  return d ? new Date(`${d[1]}T12:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }) : null;
}

/** A screen whose own "‹ Back" steps one back in the phone's history, as Scout's "↩ Back" does */
const STEPS_BACK = /^\/(money|history|notes|people|settings|guide|profile|story|stories|mints|ideas-for-wander|day\/[^/]+|city\/[^/]+|checklist\/.+)$/;
/** A screen whose own "‹ Home" always goes Home */
const HOME_BACK = /^\/(weather|whole-trip)$/;

/**
 * Does this screen's own Back already go where Scout's "↩ Back" would? Then the bar draws none (Batch 241 round three,
 * the lead: Budget showed "‹ Back" at its top and "↩ Back to Home" in Scout's bar, both to Home). `back` is the path one
 * step back in the phone's history.
 */
export function ownBackGoesThere(here: string, back: string | null | undefined): boolean {
  if (STEPS_BACK.test(here)) return true;
  return HOME_BACK.test(here) && back === "/";
}
