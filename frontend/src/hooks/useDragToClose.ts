/**
 * useDragToClose — a sheet that came up from the bottom goes back down under a finger (Ken, Dec 15 2026: the handle
 * at the top of Convert "does not seem to function to make the window smaller or to close it").
 *
 * The sheet's head (its handle and the row under it) is the part that drags. The sheet follows the finger down; let go
 * far enough, or with a quick flick, and it closes as its ✕ does. Let go sooner and it comes back up. A tap on a
 * button in the head is still a tap: nothing moves until the finger has gone 8 pt down.
 *
 * The sheet is moved by its style, never by state, so a drag draws at the finger's speed and the keys under it never
 * re-render mid-drag.
 */

import { useRef, type PointerEvent as ReactPointerEvent, type MouseEvent as ReactMouseEvent, type CSSProperties } from "react";

const START = 8;        // pt down before the sheet moves (a tap wobbles less than this)
const FAR = 110;        // pt down that closes it however slowly it got there
const FLICK = 0.5;      // pt per ms: a quick pull closes it from 40 pt
const FLICK_FROM = 40;
const BACK_MS = 180;

export default function useDragToClose<T extends HTMLElement>(onClose: () => void) {
  const sheet = useRef<T>(null);
  const drag = useRef<{ id: number; x0: number; y0: number; t0: number; on: boolean; dy: number } | null>(null);
  const justDragged = useRef(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  const settle = (close: boolean) => {
    const el = sheet.current;
    if (!el) { if (close) closeRef.current(); return; }
    el.style.transition = `transform ${BACK_MS}ms ease-out`;
    el.style.transform = close ? "translateY(100%)" : "translateY(0)";
    window.setTimeout(() => {
      if (close) { closeRef.current(); return; }
      // (left clean: a transform kept on the sheet would change where anything fixed inside it sits)
      el.style.transition = "";
      el.style.transform = "";
    }, BACK_MS);
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag.current = { id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, on: false, dy: 0 };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    const el = sheet.current;
    if (!d || d.id !== e.pointerId || !el) return;
    const dy = e.clientY - d.y0;
    if (!d.on) {
      // (a sideways slide along the countries is no pull)
      if (dy < START || Math.abs(e.clientX - d.x0) > dy) return;
      d.on = true;
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* a pointer the browser no longer holds */ }
      el.style.transition = "none";
    }
    d.dy = Math.max(0, dy);
    el.style.transform = `translateY(${d.dy}px)`;
  };
  const end = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.on) return;
    // (the finger lifting over a button in the head is the end of a pull, never a tap on that button)
    justDragged.current = true;
    window.setTimeout(() => { justDragged.current = false; }, 350);
    const speed = d.dy / Math.max(1, e.timeStamp - d.t0);
    settle(!cancelled && (d.dy >= FAR || (d.dy >= FLICK_FROM && speed >= FLICK)));
  };
  const onClickCapture = (e: ReactMouseEvent<HTMLElement>) => {
    if (!justDragged.current) return;
    e.preventDefault();
    e.stopPropagation();
  };

  // (touch-action none: the browser leaves a finger on the head to the sheet, so the page under it never pans instead)
  const style: CSSProperties = { touchAction: "none" };
  const head = {
    onPointerDown,
    onPointerMove,
    onPointerUp: (e: ReactPointerEvent<HTMLElement>) => end(e, false),
    onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => end(e, true),
    onClickCapture,
    style,
    "data-sheet-head": true,
  };
  return { sheet, head };
}
