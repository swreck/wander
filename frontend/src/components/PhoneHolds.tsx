/**
 * "With no signal" (Batch 263): one sheet that says what this phone has for the person signed in, and when it was
 * brought up to date. Nothing to set up: the keeper (lib/phoneKeeper.ts) does it whenever Wander is open with signal.
 * Opened by `wander:phone-holds`: the no-signal line at the foot of the screen, Scout's no-signal lines, Settings, and
 * Scout's own button. Each row is one line and a tap to its screen, shown only when it is true. Mounted once, in App.
 */
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import useBackToClose from "../hooks/useBackToClose";
import { lockScroll } from "../lib/scrollLock";
import { PHONE_HOLDS, PHONE_KEPT, phoneKept } from "../lib/phoneKeeper";
import { papersOnPhone, heldOf } from "../lib/keptPapers";
import { savedBorderCopies } from "../lib/borderCopy";
import { savedCopy } from "../lib/tripNotes";
import { savedGuideData } from "../lib/guideData";
import { todayPath } from "../lib/todayPath";

const INK = "#3a3128", QUIET = "#6b5d4a";

/** "today at 6:10 PM", "yesterday at 9:02 AM", "Thu, Dec 31 at 6:10 PM" */
export function whenWords(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const day = (x: Date) => x.toDateString();
  const y = new Date(now); y.setDate(y.getDate() - 1);
  if (day(d) === day(now)) return `today at ${time}`;
  if (day(d) === day(y)) return `yesterday at ${time}`;
  return `${d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })} at ${time}`;
}

type Holds = { at: string | null; plan: boolean; notes: number; papers: number; papersOf: number; border: number; borderId: string | null; phrases: boolean };
async function readHolds(tripId: string): Promise<Holds> {
  const k = phoneKept(tripId);
  // (the same list Notes draws with no signal, the ones for immigration among them: the sheet said 4 where Notes then
  // listed 5; Batch 263's fresh reader)
  const list = (await papersOnPhone(tripId).catch(() => null))?.papers || [];
  const forBorder = (await savedBorderCopies(tripId).catch(() => [])).filter((c) => list.some((p) => p.id === c.id));
  const papersOf = list.length;
  // (counted from what the phone really holds, never from what was meant to be kept)
  const papers = papersOf ? await heldOf(tripId, list).catch(() => 0) : 0;
  return {
    at: k?.at || null,
    plan: !!savedGuideData(tripId),
    notes: (savedCopy(tripId)?.notes || []).filter((n) => n.mine).length,
    papers: Math.min(papers, papersOf), papersOf, border: new Set(forBorder.map((c) => c.id)).size, borderId: forBorder[0]?.id || null,
    phrases: !!k?.phrases,
  };
}

function Row({ label, onTap, testid }: { label: string; onTap: () => void; testid: string }) {
  return (
    <button type="button" onClick={onTap} data-holds-row={testid}
      className="w-full min-h-[52px] py-2.5 flex items-center justify-between gap-3 text-left border-t border-[#e8e1d6]">
      <span className="min-w-0 text-[16px] leading-snug" style={{ color: INK }}>{label}</span>
      <span aria-hidden style={{ color: QUIET }}>›</span>
    </button>
  );
}

function Sheet({ onClose }: { onClose: () => void }) {
  useBackToClose(true, onClose);
  useEffect(() => lockScroll(), []);
  const navigate = useNavigate();
  const tripId = (() => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } })();
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine !== false);
  const [h, setH] = useState<Holds | null>(null);
  const load = useCallback(() => { if (tripId) void readHolds(tripId).then(setH); }, [tripId]);
  useEffect(() => {
    load();
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener(PHONE_KEPT, load);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => { window.removeEventListener(PHONE_KEPT, load); window.removeEventListener("online", on); window.removeEventListener("offline", off); };
  }, [load]);
  // (a row's screen comes up with Scout and the sheet out of its way: both take their Back steps off first, then the
  // screen opens, so the phone's Back afterwards goes where it did before)
  const go = (path: string, then?: () => void) => {
    onClose();
    window.dispatchEvent(new Event("wander-close-chat"));
    setTimeout(() => { navigate(path); then?.(); }, 350);
  };
  const toPapers = () => {
    // (Notes' papers list, below the notes: found once Notes has drawn it)
    let tries = 0;
    const find = () => { const el = document.getElementById("papers-list"); if (el) el.scrollIntoView({ block: "start" }); else if (tries++ < 30) setTimeout(find, 100); };
    setTimeout(find, 150);
  };
  // (the paper for immigration, at its own row in that list when the list shows it: one tap from there opens it)
  const toBorderPaper = () => {
    let tries = 0;
    const find = () => {
      const list = document.getElementById("papers-list");
      const row = h?.borderId ? document.getElementById(`paper-${h.borderId}`) : null;
      if (row) row.scrollIntoView({ block: "center" }); else if (list) list.scrollIntoView({ block: "start" }); else if (tries++ < 30) setTimeout(find, 100);
    };
    setTimeout(find, 150);
  };
  const first = !h ? "" : h.at
    ? (online ? `Nothing to set up. This phone keeps these, and brought them up to date ${whenWords(h.at)}.` : `This phone has these, saved ${whenWords(h.at)}.`)
    : (online ? "Wander is copying these to this phone now." : "This phone has these.");
  return (
    <div className="fixed inset-0 z-[96]" data-phone-holds>
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-black/30 touch-none" />
      <div role="dialog" aria-label="With no signal" className="absolute inset-x-0 bottom-0 max-h-[82vh] overflow-y-auto overscroll-contain rounded-t-2xl bg-[#faf8f5] px-4 pt-2"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 20px)" }}>
        <div aria-hidden className="mx-auto mb-2 h-[5px] w-[38px] rounded-full bg-[#d6ccbd]" />
        <div className="flex items-center justify-between min-h-[44px]">
          <h2 className="text-[17px] font-medium" style={{ color: INK }}>With no signal</h2>
          <button type="button" onClick={onClose} className="min-h-[44px] px-2 -mr-2 text-[15px]" style={{ color: "#514636" }}>Close</button>
        </div>
        {h && <>
          <p data-holds-first className="text-[15px] leading-snug mb-3" style={{ color: INK }}>{first}</p>
          <div>
            {h.plan && <Row testid="plan" label="The plan: every day from today on" onTap={() => go(todayPath())} />}
            <Row testid="notes" label={h.notes ? `Your notes: ${h.notes}. Write new ones any time; they're sent when there's signal.` : "Your notes. Write one any time; it's sent when there's signal."} onTap={() => go("/notes")} />
            {h.papersOf > 0 && <Row testid="papers" label={h.papers >= h.papersOf ? `Your papers: ${h.papers}` : `Your papers: ${h.papers} of ${h.papersOf} so far`} onTap={() => go("/notes", toPapers)} />}
            {h.border > 0 && <Row testid="border" label={h.border === 1 ? "One of them is for immigration" : `${h.border} of them are for immigration`} onTap={() => go("/notes", toBorderPaper)} />}
            {h.phrases && <Row testid="phrases" label="The phrase card" onTap={() => { onClose(); window.dispatchEvent(new Event("wander-close-chat")); setTimeout(() => window.dispatchEvent(new CustomEvent("wander-open-phrases", { detail: { tripId } })), 350); }} />}
          </div>
          <p data-holds-last className="text-[14px] leading-snug mt-3 pt-3 border-t border-[#e8e1d6]" style={{ color: QUIET }}>These need signal: Scout's answers, passport and visa details, maps, and most photos.</p>
        </>}
      </div>
    </div>
  );
}

export default function PhoneHolds() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(PHONE_HOLDS, show);
    return () => window.removeEventListener(PHONE_HOLDS, show);
  }, []);
  const close = useCallback(() => setOpen(false), []);
  return open ? <Sheet onClose={close} /> : null;
}
