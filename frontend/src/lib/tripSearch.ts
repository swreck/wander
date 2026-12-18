/**
 * Search the trip: what it finds (Batch 184, Dec 12 2026; the screen is components/TripSearch.tsx).
 *
 * Batch 186 (Dec 12 2026), after a fresh agent walked it as Larisa and a person from another family:
 * - a day typed as a day ("dec 19", "19 dec", "December 19", "12/19", "Sat Dec 19") answers with that day and its lines
 *   in the order they're lived; before, "dec 14" answered Jan 7's Kagayaki 514 ("14" inside "514")
 * - a number is a whole number: "14" never matches "514", "1400" or "14th"
 * - what the day screen calls a line also finds it: "deadline", "flight", "train", "hotel", "dinner"
 * - another family's line is found by its name, place, time and whom it's for, never by the notes under it (the day
 *   screen folds those away: the other family searching "seats" was shown Ken & Larisa's seat numbers)
 */
import type { GuideItem } from "./guideData";
import type { Experience } from "./types";
import type { TripNote } from "./tripNotes";
import { isFor } from "./guideDisplay";

/** Letters as people type them: no case, no accents ("Hoàn Kiếm" is found by "hoan kiem", "Hué" by "hue") */
export const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
export const words = (q: string) => fold(q).split(/[^a-z0-9]+/).filter(Boolean);

/**
 * Is this someone looking for their own papers? (Batch 212, Dec 17 2026, the experience walk: in Siem Reap a search for
 * "visa" read "Nothing on the trip says 'visa'", while Home's own card says "like a visa" and their papers are in
 * Profile, under Your Documents.) True as the word is typed, from its fourth letter ("pass", "immig"); "papers" and
 * "customs" only whole, so "paper lanterns" and "custom tour" aren't taken for them.
 */
const PAPER_STARTS = ["visa", "visas", "evisa", "evisas", "passport", "passports", "immigration", "documents", "insurance"];
const PAPER_WHOLE = new Set(["papers", "customs"]);
export function asksForPapers(q: string): boolean {
  const ws = words(q);
  return ws.some((w) => PAPER_WHOLE.has(w) || (w.length >= 4 && PAPER_STARTS.some((p) => p.startsWith(w)))) || /(^| )arrival card/.test(ws.join(" "));
}

export const dayWords = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
export const longDayWords = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
/** "20:45" → "8:45 PM" */
export function clock(t: string | null | undefined): string | null {
  const m = (t || "").match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}

/** Where a typed word is in folded words, from `from`: a number only as a whole number ("14" not in "514" or "14th") */
export function findAt(t: string, w: string, from = 0): number {
  if (!/^\d+$/.test(w)) return t.indexOf(w, from);
  let at = t.indexOf(w, from);
  while (at >= 0) {
    if (!/[0-9]/.test(t[at - 1] || "") && !/[0-9a-z]/.test(t[at + w.length] || "")) return at;
    at = t.indexOf(w, at + 1);
  }
  return -1;
}

/** How well a set of fields holds every typed word: 0 when one word is missing. The name of the thing counts most, a
 *  word's start more than its middle ("up" finds "Upstairs" before "pickup"). */
export function scoreOf(q: string, fields: { text: string | null | undefined; weight: number }[]): number {
  const ws = words(q);
  if (!ws.length) return 0;
  const folded = fields.map((f) => ({ t: fold(f.text || ""), w: f.weight }));
  let total = 0;
  for (const w of ws) {
    let best = 0;
    for (const f of folded) {
      const at = findAt(f.t, w);
      if (at < 0) continue;
      const start = at === 0 || /[^a-z0-9]/.test(f.t[at - 1]);
      best = Math.max(best, f.w * (start ? 1 : 0.6));
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

// a month as people write it: "dec", "dec.", "december"
const MONTH = /^(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$/;
const MONTH_NO: Record<string, number> = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
/** The trip day typed as a day, else null: "dec 19", "19 dec", "December 19th", "12/19", "Sat, Dec 19, 2026" */
export function dayOf(q: string, tripDays: Iterable<string>): string | null {
  const s = fold(q).trim().replace(/^(mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,?\s+/, "").replace(/,?\s+20\d\d$/, "").replace(/\./g, "");
  let m = 0, d = 0;
  const a = s.match(/^([a-z]+)\s*(\d{1,2})(?:st|nd|rd|th)?$/), b = s.match(/^(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]+)$/), c = s.match(/^(\d{1,2})\/(\d{1,2})$/);
  if (a && MONTH.test(a[1])) { m = MONTH_NO[a[1].slice(0, 3)]; d = Number(a[2]); }
  else if (b && MONTH.test(b[2])) { m = MONTH_NO[b[2].slice(0, 3)]; d = Number(b[1]); }
  else if (c) { m = Number(c[1]); d = Number(c[2]); }
  if (!m || !d) return null;
  for (const day of tripDays) if (Number(day.slice(5, 7)) === m && Number(day.slice(8, 10)) === d) return day;
  return null;
}

/** What the day screen calls a line, so "deadline" or "flight" finds it */
const KIND_WORDS: Record<string, string> = { deadline: "deadline to-do", flight: "flight", train: "train", checkin: "hotel check-in", checkout: "hotel check-out", hotel: "hotel", meal: "meal" };

export type Hit =
  | { kind: "day"; key: string; score: number; date: string }
  | { kind: "line"; key: string; score: number; date: string; item: GuideItem; todo: boolean }
  | { kind: "maybe"; key: string; score: number; date: null; exp: Experience; city: string | null }
  | { kind: "note"; key: string; score: number; date: string | null; note: TripNote };

/** Every hit for the typed words, best first; among equals, the days still to come first, in trip order. `me`: the
 *  person searching (another family's notes under a line aren't searched) */
export function searchTrip(q: string, data: { items: GuideItem[]; maybes: Experience[]; notes: TripNote[]; cityName: (id: string) => string | null; today: string; tripDays: Set<string>; me?: string | null }): Hit[] {
  if (fold(q).replace(/[^a-z0-9]/g, "").length < 2) return [];
  // (a day typed as a day: that day first, then its lines as they're lived)
  const day = dayOf(q, data.tripDays);
  if (day) {
    const lines = data.items.filter((i) => (i.date || "").slice(0, 10) === day && (i.kind !== "deadline" || day >= data.today))
      // (a line with no time — an all-day tour — first, as the day reads; then by the clock)
      .sort((a, b) => (a.time || "").localeCompare(b.time || ""));
    return [{ kind: "day", key: `day:${day}`, score: 100, date: day },
      ...lines.map((i, n): Hit => ({ kind: "line", key: `line:${i.id}`, score: 50 - n * 0.01, date: day, item: i, todo: i.kind === "deadline" }))];
  }
  const hits: Hit[] = [];
  for (const i of data.items) {
    const date = (i.date || "").slice(0, 10);
    if (!date) continue;
    const todo = i.kind === "deadline";
    // (a deadline already passed is out of date — Ken, Oct 14: "if it is done or out of date, you don't show it"; a
    // line on a day that isn't the trip's has no day to open)
    if (todo ? date < data.today : !data.tripDays.has(date)) continue;
    const mine = data.me === undefined || isFor(i, data.me);
    const score = scoreOf(q, [
      { text: i.title, weight: 3 }, { text: i.place, weight: 2 }, { text: i.forWhom, weight: 1.5 },
      { text: i.timeText, weight: 1 }, { text: mine ? i.detail : null, weight: 1 }, { text: `${longDayWords(date)} ${dayWords(date)}`, weight: 0.5 },
      { text: KIND_WORDS[i.kind] || i.kind, weight: 0.8 },
    ]);
    if (score) hits.push({ kind: "line", key: `line:${i.id}`, score, date, item: i, todo });
  }
  for (const e of data.maybes) {
    if (e.removedAt) continue;
    const city = data.cityName(e.cityId);
    const score = scoreOf(q, [{ text: e.name, weight: 3 }, { text: e.description, weight: 1 }, { text: city, weight: 0.5 }, { text: "maybe", weight: 0.8 }]);
    if (score) hits.push({ kind: "maybe", key: `maybe:${e.id}`, score: score * 0.9, date: null, exp: e, city });
  }
  for (const n of data.notes) {
    const score = scoreOf(q, [{ text: n.tidied || n.text, weight: 1.2 }, { text: n.original, weight: 1 }, { text: n.authorName, weight: 0.8 }]);
    if (score) hits.push({ kind: "note", key: `note:${n.id}`, score: score * 0.8, date: (n as any).dayDate ? String((n as any).dayDate).slice(0, 10) : null, note: n });
  }
  const when = (h: Hit) => (h.date ? (h.date >= data.today ? `0${h.date}` : `1${h.date}`) : "2");
  const at = (h: Hit) => (h.kind === "line" ? h.item.time || "99" : "99");
  return hits.sort((a, b) => b.score - a.score || when(a).localeCompare(when(b)) || at(a).localeCompare(at(b)));
}

/** A long note or detail: only the stretch around the first typed word */
export function around(text: string, q: string, span = 110): string {
  const ws = words(q);
  const f = fold(text);
  const at = Math.max(0, Math.min(...ws.map((w) => { const i = findAt(f, w); return i < 0 ? Infinity : i; })));
  if (!Number.isFinite(at) || text.length <= span) return text.slice(0, span) + (text.length > span ? "…" : "");
  const from = Math.max(0, at - 40);
  return `${from > 0 ? "…" : ""}${text.slice(from, from + span).trim()}${from + span < text.length ? "…" : ""}`;
}
