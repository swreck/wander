import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import useNowLine from "../hooks/useNowLine";
import { NOW_MAROON } from "../lib/lineMarks";

/** Set while "Show me around" is running (ShowMeAround), so the button steps aside for the tour */
export const SHOW_AROUND_STATE = "wander:show-around-state";

/**
 * The Now button (Ken, Dec 3 2026: "I see there is still a today button and a next button on the nav bar. I still think
 * those probably can be intelligently combined, maybe with a today page that has a floating and always visible now
 * button"). On the page the bar's Today button opens, one maroon capsule just above the bar, always in view, saying the
 * very line Today marks ("Now · Kappabashi Dougu Street ›", "Next · in 50 min · Dinner ›"); a tap opens the Next
 * screen, unchanged. With nothing marked on today's page: "What's next ›".
 *
 * Placed inside BottomNav's own <nav>, absolutely, above its row: no new fixed element, and the <nav>'s box, its row,
 * its safe-area room and its placement code are untouched (rules/engineering.md, iPhone; Oct 9). While it shows it
 * sets --now-button (its height and the gap), which the day page adds to its room at the foot and the notices that sit
 * above the bar add to their height, so nothing is ever under it.
 *
 * It shows only when `onToday` (the path the bar's Today opens), only once that day's page has drawn (a line is never
 * carried over from a page that's gone, and only a page that is today lends its line), and never while a box is being typed in, Scout's panel or its
 * slim bar is up, or the tour runs.
 */
export default function NowButton({ onToday, path, scoutUp }: { onToday: boolean; path: string; scoutUp: boolean }) {
  const navigate = useNavigate();
  const { line, day, today } = useNowLine(onToday);
  const [typing, setTyping] = useState(false);
  const [touring, setTouring] = useState(() => typeof document !== "undefined" && document.documentElement.dataset.showAround === "1");
  const ref = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const isBox = () => {
      const a = document.activeElement as HTMLElement | null;
      return !!a && (a.tagName === "INPUT" || a.tagName === "TEXTAREA" || a.tagName === "SELECT" || a.isContentEditable);
    };
    // (focusout fires before the next box takes the focus: looked at once the focus has settled)
    const look = () => setTimeout(() => setTyping(isBox()), 0);
    setTyping(isBox());
    document.addEventListener("focusin", look);
    document.addEventListener("focusout", look);
    const tour = (e: Event) => setTouring(!!(e as CustomEvent).detail?.open);
    window.addEventListener(SHOW_AROUND_STATE, tour);
    return () => {
      document.removeEventListener("focusin", look);
      document.removeEventListener("focusout", look);
      window.removeEventListener(SHOW_AROUND_STATE, tour);
    };
  }, []);

  // (the page drawn must be the very day the bar's Today opens. That page is not today only before a person's first day
  // and after their last, where the Next screen still says something Today's page does not ("You leave in 5 days.
  // Here's your first day.", "Welcome home… The story of the trip ›"; the inventory in batch-B notes, Dec 4 2026): there
  // it reads "What's next ›", never a line)
  const pathDay = path.match(/^\/day\/(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
  const visible = onToday && !!pathDay && day === pathDay && !typing && !scoutUp && !touring;
  const shown = today ? line : null;

  // Its height and the gap, for the page's room at the foot and the notices above the bar (large text makes it taller)
  useLayoutEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!visible || !el) { root.style.removeProperty("--now-button"); return; }
    const measure = () => root.style.setProperty("--now-button", `${Math.ceil(el.getBoundingClientRect().height) + 8}px`);
    measure();
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
    sizes?.observe(el);
    return () => { sizes?.disconnect(); root.style.removeProperty("--now-button"); };
  }, [visible]);

  if (!visible) return null;
  const words = shown ? `${shown.label} · ${shown.title}` : "What's next";
  return (
    <button
      ref={ref}
      type="button"
      data-now-button
      onClick={() => navigate("/now")}
      aria-label={shown ? `${words}. Open what's next` : "What's next"}
      // (8 pt above the capsule, which sits --bar-top inside the row; 16 pt from the row's right edge, the screen's on a
      // phone; never wider than the row less 32 pt, the words ending "…" when long, the "›" always shown)
      className="absolute right-4 max-w-[calc(100%-32px)] min-h-[44px] px-4 py-2 rounded-full text-white text-[15px] font-medium leading-tight flex items-center gap-1.5 pointer-events-auto active:opacity-90"
      style={{ bottom: "calc(100% + 8px - var(--bar-top, 0px))", background: NOW_MAROON, boxShadow: "0 6px 18px rgba(58, 49, 40, 0.28), 0 1px 3px rgba(58, 49, 40, 0.18)" }}
    >
      <span className="min-w-0 truncate">{words}</span>
      <span aria-hidden className="shrink-0">›</span>
    </button>
  );
}
