/**
 * Where a screen's Back goes, so its back button can say it ("Home", "Notes") — a plain "Back" beside the day buttons
 * ("‹ Sat", "Mon ›") read as another way to change the day (map review, Oct 1 2026).
 * App notes every screen as it opens, by its place in the phone's own history. Stepping from day to day replaces the
 * day, so the screen before it stays the one the days were opened from.
 * (Batch 209, a fresh look: this kept only the last two screens. Home → Today → Notes → Back left Today reading
 * "‹ Notes" on a button that went Home. The word is now read from the history entry Back really goes to.)
 */
const at = new Map<number, string>();
const place = (): number => { try { return window.history.state?.idx ?? 0; } catch { return 0; } };

export function notePath(path: string) {
  // (/now only passes through on its way to Today since Dec 4 2026: never a screen to go back to — a fresh look found
  // Today's Back reading "‹ What's next")
  if (path === "/now") return;
  const i = place();
  at.set(i, path);
  // (a screen opened from here ends whatever lay ahead of it)
  for (const k of [...at.keys()]) if (k > i) at.delete(k);
}

const NAMES: Record<string, string> = { "/": "Home", "/notes": "Notes", "/ideas": "Maybes", "/people": "People", "/settings": "Settings" };

/** The back button's word for the screen at `here`: where Back will go, or "Back" when that isn't known */
export function backWord(_here: string, canGoBack: boolean): string {
  if (!canGoBack) return "Home"; // (opened straight from a link: Back goes Home)
  const from = at.get(place() - 1);
  return (from && NAMES[from]) || "Back";
}
