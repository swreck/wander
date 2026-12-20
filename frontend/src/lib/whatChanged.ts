/**
 * "What changed" for one person (Batch 232c, behind lib/startSimple; pages/HistoryPage). The fresh reader opened a
 * traveler's page on "Ken deleted a custom document" twice and "Ken deleted a ticket document" three times, with the
 * change she needed out of sight. The lead's ruling: a person's "What changed" holds changes to the plan first; another
 * person's kept papers and documents (added, changed, deleted) do not show there at all.
 * (A new copy of the plan from her sheet writes no line here; only what people change in Wander does.)
 */

/** Lines about the plan: a plan added in Wander, a day, a hotel, a route, a booking, a city, the trip's own dates */
const PLAN_KINDS = new Set(["day_choice", "day", "accommodation", "routeSegment", "route_segment", "reservation", "city"]);
export const aboutThePlan = (l: { entityType: string; actionType?: string | null }) =>
  PLAN_KINDS.has(l.entityType) || (l.entityType === "trip" && l.actionType === "trip_edited");

const DOCUMENT = "traveler_document";
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** A line about a document that is this person's: they wrote it, or it names them ("… a ticket document for Larisa") */
function ownDocumentLine(l: { userDisplayName: string; description: string }, me: string | null | undefined): boolean {
  const name = (me || "").trim();
  if (!name) return false;
  if ((l.userDisplayName || "").trim().toLowerCase() === name.toLowerCase()) return true;
  return new RegExp(`\\bfor ${escape(name)}\\s*$`, "i").test((l.description || "").trim());
}

/** The lines this person sees, in order: the plan's first, then the rest, each part in the order given (newest first) */
export function whatChangedFor<T extends { entityType: string; actionType?: string | null; userDisplayName: string; description: string }>(logs: T[], me: string | null | undefined): T[] {
  const kept = logs.filter((l) => l.entityType !== DOCUMENT || ownDocumentLine(l, me));
  return [...kept.filter(aboutThePlan), ...kept.filter((l) => !aboutThePlan(l))];
}
