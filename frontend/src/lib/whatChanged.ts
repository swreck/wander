/**
 * "What changed" for one person (Batch 232c, behind lib/startSimple; pages/HistoryPage). The fresh reader opened a
 * traveler's page on "Ken deleted a custom document" twice and "Ken deleted a ticket document" three times, with the
 * change she needed out of sight. The lead's ruling: a person's "What changed" holds changes to the plan first; another
 * person's kept papers and documents (added, changed, deleted) do not show there at all.
 * Batch 232d (the second reader: a traveler's list held Ken's own to-dos and ticks, one twice, and rows about maybes): a person
 * sees another person's to-do only when it is for them or for everyone; no line about a maybe (maybes are gone from every
 * screen); the same line on one to-do repeated with nothing between shows once.
 * (A new copy of the plan from her sheet writes no line here; only what people change in Wander does.)
 */
import { isFor } from "./guideDisplay";
import { isMineTodo } from "./todoSummary";
import { deadlineKey, todoKey } from "./actionMarks";

/** Lines about the plan: a plan added in Wander, a day, a hotel, a route, a booking, a city, the trip's own dates */
const PLAN_KINDS = new Set(["day_choice", "day", "accommodation", "routeSegment", "route_segment", "reservation", "city"]);
export const aboutThePlan = (l: { entityType: string; actionType?: string | null }) =>
  PLAN_KINDS.has(l.entityType) || (l.entityType === "trip" && l.actionType === "trip_edited");

const DOCUMENT = "traveler_document";
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sameName = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
/** A line about a document that is this person's: they wrote it, or it names them ("… a ticket document for Larisa") */
function ownDocumentLine(l: { userDisplayName: string; description: string }, me: string | null | undefined): boolean {
  const name = (me || "").trim();
  if (!name) return false;
  if (sameName(l.userDisplayName, name)) return true;
  return new RegExp(`\\bfor ${escape(name)}\\s*$`, "i").test((l.description || "").trim());
}

/** The trip's to-dos and deadlines as they are now, to say whose a to-do line is (Batch 232d) */
export interface WhoseTodos {
  todos: { id: string; owner: string; sheetRowRef: string | null }[];
  deadlines: { title: string; date: string | null; forWhom?: string | null }[];
}
/** A to-do or a deadline this person is to do: theirs, the group's ("Both" on a to-do added in Wander) or everyone's */
const todoForMe = (t: { owner: string; sheetRowRef: string | null }, me: string | null | undefined) =>
  /^\s*(everyone|all)\s*$/i.test(t.owner) || isMineTodo(t, me || null);
/**
 * A line about a to-do (added, ticked, a reminder) or a done-mark: shown to the person who wrote it, and to anyone else
 * only when that to-do or deadline is still in the plan and is for them or for everyone. Null: not a line about a to-do.
 */
function todoLineShows(l: { entityType: string; entityId?: string | null; userDisplayName: string }, me: string | null | undefined, whose: WhoseTodos | null | undefined): boolean | null {
  if (l.entityType !== "planning_action" && l.entityType !== "action_mark") return null;
  if (sameName(l.userDisplayName, me)) return true;
  const id = l.entityId || "";
  const todo = whose?.todos.find((t) => (l.entityType === "planning_action" ? t.id === id : todoKey(t) === id));
  if (todo) return todoForMe(todo, me);
  const deadline = l.entityType === "action_mark" ? whose?.deadlines.find((d) => deadlineKey(d) === id) : undefined;
  return deadline ? isFor(deadline, me) : false;
}
/** A line about a maybe: maybes are gone from every screen (Ken, Dec 17 2026), and so are lines about them */
const aboutAMaybe = (l: { entityType: string; actionType?: string | null }) => l.entityType === "experience" && /^maybe_/.test(l.actionType || "");

type Line = { entityType: string; entityId?: string | null; actionType?: string | null; userDisplayName: string; description: string };
/** The lines this person sees, in order: the plan's first, then the rest, each part in the order given (newest first) */
export function whatChangedFor<T extends Line>(logs: T[], me: string | null | undefined, whose?: WhoseTodos | null): T[] {
  const kept = logs.filter((l) => {
    if (l.entityType === DOCUMENT) return ownDocumentLine(l, me);
    if (aboutAMaybe(l)) return false;
    return todoLineShows(l, me, whose) ?? true;
  });
  // (the same words on the same to-do by the same person, with nothing about it between: once — the server writes a line
  // each time a to-do is saved with its status, done or not)
  const lastOn = new Map<string, T>();
  const once = kept.filter((l) => {
    if (!l.entityId || (l.entityType !== "planning_action" && l.entityType !== "action_mark")) return true;
    const key = `${l.entityType}:${l.entityId}`;
    const prev = lastOn.get(key);
    lastOn.set(key, l);
    return !(prev && prev.actionType === l.actionType && prev.description === l.description && prev.userDisplayName === l.userDisplayName);
  });
  return [...once.filter(aboutThePlan), ...once.filter((l) => !aboutThePlan(l))];
}
