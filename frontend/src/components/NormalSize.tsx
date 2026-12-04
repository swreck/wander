/**
 * A screen opens at normal size (Ken, Dec 3 2026: "When I enlarge the homepage and then tap on a day, that page to which
 * the tap links comes in enlarged; it should not come in enlarged").
 *
 * To the iPhone, Wander is one page, so a pinch stayed when the screen changed. A page can't ask an iPhone to zoom out.
 * What it can do: restate the page's size rule with its largest size held at 1 for a moment, which brings an enlarged
 * page back, then put the rule back as it was written, so a pinch works again at once.
 *
 * Kept inside this one component (rules/engineering.md, "iPhone"). It does nothing at all unless the page is enlarged
 * as a screen changes, and nothing on the first screen. A panel opening over a screen is not a screen change. Only an
 * iPhone can confirm it: a simulated browser obeys the rule, an iPhone may not.
 */
import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router-dom";

/** How long the largest size is held at 1 before the rule goes back as written */
const HOLD_MS = 300;
/** How long after a screen change the size is still watched: on Back, a browser can put the size a screen had when it
 *  was left back onto it a moment after the screen has changed (seen in Chrome, Dec 4 2026) */
const WATCH_MS = 600;
/** The rule as index.html wrote it, read once, before this component ever changes it */
let asWritten: string | null = null;

export default function NormalSize() {
  const { pathname, search } = useLocation();
  const first = useRef(true);
  const mark = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (first.current) { first.current = false; return; }
    const rule = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    if (!rule) return;
    if (asWritten === null) asWritten = rule.content;
    const written = asWritten, view = window.visualViewport;
    // Chrome takes up a changed rule only when the page next lays out (found Dec 4 2026: the rule was back as written,
    // and a pinch stayed dead until something else moved). So each change is followed by a layout of this component's
    // own mark, which has no size and can sit over nothing.
    const state = (content: string) => {
      rule.content = content;
      const m = mark.current;
      if (m) { m.style.width = m.style.width === "1px" ? "0px" : "1px"; void m.offsetWidth; }
    };
    let back: ReturnType<typeof setTimeout> | null = null;
    const bring = () => {
      if ((view?.scale ?? 1) <= 1.01) return;
      if (back) clearTimeout(back); else state(`${written}, maximum-scale=1.0`);
      back = setTimeout(() => { back = null; state(written); }, HOLD_MS);
    };
    bring();
    view?.addEventListener("resize", bring);
    const unwatch = setTimeout(() => view?.removeEventListener("resize", bring), WATCH_MS);
    return () => {
      clearTimeout(unwatch);
      view?.removeEventListener("resize", bring);
      // (only when it was changed: the rule is never written to at normal size)
      if (back) { clearTimeout(back); state(written); }
    };
  }, [pathname, search]);
  return <span ref={mark} aria-hidden="true" style={{ position: "fixed", left: 0, top: 0, width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }} />;
}
