/**
 * Search the trip — the magnifying glass at the top of Home (Batch 184, Dec 12 2026).
 *
 * Ken, Dec 12: "How hard would it be to add a universal search? … I realized I just wanted to search for upstairs and I
 * couldn't do it". Then, on the answer: "analogous to what a modern Google search does, or it attempts to provide a
 * response or context or even an answer instantly with a link to more. that seems a nice value added approach."
 *
 * So: the answer comes first, as the words are typed — the day, the time, the line, where and for whom — and one tap
 * opens that day with the line ringed (DayPage's "#item-" link). Below it, everything else that holds the words: the
 * days' lines, the deadlines still to come (they open the to-do list), Maybes (they open that city's Maybes) and the
 * notes people shared (they open Notes, filtered to the same words). All of it is what the phone already holds, so a
 * search works with no signal and costs nothing; Scout is offered only when nothing on the trip says it.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { guideData, savedGuideData, type GuideItem, type TripGuideData } from "../lib/guideData";
import { livedDay, zoneWords } from "../lib/dayZone";
import useBackToClose from "../hooks/useBackToClose";
import type { Experience } from "../lib/types";
import type { TripNote } from "../lib/tripNotes";

/** Letters as people type them: no case, no accents ("Hoàn Kiếm" is found by "hoan kiem", "Hué" by "hue") */
export const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase();
const words = (q: string) => fold(q).split(/[^a-z0-9]+/).filter(Boolean);

const dayWords = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const longDayWords = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
/** "20:45" → "8:45 PM" */
export function clock(t: string | null | undefined): string | null {
  const m = (t || "").match(/^(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "AM" : "PM"}`;
}
const everyone = (w: string | null | undefined) => !w || /^everyone$/i.test(w.trim());

export type Hit =
  | { kind: "line"; key: string; score: number; date: string; item: GuideItem; todo: boolean }
  | { kind: "maybe"; key: string; score: number; date: null; exp: Experience; city: string | null }
  | { kind: "note"; key: string; score: number; date: string | null; note: TripNote };

/** How well a set of fields holds every typed word: 0 when one word is missing. The name of the thing counts most, a
 *  word's start more than its middle ("up" finds "Upstairs" before "pickup"). */
export function scoreOf(q: string, fields: { text: string | null | undefined; weight: number }[]): number {
  const ws = words(q);
  if (!ws.length) return 0;
  const folded = fields.map((f) => ({ t: fold(f.text || ""), w: f.weight }));
  let total = 0;
  for (const w of ws) {
    let best = 0;
    for (const f of folded) {
      const at = f.t.indexOf(w);
      if (at < 0) continue;
      const start = at === 0 || /[^a-z0-9]/.test(f.t[at - 1]);
      best = Math.max(best, f.w * (start ? 1 : 0.6));
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

/** Every hit for the typed words, best first; among equals, the days still to come first, in trip order */
export function searchTrip(q: string, data: { items: GuideItem[]; maybes: Experience[]; notes: TripNote[]; cityName: (id: string) => string | null; today: string; tripDays: Set<string> }): Hit[] {
  if (fold(q).replace(/[^a-z0-9]/g, "").length < 2) return [];
  const hits: Hit[] = [];
  for (const i of data.items) {
    const date = (i.date || "").slice(0, 10);
    if (!date) continue;
    const todo = i.kind === "deadline";
    // (a deadline already passed is out of date — Ken, Oct 14: "if it is done or out of date, you don't show it"; a
    // line on a day that isn't the trip's has no day to open)
    if (todo ? date < data.today : !data.tripDays.has(date)) continue;
    const score = scoreOf(q, [
      { text: i.title, weight: 3 }, { text: i.place, weight: 2 }, { text: i.forWhom, weight: 1.5 },
      { text: i.timeText, weight: 1 }, { text: i.detail, weight: 1 }, { text: `${longDayWords(date)} ${dayWords(date)}`, weight: 0.5 },
    ]);
    if (score) hits.push({ kind: "line", key: `line:${i.id}`, score, date, item: i, todo });
  }
  for (const e of data.maybes) {
    if (e.removedAt) continue;
    const city = data.cityName(e.cityId);
    const score = scoreOf(q, [{ text: e.name, weight: 3 }, { text: e.description, weight: 1 }, { text: city, weight: 0.5 }]);
    if (score) hits.push({ kind: "maybe", key: `maybe:${e.id}`, score: score * 0.9, date: null, exp: e, city });
  }
  for (const n of data.notes) {
    const score = scoreOf(q, [{ text: n.tidied || n.text, weight: 1.2 }, { text: n.original, weight: 1 }, { text: n.authorName, weight: 0.8 }]);
    if (score) hits.push({ kind: "note", key: `note:${n.id}`, score: score * 0.8, date: (n as any).dayDate ? String((n as any).dayDate).slice(0, 10) : null, note: n });
  }
  const when = (h: Hit) => (h.date ? (h.date >= data.today ? `0${h.date}` : `1${h.date}`) : "2");
  const at = (h: Hit) => (h.kind === "line" ? h.item.time || "99" : "99");
  return hits.sort((a, b) => b.score - a.score || when(a).localeCompare(when(b)) || at(a).localeCompare(at(b)));
}

/** The typed words marked where they appear in a line */
export function Marked({ text, q }: { text: string; q: string }) {
  const ws = words(q);
  const f = fold(text);
  // (fold keeps every letter's place, so a mark found in the folded words is the same stretch of the original)
  const marks: [number, number][] = [];
  for (const w of ws) {
    let at = f.indexOf(w);
    while (at >= 0) { marks.push([at, at + w.length]); at = f.indexOf(w, at + w.length); }
  }
  if (!marks.length || f.length !== text.length) return <>{text}</>;
  marks.sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let pos = 0;
  for (const [s, e] of marks) {
    if (s < pos) continue;
    out.push(text.slice(pos, s));
    out.push(<mark key={s} className="bg-[#f6e7bf] text-inherit rounded px-0.5">{text.slice(s, e)}</mark>);
    pos = e;
  }
  out.push(text.slice(pos));
  return <>{out}</>;
}

/** A long note or detail: only the stretch around the first typed word */
function around(text: string, q: string, span = 110): string {
  const ws = words(q);
  const f = fold(text);
  const at = Math.max(0, Math.min(...ws.map((w) => { const i = f.indexOf(w); return i < 0 ? Infinity : i; })));
  if (!Number.isFinite(at) || text.length <= span) return text.slice(0, span) + (text.length > span ? "…" : "");
  const from = Math.max(0, at - 40);
  return `${from > 0 ? "…" : ""}${text.slice(from, from + span).trim()}${from + span < text.length ? "…" : ""}`;
}

export default function TripSearch({ tripId, onClose, onTodos }: { tripId: string; onClose: () => void; onTodos: () => void }) {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  // (the last words searched, kept for this visit: back from the day it opened, the glass shows them again, chosen, so
  // typing replaces them)
  const [q, setQ] = useState(() => { try { return sessionStorage.getItem("wander:search-words") || ""; } catch { return ""; } });
  const [guide, setGuide] = useState<TripGuideData | null>(() => savedGuideData(tripId));
  const [maybes, setMaybes] = useState<Experience[]>([]);
  const [notes, setNotes] = useState<TripNote[]>([]);
  useBackToClose(true, onClose);

  useEffect(() => {
    let live = true;
    guideData(tripId).then((g) => { if (live) setGuide(g); }).catch(() => { /* the saved copy stands */ });
    api.get<Experience[]>(`/experiences/trip/${tripId}`).then((x) => { if (live) setMaybes(x || []); }).catch(() => {});
    api.get<TripNote[]>(`/trip-notes/trip/${tripId}`).then((x) => { if (live) setNotes(x || []); }).catch(() => {});
    return () => { live = false; };
  }, [tripId]);
  useEffect(() => { if (q) input.current?.select(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { try { sessionStorage.setItem("wander:search-words", q); } catch { /* private mode */ } }, [q]);

  const today = useMemo(() => (guide ? livedDay(guide.days, guide.trip.timeZone || "Asia/Tokyo").date : new Date().toISOString().slice(0, 10)), [guide]);
  const hits = useMemo(() => {
    if (!guide) return [];
    const cities = new Map((guide.trip.cities || []).map((c) => [c.id, c.name]));
    return searchTrip(q, { items: guide.items || [], maybes, notes, today, cityName: (id) => cities.get(id) || null, tripDays: new Set(guide.days.map((d) => String(d.date).slice(0, 10))) });
  }, [q, guide, maybes, notes, today]);

  // Another panel opens only once this one's step is off the phone's history: opened at once, the step coming off a
  // moment later closed it again (Batch 184's walk: Scout opened and folded straight back with its box empty)
  function thenOpen(next: () => void) {
    let done = false;
    const go = () => { if (done) return; done = true; window.removeEventListener("popstate", go); setTimeout(next, 0); };
    window.addEventListener("popstate", go);
    setTimeout(go, 400);
    onClose();
  }
  function open(h: Hit) {
    if (h.kind === "line" && h.todo) { thenOpen(onTodos); return; }
    onClose();
    if (h.kind === "line") navigate(`/day/${h.date}#item-${h.item.id}`);
    else if (h.kind === "maybe") navigate(`/ideas?city=${encodeURIComponent(h.exp.cityId)}`);
    else navigate(`/notes?q=${encodeURIComponent(q.trim())}`);
  }
  const askScout = () => {
    const words = q.trim();
    thenOpen(() => window.dispatchEvent(new CustomEvent("wander-open-chat", { detail: { prefill: words } })));
  };

  // The answer: the one best line, when it stands clear of the rest (one hit, or a better one than the next)
  const answer = hits[0] && hits[0].kind === "line" && (hits.length === 1 || hits[0].score > hits[1].score) ? hits[0] : null;
  const rest = answer ? hits.slice(1) : hits;
  const typed = fold(q).replace(/[^a-z0-9]/g, "").length >= 2;

  const whoWords = (i: GuideItem) => (everyone(i.forWhom) ? null : `For ${i.forWhom}`);
  // A time is on the line's own clock; named when that isn't the clock of the day it's on, as the day screen does
  // (a 9:10 AM flight out of Seoul: "9:10 AM Korea time", on a day lived in Vietnam)
  const timeOf = (i: GuideItem, date: string): string | null => {
    const t = clock(i.time) || i.timeText || null;
    if (!t || !clock(i.time) || !i.timeZone || !guide) return t;
    const d = guide.days.find((x) => String(x.date).slice(0, 10) === date);
    const dayZone = d?.timeZone || d?.city?.timeZone || guide.trip.timeZone || null;
    return dayZone && i.timeZone !== dayZone ? `${t} ${zoneWords(i.timeZone)}` : t;
  };

  return (
    <div className="fixed inset-0 z-[60] bg-[#faf8f5] flex flex-col" role="dialog" aria-label="Search the trip" data-trip-search>
      <div className="flex items-center gap-2 px-3 pt-[max(env(safe-area-inset-top),12px)] pb-2 border-b border-[#e0d8cc] bg-[#faf8f5]">
        <label className="flex-1 flex items-center gap-2 bg-white border border-[#e0d8cc] rounded-xl px-3 min-h-[44px]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6b5d4a" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input ref={input} id="trip-search-input" value={q} onChange={(e) => setQ(e.target.value)} type="text" inputMode="search" enterKeyHint="search"
            autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
            placeholder="Search the trip: a place, a day, a name"
            onKeyDown={(e) => { if (e.key === "Enter") { (e.target as HTMLInputElement).blur(); } }}
            className="flex-1 min-w-0 bg-transparent text-[16px] text-[#3a3128] placeholder-[#a89880] focus:outline-none" />
          {q && <button type="button" onClick={() => { setQ(""); input.current?.focus(); }} aria-label="Clear the words" className="-mr-2 w-9 h-9 flex items-center justify-center text-[#6b5d4a]">
            <svg width="14" height="14" viewBox="0 0 14 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" /></svg>
          </button>}
        </label>
        <button type="button" onClick={onClose} className="min-h-[44px] px-2 text-sm text-[#514636]">Done</button>
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-[max(env(safe-area-inset-bottom),24px)]" onTouchStart={() => input.current?.blur()}>
        {!typed && (
          <p className="mt-5 text-sm text-[#6b5d4a] leading-relaxed">
            Every day of the trip, its bookings and hotels, the to-dos, Maybes and the notes people shared. Try a restaurant, a hotel, a town or someone's name.
          </p>
        )}

        {typed && !guide && <p className="mt-5 text-sm text-[#6b5d4a]">Opening the trip…</p>}

        {answer && answer.kind === "line" && (() => {
          const i = answer.item;
          const t = timeOf(i, answer.date);
          return (
            <button type="button" onClick={() => open(answer)} data-search-answer
              className="w-full text-left mt-4 bg-white rounded-2xl border border-[#e0d8cc] shadow-sm px-4 py-3.5 active:bg-[#f3eee6]">
              <div className="text-xs font-medium uppercase tracking-wide text-[#8a5a1a]">
                {answer.todo ? `Deadline · ${longDayWords(answer.date)}` : longDayWords(answer.date)}{t ? ` · ${t}` : ""}
              </div>
              <div className="mt-1 text-lg leading-snug text-[#3a3128]"><Marked text={i.title} q={q} /></div>
              {i.place && fold(i.place) !== fold(i.title) && <div className="mt-1 text-sm text-[#514636]"><Marked text={i.place} q={q} /></div>}
              {whoWords(i) && <div className="mt-1 text-sm text-[#6b5d4a]">{whoWords(i)}</div>}
              <div className="mt-2.5 text-sm font-medium text-[#514636]">{answer.todo ? "Open the to-dos ›" : `Open ${dayWords(answer.date)} ›`}</div>
            </button>
          );
        })()}

        {rest.length > 0 && (
          <ul className={answer ? "mt-5" : "mt-3"} aria-label={answer ? "More on the trip" : "On the trip"}>
            {answer && <li className="text-xs text-[#6b5d4a] mb-1">Also on the trip</li>}
            {rest.slice(0, 60).map((h) => (
              <li key={h.key}>
                <button type="button" onClick={() => open(h)} data-search-hit={h.kind}
                  className="w-full text-left py-2.5 border-b border-[#efe8dc] active:bg-[#f3eee6] flex gap-3">
                  <span className="w-[74px] shrink-0 text-xs text-[#6b5d4a] pt-0.5 leading-snug">
                    {h.kind === "line" ? (<>{h.todo ? <>Deadline<br /></> : null}{dayWords(h.date)}{timeOf(h.item, h.date) ? <><br />{timeOf(h.item, h.date)}</> : null}</>)
                      : h.kind === "maybe" ? <>Maybe{h.city ? <><br />{h.city}</> : null}</>
                      : <>Note<br />{h.note.authorName}</>}
                  </span>
                  <span className="min-w-0 flex-1 text-sm text-[#3a3128] leading-snug">
                    {h.kind === "line" && (<>
                      <Marked text={h.item.title} q={q} />
                      {h.item.place && fold(h.item.place) !== fold(h.item.title) && <span className="block text-xs text-[#6b5d4a] mt-0.5"><Marked text={around(h.item.place, q)} q={q} /></span>}
                      {!scoreOf(q, [{ text: `${h.item.title} ${h.item.place || ""}`, weight: 1 }]) && h.item.detail && <span className="block text-xs text-[#6b5d4a] mt-0.5"><Marked text={around(h.item.detail, q)} q={q} /></span>}
                      {whoWords(h.item) && <span className="block text-xs text-[#6b5d4a] mt-0.5">{whoWords(h.item)}</span>}
                    </>)}
                    {h.kind === "maybe" && <Marked text={h.exp.name} q={q} />}
                    {h.kind === "note" && <Marked text={around(h.note.tidied || h.note.text, q)} q={q} />}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {typed && guide && hits.length === 0 && (
          <div className="mt-6">
            <p className="text-sm text-[#3a3128]">Nothing on the trip says “{q.trim()}”.</p>
            <button type="button" onClick={askScout} className="mt-3 min-h-[44px] px-4 rounded-full bg-[#514636] text-white text-sm">Ask Scout instead</button>
          </div>
        )}
      </div>
    </div>
  );
}
