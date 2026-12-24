/**
 * The trip's photos beyond a single day (Batch 221, Dec 2026): every photo this person may see, the line that tells Ken
 * and Larisa who sees what they share from home, and Home's Photos row (a traveler's, in Home's list; a follower's,
 * under "You're following … from home."). Ken (Dec 19 2026): "the dramatic improvement in the usability, feasibility,
 * visibility of the photos function. It's not intended to be a full album, but it is intended to allow sharing."
 * Rules in lib/photosPage (pure, tested); the page is pages/PhotosPage.
 */
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth, viewerOf } from "../contexts/AuthContext";
import { photosOf, savedPhotos, useShowable, PHOTOS_CHANGED, type TripPhoto } from "../lib/tripPhotos";
import { newestFirst, dayHeading, seenFromHome } from "../lib/photosPage";
import { savedGuideData, guideData, type TripGuideData } from "../lib/guideData";
import { cityRowFor } from "../lib/cityFor";

export const lastTripId = (): string | null => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };

/** Every photo this person may see on the trip, the phone's copy first. `answered`: the server has said, this visit */
export function useTripPhotos(tripId: string | null | undefined): { photos: TripPhoto[]; answered: boolean; listed: number } {
  const [listed, setListed] = useState<TripPhoto[]>(() => (tripId ? savedPhotos(tripId, null) || [] : []));
  const [answered, setAnswered] = useState(false);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    setListed(savedPhotos(tripId, null) || []);
    const get = () => photosOf(tripId, null).then((r) => { if (live && r) { setListed(r.photos); setAnswered(true); } });
    get();
    window.addEventListener(PHOTOS_CHANGED, get);
    return () => { live = false; window.removeEventListener(PHOTOS_CHANGED, get); };
  }, [tripId]);
  return { photos: useShowable(listed), answered, listed: listed.length };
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
