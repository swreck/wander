/**
 * One of her pictures, full screen — pinch or double-tap to zoom, drag to look around, Done or Back to close
 * (round 16: her five-panel Kyoto map, 2048 px wide, was squeezed into a 308-point box with no way to enlarge it;
 * on a laptop the sheet showed it full size — a reason to open the sheet instead). Top of the delight list too.
 */
import { useRef, useState, type ReactNode } from "react";
import useBackToClose from "../hooks/useBackToClose";

type T = { s: number; x: number; y: number };
const MAX = 6;

/** title: said at the top, beside Done; footer: under the picture (a paper's who-sees-it and save — Papers.tsx), told
 *  whether the picture is zoomed in; pdf: the file drawn by the phone itself, no zoom of ours; missing: words said in
 *  the picture's place (a paper no longer shared with them); pages: a PDF's pages as pictures from the phone's copy, one
 *  under another, a tap on one opens it to zoom (as a paper for immigration shows them; Batch 263), with `pagesOf`
 *  the PDF's own count */
export default function PictureViewer({ src, alt, onClose, title, footer, pdf, missing, pages, pagesOf }: { src: string; alt: string; onClose: () => void; title?: string; footer?: (zoomed: boolean) => ReactNode; pdf?: boolean; missing?: string; pages?: string[]; pagesOf?: number }) {
  useBackToClose(true, onClose);
  const [zoomPage, setZoomPage] = useState<number | null>(null);
  const [t, setT] = useState<T>({ s: 1, x: 0, y: 0 });
  const [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const pts = useRef(new Map<number, { x: number; y: number }>());
  const start = useRef<{ t: T; d: number; mx: number; my: number } | null>(null);
  const lastTap = useRef<{ at: number; x: number; y: number } | null>(null);
  const moved = useRef(false);

  // Keep the picture on screen: at a zoom of s, it can move at most (s − 1) × half the screen each way
  const clampT = (n: T): T => {
    const w = box.current?.clientWidth || window.innerWidth, h = box.current?.clientHeight || window.innerHeight;
    const s = Math.min(MAX, Math.max(1, n.s));
    const mx = ((s - 1) * w) / 2, my = ((s - 1) * h) / 2;
    return { s, x: Math.min(mx, Math.max(-mx, n.x)), y: Math.min(my, Math.max(-my, n.y)) };
  };
  const mid = () => { const p = [...pts.current.values()]; return { x: (p[0].x + (p[1] ?? p[0]).x) / 2, y: (p[0].y + (p[1] ?? p[0]).y) / 2 }; };
  const dist = () => { const p = [...pts.current.values()]; return p.length < 2 ? 1 : Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
  const begin = () => { const m = mid(); start.current = { t, d: dist(), mx: m.x, my: m.y }; };

  // Zoom toward a point on screen (a double-tap's spot): that spot stays under the finger
  const zoomAt = (s: number, px: number, py: number) => {
    const r = box.current!.getBoundingClientRect();
    const cx = px - r.left - r.width / 2, cy = py - r.top - r.height / 2;
    const k = s / t.s;
    setT(clampT({ s, x: cx - (cx - t.x) * k, y: cy - (cy - t.y) * k }));
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black flex flex-col" role="dialog" aria-modal="true" aria-label={alt}>
      <div className="flex items-center justify-between gap-2 px-3 text-white" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 8px)" }}>
        <div className="min-w-0 pl-1">
          {title && <p className="text-[15px] font-medium truncate">{title}</p>}
          {!pdf && !missing && !pages && <p className="text-[13px] text-white/70">{t.s > 1 ? "Drag to look around · double-tap to see it whole" : "Pinch or double-tap to zoom"}</p>}
        </div>
        <button onClick={onClose} className="shrink-0 min-h-[44px] min-w-[64px] text-[15px] font-medium text-white">Done</button>
      </div>
      {missing ? <p role="status" className="flex-1 flex items-center justify-center px-8 text-center text-[17px] text-white/85">{missing}</p> :
      pages ? (
        <div className="flex-1 overflow-y-auto overscroll-contain px-2 pb-3" data-paper-pages={pages.length}>
          {(() => { const of = Math.max(pagesOf || 0, pages.length); return (<>
            {pages.length > 1 && <p className="px-1 text-[13px] text-white/70">{of > pages.length ? `The first ${pages.length} of its ${of} pages. ` : `${pages.length} pages. `}Tap a page to zoom in.</p>}
            {pages.map((u, i) => (
              <button key={i} onClick={() => setZoomPage(i)} className="block w-full mt-3 text-left" aria-label={`Page ${i + 1} of ${of}, larger`}>
                {pages.length > 1 && <span className="block px-1 pb-1 text-[13px] text-white/75">Page {i + 1} of {of}</span>}
                <img src={u} alt={`Page ${i + 1} of ${alt}`} className="block w-full h-auto rounded bg-white" />
              </button>
            ))}
            {zoomPage !== null && pages[zoomPage] && <PictureViewer src={pages[zoomPage]} alt={`Page ${zoomPage + 1} of ${alt}`} title={`Page ${zoomPage + 1} of ${of} · ${title || alt}`} onClose={() => setZoomPage(null)} />}
          </>); })()}
        </div>
      ) :
      pdf ? <iframe src={src} title={alt} className="flex-1 w-full bg-white border-0" /> :
      <div ref={box} className="flex-1 overflow-hidden flex items-center justify-center select-none" style={{ touchAction: "none" }}
        onPointerDown={(e) => {
          (e.target as Element).setPointerCapture?.(e.pointerId);
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          moved.current = false;
          setTouched(true);
          begin();
        }}
        onPointerMove={(e) => {
          if (!pts.current.has(e.pointerId) || !start.current) return;
          pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          const st = start.current, m = mid();
          if (Math.hypot(m.x - st.mx, m.y - st.my) > 6 || pts.current.size > 1) moved.current = true;
          // (a pinch zooms toward the fingers: the spot between them stays under them — it zoomed toward the middle, so a
          // pinch on a ryokan sheet's Wi-Fi line showed its blank centre; Oct 25)
          if (pts.current.size >= 2) {
            const r = box.current!.getBoundingClientRect();
            const s = Math.min(MAX, Math.max(1, st.t.s * (dist() / st.d))), k = s / st.t.s;
            const cx = st.mx - r.left - r.width / 2, cy = st.my - r.top - r.height / 2;
            setT(clampT({ s, x: cx - (cx - st.t.x) * k + (m.x - st.mx), y: cy - (cy - st.t.y) * k + (m.y - st.my) }));
          }
          else if (st.t.s > 1) setT(clampT({ s: st.t.s, x: st.t.x + (m.x - st.mx), y: st.t.y + (m.y - st.my) }));
        }}
        onPointerUp={(e) => {
          pts.current.delete(e.pointerId);
          if (pts.current.size) { begin(); return; }
          start.current = null;
          if (moved.current) return;
          // a double tap: zoom in there, or back to the whole picture
          const now = Date.now(), last = lastTap.current;
          if (last && now - last.at < 350 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30) {
            lastTap.current = null;
            if (t.s > 1) setT({ s: 1, x: 0, y: 0 }); else zoomAt(2.5, e.clientX, e.clientY);
          } else lastTap.current = { at: now, x: e.clientX, y: e.clientY };
        }}
        onPointerCancel={(e) => { pts.current.delete(e.pointerId); start.current = null; }}>
        <img src={src} alt={alt} draggable={false} className="max-w-full max-h-full object-contain"
          style={{ transform: `translate(${t.x}px, ${t.y}px) scale(${t.s})`, transition: touched && pts.current.size ? "none" : "transform 160ms ease-out" }} />
      </div>}
      {footer?.(t.s > 1)}
    </div>
  );
}
