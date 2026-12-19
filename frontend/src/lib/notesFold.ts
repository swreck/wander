/**
 * Batch 226, Notes folds (trip-data/december-plan/start-simple-plan.md; behind the start-simple switch,
 * lib/startSimple). Ken (Dec 18 2026): "start simple, see value, then see more." Pure and tested
 * (backend/tests/start-simple-226-phone.test.ts); the page's state is useNotesFold, below.
 * - The two sentences under "Trip notes" show until the person's first note is saved, then never.
 * - The two newest days with notes are open; each older day is one row, "{weekday, date} · {city} · {n} notes", that
 *   opens in place. A search opens every day. A note's five buttons open from one "⋯" (NotesPage).
 */
import { useEffect, useState } from "react";

/** The two sentences show while the person has no note and has never saved one (lib/used's "notes") */
export function introShows(myNotes: number, usedNotes: boolean): boolean {
  return myNotes === 0 && !usedNotes;
}

/** An instant's date on the phone's own clock, YYYY-MM-DD */
export function phoneDay(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** The day a note sits under: its trip day; with none, the day it was written, on the phone's clock */
export function dayOfNote(n: { dayDate?: string | null; createdAt: string }, localDay: (iso: string) => string): string {
  return n.dayDate || localDay(n.createdAt);
}

/** The days drawn open: the two newest days that have notes, by the clock (a note about a day still ahead never pushes
 *  today's and yesterday's into rows; with no such day come yet, the two nearest ahead), and any day asked for besides;
 *  a search opens all */
export function openDays(days: readonly string[], extra: readonly (string | null | undefined)[], searching: boolean, today: string): Set<string> | "all" {
  if (searching) return "all";
  const all = [...new Set(days)].sort((a, b) => b.localeCompare(a));
  const come = all.filter((d) => d <= today);
  const newest = (come.length ? come : all.reverse()).slice(0, 2);
  return new Set([...newest, ...extra.filter((d): d is string => !!d)]);
}

/** Newest first, by day: the newest day first, and within a day the newest note first */
export function newestByDay<T extends { dayDate?: string | null; createdAt: string }>(list: readonly T[], localDay: (iso: string) => string): T[] {
  return [...list].sort((a, b) => dayOfNote(b, localDay).localeCompare(dayOfNote(a, localDay)) || b.createdAt.localeCompare(a.createdAt));
}

export type Fold = { kind: "show" } | { kind: "row"; day: string; count: number } | { kind: "hide" };
/** What a note draws in its list: itself when its day is open; for a closed day, its first note draws the day's one row
 *  (counting every note of that day in the list) and the rest draw nothing */
export function foldRow<T>(n: T, list: readonly T[], keyOf: (x: T) => string, open: Set<string> | "all"): Fold {
  const day = keyOf(n);
  if (open === "all" || open.has(day)) return { kind: "show" };
  const same = list.filter((x) => keyOf(x) === day);
  return same[0] === n ? { kind: "row", day, count: same.length } : { kind: "hide" };
}

/** A closed day's row: "Thu, Dec 17 · Hanoi · 3 notes"; the city left out where a heading above already says it */
export function dayRowWords(dayLabel: string, city: string | null, n: number): string {
  return [dayLabel, city, `${n} ${n === 1 ? "note" : "notes"}`].filter(Boolean).join(" · ");
}

/**
 * The page's folding state: which note's "⋯" is open (one at a time; closed when a note opens to be changed or added
 * to) and which older days were opened by a tap (they stay open for the visit).
 */
export function useNotesFold(changing: string | null) {
  const [more, setMore] = useState<string | null>(null);
  const [opened, setOpened] = useState<string[]>([]);
  useEffect(() => { if (changing) setMore(null); }, [changing]);
  return {
    more,
    toggleMore: (id: string) => setMore((m) => (m === id ? null : id)),
    opened,
    openDay: (day: string) => setOpened((o) => (o.includes(day) ? o : [...o, day])),
  };
}
