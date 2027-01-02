/**
 * The two sheets of the versions of Scout's story (Batch 267, plan trip-data/december-plan/batch-267-notes.md, 2c and
 * 2e), in the app's own sheet (PhoneHolds' pattern: a dimmed screen behind, the sheet from the bottom, Close, the
 * phone's Back closes it, the page behind held still). ONE component file, new; nothing page-wide about the keyboard,
 * the viewport or scrolling changes here beyond the sheet's own scroll lock.
 *   NewVersionSheet   "A new version": How long (one slider, log scale, a live readout), Voice, the background switch
 *                     when the long story holds background, and "Tell it".
 *   VersionsSheet     "Versions of your story": each version in two lines, newest first, the long story last, the one
 *                     on screen with a check mark; a tap opens it; one that failed asks again; "Tell a new version".
 * The controls are the story's own (index.css .story-range, .story-seg, .story-switchrow, .story-sw, .story-sheet-go).
 */
import { useEffect, useState, type ReactNode } from "react";
import useBackToClose from "../../hooks/useBackToClose";
import { lockScroll } from "../../lib/scrollLock";
import { W, SLIDER_MAX, wordsAt, placeOf, startWords, readoutLine, rowLines, type VersionAsk, type Versions, type VersionRow, type LongRow, type Voice } from "../../lib/tripSummaries";

const INK = "#3a3128", QUIET = "#6b5d4a";

function Sheet({ title, attr, onClose, children }: { title: string; attr: string; onClose: () => void; children: ReactNode }) {
  useBackToClose(true, onClose);
  useEffect(() => lockScroll(), []);
  return (
    <div className="fixed inset-0 z-[96]" {...{ [attr]: "" }}>
      <button type="button" aria-label={W.close} onClick={onClose} className="absolute inset-0 bg-black/30 touch-none" />
      <div role="dialog" aria-label={title} className="absolute inset-x-0 bottom-0 max-h-[86vh] overflow-y-auto overscroll-contain rounded-t-2xl bg-[#faf8f5] px-4 pt-2"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <div aria-hidden className="mx-auto mb-2 h-[5px] w-[38px] rounded-full bg-[#d6ccbd]" />
        <div className="max-w-xl mx-auto">
          <div className="flex items-center justify-between min-h-[44px]">
            <h2 className="text-[17px] font-medium" style={{ color: INK }}>{title}</h2>
            <button type="button" onClick={onClose} className="min-h-[44px] px-2 -mr-2 text-[15px]" style={{ color: "#514636" }}>{W.close}</button>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}

/** "A new version": the asks, then "Tell it" */
export function NewVersionSheet({ longWords, range, bgOffered, busy, said, onTell, onClose }: {
  longWords: number; range: { min: number; max: number }; /** the long story holds background sentences */ bgOffered: boolean;
  busy: boolean; /** a line after "Tell it" didn't go through */ said: string | null; onTell: (a: VersionAsk) => void; onClose: () => void;
}) {
  const [words, setWords] = useState(() => startWords(longWords, range));
  const [pos, setPos] = useState(() => placeOf(startWords(longWords, range), range));
  const [voice, setVoice] = useState<Voice>("plain");
  const [bg, setBg] = useState(true);
  const readout = readoutLine(words);
  return (
    <Sheet title={W.newTitle} attr="data-new-sheet" onClose={onClose}>
      <div className="flex flex-col gap-5 pt-1 pb-1">
        <div>
          <h3 data-new-how className="text-[13px] font-medium tracking-[0.02em]" style={{ color: QUIET }}>{W.howLong}</h3>
          <input type="range" className="story-range mt-1" data-new-len min={0} max={SLIDER_MAX} step={1} value={pos} aria-label={W.howLong} aria-valuetext={readout}
            style={{ ["--pct" as string]: `${(pos / SLIDER_MAX) * 100}%` } as React.CSSProperties}
            onChange={(e) => { const p = Number(e.target.value); setPos(p); setWords(wordsAt(p, range)); }} />
          <div className="flex justify-between text-[13px] -mt-1" style={{ color: QUIET }}>
            <span data-new-end="left">{W.fewLines}</span><span data-new-end="right">{W.longEnd}</span>
          </div>
          <p data-new-readout role="status" aria-live="polite" className="mt-2 text-[16px] font-medium" style={{ color: INK }}>{readout}</p>
        </div>
        <div className="story-opt">
          <h3 data-new-voice-h className="text-[13px] font-medium tracking-[0.02em] mb-[7px]" style={{ color: QUIET }}>{W.voice}</h3>
          <div className="story-seg" role="group" aria-label={W.voice}>
            {(["plain", "lively"] as const).map((v) => (
              <button key={v} type="button" data-new-voice={v} aria-pressed={voice === v} onClick={() => setVoice(v)}>{v === "plain" ? W.plain : W.lively}</button>
            ))}
          </div>
        </div>
        {bgOffered && (
          <div className="story-switchrow">
            <div className="t" id="new-bg-t" data-new-bg-t>{W.backgroundSwitch}</div>
            <button type="button" className="story-sw" data-new-bg role="switch" aria-checked={bg} aria-labelledby="new-bg-t" onClick={() => setBg((b) => !b)} />
          </div>
        )}
        <div>
          <button type="button" className="story-sheet-go disabled:opacity-50" data-new-go disabled={busy} onClick={() => onTell({ words, voice, background: bgOffered ? bg : false })}>{W.tellIt}</button>
          <p data-new-under className="mt-2 text-[14px] leading-snug text-center" style={{ color: QUIET }}>{W.tellItUnder}</p>
          {said && <p role="alert" className="mt-2 text-[14px] leading-snug text-[#8a3a1a]">{said}</p>}
        </div>
      </div>
    </Sheet>
  );
}

/** "Versions of your story": two lines a row, the one on screen checked */
export function VersionsSheet({ list, openId, onOpen, onRetry, onNew, canNew, said, onClose }: {
  list: Versions; openId: string; onOpen: (r: VersionRow | LongRow) => void; onRetry: (r: VersionRow) => void; onNew: () => void; canNew: boolean;
  /** a line after "Try again" didn't go through */ said: string | null; onClose: () => void;
}) {
  return (
    <Sheet title={W.listTitle} attr="data-versions-sheet" onClose={onClose}>
      <div>
        {list.rows.map((r) => {
          const [l1, l2] = rowLines(r, list.zone);
          const open = r.id === openId;
          // (one that failed: the same asks, a new version; any other row opens)
          const tap = () => (r.kind === "version" && r.state === "couldnt" ? onRetry(r) : onOpen(r));
          return (
            <button key={r.id} type="button" data-version-row={r.id} aria-current={open ? "true" : undefined} onClick={tap}
              className="w-full min-h-[56px] py-2.5 flex items-center justify-between gap-3 text-left border-t border-[#e8e1d6]">
              <span className="min-w-0">
                <span className="block text-[16px] leading-snug" style={{ color: INK }}>{l1}</span>
                {l2 && <span className="block mt-0.5 text-[13px] leading-snug" style={{ color: QUIET }}>{l2}</span>}
              </span>
              {open && (
                <svg data-row-check aria-hidden width="20" height="20" viewBox="0 0 20 20" className="flex-none"><path d="M4 10.5l4 4 8-9" fill="none" stroke="#514636" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              )}
            </button>
          );
        })}
        {said && <p role="alert" className="py-2 text-[14px] leading-snug text-[#8a3a1a]">{said}</p>}
        {canNew && (
          <div className="border-t border-[#e8e1d6] pt-3">
            <button type="button" className="story-sheet-go" data-versions-new onClick={onNew}>{W.tellNew}</button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
