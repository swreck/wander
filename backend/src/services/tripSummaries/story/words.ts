/** Dates and names in words for Scout's story (Batch 264). Dates are YYYY-MM-DD, read as calendar days. */
const WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const at = (d: string) => new Date(`${d}T12:00:00Z`);

/** "Sat Dec 26" (the sources' own short form) */
export const shortDay = (d: string) => { const x = at(d); return `${WD[x.getUTCDay()].slice(0, 3)} ${MO[x.getUTCMonth()]} ${x.getUTCDate()}`; };
/** "Saturday, Dec 26" */
export const longDay = (d: string) => { const x = at(d); return `${WD[x.getUTCDay()]}, ${MO[x.getUTCMonth()]} ${x.getUTCDate()}`; };
/** "Saturday Dec 26" */
const plainDay = (d: string) => { const x = at(d); return `${WD[x.getUTCDay()]} ${MO[x.getUTCMonth()]} ${x.getUTCDate()}`; };
/** "Saturday Dec 26 to Tuesday Dec 29"; one day, "Saturday Dec 26" */
export const stretchDates = (from: string, to: string) => (from === to ? plainDay(from) : `${plainDay(from)} to ${plainDay(to)}`);
/** "Dec 26 to 29", "Dec 31 to Jan 1", "Dec 26" (the telling's own lines) */
export function shortDates(from: string, to: string): string {
  const md = (d: string) => { const x = at(d); return `${MO[x.getUTCMonth()]} ${x.getUTCDate()}`; };
  if (from === to) return md(from);
  return `${md(from)} to ${from.slice(0, 7) === to.slice(0, 7) ? Number(to.slice(8)) : md(to)}`;
}
/** "Saturday, Dec 26 · Hué" */
export const dayMarker = (d: string, city: string | null) => (city ? `${longDay(d)} · ${city}` : longDay(d));
/** "Hué", "Hué and Hoi An", "Hanoi, Hué and Hoi An" */
export function joinNames(names: string[]): string {
  const n = names.filter(Boolean);
  if (n.length <= 1) return n[0] || "";
  return `${n.slice(0, -1).join(", ")} and ${n[n.length - 1]}`;
}
/** "9:14 PM" from "21:14" */
export const clockOf = (hhmm: string) => { const [h, m] = hhmm.split(":").map(Number); return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
/** "2026-12-27" from "2026-12-26" */
export const nextDay = (d: string) => { const x = at(d); x.setUTCDate(x.getUTCDate() + 1); return x.toISOString().slice(0, 10); };
/** Every date from `from` to `to`, both in */
export function datesFrom(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = nextDay(d)) out.push(d);
  return out;
}
