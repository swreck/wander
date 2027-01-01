/**
 * A traveler's name, heard by a microphone, spelled the way the trip spells it (Batch 266). Ken, Jan 1 2027: "when I
 * dictate into Scout, it's almost always two S's, and I would prefer if it were not." A phone's dictation writes the
 * common spelling of a name it hears ("Larissa", "Alison"); the trip's people spell theirs their own way.
 *
 * The rule, kept narrow so no ordinary word is ever touched: a capitalized word of four letters or more that differs
 * from one person's first name only in letters written once or twice ("Larissa" for Larisa, "Alison" for Allison) becomes
 * that name. A word that is itself someone on the trip is never changed, nor is one that two people's names would both
 * claim. A possessive keeps its ending ("Larissa's" reads "Larisa's").
 *
 * Where: the words Wander's own microphone hands to a box (lib/voice.ts: Scout, Notes, the phrase card), and a message
 * to Scout as it is sent (ChatBubble: the iPhone keyboard's microphone writes into the box as typing does). A typed
 * note is left as typed: notes are kept word for word. The trip's names on this phone: lib/tripNames.ts.
 */

/** A word with every run of one letter written once, lower case: "Larissa" and "Larisa" both read "larisa" */
const once = (w: string) => w.toLowerCase().replace(/(.)\1+/gu, "$1");
const firstWord = (n: string) => n.trim().split(/\s+/)[0] || "";

export function spellNames(text: string, people: string[]): string {
  if (!text || !people.length) return text;
  const firsts = people.map(firstWord).filter(Boolean);
  const theirs = new Set(firsts.map((n) => n.toLowerCase()));
  // (each name of four letters or more by its letters written once; two different names that read the same claim nothing)
  const byOnce = new Map<string, string | null>();
  for (const n of firsts) {
    if (n.length < 4) continue;
    const k = once(n);
    const had = byOnce.get(k);
    byOnce.set(k, had === undefined || had?.toLowerCase() === n.toLowerCase() ? n : null);
  }
  if (!byOnce.size) return text;
  return text.replace(/\p{L}+/gu, (w) => {
    if (w.length < 4 || w[0] === w[0].toLowerCase() || theirs.has(w.toLowerCase())) return w;
    return byOnce.get(once(w)) || w;
  });
}

export type PeopleAnswer = { people?: { name: string }[]; notInvited?: string[]; alsoOnTrip?: string[] };
/** Every first name the People screen would show this person: those with Wander, and those only on the trip's list */
export const namesFrom = (r: PeopleAnswer): string[] =>
  Array.from(new Set([...(r.people || []).map((p) => p.name), ...(r.notInvited || []), ...(r.alsoOnTrip || [])].map(firstWord).filter(Boolean)));
