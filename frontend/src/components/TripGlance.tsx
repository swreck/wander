/**
 * TripGlance — the top of Home: what Larisa's Guide says matters now, for the person holding the phone.
 *
 * Before your part of the trip: when you leave (Julie flies Oct 13 even though Ken and Larisa start
 * Oct 5), your first day, and deadlines in the next two weeks — each saying whose booking and at what
 * time, in Japan time and your own.
 * During it: today (a flight day leads with when to leave for the airport; then what's next, the rest,
 * same-day plans added in Wander, and where you sleep tonight — or that you're in the air), a line for
 * tomorrow, and deadlines in the next few days. Tapping anything opens that day, at that line.
 * After the trip: welcome home.
 *
 * Everything comes from the Guide, in Larisa's words; nothing is invented or nudged. Wander's own
 * estimates (leave-by) say that they are estimates.
 */

import { Fragment, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { followingNow } from "../lib/following";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { guideData, planRefused, movedFrom, PLAN_ARRIVED, type TripGuideData, type GuideItem } from "../lib/guideData";
import { guideOwnerOf } from "../lib/tellGuideOwner";
import { ownFirstLine } from "../lib/leavingSoon";
import { myDays } from "../lib/planScreens";
import { cityRowFor } from "../lib/cityFor";
import { savedCopy } from "../lib/tripNotes";
import { sourcesData, savedSources, railAudience, legIsFor, isBookedTrain, colOf, twelveHour, sourceWordsFor, pickupProgress, untickedTickets, herTab, withTwelveHour, railNoteFor, type OtherSource, type Checklist, type RailRow } from "../lib/sources";
import { checklistTitle, DifferLine, TicketWarnings } from "./RailSheet";
import { warmCityPhoto } from "./CityArrival";
import TodayWeather from "./TodayWeather";
import { cityInTrip } from "../lib/cityColors";
import { KIND_MARK, markOf } from "../lib/lineMarks";
import CityPhotoBand from "./CityPhotoBand";
import BorderPapers, { PapersGuideOffer, BorderPapersToday } from "./BorderPapers";
import PlaceGallery from "./PlaceGallery";
import { dayLinePlaces, cityGalleryStops } from "../lib/cityGallery";
import { isPlanTrip } from "../lib/planTrip";
import { addedByWords, choiceIsFor } from "../lib/addedBy";
import { crossingFrom } from "../lib/phraseCountries";
import { sheetNotes, savedSheetNotes, airportWaysTo, type NotesByTab } from "../lib/sheetNotes";
import { loadMarks, savedMarks, deadlineKey, type Mark } from "../lib/actionMarks";
import { useLinePhotos, airportDirectionsHref } from "../lib/linePlaces";
import { placePhotoUrl, type PlaceHit } from "../lib/placePhotos";
import { usePlanRowPhotos } from "../lib/planRowPhotos";
import { zoneOfDay, countryOfDay, dayIsElsewhere, theCountry } from "../lib/dayZone";
import { TentativeTag } from "./TentativeTag";
import { NEXT_LINES, tomorrowShows } from "../lib/homeSimple";
import {
  ymd, clock, sortDay, timeLabel, itemTitle, isFor, partyOf, isLanding, nightOf, myNight, sleepsSomewhere,
  deadlineOver, deadlineOnDate, deadlineWhen, deadlineTimeWords, isOpening, openingAt, rowToOpen, leaveForAirport, tomorrowLeaveWords, minutesToClock,
  freshness, isPlanningNote, isFragmentTitle, deadlineJustPassed, leavingOn, checkoutBeforeFirst, leaveBeforeCheckout, leadItem, ownerlessInSplit, tabsDiffer, saidAgain, currentPlanLine, planLineEndSaid, currentUnownedLine,
  withCheckoutWho, oneRowEachHotel, mapsLink, stayMapsQuery, lateLeaveWords, landingStatus, checkinAfterLanding, zoneWords, lineClockWords, clockWordsBeside, landingTitle, bookedByName, bookedWords, askedOf, nowMinutesOn, finalArrival, operatedBy, tripClockMinutes, homeOnJapanDate, countryOfCity, partiesOf, zonedMoment, scheduledLanding, scheduledLandingAt, openQuestionsOn, besideHotel, voiceFor, noGroupWords, confirmationWords, isFreeCancel, FREE_CANCEL_WORDS, sameThing, differWordsFor, firstFlightFromAfar, flightBeforeWords, flightHomeMissing, mealTimeWords, routeOfDay,
  samePerson, travelerToday, deadlineIsMine, startsSomething, speaksAsHer, arrivedForTonight, getsYouTo, mealUnderWay, namesMe, lineNamesMe, outvoted, leavesMorningTownAt,
  doneThrough, todayInOrder, arrivalHourUnknown, isPlanEveningLine, sameDayLanding, planTailIndex, checkOutBeforeWords, stayPhone, checkinBefore,
  airportWords,
  landsLine, briefFlight, countdownWords, LEAVE_MINUTES_WITHIN,
} from "../lib/guideDisplay";
import { START_SIMPLE } from "../lib/startSimple";
import { HOME_NO_HOTEL } from "../lib/firstSteps";
import { type CurbWords, FirstCard } from "./HomeFirst";
import {
  firstLaterDay, laterWords, othersRowWords, lineHref, withOwnTravel, timedLinePassed, untimedBehind, ownTravelLine, checkinAt, untimedFlightNote, ownLandingLine, EVENING_FROM,
  flightEnds, withFlightEnds, othersAsLines, othersRow, hotelDirectionsHref, tomorrowPreview, tomorrowLeaveNote, addedPlanSlot, addedPlanUnderWay, ownLinesToday, moreTodayWords, ROW_PAD, startedLine, startedDirections, placeBeyondTitle, wokeHotelGoneAt, ridesDoneAt, begunOthersFirst, begunFirst,
  nextDirections, tomorrowLabel, ROW_MIN, partOfDayOver, leadsUntil, othersOver, othersBehind, onlyLineNote, travelAllDay, SEE_ALL_TODAY, tomorrowCityWords, travelSections, BEFORE_YOUR_FLIGHT, BEFORE_YOUR_TRAIN, waysToTravel, planeTonightWords,
  type FirstLine, type DayPlace, type DayLine, leaveHeading,
} from "../lib/homeFirst";

interface DayChoice { id: string; date: string; time: string | null; text: string; addedBy: string; fromGuideIdea?: boolean }

function phoneToday() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysBetween(a: string, b: string) {
  return Math.round((new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime()) / 86400000);
}

function dayLabel(date: string) {
  return new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" });
}

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

const toMin = (t: string | null) => (t ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5)) : -1);


/** "Ken & Larisa" → "Ken & Larisa's" booking; "Everyone" → nothing to add */
function whose(i: GuideItem, me: string | null | undefined) {
  if (!i.forWhom || /^everyone$/i.test(i.forWhom)) return null;
  return isFor(i, me) ? (followingNow() ? i.forWhom : `Yours (${i.forWhom})`) : `For ${i.forWhom}`;
}

function ItemLine({ i, me, stays, date, day, onOpen, picks, all, tz, railSaysIt, railArrives, sources, noGroup, splitDay, photo, photoN = 0, photoSoon = false, next, noTime = false, marks = false, was = null }: {
  /** the time the plan gave this line before it moved, said for a day (lib/guideData movedFrom, Batch 232q) */
  was?: string | null;
  /** Today's list on Home: each row wears its kind's mark where its time would be, and the rows sit 10 pt apart
   *  (Nov 30 2026); the Next box, the before-trip card and the check-outs list leave it off */
  marks?: boolean;
  /** a plan trip's day with no clock anywhere in the card: the time column is left out (Nov 30 2026) */
  noTime?: boolean;
  /** the place's checked photo (the day page's own), small at the line's end — or, for Next, filling the box's right side
   *  (Oct 16: Ken, "50-100% further" toward the visual; it never moves the page as it comes) */
  photo?: PlaceHit | null; next?: boolean;
  /** which of the place's photos (a plan trip's day gives each row of one place its own, as the day's screen does) */
  photoN?: number;
  /** its photo is being asked for: the photo's room is kept, so the words don't re-wrap when it comes */
  photoSoon?: boolean;
  /** Ken's rail sheet and any other source: what it has for a place her Guide asks you about (round 13) */
  sources?: OtherSource[];
  /** A line of her plan naming no group on a split day — said, with the group left unsaid (round 15) */
  noGroup?: boolean;
  /** The group splits today: your own lines say who you're with (round 15: "Larisa & Julie" was dropped on Home) */
  splitDay?: boolean;
  i: GuideItem; me?: string | null; stays: TripGuideData["stays"]; date: string; day?: GuideItem[];
  onOpen?: () => void; picks?: DayChoice[];
  /** The train row on the same card already says how her tabs and the rail sheet differ — not said twice */
  railSaysIt?: boolean;
  /** Her arrival line for a train the rail sheet books at another time: when the booked one arrives (round 13) */
  railArrives?: string | null;
  /** The whole Guide and the trip's zone: a landing then says where its flight stands, by the schedule */
  all?: GuideItem[]; tz?: string;
}) {
  // Next's photo, tapped: that place's photos, full screen (Dec 3 2026). Above the early return below, as a hook must be.
  const [gallery, setGallery] = useState(false);
  const maybe = i.title.startsWith("Maybe:");
  const v = voiceFor(me);
  const flightNow = all && tz ? landingStatus(i, all, tz) : null;
  const other = i.forWhom && !isFor(i, me) ? i.forWhom : null;
  // In Today's list a line that is someone else's reads quieter than your own (the fresh look, Nov 30 2026: the
  // organisers' flights, with their large times, were louder than a tour-only person's own day)
  const quiet = !!other && marks;
  // A morning the Guide lists two places: each hotel's own time and code, never blended into one line
  const bothLeaving = i.kind === "checkout" ? leavingOn(stays, date) : [];
  if (bothLeaving.length > 1) {
    const ownHotel = i.title.replace(/^Check out · /, "").toLowerCase();
    return (
      <li className="flex gap-3 py-1.5">
        <span className="w-[4.75rem] shrink-0 text-right text-sm text-[#3a3128]">Check out</span>
        <span className="flex-1 min-w-0 text-sm leading-snug text-[#3a3128]">
          {bothLeaving.map((s) => {
            const mine = ownHotel.includes(s.name.toLowerCase().split(" ")[0]);
            return (
              <span key={s.id} className="block">
                {s.name}: {mine && i.time ? `by ${clock(i.time)}` : `no check-out time in the ${v.plan ? "plan" : "Guide"}`}
                {mine && i.confirmation && <span className="text-xs text-[#6b5d4a] [overflow-wrap:anywhere]"> · confirmation {i.confirmation}</span>}
              </span>
            );
          })}
          <span className="block text-xs text-[#6b5d4a] mt-0.5">The {v.plan ? "plan" : "Guide"} lists both places — still being worked out.</span>
        </span>
      </li>
    );
  }
  // A line of her plan with choices: the group's pick (added in Wander), or that there's a choice to make
  const opts = i.kind === "block" ? (i.detail || "").split("\n").filter((l) => l.startsWith("Choice: ")).map((l) => l.slice(8).split(" — ")[0].trim()) : [];
  const pick = opts.length ? picks?.find((c) => opts.some((o) => c.text === `${i.title}: ${o}`)) : undefined;
  const body = (
    <>
      {/* (a row with no clock time in a day that has none wears its kind's mark in a narrow column — Nov 30 2026) */}
      {noTime && marks && <span data-row-mark aria-hidden className="w-6 shrink-0 text-center text-sm leading-snug">{markOf(i)}</span>}
      {!noTime && <span className={`w-[4.75rem] shrink-0 text-right text-sm ${quiet ? "text-[#6b5d4a]" : "text-[#3a3128]"} tabular-nums`}>
        {timeLabel(i, day)}
        {was && <span className="block text-xs text-[#8a3a1a]" data-was>was {was}</span>}
        {/* (a row with no time of its own, in a day that has times, wears its mark in the time column — never both) */}
        {marks && !timeLabel(i, day) && <span data-row-mark aria-hidden>{markOf(i)}</span>}
        {/* A time on another clock says whose (round 8: Julie's Home showed "12:00 PM" for a San Francisco take-off) */}
        {/* …and on a phone still on home time, so does a Japan time (round 11: "Tomorrow · 3:00 PM · Land at
            Narita" read as Wednesday afternoon in California; it's 11:00 PM Tuesday there) */}
        {/* (whose clock, by one rule with the day page: lib/guideDisplay lineClockWords, Batch 243 round three) */}
        {/* (only under a clock time, never under "On arrival": clockWordsBeside, Batch 244) */}
        {tz && i.time && (() => { const w = clockWordsBeside(timeLabel(i, day), i, tz); return w ? <span className="block text-xs text-[#6b5d4a]">{w}</span> : null; })()}
      </span>}
      <span className={`flex-1 min-w-0 text-sm leading-snug ${maybe ? "italic text-[#6b5d4a]" : quiet ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}>
        {i.kind === "deadline" && <span className="font-medium">Deadline · </span>}
        {landingTitle(i, me, itemTitle(i, stays, date))}{pick ? ` — ${pick.text.slice(i.title.length + 2)}` : ""}
        {pick && <span className="block text-xs text-[#3f5a2a] mt-0.5">The group's pick · {pick.addedBy} picked it in Wander</span>}
        {flightNow && <span className="block text-xs text-[#514636] mt-0.5">{flightNow}</span>}
        {/* Who flies it, and under which number: the counter to walk to and the number on the boards (Batch 199, Dec 14
            2026: Home said "DL 7861" on the morning Ken went to Korean Air's counter) */}
        {i.kind === "flight" && !isLanding(i) && (() => { const op = operatedBy(i.detail); return op ? <span className="block text-xs text-[#514636] mt-0.5">Operated by {op.by}{op.number ? ` as ${op.number}` : ""}</span> : null; })()}
        {i.kind === "flight" && !isLanding(i) && (() => { const lands = (i.detail || "").match(/Lands at [^\n|]+/)?.[0]; return lands ? <span className="block text-xs text-[#514636] mt-0.5">{landsLine(lands.trim())}</span> : null; })()}
        {opts.length > 0 && !pick && <span className="block text-xs text-[#8a5a1a] mt-0.5">{opts.length} places to choose from ›</span>}
        {i.kind !== "flight" && !railSaysIt && tabsDiffer(i).map((d) => <span key={d} className="block text-xs text-[#8a5a1a] mt-0.5">{differWordsFor(d, v, "on the day's screen")}</span>)}
        {railSaysIt && <span className="block text-xs text-[#6b5d4a] mt-0.5">The same train as the rail sheet's — the times differ, see below</span>}
        {/* (round 13: Oct 29's Home said "~2:00–2:30 Arrive KIX" under the 1:30 PM HARUKA, which arrives 2:50 PM) */}
        {railArrives && <span className="block text-xs text-[#8a5a1a] mt-0.5">Timed for the train in {v.her} tab — the booked train arrives {railArrives}</span>}
        {/* (the line you leave by first, as the day's screen says it — on Oct 18 Home said only "The hotel's check-out time
            is 12:00 PM", and a skimmer could think there was time till noon; user-ken1) */}
        {checkoutBeforeFirst(i, day) && (() => {
          const by = leaveBeforeCheckout(i, day);
          return <span className="block text-xs text-[#6b5d4a] mt-0.5">{by?.time ? `${checkOutBeforeWords(by, stays, date, day)}. The hotel's own check-out time is ${clock(i.time)}` : `The hotel's check-out time is ${clock(i.time)}`}</span>;
        })()}
        {/* (behind the start-simple switch, Batch 230: whose it is, said one way, as the day page says it: the line's own
            title names them first ("Ken & Larisa · …"), and then they are not named again under it) */}
        {START_SIMPLE && !followingNow() ? other && !landingTitle(i, me, itemTitle(i, stays, date)).startsWith(other) && <span className="block text-xs text-[#6b5d4a] mt-0.5">For {other}</span>
          : other && <span className="block text-xs text-[#6b5d4a] mt-0.5">For {other}</span>}
        {!other && splitDay && i.forWhom && !/^everyone$/i.test(i.forWhom) && <span className="block text-xs text-[#514636] mt-0.5">{followingNow() ? i.forWhom : <>Yours · {i.forWhom}</>}</span>}
        {noGroup && <span className="block text-xs text-[#6b5d4a] mt-0.5">{noGroupWords(i, v, me)}</span>}
        {!v.plan && askedOf(i, me, phoneToday(), all, tz) && <span className="block text-xs text-[#8a5a1a] mt-0.5">A question for you in Larisa's Guide — tap to tell her your answer.</span>}
        {askedOf(i, me, phoneToday(), all, tz) && sources?.length && /\?/.test(i.title) ? (() => { const n = railNoteFor(i.title, sources, me); return n ? <span className="block text-xs text-[#514636] mt-0.5">{n}</span> : null; })() : null}
        {/* A meal her Guide says isn't booked says so here too (round 12: "Ippudo Ramen" alone read as a booking) */}
        {i.kind === "meal" && /no reservation/i.test(i.detail || "") && <span className="block text-xs text-[#6b5d4a] mt-0.5">No reservation</span>}
        {/* Two places booked for one time: say so here too, never pick one */}
        {(() => { const two = (i.detail || "").match(/The .+ tab lists \d+ places for this date and time[^\n]*/)?.[0]; return two ? <span className="block text-xs text-[#8a5a1a] mt-0.5">{two}</span> : null; })()}
        {i.confirmation && !other && <span className="block text-xs text-[#6b5d4a] mt-0.5 [overflow-wrap:anywhere]">Confirmation {confirmationWords(i.confirmation)}</span>}
      </span>
    </>
  );
  const pic = photo ? (next
    // (Next: the photo fills the right of its box, fading into it — the box keeps its height, nothing below moves)
    // (a button of its own beside the row's: the row opens the day, the photo opens the place's photos; Dec 3 2026)
    ? <button type="button" data-next-photo aria-label={`Photos of ${photo.name || itemTitle(i, stays, date)}`} onClick={() => setGallery(true)} className="absolute inset-y-0 right-0 w-[36%] overflow-hidden rounded-r-lg">
        <img src={placePhotoUrl(photo, photoN, true)} alt="" className="absolute inset-0 w-full h-full object-cover" onError={(e) => { e.currentTarget.parentElement!.style.display = "none"; }} />
        <span aria-hidden className="absolute inset-0 bg-gradient-to-r from-[#f6f1e8] via-[#f6f1e8]/30 to-transparent" />
      </button>
    // (40 pt, over the row's own padding — a one-line row keeps its height as the photo comes: 0.124 layout shift at
    // 44 pt with no overlap; Oct 16)
    : <span aria-hidden className={`w-10 h-10 ${marks ? "-my-2" : "-my-1"} shrink-0 self-start rounded-md overflow-hidden bg-[#efe8dc]`}>
        <img src={placePhotoUrl(photo, photoN, true)} alt="" loading="lazy" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.parentElement!.style.visibility = "hidden"; }} />
      </span>)
    : photoSoon && !next ? <span aria-hidden data-photo-soon className={`w-10 h-10 ${marks ? "-my-2" : "-my-1"} shrink-0 self-start rounded-md bg-[#efe8dc]`} /> : null;
  // Every line opens its day, at that line (tapping "Hassun" on Home did nothing)
  return onOpen
    ? <li><button onClick={onOpen} className={`w-full text-left flex gap-3 ${marks ? "py-2.5" : "py-1.5"} min-h-[44px] ${(photo || photoSoon) && next ? "pr-[34%]" : ""}`}>{body}{!next && pic}</button>{next && pic}
        {gallery && photo && createPortal(<PlaceGallery hit={photo} title={itemTitle(i, stays, date)} time={i.time ? timeLabel(i, day) || null : null} map={null} onClose={() => setGallery(false)} />, document.body)}</li>
    : <li className={`flex gap-3 ${marks ? "py-2.5" : "py-1.5"}`}>{body}{!next && pic}</li>;
}

/**
 * `simple` (Batch 224, behind the start-simple switch; Home passes it for everyone but a follower): NEXT holds up to two
 * lines (lib/homeSimple NEXT_LINES) and "See all of today ›" leads to the rest; TOMORROW waits for 5:00 PM on the trip's
 * clock; the papers walk-through offer becomes the first row of Home's list; and "The plan was last updated …" goes to
 * the foot of Home ([data-plan-fresh-slot]). A border's own papers box stays here: it is a fact not to miss.
 */
export default function TripGlance({ tripId, simple = false }: { tripId: string; simple?: boolean }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const me = viewerOf(user) || null;
  const [data, setData] = useState<TripGuideData | null>(null);
  const [loading, setLoading] = useState(true);
  const [choices, setChoices] = useState<DayChoice[]>([]);
  const [phoneDay, setToday] = useState(phoneToday());
  const [, setNow] = useState(nowMinutes());
  // Other sources (Ken's rail sheet): the ticket pickup and today's trains
  // (this phone's copy at once; on a first open Home waits a moment for it with her Guide — journeys check, Oct 10:
  // Larisa's Home drew, then the rail sheet's lines arrived and pushed her day down 125 pt)
  const [otherSources, setOtherSources] = useState<OtherSource[]>(() => savedSources(tripId) || []);
  useEffect(() => {
    let cancelled = false;
    sourcesData(tripId).then((d) => { if (!cancelled) setOtherSources(d.sources); }).catch(() => { /* Home still shows her Guide */ });
    return () => { cancelled = true; };
  }, [tripId]);
  // Today's city's first-time photo, on the phone before its day is opened — the day shows it only if it's ready when
  // the day is drawn (Oct 10 re-audit: it landed over a day being read). A moment after Home, so it never slows Home.
  useEffect(() => {
    if (!data) return;
    const day = data.days.find((d) => ymd(d.date) === phoneDay);
    const city = data.trip.cities.find((c) => c.id === day?.cityId);
    if (!city || !cityInTrip(city, data.trip.cities, isPlanTrip(tripId))) return;
    const t = setTimeout(() => warmCityPhoto(city.id), 1500);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, phoneDay]);
  // Her other tabs' text — so "her Guide doesn't say" is only said when none of her tabs does
  // (this phone's copy at once, and never "her Guide doesn't say" before her tabs are known — journeys check, Oct 10: on
  // landing Julie first read "Getting from Narita to Imperial Hotel: her Guide doesn't say", then her notes replaced it)
  const [notesByTab, setNotesByTab] = useState<NotesByTab | null>(() => savedSheetNotes(tripId) ?? null);
  useEffect(() => {
    let cancelled = false;
    sheetNotes(tripId).then((n) => { if (!cancelled) setNotesByTab(n); });
    return () => { cancelled = true; };
  }, [tripId]);

  // (refused with no copy on the phone: the card's place says so, Batch 232p; lib/guideData asks again by itself and says
  // when the plan arrives, and the card is drawn then, with no tap)
  const [refused, setRefused] = useState(false);
  const [arrivals, setArrivals] = useState(0);
  useEffect(() => {
    const came = (e: Event) => { if ((e as CustomEvent<{ tripId: string }>).detail?.tripId === tripId) setArrivals((n) => n + 1); };
    window.addEventListener(PLAN_ARRIVED, came);
    return () => window.removeEventListener(PLAN_ARRIVED, came);
  }, [tripId]);
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const railKnown = savedSources(tripId) !== undefined;
    const rail = sourcesData(tripId).then((s) => s.sources).catch(() => null);
    guideData(tripId)
      .then(async (d) => {
        // (a first open: the rail sheet drawn with her Guide, not a moment after — at most 3 s more)
        const s = railKnown ? null : await Promise.race([rail, new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
        if (cancelled) return;
        if (s) setOtherSources(s);
        setData(d);
        setRefused(false);
      })
      .catch(() => { if (!cancelled) setRefused(planRefused(tripId)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [tripId, arrivals]);

  // Same-day plans people added in Wander, for today and tomorrow
  useEffect(() => {
    let cancelled = false;
    // (this phone's copy at once — plans added in Wander arrived after Home drew and moved it)
    const key = `wander:day-choices-all:${tripId}`;
    try { const kept = localStorage.getItem(key); if (kept) setChoices(JSON.parse(kept)); } catch { /* unreadable */ }
    const load = () => api.get<DayChoice[]>(`/day-choices/${tripId}`)
      .then((c) => { try { localStorage.setItem(key, JSON.stringify(c)); } catch { /* full */ } if (!cancelled) setChoices(c); })
      .catch(() => { /* not essential */ });
    load();
    window.addEventListener("wander:data-changed", load);
    return () => { cancelled = true; window.removeEventListener("wander:data-changed", load); };
  }, [tripId]);

  // Keep "today" and "next" honest if Home stays open across midnight or for hours — and the moment
  // the phone is picked up again (locked overnight, it must not show yesterday as today)
  useEffect(() => {
    const refresh = () => { setToday(phoneToday()); setNow(nowMinutes()); };
    const t = setInterval(refresh, 60_000);
    const onShow = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onShow);
    window.addEventListener("focus", refresh);
    return () => { clearInterval(t); document.removeEventListener("visibilitychange", onShow); window.removeEventListener("focus", refresh); };
  }, []);
  // Your own today: Japan's date once your plane has landed there, whatever the phone's clock (Oct 10 audit: a phone
  // still on California time after Julie landed kept her on the day she flew); worked out on every redraw
  const today = data ? travelerToday(data.items, me, data.trip.timeZone || "Asia/Tokyo", phoneDay) : phoneDay;
  // (a trip through several zones: "today" is the date where the plan has you — lib/guideDisplay travelerToday)
  // Today's lines of her plan with their places' checked photos — found as the day's screen finds them (its Maps search,
  // tonight's hotel, her Itinerary heading, the day's bookings), so each line shows the same photo on both (Oct 16)
  const linePlaces = useMemo(() => (data ? dayLinePlaces(data, me, today) : { blocks: [] as GuideItem[], cityId: null as string | null, ctx: {} }), [data, today, me]);
  const linePhoto = useLinePhotos(tripId, linePlaces.cityId, linePlaces.blocks, linePlaces.ctx);
  // Deadlines marked done in Wander by the person they're for (Oct 9) — Home stops listing them
  const [doneMarks, setDoneMarks] = useState<Map<string, Mark>>(() => savedMarks(tripId));
  useEffect(() => {
    let live = true;
    const get = () => loadMarks(tripId).then((m) => { if (live) setDoneMarks(m); });
    get();
    window.addEventListener("wander:marks-changed", get);
    return () => { live = false; window.removeEventListener("wander:marks-changed", get); };
  }, [tripId]);

  const view = useMemo(() => {
    if (!data) return null;
    const first = ymd(data.trip.startDate);
    const last = ymd(data.trip.endDate);
    // The clock of TODAY's day (its city's zone, else the trip's); `tripWide` is the trip's own, for the night
    const tripWide = data.trip.timeZone || "Asia/Tokyo";
    const tz = zoneOfDay(data.days, today, tripWide);
    const party = partyOf(data.items, me);
    // Your own first day: your first flight or check-in, when the Guide says whose they are (one rule with the
    // leaving-soon card's countdown — lib/leavingSoon.ts)
    // and the days the server says are theirs (a person who joins for part of the trip: from the list of people)
    const own = myDays(data.status?.mine, first, last, ownFirstLine(data.items, party));
    const myFirst = own.first;
    // (on my own first day, the lines that open it with no hour come after the flight that brings me: Batch 169)
    const on = (date: string) => sortDay(oneRowEachHotel(withCheckoutWho(data.items.filter((i) => ymd(i.date) === date && !["deadline", "stop", "weather", "block"].includes(i.kind) && !isPlanningNote(i) && !isFragmentTitle(i)), date, data.stays, data.items), data.stays, me), tz, undefined, date === own.first ? me : null);
    // Coming up — plus any that passed in the last day ("Passed"), so nobody wonders where one went
    // A passed one only when there's something it means for you (delight audit: Julie read "JUST PASSED · Free
    // cancellation ends · Yours" as "you missed something", and was handed Larisa's passed reconfirmation): a free-
    // cancellation window that closed asks nothing of anyone; a passed to-do is said only to whoever it belonged to
    const passedForMe = (i: GuideItem) => {
      if (/free cancel|cancel(lation)? free|last day to cancel/i.test(i.title) && !/reconfirm/i.test(i.title)) return false;
      const owner = i.forWhom && !/^everyone$/i.test(i.forWhom) ? (isFor(i, me) ? me : "someone else") : bookedByName(i)?.split(/\s+/)[0] || null;
      return !owner || !me || samePerson(owner, me);
    };
    // (only yours — one naming you, or no one; another party's to-do or theirs by name stays in Actions, folded; Oct 10
    // audit: Julie's Home led with Larisa's Robuchon reminder and Ken & Larisa's free cancellation)
    const deadlinesAhead = (from: string, span: number) => data.items
      .filter((i) => i.kind === "deadline" && deadlineIsMine(i, data.items, me) && !doneMarks.has(deadlineKey(i)) && (!deadlineOver(i, tz) || (deadlineJustPassed(i, tz) && passedForMe(i))) &&
        (ymd(i.date) >= from || deadlineOnDate(i, from) || deadlineJustPassed(i, tz)) && (i.windowStart || ymd(i.date)) <= addDays(from, span))
      // A window sorts by when it opens ("Oct 10 – 14" before an Oct 11 cutoff)
      .sort((a, b) => (a.windowStart || ymd(a.date)).localeCompare(b.windowStart || ymd(b.date)));
    // Larisa's detailed plan for a day (a day tab), in her order — Next weighs its times; a block at the
    // same time as an Itinerary line is that line said again, so the Itinerary's wording is kept
    const planOn = (date: string) => {
      const blocks = data.items.filter((i) => i.kind === "block" && ymd(i.date) === date).sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      // (a same-time match alone hid the 12:00 transfer to Kyoto Station behind the noon check-out)
      const overview = on(date);
      const noOwner = ownerlessInSplit(blocks);
      const said = (b: GuideItem) => overview.some((o) => saidAgain(b, o));
      return { all: blocks, noOwner, timed: blocks.filter((b) => b.time && !said(b) && !noOwner.has(b.id)),
        // (her lines naming no group on a split day — Home said them only when next, and 10:35–12:35 on Oct 28 looked
        // free: Maruni Toryo and the potter; round 15)
        unowned: blocks.filter((b) => b.time && !said(b) && noOwner.has(b.id)) };
    };
    // (`last` is the person's own last day from here on; `first` stays the trip's)
    return { first, last: own.last, joins: own.joins, noFlight: own.noFlight, tz, tripWide, myFirst, on, planOn, deadlinesAhead };
  }, [data, me, doneMarks, today]);
  // A plan trip's rows (it has no lines of her plan): each place's checked photo, the one its day's screen shows, for
  // today's rows, your first day's before the trip, and a hotel's deadline (Ken, Dec 3 2026: "I thought your goal was a
  // thumbnail photo by each location or activity."). A flight, a shuttle or a train names no place and has none.
  const planRow = usePlanRowPhotos(tripId, data, [today, view?.myFirst]);
  const photoOf = (i: GuideItem): PlaceHit | null => (i.kind === "block" ? linePhoto(i) : planRow(i)?.hit ?? null);
  const photoNOf = (i: GuideItem): number => (i.kind === "block" ? 0 : planRow(i)?.n ?? 0);
  const photoSoonOf = (i: GuideItem): boolean => i.kind !== "block" && planRow.soon(i);
  // Where Home keeps the day's weather line, just under the trip's dates (Ken, Oct 13: "63‑74°F, rain 6%      Go to
  // today ›" there, one line) — drawn from here, so it shows exactly when the Today card does
  const [weatherSlot, setWeatherSlot] = useState<Element | null>(null);
  // (the line comes with the Today card, after "Opening today…": the ? row moves down 44 pt as Home opens — layout
  // shift 0.028 at 402 and 375, under the 0.1 bar; Oct 13)
  useEffect(() => { setWeatherSlot(document.querySelector("[data-today-weather-slot]")); }, []);
  // (Batch 224: where Home keeps "The plan was last updated …", last on the page)
  const [freshSlot, setFreshSlot] = useState<Element | null>(null);
  useEffect(() => { if (simple) setFreshSlot(document.querySelector("[data-plan-fresh-slot]")); }, [simple]);

  // While it loads, hold its place: the calendar used to sit at the top for half a second, then drop ~500px when this
  // arrived, under a thumb about to tap a day (round 12). A calm card in its place keeps everything below still.
  if (!data || !view || !view.first || !view.last) {
    // (the plan refused, and no copy on the phone: one sentence in the card's place, Batch 232p. The lead's ruling, Dec 20
    // 2026, on reader-13's 2a: nothing false, and told plainly. Today and Scout stay on the bar)
    if (!loading && refused && !data) {
      return <section className="mb-4 rounded-xl bg-white border border-[#e0d8cc] p-4" role="status" data-plan-not-here>
        <p className="text-[15px] text-[#3a3128]">Your plan hasn't reached this phone yet, and Wander keeps trying.</p>
      </section>;
    }
    // (nothing at all once it has finished — no Guide, or no signal and no saved copy: the calendar says the rest)
    if (!loading) return null;
    return (
      // A full screen tall, so the calendar only ever moves while off-screen (60vh still let it shift 290px in view)
      <section className="mb-4 rounded-xl bg-white border border-[#e0d8cc] p-4 min-h-[100dvh]" aria-busy="true">
        <p className="text-sm text-[#6b5d4a]">Opening today…</p>
      </section>
    );
  }
  const { first, last, joins, noFlight, tz, tripWide, myFirst, on, planOn, deadlinesAhead } = view;

  const card = "mb-4 rounded-xl bg-white border border-[#e0d8cc] p-4";
  // Japan's own date and time (for the others, when you're not there yet)
  const japanToday = new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  const japanNowWords = new Date().toLocaleString("en-US", { timeZone: tz, weekday: "short", hour: "numeric", minute: "2-digit" });
  const openDay = (date: string, itemId?: string) => navigate(`/day/${date}${itemId ? `#item-${itemId}` : ""}`);
  const cityOn = (date: string) => data.days.find((x) => ymd(x.date) === date)?.city?.name || null;
  // (the day's own country first: December's first day is lived at home, though its town is Hanoi. Dec 1 2026)
  const countryOn = (date: string) => countryOfDay(data.days, date);
  // Where the others are on a Japan date: on a moving day, the move itself (round 8: at 10 AM on the Nagoya →
  // Tokyo day, Julie's Home said "the others are in Tokyo" while they were still in Nagoya or on the train) —
  // the same "from → to" the day screen's header uses
  // Before the others have landed, where they really are — by their flights' schedule, never the calendar's city
  // (round 12 blocker: at 9 AM in California Julie read "the others are in Okayama" while they were still home,
  // and the day it opened said "Should be in the air now")
  const othersArriving = (): string | null => {
    const now = Date.now();
    for (const p of partiesOf(data.items).filter((p) => !isFor({ forWhom: p }, me))) {
      const byDate = (a: GuideItem, b: GuideItem) => ymd(a.date).localeCompare(ymd(b.date));
      const land = data.items.filter((i) => isLanding(i) && i.forWhom === p && i.time && i.date).sort(byDate)[0];
      if (!land) continue;
      // A landing is their arrival only when nothing of theirs comes before it: a party whose first flight in the plan is
      // in the middle of the trip is already travelling (Nov 30 2026: on Dec 20, with Ken and Larisa five days into Hanoi,
      // someone joining on the 25th read that a party of three with them in it "haven't left home yet — they're due to land
      // at Tokyo Haneda", their Jan 2 flight on from Cambodia)
      const members = p.split(/\s*(?:&|\band\b|,)\s*/i).filter(Boolean);
      const hereBefore = data.stays.some((s) => s.checkInDate && ymd(s.checkInDate) < ymd(land.date) && members.some((m) => isFor({ forWhom: s.forWhom }, m)));
      if (hereBefore) continue;
      const landsAt = zonedMoment(ymd(land.date), toMin(land.time), land.timeZone || tz);
      const airport = land.title.replace(/^Land at /i, "").split(" · ")[0];
      if (now >= landsAt.getTime()) {
        // Landed, and still on the way to the day's city — until their last train that day arrives, or a few
        // hours with no trains (round 12: at 6:30 PM Andy read "the others are in Okayama" while Ken & Larisa
        // were at Shin-Osaka collecting tickets, before the 6:17 PM NOZOMI 77)
        const landDate = ymd(land.date);
        if (japanToday !== landDate) continue;
        const who = p.split(/\s*(?:&|and|,)\s*/i)[0];
        const arrivals = rail.flatMap((x) => x.s.rail
          .filter((r) => r.date === landDate && isBookedTrain(r) && legIsFor(r, x.s, who, x.ownerParty, x.groupSize))
          .map((r) => colOf(r.cols, /^arrive/)).filter(Boolean));
        const lastArrive = arrivals.sort().pop();
        // (…or all that day when they fly on from there and the plan holds no landing for that flight: after Seoul, Ken and
        // Larisa's flight to Hanoi has a departure and nothing else, and "the others are in Hanoi" would come hours early)
        const fliesOn = data.items.some((f) => f.kind === "flight" && !isLanding(f) && f.forWhom === p && f.time && f.date
          && zonedMoment(ymd(f.date), toMin(f.time), f.timeZone || tz).getTime() > landsAt.getTime()
          && zonedMoment(ymd(f.date), toMin(f.time), f.timeZone || tz).getTime() < landsAt.getTime() + 12 * 3600_000);
        const until = lastArrive ? zonedMoment(landDate, toMin(lastArrive.padStart(5, "0")), tz).getTime() : fliesOn ? Infinity : landsAt.getTime() + 3 * 3600_000;
        if (now >= until) continue;
        const city = cityOn(landDate);
        const landed = landsAt.toLocaleString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" });
        const due = lastArrive ? ` — due there about ${twelveHour(lastArrive)}` : "";
        return `${p} landed at ${airport} at ${landed}, by the schedule, and are on their way${city ? ` to ${city}` : ""}${due}`;
      }
      const dep = data.items.filter((f) => f.kind === "flight" && !isLanding(f) && f.forWhom === p && f.time && f.date).sort(byDate)[0];
      const depAt = dep ? zonedMoment(ymd(dep.date), toMin(dep.time), dep.timeZone || tz).getTime() : null;
      const when = landsAt.toLocaleString("en-US", { timeZone: tz, weekday: "short", hour: "numeric", minute: "2-digit" }).replace(",", "");
      return depAt !== null && now < depAt
        ? `${p} haven't left home yet — they're due to land at ${airport} ${when} ${zoneWords(tz)}`
        : `${p} should be in the air — due to land at ${airport} ${when} ${zoneWords(tz)}, by the schedule`;
    }
    return null;
  };
  const othersWhere = (date: string) => {
    const leaving = data.stays.find((s) => ymd(s.checkOutDate) === date);
    const from = leaving ? data.trip.cities?.find((c) => c.id === leaving.cityId)?.name : null;
    const to = cityOn(date);
    // (by the evening in Japan the day's travel is behind them — verify10: "the others travel from Hakata to Nagoya
    // today" at 11 PM Japan time)
    const jpHour = Number(new Date().toLocaleString("en-US", { timeZone: tz, hour: "numeric", hour12: false })) % 24;
    // (…or from the day's booked train's arrival, when there is one — verify11: still "travel … today" at 5:55 PM after
    // the NOZOMI 22 got in at 1:55 PM)
    const lastArrive = rail.flatMap((x) => x.s.rail.filter((r) => r.date === date && isBookedTrain(r)).map((r) => colOf(r.cols, /^arrive/)).filter(Boolean)).sort().pop();
    const arrived = lastArrive ? Date.now() >= zonedMoment(date, toMin(lastArrive.padStart(5, "0")), tz).getTime() : jpHour >= 18;
    // (Batch 243 H, the readers of Batch 241: on a plan trip "the others are in Hanoi" stated the plan's city as a fact;
    // Wander knows only what the plan has)
    if (from && to && from !== to) return arrived ? `${v.plan ? "the plan has the others" : "the others are"} in ${to} ${jpHour >= 18 ? "tonight" : "now"}, after the trip from ${from}` : `the others travel from ${from} to ${to} today`;
    return v.plan ? `the plan has the others in ${to || countryOn(date) || "the city of the day"}` : `the others are in ${to || countryOn(date) || "the city of the day"}`;
  };
  // Whose Guide it is — she is never told to ask herself (round 9: "ask Larisa if you're not sure", to Larisa)
  const owner = guideOwnerOf(data.trip.tagline);
  // How Wander speaks of the Guide to the person looking ("your Guide" to Larisa herself)
  const v = voiceFor(me, owner);
  const cantTell = owner && me && owner.toLowerCase() !== me.toLowerCase()
    ? `Wander can't tell whether it was done — ask ${owner} if you're not sure.` : "Wander can't tell whether it was done.";
  const bookedBy = bookedByName;
  // Ken's rail sheet: its pickup steps for the sheet owner's couple (their job), and each person's own trains
  const rail = otherSources.map((s) => ({ s, ...railAudience(data.items, s.owner) }));
  const pickups = rail.filter((x) => x.ownerParty && isFor({ forWhom: x.ownerParty }, me))
    .flatMap((x) => x.s.checklists.filter((c) => c.date && c.date >= today).map((c) => ({ s: x.s, c: c as Checklist & { date: string } })));
  const trainsOn = (date: string) => rail.flatMap((x) => x.s.rail
    .filter((r) => r.date === date && isBookedTrain(r) && legIsFor(r, x.s, me, x.ownerParty, x.groupSize))
    .map((r) => ({ s: x.s, r })));
  const pickupLink = ({ s, c }: (typeof pickups)[number], lead: string) => {
    // "for before you go" while you're still home — the morning you fly too, the last chance to pack the card and the
    // 4-digit IDs (round 13: on Oct 5 at 8:30 AM it had gone, though neither step was ticked); from the next day it's past
    const before = today <= myFirst ? c.steps.filter((x) => /^before travel/i.test(colOf(x.cols, /^step$/))).length : 0;
    return (
      <button key={`${s.id}-${c.tab}`} onClick={() => navigate(`/checklist/${encodeURIComponent(s.id)}/${encodeURIComponent(c.tab)}`)}
        className="w-full text-left text-sm text-[#514636] min-h-[44px] py-1.5">
        <span className="text-[#8a5a1a]">{lead}</span>{checklistTitle(c.tab)}: the steps{before ? ` — ${before === 1 ? "one is" : `${before} are`} for before you go` : ""}{(() => { const p = pickupProgress(s.id, c); return !p.done ? "" : p.tickets.of ? ` — ${p.tickets.done} of ${p.tickets.of} tickets ticked` : ` — ${p.done} of ${p.of} ticked`; })()} ›
        <span className="block text-xs text-[#6b5d4a] mt-0.5">From {sourceWordsFor(s, me)}</span>
      </button>
    );
  };
  const f = freshness(data.status?.current?.importedAt, new Date(), tz, { me, plan: v.plan, sources: data.status?.current?.planSources });
  const freshLine = f && (
    <p className={`text-xs mt-3 ${f.old ? "text-[#8a5a1a]" : "text-[#6b5d4a]"}`}>
      {v.plan ? f.line : <>{v.mine ? f.text.replace(/^Larisa's Guide/, "Your Guide") : f.text}.{f.old && !v.mine ? " Larisa may have changed things since." : ""}</>}
    </p>
  );
  // (Batch 224: at Home's foot, not in the card)
  const placedFresh = !simple ? freshLine : freshLine && freshSlot ? createPortal(freshLine, freshSlot) : null;

  const DeadlineList = ({ list, title }: { list: GuideItem[]; title: string }) => list.length === 0 ? null : (
    <div className="mt-2 pt-3 border-t border-[#efe9df]">
      <h3 className="text-xs uppercase tracking-wide text-[#8a5a1a] mb-1">{title}</h3>
      <ul>
        {list.map((i) => {
          const time = deadlineTimeWords(i, tz);
          const who = whose(i, me);
          const passed = deadlineOver(i, tz);
          return (
            <li key={i.id}>
              <button onClick={() => { const t = rowToOpen(i, data.items); openDay(ymd(t.date), t.id); }} className="w-full text-left py-1.5 min-h-[44px] flex items-center gap-3">
               <span className="block flex-1 min-w-0">
                <span className={`block text-sm ${passed ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}>
                  {/* Under "Just passed" the heading says it once (round 9: "JUST PASSED / Passed · …") */}
                  {passed && title !== "Deadlines coming up" && title !== "Deadlines in the next few days" ? null : <><span className="text-[#8a5a1a]">{passed ? "Passed" : deadlineWhen(i, today)}</span> · </>}{i.title}
                </span>
                {/* Whose booking it is, when no one's name is on the line (round 9: Julie asked "do I have to call a
                    restaurant in Tokyo?" about Larisa's Robuchon booking) — for charges that have started, whose name
                    it's booked under, not anyone's to-do (re-audit 2) */}
                {(who || time || bookedBy(i)) && <span className="block text-xs text-[#6b5d4a] mt-0.5">{[passed && startsSomething(i) ? bookedWords(i, me) : who || bookedWords(i, me), passed && startsSomething(i) ? null : time].filter(Boolean).join(" · ")}</span>}
                {passed && startsSomething(i) && <span className="block text-xs text-[#6b5d4a] mt-0.5">These charges apply now. Nothing to do. It stays booked.</span>}
                {!passed && isFreeCancel(i) && <span className="block text-xs text-[#6b5d4a] mt-0.5">{FREE_CANCEL_WORDS}</span>}
                {passed && /reconfirm|confirm|call|book|pay|send|submit|register/i.test(i.title) && (
                  <span className="block text-xs text-[#6b5d4a] mt-0.5">{cantTell}</span>
                )}
               </span>
                {/* (a hotel's deadline: that hotel's photo, the one its check-in row shows; Dec 3 2026) */}
                {(() => { const p = planRow(i); return p ? (
                  <span aria-hidden data-deadline-photo className="w-10 h-10 shrink-0 rounded-md overflow-hidden bg-[#efe8dc]">
                    <img src={placePhotoUrl(p.hit, p.n, true)} alt="" loading="lazy" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.parentElement!.style.visibility = "hidden"; }} />
                  </span>
                ) : planRow.soon(i) ? <span aria-hidden data-photo-soon className="w-10 h-10 shrink-0 rounded-md bg-[#efe8dc]" /> : null; })()}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );

  // ── After the trip ──
  // The flight home, by its schedule: until about when it lands, it's still the flight — not yet "welcome home"
  // (the trip's clock turns past the last day at midnight in Japan, hours before the plane lands; charm item C6)
  const homeFlight = data.items.find((i) => i.kind === "flight" && !isLanding(i) && !!i.time && ymd(i.date) === last && isFor(i, me));
  {
    const departs = homeFlight ? zonedMoment(last, toMin(homeFlight.time!), homeFlight.timeZone || tz) : null;
    const lands = homeFlight ? ((homeFlight.detail || "").match(/Lands at [^\n|]+/)?.[0] || "").trim() : "";
    // Until it lands, by its schedule ("Lands at San Francisco (SFO) Thu, Oct 29, 12:30 PM California time") — at 3 PM
    // at home, Home still said "Should be in the air" (tester t4); with no landing time, about 11 hours after it leaves
    const landsAt = scheduledLanding(homeFlight?.detail, last.slice(0, 4));
    const stillFlying = departs && Date.now() < (landsAt ? landsAt.getTime() + 30 * 60_000 : departs.getTime() + 11 * 3600_000);
    // At home in California it's still Oct 29 after landing — the phone's date is the last day, but the trip is over
    const landedHome = !!departs && !stillFlying && Date.now() > departs.getTime();
    if (today > last || (today === last && landedHome)) {
    if (stillFlying) {
      return (
        <section className={card}>
          <div className="rounded-lg bg-[#514636] text-white px-3 py-2">
            <p className="text-base leading-snug">{landsAt && Date.now() > landsAt.getTime() ? "Should have landed" : "Should be in the air"} · {homeFlight!.title}</p>
            {lands && <p className="text-sm text-white/85 mt-0.5">{landsLine(lands)}</p>}
            <p className="text-sm text-white/85 mt-1">Safe travels home.</p>
          </div>
        </section>
      );
    }
    // Your own trip: from your first day, the places you were (Andy joined in Tokyo on Oct 14 — "25 days · 8 places,
    // from Okayama" was the group's trip, not his; tester t5)
    const tripDays = data.days.map((d) => ymd(d.date)).filter((d) => d >= myFirst && d <= last);
    // (the city the trip leaves from is the first day's only when no hotel of the trip is in it: Japan began in San
    // Francisco. December begins in Hanoi, a place of the trip, and "3 places, from Hué" had dropped it; Nov 30 2026)
    const firstDay = data.days.find((d) => ymd(d.date) === first);
    const homeCity = firstDay && !data.stays.some((s) => s.cityId === firstDay.cityId) ? firstDay.city?.name : undefined;
    const places = Array.from(new Set([...data.days].filter((d) => ymd(d.date) >= myFirst && ymd(d.date) <= last)
      .sort((a, b) => ymd(a.date).localeCompare(ymd(b.date)))
      .map((d) => d.city?.name).filter((n): n is string => !!n && n !== homeCity)));
    const keptNotes = (savedCopy(data.trip.id)?.notes || []).some((n) => n.mine);
    return (
      // (behind the start-simple switch, the same gap under it as between any two cards: Scout's card follows; Batch 232c)
      <section className={START_SIMPLE && simple ? "mb-3 rounded-2xl overflow-hidden border border-[#e0d8cc] bg-white" : "rounded-2xl overflow-hidden border border-[#e0d8cc] bg-white"}>
        <div className="px-4 pt-5 pb-4 bg-gradient-to-br from-[#F2ECDE] via-[#F2E0DE] to-[#DEE6F2]">
          <p className="text-[28px] leading-tight font-light tracking-wide text-[#3a3128]">Welcome home{me ? `, ${me}` : ""}.</p>
          <p className="text-sm text-[#514636] mt-1">{tripDays.length} days{places.length ? ` · ${places.length} places, from ${places[0]} to ${places[places.length - 1]}` : ""}.</p>
        </div>
        {START_SIMPLE && simple ? (
          // (the new Home: the three rows in the day rows' one weight and size, parted by the same hairlines; round three, the
          // lead: the first stood bold over two regular rows with no line between them)
          <ul className="px-4 py-1 [&>li+li]:border-t [&>li+li]:border-[#efe9df]" data-after-trip-rows>
            {[
              { words: "The story of the trip ›", open: () => navigate("/story") },
              { words: keptNotes ? "Your trip notes — every word you kept ›" : "Your trip notes ›", open: () => navigate("/notes") },
              { words: "Look back at the last day ›", open: () => openDay(last) },
            ].map((r) => (
              <li key={r.words}><button type="button" onClick={r.open} className="w-full text-left text-sm text-[#3a3128] flex items-center"
                style={{ paddingTop: ROW_PAD, paddingBottom: ROW_PAD, minHeight: ROW_MIN }}>{r.words}</button></li>
            ))}
          </ul>
        ) : <div className="px-4 py-2">
          {/* (the trip day by day — her plan, its photos, everyone's own words; tourist72: nothing led to it) */}
          <button onClick={() => navigate("/story")} className="w-full text-left min-h-[44px] text-sm font-medium text-[#3a3128]">The story of the trip ›</button>
          <button onClick={() => navigate("/notes")} className="w-full text-left min-h-[44px] text-sm text-[#514636]">
            {/* (this phone's copy can't know about notes written elsewhere — "Write down…" was shown to someone with
                notes; tester k1 — so a promise only when it can see them) */}
            {keptNotes ? "Your trip notes — every word you kept ›" : "Your trip notes ›"}
          </button>
          <button onClick={() => openDay(last)} className="w-full text-left min-h-[44px] text-sm text-[#514636]">Look back at the last day ›</button>
        </div>}
      </section>
    );
    }
  }

  // ── Before your part of the trip ──
  if (today < myFirst) {
    const n = daysBetween(today, myFirst);
    const groupStarted = myFirst !== first;
    // Your own lines that day (your flight), not the others' plans for the same date
    const onFirst = on(myFirst);
    const ownFirst = onFirst.filter((i) => i.forWhom && !/^everyone$/i.test(i.forWhom) && isFor(i, me));
    // (someone who joins on the list's day has no flight of their own here: the lines that name them, or everyone)
    const firstItems = groupStarted && !joins ? ownFirst : onFirst.filter((i) => isFor(i, me));
    // The city of your own first day gets its photo band, when it's in the trip's countries (Nov 30 2026)
    // (this person's own city that day, lib/cityFor: the four who land in Hanoi on Dec 21 read "Ho Chi Minh City" here; Batch 155)
    // Their first flight in Wander leaves from far from where the phone is (Seoul, read in California): the day it lands,
    // no day count, and that the flight before it isn't here (Batch 165; lib/guideDisplay firstFlightFromAfar)
    const afar = groupStarted && !joins ? firstFlightFromAfar(data.items, me, myFirst) : null;
    const firstCity = cityRowFor(data, me, myFirst) || data.trip.cities.find((c) => c.id === data.days.find((d) => ymd(d.date) === myFirst)?.cityId);
    // (over the city's band, the city a person flies to: "You leave tomorrow for"; Batch 241 round three)
    const banded = isPlanTrip(tripId) && !!firstCity && cityInTrip(firstCity, data.trip.cities, isPlanTrip(tripId));
    const beforeHeading = (
      <h2 className="text-xs uppercase tracking-wide text-[#6b5d4a]">
        {afar?.lands
          ? `${followingNow() ? "They" : "You"} land ${afar.lands}`
          : joins || afar
          ? (n === 1 ? `${followingNow() ? "They" : "You"} join the trip tomorrow` : `${followingNow() ? "They" : "You"} join the trip in ${n} days`)
          : groupStarted
          ? leaveHeading(n, followingNow(), banded)
          : (n === 1 ? "The trip starts tomorrow" : `The trip starts in ${n} days`)}
      </h2>
    );
    return (
      <section className={card}>
        {firstCity && cityInTrip(firstCity, data.trip.cities, isPlanTrip(tripId))
          ? <CityPhotoBand city={firstCity} cities={data.trip.cities} planTrip={isPlanTrip(tripId)} places={() => cityGalleryStops(data, me, firstCity.id)}>{beforeHeading}</CityPhotoBand>
          : beforeHeading}
        {/* (to the day at your own first line — your flight — not its top, where the others' plans come first; journeys
            check, Oct 10: Julie's flight was the seventh card, below the fold) */}
        <button onClick={() => openDay(myFirst, firstItems[0]?.id)} className="w-full text-left mt-1">
          <p className="text-base text-[#3a3128]">{dayLabel(myFirst)}</p>
          {firstItems.length > 0 && <ul className="mt-1">{firstItems.slice(0, 2).map((i) => <ItemLine key={i.id} i={i} me={me} stays={data.stays} date={myFirst} all={data.items} tz={tz} marks photo={photoOf(i)} photoN={photoNOf(i)} photoSoon={photoSoonOf(i)} />)}</ul>}
          <span className="inline-flex items-center min-h-[44px] text-sm text-[#514636]">See the day ›</span>
        </button>
        {noFlight && <p className="text-xs text-[#6b5d4a]">Your flights aren't in Wander.</p>}
        {afar && <p className="text-xs text-[#6b5d4a]" data-flight-before>{flightBeforeWords(afar.from)}</p>}
        {/* Papers for immigration, from three days before the first border: kept while there's still signal at home */}
        <BorderPapers tripId={tripId} data={data} me={me} tz={data.trip.timeZone || "Asia/Tokyo"} className="mt-2" simple={simple} />
        {/* (someone with a border ahead and nothing kept: the walk-through, Batch 200; under the start-simple switch, the
            first row of Home's list instead) */}
        {!simple && <PapersGuideOffer tripId={tripId} data={data} me={me} tz={data.trip.timeZone || "Asia/Tokyo"} className="mt-2" />}
        {groupStarted && today < first && (
          <p className="text-xs text-[#6b5d4a]">The trip itself starts {dayLabel(first)}.</p>
        )}
        {groupStarted && japanToday >= first && japanToday <= last && (
          // The others live on Japan's clock: when it's Wednesday evening here, it's already Thursday there
          <button onClick={() => openDay(japanToday)} className="w-full text-left text-sm text-[#514636] min-h-[44px]">
            Right now {countryOn(japanToday) ? `in ${theCountry(countryOn(japanToday)!)} ` : ""}({japanNowWords}): {othersArriving() || othersWhere(japanToday)} ›
          </button>
        )}
        {/* The ticket pickup (Ken's rail sheet): two of its steps are for before you leave home */}
        {pickups.length > 0 && <div className="mt-2 pt-2 border-t border-[#efe9df]">{pickups.map((p) => pickupLink(p, `${dayLabel(p.c.date)} · `))}</div>}
        {/* A passed one goes under its own heading, as during the trip (round 8: "Ended" sat under "coming up") */}
        <DeadlineList list={deadlinesAhead(today, 14).filter((i) => !deadlineOver(i, tz))} title="Deadlines coming up" />
        {/* (charges that have started aren't "passed" — they're in effect; re-audit 2: Larisa's Home said "Just passed") */}
        <DeadlineList list={deadlinesAhead(today, 14).filter((i) => deadlineOver(i, tz) && !startsSomething(i))} title="Just passed" />
        <DeadlineList list={deadlinesAhead(today, 14).filter((i) => deadlineOver(i, tz) && startsSomething(i))} title="Now in effect" />
        {placedFresh}
      </section>
    );
  }

  // ── During the trip ──
  const todays = on(today);
  // (on a Japan date you're still at home: only lines that name you — verify 4, Oct 10: on the morning Julie flies, Home
  // said "Now · Tapas Molecular Bar" and "Next · 8:00 PM … Tapas", Ken and Larisa's table for two in Tokyo)
  const homeToday = !!homeOnJapanDate(data.items, me, today, tz);
  const namedForMe = (i: GuideItem) => (!!i.forWhom && !/^everyone$/i.test(i.forWhom) && isFor(i, me)) || namesMe(i.title, me);
  const mineToday = todays.filter((i) => isFor(i, me) && (!homeToday || namedForMe(i)));
  const night = today < last ? myNight(nightOf(today, data.stays, data.items, tripWide, true), me) : null;
  const flight = mineToday.find((i) => i.kind === "flight" && !isLanding(i) && i.time);
  const plan = planOn(today);
  // Her own plan for getting to the airport replaces Wander's estimate
  // (a plan trip: its own "Shuttle to the airport" line is the plan for getting there, Nov 30 2026)
  const herAirportPlan = plan.all.some((b) => /haruka|airport|\bKIX\b|transfer/i.test(b.title))
    || (v.plan && mineToday.some((i) => i.kind === "travel" && /airport/i.test(i.title)));
  const leave = flight && !herAirportPlan ? leaveForAirport(flight, cityOn(today)) : null;
  const flightAt = flight ? toMin(flight.time) : -1;
  // Right now, on the clock each time is on: Japan's for her Guide's lines, a flight's own for a flight from home.
  // The phone's clock only matches when the phone is in Japan (round 11: at 1:00 AM in California, Julie was told
  // Narita's 3:00 PM landing was 14 hours away; it had been due two hours earlier)
  const tripNow = nowMinutesOn(today, tz);
  // (behind you once you've reached tonight's place: the check-out and the lines with no time that got you here — Ken,
  // Oct 10: at the Hakata hotel in the evening, he was still told about the local train to Hakata)
  const lastArr = trainsOn(today).map(({ r }) => colOf(r.cols, /^arrive/)).filter(Boolean).map((a) => toMin(a.padStart(5, "0"))).sort((a, b) => b - a)[0] ?? null;
  // (…or once the booked train that brings you here has arrived; and the check-out, once your first booked train has
  // left — Sweep B: at 2:30 PM on Oct 11, in Nagoya since 1:55, the Hakata check-out was still ahead — as on the day)
  const depMin = ({ r }: { r: RailRow }) => toMin(colOf(r.cols, /^depart/).padStart(5, "0"));
  const hereBy = trainsOn(today).filter(({ r }) => getsYouTo(colOf(r.cols, /^route$/), cityOn(today) || "") && colOf(r.cols, /^arrive/))
    .map(({ r }) => toMin(colOf(r.cols, /^arrive/).padStart(5, "0"))).sort((a, b) => b - a)[0] ?? null;
  const arrived = arrivedForTonight(todays, me, tripNow, lastArr)
    || (hereBy !== null && hereBy === lastArr && tripNow >= hereBy && !todays.some((i) => isLanding(i) && isFor(i, me)));
  const leftOnTrain = trainsOn(today).some((t) => depMin(t) < tripNow);
  // A plan trip's day has no clock: what is behind me is what doneThrough says from the order of the lines (Nov 30 2026)
  const staysTonight = !!night && sleepsSomewhere(night);
  // (the night I arrive with no flight of mine in Wander: my check-in is never behind me — Batch 169)
  const arrivalUnknown = v.plan && arrivalHourUnknown(data.items, me, today);
  // (the day page asks the same question with the same words, so the two never disagree about what is behind me: the
  // person's last timed line of the day stays three hours, lib/guideDisplay LAST_LINE_HELD_MIN. Batch 232r round two)
  const done = v.plan ? doneThrough(todays, me, tripNow, { tripZone: tz, staysTonight, arrivalUnknown }) : new Set<string>();
  const T = v.plan ? todayInOrder(todays, me, tripNow, { tripZone: tz, staysTonight, arrivalUnknown }) : { lines: [] as GuideItem[], nextTimed: null as GuideItem | null };
  const gotHere = (i: GuideItem) => v.plan ? done.has(i.id)
    : !i.time && ((i.kind === "checkout" && (arrived || leftOnTrain)) || (arrived && getsYouTo(i.title, cityOn(today) || "")));
  const nowFor = (i: { timeZone?: string | null }) => (i.timeZone && i.timeZone !== tz ? nowMinutesOn(today, i.timeZone) : tripNow);
  const flightNow = flight ? nowFor(flight) : tripNow;
  const showLeave = !!leave && flightNow < flightAt;
  const appointments = [...mineToday.filter((i) => i.time && !["checkout", "checkin"].includes(i.kind)), ...plan.timed.filter((b) => isFor(b, me) && (!homeToday || namedForMe(b)))]
    .sort((a, b) => tripClockMinutes(a, tz) - tripClockMinutes(b, tz));
  // Where her plan puts you right now ("MIHO Museum, until ~12:35 PM") — only a line with your name on it,
  // or one for everybody outside a split; never a guess
  const current = currentPlanLine(plan.all, tripNow, me);
  // Your booked meal under way leads her line at that hour (Sweep B: the Robuchon dinner's name flipped at 6:00 PM)
  const mealNow = homeToday ? undefined : mealUnderWay([...todays, ...plan.all], tripNow, me);
  const mealLeads = !!mealNow && !!current && (!current.time || toMin(current.time) <= toMin(mealNow.time!));
  // Under way with no group named (Maruni Toryo, 10:35–11:35): said as now, its group left unsaid
  const currentUnowned = !current && !mealNow ? currentUnownedLine(plan.all, tripNow) : undefined;
  // On a train now (Ken's rail sheet): until it arrives, arriving is what's next — her lines timed before then aren't
  // "Next" or listed (round 12: on the 1:30 PM HARUKA, "Next · ~2:00–2:30 Arrive KIX" — her arrival for her 12:30 train)
  const ridingArr = (() => {
    for (const { r } of trainsOn(today)) {
      const d = toMin(colOf(r.cols, /^depart/).padStart(5, "0"));
      const a0 = colOf(r.cols, /^arrive/);
      const a = a0 ? toMin(a0.padStart(5, "0")) : null;
      if (a !== null && a > d && d < tripNow && tripNow < a) return a;
    }
    return null;
  })();
  // Her line for a train the rail sheet has at another time: the train's row says the whole difference once
  // (delight audit: Oct 29's Home said it twice, in two wordings, about eight amber lines)
  const railSaysIt = (g: GuideItem) => !!g.time && trainsOn(today).length > 0 && rail.some((x) => x.s.differs.some((d) => d.date === today
    && d.guideSays === (g.endTime ? `${twelveHour(g.time!)}–${twelveHour(g.endTime)}` : twelveHour(g.time!))));
  // Her "Arrive KIX" line, on a day the rail sheet books that train at another time than her tab: the booked arrival
  const railArrives = (g: GuideItem): string | null => {
    if (!g.time || !/\barriv/i.test(g.title)) return null;
    for (const { s, r } of trainsOn(today)) {
      if (!s.differs.some((d) => d.date === today && d.row === r.row)) continue;
      const to = (colOf(r.cols, /^route$/).split(/→|->/)[1] || "").trim().split(/[\s(]/)[0];
      const arr = colOf(r.cols, /^arrive/);
      if (to && arr && new RegExp(`\\b${to.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(g.title)) return twelveHour(arr);
    }
    return null;
  };
  // Just landed, before your first booked train: the rail sheet's leg with no booking that comes before it
  const myRail = rail.flatMap((x) => x.s.rail.filter((r) => r.date === today && legIsFor(r, x.s, me, x.ownerParty, x.groupSize)).map((r) => ({ s: x.s, r })));
  const depOf = (r: RailRow) => toMin(colOf(r.cols, /^depart/).padStart(5, "0"));
  const firstBooked = myRail.filter(({ r }) => isBookedTrain(r)).sort((a, b) => depOf(a.r) - depOf(b.r))[0];
  const myParty = partyOf(data.items, me);
  // (or, on a plan trip, a flight of mine that lands the day it leaves: Batch 169, lib/guideDisplay sameDayLanding)
  const landedToday = data.items.find((l) => isLanding(l) && l.forWhom === myParty && l.time && ymd(l.date) === today)
    || (v.plan ? sameDayLanding(data.items, me, today) : null) || undefined;
  // (until you're on your way: a pickup step ticked, or 90 minutes after landing — as on Now)
  const pickupStarted = firstBooked ? firstBooked.s.checklists.some((c) => c.date === today && pickupProgress(firstBooked.s.id, c).started) : false;
  const legBefore = firstBooked && landedToday && tripNow >= toMin(landedToday.time!) && tripNow < toMin(landedToday.time!) + 90 && !pickupStarted
    && tripNow < depOf(firstBooked.r)
    ? myRail.find(({ s, r }) => s.id === firstBooked.s.id && !isBookedTrain(r) && r.row < firstBooked.r.row) : undefined;
  const duringRide = (i: GuideItem) => ridingArr !== null && i.kind !== "flight" && !!i.time && toMin(i.time) < ridingArr;
  // Her line for a train the rail sheet has at another time: the train row shows it once, with the difference — her
  // line isn't Next or listed again (delight audit: Oct 29's Home showed the HARUKA twice, explained twice)
  const sameTrainAsRail = (g: GuideItem) => !!g.time && rail.some((x) => x.s.differs.some((d) => d.date === today
    && d.guideSays === (g.endTime ? `${twelveHour(g.time!)}–${twelveHour(g.endTime)}` : twelveHour(g.time!))));
  const dayWithPlanAll = [...todays, ...plan.all];
  // (never a line another tab puts at another hour while this hour's line agrees — Sweep A, Oct 28: "Next 8:00 PM Cafe
  // Ensou", the Shigaraki lunch café)
  // (a plan trip's line I'm on, kept by doneThrough for its first hour, is said as now: Batch 171)
  const underWay = v.plan && T.nextTimed && T.nextTimed.time && tripClockMinutes(T.nextTimed, tz) <= tripNow ? T.nextTimed : null;
  const next = appointments.find((i) => (toMin(i.time) >= nowFor(i) || i === underWay) && i !== current && !duringRide(i) && !sameTrainAsRail(i) && !outvoted(i, dayWithPlanAll));
  const currentRough = !!current && (/^~/.test(current.timeText || "") || (current.detail || "").includes("Times are Larisa's estimate."));
  // Leaving a hotel this morning comes before whatever is next ("by noon" isn't after an 8:30 meeting)
  // A check-out whose time has gone by (noon, when it's 3pm) is done — it no longer leads the card
  const checkedOut = plan.all.some((b) => b.time && /check\s*-?\s*out/i.test(b.title) && toMin(b.time) < tripNow);
  const checkouts = checkedOut ? [] : todays.filter((i) => i.kind === "checkout" && isFor(i, me) && !gotHere(i) && (!i.time || toMin(i.time) >= nowFor(i)));
  const dayWithPlan = [...todays, ...plan.all];
  // Before noon, with nothing under way: her untimed "Morning" line for you (shown above Next)
  const morningNow = !current && !currentUnowned && tripNow < 12 * 60
    ? plan.all.find((b) => !b.time && /^\s*(this\s+)?morning\b/i.test(b.timeText || "") && isFor(b, me) && !plan.noOwner.has(b.id))
    : undefined;
  // A line nobody's name is on during a split, before "Next": said, never assigned
  const unownedSoon = plan.all.find((b) => b !== currentUnowned && plan.noOwner.has(b.id) && b.time && toMin(b.time) >= tripNow && (!next?.time || toMin(b.time) < toMin(next.time)));
  // Her remaining plan lines for you, after "Next" (Home skipped her 5:00 return to the hotel)
  const planRows = plan.timed.filter((b) => isFor(b, me) && b !== next && b !== current && toMin(b.time) > tripNow && !duringRide(b)
    && !(trainsOn(today).length > 0 && sameTrainAsRail(b)));
  // …and her lines naming no group, still to come — with that said (not the one already shown as next or now)
  const unownedRows = plan.unowned.filter((b) => b !== unownedSoon && b !== currentUnowned && toMin(b.time!) > tripNow && !duringRide(b));
  // After the flight home has left: say so, and when it lands (the day's other lines are behind them)
  // (…until half an hour past its scheduled landing, when it says one: Dec 1 2026, at 10:30 PM in Hanoi, 45 minutes
  // after DL 7807 was due in, Home still said "Should be in the air". The flight home is over before this: the trip is)
  const flightLanded = !!flight && (() => { const l = scheduledLandingAt(flight.detail, today.slice(0, 4), today); return !!l && Date.now() > l.at.getTime() + 30 * 60_000; })();
  const departed = !!flight && flightNow >= flightAt && !flightLanded;
  // (past its scheduled landing the card says that: at 12:30 PM in Hanoi, twenty minutes after a 12:10 landing, it still
  // read "Should be in the air"; fresh look, Dec 15 2026)
  const dueIn = departed && (() => { const l = scheduledLandingAt(flight!.detail, today.slice(0, 4), today); return !!l && Date.now() > l.at.getTime(); })();
  const landsWords = departed ? ((flight!.detail || "").match(/Lands at [^\n|]+/)?.[0] || "").trim() : "";
  // On a day with her detailed plan, her Itinerary tab's own untimed line for the day is shown as hers, up top
  // (a "see above …" row points at her sheet's layout, not at anything here — it's never the day's headline;
  // round 9: Oct 25 led with "see above - 1/2 day")
  // (every day, not only one with her detailed plan — round 13: on Oct 23, a Backroads day, Home read "Next 7:00 PM
  // Saryo Tesshin" above "day 6 - hike, train to kyoto", the day's real business floating below a dinner 10 hours off)
  // (her "day 8 - hike, brunch (…)" is read as a meal for its "brunch" — a line headed like her day ("day 7 -", "Kyoto
  // day 3 -") is the day's line whatever its kind; round 13: Oct 24 and 25 weren't quoted)
  // (not on a Japan date you're still at home on: her line is the others' day, so it goes below "The rest is the others'
  // plan" — Oct 10 re-audit: Julie's Oct 13 led with "In her Itinerary for today: “Nagoya to Tokyo”" above her own flight)
  const stillHome = homeToday;
  // (…unless it names you — "Julie & Andy depart SFO, Ken & Larisa arrive in Tokyo" is hers too; Sweep A)
  // (a plan trip: none quoted — the plan's lines are ordinary rows, Nov 30 2026)
  const itineraryLines = v.plan ? [] : todays.filter((i) => (!stillHome || namesMe(i.title, me)) && !gotHere(i) && !i.time && /itinerary/i.test(i.source) && (["plan", "tour", "note"].includes(i.kind) || /^(\w+\s)?day\s*\d+\s*-/i.test(i.title)) && !besideHotel(i) && !/\binterested\?/i.test(i.title) && !/^see above\b/i.test(i.title));
  // A landing stays all day (round 8: at 6 PM Home had dropped it, leaving "After landing · Check in" hanging)
  // (a note beside a hotel in her Itinerary — a room type — stays on the day screen, not Home's short list)
  // (a "… interested?" question is moot on its own day — off Home's list; the day screen keeps it; delight audit)
  // (nor, in the evening, tonight's "check in from 3:00 PM" — Sweep A, Oct 27 at 8 PM it was Home's only line left)
  // A pick among her choices shows on her plan's line, not again as its own row
  const inHerPlan = (g?: GuideItem) => !!g && g.kind !== "block" && plan.all.some((b) => saidAgain(b, g));
  // (…nor a plan given to Scout before her Guide had it, now her own line at that time naming the same place — Oct 27:
  // Larisa's 13 Scout plans doubled her new Tuesday; the day screen shows what more they said under her line)
  const allTodayChoices = choices.filter((c) => c.date === today && !plan.all.some((b) => c.text.startsWith(`${b.title}: `))
    && !(c.time && plan.all.some((b) => b.time === c.time && sameThing(c.text.split(/\s[—–]\s|,|\(/)[0], b.title))));
  // (Batch 243 G: on a plan trip, a plan someone else added whose words name neither the reader nor everyone is theirs,
  // never the reader's "Next for you": lib/addedBy choiceIsFor. Home draws it under "The others today", with "Added by …")
  const theirChoices = v.plan ? allTodayChoices.filter((c) => !choiceIsFor(c, me)) : [];
  const todayChoices = allTodayChoices.filter((c) => !theirChoices.includes(c));
  // A plan added in Wander that comes before her Guide's next line is "Next", as on Now (round 12: after adding a
  // 10:30 plan, Now said "Next 10:30" while Home still said "Next 11:45 …")
  const nextPlan = todayChoices.filter((c) => c.time && toMin(c.time) >= tripNow).sort((a, b) => a.time!.localeCompare(b.time!))[0];
  // Your next train from Ken's rail sheet is "Next" when it comes first (round 12: Oct 13's Home said "Next 8:00 PM
  // Tapas" above the 10:36 AM NOZOMI 6; Now had it right)
  const departMin = (r: RailRow) => toMin(colOf(r.cols, /^depart/).padStart(5, "0"));
  const nextTrain = trainsOn(today).filter(({ r }) => departMin(r) >= tripNow).sort((a, b) => departMin(a.r) - departMin(b.r))[0];
  const sameLeg = (a?: { s: OtherSource; r: RailRow }, b?: { s: OtherSource; r: RailRow }) => !!a && !!b && a.s.id === b.s.id && a.r.row === b.r.row;
  // The train you're on, by the rail sheet's times: between leaving and arriving (round 12: at 6:19 PM the NOZOMI 77
  // Ken had boarded at 6:17 vanished from Home, seats and arrival with it)
  const arriveMin = (r: RailRow) => { const a = colOf(r.cols, /^arrive/); return a ? toMin(a.padStart(5, "0")) : null; };
  const onTrain = trainsOn(today).find(({ r }) => { const a = arriveMin(r); return departMin(r) < tripNow && a !== null && a > departMin(r) && tripNow < a; });
  const trainIsNext = !!nextTrain && (!next?.time || departMin(nextTrain.r) < toMin(next.time)) && !(nextPlan?.time && toMin(nextPlan.time) < departMin(nextTrain.r));
  const planIsNext = !trainIsNext && !!nextPlan && (!next?.time || toMin(nextPlan.time) < toMin(next.time));
  // A plan trip with lines to do before its next timed line (Nov 30 2026): the separate Next box and the check-outs list are
  // not drawn; the check-outs and the next timed line stay in the rows, in their place
  // (Batch 232q, Q3: a plan added in Wander is a line of the day like the plan's. While untimed lines come first it stays in
  // its place among them, as on the day's page; it takes the Next box only when the box would hold the plan's next line.
  // A reader walking as a traveler added a 2:30 PM plan: Home put it first, above the untimed morning the day page shows
  // first)
  const listNext = v.plan && T.lines.length > 0 && !trainIsNext;
  // (a line whose time the plan moved says what it was, for a day: lib/guideData movedFrom, Batch 232q, P2b)
  const wasOf = (g: GuideItem) => { const w = movedFrom(tripId, g); return w ? clock(w) : null; };
  const planBoxed = planIsNext && !listNext;
  // (on a plan trip, from 6:00 PM another party's untimed day lines are behind them too: Batch 171's walk: a person arriving at
  // 11:30 PM on the night they land read Ken and Larisa's "Bat Trang…" morning as still ahead)
  const theirDayDone = (i: GuideItem) => v.plan && tripNow >= 18 * 60 && !i.time && !!i.forWhom && !/^everyone$/i.test(i.forWhom) && !isFor(i, me)
    && !isPlanEveningLine(i) && !['checkin', 'checkout'].includes(i.kind);
  const rest = todays.filter((i) => !gotHere(i) && !theirDayDone(i) && !(!v.plan && i.kind === "checkin" && arrived && tripNow >= 18 * 60) &&!itineraryLines.includes(i) && !besideHotel(i) && !/\binterested\?/i.test(i.title) && (i !== next || listNext) && (i.kind !== "checkout" || listNext) && !(showLeave && i === flight) && (!i.time || toMin(i.time) >= nowFor(i) || i.kind === "checkin" || isLanding(i)));
  // Plans added in Wander sit in the day's time order with the Guide's lines
  type Row = { key: string; time: string | null; guide?: GuideItem; choice?: DayChoice; train?: { s: OtherSource; r: RailRow }; bits?: GuideItem[]; noGroup?: boolean };
  // (at the same hour, the line her other tab puts at another time goes after the one that agrees)
  const outvotedRow = (r: object) => { const g = (r as Row).guide; return !!g && outvoted(g, dayWithPlanAll); };
  // A check-in that opens before the same people land sorts just after their landing (round 8: "After
  // landing · Check in" sat above "3:00 PM Land at Narita")
  const rowTime = (i: GuideItem) => {
    // (a time on another clock goes where it falls on the trip's — Sweep B, Oct 13: Julie & Andy's "12:00 PM California
    // time" flight sat in Ken's midday; for him it's 4:00 AM Wednesday, after the evening)
    if (i.time && i.timeZone && i.timeZone !== tz) { const m = tripClockMinutes(i, tz); return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(((m % 60) + 60) % 60).padStart(2, "0")}`; }
    if (!checkinAfterLanding(i, todays)) return i.time;
    const landing = todays.find((l) => isLanding(l) && l.time && (!l.forWhom || !i.forWhom || l.forWhom === i.forWhom || /^everyone$/i.test(l.forWhom)));
    return landing?.time ? `${landing.time}~` : i.time;
  };
  // The day's own untimed lines ("Day trip to Mashiko") lead, as on the day screen; then times; then untimed
  // meals and deadlines (round 8: Ken's all-day Mashiko trip sat under Julie & Andy's 3 PM landing)
  // (someone else's untimed line — Ken & Larisa's Mashiko day trip — goes after your own, not above Julie's landing; round 12)
  const theirs = (g?: GuideItem) => !!g?.forWhom && !/^everyone$/i.test(g.forWhom) && !isFor(g, me);
  const rank = (r: Row) => (r.time ? 1 : r.guide && (["meal", "deadline"].includes(r.guide.kind) || theirs(r.guide)) ? 2 : 0);
  // Her Itinerary's short untimed lines for the day ("Osaka → Okayama", "Rikuro Cheesecake", "Shinkansen") share one
  // line, in her words — one row each pushed the landing off a small phone (round 12)
  const itinBits = v.plan ? [] : rest.filter((i) => !i.time && /^itinerary/i.test(i.source) && ["plan", "note", "train", "travel"].includes(i.kind)
    && !i.forWhom && !(i.detail || "").trim() && i.title.length <= 40);
  const rawRows: Row[] = [
    ...(itinBits.length > 1 ? [{ key: "itin-bits", time: null, bits: itinBits }] : []),
    ...rest.filter((i) => !(itinBits.length > 1 && itinBits.includes(i))).map((i) => ({ key: i.id, time: rowTime(i), guide: i })),
    ...planRows.map((b) => ({ key: b.id, time: b.time, guide: b })),
    ...unownedRows.map((b) => ({ key: b.id, time: b.time, guide: b, noGroup: true })),
    ...todayChoices.filter((c) => !(planBoxed && c === nextPlan)).map((c) => ({ key: c.id, time: c.time, choice: c })),
    // Your trains still to come today, from Ken's rail sheet, in time order with the rest (round 12: the 6:17 PM train
    // sat above the 2:50 PM landing)
    ...trainsOn(today).filter(({ r }) => tripClockMinutes({ time: colOf(r.cols, /^depart/) } as GuideItem, tz) >= tripNow)
      // (by its row, not its object — each call builds new ones; round 12: Home listed the Next train again below it)
      .filter((t) => !(trainIsNext && sameLeg(t, nextTrain)))
      .map(({ s, r }) => ({ key: `train-${s.id}-${r.row}`, time: colOf(r.cols, /^depart/).padStart(5, "0"), train: { s, r } })),
    // (her Guide's next line, when a plan added in Wander or a train took the Next spot, stays in the list)
    ...((planBoxed || trainIsNext) && next ? [{ key: next.id, time: next.kind === "block" ? next.time : rowTime(next), guide: next }] : []),
  ];
  const rows: Row[] = v.plan ? inPlanOrder(rawRows) : rawRows.sort((a, b) => rank(a) - rank(b) || (a.time && b.time ? a.time.localeCompare(b.time) : 0)
    || (outvotedRow(a) ? 1 : 0) - (outvotedRow(b) ? 1 : 0)
    || (inHerPlan((b as Row).guide) ? 1 : 0) - (inHerPlan((a as Row).guide) ? 1 : 0));
  // A plan trip's rows (Nov 30 2026): my lines in the order the plan gives them, then other people's; a plan added in Wander goes
  // before the first later-timed line, else before the evening, else at the end
  function inPlanOrder(list: Row[]): Row[] {
    const at = (r: Row) => { const n = todays.indexOf(r.guide!); return n < 0 ? Infinity : n; };
    const lines = list.filter((r) => r.guide);
    const mine = lines.filter((r) => !theirs(r.guide)).sort((a, b) => at(a) - at(b));
    const out = [...mine];
    // (one rule with the others' rows below: lib/homeFirst addedPlanSlot, Batch 244)
    for (const r of list.filter((x) => !x.guide).sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"))) {
      const g = out.filter((m) => m.guide);
      const tail = g[planTailIndex(g.map((m) => m.guide!))];
      out.splice(addedPlanSlot(out.map((m) => ({ at: m.guide?.time ? tripClockMinutes(m.guide, tz) : null, tail: !!tail && m === tail })), r.time ? toMin(r.time) : null), 0, r);
    }
    return [...out, ...lines.filter((r) => theirs(r.guide)).sort((a, b) => at(a) - at(b))];
  }
  // A line of her plan still waiting for a pick is always shown, never folded into "and N more" (round 7:
  // at 9:00 nothing on Home said lunch needed deciding)
  const undecided = (r: Row) => !!r.guide && r.guide.kind === "block" && /(^|\n)Choice: /.test(r.guide.detail || "")
    && !choices.some((c) => c.text.startsWith(`${r.guide!.title}: `));
  // A flight always shows (round 12: at 9:00 on the airport day the flight home was under "and 1 more ›")
  // A booking always shows too (round 13: Oct 16's only reservation, dinner at Une Immersion, was under "and 2 more ›")
  // (her Dining Resos tab is her bookings — Une Immersion is there with no confirmation number)
  const booked = (r: Row) => !!r.guide && (r.guide.kind === "reservation" || !!r.guide.confirmation || /\breservation\b/i.test(r.guide.title)
    || (r.guide.kind === "meal" && /\bresos?\b|reservation/i.test(r.guide.source || "") && !/no reservation/i.test(r.guide.detail || "")));
  // The way to a station or airport always shows too (round 15: on Oct 29 the noon hotel car to Kyoto Station — how her
  // plan gets them to the HARUKA — was under "and 2 more ›" behind a morning of sights)
  const gettingThere = (r: Row) => !!r.guide && /\b(transfer|taxi|car|shuttle|bus|van)\b/i.test(r.guide.title)
    && /\b(station|airport|KIX|Narita|Haneda|Itami)\b/i.test(r.guide.title);
  // (Batch 224, behind the start-simple switch: NEXT holds two lines in all, a separate Next box counting as one; the
  // rest is one tap away under "See all of today ›")
  const nextBoxShown = trainIsNext || planBoxed || (!!next && !listNext && !(showLeave && next === flight));
  const shownRows = simple
    ? rows.slice(0, Math.max(0, NEXT_LINES - (nextBoxShown ? 1 : 0)))
    : rows.filter((r, n) => n < 5 || undecided(r) || r.guide?.kind === "flight" || !!r.train || booked(r) || gettingThere(r));
  // A plan trip's day with no clock anywhere in the card: the time column is left out (Nov 30 2026)
  const timedBox = trainIsNext || planBoxed || !!unownedSoon || (!!next && !listNext && !(showLeave && next === flight) && !!next.time);
  const noClock = v.plan && !timedBox && !shownRows.some((r) => !!(r.guide?.time || r.choice?.time || r.train));
  // (the narrow mark column and its gap when no row has a time — Nov 30 2026)
  const rowIndent = noClock ? "ml-9" : "ml-[5.5rem]";
  // "and N more ›" opens the day at the first line Home left out, not at the top of her plan
  const firstHidden = rows.find((r) => !shownRows.includes(r));
  // When lines Home always shows (a booking, a train) come after the ones it left out, "and N more" sits at the gap,
  // with its time (round 15: on Oct 28 the list went 10:35 → 8:00 PM, and 11:35 to the 1:00 lunch read as free)
  const gapBefore = firstHidden && !simple ? shownRows.find((r) => rows.indexOf(r) > rows.indexOf(firstHidden)) : undefined;
  const moreWords = `and ${rows.length - shownRows.length} more${gapBefore && firstHidden?.time ? ` from ${clock(firstHidden.time)}` : ""} ›`;
  const openHidden = () => navigate(`/day/${today}${firstHidden?.guide ? `#item-${firstHidden.guide.id}` : "#plan"}`);
  const tomorrow = addDays(today, 1);
  // Whose clock a time is on, when it isn't the phone's (a take-off from home; Japan's, on a phone still at home)
  // (only when the phone's clock reads differently, in the words of the line's own clock: lib/guideDisplay lineClockWords,
  // Batch 243 round three; Dec 29 read "7:00 AM Cambodia time" over a breakfast in Hoi An)
  const zoneTag = (i: GuideItem) => { const w = lineClockWords(i, tz, isPlanTrip(tripId)); return w ? ` ${w}` : ""; };
  // (the card's own lines, today's and tomorrow's, say it too: a phone in California read a bare "7:00 AM" for a breakfast
  // on Vietnam's clock; only a time with the clock's digits, never "Morning" or "After landing"; a plan trip's card only,
  // Japan's as it was)
  // (only beside a clock time: lib/guideDisplay clockWordsBeside, one rule with the day page, Batch 244)
  const withClock = (i: GuideItem, words: string | null): string | null => { const w = isPlanTrip(tripId) ? clockWordsBeside(words, i, tz, true) : null; return words && w ? `${words} ${w}` : words; };
  // A landing Tonight already gives ("On the plane — lands at Narita …") isn't said again as Tomorrow's (round 11:
  // Julie's Home had her landing both tonight and tomorrow)
  const landingSaidTonight = !!night?.away.some((a) => /^On the plane/.test(a.text));
  const tomorrowItems = tomorrow <= last ? on(tomorrow).filter((i) => isFor(i, me) && !(landingSaidTonight && isLanding(i))) : [];
  const tomorrowFlight = tomorrowItems.find((i) => i.kind === "flight" && !isLanding(i) && i.time);
  const tomorrowLead = leadItem(tomorrowItems);
  // Her detailed plan's first line for you, when it comes before the Itinerary's (round 13: at 9 AM on Oct 27 Andy read
  // "Tomorrow · 8:00 PM · her Guide lists two places" — Oct 28 starts with the 8:00 AM private van)
  const tomorrowPlanFirst = planOn(tomorrow).timed.filter((b) => isFor(b, me) || !b.forWhom).sort((a, b) => a.time!.localeCompare(b.time!))[0];
  // …and your first booked train when it comes before both (journeys check, Oct 10: Ken's Home the evening before said
  // "Tomorrow · Check out · Miyako Hotel Hakata" with the 10:36 NOZOMI unmentioned)
  const tomorrowTrains = tomorrow <= last ? trainsOn(tomorrow).sort((a, b) => colOf(a.r.cols, /^depart/).padStart(5, "0").localeCompare(colOf(b.r.cols, /^depart/).padStart(5, "0"))) : [];
  const firstTrainAt = tomorrowTrains[0] ? colOf(tomorrowTrains[0].r.cols, /^depart/).padStart(5, "0") : null;
  const trainLeadsTomorrow = !!firstTrainAt && (!tomorrowLead?.time || firstTrainAt < tomorrowLead.time) && (!tomorrowPlanFirst?.time || firstTrainAt < tomorrowPlanFirst.time);
  const planLeadsTomorrow = !trainLeadsTomorrow && !!tomorrowPlanFirst && (!tomorrowLead?.time || tomorrowPlanFirst.time! < tomorrowLead.time);
  const tomorrowLeave = tomorrowFlight ? tomorrowLeaveWords(tomorrowFlight, data.items, me, tomorrow, cityOn(tomorrow) || cityOn(today), planOn(tomorrow).all.some((b) => /haruka|airport|\bKIX\b|transfer/i.test(b.title))) : "";
  // (not one marked done in Wander — Oct 9; only yours — Oct 10 re-audit: Larisa's Robuchon reminder sat in Julie's and
  // Andy's Today card on their flight day, as on their day screens before)
  const todayDeadlines = data.items.filter((i) => deadlineOnDate(i, today) && !doneMarks.has(deadlineKey(i)) && deadlineIsMine(i, data.items, me));
  const guidedToday = data.days.find((d) => ymd(d.date) === today)?.dayType === "guided";
  const guidedDays = data.days.filter((d) => d.dayType === "guided").map((d) => ymd(d.date)).sort();

  // Today's city, for the photo band at the top of the card: only a city in the trip's countries gets one (Nov 30 2026)
  // (this person's own city today: lib/cityFor, Batch 155)
  const todayCity = cityRowFor(data, me, today) || data.trip.cities.find((c) => c.id === data.days.find((d) => ymd(d.date) === today)?.cityId);
  const todayHeading = <h2 className="text-xs uppercase tracking-wide text-[#6b5d4a]">Today · {dayLabel(today)}</h2>;
  // On the day you fly out, before your first night in the trip, you are not in that city yet: the band says "On the
  // way to Hanoi" (the fresh look, Nov 30 2026: Dec 14 read "Today … Hanoi" over a morning in San Francisco). Only
  // with a flight of your own that day: someone whose flights aren't in Wander is already there on their first day.
  const firstNight = data.stays.filter((s) => s.checkInDate && (!s.forWhom || /^everyone$/i.test(s.forWhom) || isFor({ forWhom: s.forWhom }, me))).map((s) => ymd(s.checkInDate!)).sort()[0];
  const onTheWay = !!todayCity && !!firstNight && today < firstNight && todays.some((i) => i.kind === "flight" && isFor(i, me));
  // A day that crosses a border (Dec 30: Hoi An left, Siem Reap reached): the band says both towns, all day (A6)
  const crossing = crossingFrom(data.trip.cities, today);
  // …and a day that leaves one town for another in the same country, as the day's own screen says it (Batch 165: Dec 20
  // read "Hanoi" over a morning in Saigon)
  const routeToday = todayCity ? routeOfDay(today, me, todayCity.name, data.stays, data.items, data.days, data.trip.cities, tripWide, isPlanTrip(tripId)) : "";
  const bandName = onTheWay ? `On the way to ${todayCity!.name}` : crossing ? `${crossing.from.name} → ${crossing.to.name}` : todayCity && routeToday !== todayCity.name ? routeToday : undefined;

  // A traveler's first screen (Batch 232, behind the start-simple switch; components/HomeFirst, lib/homeFirst). Ken (Dec 19
  // 2026): "how can it help me?" The lines are the ones Home lists above, in its order; only the person's own are drawn,
  // two at most, and the others' plans are one row that opens the day page at them. Tonight's one hotel has one button.
  if (START_SIMPLE && simple) {
    // (each line says whether its time has passed: the heading reads "For you today" over a first line that has, Batch 232c)
    const lineOf = (r: Row): FirstLine | null => {
      if (r.guide) {
        // (the person's own landing reads as it did before its time, never "You were due to land", Batch 232e)
        // (and once its time has passed, its number first when the plan gives one, Batch 232l)
        const title = ownLandingLine(landingTitle(r.guide, me, itemTitle(r.guide, data.stays, today)));
        // (a place the words already say is not said again under them: only what they lack, Batch 232r PART TWO)
        const place = placeBeyondTitle(title, r.guide.place);
        // (a flight the plan gives no time carries the plan's own note under it, Batch 232d)
        const passed = timedLinePassed(r.guide.kind, r.guide.time ? tripClockMinutes(r.guide, tz) : null, tripNow);
        // (begun, with no end: "Started" over its time, Batch 232r)
        const started = startedLine({ passed, endTime: r.guide.endTime, kind: r.guide.kind, title: r.guide.title });
        return { key: r.guide.id, time: withClock(r.guide, timeLabel(r.guide, dayWithPlan) || null), title, place, mine: !theirs(r.guide), was: wasOf(r.guide),
          passed, note: untimedFlightNote(r.guide), started,
          // (under way, and the plan holds its place: directions there, the slept-in moment; Batch 236 D)
          directions: startedDirections({ started }, r.guide.place) };
      }
      // (who added it, in the day page's own words: Batch 241 round three)
      if (r.choice) return { key: r.choice.id, time: r.choice.time ? clock(r.choice.time) : null, title: r.choice.text, place: null, mine: true,
        added: isPlanTrip(tripId) ? addedByWords(r.choice, me, owner || "Larisa") : null,
        passed: timedLinePassed("plan", r.choice.time ? toMin(r.choice.time) : null, tripNow),
        // (under way by the one rule the day page marks it by: lib/homeFirst addedPlanUnderWay, Batch 244)
        started: addedPlanUnderWay(r.choice.time ? toMin(r.choice.time) : null, tripNow) };
      if (r.train) return { key: `train-${r.train.s.id}-${r.train.r.row}`, time: twelveHour(colOf(r.train.r.cols, /^depart/)), title: `${colOf(r.train.r.cols, /^train$/)} · ${colOf(r.train.r.cols, /^route$/)}`, place: null, mine: true,
        passed: timedLinePassed("train", toMin(colOf(r.train.r.cols, /^depart/).padStart(5, "0")), tripNow) };
      return null;
    };
    // Tonight's one hotel, and whether today is a day this person lands with it ahead (Batch 232c: one box for tonight)
    const one = night && night.away.length === 0 && night.stays.length === 1 ? night.stays[0].stay : null;
    // The hotel the person woke in, on a day they change hotels (Batch 232r PART TWO, the lead's ruling): said above
    // tonight's, with its own driver sheet and Maps link, until the plan has them gone (lib/homeFirst wokeHotelGoneAt,
    // Batch 245 A: the check-out's own hour, a flight or train, the line tonight's check-in comes before, a transfer or a
    // "Leave …" line; noon with none). Larisa on Dec 30 at 9:00 AM, still in Hoi An, was shown the Siem Reap hotel's
    // address; on Dec 26 at 9:30 AM, landed in Danang, everyone was still shown the Metropole.
    const lastNight = myNight(nightOf(addDays(today, -1), data.stays, data.items, tripWide, true), me);
    const woke = lastNight && lastNight.away.length === 0 && lastNight.stays.length === 1 ? lastNight.stays[0].stay : null;
    const tonightCheckinBefore = new Set(mineToday.filter((i) => i.kind === "checkin").map((i) => checkinBefore(i, todays)?.id).filter(Boolean));
    const wokeLines = mineToday.map((i) => ({ kind: i.kind, title: i.title, at: i.time ? tripClockMinutes(i, tz) : null, landing: isLanding(i), toTonight: tonightCheckinBefore.has(i.id) }));
    const wokeCity = cityOn(addDays(today, -1)) || cityOn(today);
    const wokeIn = woke && woke.address && night && night.stays.length > 0 && !night.stays.some((s) => s.stay.id === woke.id || s.stay.name === woke.name)
      && tripNow < wokeHotelGoneAt(wokeLines)
      ? { name: woke.name, address: woke.address, phone: stayPhone(woke, data.items), country: countryOfCity(data.trip.cities, woke.cityId),
          mapsHref: mapsLink(stayMapsQuery(woke, wokeCity, countryOfCity(data.trip.cities, woke.cityId))),
          directionsHref: hotelDirectionsHref(stayMapsQuery(woke, wokeCity, countryOfCity(data.trip.cities, woke.cityId))) }
      : null;
    const landingDay = !!landedToday && !!one;
    // The untimed lines behind the person now, the way the day's page orders them (Batch 232c): a check-out from noon, a
    // line before a timed line that has passed, and on the last evening everything of the day but the evening's
    const behindNow = untimedBehind(todays.map((i): DayLine => ({ key: i.id, kind: i.kind, at: i.time ? tripClockMinutes(i, tz) : null, evening: isPlanEveningLine(i) })),
      tripNow, today === last && tripNow >= EVENING_FROM);
    // (Batch 243 A) A check-in the plan puts before a line of the day ("Check in at the Metropole and drop your luggage
    // before this", the 10:30 meeting), until that line begins: a line of the card in its own right, never folded into
    // the row for tonight, and drawn with the check-outs above the Next line (lib/guideDisplay checkinBefore)
    const beforeNext: Row[] = todays.filter((i) => !theirs(i) && !gotHere(i) && !!checkinBefore(i, todays)).map((i) => ({ key: i.id, time: i.time, guide: i }));
    // (what Home's card put above its list: the check-outs, then the Next box, which is a line of the day too)
    const outs: Row[] = [...(checkouts.length > 0 && !listNext ? checkouts.map((i) => ({ key: i.id, time: i.time, guide: i })) : []), ...(listNext ? [] : beforeNext)];
    const box: Row[] = trainIsNext && nextTrain ? [{ key: `train-${nextTrain.s.id}-${nextTrain.r.row}`, time: null, train: nextTrain }]
      : planBoxed && nextPlan ? [{ key: nextPlan.id, time: nextPlan.time, choice: nextPlan }]
      : next && !listNext ? [{ key: next.id, time: next.time, guide: next }] : [];
    const seenKeys = new Set<string>();
    // (tonight's check-in at that hotel is said by the row for tonight, not again as a line: on a landing day, Batch 232c;
    // on any day, Batch 232d, each fact once)
    // (a line the plan names "Morning:" leaves Home's rows after noon, "Afternoon:" after 5:00 PM: round four)
    // (a begun line leads for two hours from its start when the plan gives no end, else until its end; a flight, a train,
    // a landing or a check-out keeps its own rule: Batch 240, lib/homeFirst leadsUntil)
    // (Batch 245 C) Once every ride of the person's own today has ended (lib/homeFirst ridesDoneAt), the flights, trains
    // and landings the card keeps all day leave it, and so does the border's row, so Home leads with tonight's hotel. A
    // plan trip only: Japan's October trip, over, stays as it was.
    const rideEnd = (i: GuideItem): number | null => {
      if (!i.time || !i.date) return null;
      if (i.kind === "flight") return isLanding(i) ? zonedMoment(ymd(i.date), toMin(i.time), i.timeZone || tz).getTime() : flightEnds(i, tz, today)?.lands.getTime() ?? null;
      const start = toMin(i.time), end = i.endTime ? toMin(i.endTime) : null;
      return zonedMoment(ymd(i.date), leadsUntil(start, end !== null && end < start ? end + 24 * 60 : end), i.timeZone || tz).getTime();
    };
    const ridesDone = ((): boolean => {
      if (!isPlanTrip(tripId)) return false;
      const done = ridesDoneAt(mineToday.filter((i) => !theirs(i) && ["flight", "train", "travel"].includes(i.kind)).map((i) => ({ end: rideEnd(i), flight: i.kind === "flight" })));
      return done !== null && Date.now() >= done;
    })();
    const rideLine = (key: string) => key.startsWith("train-") || mineToday.some((i) => i.id === key && ["flight", "train", "travel"].includes(i.kind));
    const leadUntilOf = (l: FirstLine): number | null => {
      if (ridesDone && rideLine(l.key)) return -1;
      if (!l.passed) return null;
      const g = dayWithPlanAll.find((i) => i.id === l.key);
      if (g) return !g.time || ownTravelLine(g) || isLanding(g) || ["checkin", "checkout", "deadline"].includes(g.kind) ? null
        : leadsUntil(tripClockMinutes(g, tz), g.endTime ? tripClockMinutes({ ...g, time: g.endTime }, tz) : null);
      const c = todayChoices.find((x) => x.id === l.key);
      return c?.time ? leadsUntil(toMin(c.time), null) : null;
    };
    // (such a check-in's address is said once, in the box for tonight and under the line it comes before: Batch 243 A)
    const aheadAsListed = [...outs, ...box, ...rows].map(lineOf).map((l) => (l && beforeNext.some((b) => b.key === l.key) ? { ...l, place: null } : l))
      .filter((l): l is FirstLine => !!l && !seenKeys.has(l.key) && !!seenKeys.add(l.key) && !partOfDayOver(l.title, tripNow))
      .filter((l) => !behindNow.has(l.key) && !(one && checkinAt(dayWithPlanAll.find((i) => i.id === l.key) || { kind: "", title: "" }, one.name) && !beforeNext.some((b) => b.key === l.key)))
      .filter((l) => { const u = leadUntilOf(l); return u === null || tripNow < u; });
    // (a line begun stands above the lines still ahead, the Next box's included, by its start; the check-outs and a
    // check-in before a line keep their place first: Batch 244 round two, lib/homeFirst begunFirst)
    const startOf = (l: FirstLine): number | null => {
      const g = dayWithPlanAll.find((i) => i.id === l.key);
      if (g) return g.time ? tripClockMinutes(g, tz) : null;
      const c = todayChoices.find((x) => x.id === l.key);
      return c?.time ? toMin(c.time) : null;
    };
    const outsFirst = aheadAsListed.findIndex((l) => !outs.some((o) => o.key === l.key));
    const ahead = begunFirst(aheadAsListed, startOf, outsFirst < 0 ? aheadAsListed.length : outsFirst);
    const ownToday = todays.filter((i) => !theirs(i)).length + todayChoices.length + trainsOn(today).length;
    // (all of the person's own lines left today when five or fewer remain; more, five and a "Later today" row: Batch 232i)
    const nextLines = ownLinesToday(ahead, ownToday);
    // (Batch 232b) The way from the airport to tonight's hotel, while the switch-off card says it (its "Just landed" rule,
    // below): the plan's own line for it among the card's lines when the plan names one, and (Batch 232c) the two ways on
    // from that airport in the box for tonight
    // (Batch 232l, reader 5's one fact: at the curb the card kept only "Ask Scout the ways to go ›" and lost "Getting from
    // <airport> to <hotel>: the plan doesn't say." The switch-off card's own words, made by its own rule, below)
    const way = ((): { how: GuideItem | null; airport: string; mapsHref: string; say: CurbWords | null } | null => {
      if (!landedToday || nowFor(landedToday) < toMin(landedToday.time!)) return null;
      const fin = v.plan ? finalArrival(landedToday, data.items, me, tz) : null;
      if (fin && !fin.left) return null;
      if (fin ? !fin.sameDay || (!!fin.lands && Date.now() > fin.lands.at.getTime() + 240 * 60_000) : nowFor(landedToday) > toMin(landedToday.time!) + 240) return null;
      const hotel = night?.stays[0]?.stay;
      if (!hotel || myRail.length) return null;
      const how = todays.find((x) => x !== landedToday && isFor(x, me) && x.kind !== "flight" && x.kind !== "deadline"
        && /\b(bus|limousine|narita express|n'?ex|haruka|skyliner|train|taxi|transfer|shuttle|car)\b/i.test(`${x.title} ${x.detail || ""}`)) || null;
      const airport = airportWords(fin ? fin.airport : landedToday.title.replace(/^Land at /i, "").split(" · ")[0]);
      // (when the plan has its own line for the way, that line says it, as on the switch-off card: no sentence)
      const ways = notesByTab ? airportWaysTo(notesByTab, hotel.name) : [];
      const say: CurbWords | null = how ? null : {
        head: ways.length ? `Getting from ${airport} to ${hotel.name} — ${v.her} hotel notes say:`
          : notesByTab ? `Getting from ${airport} to ${hotel.name}: ${v.herGuide} doesn't say.`
          : `Getting from ${airport} to ${hotel.name}:`,
        notes: ways.map((w) => ({ text: `“${w.text}”`, from: `(${v.her} “${w.tab}” tab)` })),
      };
      return { how, airport, mapsHref: airportDirectionsHref(airport, stayMapsQuery(hotel, cityOn(today), countryOfCity(data.trip.cities, hotel.cityId)), countryOn(today)), say };
    })();
    // A person's own flights and trains today stay in the card, passed or not, in their place in the day (Batch 232b;
    // lib/homeFirst withOwnTravel; with a line of the plan's that names a flight, Batch 232c, when it has a clock time:
    // Batch 242 E, lib/homeFirst travelAllDay), and the plan's line for getting from the airport with them
    const travel = [
      ...mineToday.filter((i) => travelAllDay(i) && !theirs(i)).map((i): Row => ({ key: i.id, time: rowTime(i), guide: i })),
      ...trainsOn(today).map(({ s, r }): Row => ({ key: `train-${s.id}-${r.row}`, time: colOf(r.cols, /^depart/).padStart(5, "0"), train: { s, r } })),
      ...(way?.how ? [{ key: way.how.id, time: rowTime(way.how), guide: way.how } as Row] : []),
    ].map(lineOf).filter((l): l is FirstLine => !!l && !(ridesDone && rideLine(l.key)));
    const placeOf = (l: FirstLine): DayPlace => {
      const g = dayWithPlanAll.find((i) => i.id === l.key);
      const t = l.key.startsWith("train-") ? trainsOn(today).find(({ s, r }) => `train-${s.id}-${r.row}` === l.key) : undefined;
      const c = todayChoices.find((x) => x.id === l.key);
      return { pos: todays.findIndex((i) => i.id === l.key), at: g?.time ? tripClockMinutes(g, tz) : t ? toMin(colOf(t.r.cols, /^depart/).padStart(5, "0")) : c?.time ? toMin(c.time) : null };
    };
    // (a person's own flight with both ends, Batch 232f: the landing under it before it leaves, the landing by the clock in
    // the air, as Batch 232e once landed)
    // (and the next timed line, before it begins, has directions to the place the plan holds for it: round three)
    // (and the person's own flights and trains still ahead today stand first, in the order they leave: round four)
    const travelAhead = (l: FirstLine) => {
      const g = mineToday.find((i) => i.id === l.key && !theirs(i));
      return !l.passed && (l.key.startsWith("train-") || (!!g && !isLanding(g) && (g.kind === "flight" || g.kind === "train")));
    };
    const unlifted = withOwnTravel(nextLines.lines, travel, placeOf).map((l) => {
      const f = mineToday.find((i) => i.id === l.key && !theirs(i));
      return f ? withFlightEnds(l, flightEnds(f, tz, today)) : l;
    });
    // (the way to the airport or station, the plan's line just before a lifted flight or train, goes with it: round five;
    // the plan's lines before it that it jumped stand last, under "Before your flight" or "Before your train": round six)
    const sections = travelSections(unlifted, travelAhead, (l) => waysToTravel(l.title));
    const lifted = [...sections.first, ...sections.before];
    const trainLine = (l: FirstLine | null) => !!l && (l.key.startsWith("train-") || mineToday.some((i) => i.id === l.key && i.kind === "train"));
    const beforeTravel = sections.before.length > 0 && sections.first.length > 0
      ? { key: sections.before[0].key, label: trainLine(sections.travel) ? BEFORE_YOUR_TRAIN : BEFORE_YOUR_FLIGHT } : null;
    // (a row lifted above an earlier or untimed line: the rows are not in order, and the heading says so; round four-B)
    const outOfOrder = lifted.some((l, k) => l.key !== unlifted[k]?.key);
    const cardDrawn = nextDirections(lifted, (key) => dayWithPlanAll.find((i) => i.id === key));
    // (Batch 243 C) One line of the person's own left today, still ahead: the plan's note for it under it, in the card's
    // small quiet type (lib/homeFirst onlyLineNote). Two or more: as before.
    const soleOwn = nextLines.rest ? [] : cardDrawn.filter((l) => l.mine);
    const soleNote = soleOwn.length === 1 && !soleOwn[0].passed && !soleOwn[0].note
      ? onlyLineNote(dayWithPlanAll.find((i) => i.id === soleOwn[0].key) || { kind: "" }) : null;
    const cardLines = soleNote ? cardDrawn.map((l) => (l === soleOwn[0] ? { ...l, note: soleNote, noteThreeLines: true } : l)) : cardDrawn;
    // A night on a plane (round four): Tonight names the flight and where it lands, no times; the landing is said once, on
    // the flight's own row, so tomorrow's lines here leave it out
    const overnight = night && night.away.length > 0 && !night.away[0].open
      ? mineToday.filter((i) => i.kind === "flight" && !isLanding(i) && !theirs(i) && !!i.time).sort((a, b) => a.time!.localeCompare(b.time!)).pop() ?? null : null;
    const planeTonight = overnight ? planeTonightWords(overnight.title) : null;
    const landingSaid = !!planeTonight || cardLines.some((l) => !!l.lands);
    const tomorrowHome = landingSaid ? tomorrowItems.filter((i) => !isLanding(i)) : tomorrowItems;
    const tomorrowLeadHome = leadItem(tomorrowHome);
    const trainLeadsHome = !!firstTrainAt && (!tomorrowLeadHome?.time || firstTrainAt < tomorrowLeadHome.time) && (!tomorrowPlanFirst?.time || firstTrainAt < tomorrowPlanFirst.time);
    const planLeadsHome = !trainLeadsHome && !!tomorrowPlanFirst && (!tomorrowLeadHome?.time || tomorrowPlanFirst.time! < tomorrowLeadHome.time);
    // When the person's own first flight or train today leaves: on a day with two cities the band names the one they are in
    // now first (Batch 232f)
    const leaves = [
      ...mineToday.filter((i) => !theirs(i) && !!i.time && ((i.kind === "flight" && !isLanding(i)) || i.kind === "train"))
        .map((i) => zonedMoment(today, toMin(i.time), i.timeZone || tz).getTime()),
      ...trainsOn(today).map(({ r }) => zonedMoment(today, toMin(colOf(r.cols, /^depart/).padStart(5, "0")), tz).getTime()),
    ].sort((a, b) => a - b)[0] ?? null;
    const laterDays: { date: string; lines: FirstLine[] }[] = [];
    for (let d = addDays(today, 1); d <= last; d = addDays(d, 1)) {
      const dayLines = on(d);
      laterDays.push({ date: d, lines: dayLines.filter((i) => isFor(i, me)).map((i) => ({ key: i.id, time: i.time ? timeLabel(i, dayLines) || null : null, title: landingTitle(i, me, itemTitle(i, data.stays, d)), place: null, mine: !theirs(i) })) });
    }
    // (the person's next own day after today, whether or not they have a line today: tomorrow's lines are the same either
    // way, Batch 244. The "Next for you: <day> · … ›" row stays for a card with nothing left today)
    const nextOwnDay = firstLaterDay(laterDays, today, last);
    const later = nextLines.empty ? nextOwnDay : null;
    // Tomorrow said once (Batch 232h, the lead: at 9:00 PM on Dec 21 Ken's card named tomorrow twice, near its top and at
    // its foot). With no own line left on the card and the next one tomorrow: tomorrow's own lines where the "Next for you:
    // <day> · … ›" row stood, by 232g's rule, and no bottom Tomorrow row. Tomorrow's lines are the ones that row counts: the
    // day's lines for this person (one thing said twice at one time counts once), her plan's timed lines and the person's
    // trains, in the order lived.
    const tomorrowDay = tomorrow <= last ? on(tomorrow) : [];
    const tomorrowOwn = withOwnTravel(
      tomorrowHome.filter((x, k) => !tomorrowHome.slice(0, k).some((y) => !!y.time && y.time === x.time && sameThing(x.title, y.title)))
        .map((i): FirstLine & { kind: string } => ({ key: i.id, time: i.time ? withClock(i, timeLabel(i, tomorrowDay) || null) : null, title: landingTitle(i, me, itemTitle(i, data.stays, tomorrow)), place: null, mine: true, was: wasOf(i), kind: i.kind })),
      [
        ...planOn(tomorrow).timed.filter((b) => (isFor(b, me) || !b.forWhom) && !tomorrowItems.some((g) => saidAgain(b, g)))
          .map((b): FirstLine & { kind: string } => ({ key: b.id, time: withClock(b, timeLabel(b, tomorrowDay) || null), title: b.title, place: null, mine: true, was: wasOf(b), kind: b.kind })),
        ...tomorrowTrains.map(({ s, r }): FirstLine & { kind: string } => ({ key: `train-${s.id}-${r.row}`, time: twelveHour(colOf(r.cols, /^depart/)), title: `${colOf(r.cols, /^train$/)} · ${colOf(r.cols, /^route$/)}`, place: null, mine: true, kind: "train" })),
      ],
      (l): DayPlace => {
        const g = data.items.find((i) => i.id === l.key);
        const t = tomorrowTrains.find(({ s, r }) => `train-${s.id}-${r.row}` === l.key);
        return { pos: tomorrowItems.findIndex((i) => i.id === l.key), at: g?.time ? tripClockMinutes(g, tz) : t ? toMin(colOf(t.r.cols, /^depart/).padStart(5, "0")) : null };
      });
    // (Batch 243 A) a check-in the plan puts before tomorrow's first appointment stands above it, as the day page draws them
    const tomorrowBeforeLead = !tomorrowFlight && !trainLeadsHome && !planLeadsHome && tomorrowLeadHome
      ? tomorrowHome.find((c) => checkinBefore(c, on(tomorrow))?.id === tomorrowLeadHome.id) : undefined;
    // The row the card's bottom Tomorrow row shows (tomorrowFirst, below, by the same three questions: the flight the night
    // before it, else a train or her plan's first line when it comes first, else the first appointment) and that check-in:
    // always among tomorrow's rows (Batch 244 round two, the lead: on Dec 31 at 7:00 AM Ken's preview had lost the 7:25 PM
    // flight). A plan line her Itinerary also lists is kept by either key.
    const tomorrowKeep = [
      ...(tomorrowFlight ? [tomorrowFlight.id]
        : trainLeadsHome ? [`train-${tomorrowTrains[0].s.id}-${tomorrowTrains[0].r.row}`]
        : planLeadsHome ? [tomorrowPlanFirst!.id, ...tomorrowItems.filter((g) => saidAgain(tomorrowPlanFirst!, g)).map((g) => g.id)]
        : tomorrowLeadHome ? [tomorrowLeadHome.id] : []),
      ...(tomorrowBeforeLead ? [tomorrowBeforeLead.id] : []),
    ];
    // (the same lines with or without a line of the person's today: Batch 244, lib/homeFirst tomorrowPreview)
    const tomorrowGrp = tomorrowPreview(nextOwnDay, today, tomorrowOwn, tomorrowKeep);
    // (a flight of theirs tomorrow: when and where it lands under it, 232f's rule, and the leave time the bottom row gave)
    const tomorrowAhead = tomorrowGrp && { ...tomorrowGrp, lines: tomorrowGrp.lines.map((l): FirstLine => {
      const f = tomorrowItems.find((i) => i.id === l.key && i.kind === "flight");
      const ended = f ? withFlightEnds(l, flightEnds(f, tz, tomorrow)) : l;
      const leave = tomorrowFlight && l.key === tomorrowFlight.id ? tomorrowLeaveNote(tomorrowLeave, tomorrowGrp.lines) : null;
      return leave ? { ...ended, note: leave } : ended;
    }) };
    const tomorrowIds = [...tomorrowDay.map((i) => i.id), ...planOn(tomorrow).all.map((b) => b.id)];
    // The others' plans (Batch 232f): one or two of their lines themselves, in the day's order; three or more, the one row
    // with their count. Each line one row, the names first, no address (Batch 232g, lib/homeFirst othersRow).
    // (and none that is over, by the person's own lines' clock rule: Batch 241 E1, lib/homeFirst othersOver)
    const theirsOver = othersOver(todays.filter((i) => theirs(i)).map((i) => ({ key: i.id, at: i.time ? tripClockMinutes(i, tz) : null,
      end: i.time && i.endTime ? tripClockMinutes({ ...i, time: i.endTime }, tz) : null, who: i.forWhom || "" })), tripNow);
    // (and none their own people's card holds behind now, by its rule, lib/guideDisplay doneThrough: Batch 242 F,
    // lib/homeFirst othersBehind)
    const theirsBehind = othersBehind(todays, todays.filter((i) => theirs(i)), tripNow, tz);
    const theirLines = v.plan ? todays.filter((i) => theirs(i) && !partOfDayOver(i.title, tripNow) && !theirsOver.has(i.id) && !theirsBehind.has(i.id)) : [];
    // (a line of theirs is under way now by the day page's own rule for its people, lib/guideDisplay doneThrough: its
    // hour, its end, or three hours for their last timed line. One begun at 10:00 AM is not "Started" at 9:00 PM. Batch 236)
    const underWayFor = (i: GuideItem) => {
      const who = (i.forWhom || "").split(/\s*(?:&|\band\b|,)\s*/i).filter(Boolean)[0];
      return !!who && !doneThrough(todays, who, tripNow, { tripZone: tz }).has(i.id);
    };
    // (the evening's first untimed line of theirs: a plan added in Wander goes above it, as on the day page; Batch 244)
    const theirTail = theirLines[planTailIndex(theirLines)];
    const theirRows: { line: FirstLine; at: number | null; tail?: boolean }[] = theirLines.flatMap((i) => {
      const l = lineOf({ key: i.id, time: rowTime(i), guide: i });
      return l ? [{ line: othersRow({ ...l, started: !!l.started && underWayFor(i) }, i.forWhom), at: i.time ? tripClockMinutes(i, tz) : null, tail: i === theirTail }] : [];
    });
    // (Batch 243 G: a plan someone else added, by its time among the others' lines, with who added it; gone once it has led
    // for its two hours, as the person's own would)
    // (Batch 244: placed by the day page's rule, lib/homeFirst addedPlanSlot: before a later timed line, else before the
    // evening's first untimed line; a fresh reader saw an untimed shopping night above a 3:00 PM coffee. One with no time, last)
    const theirChoiceRows = theirChoices.filter((c) => !c.time || tripNow < leadsUntil(toMin(c.time), null));
    for (const c of theirChoiceRows) {
      const l = lineOf({ key: c.id, time: c.time, choice: c });
      if (!l) continue;
      const row = { line: othersRow(l, null), at: c.time ? toMin(c.time) : null };
      theirRows.splice(row.at === null ? theirRows.length : addedPlanSlot(theirRows, row.at), 0, row);
    }
    // (the slept-in moment: with no line of the person's own left today, the others' lines under way now stand under
    // "Nothing on the plan for you today.", and only the rest under "The others today"; lib/homeFirst begunOthersFirst)
    const { begun: begunOthers, rest: othersRest } = begunOthersFirst(cardLines.length, theirRows);
    const othersLines = othersAsLines(othersRest.length) ? othersRest : null;
    // (the count row keeps the day page's own count: it opens that page, where every line of theirs stands)
    const othersWords = v.plan && !othersLines && othersRest.length > 0 ? othersRowWords(theirLines.length + theirChoiceRows.length) : null;
    const ids = dayWithPlanAll.map((i) => i.id);
    const tonight = v.plan && night && night.stays.length === 0 && night.away.length === 0 && !homeToday
      ? <p className="text-sm text-[#3a3128] mt-1" data-own-no-hotel><span className="text-[#6b5d4a]">Tonight · </span>{HOME_NO_HOTEL}</p>
      : one && one.address
      ? <p className="text-sm text-[#3a3128] mt-1" data-tonight><span className="text-[#6b5d4a]">Tonight · </span>{one.name}{one.tentative && <TentativeTag />}</p>
      : one
      // (a hotel the plan gives no address for: its name, and Maps finds it by name, as Home did)
      ? <a href={mapsLink(stayMapsQuery(one, cityOn(today), countryOfCity(data.trip.cities, one.cityId)))} className="flex items-center min-h-[44px] text-sm text-[#3a3128] mt-1">
          <span><span className="text-[#6b5d4a]">Tonight · </span>{one.name}{one.tentative && <TentativeTag />} <span className="text-[#514636] underline underline-offset-2 whitespace-nowrap">Maps ↗</span></span>
        </a>
      : night && (night.stays.length > 0 || night.away.length > 0)
      ? <p className="text-sm text-[#3a3128] mt-2">
          <span className="text-[#6b5d4a]">Tonight · </span>
          {night.away.length > 0 ? planeTonight ?? night.away[0].text : <>
            {night.stays.map((s) => `${s.stay.name}${s.stay.tentative ? " (tentative)" : ""}`).join(" or ")}
            {night.stays.length > 1 && <span className="text-[#8a5a1a]"> (the {v.plan ? "plan" : "Guide"} lists both)</span>}
          </>}
        </p>
      : null;
    // Tomorrow, at the card's foot (Batch 232f; the third reader: "TOMORROW · 6:00 PM · Food tour and train station" was
    // gone from the page), at every hour as the switch-off card shows it: what it says is the switch-off card's own row's,
    // by its own rule (its first line, and how many more), drawn in the card's one form for Tomorrow (round three, the lead:
    // the label, then rows as the day's rows are, time above the words; no label column, "and N more ›" at the card's edge).
    // backend/tests/start-simple-232f-phone.test.ts keeps the words the same as the switch-off row's.
    const tomorrowFirst = tomorrow <= last ? (() => {
      // (tomorrow's lead over its lines less a landing today's flight row already says: round four)
      const tomorrowLead = tomorrowLeadHome;
      // (the switch-off row's time and words, split where it puts " · " between them)
      const lead = (time: string | null, title: string): FirstLine => ({ key: `tomorrow-first`, time, title, place: null, mine: true });
      const line: FirstLine = tomorrowFlight
        // The night before a flight: the flight itself, and when to leave (Wander's estimate), under it
        ? { ...lead(`${clock(tomorrowFlight.time)}${zoneTag(tomorrowFlight)}`, briefFlight(tomorrowFlight.title)), note: tomorrowLeaveNote(tomorrowLeave, []) }
        // (the landing said on today's flight row is not said again here: round four)
        : trainLeadsHome
        ? lead(twelveHour(colOf(tomorrowTrains[0].r.cols, /^depart/)), `${colOf(tomorrowTrains[0].r.cols, /^train$/)} · ${colOf(tomorrowTrains[0].r.cols, /^route$/)}`)
        : planLeadsHome
        ? { ...lead(timeLabel(tomorrowPlanFirst!, on(tomorrow)) || null, tomorrowPlanFirst!.title), was: wasOf(tomorrowPlanFirst!) }
        : tomorrowLead
        // Tomorrow's first appointment (8:30 meet Backroads), not the check-out listed ahead of it
        // (two places booked for one time: say so, never name one — round 9: "8:00 PM · Cafe Ensou")
        ? { ...lead(tomorrowLead.time ? timeLabel(tomorrowLead, on(tomorrow)) + (() => { const w = clockWordsBeside(timeLabel(tomorrowLead, on(tomorrow)), tomorrowLead, tz, isPlanTrip(tripId)); return w ? ` ${w}` : ""; })() || null : null,
            /tab lists \d+ places for this date and time/.test(tomorrowLead.detail || "") ? `${v.herGuide} lists two places` : itemTitle(tomorrowLead, data.stays, tomorrow)), was: wasOf(tomorrowLead) }
        : lead(null, (() => {
            // No line in the Guide for tomorrow: say where you'll be, plainly
            const d = data.days.find((x) => ymd(x.date) === tomorrow);
            const where = cityRowFor(data, me, tomorrow)?.name || d?.city?.name;
            // (a day with nothing of the person's: the city and Wander's words for it, never the city alone; Batch 240)
            if (where && d?.dayType !== "guided") return tomorrowCityWords(where);
            return [where, d?.dayType === "guided" ? "with Backroads" : null].filter(Boolean).join(", ") || `Nothing set in the ${v.plan ? "plan" : "Guide"} yet`;
          })());
      // (one thing her two tabs both name, at one time, counts once — round 13: "Une Immersion and 1 more" was the same
      // dinner from her other tab)
      const n = tomorrowHome.filter((x, k) => !tomorrowHome.slice(0, k).some((y) => !!y.time && y.time === x.time && sameThing(x.title, y.title))).length;
      // (her plan's other timed stops and your trains count too — journeys check, Oct 10: "Tsukiji Outer Market and 2 more"
      // for a day of six stops; a stop her Itinerary also lists counts once)
      const planStops = planOn(tomorrow).timed.filter((b) => (isFor(b, me) || !b.forWhom) && !tomorrowHome.some((g) => saidAgain(b, g))).length;
      // (a flight, a train or her first plan line leads instead of an Itinerary line: none of the others is said yet)
      const more = n + planStops + tomorrowTrains.length - 1;
      // (Batch 243 A) a check-in the plan puts before tomorrow's first line stands above it, as the day page draws them
      // (tomorrowBeforeLead, above: one choice with tomorrow's rows)
      const tomorrowBefore: FirstLine | null = tomorrowBeforeLead ? { key: tomorrowBeforeLead.id, time: null, title: itemTitle(tomorrowBeforeLead, data.stays, tomorrow), place: null, mine: true } : null;
      return { label: tomorrowLabel(tomorrow), line, before: tomorrowBefore, more: Math.max(0, more - (tomorrowBefore ? 1 : 0)), open: () => openDay(tomorrow) };
    })() : null;
    // A Backroads day (Batch 232i, the fourth reader: Dec 26's card said nothing of the day's guides): production's own
    // sentence in the band under the weather, a comma where its dash is (Batch 232m-8)
    const backroadsLine = guidedToday && (
      <p className="text-sm text-[#514636]" data-band-backroads>With Backroads today, day {guidedDays.indexOf(today) + 1} of {guidedDays.length}. Their guides lead the day.</p>
    );
    // (today's weather where the person sleeps, under the city in the band: Home's loose line above the card moves here; with
    // no forecast to be had, the band is no taller than its words, Batch 232b. The band's words start at one height on
    // every day and the band grows down for a second city or the Backroads line: components/CityPhotoBand, Batch 232i)
    // Deadlines stay on Home (Batch 232m, the lead: on the new card a fact Ken and Larisa act on had left the screen).
    // Production's lines, in its words, for the people it shows them to, over its span of days: a deadline on its day
    // first in the card, above "Next for you" (what you can't get wrong today comes first); the next few days' at the
    // card's foot, after the others' plans. Both are the switch-off card's own: its rows for today, their words copied
    // below (backend/tests/start-simple-232m-phone.test.ts keeps the words the same but for one: a free-cancellation
    // window on its day reads "Today" here where the switch-off card reads "Last day", which beside a Japan hotel on the
    // morning she leaves Vietnam read as her last day there; Batch 232m-7) in the look of DeadlineList's rows (Batch
    // 232m-8), and its DeadlineList with its filters.
    const todayDeadlineRow = (i: GuideItem) => {
              const over = deadlineOver(i, tz);
              // (the time left out because the deadline's own words say it — "Until 11:59 PM Japan time" — words Home
              // doesn't show: then those words; verify9/10, Ken's "Last day" said no time while Julie's did)
              const time = deadlineTimeWords(i, tz) || (i.detail || "").match(/^Until [^\n]+/m)?.[0] || null;
              const opensAt = isOpening(i) ? openingAt(i, tz) : null;
              const openNow = !!opensAt && opensAt.getTime() <= Date.now();
              return (
                <li key={i.id}><button type="button" data-today-deadline onClick={() => { const t = rowToOpen(i, data.items); openDay(ymd(t.date), t.id); }} className="w-full text-left py-1.5 min-h-[44px]">
                  {/* (each opens its own line on its day, as the deadlines under the card do; Dec 3 2026) */}
                  {/* (the look of a row under "Deadlines in the next few days", DeadlineList: at the card's left edge, its amber
                      label inline before the title, its lines under it in the same sizes and colours; Batch 232m-8, the ninth
                      reader: a grey "Today" in a left column, the words indented about 120 pt, read as another kind of thing) */}
                  <span className={`block text-sm ${over ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}>
                    <span className="text-[#8a5a1a]">{over ? (startsSomething(i) ? "Started" : "Ended") : isOpening(i) ? (openNow ? "Open" : "Not open") : isFreeCancel(i) ? "Today" : "Deadline"}</span> · {i.title}
                  </span>
                  <span className="block text-xs text-[#6b5d4a] mt-0.5">
                    {/* Whose booking, when no one's name is on it (round 10: Andy, just landed, was told "Today is the
                        last day" to reconfirm Larisa's dinner) */}
                    {/* (charges that have started: whose name it's booked under, never anyone's "to do" — re-audit 2) */}
                    {[over && startsSomething(i) ? bookedWords(i, me) : whose(i, me) || bookedWords(i, me), over ? (startsSomething(i) ? "These charges apply now. Nothing to do. It stays booked" : `Ended ${time || "today"}`) : openNow ? "" : i.windowStart ? [deadlineWhen(i, today), time].filter(Boolean).join(", ") : time].filter(Boolean).join(" · ")}
                    {over && /reconfirm|confirm|call|book|pay|send|submit|register/i.test(i.title) && `. ${cantTell}`}
                  </span>
                  {!over && isFreeCancel(i) && <span className="block text-xs text-[#6b5d4a] mt-0.5">{FREE_CANCEL_WORDS}</span>}
                </button></li>
              );
    };
    // A deadline on its day that asks nothing (a free-cancellation window still open, its line "Nothing to do unless plans
    // change.") leaves its place above the day's lines and goes first in the deadlines block, in this same look, "Today":
    // above her lines it pushed her day's second line under the bar on the morning she flew (Batch 232m-9, readers 9 and
    // 10). A free-cancellation window whose time has passed today ("Ended") asks nothing either and stays in the block
    // (the lead's ruling, 232m-9). One that asks for an action (a booking that opens today) stays above the day's lines.
    const asksNothing = (i: GuideItem) => isFreeCancel(i);
    const todayToAct = todayDeadlines.filter((i) => !asksNothing(i));
    const todayQuiet = todayDeadlines.filter(asksNothing);
    const deadlinesToday = todayToAct.length > 0 ? <ul data-deadlines-today>{todayToAct.map(todayDeadlineRow)}</ul> : null;
    const soonLists = [
      { list: deadlinesAhead(tomorrow, 3).filter((i) => !deadlineOnDate(i, today) && !deadlineOver(i, tz)), title: "Deadlines in the next few days" },
      { list: deadlinesAhead(tomorrow, 3).filter((i) => !deadlineOnDate(i, today) && deadlineOver(i, tz) && !startsSomething(i)), title: "Just passed" },
      { list: deadlinesAhead(tomorrow, 3).filter((i) => !deadlineOnDate(i, today) && deadlineOver(i, tz) && startsSomething(i)), title: "Now in effect" },
    ];
    // (today's first, under one heading with the next few days' when there are any: "Deadlines today and in the next few
    // days"; alone, "Deadline today"; Batch 232m-9. The next few days' rows under it are DeadlineList's own row, copied
    // character for character with its list's title, so the switch-off card's DeadlineList and the switch-off build stay
    // as they were; backend/tests/start-simple-232m9-phone.test.ts keeps the copy the same)
    const soonFirst = soonLists[0];
    const soonRow = (i: GuideItem) => {
          const title = soonFirst.title;
          const time = deadlineTimeWords(i, tz);
          const who = whose(i, me);
          const passed = deadlineOver(i, tz);
          return (
            <li key={i.id}>
              <button onClick={() => { const t = rowToOpen(i, data.items); openDay(ymd(t.date), t.id); }} className="w-full text-left py-1.5 min-h-[44px] flex items-center gap-3">
               <span className="block flex-1 min-w-0">
                <span className={`block text-sm ${passed ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}>
                  {/* Under "Just passed" the heading says it once (round 9: "JUST PASSED / Passed · …") */}
                  {passed && title !== "Deadlines coming up" && title !== "Deadlines in the next few days" ? null : <><span className="text-[#8a5a1a]">{passed ? "Passed" : deadlineWhen(i, today)}</span> · </>}{i.title}
                </span>
                {/* Whose booking it is, when no one's name is on the line (round 9: Julie asked "do I have to call a
                    restaurant in Tokyo?" about Larisa's Robuchon booking) — for charges that have started, whose name
                    it's booked under, not anyone's to-do (re-audit 2) */}
                {(who || time || bookedBy(i)) && <span className="block text-xs text-[#6b5d4a] mt-0.5">{[passed && startsSomething(i) ? bookedWords(i, me) : who || bookedWords(i, me), passed && startsSomething(i) ? null : time].filter(Boolean).join(" · ")}</span>}
                {passed && startsSomething(i) && <span className="block text-xs text-[#6b5d4a] mt-0.5">These charges apply now. Nothing to do. It stays booked.</span>}
                {!passed && isFreeCancel(i) && <span className="block text-xs text-[#6b5d4a] mt-0.5">{FREE_CANCEL_WORDS}</span>}
                {passed && /reconfirm|confirm|call|book|pay|send|submit|register/i.test(i.title) && (
                  <span className="block text-xs text-[#6b5d4a] mt-0.5">{cantTell}</span>
                )}
               </span>
                {/* (a hotel's deadline: that hotel's photo, the one its check-in row shows; Dec 3 2026) */}
                {(() => { const p = planRow(i); return p ? (
                  <span aria-hidden data-deadline-photo className="w-10 h-10 shrink-0 rounded-md overflow-hidden bg-[#efe8dc]">
                    <img src={placePhotoUrl(p.hit, p.n, true)} alt="" loading="lazy" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.parentElement!.style.visibility = "hidden"; }} />
                  </span>
                ) : planRow.soon(i) ? <span aria-hidden data-photo-soon className="w-10 h-10 shrink-0 rounded-md bg-[#efe8dc]" /> : null; })()}
              </button>
            </li>
          );
    };
    const deadlinesSoon = todayQuiet.length > 0 || soonLists.some((d) => d.list.length > 0) ? <>
      {todayQuiet.length > 0 && (
        <div className="mt-2 pt-3 border-t border-[#efe9df]" data-deadlines-today-quiet>
          <h3 className="text-xs uppercase tracking-wide text-[#8a5a1a] mb-1">{soonFirst.list.length > 0 ? "Deadlines today and in the next few days" : todayQuiet.length > 1 ? "Deadlines today" : "Deadline today"}</h3>
          <ul>{todayQuiet.map(todayDeadlineRow)}</ul>
          {soonFirst.list.length > 0 && <ul data-deadlines-soon-under-today>{soonFirst.list.map(soonRow)}</ul>}
        </div>
      )}
      {soonLists.map((d) => todayQuiet.length > 0 && d === soonFirst ? null : <DeadlineList key={d.title} list={d.list} title={d.title} />)}
    </> : null;
    // (a line of today's opens the day page at it; a train, at the day's trains)
    // (a plan added in Wander opens the day at that very line, another person's opened from under the others' row; Batch
    // 254: Larisa's tap on Ken's café at 2:40 PM landed at the top of a day that held it folded away)
    const openToday = (l: { key: string }) => navigate(l.key.startsWith("train-") ? `/day/${today}#trains`
      : choices.some((c) => c.id === l.key) ? `/day/${today}#added-${l.key}` : lineHref(today, l.key, ids));
    return (
      <BorderPapersToday tripId={tripId} data={data} me={me} tz={data.trip.timeZone || "Asia/Tokyo"} date={today}>{(border) => (
      <FirstCard
        band={(weatherLine, fit) => todayCity && cityInTrip(todayCity, data.trip.cities, isPlanTrip(tripId))
          ? <CityPhotoBand city={todayCity} cities={data.trip.cities} planTrip={isPlanTrip(tripId)} noName height={fit ? 0 : 104} places={() => cityGalleryStops(data, me, todayCity.id)}>
              {todayHeading}
              <p className="text-[22px] leading-tight font-semibold text-[#3a3128] truncate">{bandName || todayCity.name}</p>
              {weatherLine}{backroadsLine}
            </CityPhotoBand>
          : <div className="mb-2">{todayHeading}{weatherLine}{backroadsLine}</div>}
        forecast={{ tripId, date: today, japanToday, away: dayIsElsewhere(data.days, today), zone: tz, leaves }}
        next={cardLines.length ? { lines: cardLines, empty: null, outOfOrder, before: beforeTravel } : nextLines}
        landing={landingDay ? { way: way ? { airport: way.airport, hotel: one!.name, mapsHref: way.mapsHref, say: way.say } : null } : null}
        noFlightHome={isPlanTrip(tripId) && today === last && flightHomeMissing(data.items, me, last)}
        papers={border.first || ridesDone ? null : border.row}
        papersFirst={border.first && !ridesDone ? border.row : null}
        openLine={openToday}
        moreToday={nextLines.rest ? { words: moreTodayWords(nextLines.rest.n), open: () => openToday(nextLines.rest!.first) } : null}
        later={later ? { words: laterWords(later.date, later.line), open: () => openDay(later.date, later.line.key) } : null}
        tomorrowAhead={tomorrowAhead && { label: tomorrowAhead.label, lines: tomorrowAhead.lines, more: tomorrowAhead.more, openAll: () => openDay(tomorrow),
          open: (l) => navigate(l.key.startsWith("train-") ? `/day/${tomorrow}#trains` : lineHref(tomorrow, l.key, tomorrowIds)) }}
        others={othersWords ? { words: othersWords, open: () => navigate(`/day/${today}#others`) } : null}
        othersLines={othersLines}
        begunOthers={begunOthers}
        tonight={tonight}
        wokeIn={wokeIn}
        driver={one && one.address ? { name: one.name, address: one.address, phone: stayPhone(one, data.items), country: countryOfCity(data.trip.cities, one.cityId), mapsHref: mapsLink(stayMapsQuery(one, cityOn(today), countryOfCity(data.trip.cities, one.cityId))) } : null}
        hotelDirections={one && one.address ? hotelDirectionsHref(stayMapsQuery(one, cityOn(today), countryOfCity(data.trip.cities, one.cityId))) : null}
        seeAll={{ words: plan.all.length > 0 ? `See ${v.plan ? "the" : v.owners} full plan for today ›` : SEE_ALL_TODAY, open: () => (plan.all.length > 0 ? navigate(`/day/${today}#plan`) : openDay(today)), everyone: () => navigate(`/day/${today}#others`) }}
        tomorrow={tomorrowAhead ? null : tomorrowFirst}
        deadlinesToday={deadlinesToday}
        deadlinesSoon={deadlinesSoon}
        fresh={placedFresh}
        // (one quiet way to add to today, a place or a plan: today opens with its form open; Batch 254. Not for someone
        // following from home: the day is not theirs to add to)
        addPlan={followingNow() ? null : () => navigate(`/day/${today}#add`)}
      />
      )}</BorderPapersToday>
    );
  }

  return (
    <section className={card}>
      <div>
        {todayCity && cityInTrip(todayCity, data.trip.cities, isPlanTrip(tripId))
          ? <CityPhotoBand city={todayCity} cities={data.trip.cities} planTrip={isPlanTrip(tripId)} name={bandName} places={() => cityGalleryStops(data, me, todayCity.id)}>{todayHeading}</CityPhotoBand>
          : todayHeading}
        {/* The day someone leaves home with no flight of theirs in Wander: Home says so, above the others' lines for the
            day (Batch 156's walk: on that day one person's Home led with another couple's check-in and nothing of her own) */}
        {today === myFirst && noFlight && !joins && <p className="text-sm text-[#3a3128] mt-2" data-leave-today>{followingNow() ? "They leave today. Their flights aren't in Wander." : "You leave today. Your flights aren't in Wander."}</p>}
        {/* Your last day, with no flight of yours on it: said, so nobody looks for one (Batch 165) */}
        {isPlanTrip(tripId) && today === last && flightHomeMissing(data.items, me, last) && <p className="text-sm text-[#3a3128] mt-2" data-no-flight-home>Your flight home isn't in Wander.</p>}
        {/* The day's weather, small, and the way into the day — on Home just under the trip's dates (Ken, Oct 13) */}
        {weatherSlot && createPortal(<TodayWeather tripId={tripId} date={today} japanToday={japanToday} zone={tz} away={dayIsElsewhere(data.days, today)} onGo={simple ? undefined : () => openDay(today)}
          leavesAt={leavesMorningTownAt(data.items, me, today, tripWide)} />, weatherSlot)}
        {/* A ticket this phone didn't tick at the pickup, on the morning it travels (delight audit) */}
        <TicketWarnings className="mt-2" list={untickedTickets(otherSources, today, me, (s) => railAudience(data.items, s.owner).ownerParty,
          (r, s) => { const a = railAudience(data.items, s.owner); return legIsFor(r, s, me, a.ownerParty, a.groupSize); },
          (r) => tripClockMinutes({ time: colOf(r.cols, /^depart/) } as GuideItem, tz) >= tripNow)} />
        {/* Papers for immigration: from three days before a border, and at the top from two hours before its landing
            (Ken, Dec 12 2026; components/BorderPapers.tsx) */}
        <BorderPapers tripId={tripId} data={data} me={me} tz={data.trip.timeZone || "Asia/Tokyo"} className="mt-2" simple={simple} />
        {/* (someone with a border ahead and nothing kept: the walk-through, Batch 200; under the start-simple switch, the
            first row of Home's list instead) */}
        {!simple && <PapersGuideOffer tripId={tripId} data={data} me={me} tz={data.trip.timeZone || "Asia/Tokyo"} className="mt-2" />}
        {/* Her open question about today, before "Next" (round 12: Oct 7's Home led with "8:30 AM Okayama → Bizen" and
            said nothing of "WHERE IS BIZEN TOUR STARTING") */}
        {openQuestionsOn(data.items, today, me).map((q) => (
          <p key={q} className="text-[13px] text-[#8a5a1a] bg-[#fff8ec] rounded-md px-2 py-1 mt-1.5">Still open in {v.herGuide}: “{q}”</p>
        ))}
        {guidedToday && (
          <p className="text-sm text-[#3a3128] mt-1">With Backroads today — day {guidedDays.indexOf(today) + 1} of {guidedDays.length}. Their guides lead the day.</p>
        )}
        {/* Just landed, and her Guide doesn't say how to reach tonight's hotel: say so with two ways to act, on Home too
            (delight audit: Julie opens Home at Narita, and only Now had it) */}
        {(() => {
          // (four hours, as on Now — Narita to the hotel can take that; round 15)
          // (the landing's time on the landing's own clock; a change of planes on a plan trip: the way to the hotel is from
          // the LAST airport, from the first landing until four hours past the last. Dec 1 2026: in the air to Hanoi, Home
          // said "Getting from Seoul Incheon to InterContinental Hanoi Westlake")
          if (!landedToday || nowFor(landedToday) < toMin(landedToday.time!)) return null;
          const fin = v.plan ? finalArrival(landedToday, data.items, me, tz) : null;
          // (between flights the next flight leads; the way from the last airport waits until that flight has left. Batch
          // 199, Dec 14 2026: at Seoul with 65 minutes, "Getting from Hanoi Noi Bai to …" sat above the flight to Hanoi)
          if (fin && !fin.left) return null;
          if (fin ? !fin.sameDay || (!!fin.lands && Date.now() > fin.lands.at.getTime() + 240 * 60_000) : nowFor(landedToday) > toMin(landedToday.time!) + 240) return null;
          const hotel = night?.stays[0]?.stay;
          if (!hotel || myRail.length) return null;
          const saysHow = todays.some((x) => x !== landedToday && isFor(x, me) && x.kind !== "flight" && x.kind !== "deadline"
            && /\b(bus|limousine|narita express|n'?ex|haruka|skyliner|train|taxi|transfer|shuttle|car)\b/i.test(`${x.title} ${x.detail || ""}`));
          if (saysHow) return null;
          const airport = airportWords(fin ? fin.airport : landedToday.title.replace(/^Land at /i, "").split(" · ")[0]);
          const online = typeof navigator === "undefined" || navigator.onLine !== false;
          // Her own hotel notes, quoted with their tab — never "doesn't say" when a tab does (delight audit)
          const ways = notesByTab ? airportWaysTo(notesByTab, hotel.name) : [];
          return (
            <div className="mt-2 rounded-lg bg-[#f6f1e8] px-3 py-2">
              {ways.length
                ? <>
                    <p className="text-sm text-[#3a3128]">Getting from {airport} to {hotel.name} — {v.her} hotel notes say:</p>
                    {ways.map((w) => <p key={w.text} className="text-sm text-[#514636] mt-0.5">“{w.text}” <span className="text-xs text-[#6b5d4a]">({v.her} “{w.tab}” tab)</span></p>)}
                  </>
                : notesByTab
                ? <p className="text-sm text-[#3a3128]">Getting from {airport} to {hotel.name}: {v.herGuide} doesn't say.</p>
                // (her tabs not known yet on this phone: nothing claimed either way)
                : <p className="text-sm text-[#3a3128]">Getting from {airport} to {hotel.name}:</p>}
              <div className="flex flex-wrap gap-x-5">
                {online
                  ? <button onClick={() => window.dispatchEvent(new CustomEvent("wander:ask-scout", { detail: { question: `How do I get from ${airport} to ${hotel.name}?` } }))}
                      className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Ask Scout the ways to go ›</button>
                  : <span className="inline-flex items-center min-h-[44px] text-sm text-[#6b5d4a]">Scout can answer once you have signal</span>}
                <a href={airportDirectionsHref(airport, stayMapsQuery(hotel, cityOn(today), countryOfCity(data.trip.cities, hotel.cityId)), countryOn(today))}
                  target="_blank" rel="noreferrer" className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2">Directions in Maps ↗</a>
              </div>
            </div>
          );
        })()}
        {showLeave && leave && (
          <div className={`mt-2 rounded-lg px-3 py-2 ${flightNow > leave.minutes ? "bg-[#8a5a1a] text-white" : "bg-[#514636] text-white"}`}>
            <p className="text-base leading-snug">
              {flightNow > leave.minutes ? `Flight ${countdownWords(flightAt - flightNow, LEAVE_MINUTES_WITHIN)} — ${lateLeaveWords(leave, flight!, flightNow).replace(/^Past the time to leave for [^—]+— /, "").replace(/^./, (c) => c.toLowerCase())}` : leave.text}
            </p>
            <p className="text-xs text-white/85 mt-0.5">{clock(flight!.time)} {zoneWords(flight!.timeZone || tz)} · {flight!.title}</p>
            {flightNow > leave.minutes && flight!.confirmation && <p className="text-xs text-white/85">Confirmation {flight!.confirmation}</p>}
            <p className="text-xs text-white/75 mt-1">{leave.why}</p>
          </div>
        )}
        {departed && (
          <div className="mt-2 rounded-lg bg-[#514636] text-white px-3 py-2">
            {/* By the schedule — Wander can't see the real flight (round 9: "In the air" at the gate of a late flight) */}
            <p className="text-base leading-snug">{dueIn ? "Should have landed" : "Should be in the air"} · {flight!.title}</p>
            {landsWords && <p className="text-sm text-white/85 mt-0.5">{landsLine(landsWords)}</p>}
            {today === last && <p className="text-sm text-white/85 mt-1">Safe travels home.</p>}
          </div>
        )}
        {itineraryLines.map((i) => (
          // (a cell of her Itinerary row, quoted — "Her note" made a room type read as advice; round 12)
          // (and whose it is, when it's someone else's — round 13: Andy's Oct 14 read "Day trip from Tokyo to Mashiko"
          // with nothing saying it was Ken & Larisa's)
          // (her own voice — "our arrival … your arrival" — names her; journeys check, Oct 10)
          <p key={i.id} className="text-[13px] text-[#514636] mt-1">{v.plan ? "In the plan for today" : speaksAsHer(i.title, me, owner) ? `${owner || "Larisa"}'s words in her Itinerary for today` : `In ${v.her} Itinerary for today`}: “{i.title}”
            {i.forWhom && !/^everyone$/i.test(i.forWhom) && !isFor(i, me) && <span className="text-[#6b5d4a]"> — {whose(i, me)}</span>}</p>
        ))}
        {/* Ken's rail sheet: today's pickup, then your trains still to come today, with seats */}
        {/* The pickup until the train it comes before has left; after that, only what this phone didn't tick, by name
            (delight audit: at 6:30 PM, on the train, Home still led with "Today · Ticket pickup"; nothing named the two
            tickets left unticked) */}
        {pickups.filter((p) => p.c.date === today).map((p) => {
          if (!firstBooked || tripNow < depOf(firstBooked.r)) return pickupLink(p, "Today · ");
          const missing = pickupProgress(p.s.id, p.c).tickets.missing;
          return missing.length ? (
            <button key={`${p.s.id}-${p.c.tab}`} onClick={() => navigate(`/checklist/${encodeURIComponent(p.s.id)}/${encodeURIComponent(p.c.tab)}`)}
              className="w-full text-left text-sm text-[#514636] min-h-[44px] py-1.5">
              Not ticked on this phone at the pickup: {missing.join(", ")} ›
            </button>
          ) : null;
        })}
        {pickups.filter((p) => p.c.date === addDays(today, 1)).map((p) => pickupLink(p, "Tomorrow · "))}
        {checkouts.length > 0 && next && !listNext && <ul className="mt-1">{checkouts.map((i) => <ItemLine key={i.id} i={i} me={me} stays={data.stays} date={today} day={dayWithPlan} onOpen={() => openDay(today, i.id)} photo={photoOf(i)} photoN={photoNOf(i)} photoSoon={photoSoonOf(i)} />)}</ul>}
        {onTrain && (
          <button onClick={() => navigate(`/day/${today}#trains`)} className="w-full text-left mt-2 min-h-[44px] text-sm text-[#3a3128]">
            <span className="text-[#6b5d4a]">On the train now, by the schedule · </span>{colOf(onTrain.r.cols, /^train$/)} · {colOf(onTrain.r.cols, /^route$/)}
            <span className="text-[#6b5d4a]">, arriving {twelveHour(colOf(onTrain.r.cols, /^arrive/))}</span>
            {colOf(onTrain.r.cols, /^car/) && <span className="block text-xs text-[#6b5d4a] mt-0.5 [overflow-wrap:anywhere]">{colOf(onTrain.r.cols, /^car/)}</span>}
          </button>
        )}
        {/* (not when her current line is the train the rail sheet has at another time — the train row says it; delight
            audit: at 12:30 on Oct 29 Home led with "Now · Board reserved HARUKA" against the booked 1:30 PM) */}
        {/* Your booked meal, under way — named as booked, with its confirmation (it leads her plan's line at that hour) */}
        {mealNow && !onTrain && (
          <button onClick={() => openDay(today, mealNow.id)} className="w-full text-left mt-2 min-h-[44px] text-sm text-[#3a3128]">
            <span className="text-[#6b5d4a]">Now · </span>{mealNow.title}
            <span className="text-[#6b5d4a]">{mealTimeWords(mealNow)}</span>
            {mealNow.confirmation && <span className="block text-xs text-[#6b5d4a] mt-0.5 [overflow-wrap:anywhere]">Confirmation {confirmationWords(mealNow.confirmation)}</span>}
            {tabsDiffer(mealNow).map((d) => <span key={d} className="block text-xs text-[#8a5a1a] mt-0.5">{differWordsFor(d, v, "on the day's screen")}</span>)}
          </button>
        )}
        {current && !railSaysIt(current) && !onTrain && !mealLeads && (
          <button onClick={() => openDay(today, current.id)} className="w-full text-left mt-2 min-h-[44px] text-sm text-[#3a3128]">
            <span className="text-[#6b5d4a]">Now, in {v.ownersPlan} · </span>{current.title.replace(/^./, (c) => c.toUpperCase())}
            <span className="text-[#6b5d4a]">{current.endTime ? `, until ${currentRough ? "about " : ""}${clock(current.endTime)}` : planLineEndSaid(current, plan.all) !== null ? `, until about ${minutesToClock(planLineEndSaid(current, plan.all)!)}` : ""}</span>
            {tabsDiffer(current).map((d) => <span key={d} className="block text-xs text-[#8a5a1a] mt-0.5">{differWordsFor(d, v, "on the day's screen")}</span>)}
          </button>
        )}
        {currentUnowned && (
          <button onClick={() => openDay(today, currentUnowned.id)} className="w-full text-left mt-2 min-h-[44px] text-sm text-[#3a3128]">
            <span className="text-[#6b5d4a]">Now, in {v.ownersPlan} · </span>{currentUnowned.title.replace(/^./, (c) => c.toUpperCase())}
            <span className="text-[#6b5d4a]">{currentUnowned.endTime ? `, until ${clock(currentUnowned.endTime)}` : planLineEndSaid(currentUnowned, plan.all) !== null ? `, until about ${minutesToClock(planLineEndSaid(currentUnowned, plan.all)!)}` : ""}</span>
            <span className="block text-xs text-[#8a5a1a] mt-0.5">{v.HerGuide} doesn't say which group this is for.</span>
          </button>
        )}
        {/* Her "Morning" line, this morning: what you're about to do, before the next clock time (round 15: at 8:30 AM on
            Oct 25 Next was "11:30 Concludes…" and "Morning — Backroads: Fushimi Inari + Tofuku-ji" was nowhere on Home) */}
        {morningNow && (
          <button onClick={() => openDay(today, morningNow.id)} className="w-full text-left mt-2 min-h-[44px] text-sm text-[#3a3128]">
            <span className="text-[#6b5d4a]">This morning, in {v.ownersPlan} · </span>{morningNow.title.replace(/^./, (c) => c.toUpperCase())}
          </button>
        )}
        {/* The next line of her plan, said as next — with no group claimed (delight audit: an amber aside under a Next
            that skipped it) */}
        {unownedSoon && (
          <div className="mt-2 rounded-lg bg-[#f6f1e8] px-3 py-2">
            <p className="text-xs text-[#6b5d4a]">Next in {v.herPlan}</p>
            <button onClick={() => openDay(today, unownedSoon.id)} className="w-full text-left flex gap-3 py-1.5 min-h-[44px]">
              <span className="w-[4.75rem] shrink-0 text-right text-sm text-[#3a3128] tabular-nums">{clock(unownedSoon.time)}</span>
              <span className="flex-1 min-w-0 text-sm text-[#3a3128] leading-snug">
                {unownedSoon.title}
                <span className="block text-xs text-[#6b5d4a] mt-0.5">
                  {noGroupWords(unownedSoon, v, me)}{(() => {
                    // who's elsewhere then, as on Now ("Ken & Andy are at MIHO Museum then")
                    const u = toMin(unownedSoon.time!);
                    const away = plan.all.find((b) => b.forWhom && !isFor(b, me) && b.time && toMin(b.time) <= u && toMin(b.endTime || b.time) > u);
                    return away ? `; ${away.forWhom} ${/&| and /.test(away.forWhom!) ? "are" : "is"} at ${away.title} then` : "";
                  })()}
                </span>
              </span>
            </button>
          </div>
        )}
        {/* Just landed: the leg with no booking that gets you to your first train, as what's next (delight audit: Home
            jumped from the landing to the 6:17 PM train; the HARUKA to Shin-Osaka was nowhere) */}
        {legBefore && (
          <div className="mt-2 rounded-lg bg-[#f6f1e8] px-3 py-2">
            <p className="text-xs text-[#6b5d4a]">Next · {colOf(legBefore.r.cols, /^target/) || "after landing"}</p>
            <button onClick={() => navigate(`/day/${today}#trains`)} className="w-full text-left py-1.5 min-h-[44px] text-sm text-[#3a3128] leading-snug">
              {(() => { const n = colOf(legBefore.r.cols, /^notes$/).match(/^\s*([A-Z][A-Z0-9 -]{2,20}?)\s*=/)?.[1]; return n ? `${n} · ` : ""; })()}{colOf(legBefore.r.cols, /^route$/)}{colOf(legBefore.r.cols, /^mode$/) ? ` · ${colOf(legBefore.r.cols, /^mode$/)}` : ""}
              <span className="block text-xs text-[#6b5d4a] mt-0.5">No booking needed · from {sourceWordsFor(legBefore.s, me)}</span>
            </button>
          </div>
        )}
        {trainIsNext ? (
          <div className="mt-2 rounded-lg bg-[#f6f1e8] px-3 py-2">
            <p className="text-xs text-[#6b5d4a]">{legBefore || unownedSoon ? "After that" : "Next"}</p>
            <button onClick={() => navigate(`/day/${today}#trains`)} className="w-full text-left flex gap-3 py-1.5 min-h-[44px]">
              <span className="w-[4.75rem] shrink-0 text-right text-sm text-[#3a3128] tabular-nums">{twelveHour(colOf(nextTrain!.r.cols, /^depart/))}</span>
              <span className="flex-1 min-w-0 text-sm text-[#3a3128] leading-snug">
                {colOf(nextTrain!.r.cols, /^train$/)} · {colOf(nextTrain!.r.cols, /^route$/)}{colOf(nextTrain!.r.cols, /^arrive/) ? ` · arrives ${twelveHour(colOf(nextTrain!.r.cols, /^arrive/))}` : ""}
                <span className="block text-xs text-[#6b5d4a] mt-0.5 [overflow-wrap:anywhere]">{[colOf(nextTrain!.r.cols, /^car/), `from ${sourceWordsFor(nextTrain!.s, me)}`].filter(Boolean).join(" · ")}</span>
                {/* Her Guide's other time for this train: always said, once, here (never settled silently) */}
                {nextTrain!.s.differs.filter((d) => d.date === today && d.row === nextTrain!.r.row).map((d) => <DifferLine key={`${d.row}-${d.guideSource}`} d={d} />)}
              </span>
            </button>
          </div>
        ) : planBoxed ? (
          <div className="mt-2 rounded-lg bg-[#f6f1e8] px-3 py-2">
            <p className="text-xs text-[#6b5d4a]">{legBefore || unownedSoon ? "After that" : "Next"}</p>
            <button onClick={() => openDay(today)} className="w-full text-left flex gap-3 py-1.5 min-h-[44px]">
              <span className="w-[4.75rem] shrink-0 text-right text-sm text-[#3a3128] tabular-nums">{clock(nextPlan!.time)}</span>
              <span className="flex-1 min-w-0 text-sm text-[#3a3128] leading-snug">
                {nextPlan!.text}
                <span className="block text-xs text-[#6b5d4a] mt-0.5">Added in Wander by {nextPlan!.addedBy === me ? "you" : nextPlan!.addedBy}</span>
              </span>
            </button>
          </div>
        ) : next && !listNext && !(showLeave && next === flight) ? (
          <div className="relative mt-2 rounded-lg bg-[#f6f1e8] px-3 py-2">
            <p className="text-xs text-[#6b5d4a]">{legBefore || unownedSoon ? "After that" : next === underWay ? "Started" : "Next"}</p>
            <ul><ItemLine i={next} me={me} stays={data.stays} date={today} day={dayWithPlan} picks={choices} all={data.items} tz={tz} railSaysIt={railSaysIt(next)} railArrives={railArrives(next)} sources={otherSources} onOpen={() => openDay(today, next.id)} photo={photoOf(next)} photoN={photoNOf(next)} photoSoon={photoSoonOf(next)} next was={wasOf(next)} /></ul>
          </div>
        ) : todays.length === 0 && todayChoices.length === 0 && plan.all.length === 0 && !guidedToday ? (
          <p className="text-sm text-[#6b5d4a] mt-2">{v.Guide} has nothing set for today.</p>
        ) : null}
        {checkouts.length > 0 && !next && !listNext && <ul className="mt-1">{checkouts.map((i) => <ItemLine key={i.id} i={i} me={me} stays={data.stays} date={today} day={dayWithPlan} onOpen={() => openDay(today, i.id)} photo={photoOf(i)} photoN={photoNOf(i)} photoSoon={photoSoonOf(i)} />)}</ul>}
        {/* Still at home on this Japan date: the rest of her day is the others' (round 11: Julie's Home listed
            "Nagoya to Tokyo" and "Maybe: Mashiko" under her flight with no names; the day screen says this) */}
        {rows.length > 0 && (() => {
          const out = homeOnJapanDate(data.items, me, today, tz);
          if (!out) return null;
          const gone = nowMinutesOn(ymd(out.date), out.timeZone!) >= toMin(out.time);
          // (not when a row under it is theirs: a line that names them, or a train of theirs from Ken's rail sheet; Batch 232o)
          const mineToo = rows.some((r) => !!r.train || (!!r.guide && lineNamesMe(r.guide, me)));
          return <p className={`text-xs text-[#6b5d4a] mt-2 ${rowIndent}`}>{mineToo ? "" : "The rest is the others' plan. "}{followingNow() ? (gone ? "They were still at home for this day of the trip." : "They're still at home.") : gone ? "You were still at home for this day of their trip." : "You're still at home."}</p>;
        })()}
        {rows.length > 0 && (
          <ul className="mt-1">
            {shownRows.map((r) => <Fragment key={r.key}>
              {r === gapBefore && (
                <li><button onClick={openHidden} className={`min-h-[44px] ${rowIndent} text-sm text-[#514636] underline underline-offset-2`}>{moreWords}</button></li>
              )}
              {r.guide
              ? <ItemLine key={r.key} i={r.guide} me={me} stays={data.stays} date={today} day={dayWithPlan} picks={choices} all={data.items} tz={tz} railSaysIt={railSaysIt(r.guide)} railArrives={railArrives(r.guide)} sources={otherSources} noGroup={r.noGroup} splitDay={plan.noOwner.size > 0} noTime={noClock} marks onOpen={() => openDay(today, r.guide!.id)} photo={photoOf(r.guide)} photoN={photoNOf(r.guide)} photoSoon={photoSoonOf(r.guide)} was={wasOf(r.guide)} />
              : r.bits ? (
                <li key={r.key}>
                  <button onClick={() => openDay(today)} className="w-full text-left py-2.5 min-h-[44px] text-[13px] text-[#514636] leading-snug">
                    {v.plan ? "In the plan for today" : `In ${v.her} Itinerary for today`}: {r.bits.map((b) => `“${itemTitle(b, data.stays, today)}”`).join(" · ")}
                  </button>
                </li>
              ) : r.train ? (
                <li key={r.key}>
                  <button onClick={() => navigate(`/day/${today}#trains`)} className="w-full text-left flex gap-3 py-2.5 min-h-[44px]">
                    {!noClock && <span className="w-[4.75rem] shrink-0 text-right text-sm text-[#3a3128] tabular-nums">{twelveHour(colOf(r.train.r.cols, /^depart/))}</span>}
                    <span className="flex-1 min-w-0 text-sm text-[#3a3128] leading-snug">
                      {colOf(r.train.r.cols, /^train$/)} · {colOf(r.train.r.cols, /^route$/)}{colOf(r.train.r.cols, /^arrive/) ? ` · arrives ${twelveHour(colOf(r.train.r.cols, /^arrive/))}` : ""}
                      <span className="block text-xs text-[#6b5d4a] mt-0.5 [overflow-wrap:anywhere]">{[colOf(r.train.r.cols, /^car/), `from ${sourceWordsFor(r.train.s, me)}`].filter(Boolean).join(" · ")}</span>
                      {/* (round r1: Home led with the sheet's 1:30 PM while her Guide's day tab has 12:30–1:00) */}
                      {r.train.s.differs.filter((d) => d.date === today && d.row === r.train!.r.row).map((d) => (
                        <span key={d.guideSource} className="block text-xs text-[#8a5a1a] mt-0.5">{v.say(`The sources differ — ${herTab(d.guideSource)} has ${withTwelveHour(d.guideSays)} for this train${(d.agree || []).length ? `; ${herTab(d.agree![0].source)} agrees with the rail sheet` : ""} ›`)}</span>
                      ))}
                    </span>
                  </button>
                </li>
              ) : (
                <li key={r.key} className="flex gap-3 py-2.5">
                  {noClock && <span data-row-mark aria-hidden className="w-6 shrink-0 text-center text-sm leading-snug">{KIND_MARK.plan}</span>}
                  {!noClock && <span className="w-[4.75rem] shrink-0 text-right text-sm text-[#3a3128] tabular-nums">{r.choice!.time ? clock(r.choice!.time) : <span data-row-mark aria-hidden>{KIND_MARK.plan}</span>}</span>}
                  <span className="flex-1 min-w-0 text-sm text-[#3a3128] leading-snug">
                    {r.choice!.text}
                    <span className="block text-xs text-[#6b5d4a] mt-0.5">Added in Wander by {r.choice!.addedBy === me ? "you" : r.choice!.addedBy}</span>
                  </span>
                </li>
              )}</Fragment>)}
          </ul>
        )}
        {rows.length > shownRows.length && !gapBefore && !simple && (
          <button onClick={openHidden} className={`min-h-[44px] ${rowIndent} text-sm text-[#514636] underline underline-offset-2`}>{moreWords}</button>
        )}
        {todayDeadlines.length > 0 && (
          <ul className="mt-1">
            {todayDeadlines.map((i) => {
              const over = deadlineOver(i, tz);
              // (the time left out because the deadline's own words say it — "Until 11:59 PM Japan time" — words Home
              // doesn't show: then those words; verify9/10, Ken's "Last day" said no time while Julie's did)
              const time = deadlineTimeWords(i, tz) || (i.detail || "").match(/^Until [^\n]+/m)?.[0] || null;
              const opensAt = isOpening(i) ? openingAt(i, tz) : null;
              const openNow = !!opensAt && opensAt.getTime() <= Date.now();
              return (
                <li key={i.id}><button type="button" data-today-deadline onClick={() => { const t = rowToOpen(i, data.items); openDay(ymd(t.date), t.id); }} className="w-full text-left flex gap-3 py-1.5 min-h-[44px]">
                  {/* (each opens its own line on its day, as the deadlines under the card do; Dec 3 2026) */}
                  {/* (a free-cancellation window asks nothing — said quietly, as Actions says it; Sweep C / verify 4: a gold
                      "Deadline · Free cancellation ends · Imperial Hotel" read as a to-do) */}
                  <span className={`w-[4.75rem] shrink-0 text-right text-xs pt-0.5 ${isFreeCancel(i) && !over ? "text-[#6b5d4a]" : "text-[#8a5a1a]"}`}>{over ? (startsSomething(i) ? "Started" : "Ended") : isOpening(i) ? (openNow ? "Open" : "Not open") : isFreeCancel(i) ? "Last day" : "Deadline"}</span>
                  <span className={`flex-1 min-w-0 text-sm leading-snug ${over ? "text-[#6b5d4a]" : "text-[#3a3128]"}`}>
                    {i.title}
                    <span className="block text-xs text-[#6b5d4a] mt-0.5 no-underline">
                      {/* Whose booking, when no one's name is on it (round 10: Andy, just landed, was told "Today is the
                          last day" to reconfirm Larisa's dinner) */}
                      {/* (charges that have started: whose name it's booked under, never anyone's "to do" — re-audit 2) */}
                      {[over && startsSomething(i) ? bookedWords(i, me) : whose(i, me) || bookedWords(i, me), over ? (startsSomething(i) ? "These charges apply now. Nothing to do. It stays booked" : `Ended ${time || "today"}`) : openNow ? "" : i.windowStart ? [deadlineWhen(i, today), time].filter(Boolean).join(", ") : time].filter(Boolean).join(" · ")}
                      {over && /reconfirm|confirm|call|book|pay|send|submit|register/i.test(i.title) && `. ${cantTell}`}
                      {!over && isFreeCancel(i) && <span className="block">{FREE_CANCEL_WORDS}</span>}
                    </span>
                  </span>
                </button></li>
              );
            })}
          </ul>
        )}
        {/* (Batch 229, behind the start-simple switch: a night of this person's own with no hotel of theirs in the plan
            says so, as the day page does. The first judge's new person read nothing about where she slept) */}
        {START_SIMPLE && v.plan && night && night.stays.length === 0 && night.away.length === 0 && !homeToday ? (
          <p className="text-sm text-[#3a3128] mt-2" data-own-no-hotel><span className="text-[#6b5d4a]">Tonight · </span>{HOME_NO_HOTEL}</p>
        ) : night && (night.stays.length > 0 || night.away.length > 0) && (
          night.away.length === 0 && night.stays.length === 1 ? (
            // One place tonight: tap it for Maps (found by name — a district address pinned the wrong spot)
            <a href={mapsLink(stayMapsQuery(night.stays[0].stay, cityOn(today), countryOfCity(data.trip.cities, night.stays[0].stay.cityId)))} className="flex items-center min-h-[44px] text-sm text-[#3a3128] mt-1">
              <span><span className="text-[#6b5d4a]">Tonight · </span>{night.stays[0].stay.name}{night.stays[0].stay.tentative && <TentativeTag />} <span className="text-[#514636] underline underline-offset-2 whitespace-nowrap">Maps ↗</span></span>
            </a>
          ) : (
            <p className="text-sm text-[#3a3128] mt-2">
              <span className="text-[#6b5d4a]">Tonight · </span>
              {night.away.length > 0
                ? night.away[0].text
                : <>
                    {night.stays.map((s) => `${s.stay.name}${s.stay.tentative ? " (tentative)" : ""}`).join(" or ")}
                    {night.stays.length > 1 && <span className="text-[#8a5a1a]"> (the {v.plan ? "plan" : "Guide"} lists both)</span>}
                  </>}
            </p>
          )
        )}
        <button onClick={() => (plan.all.length > 0 ? navigate(`/day/${today}#plan`) : openDay(today))} className="inline-flex items-center min-h-[44px] text-sm text-[#514636] underline underline-offset-2">{plan.all.length > 0 ? `See ${v.plan ? "the" : v.owners} full plan for today ›` : "See all of today ›"}</button>
      </div>

      {/* (Batch 224, behind the start-simple switch: from 5:00 PM on the trip's clock only) */}
      {tomorrow <= last && (!simple || tomorrowShows(tripNow)) && (
        <button onClick={() => openDay(tomorrow)} className="w-full text-left pt-3 border-t border-[#efe9df] min-h-[44px] flex items-baseline gap-1">
          {/* (the label keeps its own column; the words wrap under their own first word: Batch 232r PART TWO, reader-18 on Dec 25) */}
          <span className="shrink-0 text-xs uppercase tracking-wide text-[#6b5d4a]">Tomorrow ·</span>
          <span className="flex-1 min-w-0 text-sm">
          <span className="text-sm text-[#3a3128]">
            {tomorrowFlight
              // The night before a flight: the flight itself, and when to leave (Wander's estimate)
              ? `${clock(tomorrowFlight.time)}${zoneTag(tomorrowFlight)} · ${briefFlight(tomorrowFlight.title)}${tomorrowLeave}`
              : trainLeadsTomorrow
              ? `${twelveHour(colOf(tomorrowTrains[0].r.cols, /^depart/))} · ${colOf(tomorrowTrains[0].r.cols, /^train$/)} · ${colOf(tomorrowTrains[0].r.cols, /^route$/)}`
              : planLeadsTomorrow
              ? `${timeLabel(tomorrowPlanFirst!, on(tomorrow))} · ${tomorrowPlanFirst!.title}`
              : tomorrowLead
              // Tomorrow's first appointment (8:30 meet Backroads), not the check-out listed ahead of it
              // (two places booked for one time: say so, never name one — round 9: "8:00 PM · Cafe Ensou")
              ? `${tomorrowLead.time ? timeLabel(tomorrowLead, on(tomorrow)) + (() => { const w = clockWordsBeside(timeLabel(tomorrowLead, on(tomorrow)), tomorrowLead, tz, isPlanTrip(tripId)); return w ? ` ${w}` : ""; })() + " · " : ""}${/tab lists \d+ places for this date and time/.test(tomorrowLead.detail || "") ? `${v.herGuide} lists two places` : itemTitle(tomorrowLead, data.stays, tomorrow)}`
              : (() => {
                  // No line in the Guide for tomorrow: say where you'll be, plainly
                  const d = data.days.find((x) => ymd(x.date) === tomorrow);
                  const where = cityRowFor(data, me, tomorrow)?.name || d?.city?.name;
                  return [where, d?.dayType === "guided" ? "with Backroads" : null].filter(Boolean).join(", ") || `Nothing set in the ${v.plan ? "plan" : "Guide"} yet`;
                })()}
          </span>
          {/* (one thing her two tabs both name, at one time, counts once — round 13: "Une Immersion and 1 more" was the
              same dinner from her other tab) */}
          {(() => {
            const n = tomorrowItems.filter((x, k) => !tomorrowItems.slice(0, k).some((y) => !!y.time && y.time === x.time && sameThing(x.title, y.title))).length;
            // (her plan's other timed stops and your trains count too — journeys check, Oct 10: "Tsukiji Outer Market and
            // 2 more" for a day of six stops; a stop her Itinerary also lists counts once)
            const planStops = planOn(tomorrow).timed.filter((b) => (isFor(b, me) || !b.forWhom) && !tomorrowItems.some((g) => saidAgain(b, g))).length;
            // (a flight, a train or her first plan line leads instead of an Itinerary line: none of the others is said yet)
            const more = n + planStops + tomorrowTrains.length - 1;
            return more > 0 ? <span className="text-xs text-[#6b5d4a]"> and {more} more</span> : null;
          })()}
          </span>
        </button>
      )}

      <DeadlineList list={deadlinesAhead(tomorrow, 3).filter((i) => !deadlineOnDate(i, today) && !deadlineOver(i, tz))} title="Deadlines in the next few days" />
      <DeadlineList list={deadlinesAhead(tomorrow, 3).filter((i) => !deadlineOnDate(i, today) && deadlineOver(i, tz) && !startsSomething(i))} title="Just passed" />
      <DeadlineList list={deadlinesAhead(tomorrow, 3).filter((i) => !deadlineOnDate(i, today) && deadlineOver(i, tz) && startsSomething(i))} title="Now in effect" />
      {placedFresh}
    </section>
  );
}

export { minutesToClock };
