/**
 * What the phone is sent of Scout's story (Batch 264, plan sections 2.8 and 2.14 b). Reading never calls a model. A
 * sentence's `from` (its sources) stays on the server. Photos go with their signed links, width and height; a photo
 * deleted since is left out. The person's own notes of each day go with each stretch, word for word, for the fold under
 * its days.
 *
 *   { id, status, toldThrough, tripOver, changed, stretches: [{ key, from, to, heading, dates, state, why, changed,
 *     blocks, short, lively, photosAll, notes, told }], more: { days } | null, none: "nothing" | "no-day" | null,
 *     telling: { from, to } | null }
 *   blocks:   day { date, city, heading, photo: id | null }, para { sents: [{ t, lv, bg }] }, photos { photos }
 *   short:    the same blocks (day and para), sentences of level 1 and 2; null while the stretch has none
 *   lively:   null (never told lively), { state: "writing" }, { state: "done", blocks, short, told }, or
 *             { state: "couldnt", why } (with blocks, short and told when an earlier lively telling stays readable)
 *   photosAll: every photo of the person's on the stretch's days, in time order, with its date (the "Every photo" stop)
 *   told:     { notes, photosIn, photosAll, tour, tourName, sheet, background } (background: a background sentence kept)
 */
import { storySourcesFor } from "../../guide/storySources.js";
import { storyState, statusOf, hasTelling, markOf, type StoryRow } from "./runs.js";
import { sentsAt, photoOrder } from "./sources.js";
import { dayMarker, cameFromOf, joinNames, stretchDates, datesFrom } from "./words.js";
import type { Stretch, StoryBlock, Told } from "./types.js";

type State = Awaited<ReturnType<typeof storyState>>;
type PhonePhoto = { id: string; url: string; thumbUrl: string; width: number | null; height: number | null; takenAt: string | null };
/** A block as the phone reads it */
export type PhoneBlock = { type: "day"; date: string; city: string | null; heading: string; photo: string | null }
  | { type: "para"; sents: { t: string; lv: number; bg: boolean }[] }
  | { type: "photos"; photos: PhonePhoto[] };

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
  const phonePhoto = (p: NonNullable<ReturnType<typeof photo.get>>): PhonePhoto => ({ id: p.id, url: p.url, thumbUrl: p.thumbUrl, width: p.width, height: p.height, takenAt: p.takenAt });
  const cameFrom = cameFromOf(st.sections.flatMap((s) => s.blocks || []));
  const phone = (blocks: StoryBlock[]): PhoneBlock[] => blocks.flatMap((b): PhoneBlock[] => {
    if (b.type === "day") return [{ type: "day", date: b.date, city: b.city, heading: dayMarker(b.date, b.city, cameFrom.get(b.date) ?? null), photo: b.photo && photo.has(b.photo) ? b.photo : null }];
    if (b.type === "para") {
      const sents = (Array.isArray(b.sents) ? b.sents : []).map((s) => ({ t: s.t, lv: s.lv, bg: s.bg === true }));
      return sents.length ? [{ type: "para", sents }] : [];
    }
    const photos = b.ids.map((id) => photo.get(id)).filter((p): p is NonNullable<typeof p> => !!p).map(phonePhoto);
    return photos.length ? [{ type: "photos" as const, photos }] : [];
  });
  const toldOf = (t: Told | null) => (t ? { notes: t.notes, photosIn: t.photosIn, photosAll: t.photosAll, tour: t.tour, tourName: t.tour ? sources.tour : null, sheet: t.sheet, background: Number(t.background) > 0 } : null);
  const stretches = st.sections.filter((s) => s.state === "writing" || s.state === "couldnt" || hasTelling(s)).map((s) => {
    const days = datesFrom(s.from, s.to);
    const notes: Record<string, { id: string; words: string; written: string; at: string }[]> = {};
    for (const n of st.m.notes) if (days.includes(n.day) && n.source !== "scout-answer") (notes[n.day] ||= []).push({ id: n.id, words: n.words, written: n.written, at: n.at });
    for (const d of Object.keys(notes)) notes[d].sort((a, b) => a.at.localeCompare(b.at));
    const l = s.lively;
    // (told lively again and failed: the earlier lively telling stays readable, marked as one Scout couldn't tell)
    const readable = (x: typeof l) => (x && hasTelling(x) ? { blocks: phone(x.blocks), short: x.short ? phone(x.short) : null, told: toldOf(x.told) } : {});
    const lively = !l ? null : l.state === "writing" ? { state: "writing" as const }
      : l.state === "done" && hasTelling(l) ? { state: "done" as const, ...readable(l) }
      : l.state === "couldnt" ? { state: "couldnt" as const, why: l.why || "check", ...readable(l) } : null;
    const photosAll = photoOrder(st.m.photos.filter((p) => days.includes(p.dayDate))).map((p) => ({ ...phonePhoto(p), date: p.dayDate }));
    return {
      key: s.key, from: s.from, to: s.to, heading: joinNames(s.cities), dates: stretchDates(s.from, s.to), state: s.state, ...(s.why ? { why: s.why } : {}),
      changed: h.changedOf(s), blocks: phone(s.blocks), short: s.short ? phone(s.short) : null, lively, photosAll, notes, told: toldOf(s.told),
    };
  });
  return { id: story.id, status: h.status, toldThrough: h.toldThrough, tripOver: h.tripOver, changed: h.changed, stretches, more: h.more, none: h.none, telling: h.telling };
}

/** The told words of one stretch, for Scout to tell back or answer from (plan 2.14 f: the story at "The story", plain,
 *  background in): the one holding `day`, or the last told */
export async function storyWords(story: StoryRow, day: string | null) {
  const st = await storyState(story.tripId, story.travelerId);
  const told = st.sections.filter(hasTelling);
  const s = (day ? told.find((x) => x.from <= day && day <= x.to) : null) || told[told.length - 1] || null;
  if (!s) return null;
  const words: string[] = [];
  const cameFrom = cameFromOf(st.sections.flatMap((x) => x.blocks || []));
  for (const b of s.blocks) {
    if (b.type === "day") words.push(dayMarker(b.date, b.city, cameFrom.get(b.date) ?? null));
    else if (b.type === "para") { const t = sentsAt(b, 3).map((x) => x.t).join(" "); if (t) words.push(t); }
  }
  return { from: s.from, to: s.to, heading: joinNames(s.cities), dates: stretchDates(s.from, s.to), words: words.join("\n\n"), askedDayTold: !day || (s.from <= day && day <= s.to) };
}
