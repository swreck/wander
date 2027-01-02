/**
 * One stretch of Scout's story (Batch 264, plan batch-264-notes.md sections 2.8 and 2.14): its cities and dates, then
 * each day under a thin rule with its small marker ("Saturday, Dec 26 · Hué"), its sentences, its photos, and under the
 * day's telling the fold with the person's own notes of that day, word for word. Under the stretch, small: what Scout
 * told it from. The look is the sample's (trip-data/story-sample/template-3.html): one reading column, one photo the
 * column's width, two side by side, three or four in a two-column grid, no captions.
 *
 * Length is each sentence's level: a sentence over the stop is only hidden, so nothing is rebuilt and the words being
 * read stay where they are; one that appears fades in on a warm tint that fades after it. At "A line a day" and "Short"
 * the stretch reads its short telling, with the same photos as the story's day (photos are not part of the length); a
 * stretch with no short telling reads its story at "The story" there, never an empty page.
 * Batch 267: the page reads the long story at every sentence (len 5); another length is a version of its own
 * (VersionView), drawn with the same Para and Tiles.
 */
import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import { daysOf, tellingOf, dayNotesWords, photoMap, shows, type Stretch, type Sent, type StoryPhoto, type PhotoMode, type Voice, type StoryNote } from "../../lib/tripSummaries";

const TINT = "rgba(214, 170, 92, 0.32)";
const CLEAR = "rgba(214, 170, 92, 0)";

/** One sentence. Hidden, it stays in the page; shown again, it fades in on its tint. `fixed`: read at a set level
 *  (a stretch with no short telling, at the two short stops), so a change of stop never moves it */
const Sentence = memo(function Sentence({ s, show, motion, fixed }: { s: Sent; show: boolean; motion: boolean; fixed?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef(show);
  useLayoutEffect(() => {
    const el = ref.current;
    if (show && !was.current && motion && el?.animate) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: "ease-out" });
      el.animate([{ backgroundColor: TINT }, { backgroundColor: CLEAR }], { duration: 1500, easing: "ease-out" });
    }
    was.current = show;
  }, [show, motion]);
  return <span ref={ref} className="story-s" data-lv={s.lv} data-bg={s.bg ? "1" : undefined} data-fixed={fixed ? "1" : undefined} hidden={!show}>{s.t} </span>;
});

export function Para({ sents, len, bg, motion, fixed }: { sents: Sent[]; len: number; bg: boolean; motion: boolean; fixed?: boolean }) {
  const on = sents.map((s) => shows(s, len, bg));
  return (
    <p className="story-para" hidden={!on.some(Boolean)}>
      {sents.map((s, i) => <Sentence key={i} s={s} show={on[i]} motion={motion} fixed={fixed} />)}
    </p>
  );
}

const wide = (p: StoryPhoto) => (p.width || 4) >= (p.height || 3);
const own = (p: StoryPhoto) => `${p.width || 4} / ${p.height || 3}`;
/** A photo block in the chosen photo mode, four to a group of tiles; photos that arrive fade in */
export function Tiles({ ids, photos, onOpen, motion }: { ids: string[]; photos: Map<string, StoryPhoto>; onOpen: (id: string) => void; motion: boolean }) {
  const list = ids.map((id) => photos.get(id)).filter((p): p is StoryPhoto => !!p);
  const ref = useRef<HTMLDivElement>(null);
  const was = useRef(list.length);
  useLayoutEffect(() => {
    if (motion && list.length > was.current) ref.current?.querySelectorAll(".story-ph").forEach((g) => g.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: "ease-out" }));
    was.current = list.length;
  }, [list.length, motion]);
  const groups: StoryPhoto[][] = [];
  for (let i = 0; i < list.length; i += 4) groups.push(list.slice(i, i + 4));
  return (
    <div ref={ref} data-story-photos={list.length} hidden={!list.length}>
      {groups.map((g, gi) => {
        const n = g.length;
        const pair = g.every(wide) ? "4 / 3" : n === 2 ? "4 / 5" : "1 / 1";
        return (
          <div key={gi} className={`story-ph n${n}`}>
            {g.map((p, i) => {
              const big = n === 1 || (n === 3 && i === 0);
              const shape = n === 1 ? own(p) : n === 3 && i === 0 ? (wide(p) ? own(p) : "3 / 2") : pair;
              return (
                <button key={p.id} type="button" className="story-tile" data-story-photo={p.id} style={{ aspectRatio: shape }} aria-label="Photo, opens larger" onClick={() => onOpen(p.id)}>
                  <img src={big ? p.url : p.thumbUrl} alt="" width={p.width || undefined} height={p.height || undefined} decoding="async" loading="lazy" />
                </button>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** Under a day's telling: the person's own notes of that day, word for word, with the time each was written */
function NotesFold({ notes }: { notes: StoryNote[] }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="-mt-2 mb-1">
      <button type="button" data-story-notes-toggle aria-expanded={open} onClick={() => setOpen((o) => !o)} className="min-h-[44px] text-left text-[14px] text-[#6b5d4a]">
        {dayNotesWords(notes.length)}
      </button>
      {open && (
        <div data-story-notes className="mt-1 mb-3 pl-3 border-l-2 border-[#e0d8cc] space-y-3">
          {notes.map((n) => (
            <div key={n.id}>
              <p className="text-[12px] text-[#6b5d4a]">{n.written}</p>
              <p className="text-[15px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere] text-[#3a3128]">{n.words}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function StretchView({ s, len, bg, photos: mode, voice, motion, onOpen }: {
  s: Stretch; /** the stop being read, 1 to 5 */ len: number; bg: boolean; photos: PhotoMode; voice: Voice; motion: boolean; onOpen: (id: string) => void;
}) {
  const tel = tellingOf(s, voice);
  const days = useMemo(() => daysOf(tel.blocks, tel.short, s.photosAll), [tel.blocks, tel.short, s.photosAll]);
  const pm = useMemo(() => photoMap(s), [s]);
  // (the short telling at stops 1 and 2; a stretch with none reads its story at "The story" there)
  const shortView = len <= 2 && !!tel.short;
  const storyLen = len <= 2 ? 3 : len;
  const fixed = len <= 2 && !tel.short;
  return (
    <section data-stretch={s.key} data-voice={tel.lively ? "lively" : "plain"} className="mt-10 first:mt-7">
      <h2 className="text-[24px] font-light leading-tight text-[#3a3128]">{s.heading || s.dates}</h2>
      {s.heading ? <p className="text-[15px] mt-1.5 text-[#6b5d4a]">{s.dates}</p> : null}
      {days.map((d) => (
        <section key={`${shortView ? "s" : "t"}:${d.date}`} className="story-day" data-day={d.date}>
          <p className="story-marker">{d.heading}</p>
          {shortView && d.short.length > 0 && <Para sents={d.short} len={len} bg motion={motion} />}
          {d.items.map((it, i) => (it.k === "p"
            ? (shortView ? null : <Para key={i} sents={it.sents} len={storyLen} bg={bg} motion={motion} fixed={fixed} />)
            : <Tiles key={i} ids={it[mode]} photos={pm} onOpen={onOpen} motion={motion} />))}
          {s.notes[d.date]?.length ? <NotesFold notes={s.notes[d.date]} /> : null}
        </section>
      ))}
    </section>
  );
}
