/**
 * When anyone last used Wander (any /api request) — so background work that only matters to people using it can rest
 * while nobody is, and the database can sleep (Neon bills every minute it's awake; cost audit, Oct 16 2026).
 */
let last = Date.now();
const returns: { after: number; run: () => void }[] = [];
export const noteActivity = () => {
  const now = Date.now();
  const away = now - last;
  last = now;
  // (someone is back after a quiet spell: what rested for them starts again on this tap; a failure never stops their request)
  for (const r of returns) if (away > r.after) { try { r.run(); } catch { /* theirs to log */ } }
};
/** No one has used Wander for this long */
export const quietFor = (ms: number) => Date.now() - last > ms;
/** Run this on the first request after Wander has been quiet for longer than `after` (Batch 266) */
export const onReturn = (after: number, run: () => void) => { returns.push({ after, run }); };
