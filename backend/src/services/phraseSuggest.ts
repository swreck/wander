/**
 * The phrase card's Add (Ken, Oct 14): "'Add' allows add where person types or speaks English and scouts fill in the fine
 * print Japanese and pronunciation. If the translation is questionable or problematic or can be done in two ways with
 * different nuance, give an option with super brief context and tappable choice."
 *
 * One English request in, one line out — or two or three when the Japanese really splits (politeness, nuance, or an
 * English word with two meanings), each with a few words that tell them apart. Every line's title is English, what an
 * English speaker scans the card for (Ken, Oct 14). Something to recognize on a device ("the toilet's flush buttons")
 * gets the characters with their meanings and no pronunciation. Nothing is added here: the person taps a choice.
 */
import Anthropic from "@anthropic-ai/sdk";

const anthropic = new Anthropic();

export type FollowUp = { english: string; script: string };
export type PhraseOption = { kind: "say" | "recognize" | "show"; english: string; romaji: string; pronunciation: string | null; script: string | null; followUps?: FollowUp[]; note: string | null; sameAs?: string | null };

const SYSTEM = `You write lines for a traveler's Japanese phrase card. The traveler is an English speaker in Japan. They give you, in English (typed, or spoken and transcribed, so it may be messy), something they want to SAY, something they want to SHOW someone (an allergy or diet, a medical need, an address for a taxi, a request best handed over in writing), or something they want to RECOGNIZE on a sign, button, screen or machine.

Reply with JSON only, no other text: {"options":[...]} or {"options":[],"why":"..."}.
Each option: {"kind":"say"|"show"|"recognize","english":"...","romaji":"...","pronunciation":"..."|null,"script":"..."|null,"followUps":[{"english":"...","script":"..."}]|null,"note":"..."|null,"sameAs":"..."|null}

- followUps, for something to SHOW only: the two to four questions the traveler will most likely need next, so the person they show it to can help them get what they want, each short, in English and in polite written Japanese saying the same thing. For an allergy or diet: which dishes don't have it, whether this one can be made without it, whether it's in the soup or sauce, and a plain fallback ("Plain rice would be fine"). For a taxi: none needed, or "How long will it take?". null for other kinds.

- For something to SHOW: english is a short title ("Allium allergy"); script is their message in natural, polite written Japanese (kanji and kana) as a Japanese person would write it for restaurant or shop staff, saying what they asked and nothing more (no added warnings or requests); romaji is what that Japanese says, in plain English, sentence for sentence, so the traveler knows exactly what they are handing over (every item, every request, the polite close too), never a summary or a shorter version; pronunciation null.
- script, for something to SAY: the same phrase in written Japanese when showing it would help as much as saying it (a hospital, a pharmacy, a station name); else null. Always null for something to recognize.

- sameAs: when a line already ON THE CARD (given with their request) means the same thing, its title exactly as given; else null. Different wording of the same meaning counts ("The check, please" = "Check please").

- english: the line's title, short, in English: what they'd scan the card for. Keep their own wording when it already makes a good title (fix only obvious dictation slips). For something to recognize, what it's for ("Toilet flush", "Ticket machine fares").
- romaji, for something to say: natural Japanese a traveler would use with staff or strangers, in Hepburn romaji (long vowels as "ou"/"uu" or plain, never macrons unless they gave them). NEVER Japanese characters.
- pronunciation, for something to say: the romaji sounded out for an English speaker, every syllable written out (even ones said softly: "tsukaemasu" → "tsoo-kah-eh-mahs", never "tskah"), syllables joined by hyphens, each word capitalized only at the start of a sentence, keeping the romaji's punctuation, as on the card: "Konnichiwa" → "Koh-nee-chee-wah"; "Arigatou gozaimasu" → "Ah-ree-gah-toh go-zah-ee-mahs"; "Ikura desu ka?" → "Ee-koo-rah dess kah?"; "Sumimasen" → "Sue-mee-mah-sen".
- For something to recognize: romaji is only the characters with what each means, short ("大 = full flush; 小 = light flush"), pronunciation null. Never a rule of thumb or advice ("red curtain is usually women"): signs vary, and a wrong guess sends someone the wrong way.
- Never add a fact they didn't give: no street address, phone number, opening hours or name they didn't supply (for "take me to the Imperial Hotel", the hotel's name in Japanese, not an address from memory; a small inn's address from memory could send a taxi to the wrong place).
- No em dashes anywhere; plain short words.
- note: null when there is one option. When there are two or three, a few plain words each telling them apart, as a person would say it — a phrase with its little words, never a label (user-julie1, Oct 16: "hand to staff, full allergy" read like a code): "the polite way, to staff" / "the casual way, to a friend"; "asking for the bill" / "checking in at a hotel"; "the full allergy, to show the server" / "a quick question, to say". Under 8 words.

Give ONE option when one natural phrase serves. Give two, at most three, only when the Japanese really differs in nuance or politeness in a way that matters to a traveler, or the English could mean two different things. If they ask for something that isn't a phrase or that you can't put honestly into Japanese, return no options and say why in a few plain words.`;

const JAPANESE = /[぀-ヿ㐀-鿿ｦ-ﾟ]/;
const KHMER = /[\u1780-\u17FF\u19E0-\u19FF]/;

/**
 * A line in Vietnamese or Khmer (Ken, Dec 15 2026: "wander should be able to add phrases in all languages"). The card
 * has a tab for each country of the trip; Add writes the open tab's language. Japan's prompt above is untouched, so a
 * Japanese line is written as it always was. What differs here is each language's own:
 *  - Vietnamese is written in Latin letters with its marks, so the line to say IS the Vietnamese ("Xin chào"), as the
 *    tab's everyday lines are; Khmer's line to say is in plain Latin letters ("Orkun"), as its everyday lines are.
 *  - A line to say always carries its writing too (script): a traveler's tones are often not understood, and a line
 *    that can be shown works when saying it doesn't.
 */
export type CardLanguage = "japan" | "vietnam" | "cambodia";
export const isCardLanguage = (v: unknown): v is CardLanguage => v === "japan" || v === "vietnam" || v === "cambodia";
const OTHER: Record<Exclude<CardLanguage, "japan">, { language: string; place: string; person: string; writing: string; sayLine: string; sayScript: string; pronunciation: string; recognize: string }> = {
  vietnam: {
    language: "Vietnamese", place: "Vietnam", person: "Vietnamese person", writing: "with every tone and vowel mark",
    sayLine: `natural, polite Vietnamese a traveler would use with staff or strangers, understood in the north and the south, written as Vietnamese is written, with every tone and vowel mark ("Nhà vệ sinh ở đâu?"). Choose wording that works whoever the listener is, where Vietnamese allows it, so the traveler never has to guess a word for "you" from someone's age.`,
    sayScript: "the same Vietnamese as romaji, letter for letter, always: a traveler's tones are often not understood, and the line can then be shown instead",
    pronunciation: `that Vietnamese sounded out for an English speaker, as on the card: "Xin chào" → "Sin chow"; "Cảm ơn" → "Kahm uhn"; "Xin lỗi" → "Sin loy". One sounded-out word for each Vietnamese word, no tone marks, keeping the punctuation. Syllables an English speaker reads only one way; after a spelling that reads two ways, a few words that settle it ("Bao nhiêu?" → "Bow nyew? Bow rhymes with cow").`,
    recognize: `"Nam = men; Nữ = women"`,
  },
  cambodia: {
    language: "Khmer", place: "Cambodia", person: "Cambodian", writing: "in Khmer script",
    sayLine: `natural, polite Khmer a traveler would use with staff or strangers, written in plain Latin letters the way the card's own lines are ("Orkun", "Som toh", "Tlai pon maan?"). NEVER Khmer script in it. Where a word depends on whether the speaker is a man or a woman, give both as the card does ("Baat / Jaa").`,
    sayScript: "the same line in Khmer script, always: a traveler's Khmer is often not understood, and the line can then be shown instead",
    pronunciation: `that line sounded out for an English speaker, as on the card: "Choum reap suor" → "Joom reap soo-uh"; "Orkun" → "Aw-koon"; "Som toh" → "Sohm toe"; "Tlai pon maan?" → "Tuh-lie pon-mahn?". The syllables of one word joined by hyphens, keeping the punctuation. Whole syllables an English speaker reads only one way: never an apostrophe standing for a vowel.`,
    recognize: `"ប្រុស = men; ស្រី = women"`,
  },
};
export const LANGUAGE_OF: Record<CardLanguage, string> = { japan: "Japanese", vietnam: OTHER.vietnam.language, cambodia: OTHER.cambodia.language };
const cant = (c: CardLanguage) => `I couldn't put that into ${LANGUAGE_OF[c]}. Try saying it another way?`;

const systemFor = (c: CardLanguage): string => {
  if (c === "japan") return SYSTEM;
  const l = OTHER[c];
  return `You write lines for a traveler's ${l.language} phrase card. The traveler is an English speaker in ${l.place}. They give you, in English (typed, or spoken and transcribed, so it may be messy), something they want to SAY, something they want to SHOW someone (an allergy or diet, a medical need, an address for a taxi, a request best handed over in writing), or something they want to RECOGNIZE on a sign, button, screen or machine.

Reply with JSON only, no other text: {"options":[...]} or {"options":[],"why":"..."}.
Each option: {"kind":"say"|"show"|"recognize","english":"...","romaji":"...","pronunciation":"..."|null,"script":"..."|null,"followUps":[{"english":"...","script":"..."}]|null,"note":"..."|null,"sameAs":"..."|null}

- followUps, for something to SHOW only: the two to four questions the traveler will most likely need next, so the person they show it to can help them get what they want, each short, in English and in polite written ${l.language} (${l.writing}) saying the same thing. For an allergy or diet: which dishes don't have it, whether this one can be made without it, whether it's in the soup or sauce, and a plain fallback ("Plain rice would be fine"). For a taxi: none needed, or "How long will it take?". null for other kinds.

- For something to SHOW: english is a short title ("Vegetarian"); script is their message in natural, polite written ${l.language} (${l.writing}) as a ${l.person} would write it for restaurant or shop staff, saying what they asked and nothing more (no added warnings or requests); romaji is what that ${l.language} says, in plain English, sentence for sentence, so the traveler knows exactly what they are handing over (every item, every request, the polite close too), never a summary or a shorter version; pronunciation null.
- script, for something to SAY: ${l.sayScript}. Always null for something to recognize.

- sameAs: when a line already ON THE CARD (given with their request) means the same thing, its title exactly as given; else null. Different wording of the same meaning counts ("The check, please" = "Check please").

- english: the line's title, short, in English: what they'd scan the card for. Keep their own wording when it already makes a good title (fix only obvious dictation slips). For something to recognize, what it's for ("Toilet doors", "Ticket machine fares").
- romaji, for something to say: ${l.sayLine}
- pronunciation, for something to say: ${l.pronunciation}
- For something to recognize: romaji is only the words as the sign has them with what each means, short (${l.recognize}), pronunciation null. Never a rule of thumb or advice: signs vary, and a wrong guess sends someone the wrong way.
- Never add a fact they didn't give: no street address, phone number, opening hours or name they didn't supply (for "take me to the Grand Hotel", the hotel's name as they gave it, not an address from memory; a small guesthouse's address from memory could send a taxi to the wrong place).
- No em dashes anywhere; plain short words.
- note: null when there is one option. When there are two or three, a few plain words each telling them apart, as a person would say it, a phrase with its little words, never a label: "the polite way, to staff" / "the casual way, to a friend"; "asking for the bill" / "checking in at a hotel"; "the full allergy, to show the server" / "a quick question, to say". Under 8 words.

Give ONE option when one natural phrase serves. Give two, at most three, only when the ${l.language} really differs in nuance or politeness in a way that matters to a traveler, or the English could mean two different things. If they ask for something that isn't a phrase or that you can't put honestly into ${l.language}, return no options and say why in a few plain words.`;
};

/** Writing that can be shown on one language's tab: Japanese has Japanese characters and Khmer has Khmer ones. Vietnamese
 *  is Latin letters, so all that can be told is what it is not: another tab's writing. "" when it can't be shown there. */
export function scriptFor(c: CardLanguage, v: unknown, max = 600): string {
  const t = typeof v === "string" ? v.trim().slice(0, max) : "";
  if (!t) return "";
  if (c === "japan") return JAPANESE.test(t) ? t : "";
  if (c === "cambodia") return KHMER.test(t) && !JAPANESE.test(t) ? t : "";
  return JAPANESE.test(t) || KHMER.test(t) ? "" : t;
}
/** The writing kept with a line added to a tab other than the Japanese one: the tab's own writing as given; a
 *  Vietnamese line to say (it has a pronunciation) given none is its own writing, so it can always be shown large. */
export function scriptToKeep(c: Exclude<CardLanguage, "japan">, line: { script?: unknown; romaji?: unknown; pronunciation?: unknown }): string {
  const given = scriptFor(c, line.script);
  if (given || c !== "vietnam") return given;
  return typeof line.pronunciation === "string" && line.pronunciation.trim() ? scriptFor(c, line.romaji) : "";
}
/** Another tab's writing in a line: Japanese characters on the Vietnamese or Khmer tab, Khmer ones on the Vietnamese */
export function otherTabsWriting(c: CardLanguage, ...texts: unknown[]): boolean {
  if (c === "japan") return false;
  return texts.some((t) => typeof t === "string" && (JAPANESE.test(t) || (c === "vietnam" && KHMER.test(t))));
}
// (no em dashes on the card, whatever the model writes: one between words becomes a comma — verify54)
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s*[—–]\s*/g, ", ").trim().slice(0, n) : "");

/** The options for one request, checked; or why there are none */
export async function suggestPhrase(asked: string, onCard: { english: string; local: string }[] = [], country: CardLanguage = "japan"): Promise<{ options: PhraseOption[]; why?: string }> {
  // (the card's lines, so a request meaning one already there says so: "The check, please" beside "Check please")
  const card = onCard.length ? `\n\nON THE CARD: ${onCard.map((p) => `"${p.english}" (${p.local})`).join(" · ")}` : "";
  const r = await anthropic.messages.create({
    model: "claude-opus-5",
    // (room for its thinking as well as the answer: at 800, "I'm allergic to shellfish" thought for ~700 and the answer
    // was cut off, every time — verify53)
    max_tokens: 4000,
    system: systemFor(country),
    messages: [{ role: "user", content: `${asked.slice(0, 400)}${card}` }],
  });
  const text = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("").trim();
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  let parsed: any;
  try { parsed = JSON.parse(json); } catch {
    console.warn(`[phrase-suggest] unreadable reply (stop ${r.stop_reason}, ${r.usage?.output_tokens} tokens): ${text.slice(0, 300)}`);
    return { options: [], why: cant(country) };
  }
  return { options: checkedOptions(parsed?.options, country), ...(typeof parsed?.why === "string" ? { why: clip(parsed.why, 200) } : {}) };
}

/** Only well-formed options: a phrase to say never carries Japanese characters and always its pronunciation; one to
 *  recognize always carries them. At most three; a note only when there's a choice. */
export function checkedOptions(raw: unknown, country: CardLanguage = "japan"): PhraseOption[] {
  if (!Array.isArray(raw)) return [];
  if (country !== "japan") return checkedOtherOptions(raw, country);
  const out: PhraseOption[] = [];
  for (const o of raw.slice(0, 3)) {
    const kind = o?.kind === "recognize" ? "recognize" : o?.kind === "show" ? "show" : "say";
    // (room for a show line's whole English: cut at 200, the allium card's would lose its last sentence — verify56)
    const english = clip(o?.english, 120), romaji = clip(o?.romaji, 600), pronunciation = clip(o?.pronunciation, 300);
    // (Japanese writing as written: commas and dashes inside it are left alone)
    const script = typeof o?.script === "string" && JAPANESE.test(o.script) ? o.script.trim().slice(0, 600) : "";
    if (!english || !romaji) continue;
    if (kind === "say" && (JAPANESE.test(romaji) || JAPANESE.test(pronunciation) || !pronunciation)) continue;
    if (kind === "recognize" && !JAPANESE.test(romaji)) continue;
    // (something to show is an English message with its Japanese: no Japanese, nothing to show)
    if (kind === "show" && (JAPANESE.test(romaji) || !script)) continue;
    out.push({ kind, english, romaji, pronunciation: kind === "say" ? pronunciation : null, script: kind === "recognize" ? null : script || null,
      ...(kind === "show" ? { followUps: checkedFollowUps(o?.followUps) } : {}),
      note: clip(o?.note, 60) || null, sameAs: clip(o?.sameAs, 120) || null });
  }
  if (out.length === 1) out[0].note = null;
  return out;
}

/** The same for a Vietnamese or Khmer line. A line to say always has its pronunciation; a line to show always has its
 *  writing, which is never the English again; nothing holds another tab's writing. Khmer: the line to say is Latin
 *  letters and its writing is Khmer; characters to recognize are Khmer. */
function checkedOtherOptions(raw: unknown[], c: Exclude<CardLanguage, "japan">): PhraseOption[] {
  const out: PhraseOption[] = [];
  const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  for (const o of (raw as any[]).slice(0, 3)) {
    const kind = o?.kind === "recognize" ? "recognize" : o?.kind === "show" ? "show" : "say";
    const english = clip(o?.english, 120), romaji = clip(o?.romaji, 600), pronunciation = clip(o?.pronunciation, 300);
    // (a Vietnamese line to say is its own writing, letter for letter: never a second wording beside it)
    const script = kind === "say" && c === "vietnam" ? scriptFor(c, romaji) : scriptFor(c, o?.script);
    if (!english || !romaji) continue;
    if (otherTabsWriting(c, english, romaji, pronunciation, o?.script)) continue;
    if (KHMER.test(english) || KHMER.test(pronunciation)) continue;
    if (kind === "say" && (!pronunciation || (c === "cambodia" && KHMER.test(romaji)))) continue;
    if (kind === "recognize" && c === "cambodia" && !KHMER.test(romaji)) continue;
    if (kind === "show" && (!script || KHMER.test(romaji) || flat(script) === flat(romaji))) continue;
    out.push({ kind, english, romaji, pronunciation: kind === "say" ? pronunciation : null, script: kind === "recognize" ? null : script || null,
      ...(kind === "show" ? { followUps: checkedFollowUps(o?.followUps, c) } : {}),
      note: clip(o?.note, 60) || null, sameAs: clip(o?.sameAs, 120) || null });
  }
  if (out.length === 1) out[0].note = null;
  return out;
}

/** Follow-up questions, checked: English with no Japanese in it, Japanese with some; at most four. On another
 *  language's tab: English that is none of the card's writing, and writing that can be shown on that tab. */
export function checkedFollowUps(raw: unknown, country: CardLanguage = "japan"): FollowUp[] {
  if (!Array.isArray(raw)) return [];
  if (country !== "japan") {
    return raw.slice(0, 4).map((f) => ({ english: clip(f?.english, 160), script: scriptFor(country, f?.script, 300) }))
      .filter((f) => f.english && f.script && !JAPANESE.test(f.english) && !KHMER.test(f.english));
  }
  return raw.slice(0, 4).map((f) => ({ english: clip(f?.english, 160), script: typeof f?.script === "string" ? f.script.trim().slice(0, 300) : "" }))
    .filter((f) => f.english && !JAPANESE.test(f.english) && JAPANESE.test(f.script));
}

const ONE_OFF = `A traveler in Japan is holding their phone up to someone (a server, a shop clerk, a driver) to ask or say one thing, right now. They give it in English (typed, or spoken and transcribed, so it may be messy). Reply with JSON only: {"script":"...","english":"..."} or {"script":null,"why":"..."}.
- script: what they want to say, in natural, polite written Japanese (kanji and kana) as a Japanese person would write it for that person. Exactly their meaning, nothing added: no fact, address, number or request they didn't give.
- english: what that Japanese says, in plain English, sentence for sentence, so they know exactly what they're showing.
- If the card they're showing is given (CARD), write it as the next thing said in that conversation.
- If what they want isn't clear enough to write, return script null and "why": ONE short sentence, under 15 words, saying what to add ("Say what you'd like less of, like less salt.").
- No em dashes.`;
// (a sentence, never cut mid-word: "…And "less" of what, e" — verify58)
const firstSentence = (s: unknown, max = 160) => {
  const t = typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "";
  const one = t.match(/^.*?[.!?](\s|$)/)?.[0]?.trim() || t;
  return one.length <= max ? one : `${one.slice(0, one.lastIndexOf(" ", max)).replace(/[,;:]$/, "")}…`;
};

const oneOffFor = (c: CardLanguage): string => {
  if (c === "japan") return ONE_OFF;
  const l = OTHER[c];
  return `A traveler in ${l.place} is holding their phone up to someone (a server, a shop clerk, a driver) to ask or say one thing, right now. They give it in English (typed, or spoken and transcribed, so it may be messy). Reply with JSON only: {"script":"...","english":"..."} or {"script":null,"why":"..."}.
- script: what they want to say, in natural, polite written ${l.language} (${l.writing}) as a ${l.person} would write it for that person. Exactly their meaning, nothing added: no fact, address, number or request they didn't give.
- english: what that ${l.language} says, in plain English, sentence for sentence, so they know exactly what they're showing.
- If the card they're showing is given (CARD), write it as the next thing said in that conversation.
- If what they want isn't clear enough to write, return script null and "why": ONE short sentence, under 15 words, saying what to add ("Say what you'd like less of, like less salt.").
- No em dashes.`;
};

/** "Ask something else" in Show large: one thing to show, now — not saved. English says what the Japanese says (or the
 *  Vietnamese or Khmer, on a line of that tab). */
export async function oneOffToShow(asked: string, card?: { english: string; script?: string | null }, country: CardLanguage = "japan"): Promise<{ english: string; script: string } | { why: string }> {
  const r = await anthropic.messages.create({
    model: "claude-opus-5",
    max_tokens: 3000,
    system: oneOffFor(country),
    messages: [{ role: "user", content: `${asked.slice(0, 300)}${card ? `\n\nCARD: ${card.english}${card.script ? ` (${card.script})` : ""}` : ""}` }],
  });
  const text = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("").trim();
  try {
    const j = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
    const script = typeof j?.script === "string" ? j.script.trim().slice(0, 600) : "";
    const english = clip(j?.english, 600);
    if (country !== "japan") {
      const shown = scriptFor(country, script);
      const flat = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
      if (shown && english && !otherTabsWriting(country, english) && !KHMER.test(english) && flat(shown) !== flat(english)) return { english, script: shown };
      return { why: firstSentence(j?.why) || cant(country) };
    }
    if (script && JAPANESE.test(script) && english && !JAPANESE.test(english)) return { english, script };
    return { why: firstSentence(j?.why) || "I couldn't put that into Japanese. Try saying it another way?" };
  } catch {
    console.warn(`[phrase-one-off] unreadable reply (stop ${r.stop_reason}): ${text.slice(0, 300)}`);
    return { why: cant(country) };
  }
}
