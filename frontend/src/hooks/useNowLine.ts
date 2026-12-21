import { useEffect, useState } from "react";

/**
 * What Today's page says about now, read from the page itself, so the Now button above the bar can never name a
 * different line than the page lights (Ken, Dec 3 2026: one Today button, "a today page that has a floating and always
 * visible now button"; Dec 4: "today is supposed to completely include the functionality of next").
 *
 * line: the row Today marks as now or next ([data-now] with its data-now-title).
 * day / today: the date of the day page that has finished drawing ([data-day-drawn]) and whether it is the traveler's
 *   today ([data-day-today]): until the page has drawn nothing is known, and nothing is carried over from a page that's gone.
 * evening: today, after 6 PM, with nothing timed left ([data-day-evening]), and whether the page has its Tonight and
 *   Tomorrow sections to go to.
 */
/** `minutes`: the minutes its words were made from (data-now-in; 0 for "Started"), null when the row gives none */
export type NowLine = { label: string; title: string; minutes: number | null };
export type NowState = { line: NowLine | null; day: string | null; today: boolean; evening: boolean; tonight: boolean; tomorrow: boolean };

const NONE: NowState = { line: null, day: null, today: false, evening: false, tonight: false, tomorrow: false };

function read(): NowState {
  const page = document.querySelector<HTMLElement>("[data-day-drawn]");
  if (!page) return NONE;
  const el = page.querySelector<HTMLElement>("[data-now]");
  return {
    line: el ? { label: el.dataset.now || "", title: el.dataset.nowTitle || "", minutes: el.dataset.nowIn !== undefined && el.dataset.nowIn !== "" ? Number(el.dataset.nowIn) : null } : null,
    day: page.dataset.dayDrawn || null,
    today: page.hasAttribute("data-day-today"),
    evening: page.hasAttribute("data-day-evening"),
    tonight: !!page.querySelector("[data-day-tonight]"),
    tomorrow: !!page.querySelector("[data-day-tomorrow]"),
  };
}

const same = (a: NowState, b: NowState) =>
  a.day === b.day && a.today === b.today && a.evening === b.evening && a.tonight === b.tonight && a.tomorrow === b.tomorrow &&
  a.line?.label === b.line?.label && a.line?.title === b.line?.title && a.line?.minutes === b.line?.minutes;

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
    mo.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-now", "data-now-in", "data-now-title", "data-day-drawn", "data-day-today", "data-day-evening"] });
    return () => { mo.disconnect(); if (frame) cancelAnimationFrame(frame); };
  }, [active]);
  return state;
}
