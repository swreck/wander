/**
 * What Wander asks of paid services, counted per day (UTC) where it's asked (Nov 16 2026: what one place's photos cost had
 * never been measured). Kept in service_usage, readable for Ken's reports.
 *
 * The place photos' share has a daily ceiling: past it, the photo says "Photo not available" until the next day, never an
 * error. The ceilings, at Google's and Anthropic's list prices:
 *  - google.details 600 a day (~$10): a place's photo list is asked at most every 5 minutes (Google's own cache time for
 *    it) and only when the server has no photo of it kept; Japan's 91 places, each opened twice a day, is ~180.
 *  - google.photo 2,500 a day (~$17.50): each photo is fetched once a day at each size (kept for Google's 24 hours);
 *    a trip's ~150 places × up to 8 photos at two sizes would be 2,400 if every photo of every place were opened. Was
 *    1,500; raised Nov 16 2026 when the whole of Japan (91 places × 10 photos) was judged again under corrected rules.
 *  - google.search 150 a day: a new line of her plan looked up for the first time.
 *  - ai.photo_check 150 a day (~$5 at the measured $0.034 a check): one check per place whose photos are new or whose
 *    words changed; a whole trip judged again once fits. Was 80, raised the same day for the same reason.
 *  - ai.place_check 150 a day: "is Google's place the one her line means", once per new line a week.
 * Other callers (Scout, the city photo, geocoding, "About this place") are counted, not limited. One "About this
 * place" piece is one ai.about (its tokens across the writing and its check) and its web searches as ai.about.search
 * (Dec 3 2026: until then only its Google listing was counted, so no record held what a piece cost).
 *  - ai.summary 240 a day (Batch 259, trip summaries): one per model call, a write or its check; a whole trip of 17 days
 *    written as "Just the facts" is about 34 calls, so a day holds several whole writings and their changes. Past it,
 *    a day shows its notes as written and Scout says "Scout has written a lot today. Try again tomorrow."
 */
import prisma from "./db.js";

export const CEILINGS: Record<string, number> = {
  "google.details": 600,
  "google.photo": 2500,
  "google.search": 150,
  "ai.photo_check": 150,
  "ai.place_check": 150,
  "ai.summary": 240,
};

const today = () => new Date().toISOString().slice(0, 10);

/** One use of `kind`, if today's ceiling allows it: true when counted, false when the ceiling is reached (then the
 *  refusal is counted). Atomic, so two people at once can't both pass the last place under the ceiling. */
export async function allow(kind: string): Promise<boolean> {
  const ceiling = CEILINGS[kind] ?? Number.MAX_SAFE_INTEGER;
  const day = today();
  try {
    const rows = ceiling <= 0 ? [] : await prisma.$queryRaw<{ count: number }[]>`
      INSERT INTO service_usage (day, kind, count) VALUES (${day}, ${kind}, 1)
      ON CONFLICT (day, kind) DO UPDATE SET count = service_usage.count + 1 WHERE service_usage.count < ${ceiling}
      RETURNING count`;
    if (rows.length) return true;
    await prisma.$executeRaw`
      INSERT INTO service_usage (day, kind, refused) VALUES (${day}, ${kind}, 1)
      ON CONFLICT (day, kind) DO UPDATE SET refused = service_usage.refused + 1`;
    return false;
  } catch (e: any) {
    // (a counting hiccup never blocks a photo: counted as allowed, said in the log)
    console.warn("[usage]", kind, e?.message || e);
    return true;
  }
}

/** One use of `kind`, counted with no ceiling (and its tokens, for AI calls). `times` counts several uses at once
 *  (the web searches one "About this place" piece ran). */
export function note(kind: string, tokens?: { in?: number; out?: number }, times = 1): void {
  const day = today(), tin = Math.round(tokens?.in || 0), tout = Math.round(tokens?.out || 0), n = Math.max(1, Math.round(times));
  prisma.$executeRaw`
    INSERT INTO service_usage (day, kind, count, tokens_in, tokens_out) VALUES (${day}, ${kind}, ${n}, ${tin}, ${tout})
    ON CONFLICT (day, kind) DO UPDATE SET count = service_usage.count + ${n}, tokens_in = service_usage.tokens_in + ${tin}, tokens_out = service_usage.tokens_out + ${tout}`
    .catch((e: any) => console.warn("[usage]", kind, e?.message || e));
}

/** A Google Places request counted as `kind` (no ceiling) — for the callers outside the place photos */
export function googleFetch(kind: string, url: string | URL, init?: RequestInit): Promise<Response> {
  note(kind);
  return fetch(url, init);
}

/** Tokens for a use already counted by allow() */
export function noteTokens(kind: string, tokens: { in?: number; out?: number }): void {
  const day = today(), tin = Math.round(tokens.in || 0), tout = Math.round(tokens.out || 0);
  prisma.$executeRaw`UPDATE service_usage SET tokens_in = tokens_in + ${tin}, tokens_out = tokens_out + ${tout} WHERE day = ${day} AND kind = ${kind}`
    .catch((e: any) => console.warn("[usage]", kind, e?.message || e));
}
