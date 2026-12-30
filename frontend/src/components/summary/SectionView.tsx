/**
 * One part of a summary (Batch 259, plan 3.6 C): a day, or a theme. The heading, the plan as a quiet line (a day), the
 * words (his in the page's ink, Scout's joining words in a gray that still reads), the photos where their clocks put
 * them, and the notes it was written from, word for word, in place. "Edit" opens the words in a box in place.
 * Nothing here looks like a form or a table: a reading column, as Apple Journal and a Polarsteps trip read.
 */
import { useEffect, useState } from "react";
import type { TripPhoto } from "../../lib/tripPhotos";
import { W, photoLayout, aloneRatio, sectionText, dayNotesWords, themeNotesWords, type Section, type SummaryNote } from "../../lib/tripSummaries";

export const INK = "#3a3128", QUIET = "#6b5d4a";
/** Scout's joining words: a warm gray, 4.9 to 1 on the page's ground (measured in summary-259-phone.test.ts) */
export const SCOUT_GRAY = "#776b61";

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

export default function SectionView({ s, notes, photos, onOpenPhoto, onSave, canEdit }: {
  s: Section; notes: Map<string, SummaryNote>; photos: Map<string, TripPhoto>; onOpenPhoto: (id: string) => void;
  onSave: (text: string) => Promise<string | null>; canEdit: boolean;
}) {
  const [planOpen, setPlanOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [said, setSaid] = useState<string | null>(null);
  // (the words fade in as a day finishes; a day already written shows at once)
  const [shown, setShown] = useState(s.state !== "writing");
  useEffect(() => { if (s.state === "writing") { setShown(false); return; } const t = requestAnimationFrame(() => setShown(true)); return () => cancelAnimationFrame(t); }, [s.state]);
  const own = s.noteIds.map((id) => notes.get(id)).filter((n): n is SummaryNote => !!n);
  const edited = s.blocks.some((b) => b.type === "words" && b.edited);
  const hasWords = s.blocks.some((b) => b.type === "words");
  const save = async () => {
    if (editing === null || saving) return;
    setSaving(true); setSaid(null);
    const bad = await onSave(editing);
    setSaving(false);
    if (bad) setSaid(bad); else setEditing(null);
  };

  return (
    <section data-summary-section={s.key} data-state={s.state} className="pt-7 pb-2 border-t border-[#e8e1d6] first:border-t-0 first:pt-3 scroll-mt-[64px]">
      {s.heading && <h2 className="text-[20px] leading-snug font-normal" style={{ color: INK }}>{s.heading}</h2>}
      {s.from && <p className="text-[13px] mt-0.5" style={{ color: QUIET }}>{s.from}</p>}
      {s.planned && (
        <p data-summary-planned className={`text-[14px] leading-snug mt-1 ${planOpen ? "" : "line-clamp-2"}`} style={{ color: QUIET }}
          onClick={() => setPlanOpen((o) => !o)}>
          Planned: {s.planned}
        </p>
      )}
      {s.planned && s.planned.length > 90 && !planOpen && (
        <button type="button" onClick={() => setPlanOpen(true)} className="min-h-[32px] text-[13px] underline underline-offset-2" style={{ color: QUIET }}>more</button>
      )}
      {s.state === "noNotes" && <p className="text-[15px] mt-3" style={{ color: QUIET }}>{W.noNotesDay}</p>}
      {s.state === "asWritten" && <p className="text-[15px] mt-3" style={{ color: QUIET }}>{W.asWritten}</p>}
      {s.state === "writing" && (
        <div aria-hidden className="mt-4 space-y-2.5 animate-pulse">
          <div className="h-[12px] rounded bg-[#ece5da] w-full" /><div className="h-[12px] rounded bg-[#ece5da] w-[86%]" /><div className="h-[12px] rounded bg-[#ece5da] w-[64%]" />
        </div>
      )}

      {editing !== null ? (
        <div className="mt-3" data-summary-editing>
          <textarea value={editing} onChange={(e) => setEditing(e.target.value)} rows={Math.min(16, Math.max(6, editing.split("\n").length + 2))} aria-label={`The words for ${s.heading || "this part"}`}
            className="w-full rounded-xl bg-white border border-[#e0d8cc] px-3 py-2 text-[17px] leading-[1.6]" style={{ color: INK }} />
          <div className="flex gap-2 mt-2">
            <button type="button" onClick={() => { setEditing(null); setSaid(null); }} className="flex-1 min-h-[44px] rounded-xl border border-[#c8bba8] text-[15px]" style={{ color: INK }}>{W.cancel}</button>
            <button type="button" onClick={save} disabled={saving} data-summary-save className="flex-1 min-h-[44px] rounded-xl bg-[#514636] text-white text-[15px] font-medium disabled:opacity-50">{saving ? "Saving…" : W.save}</button>
          </div>
          {said && <p role="alert" data-summary-edit-said className="text-[14px] leading-snug text-[#8a3a1a] mt-2">{said}</p>}
        </div>
      ) : (
        <div className="transition-opacity duration-700" style={{ opacity: shown ? 1 : 0 }}>
          {s.blocks.map((b, i) => (b.type === "words"
            ? (
              <p key={i} data-summary-words className="text-[17px] leading-[1.6] mt-3 whitespace-pre-wrap [overflow-wrap:anywhere]">
                {b.runs.map((r, k) => <span key={k} data-his={r.his ? "1" : "0"} style={{ color: r.his ? INK : SCOUT_GRAY }}>{r.t}</span>)}
              </p>
            )
            : <Photos key={i} ids={b.ids} byId={photos} onOpen={onOpenPhoto} />))}
          {edited && <p className="text-[13px] mt-1" style={{ color: QUIET }}>{W.edited}</p>}
        </div>
      )}

      {/* (how he checks and corrects a day, kept quiet: 13 px in Scout's gray, no underline, one line; fix P) */}
      {editing === null && s.state !== "writing" && (own.length > 0 || (canEdit && hasWords)) && (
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
      {notesOpen && editing === null && (
        <div data-summary-notes className="mt-1 mb-2 pl-3 border-l-2 border-[#e0d8cc] space-y-3">
          {own.map((n) => (
            <div key={n.id}>
              <p className="text-[12px]" style={{ color: QUIET }}>{s.day ? n.written : `${new Date(`${n.day}T12:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" })}, ${n.written}`}</p>
              <p className="text-[15px] leading-[1.5] whitespace-pre-wrap [overflow-wrap:anywhere]" style={{ color: INK }}>{n.words}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
