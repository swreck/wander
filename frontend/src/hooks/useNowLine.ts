import { useEffect, useState } from "react";

/**
 * The line Today marks as now or next, read from the page itself ([data-now] with its data-now-title, set by DayPage on
 * the one row it lights), so whatever repeats it can never name a different line. Used by the line under the day's
 * summary (NowJump) and by the Now button above the bar (Ken, Dec 3 2026: one Today button, "a today page that has a
 * floating and always visible now button").
 *
 * `day` is the date of the day page that has finished drawing ([data-day-drawn]) and `today` whether that page is the
 * traveler's today ([data-day-today]): until the page has drawn, nothing is known, and a line is never carried over
 * from a page that's gone.
 */
export type NowLine = { label: string; title: string };
export type NowState = { line: NowLine | null; day: string | null; today: boolean };

const NONE: NowState = { line: null, day: null, today: false };

function read(): NowState {
  const page = document.querySelector<HTMLElement>("[data-day-drawn]");
  if (!page) return NONE;
  const el = page.querySelector<HTMLElement>("[data-now]");
  return {
    line: el ? { label: el.dataset.now || "", title: el.dataset.nowTitle || "" } : null,
    day: page.dataset.dayDrawn || null,
    today: page.hasAttribute("data-day-today"),
  };
}

const same = (a: NowState, b: NowState) =>
  a.day === b.day && a.today === b.today && a.line?.label === b.line?.label && a.line?.title === b.line?.title;

export default function useNowLine(active = true): NowState {
  const [state, setState] = useState<NowState>(NONE);
  useEffect(() => {
    if (!active) { setState(NONE); return; }
    let frame = 0;
    const look = () => { frame = 0; const next = read(); setState((was) => (same(was, next) ? was : next)); };
    // (the day fills in after it opens, and "Next · in 50 min" counts down: looked at again as the page changes, once a frame)
    const soon = () => { frame ||= requestAnimationFrame(look); };
    look();
    const mo = new MutationObserver(soon);
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-now", "data-now-title", "data-day-drawn", "data-day-today"] });
    return () => { mo.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, [active]);
  return state;
}
