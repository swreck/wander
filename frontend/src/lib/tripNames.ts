/**
 * The trip's people, as this phone last heard them from People (Batch 266): asked once every few minutes, kept on the
 * phone for a cold start and for no signal; after a failed ask, asked again a minute later. Empty until the first answer, and until then no word is changed. Used to
 * spell a name heard by a microphone the trip's way (lib/spellNames.ts).
 */
import { api } from "./api";
import { spellNames, namesFrom, type PeopleAnswer } from "./spellNames";

const KEPT = (tripId: string) => `wander:trip-names:${tripId}`;
const asked = new Map<string, number>();
const known = new Map<string, string[]>();
const currentTrip = (): string | null => { try { return localStorage.getItem("wander:last-trip-id"); } catch { return null; } };

/** The names known now for a trip (the one last open, unless given); asks the server again when the answer is old */
export function tripNames(tripId?: string | null): string[] {
  const id = tripId || currentTrip();
  if (!id) return [];
  if (!known.has(id)) {
    try {
      const kept = JSON.parse(localStorage.getItem(KEPT(id)) || "[]");
      known.set(id, Array.isArray(kept) ? kept.filter((n) => typeof n === "string") : []);
    } catch { known.set(id, []); }
  }
  if (Date.now() - (asked.get(id) || 0) > 5 * 60_000) {
    asked.set(id, Date.now());
    api.get<PeopleAnswer>(`/people/${id}`)
      .then((r) => {
        const names = namesFrom(r);
        if (!names.length) return;
        known.set(id, names);
        try { localStorage.setItem(KEPT(id), JSON.stringify(names)); } catch { /* a full or private phone: known for this visit */ }
      })
      // (no answer: asked again in a minute, never at every word a microphone hears)
      .catch(() => { asked.set(id, Date.now() - 4 * 60_000); });
  }
  return known.get(id) || [];
}

/** Words heard or written on this phone, with the trip's people spelled the trip's way */
export const spelledForTrip = (text: string, tripId?: string | null): string => spellNames(text, tripNames(tripId));
