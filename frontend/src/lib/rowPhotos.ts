// Which photo each row of a day shows (Dec 2 2026, Ken: "If I'm checking out a hotel, I want a small photo there so I can
// find out what it looks like... The same is true of any of the events in the itinerary."). A check-in or check-out row
// ("first") shows its place's photo 0, the best one for recognising the building. Other rows of the same place that day
// take the next photos in the day's order (1, 2, ... when a first row has the place, else 0, 1, ...), wrapping at the
// count, so two rows of one place do not show the same picture. Rows with no place, or no photos, get no entry.
export type RowPhotoInput = { key: string; place: string | null; first: boolean; count: number };

export function rowPhotoOrder(rows: RowPhotoInput[]): Record<string, number> {
  const out: Record<string, number> = {};
  const hasFirst = new Set<string>();
  for (const r of rows) if (r.place && r.count > 0 && r.first) hasFirst.add(r.place);
  const next: Record<string, number> = {};
  for (const r of rows) {
    if (!r.place || r.count <= 0) continue;
    if (r.first) {
      out[r.key] = 0;
      continue;
    }
    const n = next[r.place] ?? (hasFirst.has(r.place) ? 1 : 0);
    out[r.key] = n % r.count;
    next[r.place] = n + 1;
  }
  return out;
}
