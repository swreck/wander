/**
 * Whose a to-do or a deadline is, and what is still open for the person looking: one reckoning shared by the to-dos
 * screen (components/ActionsPanel) and Home's to-dos row, so the two never disagree (Ken, Dec 11 2026, on Home: "I'd
 * forgotten there were to do items and see that's where the new items went").
 */
import { bookedByName, deadlineOver, isFor, samePerson } from "./guideDisplay";
import { deadlineKey, todoKey, type Mark } from "./actionMarks";
import type { GuideItem } from "./guideData";

export interface TodoRow {
  id: string;
  action: string;
  owner: string;
  dueDate: string | null;
  status: string;
  sheetRowRef: string | null;
  remindAt?: string | null;
}

// Her Actions tab's "Both" is Andy and Larisa — its two status columns (her "LF" rows mark Andy's "N/A"); round 12:
// Larisa read "For everyone" on her and Andy's planning to-dos. "Both" on a to-do added in Wander is the form's "Group".
// Her initials, one or several — "AB / JD" is Andy & Julie; ones no one has ("LT") stay as written.
export const INITIALS: Record<string, string> = { LF: "Larisa", KR: "Ken", AB: "Andy", JD: "Julie" };
export const whoFor = (a: Pick<TodoRow, "owner" | "sheetRowRef">): string[] | null =>
  a.owner === "Both" ? (a.sheetRowRef ? ["Andy", "Larisa"] : null) : a.owner.split(/\s*[/&,]\s*/).map((o) => INITIALS[o] || o);
// (her lists name first names — "Andy" is "Andy B": Oct 10, his own to-dos didn't count as his)
export const isMineTodo = (a: Pick<TodoRow, "owner" | "sheetRowRef">, me: string | null) => { const w = whoFor(a); return !w || w.some((n) => samePerson(n, me)); };
// Done: in her sheet (its column says so), or ticked in Wander (her to-dos, Oct 9)
export const isDoneTodo = (a: TodoRow, marks: Map<string, Mark>) => a.status === "done" || (!!a.sheetRowRef && !!marks.get(todoKey(a)));

// A deadline that asks something of someone (reconfirm, pay, book…) — not "free cancellation ends" or "charges start",
// which ask nothing (Oct 9)
export const asksSomething = (i: { title: string }) => /\b(reconfirm|confirm|pay|book|send|call|submit|register|order|buy|apply|sign|email|reply|tell)\b/i.test(i.title);
// A deadline is yours when it names you, or is booked under your name, or names no one (Oct 10 audit)
export const isMyDeadline = (i: GuideItem, me: string | null) => {
  if (i.forWhom && !/^everyone$/i.test(i.forWhom)) return isFor(i, me);
  const actor = bookedByName(i)?.split(/\s+/)[0];
  return actor ? samePerson(actor, me) : true;
};
const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** The Guide's deadlines not yet done or past, in the next two weeks, soonest first */
export function openDeadlines(items: GuideItem[], marks: Map<string, Mark>, tz: string, now = new Date()): GuideItem[] {
  const in14 = (() => { const d = new Date(`${ymd(now)}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 14); return d.toISOString().slice(0, 10); })();
  const startOf = (i: GuideItem) => i.windowStart || (i.date || "").slice(0, 10);
  return items
    .filter((i) => i.kind === "deadline" && !marks.get(deadlineKey(i)) && !deadlineOver(i, tz, now) && startOf(i) <= in14)
    .sort((a, b) => startOf(a).localeCompare(startOf(b)));
}

/** "2026-04-15", "4/15" or a reminder's moment → the day it falls on, "2026-04-15"; null for "TBD" */
function dayOf(due: string | null | undefined): string | null {
  if (!due || due === "null") return null;
  const iso = due.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const md = due.match(/^(\d{1,2})\/(\d{1,2})$/);
  return md ? `2026-${md[1].padStart(2, "0")}-${md[2].padStart(2, "0")}` : null;
}

export interface TodoSummary {
  /** Open to-dos for you, and your deadlines in the next two weeks that ask something of you */
  count: number;
  /** The one with the soonest date (a deadline, a due date, or a reminder); else the first on the list */
  next: { title: string; day: string | null } | null;
}

/** What Home says about the to-dos: how many are yours and open, and which comes first */
export function todoSummary(rows: TodoRow[], items: GuideItem[], marks: Map<string, Mark>, me: string | null, tz: string, now = new Date()): TodoSummary {
  const todos = rows.filter((a) => !isDoneTodo(a, marks) && isMineTodo(a, me))
    .map((a) => ({ title: a.action, day: dayOf(a.dueDate) || dayOf(a.remindAt) }));
  const deadlines = openDeadlines(items, marks, tz, now).filter((i) => isMyDeadline(i, me) && asksSomething(i))
    .map((i) => ({ title: i.title, day: i.windowStart || dayOf(i.date) }));
  const all = [...deadlines, ...todos];
  // (one already past its date sits lower on the to-dos screen, "earlier"; it leads here only when nothing is ahead)
  const today = ymd(now);
  const dated = all.filter((x) => x.day).sort((a, b) => a.day!.localeCompare(b.day!));
  return { count: all.length, next: dated.find((x) => x.day! >= today) || all.find((x) => !x.day) || dated[0] || null };
}
