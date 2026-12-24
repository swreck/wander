// The phrase card's rules that need no screen (Dec 2026): which country's card holds a line added on a trip, the order
// one country's card is drawn in, and what is saved when a person arranges it.
//
// A line added on a trip was always Japanese. A line can now be written for one country's card (TripPhrase.country), and
// can carry a headline: the few words a reader must get at a glance (an allergy, shown to a server). In the list such a
// line is a row like any other, where any added line is (Ken, Dec 2 2026: "distracting for it to be so different from the
// rest of the phrases… It should be lower down on their list, but available"). The server puts it first in the saved
// order of the person it is for (backend services/phrasePrefs withFirstFor), so it is first on their card alone.

/** The country whose card holds an added line: its own; a line with none is Japanese, as every line was */
export const countryOfLine = (p: { country?: string | null }): string => p.country || "japan";

/** The tabs Add writes on, each with its language's name (Ken, Dec 15 2026, in Hanoi: "wander should be able to add
 *  phrases in all languages"). Until then Add wrote Japanese only and the Vietnamese and Khmer tabs had no Add. */
export const ADD_LANGUAGE: Record<string, string> = { japan: "Japanese", vietnam: "Vietnamese", cambodia: "Khmer" };

/** A line whose writing is its own local line again: Vietnamese is written in the letters it is said from, so a line to
 *  say is kept as its writing too, to show large. The card's list draws it once. */
export const writtenAsSaid = (p: { script?: string | null; local?: string | null; romaji?: string | null }): boolean =>
  !!p.script && p.script.trim() === (p.local ?? p.romaji ?? "").trim();

/**
 * The everyday lines' own writing, for a tab whose lines are in Latin letters but whose writing is another script
 * (Batch 246, Dec 2026: Khmer). A visitor's spoken Khmer is rarely understood, so the line that works with a market
 * stall or a driver is the one they can show: each of these lines draws its writing and "Show large", as a line added
 * with writing does. Keyed by the line's English title (PhraseCard.tsx COUNTRY_PHRASES). Each word was checked against
 * a dictionary and a phrase page in real text; nobody who reads Khmer has read them on the card. `english` is Show
 * large's small line when the English title alone does not say what is shown: "Yes" shows both words, a man's and a
 * woman's, since the card cannot know who holds the phone and a reader understands either. Vietnamese is written in
 * the letters it is said from, and Japanese lines are said in romaji: neither tab is here.
 */
export const EVERYDAY_WRITING: Record<string, Record<string, { script: string; english?: string }>> = {
  cambodia: {
    Hello: { script: "ជម្រាបសួរ" },
    "Thank you": { script: "អរគុណ" },
    Yes: { script: "បាទ / ច៎ា", english: "Men say the first word, women the second." },
    No: { script: "អត់ទេ" },
    "How much?": { script: "ថ្លៃប៉ុន្មាន?" },
    "Excuse me": { script: "សុំទោស" },
    "Delicious!": { script: "ឆ្ងាញ់!" },
  },
};

/**
 * The countries whose card to show a stranger (a line with a headline, an allergy) a local reader has read. Ken (Dec 18
 * 2026): a senior staff member at his Hanoi hotel rewrote the Vietnamese card, and "whatever translation and message
 * preparation you used is not the one you should use in the future"; my own translation "is called a draft on screen
 * until a local reader has read it" (rules/tone.md, "The phrase card"). A country joins this list when a reader of its
 * language has read its card and their words are on it.
 */
export const CARD_READ_LOCALLY: string[] = ["vietnam"];

/** The one small line the person holding the phone sees on such a card no local reader has read; never on the card a
 *  stranger reads. Null for a line with no headline (a line to say), and for a card a local reader has read. */
export function draftNote(country: string, headline: string | null | undefined): string | null {
  if (!headline || CARD_READ_LOCALLY.includes(country)) return null;
  const language = ADD_LANGUAGE[country];
  // (one line beside Show large's Close at 393 pt: the large card it sits above has no room to spare)
  return `No ${language || "local"} reader has checked this draft yet.`;
}

/**
 * A card's English block: its last block, after a blank line, when every line of it is plain English (ASCII letters,
 * spaces and punctuation; no digits, so an emergency line's "119" is never one) and the words before it are not.
 * Whose moment: a server in Siem Reap is handed the phone and reads the Khmer, so the Khmer is the card's main writing;
 * the English under it is for staff who read English and for the person holding the phone, and is drawn smaller
 * (Batch 246). Null when a card has no such block: it is drawn as it always was.
 */
export function englishBlock(script: string): { before: string; english: string } | null {
  const at = script.lastIndexOf("\n\n");
  if (at < 0) return null;
  const before = script.slice(0, at).replace(/\s+$/, "");
  const english = script.slice(at + 2).trim();
  if (!english || !/[^\x00-\x7F]/.test(before)) return null;
  if (!english.split("\n").every((l) => /^[A-Za-z][A-Za-z ,.;:'!?()-]*$/.test(l.trim()))) return null;
  return { before, english };
}

/** The writing's language, for the browser (it picks the face and the line breaks by it) */
export const LANG_OF: Record<string, string> = { japan: "ja", vietnam: "vi", cambodia: "km", portugal: "pt" };

/**
 * A headline's two parts. Words before a first empty line are the card's title: what such a card is called where it is
 * read, so the reader knows the kind of card at once (Ken, Dec 1 2026: "make it look at least similar, so it is
 * something they're used to seeing"). The rest is the glance: the few words, and pictures, that must be understood in
 * three seconds. A headline with no empty line is all glance, as it was.
 */
export function headlineParts(headline: string | null | undefined): { title: string | null; glance: string } {
  const h = (headline || "").replace(/\r/g, "").trim();
  const cut = h.search(/\n[ \t]*\n/);
  if (cut < 0) return { title: null, glance: h };
  const title = h.slice(0, cut).trim();
  const glance = h.slice(cut).trim();
  return title && glance ? { title, glance } : { title: null, glance: title || glance };
}

/**
 * The glance's pictures: its first line, when that line holds no letter and no number (a row of foods after a "no"
 * sign). Show large draws the row inside one red ring with one bar across all of it, so the "no" belongs to every
 * picture and not only to the one beside the sign. `pictures` are the row's pictures without the sign; `words` is the
 * rest of the glance. A glance whose first line has words has no pictures row.
 */
export function glanceParts(glance: string): { pictures: string[]; words: string } {
  const [first = "", ...rest] = glance.split("\n");
  if (!first.trim() || /[\p{L}\p{N}]/u.test(first)) return { pictures: [], words: glance };
  const pictures = first.trim().split(/\s+/).filter((p) => !/^[\u{1F6AB}\u{26D4}]\u{FE0F}?$/u.test(p));
  return pictures.length ? { pictures, words: rest.join("\n").trim() } : { pictures: [], words: glance };
}

/**
 * The glance's words on one line, for the card's list, where the line is a row like any other. A line break between
 * two lines of one list (both hold the list's dot) becomes that dot, so the last food of one line and the first of the
 * next stay two foods; any other line break becomes a space.
 */
export function glanceLine(words: string): string {
  const lines = words.split("\n").map((l) => l.trim()).filter(Boolean);
  const dot = (l: string) => (l.match(/\s·\s|・/) || [""])[0];
  return lines.reduce((all, l, i) => (i === 0 ? l : all + (dot(lines[i - 1]) && dot(lines[i - 1]) === dot(l) ? dot(l) : " ") + l), "");
}

/**
 * A line for the card's list. The large card's red words are written all in capitals; in the list, among rows written
 * small, capitals are the one thing that sets the row apart. So a line with no small letter at all gets one capital and
 * then small letters. A line with its own capitals ("No nuts in Tokyo") and writing that has none are left as written.
 */
export function rowCase(line: string): string {
  if (line === line.toLowerCase() || line !== line.toUpperCase()) return line;
  const first = Array.from(line)[0];
  return first + line.slice(first.length).toLowerCase();
}

/**
 * A card's Japanese cut into its words, so a line can end between two words and never inside one (a food's name split
 * across two lines reads as two things). Each piece is `[text, keepWhole]`; the pieces joined are the text, unchanged.
 * Japanese has no spaces and the browser's word list cuts ロブスター in three, so the rule is the card's own: a short
 * run between two marks (an item of a list: はまぐり) is whole, and so is any run of katakana (オイスターソース). The
 * rest breaks where it always did. Any other language: one piece, drawn as it always was.
 */
export function wordPieces(text: string, lang: string): [string, boolean][] {
  if (lang !== "ja") return [[text, false]];
  const out: [string, boolean][] = [];
  text.split(/([、。・（）()？?！!：:\s]+)/).forEach((run, i) => {
    if (!run) return;
    if (i % 2) { out.push([run, false]); return; }
    if (run.length <= 6) { out.push([run, run.length > 1]); return; }
    run.split(/([ァ-ヺー]{2,})/).forEach((piece, j) => { if (piece) out.push([piece, j % 2 === 1]); });
  });
  return out;
}

/**
 * One country's card in the order this person sees it: their own order; then anything they have not placed, in its
 * first order (the everyday phrases, then the lines added on the trip, a line with a headline among them). `rows` are
 * that country's lines in their first order; `mineOrder` is the person's saved order (every country's keys).
 */
export function cardOrder(rows: { key: string; headline?: string | null }[], mineOrder: string[]): string[] {
  const keys = rows.map((r) => r.key);
  const here = new Set(keys);
  return [...mineOrder.filter((k) => here.has(k)), ...keys.filter((k) => !mineOrder.includes(k))];
}

/**
 * What is saved when a person arranges one country's card: that card's new order, then every key they placed on another
 * country's card, as they left it. (Saving the open card's keys alone lost the others: on a trip through three countries,
 * moving one Vietnamese phrase put the Japanese card back in its first order.)
 */
export function orderToSave(cardNow: string[], mineOrder: string[]): string[] {
  const now = new Set(cardNow);
  return [...cardNow, ...mineOrder.filter((k) => !now.has(k))];
}
