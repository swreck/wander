/**
 * Batch 225, behind the start-simple switch (lib/startSimple; trip-data/december-plan/start-simple-plan.md): "Notes and
 * photos from the day" is drawn only when the day has a note or a photo this person may see. On a day with none, the two
 * links under the summary, "✎ Add a note" and "+ Add photos", are the way in, and the empty dashed box and its "Share the
 * photos I add" tick are not drawn (DayPhotos draws only its hidden picker, so "+ Add photos" still opens the phone's
 * photos; the section is drawn the moment they are on their way).
 *
 * Both pieces read the same counts: the day's notes from the same list the Notes page loads, and the day's photos this
 * person may see. Their requests are the ones DayNotes and DayPhotos already make (lib/api shares a GET asked twice), and
 * the phone's copies answer first.
 */
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { savedCopy, type TripNote } from "../lib/tripNotes";
import { photosOf, savedPhotos, useShowable, PHOTOS_CHANGED, type TripPhoto } from "../lib/tripPhotos";
import { loadSamples, sampleFor, type Sample } from "../lib/samples";
import { DayHasNotes, notesSectionShows, addLinksShow } from "../lib/daySimple";
import DayPhotos, { ADD_DAY_PHOTOS } from "./DayPhotos";
import DayNotes from "./DayNotes";

const notesOn = (list: TripNote[] | undefined, date: string) => (list || []).filter((n) => n.dayDate === date).length;

/** What the day holds for this person: its notes, its photos they may see, and Ken's sample (a preview only) */
function useDayHolds(tripId: string | null | undefined, date: string, me: string | null, showSamples: boolean) {
  const [notes, setNotes] = useState(() => (tripId ? notesOn(savedCopy(tripId)?.notes, date) : 0));
  const [listed, setListed] = useState<TripPhoto[]>(() => (tripId ? savedPhotos(tripId, date) || [] : []));
  const photos = useShowable(listed);
  const [samples, setSamples] = useState<Sample[]>([]);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    const get = () => {
      api.get<TripNote[]>(`/trip-notes/trip/${tripId}`).then((list) => { if (live) setNotes(notesOn(list, date)); }).catch(() => { /* the phone's copy stands */ });
      photosOf(tripId, date).then((r) => { if (live && r) setListed(r.photos); });
    };
    get();
    // (a photo added, shared, taken back or deleted, and any change on the trip: tripPhotos sends PHOTOS_CHANGED for each)
    window.addEventListener(PHOTOS_CHANGED, get);
    return () => { live = false; window.removeEventListener(PHOTOS_CHANGED, get); };
  }, [tripId, date, me]);
  useEffect(() => {
    if (!tripId || !showSamples) { setSamples([]); return; }
    let live = true;
    loadSamples(tripId).then((s) => { if (live) setSamples(s); });
    return () => { live = false; };
  }, [tripId, showSamples]);
  return { notes, photos: photos.length, sample: !!sampleFor("trip_photo", date, samples) };
}

/** "✎ Add a note" and "+ Add photos" under the summary: today as before, and on a day that has come whose section is not
 *  drawn (lib/daySimple addLinksShow). The same markup as the page drew before. */
export function DayAddLinks({ tripId, date, today, now, fromHome, me, canPhotos, onNote }: {
  tripId: string | null; date: string; today: string; now: boolean; fromHome: boolean; me: string | null; canPhotos: boolean; onNote: () => void;
}) {
  const holds = useDayHolds(tripId, date, me, !now);
  if (!addLinksShow({ date, today, now, fromHome, sectionShows: notesSectionShows({ ...holds, adding: false }) })) return null;
  return (
    <div data-today-add className="-mt-2 mb-2 flex flex-wrap items-center gap-x-6">
      <button type="button" onClick={onNote}
        className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">
        ✎ Add a note
      </button>
      {canPhotos && (
        <button type="button" onClick={() => window.dispatchEvent(new CustomEvent(ADD_DAY_PHOTOS, { detail: date }))}
          className="min-h-[44px] text-sm text-[#514636] underline underline-offset-2">
          + Add photos
        </button>
      )}
    </div>
  );
}

/** "Notes and photos from the day" on a day that has come: drawn when the day has a note or a photo this person may see */
export default function DayNotesPhotos({ tripId, date, me, trip, onNote }: {
  tripId: string; date: string; me: string | null; trip: { first: string; last: string }; onNote: () => void;
}) {
  const holds = useDayHolds(tripId, date, me, true);
  return (
    <DayHasNotes.Provider value={holds.notes > 0}>
      <DayPhotos tripId={tripId} date={date} canAdd trip={trip} showSamples heading="Notes and photos from the day">
        <DayNotes bare tripId={tripId} date={date} me={me} />
        <button type="button" onClick={onNote} className="mt-1 min-h-[44px] text-sm text-[#514636] underline underline-offset-2">
          + Add a note for this day
        </button>
      </DayPhotos>
    </DayHasNotes.Provider>
  );
}
