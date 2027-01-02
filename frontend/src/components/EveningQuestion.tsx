/**
 * Scout's evening question (Oct 1 2026, Ken): once a day, after 6 PM on a trip day, "Anything worth remembering from
 * today?" — the same machinery as Notes (it opens Notes for that day). Not when a note about today is already written,
 * and "Not tonight" puts it away until tomorrow.
 */
import { useEffect, useLayoutEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { guideData, savedGuideData, type GuideItem, type TripGuideData } from "../lib/guideData";
import { isFor, isLanding, homeOnJapanDate, mealUnderWay, arrivalHourUnknown } from "../lib/guideDisplay";
import { visitAsk, takeVisitAsk, passVisitAsk } from "../lib/visitAsks";
import { askAfterSetup } from "../lib/tourOffer";
import { savedCopy, keepCopy, type TripNote } from "../lib/tripNotes";
import { api } from "../lib/api";
import { useAuth } from "../contexts/AuthContext";
import { holdKeyboard } from "../lib/keyboardHold";
import { momentOn, livedDay, dayIsElsewhere } from "../lib/dayZone";
import { myDays } from "../lib/planScreens";
import { setScoutAsk, scoutAskNow } from "../lib/scoutAsk";
import { resting, onAwake } from "../lib/resting";

const EVENING_WORDS = "Anything worth remembering from today?";
const EVENING_MORE = "A line or a page. Every word is kept exactly, just for you unless you share it.";

/** Whether to ask tonight, from the trip's lines (the day it's for, or null) */
function askFor(g: TripGuideData, tripId: string, me: string | null): string | null {
  // (the evening of the day being lived, on that day's own clock: on December's Japan days the trip's clock is Vietnam's,
  // two hours behind, and 6 PM came at 8. A Guide trip's days carry no clock of their own: the trip's, as before. Dec 1 2026)
  const { date: today, zone: tz } = livedDay(g.days, g.trip.timeZone || "Asia/Tokyo");
  const tripDays = g.days.map((d: any) => String(d.date).slice(0, 10));
  const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date()));
  let dismissed = false;
  try { dismissed = localStorage.getItem(`wander:evening-question:${today}`) === "done"; } catch { /* storage off */ }
  // (written about the evening: a note from this question, or one about today kept after 6 PM — a note from the morning
  // put it away all day: Ken, Oct 17, "It's not even reaching me!", who writes notes most days)
  // (6 PM on the trip's own clock, whichever zone that is: Vietnam's is 7 hours behind Japan's)
  const sixPm = momentOn(today, "18:00", tz).getTime();
  const wroteToday = (savedCopy(tripId)?.notes || []).some((n) => n.mine && n.dayDate === today && (n.source === "evening" || new Date(n.createdAt).getTime() >= sixPm));
  // (not on the last day — that evening is the flight home; it asked above "Should be in the air"; tester k1)
  // (their own days when the trip's status says them — it comes with the trip's copy `g` this already reads: a person who
  // joins for part of the trip is asked on those days only, and not on their own last evening)
  const sortedDays = [...tripDays].sort();
  const own = myDays(g.status?.mine, sortedDays[0] || "", sortedDays[sortedDays.length - 1] || "");
  // …nor the evening you land (Julie's first night: it stood where the way to the hotel should be; round 15)
  const mine = (g.items || []).filter((i: GuideItem) => i.date && String(i.date).slice(0, 10) === today && isFor(i, me));
  // (a plan trip's flight is one line, its landing hour on it: an evening you take off or land in is the way to the
  // hotel's, too. Batch 165's fresh walk: Dec 20, 9:40 PM, half an hour after landing in Hanoi, it led Home)
  const landedToday = mine.some(isLanding)
    || mine.some((i: GuideItem) => i.kind === "flight" && [i.time, i.endTime].some((t) => !!t && Number(t.slice(0, 2)) >= 17));
  // …nor on a Japan date you're still at home for — before your flight, Japan's evening is your morning (Sweep A: at
  // 6:30 AM in California, the morning Julie flies, it asked "Anything worth remembering from today? / Not tonight"
  // right under the "You leave today" card)
  const stillHome = !!homeOnJapanDate(g.items || [], me, today, tz);
  // …nor on a visit something else has already asked in (one ask per visit — lib/visitAsks)
  const otherAsk = !!visitAsk() && visitAsk() !== "evening";
  // …nor while tonight's plan still has something to come — it's for winding down (it asked ten minutes before the
  // yakiniku dinner; round 15)
  const nowMin = hour * 60 + Number(new Intl.DateTimeFormat("en-US", { timeZone: tz, minute: "numeric" }).format(new Date()));
  const stillAhead = mine.some((i: GuideItem) => ["block", "meal", "tour"].includes(i.kind) && i.time
    && Number(i.time.slice(0, 2)) * 60 + Number(i.time.slice(3, 5)) > nowMin)
    // …or a booked dinner under way (at 7 PM, mid-yakiniku, it asked under "Now · Yakiniku Yazawa")
    || !!mealUnderWay((g.items || []).filter((i: GuideItem) => i.date && String(i.date).slice(0, 10) === today), nowMin, me);
  // …nor on a day lived away from its town (December's first day: at home, then in the air all evening)
  const elsewhere = dayIsElsewhere(g.days, today);
  // …nor on your own first day, later than the trip's, with no flight of yours in Wander: the hour you leave home isn't
  // known, and the trip's evening can be your morning (Batch 165's walk: at 4 AM in California, the day four people
  // fly, it asked "Anything worth remembering from today?" above "You leave today. Your flights aren't in Wander.")
  const firstDayUnknown = today === own.first && own.first > (sortedDays[0] || "") && !mine.some((i: GuideItem) => i.kind === "flight");
  // …nor on my first night, or a day before it, with no flight of mine that gets me there: I may not have arrived yet
  // (Batch 169's walk: a family landing late on their first night read it at 11:30 PM)
  const notHereYet = arrivalHourUnknown(g.items || [], me, today);
  return tripDays.includes(today) && today >= own.first && today < own.last && hour >= 18 && !dismissed && !wroteToday && !landedToday && !stillAhead && !stillHome && !otherAsk && !elsewhere && !firstDayUnknown && !notHereYet ? today : null;
}

/** `inScout`: on the new Home, the question stands in Scout's one card at the top (lib/scoutAsk; Batch 236 round three)
 *  and nothing is drawn here; when it shows, what its answers do and how it is put away are the same */
export default function EveningQuestion({ tripId, className = "", inScout = false }: { tripId: string | null | undefined; className?: string; inScout?: boolean }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const me = user?.displayName || null;
  // Decided in the screen's first drawing from this phone's copy of the trip — and later in the visit only ever taken
  // away, never put in (journeys check, Oct 10: arriving a moment after Next and Home appeared, it pushed them down 214 pt).
  // A phone with no copy yet asks another evening.
  const [ask, setAsk] = useState<string | null>(() => {
    if (!tripId) return null;
    const g = savedGuideData(tripId);
    const day = g ? askFor(g, tripId, me) : null;
    // (taken here, in the first drawing: Home draws the nightly-question offer after this one and in the same pass, so an
    // ask taken only once the screen was up came too late, and both dark "Scout asks" cards stood on Home; Nov 30 2026)
    if (day) takeVisitAsk("evening");
    return day;
  });

  // (shown: it's this visit's ask — the tour offer waits for another visit)
  useEffect(() => { if (ask) takeVisitAsk("evening"); }, [ask]);

  useEffect(() => {
    if (!tripId) return;
    let alive = true;
    // (with the notes Wander has, not only this phone's copy: a note just written elsewhere, or on a phone that hadn't
    // opened Notes yet, still asked — fresh notes audit, Oct 17)
    const check = () => api.get<TripNote[]>(`/trip-notes/trip/${tripId}`).then((list) => keepCopy(tripId, list)).catch(() => { /* this phone's copy */ })
      .then(() => guideData(tripId)).then((g) => {
        if (alive && !askFor(g, tripId, me)) setAsk(null);
      }).catch(() => { /* the phone's copy stands */ });
    check();
    // (never while nobody is looking at the page, lib/resting: leaving rest looks at once)
    const every = setInterval(() => { if (!resting()) check(); }, 5 * 60_000);
    const stopAwake = onAwake(check);
    return () => { alive = false; clearInterval(every); stopAwake(); };
  }, [tripId, me]);

  // ("Not tonight" hands the rest of the visit on, as the nightly question's "No" does: to the tour's offer while one is
  // owed (a new person whose first open is an evening met this card and no tour; Batch 165's walk), else to the day's
  // mint (Batch 223b, as Face ID's card does)
  const putAway = () => { try { localStorage.setItem(`wander:evening-question:${ask}`, "done"); } catch { /* storage off */ } setAsk(null); passVisitAsk("evening", askAfterSetup(user?.travelerId)); };
  const writeNote = () => { holdKeyboard(); navigate(`/notes?from=evening&day=${ask}`); };
  // (the new Home: handed to Scout's card before the screen is painted, so nothing moves; taken back only if it is ours)
  useLayoutEffect(() => {
    if (!inScout) return;
    if (ask) setScoutAsk({ name: "evening", label: "Scout's evening question", words: EVENING_WORDS, more: EVENING_MORE,
      answers: [{ words: "Write a note", onClick: writeNote, first: true }, { words: "Not tonight", onClick: putAway }] });
    else if (scoutAskNow()?.name === "evening") setScoutAsk(null);
  });
  useEffect(() => () => { if (inScout && scoutAskNow()?.name === "evening") setScoutAsk(null); }, [inScout]);

  if (!ask || inScout) return null;
  return (
    <section data-floating-ask="evening" className={`rounded-xl bg-[#3f3830] text-white p-4 ${className}`} aria-label="Scout's evening question">
      <p className="text-xs uppercase tracking-wide text-white/70">Scout asks</p>
      <p className="text-lg leading-snug mt-1">{EVENING_WORDS}</p>
      <p className="text-sm text-white/80 mt-1">{EVENING_MORE}</p>
      <div className="flex flex-wrap gap-2 mt-3">
        {/* (it stays until a note about today is written — opening Notes and leaving without one put it away for the
            night; tester t1) */}
        <button onClick={writeNote} className="min-h-[44px] px-4 rounded-xl bg-white text-[#3a3128] text-sm font-medium">Write a note</button>
        <button onClick={putAway} className="min-h-[44px] px-4 rounded-xl text-white/85 text-sm">Not tonight</button>
      </div>
    </section>
  );
}
