/**
 * Scout's three tips (Batch 224, start-simple-plan.md; behind lib/startSimple): the proactive part of "start simple, see
 * value, then see more", with no model call and nothing billed. lib/scoutTips decides which is due. A tip is a floating
 * ask named "tip", last in line: it waits for every other card of the visit to have had its turn, and shows only when
 * none of them took the visit. The card is the tour offer's (WelcomeOnce), with Scout's speech bubble and its name.
 */
import { useEffect, useState } from "react";
import { useAuth, useFollowing } from "../contexts/AuthContext";
import { savedGuideData, guideData } from "../lib/guideData";
import { ownCitiesOf } from "../lib/cityFor";
import { isFor, isLanding, nowMinutesOn } from "../lib/guideDisplay";
import { rememberedConvertTrip, openingMoney } from "../lib/convertPad";
import { MONEY_NAMES } from "../lib/rates";
import { countriesInVisitOrder, openingCountry } from "../lib/phraseCountries";
import { tipDue, ASK_TIP_QUESTION, type Tip } from "../lib/scoutTips";
import { useUsed, usedNow, markTip, markUsed, SCOUT_DRAFT } from "../lib/used";
import { tourOwedHere } from "../lib/firstSteps";
import { takeVisitAsk, passVisitAsk, faceIdWaitsForTour, visitAsk, isLeavingCardSettled, onLeavingCardSettled, isFaceIdCardSettled, onFaceIdCardSettled } from "../lib/visitAsks";
import { phraseLanguage } from "./PhraseCard";
import { OPEN_CONVERT, OPEN_PHRASES } from "./SimpleBar";

// (last in line: the tour's offer, the day's WanderMint and a planner's alert all decide within this long of Home
// drawing; only a visit none of them took is the tip's)
const TIP_AFTER_MS = 6000;
const tripDate = (zone: string) => new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const daysFrom = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 86_400_000);
const minutesOf = (hhmm: string) => { const m = /^(\d{1,2}):(\d{2})/.exec(hhmm); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

/** The tip due now for this person on this trip, from this phone's copies; null when none */
export function tipNow(tripId: string, me: string, used: ReturnType<typeof usedNow>, scoutCard = false): { tip: Tip; date: string } | null {
  const copy = savedGuideData(tripId);
  const own = copy?.status?.mine;
  if (!copy || !own?.from) return null;
  const tz = copy.trip.timeZone || "Asia/Tokyo";
  const date = tripDate(tz);
  const dates = copy.days.map((d) => String(d.date).slice(0, 10)).sort();
  const last = own.to || dates[dates.length - 1];
  const n = date < own.from || (last && date > last) ? null : daysFrom(own.from, date) + 1;
  // (their landing on their first day: the last one that day, on its own clock; the tip's hours are read on that clock)
  const landing = copy.items.filter((i) => String(i.date || "").slice(0, 10) === own.from && isLanding(i) && isFor(i, me) && i.time)
    .sort((a, b) => (minutesOf(a.time!) ?? 0) - (minutesOf(b.time!) ?? 0)).pop();
  const zone = landing?.timeZone || tz;
  const now = nowMinutesOn(date, zone);
  // (the Convert card's and the phrase card's own names for today's country, from this person's own cities)
  const remembered = rememberedConvertTrip(tripId);
  const cities = remembered ? ownCitiesOf(copy, me, remembered.cities) : [];
  const hour = Math.floor(now / 60);
  const money = cities.length ? openingMoney(cities, date, last, hour) : null;
  const language = cities.length ? phraseLanguage(openingCountry(cities, date, last, hour) || countriesInVisitOrder(cities)[0]) : null;
  const tip = tipDue({ askedScout: false }, used, now, { n, date, landsAt: landing ? minutesOf(landing.time!) : null, currency: money ? MONEY_NAMES[money] : null, language }, scoutCard);
  return tip ? { tip, date } : null;
}

/** Whether this person has asked Scout anything on this trip (their saved conversation; read only, nothing to Scout).
 *  Null when it can't be told (no signal): no tip then. */
async function askedBefore(tripId: string): Promise<boolean | null> {
  try {
    const token = localStorage.getItem("wander_token");
    const r = await fetch(`/api/chat/history?tripId=${encodeURIComponent(tripId)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!r.ok) return null;
    const j = await r.json() as { messages?: { role?: string }[] };
    return (j.messages || []).some((m) => m?.role === "user");
  } catch { return null; }
}

/** `scoutCard`: the screen carries Scout's own card (Home under the switch), so the "ask" tip is never shown (Batch 232f) */
export default function ScoutTip({ tripId, scoutCard = false }: { tripId: string; scoutCard?: boolean }) {
  const { user } = useAuth();
  const following = useFollowing();
  const me = user?.displayName ?? null;
  const id = user?.travelerId ?? null;
  const used = useUsed(id);
  const [shown, setShown] = useState<Tip | null>(null);
  const [copied, setCopied] = useState(0);
  useEffect(() => {
    let live = true;
    guideData(tripId).then(() => { if (live) setCopied((k) => k + 1); }).catch(() => { /* the phone's copy */ });
    return () => { live = false; };
  }, [tripId]);
  // The cards before it decide first: the leaving card and Face ID's (WelcomeOnce waits for the same two)
  const [leavingDone, setLeavingDone] = useState(isLeavingCardSettled);
  useEffect(() => {
    if (leavingDone) return;
    const off = onLeavingCardSettled(() => setLeavingDone(true));
    const giveUp = setTimeout(() => setLeavingDone(true), 8000);
    return () => { off(); clearTimeout(giveUp); };
  }, [leavingDone]);
  const [faceIdDone, setFaceIdDone] = useState(isFaceIdCardSettled);
  useEffect(() => {
    if (faceIdDone) return;
    const off = onFaceIdCardSettled(() => setFaceIdDone(true));
    const giveUp = setTimeout(() => setFaceIdDone(true), 8000);
    return () => { off(); clearTimeout(giveUp); };
  }, [faceIdDone]);
  useEffect(() => {
    if (!id || !me || following || shown || !leavingDone || !faceIdDone) return;
    let live = true;
    const wait = setTimeout(async () => {
      // (another card had this visit, or one is on the screen, or a planner's alert: no tip this visit. The day's WanderMint
      // does not use the visit up: Batch 230, the lead, Dec 19 2026, after the second judge's new traveler met Scout's ask, then a
      // mint, and never the phrases tip. Scout's nightly ask keeps its own visit, one card at a time: the tip comes on the
      // next, still by the third visit abroad; the ask is shown on one visit a day at most)
      const NOT_AN_OFFER = ["egg"];
      const taken = () => { const h = visitAsk(); return (!!h && !NOT_AN_OFFER.includes(h)) || !!document.querySelector("[data-visit-ask], [data-trip-alert], [data-floating-ask]:not([data-floating-ask='egg'])"); };
      if (taken()) return;
      // (the tour's offer comes first, on a new person's first visit: Batch 229, lib/firstSteps)
      if (tourOwedHere(id)) return;
      const due = tipNow(tripId, me, usedNow(id), scoutCard);
      if (!due) return;
      // (Scout's own tip only for someone who has never asked it anything: their questions on this trip, read once)
      if (due.tip.key === "ask") {
        const asked = await askedBefore(tripId);
        if (asked) { markUsed("scout"); return; }
        if (asked === null || !live || taken()) return;
      }
      const held = visitAsk();
      if (held && NOT_AN_OFFER.includes(held)) passVisitAsk(held, "tip");
      if (!takeVisitAsk("tip")) return;
      markTip(due.tip.key, due.date);
      setShown(due.tip);
    }, TIP_AFTER_MS);
    return () => { live = false; clearTimeout(wait); };
  // (used: a tip answered elsewhere, or a thing used since, is read again; copied: the trip's copy arrived)
  }, [id, me, following, shown, leavingDone, faceIdDone, tripId, copied, used, scoutCard]);

  if (!shown) return null;
  // (answered, it hands the rest of the visit to the day's mint, which gave way to it: Batch 229, lib/firstSteps)
  const close = () => { setShown(null); passVisitAsk("tip", faceIdWaitsForTour() ? "faceid" : "egg"); };
  const yes = () => {
    close();
    if (shown.key === "convert") window.dispatchEvent(new Event(OPEN_CONVERT));
    else if (shown.key === "phrases") window.dispatchEvent(new Event(OPEN_PHRASES));
    else window.dispatchEvent(new CustomEvent(SCOUT_DRAFT, { detail: { question: ASK_TIP_QUESTION } }));
  };
  return (
    // (in the page's flow under today's card, pages/TripOverview's ask slot: Batch 230)
    <section role="dialog" aria-label="A tip from Scout" data-visit-ask data-floating-ask="tip" data-scout-tip={shown.key} className="mb-3">
      <div className="rounded-xl bg-white border border-[#e0d8cc] p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#3a3128]">
          <span className="w-6 h-[18px] rounded-[9px] bg-[#3a3128] text-white flex items-center justify-center" aria-hidden>
            <svg width="12" height="12" viewBox="0 0 24 24"><path fill="currentColor" d="M5.5 3h13A2.5 2.5 0 0 1 21 5.5v9a2.5 2.5 0 0 1-2.5 2.5H8.2l-4.4 3.8A.5.5 0 0 1 3 20.4V5.5A2.5 2.5 0 0 1 5.5 3z" /></svg>
          </span>
          Scout
        </p>
        <p className="text-sm text-[#514636] mt-1.5">{shown.words}</p>
        <div className="mt-2 flex flex-wrap gap-1.5">
          <button onClick={yes} className="min-h-[44px] px-3 rounded-lg bg-[#514636] text-white text-sm">{shown.yes}</button>
          <button onClick={close} className="min-h-[44px] px-3 rounded-lg border border-[#e0d8cc] text-sm text-[#514636]">{shown.no}</button>
        </div>
      </div>
    </section>
  );
}
