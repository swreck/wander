/**
 * A day mark between Scout's messages of different days, the way Messages does it (Batch 239, the lead's ruling, Dec 21
 * 2026: reader C saw yesterday's "… family pays next" answer straight above today's tie answer, with nothing
 * to say which was which). A mark stands before the first message of each day, and before the first message of all
 * when that one isn't today's. Days are the phone's own, in its own time zone.
 */
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** "Today", "Yesterday", or "Tue, Dec 22" */
export function dayMarkWords(at: Date, now: Date): string {
  const day = ymd(at);
  if (day === ymd(now)) return "Today";
  const y = new Date(now); y.setDate(y.getDate() - 1);
  if (day === ymd(y)) return "Yesterday";
  return at.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** For each message, the mark that stands before it, or null. A message with no time takes none and starts no day. */
export function dayMarks(messages: { at?: string }[], now: Date = new Date()): (string | null)[] {
  let last: string | null = null;
  let first = true;
  return messages.map((m) => {
    const t = m.at ? new Date(m.at) : null;
    if (!t || Number.isNaN(t.getTime())) return null;
    const day = ymd(t);
    const mark = (first ? day !== ymd(now) : day !== last) ? dayMarkWords(t, now) : null;
    first = false;
    last = day;
    return mark;
  });
}

/** Scout opened on a later day than its newest exchange (Batch 241 round three, the lead: after a payment on Dec 24 the
 *  sheet opened on Dec 22's "no payments yet… even" over a Budget that said two families owe): the panel then opens on
 *  today, its opening words and questions under a "Today" mark, the older exchange above. False with nothing said, or
 *  when the newest message has no time. */
export function startsAfresh(messages: { at?: string }[], now: Date = new Date()): boolean {
  const last = messages[messages.length - 1];
  const t = last?.at ? new Date(last.at) : null;
  return !!t && !Number.isNaN(t.getTime()) && ymd(t) !== ymd(now);
}
