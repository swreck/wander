/**
 * The collage screen (Batch 247, Dec 2026). Ken (Dec 24 2026): "Yes on collage" and "make photos impress me." A person
 * with a dozen pictures of the day wants ONE to send home or keep: chosen in Photos → Select ("Make a collage"), or made
 * for them from a day's photos ("This day as a collage"). Full screen and black, like the crop: Cancel, "Collage", Save
 * at the top; the collage in the middle, already laid out; under it, in reach of a thumb, the layouts for that number of
 * photos, Shuffle, and the day's line on the collage's lower edge when every photo is of one day.
 * A photo dragged inside its frame slides within what the frame can show (never an empty edge). Save draws the collage
 * on the phone from the full pictures, 2048 on its longest side, and keeps it as one of the person's own photos, just for
 * them, on the day of its newest photo, through the same path as adding a photo (lib/tripPhotos keepPhotos). Nothing is
 * sent to any AI or outside service. The rules are pure, in lib/collage (tested); this is the one component that draws them.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Touch } from "react";
import { createPortal } from "react-dom";
import useBackToClose from "../hooks/useBackToClose";
import { lockScroll } from "../lib/scrollLock";
import { keepPhotos, photoFile, type TripPhoto } from "../lib/tripPhotos";
import {
  layoutsFor, firstLayout, refit, shuffled, coverRect, dragFocus, frameRects, collageSize, dayLine, collageDay,
  BAND, BAND_TYPE, PAPER, MIDDLE, type Focus, type Layout,
} from "../lib/collage";

const NOT_SENT = "That didn't go through. Try again when you have signal.";
const NO_PICTURE = "One of the photos didn't load, so there's no collage yet. Try again when you have signal.";
const HELP = "Drag a photo to move it inside its frame.";
const HELP_SEEN = "wander:collage-drag-seen";
const INK = "#5d5245";
const FONT = `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Helvetica, Arial, sans-serif`;

const aspectOf = (p: TripPhoto) => (p.width && p.height ? p.width / p.height : 4 / 3);
const loadImage = (src: string) => new Promise<HTMLImageElement>((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = src; });

/** The small drawing of a layout, under the collage */
function LayoutTile({ layout, on, onTap, n, k }: { layout: Layout; on: boolean; onTap: () => void; n: number; k: number }) {
  const S = 30, g = 1.6;
  return (
    <button type="button" onClick={onTap} aria-pressed={on} aria-label={`Layout ${k + 1} of ${n}`} data-collage-layout={layout.id}
      className={`w-12 h-12 shrink-0 rounded-xl flex items-center justify-center ${on ? "bg-white/15" : ""}`}>
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} aria-hidden>
        {layout.frames.map((f, i) => (
          <rect key={i} x={f.x * S + g / 2} y={f.y * S + g / 2} width={Math.max(1, f.w * S - g)} height={Math.max(1, f.h * S - g)} rx={1.4}
            fill={on ? "#fff" : "rgba(255,255,255,0.38)"} />
        ))}
      </svg>
    </button>
  );
}

export default function CollageMaker({ tripId, photos, top, cityOf, onCancel, onSaved, onChooseMyself }: {
  tripId: string;
  /** the photos, in the order taken */
  photos: TripPhoto[];
  /** the day's collage, made for the person: its top pick, which takes the largest frame */
  top?: string;
  cityOf: (date: string) => string | null;
  onCancel: () => void;
  /** kept: the new photo's id (the viewer opens on it) */
  onSaved: (id: string | null) => void;
  /** the day's collage only: to Select with Wander's picks chosen */
  onChooseMyself?: () => void;
}) {
  useBackToClose(true, onCancel);
  useEffect(() => { const unlock = lockScroll(); return unlock; }, []);
  const n = photos.length;
  const layouts = layoutsFor(n);
  const aspects = useMemo(() => photos.map(aspectOf), [photos]);
  const topAt = top ? Math.max(0, photos.findIndex((p) => p.id === top)) : undefined;
  const [first] = useState(() => firstLayout(aspects, topAt));
  const [layoutAt, setLayoutAt] = useState(first.layout);
  const [order, setOrder] = useState<number[]>(first.order);
  const [focus, setFocus] = useState<Record<string, Focus>>({});
  const line = dayLine(photos, cityOf);
  const [lineOn, setLineOn] = useState(true);
  const banded = !!line && lineOn;
  // (each picture's own size once it has come: what the frame and the drag work from)
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({});
  const [broken, setBroken] = useState(false);
  const [saving, setSaving] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [helpSeen, setHelpSeen] = useState(() => { try { return !!localStorage.getItem(HELP_SEEN); } catch { return false; } });
  // (the room the collage has: measured, so it is as large as the screen allows and stays square)
  const room = useRef<HTMLDivElement>(null);
  const [roomSize, setRoomSize] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const el = room.current;
    if (!el) return;
    const measure = () => setRoomSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const drag = useRef<{ id: string; x: number; y: number; from: Focus; pw: number; ph: number; fw: number; fh: number; pointer: number } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);

  const layout = layouts[Math.min(layoutAt, layouts.length - 1)];
  const ratio = banded ? 1 / (1 + BAND) : 1;          // width ÷ height
  const boxW = roomSize ? Math.floor(Math.max(0, Math.min(roomSize.w - 32, roomSize.h * ratio))) : 0;
  const boxH = Math.round(boxW / ratio);
  const rects = boxW && layout ? frameRects(layout, boxW) : [];
  const sizeOf = (p: TripPhoto) => sizes[p.id] || { w: p.width || 1600, h: p.height || 1200 };

  const chooseLayout = (k: number) => { if (k === layoutAt) return; setLayoutAt(k); setOrder(refit(layouts[k], aspects, topAt)); };
  const shuffle = () => setOrder((o) => shuffled(o));
  const seen = () => { if (helpSeen) return; setHelpSeen(true); try { localStorage.setItem(HELP_SEEN, "1"); } catch { /* private mode: it shows again next time */ } };

  // (Save: drawn here from the full pictures, then kept as the person's own photo, just for them)
  const save = async () => {
    if (saving || broken || !layout) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) { setNote(NOT_SENT); return; }
    setSaving(true);
    setNote(null);
    let file: File;
    try {
      const size = collageSize(banded);
      const c = document.createElement("canvas");
      c.width = size.w; c.height = size.h;
      const g = c.getContext("2d");
      if (!g) throw new Error("canvas");
      g.fillStyle = PAPER; g.fillRect(0, 0, size.w, size.h);
      g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high";
      const out = frameRects(layout, size.w);
      // (one picture at a time, so a phone never holds nine full pictures at once)
      for (let i = 0; i < out.length; i++) {
        const p = photos[order[i]];
        const f = await photoFile(p);
        if (!f) throw new Error("picture");
        const url = URL.createObjectURL(f);
        try {
          const img = await loadImage(url).catch(() => { throw new Error("picture"); });
          const r = out[i];
          const cut = coverRect(img.naturalWidth, img.naturalHeight, r.w, r.h, focus[p.id] || MIDDLE);
          g.drawImage(img, cut.sx, cut.sy, cut.sw, cut.sh, r.x, r.y, r.w, r.h);
        } finally { URL.revokeObjectURL(url); }
      }
      if (banded && line) {
        g.fillStyle = INK;
        g.font = `500 ${Math.round(size.w * BAND_TYPE)}px ${FONT}`;
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(line, size.w / 2, size.w + size.band / 2 - size.w * 0.004);
      }
      const blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.92));
      if (!blob) throw new Error("canvas");
      file = new File([blob], `collage-${collageDay(photos)}.jpg`, { type: "image/jpeg" });
    } catch (e: any) {
      setSaving(false);
      setNote(e?.message === "picture" ? NO_PICTURE : NOT_SENT);
      return;
    }
    const day = collageDay(photos);
    const r = await keepPhotos(tripId, [file], day, false, { first: day, last: day });
    if (!r.kept) { setSaving(false); setNote(!r.error || /signal|upload/i.test(r.error) ? NOT_SENT : r.error); return; }
    onSaved(r.ids[0] || null);
  };

  const down = (e: Touch, p: TripPhoto, fw: number, fh: number) => {
    if (saving) return;
    const s = sizeOf(p);
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    drag.current = { id: p.id, x: e.clientX, y: e.clientY, from: focus[p.id] || MIDDLE, pw: s.w, ph: s.h, fw, fh, pointer: e.pointerId };
    setDragging(p.id);
  };
  const move = (e: Touch) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    const to = dragFocus(d.from, e.clientX - d.x, e.clientY - d.y, d.pw, d.ph, d.fw, d.fh);
    setFocus((f) => (f[d.id] && f[d.id].x === to.x && f[d.id].y === to.y ? f : { ...f, [d.id]: to }));
  };
  const up = (e: Touch) => {
    const d = drag.current;
    if (!d || d.pointer !== e.pointerId) return;
    if (Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 6) seen();
    drag.current = null;
    setDragging(null);
  };

  const pill = "min-h-[44px] px-4 rounded-full text-[15px] flex items-center gap-2 disabled:opacity-40";
  return createPortal(
    <div className="fixed inset-0 z-[330] bg-black text-white flex flex-col select-none" role="dialog" aria-modal="true" aria-label="Collage" data-collage>
      <div className="flex items-center justify-between gap-2 px-3" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <button type="button" onClick={onCancel} disabled={saving} data-collage-cancel className="min-h-[44px] min-w-[72px] text-left text-[16px] disabled:opacity-50">Cancel</button>
        <p className="text-[16px] font-semibold">Collage</p>
        <button type="button" onClick={() => void save()} disabled={saving || broken || !boxW} data-collage-save
          className="min-h-[44px] min-w-[72px] text-right text-[16px] font-semibold disabled:opacity-50">{saving ? "Saving…" : "Save"}</button>
      </div>

      <div ref={room} className="relative flex-1 min-h-0 flex items-center justify-center">
        {boxW > 0 && layout && (
          <div data-collage-box className="relative" style={{ width: boxW, height: boxH, background: PAPER, touchAction: "none" }}>
            {rects.map((r, i) => {
              const p = photos[order[i]];
              if (!p) return null;
              const s = sizeOf(p);
              const cut = coverRect(s.w, s.h, r.w, r.h, focus[p.id] || MIDDLE);
              const imgStyle: CSSProperties = { position: "absolute", left: -cut.sx * cut.scale, top: -cut.sy * cut.scale, width: s.w * cut.scale, height: s.h * cut.scale, maxWidth: "none", pointerEvents: "none", WebkitTouchCallout: "none",
                transition: dragging ? "none" : "left .28s ease, top .28s ease, width .28s ease, height .28s ease" } as CSSProperties;
              return (
                // (each photo keeps its own frame element, so after Shuffle or a new layout it glides to its new place)
                <div key={p.id} data-collage-frame={i} data-photo={p.id}
                  className={`absolute overflow-hidden bg-[#2b2622] ${dragging === p.id ? "cursor-grabbing" : "cursor-grab"}`}
                  style={{ left: r.x, top: r.y, width: r.w, height: r.h, touchAction: "none", transition: dragging ? "none" : "left .28s ease, top .28s ease, width .28s ease, height .28s ease" }}
                  onPointerDown={(e) => down(e, p, r.w, r.h)} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
                  <img src={p.url} alt="" draggable={false} style={imgStyle}
                    onLoad={(e) => { const im = e.currentTarget; if (im.naturalWidth && im.naturalHeight && (!sizes[p.id] || sizes[p.id].w !== im.naturalWidth)) setSizes((m) => ({ ...m, [p.id]: { w: im.naturalWidth, h: im.naturalHeight } })); }}
                    onError={() => setBroken(true)} />
                </div>
              );
            })}
            {banded && (
              <p data-collage-line className="absolute inset-x-0 bottom-0 flex items-center justify-center text-center"
                style={{ height: boxH - boxW, color: INK, fontSize: boxW * BAND_TYPE, fontWeight: 500, fontFamily: FONT, paddingBottom: boxW * 0.008 }}>{line}</p>
            )}
            {broken && (
              <div className="absolute inset-0 bg-black/75 flex items-center justify-center px-8">
                <p role="status" data-collage-broken className="text-center text-[15px] text-white/90">{NO_PICTURE}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="px-4 pt-3 flex flex-col items-center gap-2.5" style={{ paddingBottom: "max(env(safe-area-inset-bottom, 0px), 14px)" }}>
        {note ? <p role="status" data-collage-note className="text-[14px] text-[#ffb4a0] text-center">{note}</p>
          : !helpSeen && <p data-collage-help className="text-[13px] text-white/60 text-center">{HELP}</p>}
        {layouts.length > 1 && (
          <div className="flex items-center justify-center gap-1.5" role="group" aria-label="Layouts">
            {layouts.map((l, k) => <LayoutTile key={l.id} layout={l} on={k === layoutAt} onTap={() => chooseLayout(k)} n={layouts.length} k={k} />)}
          </div>
        )}
        <div className="flex items-center justify-center gap-2.5">
          <button type="button" onClick={shuffle} disabled={saving} data-collage-shuffle className={`${pill} bg-white/12`}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M16 3h5v5" /><path d="M4 20 21 3" /><path d="M21 16v5h-5" /><path d="m15 15 6 6" /><path d="M4 4l5 5" />
            </svg>
            Shuffle
          </button>
          {line && (
            <button type="button" onClick={() => setLineOn((v) => !v)} disabled={saving} aria-pressed={lineOn} data-collage-line-toggle
              className={`${pill} ${lineOn ? "bg-white text-[#1d1813]" : "bg-white/12 text-white"}`}>
              Day and city
            </button>
          )}
        </div>
        {onChooseMyself && (
          <button type="button" onClick={onChooseMyself} disabled={saving} data-collage-choose
            className="min-h-[44px] text-[15px] text-white/80 underline underline-offset-4 decoration-white/40 disabled:opacity-50">Choose the photos myself</button>
        )}
      </div>
    </div>,
    document.body,
  );
}
