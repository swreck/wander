/**
 * The two sources Scout's story reads that have no table of their own (Batch 264, plan section 2.7): the tour company's
 * description of each day of its tour, and the organizer's sheet rows for each day. The December plan tool writes them
 * into the trip's settings, beside the day summaries and in the same update:
 *   tabMappings.storySources = { tour, owner, days: { "YYYY-MM-DD": { tour?, tourFor?, sheet?, sheetFor? } } }
 * `tour`: the tour company's name; `owner`: the organizer's first name; `tourFor` / `sheetFor`: the people a day's text
 * is for, as the plan's own lines say it ("Pat, Jo & Kim"); absent, it is everyone's. A person is handed only
 * what is for them (isFor, as the plan's lines). Nothing here reads a sheet: only what the plan tool wrote.
 * A trip without it tells from the plan, the notes and the photos alone.
 */
import prisma from "../db.js";
import { isFor } from "../planUnderWay.js";

export type StorySources = { tour: string | null; owner: string | null; days: Record<string, { tour?: string; sheet?: string }> };
export const NO_SOURCES: StorySources = { tour: null, owner: null, days: {} };

const said = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);

/** What of the stored sources is for this person (pure, for the tests) */
export function storySourcesFrom(raw: unknown, viewer: string): StorySources {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return NO_SOURCES;
  const r = raw as Record<string, any>;
  const days: StorySources["days"] = {};
  const all = r.days && typeof r.days === "object" && !Array.isArray(r.days) ? r.days : {};
  for (const [date, e] of Object.entries<any>(all)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !e || typeof e !== "object") continue;
    const tour = said(e.tour) && isFor({ forWhom: said(e.tourFor) }, viewer) ? said(e.tour)! : null;
    const sheet = said(e.sheet) && isFor({ forWhom: said(e.sheetFor) }, viewer) ? said(e.sheet)! : null;
    if (tour || sheet) days[date] = { ...(tour ? { tour } : {}), ...(sheet ? { sheet } : {}) };
  }
  const anyTour = Object.values(days).some((d) => d.tour), anySheet = Object.values(days).some((d) => d.sheet);
  // (a name with nothing of theirs to read is not named to the model)
  return { tour: anyTour ? said(r.tour) : null, owner: anySheet ? said(r.owner) : null, days };
}

/** The trip's story sources for this person (`viewer`: their name in Wander) */
export async function storySourcesFor(tripId: string, viewer: string): Promise<StorySources> {
  const cfg = await prisma.sheetSyncConfig.findUnique({ where: { tripId }, select: { tabMappings: true } }).catch(() => null);
  return storySourcesFrom((cfg?.tabMappings as any)?.storySources, viewer);
}
