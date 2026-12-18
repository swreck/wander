/**
 * The whole trip on one page (round 16, Oct 2 2026). The reviewer's "sheet wins" list: the whole trip at a glance before
 * leaving, every place you sleep with its cancel-by date, every meal booked on one list, flights and trains together,
 * and every date to keep in mind (Wander showed one day at a time and deadlines only two weeks ahead). Read from her
 * Guide and Ken's rail sheet, in her words; nothing worked out beyond counting nights. Every row opens its day.
 * On a laptop the days are a table; on a phone, a list.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import type { Trip } from "../lib/types";
import { guideData, type TripGuideData, type Stay, type GuideItem } from "../lib/guideData";
import { sourcesData, isBookedTrain, colOf, twelveHour, type OtherSource } from "../lib/sources";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import CityPhotoBand from "../components/CityPhotoBand";
import { cityGalleryStops } from "../lib/cityGallery";
import type { City } from "../lib/types";
import { ymd, clock, isLanding, isFor, startsSomething, voiceFor, besideHotel, tabsDiffer, isFreeCancel, FREE_CANCEL_WORDS, confirmationWords, differWordsFor, distinctWords, zoneWords, landsLine } from "../lib/guideDisplay";
import { TentativeTag } from "../components/TentativeTag";
import { openNightsOf } from "../lib/planTrip";
import { cityRowFor } from "../lib/cityFor";
import { followingNow } from "../lib/following";

const dayWords = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
const shortDate = (d: string) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const nightsBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
// (your own lines said as yours, as Home and Actions say them — Oct 10 re-audit: Julie's and Andy's own flight and deadline
// read "For Julie & Andy" here)
const forWords = (f: string | null | undefined, me?: string | null) =>
  (f && !/^everyone$/i.test(f) ? (me && isFor({ forWhom: f }, me) ? (followingNow() ? f : `Yours (${f})`) : `For ${f}`) : "");

export default function WholeTripPage() {
  const navigate = useNavigate();
  const me = viewerOf(useAuth().user) || null;
  const v = voiceFor(me);
  const [data, setData] = useState<TripGuideData | null>(null);
  const [rail, setRail] = useState<OtherSource[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "unreachable">("loading");

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        let id = localStorage.getItem("wander:last-trip-id");
        if (!id) id = (await api.get<Trip | null>("/trips/active"))?.id || null;
        if (!id) throw new Error("no trip");
        const d = await guideData(id);
        if (!live) return;
        setData(d);
        setState("ready");
        sourcesData(id).then((s) => { if (live) setRail(s.sources); }).catch(() => { /* the Guide still shows */ });
      } catch { if (live) setState("unreachable"); }
    })();
    return () => { live = false; };
  }, []);

  // (a plan trip: this person's own city that day, lib/cityFor. Batch 155 missed this page, and the four who land in
  // Hanoi on Dec 21 read "Mon, Dec 21 · Ho Chi Minh City". Batch 156)
  const days = useMemo(() => (data?.days || []).map((d) => ({ date: ymd(d.date), city: cityRowFor(data, me, ymd(d.date))?.name || d.city?.name || "", guided: d.dayType === "guided" })).sort((a, b) => a.date.localeCompare(b.date)), [data, me]);
  const items = data?.items || [];
  const stays = useMemo(() => (data?.stays || []).filter((s) => s.checkInDate && s.checkOutDate).sort((a, b) => ymd(a.checkInDate).localeCompare(ymd(b.checkInDate))), [data]);
  const sleepOn = (d: string) => stays.filter((s) => ymd(s.checkInDate) <= d && d < ymd(s.checkOutDate));
  // A plan trip: each hotel once a night; whose it is on the laptop table, and on the phone only when it isn't yours
  // (S3d: the last day read "Sleep: <hotel>" to Ken & Larisa, who fly home that night; the room is someone else's.
  // And the night before, the table named the one hotel twice, once for each booking)
  // (and a night in a city with no hotel chosen yet comes first, in the day screen's words: Dec 19 to 21 read "Sleep:
  // InterContinental Hanoi Westlake" under Ho Chi Minh City. Dec 4 2026)
  const openOn = (d: string) => (v.plan ? openNightsOf() : []).filter((o) => o.from <= d && d < o.to);
  const sleeps = (d: string) => sleepOn(d).length > 0 || openOn(d).length > 0;
  const planSleep = (d: string, wide: boolean) => {
    const open = openOn(d).map((o) => `${o.city}, hotel not chosen yet${wide || !isFor({ forWhom: o.who }, me) ? ` (${o.who})` : ""}`);
    const byName = new Map<string, string[]>();
    for (const s of sleepOn(d)) byName.set(s.name, [...(byName.get(s.name) || []), s.forWhom && !/^everyone$/i.test(s.forWhom) ? s.forWhom : ""]);
    return [...open, ...[...byName].map(([name, who]) => {
      const named = [...new Set(who.filter(Boolean))];
      const mine = who.some((w) => !w || isFor({ forWhom: w }, me));
      return `${name}${named.length && (wide || !mine) ? ` (${named.join("; ")})` : ""}`;
    })];
  };
  // A plan trip: the day's own lines that are mine, by name, in the order they were written (Batch 165: the page showed
  // none of them under Home's "Every day"; Ken, Dec 10 2026: yes). A phone's row names three and counts the rest; the
  // laptop's table names each. The day's own screen has every one in full.
  const lineNo = (i: GuideItem) => Number(/^plan:day:[\d-]+:line:(\d+)$/.exec(i.sourceRef || "")?.[1] ?? NaN);
  const planLines = (d: string) => items.filter((i) => ymd(i.date) === d && Number.isFinite(lineNo(i)) && isFor(i, me)).sort((a, b) => lineNo(a) - lineNo(b)).map((i) => i.title);
  const planLine = (d: string, wide: boolean) => { const t = planLines(d); return !wide && t.length > 3 ? `${t.slice(0, 3).join(" · ")} and ${t.length - 3} more` : t.join(" · "); };
  // Her Itinerary's own line for the day, in her words (as Home quotes it)
  const sheetLine = (d: string) => items.find((i) => ymd(i.date) === d && !i.time && /^itinerary/i.test(i.source) && ["plan", "tour", "note", "stop", "meal"].includes(i.kind)
    && !besideHotel(i) && !/\binterested\?/i.test(i.title) && !/^see above\b/i.test(i.title))?.title || "";
  const herLine = (d: string, wide = false) => (v.plan ? planLine(d, wide) : sheetLine(d));
  // Meals from her Dining Resos tab — her bookings
  const meals = items.filter((i) => i.kind === "meal" && /^Dining Resos/i.test(i.source)).sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)) || (a.time || "99").localeCompare(b.time || "99"));
  const mealsOn = (d: string) => meals.filter((m) => ymd(m.date) === d);
  // The laptop table on a trip built from a plan leaves out a column no day fills (a heading over nothing); a sheet
  // trip's table is as it has always been
  const lineColumn = !v.plan || days.some((d) => herLine(d.date));
  const mealsColumn = !v.plan || meals.length > 0;
  // (a plan trip's flights and trains arrive as "travel" lines titled "Flight …" and as "train" lines; Nov 29 2026)
  const flights = items.filter((i) => (i.kind === "flight" && !isLanding(i)) || (v.plan && ((i.kind === "travel" && /^flight\b/i.test(i.title || "")) || i.kind === "train"))).sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)));
  const trains = rail.flatMap((s) => s.rail.filter((r) => r.date && isBookedTrain(r)).map((r) => ({ s, r }))).sort((a, b) => a.r.date!.localeCompare(b.r.date!) || colOf(a.r.cols, /^depart/).padStart(5, "0").localeCompare(colOf(b.r.cols, /^depart/).padStart(5, "0")));
  const deadlines = items.filter((i) => i.kind === "deadline").sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)));
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: data?.trip.timeZone || "Asia/Tokyo", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  // A stay's cancel-by lines: her deadlines that name it ("Free cancellation ends · Imperial Hotel")
  // (by the words that name the hotel — never "Hotel" or the city: Sweep C, Oct 10: "Hotel Granvia Okayama" matched on
  // "hotel" and took the Imperial Hotel's confirmation and its cancel-by dates)
  const cityWords = new Set((data?.trip.cities || []).flatMap((c) => distinctWords(c.name)));
  const nameWords = (s: string) => distinctWords(s).filter((w) => !/^(hotel|hotels|ryokan|resort|free|cancellation|ends|check|checkin)$/.test(w) && !cityWords.has(w));
  const namesStay = (text: string, name: string) => { const have = new Set(nameWords(text)); return nameWords(name).some((w) => have.has(w)); };
  // (a hotel two parties booked apart: one party's cancel-by date and confirmation never hang under the other's stay.
  //  Dec 3 2026: Ken's and Larisa's passed date showed under the four's tentative stay at the same hotel)
  const sameParty = (a?: string | null, b?: string | null) => !a?.trim() || !b?.trim() || a.trim().toLowerCase() === b.trim().toLowerCase();
  const cancelBy = (s: Stay) => deadlines.filter((d) => isFreeCancel(d) && namesStay(d.title, s.name) && sameParty(d.forWhom, s.forWhom));
  const checkinOf = (s: Stay) => items.find((i) => i.kind === "checkin" && i.confirmation && namesStay(i.title, s.name) && sameParty(i.forWhom, s.forWhom));

  // A phone's list opens each run of days in one city with that city's photo, the run's dates and the city's name (Dec 1
  // 2026). A day with no city ends a run; the same city again later starts another.
  const runStarts = useMemo(() => {
    const starts = new Map<string, { city: City; from: string; to: string }>();
    let open: { city: City; from: string; to: string } | null = null;
    for (const d of [...(data?.days || [])].sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)))) {
      const day = ymd(d.date);
      const c = cityRowFor(data, me, day) || (d.cityId ? data?.trip.cities.find((x) => x.id === d.cityId) : undefined);
      if (!c) { open = null; continue; }
      if (open && open.city.id === c.id) { open.to = day; continue; }
      open = { city: c, from: day, to: day };
      starts.set(day, open);
    }
    return starts;
  }, [data, me]);
  const runDates = (r: { from: string; to: string }) => {
    if (r.from === r.to) return shortDate(r.from);
    const sameMonth = r.from.slice(0, 7) === r.to.slice(0, 7);
    return `${shortDate(r.from)} – ${sameMonth ? Number(r.to.slice(8, 10)) : shortDate(r.to)}`;
  };

  const section = "mt-7";
  const h2 = "text-xs uppercase tracking-wide text-[#6b5d4a] mb-2";
  const row = "w-full text-left bg-white rounded-xl border border-[#e0d8cc] px-3 py-2.5 min-h-[44px]";

  return (
    <div className="min-h-[100dvh] bg-[#faf8f5] pb-28">
      <header className="sticky top-0 z-10 bg-[#faf8f5]/95 backdrop-blur border-b border-[#e0d8cc] px-4 top-bar pb-2 flex items-center">
        <button onClick={() => navigate("/")} className="min-h-[44px] min-w-[44px] text-sm text-[#514636]">‹ Home</button>
        <h1 className="flex-1 text-center text-base font-medium text-[#3a3128] pr-[44px]">The whole trip</h1>
      </header>
      <main className="px-4 pt-4 max-w-5xl mx-auto">
        {state === "loading" && <p className="text-sm text-[#6b5d4a] text-center mt-10">Laying out the trip…</p>}
        {state === "unreachable" && <p className="text-sm text-[#6b5d4a] text-center mt-10">Wander can't reach the trip right now, and this phone hasn't saved it yet.</p>}
        {state === "ready" && data && (
          <>
            <p className="text-[13px] text-[#6b5d4a]">{v.plan ? "The whole plan, on one page. Tap a row for its day." : <>Everything from {v.guide}{rail.length ? " and Ken's rail sheet" : ""}, on one page. Tap a row for its day.</>}</p>

            {/* ── Day by day ── */}
            <section className={section} aria-labelledby="wt-days">
              <h2 id="wt-days" className={h2}>Day by day</h2>
              {/* a laptop: one table */}
              <table className="hidden md:table w-full text-sm border-separate border-spacing-0 bg-white rounded-xl border border-[#e0d8cc] overflow-hidden">
                <thead><tr className="text-left text-xs text-[#6b5d4a]">
                  <th className="px-3 py-2 font-normal">Day</th><th className="px-3 py-2 font-normal">Where</th>{lineColumn && <th className="px-3 py-2 font-normal">{v.plan ? "The plan for the day" : `${v.Owners} line for the day`}</th>}
                  <th className="px-3 py-2 font-normal">Sleeping at</th>{mealsColumn && <th className="px-3 py-2 font-normal">Meals booked</th>}
                </tr></thead>
                <tbody>
                  {days.map((d) => (
                    <tr key={d.date} onClick={() => navigate(`/day/${d.date}`)} className={`cursor-pointer hover:bg-[#f6f2ec] ${d.date === today ? "bg-[#fff8ec]" : ""}`}>
                      <td className="px-3 py-2 border-t border-[#f0ebe3] whitespace-nowrap text-[#3a3128]"><a href={`/day/${d.date}`} onClick={(e) => e.preventDefault()} className="underline-offset-2 hover:underline">{dayWords(d.date)}</a></td>
                      <td className="px-3 py-2 border-t border-[#f0ebe3] text-[#3a3128]">{d.city}{d.guided ? <span className="ml-1 text-[11px] text-white bg-[#b3322a] rounded px-1">Backroads</span> : null}</td>
                      {lineColumn && <td className="px-3 py-2 border-t border-[#f0ebe3] text-[#514636]">{herLine(d.date, true)}</td>}
                      <td className="px-3 py-2 border-t border-[#f0ebe3] text-[#514636]">{v.plan ? planSleep(d.date, true).join("; ") : [...new Set(sleepOn(d.date).map((s) => `${s.name}${forWords(s.forWhom) ? ` (${s.forWhom})` : ""}`))].join("; ")}</td>
                      {mealsColumn && <td className="px-3 py-2 border-t border-[#f0ebe3] text-[#514636]">{mealsOn(d.date).map((m) => `${m.time ? `${clock(m.time)} ` : ""}${m.title}`).join("; ")}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
              {/* a phone: one line each */}
              <ul className="md:hidden space-y-1.5">
                {days.map((d) => (
                  <li key={d.date}>
                    {runStarts.get(d.date) && data && (
                      <div className="mb-1.5 mt-2">
                        <CityPhotoBand plain height={80} city={runStarts.get(d.date)!.city} cities={data.trip.cities} planTrip={v.plan} places={() => cityGalleryStops(data, me, runStarts.get(d.date)!.city.id)}>
                          <p className="text-[13px] font-medium text-[#514636]">{runDates(runStarts.get(d.date)!)}</p>
                        </CityPhotoBand>
                      </div>
                    )}
                    <button onClick={() => navigate(`/day/${d.date}`)} className={`${row} ${d.date === today ? "border-[#c8a060]" : ""}`}>
                      <span className="block text-sm text-[#3a3128]">
                        <span className="font-medium">{dayWords(d.date)}</span> · {d.city}{d.guided ? " · with Backroads" : ""}
                      </span>
                      {herLine(d.date) && <span className="block text-[13px] text-[#514636] mt-0.5">{v.plan ? herLine(d.date) : <>“{herLine(d.date)}”</>}</span>}
                      {(sleeps(d.date) || mealsOn(d.date).length > 0) && (
                        <span className="block text-xs text-[#6b5d4a] mt-0.5">
                          {sleeps(d.date) && `Sleep: ${v.plan ? planSleep(d.date, false).join(" / ") : [...new Set(sleepOn(d.date).map((s) => s.name))].join(" / ")}`}
                          {sleeps(d.date) && mealsOn(d.date).length > 0 && " · "}
                          {mealsOn(d.date).length > 0 && `Booked: ${mealsOn(d.date).map((m) => `${m.time ? `${clock(m.time)} ` : ""}${m.title}`).join(", ")}`}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* ── Where you sleep ── */}
            <section className={section} aria-labelledby="wt-stays">
              {/* (a plan trip lists every family's hotels: "you" was wrong over Ken & Larisa's nights. Batch 156) */}
              <h2 id="wt-stays" className={h2}>{v.plan && stays.some((s) => s.forWhom && !/^everyone$/i.test(s.forWhom) && !isFor({ forWhom: s.forWhom }, me)) ? "Where everyone sleeps" : "Where you sleep"}</h2>
              <ul className="grid md:grid-cols-2 gap-2">
                {stays.map((s) => {
                  const inD = ymd(s.checkInDate), outD = ymd(s.checkOutDate);
                  const n = nightsBetween(inD, outD);
                  const conf = s.confirmationNumber || checkinOf(s)?.confirmation || null;
                  return (
                    <li key={s.id}>
                      <button onClick={() => navigate(`/day/${inD}`)} className={row}>
                        <span className="block text-sm text-[#3a3128] font-medium">{s.name}{s.tentative && <TentativeTag />}</span>
                        <span className="block text-[13px] text-[#514636]">{shortDate(inD)} → {shortDate(outD)} · {n} night{n === 1 ? "" : "s"}{forWords(s.forWhom) ? ` · ${forWords(s.forWhom, me)}` : ""}</span>
                        {(s.checkInTime || s.checkOutTime) && <span className="block text-xs text-[#6b5d4a]">{[s.checkInTime && `Check-in ${clock(s.checkInTime)}`, s.checkOutTime && `check-out ${clock(s.checkOutTime)}`].filter(Boolean).join(" · ")}</span>}
                        {conf && <span className="block text-xs text-[#6b5d4a] [overflow-wrap:anywhere]">Confirmation {confirmationWords(conf)}</span>}
                        {cancelBy(s).map((c) => (
                          <span key={c.id} className={`block text-xs mt-0.5 ${ymd(c.date) < today ? "text-[#6b5d4a]" : "text-[#8a5a1a]"}`}>
                            Free to cancel until {dayWords(ymd(c.date))}{forWords(c.forWhom) ? ` (${c.forWhom})` : ""}{ymd(c.date) < today ? ". That's passed." : ""}
                          </span>
                        ))}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* ── Meals booked (a plan trip with no meals draws no section) ── */}
            {(!v.plan || meals.length > 0) && <section className={section} aria-labelledby="wt-meals">
              <h2 id="wt-meals" className={h2}>{v.plan ? "Meals booked" : `Meals in ${v.her} Dining Resos tab`}</h2>
              <ul className="grid md:grid-cols-2 gap-2">
                {meals.map((m) => (
                  <li key={m.id}>
                    <button onClick={() => navigate(`/day/${ymd(m.date)}#item-${m.id}`)} className={row}>
                      <span className="block text-sm text-[#3a3128]"><span className="font-medium">{dayWords(ymd(m.date))}{m.time ? ` · ${clock(m.time)}` : ""}</span> · {m.title}</span>
                      {forWords(m.forWhom) && <span className="block text-xs text-[#514636]">{forWords(m.forWhom, me)}</span>}
                      {!m.time && <span className="block text-xs text-[#6b5d4a]">No time in {v.guide}</span>}
                      {m.confirmation && <span className="block text-xs text-[#6b5d4a] [overflow-wrap:anywhere]">Confirmation {confirmationWords(m.confirmation)}</span>}
                      {tabsDiffer(m).map((d) => <span key={d} className="block text-xs text-[#8a5a1a] mt-0.5">{differWordsFor(d, v)}</span>)}
                    </button>
                  </li>
                ))}
              </ul>
            </section>}

            {/* ── Flights and trains ── */}
            <section className={section} aria-labelledby="wt-travel">
              <h2 id="wt-travel" className={h2}>{v.plan ? "Flights and trains" : "Flights and booked trains"}</h2>
              <ul className="grid md:grid-cols-2 gap-2">
                {[...flights.map((f) => ({ key: f.id, date: ymd(f.date), time: f.time || "", el: (
                    <>
                      <span className="block text-sm text-[#3a3128]"><span className="font-medium">{dayWords(ymd(f.date))}{f.time ? ` · ${clock(f.time)}` : ""}{f.time && f.timeZone && f.timeZone !== (data.trip.timeZone || "Asia/Tokyo") ? ` ${zoneWords(f.timeZone)}` : ""}</span> · {f.title}</span>
                      {forWords(f.forWhom) && <span className="block text-xs text-[#514636]">{forWords(f.forWhom, me)}</span>}
                      {(f.detail || "").match(/^Lands at [^\n]+/m)?.[0] && <span className="block text-xs text-[#6b5d4a]">{landsLine((f.detail || "").match(/^Lands at [^\n]+/m)![0])}</span>}
                    </>) })),
                  ...trains.map(({ s, r }) => ({ key: `${s.id}-${r.row}`, date: r.date!, time: colOf(r.cols, /^depart/).padStart(5, "0"), el: (
                    <>
                      <span className="block text-sm text-[#3a3128]"><span className="font-medium">{dayWords(r.date!)} · {twelveHour(colOf(r.cols, /^depart/))}</span> · {colOf(r.cols, /^train$/)} · {colOf(r.cols, /^route$/)}</span>
                      <span className="block text-xs text-[#6b5d4a]">{[colOf(r.cols, /^arrive/) && `arrives ${twelveHour(colOf(r.cols, /^arrive/))}`, colOf(r.cols, /^car/)].filter(Boolean).join(" · ")} · from Ken's rail sheet</span>
                    </>) }))]
                  .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
                  .map((x) => <li key={x.key}><button onClick={() => navigate(`/day/${x.date}`)} className={row}>{x.el}</button></li>)}
              </ul>
            </section>

            {/* ── Dates to keep in mind (a plan trip with none draws no section) ── */}
            {(!v.plan || deadlines.length > 0) && <section className={section} aria-labelledby="wt-dates">
              <h2 id="wt-dates" className={h2}>Dates to keep in mind</h2>
              <ul className="space-y-1.5">
                {deadlines.map((d) => {
                  const past = ymd(d.date) < today;
                  return (
                    <li key={d.id}>
                      <button onClick={() => navigate(`/day/${ymd(d.date)}#item-${d.id}`)} className={row}>
                        <span className={`block text-sm ${past ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}><span className="font-medium">{dayWords(ymd(d.date))}</span> · {d.title}</span>
                        {forWords(d.forWhom) && <span className="block text-xs text-[#514636]">{forWords(d.forWhom, me)}</span>}
                        <span className="block text-xs text-[#6b5d4a]">{past ? (isFreeCancel(d) ? "That's passed. Nothing to do. It stays booked." : startsSomething(d) ? "These charges apply now. Nothing to do. It stays booked." : "That date has passed.") : isFreeCancel(d) ? FREE_CANCEL_WORDS : ""}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>}
          </>
        )}
      </main>
    </div>
  );
}
