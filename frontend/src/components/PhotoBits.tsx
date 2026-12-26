/**
 * The trip's photos beyond a single day (Batch 221, Dec 2026): every photo this person may see, the line that tells Ken
 * and Larisa who sees what they share from home, and Home's Photos row (a traveler's, in Home's list; a follower's,
 * under "You're following … from home."). Ken (Dec 19 2026): "the dramatic improvement in the usability, feasibility,
 * visibility of the photos function. It's not intended to be a full album, but it is intended to allow sharing."
 * Rules in lib/photosPage (pure, tested); the page is pages/PhotosPage.
 */
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { photosOf, savedPhotos, savedSeen, useShowable, PHOTOS_CHANGED, type TripPhoto } from "../lib/tripPhotos";
import { newestFirst, dayHeading, seenFromHome, daysSoFar } from "../lib/photosPage";
import { myFirstDay, ymd } from "../lib/guideDisplay";
import { myDays } from "../lib/planScreens";
import { homeRow, eveningCount, eveningDue, homeEveningWords, followerCard, PLAIN_LINE, EVENING_KEY } from "../lib/photoNews";
import { savedGuideData, guideData, PLAN_ARRIVED, type TripGuideData } from "../lib/guideData";
import { cityRowFor } from "../lib/cityFor";
import { tripToday } from "../lib/tripNotes";
import { zoneOfDay } from "../lib/dayZone";

export const lastTripId = (): string | null => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };

/** Every photo this person may see on the trip, the phone's copy first. `answered`: the server has said, this visit */
export function useTripPhotos(tripId: string | null | undefined): { photos: TripPhoto[]; answered: boolean; listed: number; shareDefault: boolean } {
  const [listed, setListed] = useState<TripPhoto[]>(() => (tripId ? savedPhotos(tripId, null) || [] : []));
  const [answered, setAnswered] = useState(false);
  // (Batch 252: whether the photos this person adds next are shared, where they left it last time, as a day's box starts)
  const [shareDefault, setShareDefault] = useState(false);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    setListed(savedPhotos(tripId, null) || []);
    const get = () => photosOf(tripId, null).then((r) => { if (live && r) { setListed(r.photos); setShareDefault(!!r.shareDefault); setAnswered(true); } });
    get();
    window.addEventListener(PHOTOS_CHANGED, get);
    return () => { live = false; window.removeEventListener(PHOTOS_CHANGED, get); };
  }, [tripId]);
  return { photos: useShowable(listed), answered, listed: listed.length, shareDefault };
}

/** Batch 252: the days of the trip so far for this person (lib/photosPage daysSoFar), oldest first, and the trip's first
 *  and last days. Their own first day is the day page's own reading (lib/guideDisplay myFirstDay, lib/planScreens
 *  myDays) of the plan this phone holds; today is the trip's clock. None for someone following from home. */
export function useDaysSoFar(tripId: string | null | undefined, following: boolean): { days: string[]; trip: { first: string; last: string } | null } {
  const { user } = useAuth();
  const me = viewerOf(user) || null;
  const [data, setData] = useState<TripGuideData | null>(() => (tripId ? savedGuideData(tripId) : null));
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    setData(savedGuideData(tripId));
    guideData(tripId).then((d) => { if (live) setData(d); }).catch(() => { /* the phone's copy stands */ });
    const again = () => { const d = savedGuideData(tripId); if (live && d) setData(d); };
    window.addEventListener(PLAN_ARRIVED, again);
    return () => { live = false; window.removeEventListener(PLAN_ARRIVED, again); };
  }, [tripId]);
  const { today } = useTripClock(tripId);
  return useMemo(() => {
    const first = ymd(data?.trip.startDate), last = ymd(data?.trip.endDate);
    if (!data || !first || !last) return { days: [], trip: null };
    const lineFirst = myFirstDay(data.items || [], me, first, data.trip.timeZone || "Asia/Tokyo").myTripStart;
    const own = myDays(data.status?.mine, first, last, lineFirst);
    return { days: daysSoFar({ tripFirst: first, tripLast: last, myFirst: own.first, today, following }), trip: { first, last } };
  }, [data, me, today, following]);
}

/** A day's city for this person (the person they follow, for someone at home), as the day page names it */
export function useCityOfDay(tripId: string | null | undefined): (date: string) => string | null {
  const { user } = useAuth();
  const me = viewerOf(user) || null;
  // (the phone's copy of the plan, read once, then the plan as it comes: the same reading the day page makes)
  const [data, setData] = useState<TripGuideData | null>(() => (tripId ? savedGuideData(tripId) : null));
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    setData(savedGuideData(tripId));
    guideData(tripId).then((d) => { if (live) setData(d); }).catch(() => { /* the phone's copy stands */ });
    return () => { live = false; };
  }, [tripId]);
  return (date: string) => cityRowFor(data, me, date)?.name ?? null;
}

// (People's answer, asked once a few minutes: who follows the trip from home. Only Ken and Larisa are ever given those
// names, by the server: routes/people.ts lists followers to whoever plans the trip and to no one else)
const askedPeople = new Map<string, { at: number; names: Promise<string[]> }>();
/** "Andy and Julie see what you share, from home.": to someone who plans the trip, while someone follows it from home.
 *  null for everyone else (Ken's ruling 3, Dec 18 2026: the others are never told who follows). */
export function useSeenFromHome(tripId?: string | null): string | null {
  const { user } = useAuth();
  const id = tripId || lastTripId();
  const planner = user?.role === "planner" && !user?.follows;
  const [names, setNames] = useState<string[]>([]);
  useEffect(() => {
    if (!planner || !id) { setNames([]); return; }
    let live = true;
    const had = askedPeople.get(id);
    if (!had || Date.now() - had.at > 5 * 60_000) {
      askedPeople.set(id, { at: Date.now(), names: api.get<{ people?: { name: string; label?: string; following?: boolean; isMe?: boolean }[] }>(`/people/${id}`)
        // (a follower who has opened their link: People's label is exactly "Following from home"; a link not opened yet
        // says so after it, and they see nothing yet)
        .then((r) => (r.people || []).filter((p) => p.following && p.label === "Following from home" && !p.isMe).map((p) => p.name))
        .catch(() => { askedPeople.delete(id); return [] as string[]; }) });
    }
    askedPeople.get(id)!.names.then((n) => { if (live) setNames(n); });
    return () => { live = false; };
  }, [planner, id]);
  return seenFromHome(names);
}

/** Home's Photos row: the four newest photos this person may see; null (no row) while there are none */
export function useHomePhotos(tripId: string | null | undefined): { thumbs: TripPhoto[]; line: string } | null {
  const { photos } = useTripPhotos(tripId);
  const cityOf = useCityOfDay(tripId);
  const four = newestFirst(photos, 4);
  if (!four.length) return null;
  return { thumbs: four, line: dayHeading(four[0].dayDate, cityOf(four[0].dayDate)) };
}

const dayBefore = (ymd: string) => new Date(Date.parse(`${ymd}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
/** The trip's today, yesterday and hour, in the time where the trip is today (Batch 222: the evening line from 8 PM, and
 *  the follower's "Yesterday in …", whose phone is on home time). Asked again each minute and when the plan arrives. */
export function useTripClock(tripId: string | null | undefined): { today: string; yesterday: string; hour: number } {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 60_000);
    const again = () => setTick((n) => n + 1);
    window.addEventListener(PLAN_ARRIVED, again);
    return () => { clearInterval(t); window.removeEventListener(PLAN_ARRIVED, again); };
  }, []);
  return useMemo(() => {
    const g = tripId ? savedGuideData(tripId) : null;
    const tripZone = g?.trip.timeZone || "Asia/Tokyo";
    const zone = zoneOfDay(g?.days, tripToday(tripZone), tripZone);
    const today = tripToday(zone);
    const hour = Number(new Intl.DateTimeFormat("en-US", { timeZone: zone, hour: "2-digit", hourCycle: "h23" }).format(new Date()));
    return { today, yesterday: dayBefore(today), hour: hour % 24 };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripId, tick]);
}

/** Has this person answered the evening line for this date ("Not tonight", or shared from it)? Kept on this phone. */
export function eveningAnswered(date: string): boolean { try { return !!localStorage.getItem(EVENING_KEY(date)); } catch { return false; } }
export function answerEvening(date: string, how: "not-tonight" | "shared"): void {
  try { localStorage.setItem(EVENING_KEY(date), how); } catch { /* private mode: the line asks again on the next open */ }
  window.dispatchEvent(new Event(EVENING_CHANGED));
}
export const EVENING_CHANGED = "wander:photos-evening-changed";

/**
 * Home's Photos row for someone on the trip (Batch 222), the first form that is true (lib/photoNews homeRow): new photos
 * from others since they last opened Photos (four of them, strong; opens Photos at that day); something new on their own
 * photos (opens that photo); otherwise "Photos" with its plain line, or from 8 PM the evening line while today's photos
 * are just theirs (opens Photos with those chosen). null while there is no photo they may see.
 */
export function useHomePhotoRow(tripId: string | null | undefined): { title: string; sub: string; strong: boolean; thumbs?: TripPhoto[]; onOpen: () => void } | null {
  const navigate = useNavigate();
  const { photos } = useTripPhotos(tripId);
  const cityOf = useCityOfDay(tripId);
  const clock = useTripClock(tripId);
  const [, redraw] = useState(0);
  useEffect(() => { const r = () => redraw((n) => n + 1); window.addEventListener(EVENING_CHANGED, r); return () => window.removeEventListener(EVENING_CHANGED, r); }, []);
  const row = homeRow(photos, savedSeen());
  if (!row) return null;
  if (row.form === "new") return { title: row.title, sub: dayHeading(row.day, cityOf(row.day)), strong: true, thumbs: row.thumbs as TripPhoto[], onOpen: () => navigate(`/photos?day=${row.day}`) };
  if (row.form === "news") return { title: row.title, sub: row.line, strong: true, onOpen: () => navigate(`/photos?open=${row.open}&news=1`) };
  const ev = eveningCount(photos, clock.today);
  if (eveningDue(clock.hour, ev.n, eveningAnswered(clock.today))) return { title: "Photos", sub: homeEveningWords(ev.n), strong: true, onOpen: () => navigate(`/photos?day=${clock.today}&choose=evening`) };
  return { title: "Photos", sub: PLAIN_LINE, strong: false, onOpen: () => navigate("/photos") };
}

/** The four, small and square, under a row's words */
export function PhotoThumbs({ photos, size = 52 }: { photos: TripPhoto[]; size?: number }) {
  return (
    <span className="flex gap-1.5 mt-2" aria-hidden>
      {photos.map((p) => (
        <img key={p.id} src={p.thumbUrl} alt="" loading="lazy" className="rounded-md object-cover bg-[#efe8dc]" style={{ width: size, height: size }}
          onError={(e) => { e.currentTarget.style.display = "none"; }} />
      ))}
    </span>
  );
}

/** Someone following from home: "Photos from Ken and Larisa", under the line that says whom they follow. Absent with
 *  no such photo yet. The whole card opens the Photos page. */
export function FollowerPhotosRow({ tripId, names }: { tripId: string; names: string }) {
  const navigate = useNavigate();
  const row = useHomePhotos(tripId);
  // (Batch 222, the follower's morning: Andy's coffee in California, the trip's yesterday in pictures. In this row's
  // place whenever the trip's today or yesterday has photos from the people he follows)
  const { photos } = useTripPhotos(tripId);
  const cityOf = useCityOfDay(tripId);
  const clock = useTripClock(tripId);
  const card = followerCard(photos, clock.today, clock.yesterday);
  if (card) {
    const city = cityOf(card.date);
    const cols = card.photos.length + 1;
    return (
      <button type="button" onClick={() => navigate(`/photos?day=${card.date}`)} data-home-photos="follower-day"
        className="w-full text-left rounded-xl bg-white border border-[#e0d8cc] px-3.5 pt-3 pb-3.5 mb-3 block">
        <span className="flex items-start gap-3">
          <span className="flex-1 min-w-0">
            <span className="block text-[17px] text-[#3a3128]">{city ? `${card.when} in ${city}` : `Photos from ${card.when.toLowerCase()}`}</span>
            <span className="block text-xs text-[#6b5d4a] mt-0.5">{dayHeading(card.date)}</span>
          </span>
          <span className="text-[#a89880] shrink-0 mt-0.5" aria-hidden>›</span>
        </span>
        {/* (the first photo twice as wide as the rest, as a day's album opens) */}
        <span className="grid grid-rows-1 gap-1.5 mt-2.5" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, aspectRatio: `${cols} / 1` }} aria-hidden>
          {card.photos.map((p, i) => (
            <img key={p.id} src={p.thumbUrl} alt="" loading="lazy" className={`w-full h-full rounded-lg object-cover bg-[#efe8dc] ${i === 0 ? "col-span-2" : ""}`}
              onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
          ))}
        </span>
      </button>
    );
  }
  if (!row) return null;
  return (
    <button type="button" onClick={() => navigate("/photos")} data-home-photos="follower"
      className="w-full text-left rounded-xl bg-white border border-[#e0d8cc] px-3.5 pt-3 pb-3 mb-3 flex items-start gap-3">
      <span className="flex-1 min-w-0">
        <span className="block text-[15px] text-[#3a3128]">Photos from {names}</span>
        <span className="block text-xs text-[#6b5d4a] mt-0.5">{row.line}</span>
        <PhotoThumbs photos={row.thumbs} size={64} />
      </span>
      <span className="text-[#a89880] shrink-0 mt-0.5" aria-hidden>›</span>
    </button>
  );
}
