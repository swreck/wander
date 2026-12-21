import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import useNowLine from "../hooks/useNowLine";
import { NOW_MAROON } from "../lib/lineMarks";
import { briefFlight } from "../lib/guideDisplay";
import { START_SIMPLE } from "../lib/startSimple";
import { stripShows } from "../lib/daySimple";

/** Set while "Show me around" is running (ShowMeAround), so the button steps aside for the tour */
export const SHOW_AROUND_STATE = "wander:show-around-state";

/**
 * The Now button (Ken, Dec 3 2026: "I see there is still a today button and a next button on the nav bar. I still think
 * those probably can be intelligently combined, maybe with a today page that has a floating and always visible now
 * button"; Dec 4, after the first version opened a second screen: "today is supposed to completely include the
 * functionality of next"). On today's page, one maroon capsule just above the bar, always in view, saying the very line
 * Today lights ("Next · in 30 min · Cooking class ↓", "Now · Kappabashi Dougu Street ↑"). A tap brings that line into
 * view on Today itself, where its photos and Walk / Train / Taxi already are. In the evening with nothing timed left it
 * reads "Tonight and tomorrow" and goes to those. With nothing to go to (a day whose times Backroads sets, mid-day) it
 * isn't shown: it never promises what the page can't give (a fresh look, Dec 4: "What's next ›" opened a list where
 * nothing was next).
 *
 * Placed inside BottomNav's own <nav>, absolutely, above its row: no new fixed element, and the <nav>'s box, its row,
 * its safe-area room and its placement code are untouched (rules/engineering.md, iPhone; Oct 9). While it shows it
 * sets --now-button (its height and the gap), which the day page adds to its room at the foot and the notices that sit
 * above the bar add to their height, so nothing is ever left under it.
 *
 * Only on the path the bar's Today opens, only once that day's page has drawn and is today, and never while a box is
 * being typed in, Scout's panel or its slim bar is up, or the tour runs. The old Next address arrives here with "#now"
 * (App's /now): the line is brought into view once.
 */
export default function NowButton({ onToday, path, scoutUp }: { onToday: boolean; path: string; scoutUp: boolean }) {
  const location = useLocation();
  const { line, day, today, evening, tonight, tomorrow } = useNowLine(onToday);
  const [typing, setTyping] = useState(false);
  const [touring, setTouring] = useState(() => typeof document !== "undefined" && document.documentElement.dataset.showAround === "1");
  const [above, setAbove] = useState<"up" | "down" | "here">("down");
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

  // (the page drawn must be the very day the bar's Today opens, and today)
  const pathDay = path.match(/^\/day\/(\d{4}-\d{2}-\d{2})/)?.[1] ?? null;
  const drawn = onToday && !!pathDay && day === pathDay && today;
  // (Batch 225, behind the start-simple switch: only for a line under way or starting within two hours — lib/daySimple
  // stripShows, from the minutes the line's words were made from (reader 20); at twelve hours out, or in the evening with nothing timed left, it is not shown. It still steps aside
  // while its line is in sight, below)
  const goesTo = START_SIMPLE ? (!drawn || !line || !stripShows(line.label, line.minutes) ? null : "line") : !drawn ? null : line ? "line" : evening && (tonight || tomorrow) ? "evening" : null;
  const visible = !!goesTo && !typing && !scoutUp && !touring;

  // Where it takes you: the lit row, or tonight's section (tomorrow's when tonight has none)
  const target = () => {
    const page = document.querySelector("[data-day-drawn]");
    return (goesTo === "line" ? page?.querySelector<HTMLElement>("[data-now]") : page?.querySelector<HTMLElement>("[data-day-tonight]") || page?.querySelector<HTMLElement>("[data-day-tomorrow]")) || null;
  };
  // (stops 35 pt below the top bar as it measures, as every jump on the day does: dayPin, DayPage)
  const go = (smooth: boolean) => {
    const el = target();
    if (!el) return;
    const bar = document.querySelector("[data-day-header]")?.getBoundingClientRect().height ?? 61;
    window.scrollTo({ top: Math.max(0, el.getBoundingClientRect().top + window.scrollY - Math.ceil(bar + 35)), behavior: smooth ? "smooth" : "auto" });
  };

  // Where the line is: below the screen (↓), above it (↑), or in sight, when the button steps aside (a second fresh look,
  // Dec 4: once it had landed, the button repeated the line right above it and covered tonight's hotel). Measured again
  // as the page fills in, not only on a scroll: photos arriving above the line move it with no scroll at all.
  useEffect(() => {
    if (!visible) return;
    let frame = 0;
    const look = () => {
      frame = 0;
      const el = target();
      if (!el) return;
      const r = el.getBoundingClientRect();
      const bar = document.querySelector("[data-day-header]")?.getBoundingClientRect().bottom ?? 0;
      const stop = ref.current?.getBoundingClientRect().top ?? window.innerHeight;
      const way = r.bottom < bar ? "up" : r.top > stop - 20 ? "down" : "here";
      setAbove((was) => (was === way ? was : way));
    };
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    const page = document.querySelector("[data-day-drawn]");
    const sizes = typeof ResizeObserver === "function" ? new ResizeObserver(soon) : null;
    if (page) sizes?.observe(page);
    return () => { window.removeEventListener("scroll", soon); window.removeEventListener("resize", soon); sizes?.disconnect(); if (frame) cancelAnimationFrame(frame); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, goesTo, line?.title]);

  // Arrived from the old Next address (Home's Today card, the keyboard): the line brought into view once
  const arrived = useRef<string | null>(null);
  useEffect(() => {
    if (location.hash !== "#now" || !goesTo || arrived.current === location.key) return;
    arrived.current = location.key;
    // (the day keeps filling in, photos above the line push it down: brought into view again a few times, as Back's
    // restore does in App's ScrollKeeper, until the person touches the screen)
    let timers = [0, 250, 700, 1400, 2500].map((ms) => setTimeout(() => go(false), ms));
    const stop = () => { timers.forEach(clearTimeout); timers = []; };
    window.addEventListener("touchstart", stop, { passive: true, once: true });
    window.addEventListener("wheel", stop, { passive: true, once: true });
    return () => { stop(); window.removeEventListener("touchstart", stop); window.removeEventListener("wheel", stop); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash, location.key, goesTo]);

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
  // (a flight by its number and towns: its codes and terminals are on its card, and here they pushed the town it flies to
  // past the second line's end; Batch 204)
  const words = line ? `${line.label} · ${briefFlight(line.title)}` : tonight && tomorrow ? "Tonight and tomorrow" : tonight ? "Tonight" : "Tomorrow";
  // (in sight: faded out and untappable, but still there, so the page's room at its foot never changes as you scroll)
  const aside = above === "here";
  return (
    <button
      ref={ref}
      type="button"
      data-now-button
      data-aside={aside ? "" : undefined}
      aria-hidden={aside || undefined}
      tabIndex={aside ? -1 : undefined}
      onClick={() => go(true)}
      aria-label={`${words}. Show it on today's page`}
      // (8 pt above the capsule, which sits --bar-top inside the row; 16 pt from the row's right edge, the screen's on a
      // phone; never wider than the row less 32 pt. Two lines at most, so the place the line names is not the part cut
      // off: "…Prince Hotel East → Nagan…", a fresh look, Dec 4)
      className={`absolute right-4 max-w-[calc(100%-32px)] min-h-[44px] px-4 py-2 rounded-[22px] text-white text-[15px] font-medium leading-tight flex items-center gap-1.5 transition-opacity duration-200 ${aside ? "opacity-0 pointer-events-none" : "opacity-100 pointer-events-auto active:opacity-90"}`}
      style={{ bottom: "calc(100% + 8px - var(--bar-top, 0px))", background: NOW_MAROON, boxShadow: "0 6px 18px rgba(58, 49, 40, 0.28), 0 1px 3px rgba(58, 49, 40, 0.18)" }}
    >
      <span className="min-w-0 line-clamp-2 text-left">{words}</span>
      {/* (the way to the line, in its own small circle: beside a line's own "→" — "Prince Hotel East → Nagano Station ↑" —
          two bare arrows read as one sentence; a third fresh look, Dec 4) */}
      <span aria-hidden className="shrink-0 w-6 h-6 rounded-full bg-white/20 flex items-center justify-center text-[14px] leading-none">{above === "up" ? "↑" : "↓"}</span>
    </button>
  );
}
