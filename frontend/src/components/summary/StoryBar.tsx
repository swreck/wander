/**
 * The slim bar at the bottom of Scout's story, and the sheet its "More" opens (Batch 264, plan batch-264-notes.md 2.14 a
 * and e; the look and motion of trip-data/story-sample/template-3.html, ported). ONE component: nothing page-wide about
 * the keyboard, the viewport or scrolling changes here. The bar is fixed just above Wander's own bar (and Scout's slim bar
 * when that shows); the sheet sits just above the bar.
 *
 * The slider: five stops, "A line a day" to "Everything", a native range for the keyboard and VoiceOver. A tap on its
 * track goes to the nearest stop (an iPhone's own range moves only from its thumb). The sheet: Photos (One a day, Scout's
 * choice, Every photo); About the places, shown only when the story holds some, greyed at the two short stops; Voice
 * (Plain, Lively), with what a lively telling needs said under it. A tap outside the sheet, or Escape, closes it.
 */
import { useEffect, useRef } from "react";
import { W, type Dials, type PhotoMode, type Stop, type Voice } from "../../lib/tripSummaries";

export default function StoryBar({ dials, onLen, onPhotos, onBg, onVoice, showBg, lively, onTellLively, busy, said, open, setOpen, barRef }: {
  dials: Dials; onLen: (n: Stop) => void; onPhotos: (m: PhotoMode) => void; onBg: () => void; onVoice: (v: Voice) => void;
  /** some telling holds background about the places */ showBg: boolean;
  /** the story's lively telling: none yet, being told, or told */ lively: "none" | "writing" | "told";
  onTellLively: () => void; busy: boolean; /** a line after "Tell it lively" didn't go through */ said: string | null;
  open: boolean; setOpen: (o: boolean) => void; barRef: React.RefObject<HTMLDivElement | null>;
}) {
  const more = useRef<HTMLButtonElement>(null);
  // (a tap anywhere outside the bar and the sheet closes the sheet; Escape too, back to More)
  useEffect(() => {
    if (!open) return;
    const click = (e: MouseEvent) => { const t = e.target as Node | null; if (t && barRef.current?.contains(t)) return; setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); more.current?.focus(); } };
    document.addEventListener("click", click);
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("click", click); document.removeEventListener("keydown", key); };
  }, [open, setOpen, barRef]);
  const len = dials.len;
  const name = W.stops[len - 1];
  const short = len <= 2;
  /** A tap on the track: the nearest stop (the thumb is 26 px wide, so the track's ends sit 13 px in) */
  const onTrack = (e: React.MouseEvent<HTMLInputElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const f = (e.clientX - r.left - 13) / Math.max(1, r.width - 26);
    const n = Math.max(1, Math.min(5, Math.round(f * 4) + 1)) as Stop;
    if (n !== len) onLen(n);
  };
  return (
    <div ref={barRef} className="story-bar" data-story-bar>
      {open && (
        <div className="story-sheet" data-story-sheet>
          <div className="story-card arrive" id="story-more" role="dialog" aria-label="More ways to read it">
            <div className="story-opt">
              <h2 id="story-ph-h">{W.photos}</h2>
              <div className="story-seg" role="group" aria-labelledby="story-ph-h">
                {(["one", "scout", "every"] as const).map((m) => (
                  <button key={m} type="button" data-story-photo-mode={m} aria-pressed={dials.photos === m} onClick={() => onPhotos(m)}>{W.photoStops[m]}</button>
                ))}
              </div>
            </div>
            {showBg && (
              <div className={`story-switchrow${short ? " off" : ""}`} data-story-bg-row>
                <div>
                  <div className="t" id="story-bg-t">{W.places}</div>
                  <p className="c" id="story-bg-c">{short ? W.placesShort : W.placesUnder}</p>
                </div>
                <button type="button" className="story-sw" data-story-bg role="switch" aria-checked={dials.bg} aria-disabled={short} aria-labelledby="story-bg-t" aria-describedby="story-bg-c"
                  onClick={() => { if (!short) onBg(); }} />
              </div>
            )}
            <div className="story-opt">
              <h2 id="story-v-h">{W.voice}</h2>
              <div className="story-seg" role="group" aria-labelledby="story-v-h">
                {(["plain", "lively"] as const).map((v) => (
                  <button key={v} type="button" data-story-voice={v} aria-pressed={dials.voice === v} onClick={() => onVoice(v)}>{v === "plain" ? W.plain : W.lively}</button>
                ))}
              </div>
              {lively === "writing" && <p className="story-sheet-line" data-story-lively-line role="status">{W.livelyTelling}</p>}
              {lively === "none" && dials.voice === "lively" && (
                <>
                  <p className="story-sheet-line" data-story-lively-line>{W.livelyNot}</p>
                  <button type="button" className="story-sheet-go disabled:opacity-50" data-story-tell-lively disabled={busy} onClick={onTellLively}>{W.tellLively}</button>
                </>
              )}
              {said && <p role="alert" className="story-sheet-line text-[#8a3a1a]">{said}</p>}
            </div>
          </div>
        </div>
      )}
      <div className="story-bar-row">
        <span className="story-stop" data-story-stop aria-hidden>{name}</span>
        <div className="story-slide">
          <div className="story-ticks" aria-hidden><i /><i /><i /><i /><i /></div>
          <input type="range" className="story-range" data-story-len min={1} max={5} step={1} value={len} aria-label="Length" aria-valuetext={name}
            style={{ ["--pct" as string]: `${((len - 1) / 4) * 100}%` } as React.CSSProperties}
            onChange={(e) => { const n = Number(e.target.value) as Stop; if (n >= 1 && n <= 5 && n !== len) onLen(n); }}
            onClick={onTrack} />
        </div>
        <button ref={more} type="button" className="story-more" data-story-more aria-expanded={open} aria-controls="story-more" onClick={() => setOpen(!open)}>{W.more}</button>
      </div>
    </div>
  );
}
