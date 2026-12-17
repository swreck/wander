import { useEffect, useState, type ReactNode } from "react";
import { api } from "../lib/api";
import { savedCopy, type TripNote } from "../lib/tripNotes";

/**
 * The trip notes written about this day, under the day's list (Nov 30 2026). Words whole, as the Notes page keeps them;
 * a day with no notes shows nothing at all. Loads the same list the Notes page does (my notes and the shared ones, never
 * another person's private note) and falls back to the copy this phone keeps when there's no signal.
 */
export default function DayNotes({ tripId, date, me, bare = false }: { tripId: string | null | undefined; date: string; me: string | null; bare?: boolean }) {
  const [notes, setNotes] = useState<TripNote[]>([]);
  useEffect(() => {
    if (!tripId) return;
    let live = true;
    api.get<TripNote[]>(`/trip-notes/trip/${tripId}`)
      .then((list) => { if (live) setNotes(list); })
      .catch(() => { if (live) setNotes(savedCopy(tripId)?.notes || []); });
    return () => { live = false; };
  }, [tripId, me]);
  const here = notes.filter((n) => n.dayDate === date).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (!here.length) return null;
  // (`bare`: the list alone, inside "Notes and photos from the day", Dec 17 2026)
  const list: ReactNode = (
    <ul className={bare ? "space-y-2 mt-3" : "space-y-2"} data-day-notes>
      {here.map((n) => (
        <li key={n.id} className="bg-white rounded-xl border border-[#e0d8cc] p-3">
          <p className="text-[15px] text-[#3a3128] whitespace-pre-wrap [overflow-wrap:anywhere]">{n.tidied || n.text}</p>
          <p className="text-xs text-[#514636] mt-1">
            {!n.mine && <span className="text-[#3a3128] font-medium">{n.authorName} · </span>}
            {n.visibility === "trip" ? (n.mine ? "Shared with the trip" : "shared with the trip") : "Just you"}
            {n.source === "voice" ? " · spoken" : n.source === "evening" ? " · Scout's evening question" : n.source === "scout" ? " · told to Scout" : n.source === "scout-answer" ? " · kept from Scout" : ""}
            {n.editedAt ? " · changed" : ""}
          </p>
        </li>
      ))}
    </ul>
  );
  if (bare) return list;
  return (
    <section className="mt-6">
      <h2 className="text-xs uppercase tracking-wide text-[#6b5d4a] mb-2">Notes for this day</h2>
      {list}
    </section>
  );
}
