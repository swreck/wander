/**
 * Copying Scout's words, and telling the server's log how it went on a real phone (Dec 9 2026; Ken, for the third time:
 * "I still can't select and copy from scouts response."). Copy and "Copy all" used to fail with nothing shown and nothing
 * recorded, and a long press that chose nothing left no trace either, so the cause could not be read from his phone.
 * Here: one way to copy that tries the phone's clipboard and then the older way, and says which worked or why neither
 * did; and a watcher that records what a long press on the words did. Numbers and short words only (lib/phoneReport),
 * never anyone's words.
 */
import { phoneReport } from "./phoneReport";

const WHY = ["NotAllowedError", "SecurityError", "TypeError", "NotFoundError", "DataError", "no-clipboard"];
const homeScreen = () => {
  try { return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true; } catch { return false; }
};

/** Copy the words. ok: they are on the clipboard. how: which way worked. why: what the clipboard said when it refused. */
export async function copyWords(text: string): Promise<{ ok: boolean; how: "clipboard" | "old-way" | "none"; why: string }> {
  let why = "no-clipboard";
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return { ok: true, how: "clipboard", why: "" }; }
  } catch (e) {
    const name = (e as { name?: string } | null)?.name || "";
    why = WHY.includes(name) ? name : "other";
  }
  // (the older way: a box that is never seen, its words chosen, the browser's own copy command)
  let box: HTMLTextAreaElement | null = null;
  try {
    box = document.createElement("textarea");
    box.value = text;
    box.readOnly = true;
    box.setAttribute("aria-hidden", "true");
    box.style.cssText = "position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px";
    document.body.appendChild(box);
    box.select();
    box.setSelectionRange(0, text.length);
    if (document.execCommand("copy")) return { ok: true, how: "old-way", why };
  } catch { /* neither way: the caller shows the words to choose by hand */ }
  finally { box?.remove(); }
  return { ok: false, how: "none", why };
}

/** One line in the server's log for a tap on Copy, "Copy all" or Select */
export function reportCopy(act: "copy" | "copy-all" | "select", result: "ok" | "ok-old-way" | "refused" | "sample" | "opened", chars: number, why = ""): void {
  phoneReport("scout-copy", { act, result, chars, home: homeScreen(), ...(why ? { why } : {}) });
}

/**
 * Watch for a long press on words inside `el` and record what it did: whether words ended up chosen, whether the phone
 * allows choosing them there at all, whether the keyboard was up and went down, whether the screen was redrawn or the
 * words slid or left the page under the finger. It changes nothing on screen. Eight lines per watch at most.
 *   only: which touches count (the conversation: only an answer's words)
 *   chosen: how many characters are chosen now (the conversation: the page's selection; the Select screen: its box's)
 *   draws: how many times the screen around the words has been drawn so far
 */
export function watchPresses(el: HTMLElement, act: "press" | "press-select-screen", o: { only?: (t: Element) => boolean; chosen: () => number; draws?: () => number; typingBox?: () => Element | null }): () => void {
  let sent = 0;
  let p: { at: number; x: number; y: number; target: Element; top: number; kb: boolean; draws: number; vv: number; far: number; word: string; was: string } | null = null;
  const typing = () => { const b = o.typingBox?.(); return !!b && document.activeElement === b; };
  const onVv = () => { if (p) p.vv++; };
  // (which words are chosen on the page, as a mark to compare: a press that leaves an older choice standing reads
  // "selected" too. Ken, Dec 9 2026: "It seems to work on plain text but not bold text in this screen.")
  const mark = () => {
    try { const s = window.getSelection(); return s && s.rangeCount && !s.isCollapsed ? `${s.toString().length}:${s.anchorOffset}:${s.focusOffset}:${(s.anchorNode?.textContent || "").length}` : ""; } catch { return ""; }
  };
  // (the kind of word under the finger, never the word: both bold runs on Ken's screen were dates and times)
  const kindAt = (x: number, y: number) => {
    try {
      const r = (document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint?.(x, y);
      const text = r?.startContainer.nodeType === 3 ? r.startContainer.textContent || "" : "";
      if (!r || !text) return "?";
      const from = text.lastIndexOf(" ", r.startOffset - 1) + 1, to = text.indexOf(" ", r.startOffset);
      const w = text.slice(from, to < 0 ? undefined : to);
      if (/^\W*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|mon|tue|wed|thu|fri|sat|sun)[a-z]*\W*$/i.test(w) || /\d:\d\d|^\W*[ap]m\W*$/i.test(w)) return "date";
      return /\d/.test(w) ? "num" : "word";
    } catch { return "?"; }
  };
  const start = (e: TouchEvent) => {
    p = null;
    const t = e.target instanceof Element ? e.target : null;
    if (!t || e.touches.length !== 1 || (o.only && !o.only(t))) return;
    const x = e.touches[0].clientX, y = e.touches[0].clientY;
    p = { at: Date.now(), x, y, target: t, top: t.getBoundingClientRect().top, kb: typing(), draws: o.draws?.() ?? 0, vv: 0, far: 0, word: kindAt(x, y), was: mark() };
  };
  const move = (e: TouchEvent) => {
    if (!p || !e.touches[0]) return;
    p.far = Math.max(p.far, Math.hypot(e.touches[0].clientX - p.x, e.touches[0].clientY - p.y));
  };
  const end = (cancel: boolean) => () => {
    const was = p;
    p = null;
    if (!was || sent >= 8) return;
    const ms = Date.now() - was.at;
    // (a tap or a scroll is not a long press; an iPhone taking the touch over for its own menu cancels it at about half a second)
    if (ms < 350 || was.far > 14) return;
    sent++;
    // (a moment later: the phone draws its handles and menu after the finger lifts)
    setTimeout(() => {
      let us = "?", callout = "?";
      try {
        const cs = getComputedStyle(was.target) as CSSStyleDeclaration & { webkitUserSelect?: string; webkitTouchCallout?: string };
        us = cs.webkitUserSelect || cs.userSelect || "?";
        callout = cs.webkitTouchCallout || "?";
      } catch { /* left as unknown */ }
      const here = was.target.isConnected;
      const sel = o.chosen();
      // (bold: the pressed words are bold. changed: this press chose something new. selBold: what is chosen starts in
      // bold. rects: how many pieces the phone has to draw the choice with; none means chosen with nothing to see)
      let selBold = false, rects = 0;
      try {
        const s = window.getSelection();
        if (s && s.rangeCount && !s.isCollapsed) {
          selBold = !!s.anchorNode?.parentElement?.closest("strong, b, th");
          rects = Math.min(99, s.getRangeAt(0).getClientRects().length);
        }
      } catch { /* left as none */ }
      phoneReport("scout-copy", {
        bold: !!was.target.closest("strong, b, th"), word: was.word, changed: mark() !== was.was, selBold, rects,
        act, result: sel > 0 ? "selected" : "nothing", sel, ms, moved: Math.round(was.far), cancel,
        us: ["auto", "text", "none", "all", "contain"].includes(us) ? us : "?", callout: ["default", "none"].includes(callout) ? callout : "?",
        kb: was.kb, kbEnd: typing(), vv: was.vv, draws: (o.draws?.() ?? 0) - was.draws, gone: !here,
        slid: here ? Math.round(was.target.getBoundingClientRect().top - was.top) : 0,
        on: was.target.closest("a") ? "link" : was.target.closest("button") ? "button" : "words", home: homeScreen(),
      });
    }, 400);
  };
  const up = end(false), cancelled = end(true);
  el.addEventListener("touchstart", start, { passive: true });
  el.addEventListener("touchmove", move, { passive: true });
  el.addEventListener("touchend", up, { passive: true });
  el.addEventListener("touchcancel", cancelled, { passive: true });
  const vv = window.visualViewport;
  vv?.addEventListener("resize", onVv);
  vv?.addEventListener("scroll", onVv);
  return () => {
    el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move);
    el.removeEventListener("touchend", up); el.removeEventListener("touchcancel", cancelled);
    vv?.removeEventListener("resize", onVv); vv?.removeEventListener("scroll", onVv);
  };
}
