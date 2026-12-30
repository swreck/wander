/**
 * Following a trip from home (Batch 220, Dec 18 2026): what the phone doesn't ask for.
 *
 * The server refuses someone following from home the papers, bookings, money and what belongs to the people on the
 * trip (backend services/follower.ts, NEVER_READ). Screens built for a traveler still ask for those when they open:
 * about twenty refused requests each time Home opened (the first walk). The phone knows the answer, so it gives it
 * without the network, and the same for what a follower may not change (a traveler's screen noting that it was opened).
 * The lists below are the server's own, held alike by a test (backend follower.test.ts). The server stays the rule:
 * this only saves the asking.
 */
export const NEVER_READ = /^\/(papers|traveler-documents|vault|expenses|reservations|tell-ken|approvals|trip-notes|trip-summaries|eggs|samples|sheets-sync|phrases|change-logs|activity-feed|decisions|wander-ideas|action-marks|personal-items|maybes|day-choices|reflections|experience-notes|observations|learnings|interests|capture|import|restore|dedup)(\/|$)/;
/** What they may change: their own Wander, and their reaction to a photo (the server's MAY_CHANGE, held alike by the same test) */
export const MAY_CHANGE = [/^\/auth\//, /^\/chat(\/|$)/, /^\/trips\/[^/]+\/activate$/, /^\/push\//, /^\/phone-reports(\/|$)/, /^\/alerts\/[^/]+\/(seen|shown)$/, /^\/place-photos\/lookup$/, /^\/trip-photos\/[^/]+\/reaction$/];
export const FOLLOWER_REFUSAL = "You're following this trip from home. That part of Wander is for the people on the trip.";

/** Is this phone's person following the trip their Wander is on? For words made outside a screen's own code, which
 *  are written to the traveler ("You land at…", "where you sleep"): someone at home reads the travelers' names, or
 *  "they". The saved sign-in is read once per change of it. */
let seenMe = "", seenFollows = false;
export function followingNow(): boolean {
  try {
    const raw = localStorage.getItem("wander_me") || "";
    if (raw !== seenMe) { seenMe = raw; seenFollows = !!JSON.parse(raw || "{}").follows; }
    return seenFollows;
  } catch { return false; }
}

/** Would the server refuse this request to the person signed in on this phone? Only said when it is certain: their
 *  Wander is on the trip they follow, and the address names that trip or no trip at all. An address that names
 *  anything else (another trip of theirs, perhaps) is the server's to judge. `path` is the path under /api. */
export function refusedAtHome(method: string, path: string): boolean {
  let tripId = "";
  try {
    tripId = JSON.parse(localStorage.getItem("wander_me") || "{}").followsTripId || "";
    if (!tripId) return false;
    // (between a switch of trip and the server's answer about who they are there, the phone's own trip decides)
    const open = localStorage.getItem("wander:last-trip-id");
    if (open && open !== tripId) return false;
  } catch { return false; }
  const p = path.split("?")[0].replace(/\/+$/, "") || "/";
  const read = method === "GET" || method === "HEAD";
  if (read ? !NEVER_READ.test(p) : MAY_CHANGE.some((re) => re.test(p))) return false;
  return path.includes(tripId) || !/(^|[\/=&?])c[a-z0-9]{20,}([\/&?]|$)/.test(path);
}
