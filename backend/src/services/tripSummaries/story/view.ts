/**
 * What the phone is sent of Scout's story (Batch 264, plan section 2.8). Reading never calls a model. A paragraph's
 * `from` (its sources) stays on the server. Photos go with their signed links, width and height; a photo deleted since
 * is left out. The person's own notes of each day go with each stretch, word for word, for the fold under its days.
 *
 *   { id, status, toldThrough, tripOver, changed, stretches: [{ key, from, to, heading, dates, state, why, changed,
 *     blocks, notes, told }], more: { days } | null, none: "nothing" | "no-day" | null, telling: { from, to } | null }
 */
import { storySourcesFor } from "../../guide/storySources.js";
import { storyState, statusOf, hasTelling, markOf, type StoryRow } from "./runs.js";
import { dayMarker, joinNames, stretchDates, datesFrom } from "./words.js";
import type { Stretch } from "./types.js";

type State = Awaited<ReturnType<typeof storyState>>;
/** A block as the phone reads it */
export type PhoneBlock = { type: "day"; date: string; city: string | null; heading: string } | { type: "para"; text: string }
  | { type: "photos"; photos: { id: string; url: string; thumbUrl: string; width: number | null; height: number | null; takenAt: string | null }[] };

/** The top of the view, shared by the page and the Notes row */
function head(st: State) {
  const status = st.latest ? statusOf(st.latest) : "none";
  const writing = st.sections.filter((s) => s.state === "writing");
  const told = st.sections.filter(hasTelling);
  const changedOf = (s: Stretch) => s.state === "done" && hasTelling(s) && markOf(st.m, datesFrom(s.from, s.to)) !== s.mark;
  const anyToday = st.m.days.some((d) => !st.finished.includes(d) && (st.m.notes.some((n) => n.day === d && n.source !== "scout-answer") || st.m.photos.some((p) => p.dayDate === d)));
  const none = told.length || writing.length || st.next.length ? null : st.finished.length && !anyToday ? "nothing" as const : "no-day" as const;
  return {
    status,
    toldThrough: told.length ? told.map((s) => s.to).sort().pop()! : null,
    tripOver: st.over,
    changed: st.sections.some(changedOf),
    more: st.next.length && (status === "done" || status === "none") ? { days: st.moreDays } : null,
    none,
    telling: writing.length && (status === "writing" || status === "stopped") ? { from: writing[0].from, to: writing[writing.length - 1].to } : null,
    changedOf,
  };
}

/** The Notes row's view: the person's one story, or none */
export async function storyRowOf(tripId: string, me: string) {
  const st = await storyState(tripId, me);
  const h = head(st);
  return { story: st.story ? { id: st.story.id, status: h.status, toldThrough: h.toldThrough, changed: h.changed, more: h.more, telling: h.telling } : null, none: h.none, tripOver: h.tripOver };
}

/** One story as the page reads it */
export async function storyView(story: StoryRow) {
  const st = await storyState(story.tripId, story.travelerId);
  const h = head(st);
  const sources = await storySourcesFor(story.tripId, st.m.person);
  const photo = new Map(st.m.photos.map((p) => [p.id, p]));
  const stretches = st.sections.filter((s) => s.state === "writing" || s.state === "couldnt" || hasTelling(s)).map((s) => {
    const days = datesFrom(s.from, s.to);
    const blocks = s.blocks.flatMap((b): PhoneBlock[] => {
      if (b.type === "day") return [{ type: "day", date: b.date, city: b.city, heading: dayMarker(b.date, b.city) }];
      if (b.type === "para") return [{ type: "para", text: b.text }];
      const photos = b.ids.map((id) => photo.get(id)).filter((p): p is NonNullable<typeof p> => !!p)
        .map((p) => ({ id: p.id, url: p.url, thumbUrl: p.thumbUrl, width: p.width, height: p.height, takenAt: p.takenAt }));
      return photos.length ? [{ type: "photos" as const, photos }] : [];
    });
    const notes: Record<string, { id: string; words: string; written: string; at: string }[]> = {};
    for (const n of st.m.notes) if (days.includes(n.day) && n.source !== "scout-answer") (notes[n.day] ||= []).push({ id: n.id, words: n.words, written: n.written, at: n.at });
    for (const d of Object.keys(notes)) notes[d].sort((a, b) => a.at.localeCompare(b.at));
    return {
      key: s.key, from: s.from, to: s.to, heading: joinNames(s.cities), dates: stretchDates(s.from, s.to), state: s.state, ...(s.why ? { why: s.why } : {}),
      changed: h.changedOf(s), blocks, notes,
      told: s.told ? { notes: s.told.notes, photosIn: s.told.photosIn, photosAll: s.told.photosAll, tour: s.told.tour, tourName: s.told.tour ? sources.tour : null, sheet: s.told.sheet, background: s.told.background === true } : null,
    };
  });
  return { id: story.id, status: h.status, toldThrough: h.toldThrough, tripOver: h.tripOver, changed: h.changed, stretches, more: h.more, none: h.none, telling: h.telling };
}

/** The told words of one stretch, for Scout to tell back or answer from: the one holding `day`, or the last told */
export async function storyWords(story: StoryRow, day: string | null) {
  const st = await storyState(story.tripId, story.travelerId);
  const told = st.sections.filter(hasTelling);
  const s = (day ? told.find((x) => x.from <= day && day <= x.to) : null) || told[told.length - 1] || null;
  if (!s) return null;
  const words: string[] = [];
  for (const b of s.blocks) {
    if (b.type === "day") words.push(dayMarker(b.date, b.city));
    else if (b.type === "para") words.push(b.text);
  }
  return { from: s.from, to: s.to, heading: joinNames(s.cities), dates: stretchDates(s.from, s.to), words: words.join("\n\n"), askedDayTold: !day || (s.from <= day && day <= s.to) };
}
