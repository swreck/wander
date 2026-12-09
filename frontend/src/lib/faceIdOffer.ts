// Home's Face ID card after "Not now" (Batch 160, the learning walk: a 14-year-old said "Not now" and the card was gone
// for good, and with it the Home Screen steps the invitation had promised, which wait for Face ID). "Not now" holds for
// 12 hours and the card comes back on a later visit, three offers in all, as the tour's does. What the phone keeps is
// {n: how many times "Not now" was said, at: when the last was}. A "1" from before Batch 160 stays a final no.
export const FACE_ID_AGAIN_AFTER = 12 * 60 * 60 * 1000;
export const FACE_ID_MAX_OFFERS = 3;

function kept(raw: string | null): { n: number; at: number } | "final" | null {
  if (!raw) return null;
  if (raw === "1") return "final";
  try {
    const d = JSON.parse(raw);
    return typeof d?.n === "number" && typeof d?.at === "number" ? d : null;
  } catch { return null; }
}

/** Is the card held back right now? */
export function faceIdOfferHeld(raw: string | null, now: number): boolean {
  const d = kept(raw);
  if (!d) return false;
  return d === "final" || d.n >= FACE_ID_MAX_OFFERS || now - d.at < FACE_ID_AGAIN_AFTER;
}

/** What the phone keeps after one more "Not now". */
export function faceIdOfferAfterNotNow(raw: string | null, now: number): string {
  const d = kept(raw);
  if (d === "final") return "1";
  return JSON.stringify({ n: (d ? d.n : 0) + 1, at: now });
}
