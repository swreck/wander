/**
 * Home shows what's next first (Batch 224, start-simple-plan.md, behind lib/startSimple). Rule R-A: a thing is on a
 * screen when the person needs it now, has used it, or it is the screen's one job. These are Home's pure rules; the page
 * (pages/TripOverview.tsx, components/HomeLinks.tsx, components/TripGlance.tsx) draws them, and
 * backend/tests/start-simple-224-phone.test.ts checks them.
 */

export type HomeRowKey = "papers" | "todos" | "whole" | "weather" | "photos" | "story" | "people" | "mints" | "history" | "activity" | "help" | "ideas";

export interface HomeRowPerson {
  planner: boolean;
  /** this person's open to-dos; null while not known (then a planner's row shows, and no one else's) */
  openTodos: number | null;
  /** a traveler with a border ahead and no paper kept (the papers walk-through's own rule) */
  papersOwed: boolean;
  /** Ken's: everyone's WanderMints today */
  mints: boolean;
  /** a planner, with the trip's recent activity to show */
  activity: boolean;
}

/**
 * The list's rows, in the plan's order. Someone following from home is not drawn by this rule: their Home stays as
 * Batch 220 left it.
 * @param show what Home already decides: the weather row, the whole trip's row, the story's row, and the Photos row
 * (Batch 221: once this person may see a photo)
 */
export function homeRows(p: HomeRowPerson, show: { weather: boolean; wholeTrip: boolean; story: boolean; photos?: boolean }): HomeRowKey[] {
  const rows: HomeRowKey[] = [];
  if (p.planner || (p.openTodos ?? 0) > 0) rows.push("todos");
  // (weather above the whole trip, the order Home has today: nobody asked for these two to swap)
  if (show.weather) rows.push("weather");
  if (show.wholeTrip) rows.push("whole");
  // (the trip's photos just above its story, which shows them a day at a time)
  if (show.photos) rows.push("photos");
  if (show.story) rows.push("story");
  rows.push("people");
  // (Ken, Dec 19 2026: "nobody will touch the application until they're already in country, so all of the preparation
  // documents to get into Vietnam are wasted" · "That doesn't mean it should go away". The papers row was first; it is
  // now a plain row under the ones a person in country reaches for)
  if (p.papersOwed) rows.push("papers");
  if (p.mints) rows.push("mints");
  if (!p.planner) rows.push("history");
  if (p.planner && p.activity) rows.push("activity");
  return rows;
}

/**
 * The list's last rows on the new Home (Batch 236 A). Its top keeps two rows (Ken, Dec 21 2026: "Almost a half inch wasted
 * space at the top where the name and the gear are"), so what left that top is reached here: "How Wander works" (under it
 * "What each screen is for"), then "What changed", for everyone, a planner too (a planner's "Recent activity" row, shown
 * under that same name, gives way to it: one row, one name), and the Ideas row at the foot for Ideas for Wander's members.
 * "Everyone's WanderMints today" is not on the new Home's list for anyone (round three, the lead; Ken, Dec 19 2026, on a
 * WanderMint: "a quick Easter egg you can enjoy and ignore. actually taking a permanent screen real estate is insane"):
 * only the trip's organizer ever had the row, and reaches the page from Settings (pages/SettingsPage).
 * @param rows the list as homeRows gives it
 */
export function newHomeRows(rows: HomeRowKey[], p: { ideas: boolean }): HomeRowKey[] {
  return [...rows.filter((k) => k !== "history" && k !== "activity" && k !== "mints"), "help", "history", ...(p.ideas ? ["ideas" as const] : [])];
}

/** TOMORROW shows in Today's card from 5:00 PM on the trip's clock; before that it is not shown */
export const TOMORROW_FROM = 17 * 60;
export const tomorrowShows = (minutesOnTripClock: number) => minutesOnTripClock >= TOMORROW_FROM;

/** NEXT holds up to two timed lines */
export const NEXT_LINES = 2;

/** A line cut to one line's worth of words, for the Recent activity row */
export function oneLine(text: string, max = 60): string {
  const t = text.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.·-]+$/, "")}…`;
}
