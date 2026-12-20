/**
 * The bar grows (Batch 224, start-simple-plan.md; behind lib/startSimple). Ken (Dec 18 2026): "It's ridiculous that you
 * tell me people have a limited UI until they need the rest of the functions with no idea how they indicate they need
 * the rest!!!" So: Home, Today and Scout always; Notes, Budget, Convert and Phrases join a person's bar as lib/barFor
 * says, and until all four have, the bar ends with More, which lists the rest the way an iPhone's own apps do. A thing
 * opened from More stays on the bar from then on. A button that joins is said once, in one line above the bar.
 * Everything here is drawn inside BottomNav (the iPhone rule: what is fixed to the screen's foot lives in one place).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../lib/api";
import { savedGuideData, guideData, PLAN_ARRIVED } from "../lib/guideData";
import { savedCopy } from "../lib/tripNotes";
import { ownCityDays } from "../lib/cityFor";
import { savedLedger } from "../lib/expenses";
import { barFor, barOnFirstDay, moreFor, arrivalLine, heldInWander, MORE_ROWS, type BarKey, type MoreKey, type Offered, type TripLists } from "../lib/barFor";
import { useUsed, usedNow, markUsed, markTold } from "../lib/used";
import { START_SIMPLE } from "../lib/startSimple";
import useBackToClose from "../hooks/useBackToClose";
import { BAR_ICON, BAR_LABEL, BAR_SLOT, barTone, barWeight } from "./barSlot";

/** Asked by More's rows, and by Scout's tips: the components that own each sheet open it */
export const OPEN_CONVERT = "wander:open-convert";
export const OPEN_PHRASES = "wander:open-phrases-bar";

const tripIdNow = () => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };
// (the phone's own date, as Home's card counts "You join the trip in N days" and Convert opens on today's money)
const phoneDate = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** Whether a card or sheet fixed to the screen reaches the foot of the screen, where the bar's line would show */
function footCovered(): boolean {
  const foot = window.innerHeight - 220;
  for (const el of document.querySelectorAll<HTMLElement>("[data-floating-ask], [data-visit-ask], [data-trip-alert], [role='dialog'], [role='alertdialog'], [data-more-sheet]")) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0 || r.bottom <= foot || r.top >= window.innerHeight) continue;
    // (only what floats: an ask drawn in the page's own flow scrolls under the line)
    for (let a: HTMLElement | null = el; a && a !== document.body; a = a.parentElement) if (getComputedStyle(a).position === "fixed") return true;
  }
  return false;
}

type Facts = { today: string; first: string | null; last: string | null; country: string | null; noteSeen: boolean };
const NO_FACTS: Facts = { today: "", first: null, last: null, country: null, noteSeen: false };
/** What the bar needs from this phone's copy of the trip: today on the phone, the person's own first day, the
 *  trip's last, their first country, and whether a note of theirs is in this phone's copy of the notes */
function factsOf(tripId: string | null, me: string | null | undefined): Facts {
  const copy = tripId ? savedGuideData(tripId) : null;
  const dates = (copy?.days || []).map((d) => String(d.date).slice(0, 10)).sort();
  const own = copy?.status?.mine;
  const mine = copy ? ownCityDays(copy, me, (copy.days || []).map((d) => ({ date: String(d.date).slice(0, 10), cityId: d.cityId }))) : null;
  const firstCity = mine?.[0] ? copy!.trip.cities.find((c) => c.id === mine[0].cityId) : null;
  const firstCountry = (firstCity?.country || copy?.trip.cities.find((c) => c.id === copy.days.find((d) => String(d.date).slice(0, 10) === (own?.from || dates[0]))?.cityId)?.country || "").trim();
  return {
    today: phoneDate(),
    first: copy ? own?.from || dates[0] || null : null,
    last: dates[dates.length - 1] || null,
    country: firstCountry || null,
    noteSeen: !!tripId && !!savedCopy(tripId)?.notes.some((n) => n.mine),
  };
}

/** The bar's buttons and More's rows for the person signed in */
export function useSimpleBar({ id, me, planner, following, path }: { id: string | null; me: string | null | undefined; planner: boolean; following: { scout: boolean } | null; path: string }) {
  const used = useUsed(id);
  const [tripId, setTripId] = useState<string | null>(tripIdNow);
  const [facts, setFacts] = useState<Facts>(() => (START_SIMPLE ? factsOf(tripIdNow(), me) : NO_FACTS));
  // (Convert and Phrases say whether the trip offers them now: their own rules, ConvertCard and PhraseCard)
  const [offered, setOffered] = useState<Offered>({ convert: false, phrases: false });
  // (with the switch off, none of this runs: the bar is exactly as it was)
  useEffect(() => {
    if (!START_SIMPLE) return;
    let live = true;
    const t = tripIdNow();
    setTripId(t);
    setFacts(factsOf(t, me));
    if (t) guideData(t).then(() => { if (live) setFacts(factsOf(t, me)); }).catch(() => { /* the phone's copy */ });
    // (a trip noted after the bar first looked, as on the first Home after a Face ID sign-in into a Home Screen app with no
    // copy of the plan: the bar read the phone's copy before Home had fetched it and kept no first day, so Convert and
    // Phrases stayed off. It reads the first day again once the plan is here; Batch 232o)
    const onChange = () => {
      const n = tripIdNow(); setTripId(n); setFacts(factsOf(n, me));
      if (n) guideData(n).then(() => { if (live && tripIdNow() === n) setFacts(factsOf(n, me)); }).catch(() => { /* the phone's copy */ });
    };
    window.addEventListener("wander:data-changed", onChange);
    // (and when the plan reaches a phone that had been refused it, with no tap: Convert and Phrases come with the person's
    // own first day. Batch 232p; reader-13, Batch 232o's 3d: the bar stayed short until something else redrew it)
    window.addEventListener(PLAN_ARRIVED, onChange);
    return () => { live = false; window.removeEventListener("wander:data-changed", onChange); window.removeEventListener(PLAN_ARRIVED, onChange); };
  }, [path, me]);
  // Budget is used on any visit to it
  useEffect(() => { if (START_SIMPLE && (path === "/money" || path.startsWith("/money/"))) markUsed("budget"); }, [path]);
  // What they already have in Wander counts as used (lib/barFor heldInWander, Q1): a note of theirs on any trip, a payment
  // they added on any trip. This phone's copies first; else asked once per open, trip by trip, read only, until found.
  // A find is kept as used and never asked again. A planner's Budget is on the bar already, so it is never asked. What
  // they already had is not news: it is marked as said, so the line above the bar never announces it (Q5: nothing is said
  // at the switch's flip).
  const asked = useRef<string | null>(null);
  useEffect(() => {
    if (!START_SIMPLE || !id || !tripId || following) return;
    const need = { notes: !used.notes, budget: !used.budget && !planner };
    if (!need.notes && !need.budget) return;
    const found = { notes: false, budget: false };
    const take = (h: { notes: boolean; budget: boolean }) => {
      if (need.notes && h.notes && !found.notes) { found.notes = true; markTold(["notes"]); markUsed("notes"); }
      if (need.budget && h.budget && !found.budget) { found.budget = true; markTold(["budget"]); markUsed("budget"); }
      return (!need.notes || found.notes) && (!need.budget || found.budget);
    };
    if (take(heldInWander([{ notes: savedCopy(tripId)?.notes, ledger: savedLedger(tripId) }], me))) return;
    if (asked.current === id) return;
    asked.current = id;
    (async () => {
      const trips = await api.get<{ id?: string }[]>("/trips").catch(() => null);
      const order = [tripId, ...(Array.isArray(trips) ? trips.map((t) => t?.id).filter((t): t is string => !!t && t !== tripId) : [])];
      for (const t of order) {
        const [notes, ledger] = await Promise.all([
          need.notes && !found.notes ? api.get<{ mine?: boolean }[]>(`/trip-notes/trip/${t}`).catch(() => null) : null,
          need.budget && !found.budget ? api.get<TripLists["ledger"]>(`/expenses/trip/${t}`).catch(() => null) : null,
        ]);
        if (take(heldInWander([{ notes, ledger }], me))) return;
      }
    })();
  }, [id, tripId, following, used.notes, used.budget, planner, me, facts.noteSeen]);

  const person = { planner, following, hasNote: facts.noteSeen || !!used.notes };
  // (Batch 230: Convert and Phrases on the person's first day abroad, not the day before)
  const bar = START_SIMPLE ? barOnFirstDay(person, used, facts.today, { first: facts.first, last: facts.last }, offered) : barFor(person, used, facts.today, { first: facts.first, last: facts.last }, offered);
  const more = moreFor(person, bar, offered);
  const barKey = bar.join(",");

  // The one line when a button joins: said once ever (used.told) for a button on this phone's settled bar not yet said.
  // A phone's very first drawing says nothing, and marks what it holds as said; so a button still unsaid after that
  // joined the bar since. The line waits while a card sits over the foot of the screen (the day's WanderMint, Face ID, an alert, a
  // sheet), counts as said only once it shows, and stays six seconds of being seen.
  const [said, setSaid] = useState<string | null>(null);
  const [pending, setPending] = useState<{ keys: BarKey[]; words: string } | null>(null);
  useEffect(() => {
    if (!START_SIMPLE || !id || following || !facts.first) return;
    const k = `wander:bar-drawn:${id}`;
    const settle = setTimeout(() => {
      let before: BarKey[] | null = null;
      try { before = JSON.parse(localStorage.getItem(k) || "null"); } catch { /* none */ }
      try { localStorage.setItem(k, JSON.stringify(bar)); } catch { /* private window */ }
      const joinable = bar.filter((b) => b === "notes" || b === "budget" || b === "convert" || b === "phrases");
      if (!before) { markTold(joinable.filter((b) => !usedNow(id).told?.[b])); return; }
      const line = arrivalLine(bar, usedNow(id).told, facts.country);
      if (line) setPending((p) => (p?.words === line.words ? p : line));
    }, 1500);
    return () => clearTimeout(settle);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, barKey, !!facts.first, !!following]);
  useEffect(() => {
    if (!pending) return;
    let showing = false, seen = 0;
    const tick = setInterval(() => {
      const clear = !footCovered();
      if (!showing) {
        if (!clear) return;
        showing = true;
        markTold(pending.keys);
        setSaid(pending.words);
        return;
      }
      if (clear) seen += 400;
      if (seen >= 6000) { setSaid(null); setPending(null); }
    }, 400);
    return () => clearInterval(tick);
  }, [pending]);

  const report = useMemo(() => ({
    convert: (b: boolean) => setOffered((o) => (o.convert === b ? o : { ...o, convert: b })),
    phrases: (b: boolean) => setOffered((o) => (o.phrases === b ? o : { ...o, phrases: b })),
  }), []);
  return { bar, more, said, report };
}

/** More, the bar's last button while anything is off the bar: three dots over the word, as the iPhone's own apps have it */
export function MoreButton({ open, onOpen, rows }: { open: boolean; onOpen: () => void; rows: MoreKey[] }) {
  // (data-more: what More holds, for the tour's More step, ShowMeAround)
  return (
    <button onClick={onOpen} data-tour="More" data-bar-more data-more={rows.join(",")} aria-haspopup="dialog" aria-expanded={open} className={`${BAR_SLOT} ${barTone(open)}`}>
      <span className={BAR_ICON} aria-hidden>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
      </span>
      <span className={`${BAR_LABEL} ${barWeight(open)}`}>More</span>
    </button>
  );
}

/** More's sheet: only what is not on the bar, one row each. A tap opens it, and from then on it is on the bar. */
export function MoreSheet({ rows, onClose, onPick }: { rows: MoreKey[]; onClose: () => void; onPick: (k: MoreKey) => void }) {
  useBackToClose(true, onClose);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/20" onClick={onClose} data-more-backdrop>
      <div role="dialog" aria-label="More" data-more-sheet onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-t-2xl shadow-xl animate-[slideUp_0.25s_ease-out]"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)" }}>
        <div className="flex justify-center pt-2 pb-1" aria-hidden><span className="w-9 h-1 rounded-full bg-[#e0d8cc]" /></div>
        <ul className="px-2 pb-1">
          {rows.map((k, i) => (
            <li key={k}>
              <button type="button" data-more-row={k} onClick={() => onPick(k)}
                className={`w-full min-h-[56px] flex items-center gap-3 px-3 py-2.5 text-left ${i === rows.length - 1 ? "" : "border-b border-[#efe9df]"}`}>
                <span className="flex-1 min-w-0">
                  <span className="block text-[15px] text-[#3a3128]">{MORE_ROWS[k].name}</span>
                  <span className="block text-xs mt-0.5 text-[#6b5d4a]">{MORE_ROWS[k].line}</span>
                </span>
                <span className="text-[#a89880] shrink-0" aria-hidden>›</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>,
    document.body,
  );
}

/** The one line above the bar when a button joins it, for six seconds: a status, never a card */
export function BarLine({ words, high }: { words: string; high: boolean }) {
  return (
    <div role="status" data-bar-line className="absolute inset-x-0 flex justify-center px-4 pointer-events-none" style={{ bottom: high ? "calc(100% + 60px)" : "calc(100% + 8px)" }}>
      <span className="max-w-full rounded-full bg-[#3a3128] text-white text-[13px] leading-snug px-3.5 py-1.5 shadow-md text-center">{words}</span>
    </div>
  );
}
