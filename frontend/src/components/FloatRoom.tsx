/**
 * Room under a floating card (Batch 229, behind the start-simple switch). The first judge found Face ID's card over a
 * sentence and the day's WanderMint over the calendar. These cards float just above the bar on purpose: arriving in the
 * page's flow, a moment after it drew, they pushed it down under a finger (Oct 10). While one shows, the page gets that
 * much more room at its foot, so every line above it can be scrolled clear of it. Their own lift above the Next button
 * is theirs (--now-button).
 */
import { useEffect } from "react";

const fixedUp = (el: HTMLElement | null): boolean => {
  for (let e = el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).position === "fixed") return true;
  return false;
};

/** Called once, by ShowMeAround, which is always on the screen */
export function useFloatRoom() {
  useEffect(() => {
    let frame = 0;
    let last = "";
    const measure = () => {
      frame = 0;
      let top = Infinity;
      for (const el of document.querySelectorAll<HTMLElement>("[data-floating-ask], [data-trip-alert]")) {
        const r = el.getBoundingClientRect();
        if (r.height > 0 && fixedUp(el)) top = Math.min(top, r.top);
      }
      const bar = document.querySelector("nav")?.getBoundingClientRect().top ?? window.innerHeight;
      const room = top === Infinity ? "" : `${Math.max(0, Math.ceil(bar - top) + 12)}px`;
      if (room !== last) { last = room; document.body.style.paddingBottom = room; }
    };
    const soon = () => { frame ||= requestAnimationFrame(measure); };
    const watch = new MutationObserver(soon);
    watch.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", soon);
    measure();
    return () => { watch.disconnect(); window.removeEventListener("resize", soon); if (frame) cancelAnimationFrame(frame); document.body.style.paddingBottom = ""; };
  }, []);
}
