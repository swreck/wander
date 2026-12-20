/**
 * "+ Add someone" with the name of a person already on the trip (Batch 232l, the lead's item 6, from the first-minute
 * walk: a planner typing the name of someone on the trip who had never opened Wander was asked "Is this for <name>'s
 * new phone?", a question about a phone that person never had). Pure and tested.
 */

/** A row of People on this trip, as the page has it */
export interface PersonRow { travelerId: string; name: string; status: "face-id" | "link" | "not-yet"; isMe: boolean; following?: boolean; label?: string }

/** The person on this trip's list the typed name means when that person has never opened Wander: their own invite is the
 *  answer (the one their row gives under "Show their invite"). Null for anyone who has signed in before (the new-phone
 *  question is theirs), for the person adding, for someone following from home, for an account that isn't a traveler,
 *  and when no one, or more than one, has that name. The name is matched whole, with case and spaces ignored. */
export function neverOpenedNamed<P extends PersonRow>(people: P[], typed: string): P | null {
  const want = typed.trim().replace(/\s+/g, " ").toLowerCase();
  if (!want) return null;
  const same = people.filter((p) => p.name.trim().replace(/\s+/g, " ").toLowerCase() === want);
  if (same.length !== 1) return null;
  const p = same[0];
  return p.status === "not-yet" && !p.isMe && !p.following && !p.label ? p : null;
}
