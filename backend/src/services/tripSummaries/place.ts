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
 * In themes or a free form: each photo once in the whole summary, after a paragraph of its own day (placeSpan); the
 * photos of days no paragraph cites close the summary under "More photos from these days".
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
 * A writing that is not by days (themes, a description, a change): `sections` each with its paragraphs and the notes
 * each cites; `dayOf` each note's day. A photo goes after the last paragraph, in the first section, whose cited notes
 * are all of the photo's own day; when no paragraph is wholly of that day, the same with a paragraph that cites a note
 * of it. A photo whose day no paragraph cites goes to `more`. Never under words of another day only (fix O, Dec 30
 * 2026: in themes the Dec 17 temple photos sat under a Dec 21 paragraph). Each place keeps its photos by day and clock.
 */
export function placeSpan(sections: { paras: { noteIds: string[] }[] }[], photos: PlacePhoto[], dayOf: Map<string, string>): { after: string[][][]; more: string[] } {
  const after = sections.map((s) => s.paras.map(() => [] as string[]));
  const more: string[] = [];
  const target = (day: string, wholly: boolean): [number, number] | null => {
    for (let i = 0; i < sections.length; i++) {
      let last = -1;
      sections[i].paras.forEach((p, k) => {
        const days = p.noteIds.map((id) => dayOf.get(id)).filter((d): d is string => !!d);
        if (days.length && (wholly ? days.every((d) => d === day) : days.includes(day))) last = k;
      });
      if (last >= 0) return [i, last];
    }
    return null;
  };
  for (const ph of [...photos].sort((a, b) => a.dayDate.localeCompare(b.dayDate) || byClock(a, b))) {
    const at = target(ph.dayDate, true) || target(ph.dayDate, false);
    if (at) after[at[0]][at[1]].push(ph.id); else more.push(ph.id);
  }
  return { after, more };
}
