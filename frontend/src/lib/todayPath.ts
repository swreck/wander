import { savedGuideData } from "./guideData";
import { travelerToday, myFirstDay } from "./guideDisplay";
import { finishedLastDay } from "./tripPhase";
import { zoneOfLastDay } from "./dayZone";
import { myDays } from "./planScreens";

/**
 * The page the bar's Today button opens: the traveler's own today (Japan's date once they've landed), from the Guide
 * this phone keeps (else Japan's date). Moved here from BottomNav on Dec 4 2026, so the old Next address (/now) can open
 * the same page.
 */
export function todayPath(): string {
  const japan = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Tokyo" });
  try {
    const tripId = localStorage.getItem("wander:last-trip-id");
    const g = tripId ? savedGuideData(tripId) : null;
    // After the trip's last day, Today opens that last day — it opened today's date, "This date isn't part of the
    // trip", a dead end (Ken, Nov 15: "I would like the old Japan to open, looking like it looked on the last day")
    const last = g ? finishedLastDay([...(g.days || []).map((x) => x.date), g.trip.endDate], zoneOfLastDay(g.days, g.trip.endDate, g.trip.timeZone || "Asia/Tokyo")) : null;
    if (last) return `/day/${last}`;
    // (the phone keeps the name as plain words. It was read as JSON here, which threw, so Today was always Japan's date:
    // from 10 PM in Hanoi that is tomorrow; Nov 22 2026)
    const me = localStorage.getItem("wander_user") || null;
    if (g) {
      const d = new Date();
      const phone = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      const zone = g.trip.timeZone || "Asia/Tokyo";
      const mine = travelerToday(g.items, me, zone, phone);
      // Before the trip's first day, Today opens that first day — it opened today's date, "This date isn't part of the
      // trip", on an empty page (Nov 22 2026: December, three weeks out)
      const dates = [...(g.days || []).map((x) => x.date), g.trip.startDate].filter((x): x is string => !!x).map((x) => String(x).slice(0, 10)).sort();
      const first = dates[0];
      // Someone on part of the trip: Today keeps to their own days, as Home does — the first before they join, the last
      // once they're home (Nov 30 2026). Their first day is the one the day page and Home use: the date of their own
      // first flight when the plan has it (Dec 4 2026, a fresh look: another family's Today opened Dec 20 from the list's dates
      // while Home and Next said her first day was Dec 21). Batch 156: all three now say Dec 20, the day she flies; the
      // list's day wins when it is earlier than her first line (lib/planScreens myDays).
      const lineFirst = first ? myFirstDay(g.items, me, first, zone).myTripStart : undefined;
      const own = first && g.status?.mine ? myDays(g.status.mine, first, dates[dates.length - 1], lineFirst) : null;
      if (own && mine > own.last) return `/day/${own.last}`;
      const start = own ? own.first : first;
      return `/day/${start && mine < start ? start : mine}`;
    }
  } catch { /* nothing kept: Japan's date */ }
  return `/day/${japan}`;
}
