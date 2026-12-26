/**
 * Adding photos to a day (Oct 15 2026; moved here whole from DayPhotos in Batch 252, so the Photos page's "Add" on a day
 * with no photos keeps them by the very same path as a day's page: one version of the words and the steps).
 * The phone's picker hands the files; each is kept on the day its own clock says it was taken when that is on the trip,
 * else on `date` (lib/tripPhotos keepPhotos). While they go: "Adding 2 of 4". After: what happened, in a line that names
 * where the others went ("3 added, shared with the trip (some on Oct 14, when they were taken)"), with one tap to change
 * who sees what was just added. A line that says something went wrong stays until the next try; the others go after
 * about six seconds.
 */
import { useEffect, useState } from "react";
import { keepPhotos, photosOf, sharePhoto, type TripPhoto } from "../lib/tripPhotos";

export function useAddPhotos() {
  // (`date`: the day they were asked for, so a page of many days shows the count and the line on that day only)
  const [adding, setAdding] = useState<{ date: string; done: number; total: number } | null>(null);
  const [note, setNote] = useState<{ date: string; words: string } | null>(null);
  // (a message that says something went wrong: its own colour, and it stays until the next try)
  const [bad, setBad] = useState(false);
  // (right after adding: one tap changes who sees what was just added — from Today's top the box below isn't in view)
  const [flip, setFlip] = useState<{ ids: string[]; to: boolean } | null>(null);
  const [flipping, setFlipping] = useState(false);
  // (the line stays while it carries a choice)
  useEffect(() => { if (!note || flip || bad) return; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t); }, [note, flip, bad]);

  /** `had`: the ids already on that day, so the new ones are known. `onStart`: once the count shows. `onFresh`: the day's
   *  list as Wander has it after, before the line is said, so the line and the photos arrive together. */
  const pick = async (o: { tripId: string; files: FileList | File[] | null; date: string; share: boolean; trip: { first: string; last: string };
    had: Set<string>; onStart?: () => void; onFresh?: (photos: TripPhoto[]) => void }) => {
    const list = Array.from(o.files || []).filter((f) => f.type.startsWith("image/") || !f.type).slice(0, 30);
    if (!list.length) return;
    const { date, share } = o;
    setNote(null);
    setBad(false);
    setFlip(null);
    setAdding({ date, done: 0, total: list.length });
    o.onStart?.();
    const r = await keepPhotos(o.tripId, list, date, share, o.trip, (done, total) => setAdding({ date, done, total }));
    // (the new ones in the strip before "added" is said — the note and the photos arrive together)
    const fresh = await photosOf(o.tripId, date);
    if (fresh) o.onFresh?.(fresh.photos);
    setAdding(null);
    setBad(!!r.error);
    const elsewhere = r.days.filter((d) => d !== date);
    // (where the others went, by name: "3 added, shared with the trip (some on Oct 14, when they were taken)")
    const named = elsewhere.slice().sort().map((d) => new Date(`${d}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" }));
    const days = named.length <= 2 ? named.join(" and ") : `${named.slice(0, -1).join(", ")} and ${named[named.length - 1]}`;
    const away = r.elsewhereCount;
    setNote({ date, words: r.error ? r.error : `${r.kept === 1 ? "Added" : `${r.kept} added`}${share ? ", shared with the trip" : ", just for you"}${away ? ` (${away === r.kept ? "" : away === 1 ? "one " : "some "}on ${days}, when ${away === 1 ? "it was" : "they were"} taken)` : ""}.` });
    // (only when every one of them is here to change: a photo filed under the day it was taken isn't in this list)
    const mineNew = (fresh?.photos || []).filter((p) => p.mine && !o.had.has(p.id) && p.shared === share).map((p) => p.id);
    if (!r.error && r.kept > 0 && mineNew.length === r.kept) setFlip({ ids: mineNew, to: !share });
  };
  const changeWho = async () => {
    if (!flip) return;
    setFlipping(true);
    const done = await Promise.all(flip.ids.map((id) => sharePhoto(id, flip.to)));
    setFlipping(false);
    setFlip(null);
    setBad(!done.every(Boolean));
    setNote((n) => ({ date: n?.date || "", words: done.every(Boolean) ? (flip.to ? "Shared with the trip." : "Kept just for you.") : "That didn't go through. The signal may be weak. Open a photo to change who sees it." }));
  };
  /** The words on the button that changes who sees what was just added */
  const flipWords = flip ? (flipping ? (flip.to ? "Sharing…" : "Keeping…") : flip.to ? `Share ${flip.ids.length === 1 ? "it" : "them"} with the trip` : `Keep ${flip.ids.length === 1 ? "it" : "them"} just for me`) : null;
  return { adding, note, bad, flip, flipping, flipWords, pick, changeWho };
}

/** "Adding 2 of 4", while photos are on their way */
export const addingWords = (a: { done: number; total: number }) => `Adding ${Math.min(a.done + 1, a.total)} of ${a.total}`;
