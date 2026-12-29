/**
 * Where a summary's photos sit (Batch 259, plan section 3.4 "Photos into a day"). Deterministic: no picture is ever
 * sent to a model (a new kind of personal data to send is Ken's to approve, and the photos' own clocks are enough).
 *
 * In a day: every photo of the day that is the person's own, once. A photo with a clock time inside a paragraph's
 * from-to goes right after that paragraph. A timed photo in no paragraph's window goes after the last paragraph whose
 * `from` is at or before it, or before the first paragraph when it is earlier than all of them. Paragraphs without a
 * window attract nothing (a day where none has one: every photo at the day's end). Photos with no clock time go at the
 * day's end. Each place keeps the photos in the order of their clocks.
 *
 * In themes or a free form: the photos of the days its notes come from, each photo once in the whole summary, given to
 * the section that cites the note nearest it in time; the photos of days no section cites close the summary under
 * "More photos from these days".
 */

export type PlacePhoto = { id: string; dayDate: string; takenAt: string | null };
export type Window = { from: string | null; to: string | null };
export type DayPlacement = { before: string[]; after: string[][]; end: string[] };

/** Minutes into the day from "19:42" or "2026-12-16T19:42"; null when there is no clock */
export function minutesOf(t: string | null | undefined): number | null {
  const m = (t || "").match(/(?:^|T)(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

const byClock = (a: PlacePhoto, b: PlacePhoto) => {
  const x = minutesOf(a.takenAt), y = minutesOf(b.takenAt);
  if (x === null && y === null) return 0;
  if (x === null) return 1;
  if (y === null) return -1;
  return x - y;
};

export function placeDay(paras: Window[], photos: PlacePhoto[]): DayPlacement {
  const out: DayPlacement = { before: [], after: paras.map(() => []), end: [] };
  const sorted = [...photos].sort(byClock);
  const win = paras.map((p) => ({ from: minutesOf(p.from), to: minutesOf(p.to) }));
  const anyFrom = win.some((w) => w.from !== null);
  for (const ph of sorted) {
    const t = minutesOf(ph.takenAt);
    if (t === null || !paras.length) { out.end.push(ph.id); continue; }
    const inside = win.findIndex((w) => w.from !== null && w.to !== null && w.from <= t && t <= w.to);
    if (inside >= 0) { out.after[inside].push(ph.id); continue; }
    let last = -1;
    win.forEach((w, i) => { if (w.from !== null && w.from <= t) last = i; });
    if (last >= 0) out.after[last].push(ph.id);
    else if (anyFrom) out.before.push(ph.id);
    else out.end.push(ph.id);
  }
  return out;
}

/**
 * Themes: `sections` each with the notes it cites; `notes` each note's day and the time it was written on that day's
 * clock ("2026-12-16T21:40"). A photo goes to the section citing a note of its own day nearest its clock (a photo with
 * no clock counts as midday); a photo of a day no section cites goes to `more`.
 */
export function placeSpan(sections: { noteIds: string[] }[], photos: PlacePhoto[], notes: Map<string, { day: string; at: string }>): { per: string[][]; more: string[] } {
  const per = sections.map(() => [] as string[]);
  const more: string[] = [];
  for (const ph of [...photos].sort((a, b) => a.dayDate.localeCompare(b.dayDate) || byClock(a, b))) {
    const t = minutesOf(ph.takenAt) ?? 12 * 60;
    let best = -1, gap = Infinity;
    sections.forEach((s, i) => {
      for (const id of s.noteIds) {
        const n = notes.get(id);
        if (!n || n.day !== ph.dayDate) continue;
        const g = Math.abs((minutesOf(n.at) ?? 12 * 60) - t);
        if (g < gap) { gap = g; best = i; }
      }
    });
    if (best >= 0) per[best].push(ph.id); else more.push(ph.id);
  }
  return { per, more };
}
