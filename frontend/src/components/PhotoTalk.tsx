/**
 * What people say about a shared photo (Batch 222, Dec 2026): reactions as in the iPhone's Messages and a few words under
 * it. Ken (Dec 18 2026): "Write it. And not just heart. Copy the full flexible emoji options in iPhone iMessage. Other than
 * that all your suggestions." Drawn by the full-screen viewer (DayPhotos' PhotoViewer) and on thumbnails; rules in
 * lib/photoNews (pure, tested). The full set (EmojiSheet) loads only when "More emoji" is first tapped.
 */
import { lazy, Suspense, useState } from "react";
import { barEmoji, nextRecents, reactionSummary, pillEmoji, type Reaction } from "../lib/photoNews";
import { firstName } from "../lib/photosPage";
import { writeWords, removeWords, type TripPhoto } from "../lib/tripPhotos";

const EmojiSheet = lazy(() => import("./EmojiSheet"));

// This person's recent emoji beyond Messages' six, kept on this phone (as the keyboard keeps its own)
const RECENT_KEY = "wander:emoji-recent";
export function readRecents(): string[] {
  try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); return Array.isArray(v) ? v.filter((x) => typeof x === "string").slice(0, 3) : []; } catch { return []; }
}
export function keepRecent(emoji: string): void {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(nextRecents(readRecents(), emoji))); } catch { /* private mode: the bar keeps the six */ }
}

/** A smiling face with a small plus, as Messages draws its "add a reaction" button */
export function SmileyPlus({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden>
      <path d="M19.4 10.6A8 8 0 1 1 13.4 4.1" />
      <path d="M8.6 14.2c.9 1.2 2 1.8 3.4 1.8s2.5-.6 3.4-1.8" />
      <circle cx="9.2" cy="10" r=".9" fill="currentColor" stroke="none" /><circle cx="14.8" cy="10" r=".9" fill="currentColor" stroke="none" />
      <path d="M19 2.5v5M16.5 5h5" />
    </svg>
  );
}

/** At the photo's lower right: opens the bar. Once this person has reacted, their emoji in a ring. */
export function ReactButton({ mine, onOpen }: { mine: string | null; onOpen: () => void }) {
  return (
    <button type="button" data-react-button onClick={onOpen} aria-label="React to this photo"
      className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center ${mine ? "border-2 border-[#0a84ff] bg-white/15 text-[22px] leading-none" : "bg-white/15 text-white"}`}>
      {mine || <SmileyPlus />}
    </button>
  );
}

/** The bar over the photo: Messages' six, this person's three recent others, and "More emoji". A tap outside closes it. */
export function ReactionBar({ mine, bottom, onChoose, onClose }: { mine: string | null; bottom: number; onChoose: (emoji: string) => void; onClose: () => void }) {
  const [more, setMore] = useState(false);
  const choose = (e: string) => { keepRecent(e); onChoose(e); };
  return (
    <>
      <button type="button" aria-label="Close the reactions" data-react-backdrop className="absolute inset-0 z-40 bg-black/25 cursor-default" onClick={onClose} />
      <div className="absolute inset-x-0 z-50 flex justify-center px-2 pointer-events-none" style={{ bottom }}>
        <div role="toolbar" aria-label="Reactions" data-react-bar className="pointer-events-auto max-w-full overflow-x-auto flex items-center gap-0.5 rounded-full bg-[#2c2c2e]/95 shadow-[0_6px_24px_rgba(0,0,0,.45)] px-1.5 py-1 motion-safe:animate-[fadeIn_.15s_ease-out]">
          {barEmoji(readRecents()).map((e) => (
            <button key={e} type="button" data-react-emoji={e} aria-label={`React with ${e}`} aria-pressed={mine === e} onClick={() => choose(e)}
              className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[24px] leading-none ${mine === e ? "bg-[#0a84ff]" : "active:bg-white/15"}`}>{e}</button>
          ))}
          <button type="button" data-react-more aria-label="More emoji" onClick={() => setMore(true)} className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-white/80 active:bg-white/15"><SmileyPlus size={22} /></button>
        </div>
      </div>
      {more && (
        <Suspense fallback={<div className="absolute inset-x-0 bottom-0 z-[60] h-24 bg-[#1c1c1e] rounded-t-2xl" aria-live="polite" />}>
          <EmojiSheet mine={mine} onChoose={(e) => { setMore(false); choose(e); }} onClose={() => setMore(false)} />
        </Suspense>
      )}
    </>
  );
}

/** Under the photo: each different emoji once, most used first, its count above one, mine in a ring. A tap: who. */
export function ReactionsRow({ reactions, onOpen }: { reactions: Reaction[]; onOpen: () => void }) {
  const s = reactionSummary(reactions);
  if (!s.length) return null;
  return (
    <button type="button" data-reactions onClick={onOpen} aria-label={`Reactions: ${s.map((x) => `${x.emoji} ${x.count}`).join(", ")}. Tap to see who.`}
      className="flex flex-wrap items-center gap-1.5 min-h-[44px] text-left">
      {s.map((x) => (
        <span key={x.emoji} data-reaction={x.emoji} data-mine={x.mine ? "1" : "0"}
          className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-full bg-white/15 text-[18px] leading-none ${x.mine ? "ring-2 ring-[#0a84ff]" : ""}`}>
          {x.emoji}{x.count > 1 && <span className="text-[13px] text-white/85">{x.count}</span>}
        </span>
      ))}
    </button>
  );
}

/** "Reactions": each person's first name and emoji, newest first */
export function ReactionsSheet({ reactions, onClose }: { reactions: Reaction[]; onClose: () => void }) {
  const newest = [...reactions].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <div className="absolute inset-0 z-[55] flex flex-col justify-end">
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div role="dialog" aria-label="Reactions" data-reactions-sheet className="relative rounded-t-2xl bg-[#1c1c1e] text-white px-4 pt-3" style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}>
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-semibold">Reactions</h2>
          <button type="button" onClick={onClose} className="min-h-[44px] px-1 text-[16px] text-[#0a84ff]">Done</button>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto mt-1">
          {newest.map((r, i) => (
            <li key={`${r.name}-${i}`} className="flex items-center justify-between min-h-[48px] border-t border-white/10 first:border-t-0">
              <span className="text-[16px]">{r.mine ? "You" : firstName(r.name)}</span>
              <span className="text-[24px] leading-none">{r.emoji}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/**
 * The words under a shared photo, oldest first, then (for someone on the trip) the box. The writer removes their own;
 * the photo's taker removes any under their photo. Someone following from home reads what the server sends them.
 */
export const WORDS_MAX = 280;
export function WordsUnder({ photo, canWrite }: { photo: TripPhoto; canWrite: boolean }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [bad, setBad] = useState<string | null>(null);
  const [asking, setAsking] = useState<string | null>(null);   // the words whose removal is being asked
  const [removing, setRemoving] = useState(false);
  const list = photo.words || [];
  const left = WORDS_MAX - Array.from(text).length;
  const send = async () => {
    if (!text.trim() || sending) return;
    setSending(true); setBad(null);
    const ok = await writeWords(photo.id, text);
    setSending(false);
    if (ok) { setText(""); (document.activeElement as HTMLElement | null)?.blur?.(); } else setBad("That didn't send. Try again when you have signal.");
  };
  if (!list.length && !canWrite) return null;
  return (
    <div data-photo-words className="mt-1">
      {list.length > 0 && (
        <ul className="max-h-[26vh] overflow-y-auto overscroll-contain">
          {list.map((w) => (
            <li key={w.id} data-words-line className="py-1 text-[15px] leading-snug">
              {asking === w.id ? (
                <span className="flex flex-wrap items-center gap-x-4">
                  <span className="text-white/90">Remove these words?</span>
                  <button type="button" data-words-remove-yes disabled={removing} className="min-h-[44px] text-[#ff9f8a] font-medium"
                    onClick={async () => { setRemoving(true); const ok = await removeWords(w.id); setRemoving(false); setAsking(null); if (!ok) setBad("That didn't go through. Try again when you have signal."); }}>Remove</button>
                  <button type="button" className="min-h-[44px] text-white/85" onClick={() => setAsking(null)}>Keep</button>
                </span>
              ) : (
                <span className="flex items-start gap-2">
                  <span className="flex-1 min-w-0 break-words"><span className="font-semibold">{w.mine ? "You" : firstName(w.name)}</span>{"  "}<span className="text-white/90 whitespace-pre-wrap">{w.words}</span></span>
                  {(w.mine || photo.mine) && <button type="button" data-words-remove onClick={() => setAsking(w.id)} className="shrink-0 -my-2 min-h-[44px] text-[13px] text-white/60 underline underline-offset-2">Remove</button>}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {canWrite && (
        <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-center gap-2 mt-1">
          <input data-words-box value={text} enterKeyHint="send" placeholder="Say something about this photo" aria-label="Say something about this photo"
            onChange={(e) => { setBad(null); setText(Array.from(e.target.value).slice(0, WORDS_MAX).join("")); }}
            className="flex-1 min-w-0 min-h-[44px] rounded-full bg-white/15 px-4 text-[16px] text-white placeholder:text-white/60 outline-none focus:bg-white/20" />
          <button type="submit" data-words-send disabled={!text.trim() || sending} className="min-h-[44px] px-1.5 text-[16px] font-semibold text-[#5eb1ff] disabled:text-white/35">{sending ? "Sending…" : "Send"}</button>
        </form>
      )}
      {canWrite && left <= 20 && <p className="text-[12px] text-white/60 mt-0.5">{left === 1 ? "1 character left" : `${left} characters left`}</p>}
      {bad && <p role="status" className="text-[13px] text-[#ffb4a0] mt-0.5">{bad}</p>}
    </div>
  );
}

/** A thumbnail's upper right: up to three different emoji on a small white pill, as Messages stacks them. No count. */
export function ReactionPill({ reactions }: { reactions?: Reaction[] }) {
  const e = pillEmoji(reactions || []);
  if (!e.length) return null;
  return <span data-pill aria-hidden className="absolute right-1 top-1 flex items-center rounded-full bg-white px-1 py-[1px] text-[12px] leading-[16px] shadow-[0_1px_3px_rgba(0,0,0,.3)]">{e.join("")}</span>;
}
