/**
 * The full set of emoji, as the iPhone's emoji keyboard lays it out (Batch 222; Ken, Dec 18 2026: "Copy the full flexible
 * emoji options in iPhone iMessage."): a search box, then the keyboard's groups in its order with its headings, eight
 * across, and the group buttons along the bottom. Every fully-qualified emoji of Unicode Emoji 15.1, without skin-tone
 * forms (data/emoji.json, made by trip-data/session-tools/december/make-emoji-json.mjs). This module and its data load only
 * when "More emoji" is first tapped (PhotoTalk's lazy import), so Wander's first load does not grow.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import EMOJI from "../data/emoji.json";
import { emojiMatch } from "../lib/photoNews";

type E = { e: string; n: string; g: string };
const ALL = EMOJI as E[];
// (the keyboard's groups, in its order, each with the emoji its button shows)
const GROUPS: { g: string; icon: string }[] = [
  { g: "Smileys & People", icon: "😀" }, { g: "Animals & Nature", icon: "🐻" }, { g: "Food & Drink", icon: "🍔" }, { g: "Activity", icon: "⚽" },
  { g: "Travel & Places", icon: "🚗" }, { g: "Objects", icon: "💡" }, { g: "Symbols", icon: "🔣" }, { g: "Flags", icon: "🏳️" },
];

export default function EmojiSheet({ onChoose, onClose, mine }: { onChoose: (emoji: string) => void; onClose: () => void; mine?: string | null }) {
  const [typed, setTyped] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const found = useMemo(() => (typed.trim() ? emojiMatch(ALL, typed) : null), [typed]);
  const byGroup = useMemo(() => GROUPS.map(({ g }) => ({ g, list: ALL.filter((x) => x.g === g) })), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", k, true);
    return () => window.removeEventListener("keydown", k, true);
  }, [onClose]);
  const cell = (x: E) => (
    <button key={x.e} type="button" onClick={() => onChoose(x.e)} aria-label={x.n} title={x.n}
      className={`aspect-square flex items-center justify-center rounded-lg text-[28px] leading-none active:bg-white/15 ${mine === x.e ? "bg-[#0a84ff]/35" : ""}`}>{x.e}</button>
  );
  const jump = (g: string) => {
    setTyped("");
    requestAnimationFrame(() => { const el = list.current?.querySelector<HTMLElement>(`[data-emoji-group="${g}"]`); if (el && list.current) list.current.scrollTo({ top: el.offsetTop - 4 }); });
  };
  return (
    <div className="absolute inset-0 z-[60] flex flex-col justify-end" data-emoji-sheet>
      <button type="button" aria-label="Close the emoji" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div role="dialog" aria-label="All emoji" className="relative rounded-t-2xl bg-[#1c1c1e] text-white flex flex-col" style={{ height: "min(62%, 520px)", paddingBottom: "env(safe-area-inset-bottom, 0px)" }}>
        <div className="flex items-center gap-2 px-3 pt-2.5 pb-2">
          <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder="Search emoji" aria-label="Search emoji" type="search" enterKeyHint="search"
            className="flex-1 min-w-0 min-h-[40px] rounded-xl bg-white/15 px-3 text-[16px] text-white placeholder:text-white/55 outline-none" />
          <button type="button" onClick={onClose} className="min-h-[44px] px-1.5 text-[16px] text-[#0a84ff]">Done</button>
        </div>
        <div ref={list} className="flex-1 overflow-y-auto overscroll-contain px-2" data-emoji-list>
          {found ? (
            found.length ? <div className="grid grid-cols-8 gap-0.5 pb-3">{found.map(cell)}</div>
              : <p data-emoji-none className="text-[15px] text-white/70 px-2 py-6 text-center">No emoji with that name.</p>
          ) : byGroup.map(({ g, list: l }) => (
            <section key={g} data-emoji-group={g} className="pb-2">
              <h3 className="text-[12px] font-semibold uppercase tracking-wide text-white/55 px-1.5 pt-2 pb-1">{g}</h3>
              <div className="grid grid-cols-8 gap-0.5" style={{ contentVisibility: "auto", containIntrinsicSize: `auto ${Math.ceil(l.length / 8) * 44}px` } as CSSProperties}>{l.map(cell)}</div>
            </section>
          ))}
        </div>
        <nav aria-label="Emoji groups" className="flex justify-between px-2 py-1 border-t border-white/10">
          {GROUPS.map(({ g, icon }) => (
            <button key={g} type="button" onClick={() => jump(g)} aria-label={g} className="min-w-[36px] min-h-[40px] text-[20px] opacity-80 active:opacity-100">{icon}</button>
          ))}
        </nav>
      </div>
    </div>
  );
}
