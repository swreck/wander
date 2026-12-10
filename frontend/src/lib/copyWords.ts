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
  let p: { at: number; x: number; y: number; target: Element; top: number; kb: boolean; draws: number; vv: number; far: number; word: string; was: string; fresh: number } | null = null;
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
    p = { at: Date.now(), x, y, target: t, top: t.getBoundingClientRect().top, kb: typing(), draws: o.draws?.() ?? 0, vv: 0, far: 0, word: kindAt(x, y), was: mark(), fresh: letGoes };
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
      // bold or holds bold; a bold word sits in a box of its own and the phone's choice may begin just outside it.
      // rects: how many pieces the phone has to draw the choice with. It does NOT say the choice was drawn: on Ken's
      // phone, Dec 10 2026, bold words were chosen with rects and nothing showed; see ChatBubble's inline().
      // fresh: an older choice was let go during this press, see freshPress)
      let selBold = false, rects = 0;
      try {
        const s = window.getSelection();
        if (s && s.rangeCount && !s.isCollapsed) {
          const r = s.getRangeAt(0);
          selBold = !!s.anchorNode?.parentElement?.closest("strong, b, th") || !!r.cloneContents().querySelector("strong, b");
          rects = Math.min(99, r.getClientRects().length);
        }
      } catch { /* left as none */ }
      phoneReport("scout-copy", {
        bold: !!was.target.closest("strong, b, th"), word: was.word, changed: mark() !== was.was, selBold, fresh: letGoes > was.fresh, rects,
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

/** How many older choices freshPress has let go, so a press's report can say whether it was one of them */
let letGoes = 0;

/**
 * A long press on an answer chooses the word under the finger, whatever came before (Dec 10 2026). Two things an
 * iPhone does stood in the way, both seen in the simulator, on a bare page in Safari too, and both in Ken's record of
 * Dec 9 ("I still can't select and copy from scouts response." · "It seems to work on plain text but not bold text in
 * this screen."):
 *   1. While a box is being typed in, the phone chooses nothing from a press on words outside it. Scout opens with
 *      the keyboard up, so that was most first presses. Putting the keyboard away during the press doesn't help: the
 *      phone has decided by the time the finger lands, it drops a choice made before the finger lifts, and with the
 *      keyboard gone early the panel moves from under the finger, whose lift then lands on the page behind and folds
 *      Scout down.
 *      Here: the press is left to the phone (from the Home Screen it puts the keyboard away itself), and a moment
 *      after the finger lifts Wander chooses the pressed word. The phone draws it with its handles; a tap on it
 *      brings the phone's Copy menu.
 *   2. With a word already chosen, a press on the line directly above or below it chooses nothing new: the older
 *      choice stays and its Copy menu goes. Scout's bold dates sat on the line above the word he had chosen.
 *      Here: once a finger has rested a quarter second on other words, the older choice is let go, and the phone
 *      chooses the word under the finger as on a first press. A finger on the chosen words or on one of the choice's
 *      two handles leaves the choice alone.
 * A tap or a scroll changes nothing.
 * A third cause is not handled here: Ken, later on Dec 10, with both of these live: "The text in red does not select:
 * you hold, fell the haptic (so something is registering), but the text does not select." The red text was a bold
 * date. The phone had chosen it and drew nothing, because of how an answer's words were laid out; the fix and its
 * reason are at ChatBubble's inline() and renderMarkdown().
 *   only: which touches count (the conversation: only an answer's words)
 *   typingBox: the box whose keyboard may be up
 */
export function freshPress(el: HTMLElement, o: { only?: (t: Element) => boolean; typingBox?: () => HTMLElement | null } = {}): () => void {
  let rest = 0, own = 0, sent = 0;
  let p: { x: number; y: number; at: number; far: number; typing: boolean; older: boolean; caret: Range | null } | null = null;
  const box = () => o.typingBox?.() ?? null;
  // (how far a point is from a handle's stem, the thin line from its dot through the line of words)
  const toStem = (x: number, y: number, sx: number, top: number, bottom: number) => Math.hypot(x - sx, y - Math.max(top, Math.min(bottom, y)));
  // (words chosen in `el` that the finger is neither on nor holding by a handle)
  const olderChoice = (x: number, y: number) => {
    const s = window.getSelection();
    if (!s || s.isCollapsed || !s.rangeCount || !s.anchorNode || !el.contains(s.anchorNode)) return false;
    const rects = [...s.getRangeAt(0).getClientRects()].filter((r) => r.width > 0);
    if (!rects.length) return false;
    const first = rects[0], last = rects[rects.length - 1];
    if (rects.some((r) => x >= r.left - 2 && x <= r.right + 2 && y >= r.top && y <= r.bottom)) return false;
    // (a handle: a dot above the first letter or below the last, on a stem. The dot gets a finger's width, the stem 10)
    if (Math.hypot(x - first.left, y - (first.top - 8)) < 22 || toStem(x, y, first.left, first.top - 8, first.bottom) < 10) return false;
    if (Math.hypot(x - last.right, y - (last.bottom + 8)) < 22 || toStem(x, y, last.right, last.top, last.bottom + 8) < 10) return false;
    return true;
  };
  // (the word around a spot in the words; a time or an amount stays whole: "6:00", "1,200")
  const wordAt = (r: Range): Range | null => {
    const t = r.startContainer;
    if (t.nodeType !== 3 || !t.isConnected || !el.contains(t)) return null;
    const s = t.textContent || "";
    const digit = (i: number) => i >= 0 && i < s.length && /\d/.test(s[i]);
    const part = (i: number) => i >= 0 && i < s.length && (/[\p{L}\p{N}'’]/u.test(s[i]) || (/[:.,]/.test(s[i]) && digit(i - 1) && digit(i + 1)));
    let from = r.startOffset;
    if (!part(from)) { if (part(from - 1)) from--; else return null; }
    let to = from + 1;
    while (part(from - 1)) from--;
    while (part(to)) to++;
    const w = document.createRange();
    w.setStart(t, from); w.setEnd(t, to);
    return w;
  };
  const start = (e: TouchEvent) => {
    window.clearTimeout(rest); window.clearTimeout(own);
    p = null;
    try {
      const t = e.target instanceof Element ? e.target : null;
      if (!t || e.touches.length !== 1 || (o.only && !o.only(t)) || t.closest("a, button")) return;
      const x = e.touches[0].clientX, y = e.touches[0].clientY;
      const typing = !!box() && document.activeElement === box();
      const older = olderChoice(x, y);
      if (!typing && !older) return;
      const caret = typing ? (document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null }).caretRangeFromPoint?.(x, y) ?? null : null;
      const mine = p = { x, y, at: Date.now(), far: 0, typing, older, caret };
      rest = window.setTimeout(() => {
        if (p !== mine || mine.far > 8) return;
        try {
          if (mine.older) { window.getSelection()?.removeAllRanges(); letGoes++; }
        } catch { /* the phone does as it did before */ }
      }, 250);
    } catch { /* the phone does as it did before */ }
  };
  const move = (e: TouchEvent) => {
    if (p && e.touches[0]) p.far = Math.max(p.far, Math.hypot(e.touches[0].clientX - p.x, e.touches[0].clientY - p.y));
  };
  // (the finger up; or, "cancelled", the phone taking the touch for itself with the finger still down, so longer)
  const end = (after: number) => () => {
    const was = p;
    p = null;
    window.clearTimeout(rest);
    if (!was || !was.typing || !was.caret || was.far > 8 || Date.now() - was.at < 450) return;
    // (in Safari the keyboard stays up through the press; nothing can be chosen until it goes)
    try { if (document.activeElement === box()) box()?.blur(); } catch { /* as before */ }
    own = window.setTimeout(() => {
      try {
        const s = window.getSelection();
        // (the phone chose after all, or the person went back to typing)
        if (!s || !s.isCollapsed || document.activeElement === box()) return;
        const w = wordAt(was.caret!);
        if (w) { s.removeAllRanges(); s.addRange(w); }
        if (sent++ < 8) phoneReport("scout-copy", { act: "press-own", result: w ? "selected" : "nothing", sel: w ? w.toString().length : 0, kb: true, home: homeScreen() });
      } catch { /* nothing chosen, as before */ }
    }, after);
  };
  const up = end(450), cancelled = end(900);
  el.addEventListener("touchstart", start, { passive: true });
  el.addEventListener("touchmove", move, { passive: true });
  el.addEventListener("touchend", up, { passive: true });
  el.addEventListener("touchcancel", cancelled, { passive: true });
  return () => {
    window.clearTimeout(rest); window.clearTimeout(own);
    el.removeEventListener("touchstart", start); el.removeEventListener("touchmove", move);
    el.removeEventListener("touchend", up); el.removeEventListener("touchcancel", cancelled);
  };
}
