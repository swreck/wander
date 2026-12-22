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

/** Earlier days folded into one row at the top of the log (Batch 241 round four, the lead: Scout reopened on a later day
 *  showed Tuesday's "the three families are even" with a live "Open Budget ›" one swipe up, false over the Budget behind
 *  it, and its "Tue, Dec 22" mark stacked on "Today"). `count`: how many messages, from the first, are of days before
 *  today (a message with no time goes with the one before it); `words`: the row, the newest earlier day named, or plain
 *  "Earlier" when there are several. Null with nothing from an earlier day. */
export function earlierFold(messages: { at?: string }[], now: Date = new Date()): { count: number; words: string } | null {
  const today = ymd(now);
  const days: string[] = [];
  let newest: Date | null = null;
  let count = 0;
  for (let i = 0; i < messages.length; i++) {
    const t = messages[i].at ? new Date(messages[i].at!) : null;
    if (t && !Number.isNaN(t.getTime())) {
      if (ymd(t) >= today) break;
      if (!days.includes(ymd(t))) days.push(ymd(t));
      newest = t;
    }
    count = i + 1;
  }
  if (!newest) return null;
  return { count, words: days.length > 1 ? "Earlier" : `Earlier · ${dayMarkWords(newest, now)}` };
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
