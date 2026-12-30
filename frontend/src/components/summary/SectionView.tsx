/**
 * One part of a summary (Batch 259, plan 3.6 C): a day, or a theme. The heading, the plan as a quiet line (a day), the
 * words (his in the page's ink, Scout's joining words in a gray that still reads), the photos where their clocks put
 * them, and the notes it was written from, word for word, in place. "Edit" opens the words in a box in place.
 * Nothing here looks like a form or a table: a reading column, as Apple Journal and a Polarsteps trip read.
 *
 * Batch 260 (plan batch-260-notes.md, sections 3.2 and 3.4): read at any length. Every sentence is its own span, cut
 * from the runs at the server's offsets; at a shorter length a sentence is only hidden (display: none), so nothing is
 * rebuilt and the words he was reading stay where they are. One that appears fades in with a warm tint that fades after
 * it, so the eye sees what just arrived; one that leaves is gone at once. Under Whole the heading is a button that opens
 * that one part whole in place. At the far end (250 and up) the notes it was written from stand in its place, word for
 * word, by the clock, a day's notes left out of the writing among them and marked at their time. Every hook sits above
 * every early return.
 */
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { TripPhoto } from "../../lib/tripPhotos";
import { W, photoLayout, aloneRatio, sectionText, dayNotesWords, themeNotesWords, type Section, type SummaryNote, type LeftOut, type Run } from "../../lib/tripSummaries";
import { atLength, sentencesOf, withSents, leadCuts, liftHead, farList, EVERY_WORD } from "../../lib/summaryLength";

export const INK = "#3a3128", QUIET = "#6b5d4a";
/** Scout's joining words: a warm gray, 4.9 to 1 on the page's ground (measured in summary-259-phone.test.ts) */
export const SCOUT_GRAY = "#776b61";
/** A sentence that just arrived: it fades in over 280 ms on a warm tint that fades over 900 ms */
const ARRIVE: Keyframe[] = [
  { opacity: 0, backgroundColor: "rgba(243, 231, 201, 1)", offset: 0 },
  { opacity: 1, offset: 280 / 900 },
  { opacity: 1, backgroundColor: "rgba(243, 231, 201, 0)", offset: 1 },
];

function Photos({ ids, byId, onOpen }: { ids: string[]; byId: Map<string, TripPhoto>; onOpen: (id: string) => void }) {
  const list = ids.map((id) => byId.get(id)).filter((p): p is TripPhoto => !!p);
  if (!list.length) return null;
  const lay = photoLayout(list.length);
  // (a photo shown at the full width is drawn from the full picture; a small square from its thumbnail)
  const tile = (p: TripPhoto, i: number, cls: string, style?: React.CSSProperties, more?: number, wide?: boolean) => (
    <button key={p.id} type="button" data-summary-photo={p.id} onClick={() => onOpen(p.id)} aria-label={more ? `Photo ${i + 1} and ${more} more` : `Photo ${i + 1} of ${list.length}`}
      className={`relative block w-full overflow-hidden bg-[#e9e2d7] ${cls}`} style={style}>
      <img src={wide ? p.url : p.thumbUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      {more ? <span className="absolute inset-0 bg-black/40 flex items-center justify-center text-white text-[22px] font-medium">+{more}</span> : null}
    </button>
  );
  if (lay.kind === "one") return <div data-summary-photos="1" className="my-4">{tile(list[0], 0, "rounded-xl", { aspectRatio: `${aloneRatio(list[0].width, list[0].height)}` }, undefined, true)}</div>;
  if (lay.kind === "two") return <div data-summary-photos="2" className="my-4 grid grid-cols-2 gap-[3px] rounded-xl overflow-hidden">{list.map((p, i) => tile(p, i, "aspect-square"))}</div>;
  const row = list.slice(1, 1 + lay.row);
  return (
    <div data-summary-photos={String(list.length)} className="my-4 rounded-xl overflow-hidden flex flex-col gap-[3px]">
      {tile(list[0], 0, "", { aspectRatio: "3 / 2" }, undefined, true)}
      <div className={`grid gap-[3px] ${lay.row === 2 ? "grid-cols-2" : "grid-cols-3"}`}>
        {row.map((p, i) => tile(p, i + 1, "aspect-square", undefined, lay.more && i === row.length - 1 ? lay.more : undefined))}
      </div>
    </div>
  );
}

/** Under 50, a line a day: the day's one photo as a 72 pt square beside its sentence, as a row in Mail or Journal */
function Thumb({ p, onOpen }: { p: TripPhoto; onOpen: (id: string) => void }) {
  return (
    <div data-summary-photos="1" data-summary-photo-look="thumb" className="shrink-0 mt-[5px]">
      <button type="button" data-summary-photo={p.id} data-summary-thumb onClick={() => onOpen(p.id)} aria-label="Photo 1 of 1"
        className="relative block w-[72px] h-[72px] overflow-hidden rounded-[10px] bg-[#e9e2d7]">
        <img src={p.thumbUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
      </button>
    </div>
  );
}

/** From 50 to 199: the length's photos in one row under the words (one photo: the full width, 140 pt tall) */
function Strip({ list, onOpen }: { list: TripPhoto[]; onOpen: (id: string) => void }) {
  if (!list.length) return null;
  const one = list.length === 1;
  return (
    <div data-summary-photos={String(list.length)} data-summary-photo-look="strip" className={`mt-3 grid gap-[4px] rounded-xl overflow-hidden ${one ? "h-[140px]" : "h-[104px]"}`}
      style={{ gridTemplateColumns: `repeat(${list.length}, minmax(0, 1fr))` }}>
      {list.map((p, i) => (
        <button key={p.id} type="button" data-summary-photo={p.id} onClick={() => onOpen(p.id)} aria-label={`Photo ${i + 1} of ${list.length}`}
          className="relative block w-full h-full overflow-hidden bg-[#e9e2d7]">
          <img src={one ? p.url : p.thumbUrl} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />
        </button>
      ))}
    </div>
  );
}

/** The runs cut at the sentences' offsets: each sentence's pieces, his colour kept (a run may be split across two) */
function piecesOf(runs: Run[], starts: number[]): Run[][] {
  const out: Run[][] = starts.map(() => []);
  let pos = 0;
  for (const r of runs) {
    let a = 0;
    while (a < r.t.length) {
      const at = pos + a;
      let si = 0;
      while (si + 1 < starts.length && starts[si + 1] <= at) si++;
      const b = Math.min(r.t.length, si + 1 < starts.length ? starts[si + 1] - pos : r.t.length);
      out[si]?.push({ t: r.t.slice(a, b), his: r.his });
      a = b;
    }
    pos += r.t.length;
  }
  return out;
}

/** One sentence. Hidden, it stays in the page; shown again, it fades in on its tint. The last one showing in its
 *  paragraph drops its trailing space and line breaks, so a shorter paragraph ends where its words end. With the
 *  sentence before it hidden, Scout's joining words at its head (`lead` characters, summaryLength leadCuts) are not
 *  shown and its first letter is a capital, as Send and Scout's read give it. */
const Sentence = memo(function Sentence({ id, show, pieces, motion, last, lead }: { id: string; show: boolean; pieces: Run[]; motion: boolean; last: boolean; lead: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef(show);
  useLayoutEffect(() => {
    if (show && !was.current && motion) ref.current?.animate?.(ARRIVE, { duration: 900, easing: "ease-out" });
    was.current = show;
  }, [show, motion]);
  const ps = useMemo(() => {
    if (!last && !lead) return pieces;
    const out = pieces.map((p) => ({ ...p }));
    if (lead) {
      let left = lead;
      for (const p of out) { if (!left) break; const k = Math.min(left, p.t.length); p.t = p.t.slice(k); left -= k; }
      const head = out.find((p) => p.t);
      if (head) head.t = liftHead(head.t);
    }
    if (last) for (let k = out.length - 1; k >= 0; k--) { out[k].t = out[k].t.replace(/\s+$/, ""); if (out[k].t) break; }
    return out;
  }, [pieces, last, lead]);
  return (
    <span ref={ref} data-sent={id} className="wander-sent" style={show ? undefined : { display: "none" }}>
      {ps.map((r, k) => (r.t ? <span key={k} data-his={r.his ? "1" : "0"} style={{ color: r.his ? INK : SCOUT_GRAY }}>{r.t}</span> : null))}
    </span>
  );
});

/** A note word for word under its written time: the far end, and the notes it was written from in place */
function NoteAt({ n, day, big, left }: { n: SummaryNote; day: boolean; big?: boolean; /** left out of the summary (the far end) */ left?: boolean }) {
  const when = (day ? n.written : `${new Date(`${n.day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}, ${n.written}`) + (left ? ` · ${W.leftMark}` : "");
  return (
    <div data-summary-note={n.id}>
      <p className={big ? "text-[13px]" : "text-[12px]"} style={{ color: QUIET }}>{when}</p>
      <p className={`${big ? "text-[17px] leading-[1.6]" : "text-[15px] leading-[1.5]"} whitespace-pre-wrap [overflow-wrap:anywhere]`} style={{ color: INK }}>{n.words}</p>
    </div>
  );
}

export default function SectionView({ s: given, notes, photos, leftOut, onOpenPhoto, onSave, canEdit, v, opened, onToggle, motion }: {
  s: Section; notes: Map<string, SummaryNote>; photos: Map<string, TripPhoto>; leftOut: LeftOut[]; onOpenPhoto: (id: string) => void;
  onSave: (key: string, text: string) => Promise<string | null>; canEdit: boolean;
  /** the control's value, 0 to 300 */ v: number; /** this part opened whole by a tap on its heading */ opened: boolean;
  onToggle: (key: string) => void; /** fades and tints (off when the phone asks for reduced motion) */ motion: boolean;
}) {
  const [planOpen, setPlanOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  // (the words fade in as a day finishes; a day already written shows at once)
  const [shown, setShown] = useState(given.state !== "writing");
  useEffect(() => { if (given.state === "writing") { setShown(false); return; } const t = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(t); }, [given.state]);
  const s = useMemo(() => withSents(given), [given]);
  const far = v >= EVERY_WORD && editing === null;
  const whole = opened || v >= 200;
  const at = whole ? 200 : v;
  // (his sentences, cut once; what shows at this length, worked out by the same function as Send and Scout's read)
  const cut = useMemo(() => {
    const list = sentencesOf(s);
    return s.blocks.map((b, bi) => (b.type === "words" ? piecesOf(b.runs, list.filter((x) => x.b === bi).map((x) => x.start)) : null));
  }, [s]);
  const now = useMemo(() => atLength(s, at), [s, at]);
  const leads = useMemo(() => leadCuts(s, now), [s, now]);
  // (at the far end: a 200 ms cross-fade of its words, these being other words)
  const body = useRef<HTMLDivElement>(null);
  const wasFar = useRef(far);
  useLayoutEffect(() => {
    if (wasFar.current !== far && motion) body.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" });
    wasFar.current = far;
  }, [far, motion]);
  const own = s.noteIds.map((id) => notes.get(id)).filter((n): n is SummaryNote => !!n);
  // (the far end: the notes it was written from and a day's notes left out as only details, by the clock, a left-out
  // one marked at its time; Scout's kept answers are not his words. The same order as Send and Scout's read: farList)
  const farNow = useMemo(() => (far ? farList(s, [...notes.values()], leftOut) : []), [far, s, notes, leftOut]);
  // (Edit opens its box with its top 12 pt under the bar, Save and Cancel under it: the words above it go, so without
  // this the box opened above the screen, the reader's walk, Dec 30)
  const editBox = useRef<HTMLDivElement>(null);
  const isEditing = editing !== null;
  useLayoutEffect(() => {
    if (!isEditing || !editBox.current) return;
    const barEl = document.querySelector("[data-summary-bar]");
    const edge = barEl ? barEl.getBoundingClientRect().bottom : 0;
    const d = editBox.current.getBoundingClientRect().top - (edge + 12);
    if (Math.abs(d) >= 1) window.scrollTo({ top: window.scrollY + d, behavior: "instant" as ScrollBehavior });
  }, [isEditing]);
  const allPhotos = s.blocks.flatMap((b) => (b.type === "photos" ? b.ids : []));
  const edited = s.blocks.some((b) => b.type === "words" && b.edited);
  const hasWords = s.blocks.some((b) => b.type === "words");
  const save = async () => {
    if (editing === null || saving) return;
    setSaving(true); setSaid(null);
    const bad = await onSave(s.key, editing);
    setSaving(false);
    if (bad) setSaid(bad); else setEditing(null);
  };
  const foldable = !far && v < 200 && s.state !== "writing";
  // (the photos follow the length: under 50 a small square beside the sentence, to 199 one row under the words, from
  // 200, or a day opened by its heading, the mosaic; a change of look is a 200 ms fade, the heights set at once so the
  // hold keeps its place)
  const look = far ? "far" : whole ? "mosaic" : v < 50 ? "thumb" : "strip";
  const sec = useRef<HTMLElement>(null);
  const wasLook = useRef(look);
  useLayoutEffect(() => {
    if (wasLook.current !== look && motion && wasLook.current !== "far" && look !== "far")
      sec.current?.querySelectorAll("[data-summary-photos]").forEach((el) => el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: "ease-out" }));
    wasLook.current = look;
  }, [look, motion]);
  const lengthPhotos = look === "thumb" || look === "strip"
    ? s.blocks.flatMap((b, bi) => { const x = now[bi]; return b.type === "photos" && x && "ids" in x ? x.ids : []; }).map((id) => photos.get(id)).filter((p): p is TripPhoto => !!p)
    : [];
  // (the space around the rule between days: 14 pt under 100, 24 to 199, as before from 200)
  const pad = v < 100 ? "pt-[14px] pb-[14px]" : v < 200 ? "pt-6 pb-6" : "pt-7 pb-2";
  const lines = (
    <>
      {s.state === "noNotes" && <p className={`text-[15px] ${look === "thumb" ? "" : "mt-3"}`} style={{ color: QUIET }}>{W.noNotesDay}</p>}
      {s.state === "asWritten" && !far && <p className={`text-[15px] ${look === "thumb" ? "" : "mt-3"}`} style={{ color: QUIET }}>{W.asWritten}</p>}
      {s.state === "writing" && (
        <div aria-hidden className={`${look === "thumb" ? "" : "mt-4"} space-y-2.5 animate-pulse`}>
          <div className="h-[12px] rounded bg-[#ece5da] w-full" /><div className="h-[12px] rounded bg-[#ece5da] w-[86%]" /><div className="h-[12px] rounded bg-[#ece5da] w-[64%]" />
        </div>
      )}
    </>
  );
  const words = (b: Section["blocks"][number], bi: number) => {
    if (b.type !== "words") return null;
    const x = now[bi];
    const on = x && "s" in x ? x.s : [];
    const lastOn = on.lastIndexOf(true);
    return (
      <p key={bi} data-summary-words className={`text-[17px] leading-[1.6] ${look === "thumb" ? "" : "mt-3"} whitespace-pre-wrap [overflow-wrap:anywhere]`} style={lastOn < 0 ? { display: "none" } : undefined}>
        {(cut[bi] || []).map((ps, i) => <Sentence key={i} id={`${s.key}|${bi}|${i}`} show={!!on[i]} pieces={ps} motion={motion} last={i === lastOn} lead={leads[bi]?.[i] || 0} />)}
      </p>
    );
  };
  const anyWords = s.blocks.some((b, bi) => { const x = now[bi]; return b.type === "words" && !!x && "s" in x && x.s.some(Boolean); });
  const anyLine = s.state === "noNotes" || s.state === "writing" || (s.state === "asWritten" && !far);

  return (
    <section ref={sec} data-summary-section={s.key} data-state={s.state} data-opened={opened ? "1" : undefined} className={`${pad} border-t border-[#e8e1d6] first:border-t-0 first:pt-3 scroll-mt-[120px]`}>
      {s.heading
        ? (foldable
          ? (
            <h2 data-summary-heading={s.key} className="text-[20px] leading-snug font-normal">
              <button type="button" data-summary-open={s.key} aria-expanded={opened} onClick={() => onToggle(s.key)}
                className="w-full min-h-[44px] -my-[8.25px] flex items-center justify-between gap-3 text-left" style={{ color: INK }}>
                <span className="min-w-0">{s.heading}</span>
                <span aria-hidden className="shrink-0 w-6 text-center text-[17px] leading-none" style={{ color: QUIET }}>{opened ? "⌃" : "⌄"}</span>
              </button>
            </h2>
          )
          : <h2 data-summary-heading={s.key} className="text-[20px] leading-snug font-normal" style={{ color: INK }}>{s.heading}</h2>)
        : <div data-summary-heading={s.key} aria-hidden />}
      {s.from && <p className="text-[13px] mt-0.5" style={{ color: QUIET }}>{s.from}</p>}
      {s.planned && whole && (
        <p data-summary-planned className={`text-[14px] leading-snug mt-1 ${planOpen ? "" : "line-clamp-2"}`} style={{ color: QUIET }}
          onClick={() => setPlanOpen((o) => !o)}>
          Planned: {s.planned}
        </p>
      )}
      {s.planned && whole && s.planned.length > 90 && !planOpen && (
        <button type="button" onClick={() => setPlanOpen(true)} className="min-h-[32px] text-[13px] underline underline-offset-2" style={{ color: QUIET }}>more</button>
      )}
      {(look !== "thumb" || editing !== null) && lines}

      {editing !== null ? (
        <div ref={editBox} className="mt-3" data-summary-editing>
          <textarea value={editing} onChange={(e) => setEditing(e.target.value)} rows={Math.min(16, Math.max(6, editing.split("\n").length + 2))} aria-label={`The words for ${s.heading || "this part"}`}
            className="w-full rounded-xl bg-white border border-[#e0d8cc] px-3 py-2 text-[17px] leading-[1.6]" style={{ color: INK }} />
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={() => { setEditing(null); setSaid(null); }} className="flex-1 min-h-[44px] rounded-xl border border-[#c8bba8] text-[15px]" style={{ color: INK }}>{W.cancel}</button>
            <button type="button" onClick={save} disabled={saving} data-summary-save className="flex-1 min-h-[44px] rounded-xl bg-[#514636] text-white text-[15px] font-medium disabled:opacity-50">{saving ? "Saving…" : W.save}</button>
          </div>
          {said && <p role="alert" data-summary-edit-said className="text-[14px] leading-snug text-[#8a3a1a] mt-2">{said}</p>}
        </div>
      ) : far ? (
        // (the far end: every word he wrote, in place of the written words)
        <div ref={body} data-summary-far className="mt-3 space-y-4">
          {farNow.map(({ note, left }) => <NoteAt key={note.id} n={note} day={!!s.day} big left={left} />)}
          <Photos ids={allPhotos} byId={photos} onOpen={onOpenPhoto} />
        </div>
      ) : (
        // (one tree at every length below the far end, so a sentence keeps its place and its fade as the photos change:
        // a line a day sets the words and the day's one photo side by side, the photo small at the right; with no
        // photo the words take the full width)
        <div ref={body} className={`${look === "thumb" ? "mt-3 flex items-start gap-3" : ""} transition-opacity duration-700`} style={{ opacity: shown ? 1 : 0 }}>
          <div data-summary-line-words={look === "thumb" ? "" : undefined} className={look === "thumb" ? "flex-1 min-w-0 flex flex-col gap-3" : undefined}
            style={look === "thumb" && !anyWords && !anyLine && lengthPhotos.length ? { display: "none" } : undefined}>
            {look === "thumb" ? lines : null}
            {s.blocks.map((b, bi) => {
              if (b.type === "words") return words(b, bi);
              const x = now[bi];
              return look === "mosaic" ? <Photos key={bi} ids={x && "ids" in x ? x.ids : []} byId={photos} onOpen={onOpenPhoto} /> : null;
            })}
            {look === "strip" ? <Strip list={lengthPhotos} onOpen={onOpenPhoto} /> : null}
            {edited && whole && <p className="text-[13px] mt-1" style={{ color: QUIET }}>{W.edited}</p>}
          </div>
          {look === "thumb" && lengthPhotos[0] ? <Thumb p={lengthPhotos[0]} onOpen={onOpenPhoto} /> : null}
        </div>
      )}

      {/* (how he checks and corrects a day, kept quiet: 13 px in Scout's gray, no underline, one line; fix P. Under
          Whole they wait, so a line a day is a heading, a sentence and a photo) */}
      {editing === null && !far && whole && s.state !== "writing" && (own.length > 0 || (canEdit && hasWords)) && (
        <div className="flex items-center justify-between gap-3 mt-0.5 text-[13px] whitespace-nowrap" style={{ color: SCOUT_GRAY }}>
          {own.length > 0
            ? <button type="button" data-summary-notes-toggle onClick={() => setNotesOpen((o) => !o)} aria-expanded={notesOpen}
                className="min-w-0 min-h-[44px] text-left truncate">
                {s.day ? dayNotesWords(own.length) : themeNotesWords(own.length)}
              </button>
            : <span />}
          {canEdit && hasWords && (
            <button type="button" data-summary-edit onClick={() => { setEditing(sectionText(s)); setNotesOpen(false); }} className="shrink-0 min-h-[44px] px-2 -mr-2">{W.edit}</button>
          )}
        </div>
      )}
      {notesOpen && editing === null && !far && whole && (
        <div data-summary-notes className="mt-1 mb-2 pl-3 border-l-2 border-[#e0d8cc] space-y-3">
          {own.map((n) => <NoteAt key={n.id} n={n} day={!!s.day} />)}
        </div>
      )}
    </section>
  );
}
