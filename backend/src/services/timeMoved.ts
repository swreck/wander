/**
 * A line whose start time a new reading of the plan moved (guide_items.time_was; the eleven-moment walk, moment 8:
 * Larisa moved tomorrow's start, and a person who opened Wander after the change saw only the new time). The plan's
 * reader records the time it moved from only when it is sure it is the same line (same day, same words); this says it
 * while the line's day is not over on the line's own clock, and never after. Screens show "was 5:00 PM" beside the new
 * time; Scout is handed the same fact for that line and never works one out for itself.
 */
const dayIn = (at: Date, zone: string): string => {
  try { return at.toLocaleDateString("en-CA", { timeZone: zone }); } catch { return at.toISOString().slice(0, 10); }
};

/** The "HH:MM" this line was moved from, while its day is not over; else null */
export function timeWasShown(
  i: { date: Date | null; time: string | null; timeWas?: string | null; timeZone: string | null },
  now: Date = new Date(),
  zone = "UTC",
): string | null {
  if (!i.timeWas || !i.time || !i.date || i.timeWas === i.time) return null;
  const day = i.date.toISOString().slice(0, 10);
  return dayIn(now, i.timeZone || zone) <= day ? i.timeWas : null;
}

/** "17:00" → "5:00 PM" */
export const clockWords = (hhmm: string): string => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
