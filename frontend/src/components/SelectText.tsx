/**
 * One of Scout's answers, full screen, to choose the words to copy (Oct 17 2026; Ken: "I see the copy button for a scout
 * message. Can you add a select to copy parts"). In Scout's panel a long press had given "tactile feedback but doesn't
 * actually select anything" (Oct 4); here the words sit alone in a plain box the iPhone selects as it does everywhere:
 * press and hold, drag the handles, Copy. "Copy all" too; Done, the phone's Back or Escape closes it.
 * Dec 9 2026 (Ken: "I still can't select and copy from scouts response."): a "Copy all" the phone refuses now says so,
 * with every word left chosen for the phone's own Copy; and what a long press does here goes to the server's log.
 */
import { useEffect, useRef, useState } from "react";
import useBackToClose from "../hooks/useBackToClose";
import { lockScroll } from "../lib/scrollLock";
import { noSampleText } from "../lib/samples";
import { copyWords, reportCopy, watchPresses } from "../lib/copyWords";

export default function SelectText({ text, onClose }: { text: string; onClose: () => void }) {
  useBackToClose(true, onClose);
  const box = useRef<HTMLTextAreaElement>(null);
  const [copied, setCopied] = useState<"no" | "yes" | "refused">("no");
  useEffect(() => lockScroll(), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    return watchPresses(el, "press-select-screen", { chosen: () => Math.abs((el.selectionEnd ?? 0) - (el.selectionStart ?? 0)) });
  }, []);
  const copyAll = async () => {
    const safe = noSampleText(text);
    if (safe === null) { reportCopy("copy-all", "sample", text.length); return; }
    const went = await copyWords(safe);
    reportCopy("copy-all", went.ok ? (went.how === "old-way" ? "ok-old-way" : "ok") : "refused", safe.length, went.why);
    if (went.ok) { setCopied("yes"); setTimeout(() => setCopied((c) => (c === "yes" ? "no" : c)), 2500); return; }
    // (the phone refused: every word is left chosen, so its own Copy is one tap away)
    setCopied("refused");
    const el = box.current;
    if (el) { try { el.focus({ preventScroll: true }); el.setSelectionRange(0, el.value.length); } catch { /* the words can still be chosen by hand */ } }
  };
  return (
    <div role="dialog" aria-modal="true" aria-label="Choose the words to copy" className="fixed inset-0 z-[400] bg-[#faf8f5] flex flex-col"
      style={{ paddingTop: "env(safe-area-inset-top, 0px)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
      <div className="flex items-center justify-between px-4 border-b border-[#e5ddd0]">
        <p className="text-[15px] text-[#3a3128] py-3">Press and hold to choose words</p>
        <button type="button" onClick={onClose} className="min-h-[44px] min-w-[64px] text-[15px] font-medium text-[#514636]">Done</button>
      </div>
      {/* (read-only: no keyboard comes up, and nothing can be changed — only chosen and copied) */}
      <textarea ref={box} readOnly value={text} aria-label="Scout's answer"
        className="flex-1 w-full resize-none bg-transparent px-4 py-3 text-[17px] leading-relaxed text-[#3a3128] outline-none" />
      <div className="px-4 py-2 border-t border-[#e5ddd0] flex items-center justify-between gap-3">
        <p role="status" className="text-[13px] text-[#6b5d4a]">
          {copied === "refused" ? "This phone wouldn't let Wander copy. Every word is chosen: tap the words, then Copy." : "Drag the handles, then tap Copy."}
        </p>
        <button type="button" onClick={copyAll}
          className="min-h-[44px] px-3 text-[15px] text-[#514636] underline underline-offset-2 whitespace-nowrap">{copied === "yes" ? "✓ Copied all" : "Copy all"}</button>
      </div>
    </div>
  );
}
