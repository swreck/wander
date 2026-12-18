/**
 * Each person's own phrase card: which phrases they took off it and the order they put them in (Ken, Oct 13: "Need to
 * be able to remove phrases. And to rearrange the order. No need to designate original or not."). The card's phrases
 * are shared — the everyday ones every trip has and those added on the trip — but taking one off or moving it changes
 * only the person's own card, so no one rearranges anyone else's. Taken off is hidden, never deleted: "Put back" undoes
 * it. Kept with the person's other settings (traveler.preferences.phrases[tripId]), so it follows them to any phone.
 *
 * Keys: "core:<country>:<English>" for an everyday phrase, "p:<id>" for one added on the trip.
 */
import prisma from "./db.js";

export type PhrasePrefs = { order: string[]; hidden: string[] };

// The everyday Japanese phrases every trip's card starts with — the same list, in the same order, as the card's own
// (frontend/src/components/PhraseCard.tsx COUNTRY_PHRASES.japan); change both together
export const JAPAN_EVERYDAY = [
  { english: "Hello", local: "Konnichiwa", pronunciation: "Koh-nee-chee-wah" },
  { english: "Thank you", local: "Arigatou gozaimasu", pronunciation: "Ah-ree-gah-toh go-zah-ee-mahs" },
  { english: "Yes please", local: "Hai, onegaishimasu", pronunciation: "Hai, oh-neh-guy-shee-mahs" },
  { english: "No thank you", local: "Iie, kekkou desu", pronunciation: "Ee-eh, kek-koh dess" },
  { english: "How much?", local: "Ikura desu ka?", pronunciation: "Ee-koo-rah dess kah?" },
  { english: "Excuse me", local: "Sumimasen", pronunciation: "Sue-mee-mah-sen" },
  { english: "Check please", local: "Okaikei onegaishimasu", pronunciation: "Oh-kai-keh oh-neh-guy-shee-mahs" },
];

// The everyday phrases of the Vietnamese and Khmer tabs, as the card's own (PhraseCard.tsx COUNTRY_PHRASES.vietnam and
// .cambodia); change both together (tests/scout-card-step.test.ts holds them equal).
// Ken, Dec 17 2026, in Hanoi, on the Khmer tab's "Ch'ngine!": "Look at the Khmer transliteration. IT is not at all
// clear to an English speaker what that sounds like. Please fix and review the rest to make the sounds clear." Each
// sounding-out is whole syllables an English speaker already reads one way: no apostrophe standing for a vowel, and a
// few words after a spelling that could be read two ways ("Bow rhymes with cow"). Written from each word's sounds as
// dictionaries give them (Khmer /cʰŋaɲ/, /tʰlaj/, /ʔɑt teː/); no one who speaks either language has heard them read.
export const VIETNAM_EVERYDAY = [
  { english: "Hello", local: "Xin chào", pronunciation: "Sin chow" },
  { english: "Thank you", local: "Cảm ơn", pronunciation: "Kahm uhn" },
  { english: "Yes", local: "Vâng / Dạ", pronunciation: "Vung / Yah" },
  { english: "No", local: "Không", pronunciation: "Kohm" },
  { english: "How much?", local: "Bao nhiêu?", pronunciation: "Bow nyew? Bow rhymes with cow" },
  { english: "Excuse me", local: "Xin lỗi", pronunciation: "Sin loy" },
  { english: "Delicious!", local: "Ngon quá!", pronunciation: "Ngawn kwah! Ng as in singer" },
];
export const CAMBODIA_EVERYDAY = [
  { english: "Hello", local: "Choum reap suor", pronunciation: "Joom reap soo-uh" },
  { english: "Thank you", local: "Orkun", pronunciation: "Aw-koon" },
  { english: "Yes", local: "Baat / Jaa", pronunciation: "Men say Baht / women say Jah" },
  { english: "No", local: "Ot teh", pronunciation: "Ot-tay" },
  { english: "How much?", local: "Tlai pon maan?", pronunciation: "Tuh-lie pon-mahn?" },
  { english: "Excuse me", local: "Som toh", pronunciation: "Sohm toe" },
  { english: "Delicious!", local: "Chhnganh!", pronunciation: "Chung-ine! Rhymes with nine" },
];

/** The tabs of a plan trip's phrase card that Scout can reach (Dec 2026) */
export type CardCountry = "japan" | "vietnam" | "cambodia";
export const CARD_TABS: Record<CardCountry, { language: string; everyday: { english: string; local: string; pronunciation: string }[] }> = {
  japan: { language: "Japanese", everyday: JAPAN_EVERYDAY },
  vietnam: { language: "Vietnamese", everyday: VIETNAM_EVERYDAY },
  cambodia: { language: "Khmer", everyday: CAMBODIA_EVERYDAY },
};
export const isCardCountry = (v: unknown): v is CardCountry => typeof v === "string" && Object.prototype.hasOwnProperty.call(CARD_TABS, v);

// Which tab a city belongs to: frontend/src/lib/phraseCountries.ts phraseKeyOf, the same words in the same order
const TAB_WORDS: [string, string[]][] = [
  ["japan", ["japan", "tokyo", "kyoto", "osaka"]],
  ["vietnam", ["vietnam", "ho chi minh", "hanoi", "saigon", "da nang"]],
  ["cambodia", ["cambodia", "siem reap", "phnom penh"]],
  ["portugal", ["portugal", "lisbon", "porto"]],
];
export function tabKeyOf(city: { name: string; country?: string | null }): string | null {
  for (const text of [(city.country || "").toLowerCase(), (city.name || "").toLowerCase()]) {
    if (!text) continue;
    for (const [key, words] of TAB_WORDS) if (words.some((w) => text.includes(w))) return key;
  }
  return null;
}
/** The tabs a plan trip's card has that Scout can reach, in the order the trip visits them (phraseCountries.ts
 *  countriesInVisitOrder: cities by arrival date, then their order; each country once). A trip's other tabs (Portugal)
 *  are not Scout's: it is never told of them. */
export async function tripCardCountries(tripId: string): Promise<CardCountry[]> {
  const cities = await prisma.city.findMany({ where: { tripId, hidden: false }, select: { name: true, country: true, arrivalDate: true, sequenceOrder: true } });
  const ymd = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "9999");
  const ordered = [...cities].sort((a, b) => ymd(a.arrivalDate).localeCompare(ymd(b.arrivalDate)) || a.sequenceOrder - b.sequenceOrder);
  const out: CardCountry[] = [];
  for (const c of ordered) { const k = tabKeyOf(c); if (isCardCountry(k) && !out.includes(k)) out.push(k); }
  return out;
}

/** The trip's everyday lines that someone had Scout change, by key: each as its newest change has it (TripPhraseChange).
 *  One put back as first written is not in it. The phone is sent the same (GET /phrases/trip/:id/mine, `changed`). */
export type ChangedLines = Record<string, { local: string; pronunciation: string }>;
export async function everydayChanges(tripId: string): Promise<ChangedLines> {
  const rows = await prisma.tripPhraseChange.findMany({ where: { tripId, key: { startsWith: "core:" } }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { key: true, local: true, pronunciation: true } });
  const out: ChangedLines = {};
  for (const r of rows) {
    if (r.local && r.pronunciation) out[r.key] = { local: r.local, pronunciation: r.pronunciation };
    else delete out[r.key];
  }
  return out;
}
const asChanged = (changed: ChangedLines, key: string, p: { local: string; pronunciation: string }) => ({ local: changed[key]?.local ?? p.local, pronunciation: changed[key]?.pronunciation ?? p.pronunciation });

export type TabLine = { key: string; id?: string; english: string; local: string; pronunciation?: string | null; script?: string | null; headline?: string | null; followUps?: unknown; addedBy?: string; removedAt?: Date | null; countryLine: boolean };
/** One tab's lines in their first order, as the phone draws that tab: its everyday phrases, then the lines added on the
 *  trip for it (the Japanese tab holds the lines with no country too). A line taken off everyone's card is in it, with
 *  removedAt. The lines' whose-card-first (firstFor) is never read here. */
export async function tabLines(tripId: string, tab: CardCountry): Promise<TabLine[]> {
  const added = await prisma.tripPhrase.findMany({
    where: { tripId, ...(tab === "japan" ? { OR: [{ country: null }, { country: "japan" }] } : { country: tab }) },
    select: { id: true, english: true, romaji: true, pronunciation: true, script: true, headline: true, followUps: true, addedBy: true, removedAt: true, country: true },
    orderBy: { createdAt: "asc" },
  });
  const changed = await everydayChanges(tripId);
  return [
    ...CARD_TABS[tab].everyday.map((p) => ({ key: `core:${tab}:${p.english}`, english: p.english, ...asChanged(changed, `core:${tab}:${p.english}`, p), countryLine: false })),
    ...added.map((p) => ({ key: `p:${p.id}`, id: p.id, english: p.english, local: p.romaji, pronunciation: p.pronunciation, script: p.script, headline: p.headline, followUps: p.followUps, addedBy: p.addedBy, removedAt: p.removedAt, countryLine: p.country !== null })),
  ];
}

/** The tab a new line goes on (Ken, Dec 15 2026: "wander should be able to add phrases in all languages"). No country
 *  asked is the Japanese tab, as every added line was; a country is that tab when the trip's card has it. A card with
 *  no Japanese tab, or without the tab asked for, adds nothing and says which tabs it has. */
export async function addTabOf(tripId: string, country: unknown): Promise<{ tab: CardCountry } | { error: string; tabs: string[] }> {
  const tabs = await tripCardCountries(tripId);
  const asked = country === undefined || country === null || country === "" ? "japan" : String(country);
  if (asked === "japan" ? !tabs.length || tabs.includes("japan") : isCardCountry(asked) && tabs.includes(asked)) return { tab: asked as CardCountry };
  const named = tabs.map((t) => CARD_TABS[t].language);
  return { error: `This trip's card has no ${isCardCountry(asked) ? CARD_TABS[asked].language : asked} tab. Its tabs: ${named.join(", ")}. Ask which they want it on.`, tabs: named };
}
/** The lines a new line is checked against, and placed among: one tab's. The Japanese tab's are the lines with no
 *  country (cardPhrases), as they always were: a card written for Japan (an allergy's) is no twin of a line to say. */
export async function linesForAdd(tripId: string, tab: CardCountry): Promise<{ key: string; id?: string; english: string; local: string; pronunciation?: string | null; script?: string | null; removedAt?: Date | null }[]> {
  return tab === "japan" ? cardPhrases(tripId) : tabLines(tripId, tab);
}

/** The PHRASE CARD lines Scout is sent in addition to the Japanese one, on a plan trip whose card has a tab besides
 *  the Japanese one, or a country line (one written for one country's card) that is not taken off: one line per tab of
 *  the trip, in the trip's order. A country line is its English title, what it says in English, and, when it is one to
 *  show, where it is ("Show large"), the card's headline and its words, and its follow-up questions. Never whose card
 *  has it first. The Japanese tab's line holds only its country lines: its other lines are in the PHRASE CARD line
 *  Scout has always had. */
export async function phraseTabLines(tripId: string): Promise<string[]> {
  const tabs = await tripCardCountries(tripId);
  if (!tabs.some((t) => t !== "japan") && !(await prisma.tripPhrase.count({ where: { tripId, country: { not: null }, removedAt: null } }))) return [];
  const one = (s: string) => s.replace(/\s*\n\s*/g, " / ").trim();
  const entry = (p: TabLine, tab: string) => {
    const head = `${p.english}: ${p.local}${p.pronunciation ? ` (${p.pronunciation})` : ""}`;
    if (!p.countryLine || !p.script) return head;
    // (an allergy card's ready-made questions in Vietnamese or Khmer are not shown on the card, so Scout is not given
    // them either. Ken, Dec 18 2026: "I haven't even looked at the four questions. Do not include them.")
    const asks = (Array.isArray(p.followUps) && !(p.headline && tab !== "japan") ? p.followUps : [])
      .map((f: any) => (f && typeof f.english === "string" && typeof f.script === "string" ? `${f.english}: ${one(f.script)}` : ""))
      .filter(Boolean);
    return `${head} [a line to show: "Show large"${p.headline ? `; its headline: ${one(p.headline)}` : ""}; its words: ${one(p.script)}]${asks.length ? ` [its questions: ${asks.join(" · ")}]` : ""}`;
  };
  const out: string[] = [];
  for (const tab of tabs) {
    const live = (await tabLines(tripId, tab)).filter((p) => !p.removedAt && (tab !== "japan" || p.countryLine));
    if (live.length) out.push(`PHRASE CARD, ${CARD_TABS[tab].language} tab: ${live.map((p) => entry(p, tab)).join(" · ")}`);
  }
  // (Dec 2 2026 to Dec 15: this line said add_phrase wrote to the Japanese tab only, and told Scout never to offer a
  // Vietnamese or Khmer line. Ken, Dec 15, in Hanoi: "wander should be able to add phrases in all languages". It adds
  // to every tab now, and says so here, beside the tabs.)
  if (tabs.length > 1) out.push(`PHRASE CARD, adding a line: add_phrase adds to the tab of the country you give it: ${tabs.map((t) => `${t} for the ${CARD_TABS[t].language} tab`).join(", ")}.`);
  return out;
}

/** A phrase as Scout names it, for finding its line: lower case, letters and digits only */
const flatWords = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** The lines a name fits: those whose English or own words are it exactly; with none, those that hold it */
function linesNear<T extends { english: string; local: string }>(all: T[], want: string): T[] {
  const exact = all.filter((p) => flatWords(p.english) === want || flatWords(p.local) === want);
  return exact.length ? exact : all.filter((p) => flatWords(p.english).includes(want) || flatWords(p.local).includes(want));
}

/** Scout's arrange_my_phrases on a plan trip, whose card has a tab for each country (Dec 2026). With `country`, it works
 *  on that tab's lines; without, on the one tab a phrase fits, and when it fits lines on more than one tab the result
 *  says so and Scout asks (the screen takes one country's line off at a time). What is saved is what the phone saves for
 *  the same action (orderToSave). Taking a line off everyone's card keeps the card's rule: its adder and the trip's
 *  organizer, and only in so many words. The caller has checked that the person is on the trip. */
export async function arrangeOnTabs(input: { tripId: string; phrase?: unknown; action?: unknown; forEveryone?: unknown; country?: unknown }, me: { travelerId: string; displayName: string }): Promise<{ result: any; actionDescription?: string }> {
  const tripId = input.tripId, action = String(input.action);
  const want = flatWords(String(input.phrase || ""));
  if (!want) return { result: { error: "Which phrase?" } };
  const trip = await tripCardCountries(tripId);
  const tabs: CardCountry[] = trip.length ? trip : ["japan"];
  const named = (ts: CardCountry[]) => ts.map((t) => CARD_TABS[t].language);
  const asked = input.country === undefined || input.country === null || input.country === "" ? null : String(input.country);
  if (asked !== null && !(isCardCountry(asked) && tabs.includes(asked))) {
    return { result: { error: `This trip's card has no ${asked} tab. Its tabs: ${named(tabs).join(", ")}.`, tabs: named(tabs) } };
  }
  // (a line taken off everyone's card: only put_back can name it)
  const load = async (tab: CardCountry) => {
    const every = await tabLines(tripId, tab);
    return { every, all: every.filter((p) => !p.removedAt || action === "put_back") };
  };
  const nearOf = (all: TabLine[]) => linesNear(all, want);
  // (a country line to show is named by its English title: its second line is a paragraph, what the card says in English)
  const full = (p: TabLine) => (p.countryLine && p.script ? p.english : `${p.local} (${p.english})`);
  const short = (p: TabLine) => (p.countryLine && p.script ? p.english : p.local);
  const loaded = new Map<CardCountry, Awaited<ReturnType<typeof load>>>();
  for (const t of asked ? [asked as CardCountry] : tabs) loaded.set(t, await load(t));
  const listOf = (ts: CardCountry[]) => ts.flatMap((t) => loaded.get(t)!.all.map((p) => (ts.length > 1 ? `${CARD_TABS[t].language}: ` : "") + full(p)));
  let tab: CardCountry;
  if (asked) tab = asked as CardCountry;
  else {
    const fits = tabs.filter((t) => nearOf(loaded.get(t)!.all).length > 0);
    if (fits.length > 1) return { result: { error: `That fits lines on more than one tab of the card (${named(fits).join(", ")}): ask which tab they mean.`, tabs: named(fits) } };
    if (!fits.length) return { result: { error: "No phrase on the card fits that.", onTheCard: listOf(tabs) } };
    tab = fits[0];
  }
  const { every, all } = loaded.get(tab)!;
  const near = nearOf(all);
  if (near.length !== 1) {
    return { result: { error: near.length ? "More than one phrase fits — ask which they mean." : "No phrase on the card fits that.", onTheCard: listOf([tab]) } };
  }
  const hit = near[0];
  const forAll = !!hit.id && await mayRemoveForAll({ travelerId: me.travelerId, displayName: me.displayName }, { tripId, addedBy: hit.addedBy || "" });
  if (action === "remove" && forAll && input.forEveryone === true) {
    await prisma.tripPhrase.update({ where: { id: hit.id! }, data: { removedAt: new Date(), removedBy: me.displayName } });
    return { result: { done: true, tab: CARD_TABS[tab].language, phrase: full(hit), offEveryonesCard: true, say: "One short line: it's off the phrase card for everyone, and can be put back." }, actionDescription: `Off the phrase card: ${short(hit)}` };
  }
  if (action === "put_back" && hit.removedAt) {
    if (!forAll) return { result: { error: "Only the person who added it, or the trip's organizer, can put it back." } };
    await prisma.tripPhrase.update({ where: { id: hit.id! }, data: { removedAt: null, removedBy: null } });
    return { result: { done: true, tab: CARD_TABS[tab].language, phrase: full(hit), backOnEveryonesCard: true }, actionDescription: `Back on the phrase card: ${short(hit)}` };
  }
  const prefs = await phrasePrefsOf(me.travelerId, tripId);
  let { hidden } = prefs;
  // (the tab's order as the phone has it, every line of the tab in it, those taken off too)
  let order = tabOrder(every.map((p) => p.key), prefs.order);
  if (action === "remove") hidden = [...new Set([...hidden, hit.key])];
  else if (action === "put_back") hidden = hidden.filter((k) => k !== hit.key);
  else if (action === "move_to_top") { order = [hit.key, ...order.filter((k) => k !== hit.key)]; hidden = hidden.filter((k) => k !== hit.key); }
  else if (action === "move_to_bottom") { order = [...order.filter((k) => k !== hit.key), hit.key]; hidden = hidden.filter((k) => k !== hit.key); }
  else return { result: { error: "Say remove, put_back, move_to_top or move_to_bottom." } };
  await savePhrasePrefs(me.travelerId, tripId, { order: orderToSave(order, prefs.order), hidden });
  const words = { remove: "Taken off your phrase card", put_back: "Back on your phrase card", move_to_top: "First on your phrase card", move_to_bottom: "Last on your phrase card" }[action as "remove"];
  return {
    result: { done: true, tab: CARD_TABS[tab].language, phrase: full(hit), onlyTheirCard: true, say: "One short line: what changed, on their own card only, and on which tab. 'Put back' brings a removed one back.",
      ...(action === "remove" && input.forEveryone === true && !forAll ? { notForEveryone: "Only the person who added it, or the trip's organizer, can take it off everyone's card; it's off theirs." } : {}) },
    actionDescription: `${words}: ${short(hit)}`,
  };
}

/** A sounding-out with no brackets of its own. The card draws it inside brackets, so an aside in brackets nested there:
 *  "(Sin dung chaw dow fawng ah (dung rhymes with sung; dow rhymes with cow))" (Dec 17 2026). The aside becomes a
 *  sentence after the sounds, as the card's own lines have it ("Bow nyew? Bow rhymes with cow"). */
export const plainSound = (s: string): string =>
  s.replace(/\s*[(\[]\s*([^()\[\]]*?)\s*[)\]]/g, (_m, aside: string, at: number, all: string) => {
    if (!aside) return "";
    const before = all.slice(0, at).trimEnd();
    return `${!before || /[.?!]$/.test(before) ? "" : "."} ${aside.charAt(0).toUpperCase()}${aside.slice(1)}`;
  }).replace(/[()\[\]]/g, "").replace(/\s+/g, " ").trim();

/** Scout's change_phrase, a plan trip's only: the words or the sounding-out of one line to say, changed on everyone's
 *  card (Ken, Dec 17 2026, in Hanoi, when Scout said it could only add: "No. Why can't you change them. I will fix your
 *  code if you cannot."). The line is found as arrange_my_phrases finds it. Anyone on the trip may: it is one shared
 *  card, each change is a row that is never deleted, and `original` puts a line back as first written. A line with no
 *  sounding-out (one to show, or to find on a sign) is not changed here: its words are a paragraph or a sign's own.
 *  The caller has checked that the person is on the trip. */
export async function changeOnTabs(input: { tripId: string; phrase?: unknown; country?: unknown; pronunciation?: unknown; words?: unknown; original?: unknown }, me: { displayName: string }): Promise<{ result: any; actionDescription?: string }> {
  const tripId = input.tripId;
  const want = flatWords(String(input.phrase || ""));
  if (!want) return { result: { error: "Which phrase?" } };
  const trip = await tripCardCountries(tripId);
  const tabs: CardCountry[] = trip.length ? trip : ["japan"];
  const named = (ts: CardCountry[]) => ts.map((t) => CARD_TABS[t].language);
  const asked = input.country === undefined || input.country === null || input.country === "" ? null : String(input.country);
  if (asked !== null && !(isCardCountry(asked) && tabs.includes(asked))) {
    return { result: { error: `This trip's card has no ${asked} tab. Its tabs: ${named(tabs).join(", ")}.`, tabs: named(tabs) } };
  }
  const live = new Map<CardCountry, TabLine[]>();
  for (const t of asked ? [asked as CardCountry] : tabs) live.set(t, (await tabLines(tripId, t)).filter((p) => !p.removedAt));
  const looked = [...live.keys()];
  const fits = looked.filter((t) => linesNear(live.get(t)!, want).length > 0);
  if (fits.length > 1) return { result: { error: `That fits lines on more than one tab of the card (${named(fits).join(", ")}): ask which tab they mean.`, tabs: named(fits) } };
  const sayable = (ts: CardCountry[]) => ts.flatMap((t) => live.get(t)!.filter((p) => p.pronunciation).map((p) => `${ts.length > 1 ? `${CARD_TABS[t].language}: ` : ""}${p.local} (${p.english})`));
  if (!fits.length) return { result: { error: "No phrase on the card fits that.", onTheCard: sayable(looked) } };
  const tab = fits[0], tabName = CARD_TABS[tab].language;
  const near = linesNear(live.get(tab)!, want);
  if (near.length !== 1) return { result: { error: "More than one phrase fits: ask which they mean.", onTheCard: sayable([tab]) } };
  const hit = near[0];
  if (!hit.pronunciation) {
    return { result: { error: `"${hit.english}" is a line to show or to find on a sign: it has no sounding-out, and its words aren't changed here. To word it another way, add it again as they want it (add_phrase, anotherWay) and take the old one off (arrange_my_phrases, remove).` } };
  }
  const was = { local: hit.local, pronunciation: hit.pronunciation };
  const first = hit.id ? null : CARD_TABS[tab].everyday.find((p) => p.english === hit.english)!;
  let next: { local: string; pronunciation: string };
  if (input.original === true) {
    // (as first written: an everyday line's own words; an added line's from before its first change)
    const firstChange = hit.id ? await prisma.tripPhraseChange.findFirst({ where: { tripId, key: hit.key }, orderBy: [{ createdAt: "asc" }, { id: "asc" }], select: { wasLocal: true, wasPronunciation: true } }) : null;
    next = first ? { local: first.local, pronunciation: first.pronunciation } : { local: firstChange?.wasLocal || was.local, pronunciation: firstChange?.wasPronunciation || was.pronunciation };
    if (next.local === was.local && next.pronunciation === was.pronunciation) return { result: { unchanged: true, tab: tabName, english: hit.english, words: was.local, pronunciation: was.pronunciation, say: "One line: the card has it as first written already, and how it reads." } };
  } else {
    // (no em dashes on the card, whatever the model writes; one line)
    const clip = (v: unknown, n: number) => (typeof v === "string" ? v.replace(/\s*[—–]\s*/g, ", ").replace(/\s+/g, " ").trim().slice(0, n) : "");
    const words = clip(input.words, 200), sound = plainSound(clip(input.pronunciation, 300));
    if (!words && !sound) return { result: { error: "Give the new sounding-out (pronunciation), the new words (words), or original: true." } };
    // (a line to say is Latin letters on every tab, Vietnamese with its marks, and so is a sounding-out: Japanese or
    // Khmer writing here is the writing to show, which this does not change)
    const notLatin = /[\u3040-\u30ff\u3400-\u9fff\uff66-\uff9f\u1780-\u17ff\u19e0-\u19ff]/;
    if (notLatin.test(sound)) return { result: { error: "A sounding-out is plain Latin letters an English speaker can read aloud. Nothing was changed." } };
    if (notLatin.test(words)) return { result: { error: `A line to say on the ${tabName} tab is written in Latin letters${tab === "vietnam" ? ", as Vietnamese is" : ""}. Nothing was changed.` } };
    next = { local: words || was.local, pronunciation: sound || was.pronunciation };
    if (next.local === was.local && next.pronunciation === was.pronunciation) return { result: { unchanged: true, tab: tabName, english: hit.english, words: was.local, pronunciation: was.pronunciation, say: "One line: the card reads that way already." } };
  }
  const asFirst = !!first && next.local === first.local && next.pronunciation === first.pronunciation;
  if (hit.id) {
    // (a Vietnamese line to say is shown large as its own words: its writing follows them when it was them)
    const row = await prisma.tripPhrase.findUnique({ where: { id: hit.id }, select: { script: true, romaji: true } });
    const follow = tab === "vietnam" && !!row?.script && row.script === row.romaji && next.local !== was.local;
    await prisma.tripPhrase.update({ where: { id: hit.id }, data: { romaji: next.local, pronunciation: next.pronunciation, ...(follow ? { script: next.local } : {}) } });
  }
  await prisma.tripPhraseChange.create({ data: { tripId, key: hit.key, local: asFirst ? null : next.local, pronunciation: asFirst ? null : next.pronunciation, wasLocal: was.local, wasPronunciation: was.pronunciation, changedBy: me.displayName } });
  return {
    result: { changed: true, tab: tabName, english: hit.english, words: next.local, pronunciation: next.pronunciation, was: { words: was.local, pronunciation: was.pronunciation }, forEveryone: true,
      say: `One or two lines: what the card says now (the words, then how to sound them out, exactly as here), on Phrases, the ${tabName} tab, for everyone on the trip. A card shows it the next time it is opened.` },
    actionDescription: `Phrase card, ${hit.english}: ${next.local} (${next.pronunciation})`,
  };
}

/** One tab's keys as the phone orders them (frontend phraseOrder.ts cardOrder): the person's own order, then what they
 *  have not placed, in the tab's first order */
export function tabOrder(keys: string[], mineOrder: string[]): string[] {
  const here = new Set(keys);
  return [...mineOrder.filter((k) => here.has(k)), ...keys.filter((k) => !mineOrder.includes(k))];
}
/** What the phone saves when a person arranges one tab (frontend phraseOrder.ts orderToSave): the tab's new order, then
 *  every key they placed on another tab's card as they left it */
export function orderToSave(cardNow: string[], mineOrder: string[]): string[] {
  const now = new Set(cardNow);
  return [...cardNow, ...mineOrder.filter((k) => !now.has(k))];
}

/** Everything on a trip's Japanese card, in its first order: the everyday phrases, then those added on the trip (with
 *  removedAt for one taken off everyone's card). A line written for one country's card (TripPhrase.country, Dec 2026)
 *  is no part of it: Scout, Add's "already on the card" and Scout's tools see the Japanese card as they always did. */
export async function cardPhrases(tripId: string): Promise<{ key: string; id?: string; english: string; local: string; pronunciation?: string | null; script?: string | null; addedBy?: string; removedAt?: Date | null }[]> {
  const added = await prisma.tripPhrase.findMany({ where: { tripId, country: null }, orderBy: { createdAt: "asc" } });
  const changed = await everydayChanges(tripId);
  return [
    ...JAPAN_EVERYDAY.map((p) => ({ key: `core:japan:${p.english}`, english: p.english, ...asChanged(changed, `core:japan:${p.english}`, p) })),
    ...added.map((p) => ({ key: `p:${p.id}`, id: p.id, english: p.english, local: p.romaji, pronunciation: p.pronunciation, script: p.script, addedBy: p.addedBy, removedAt: p.removedAt })),
  ];
}

/** A person's whole order, with anything on the Japanese card they haven't placed yet after it. Every key they placed
 *  keeps its place: one on another country's card (Dec 2026: each country's card draws only its own lines), and one off
 *  everyone's card, which comes back where it was. (Before, rearranging the Japanese card kept only its own keys: a
 *  Vietnamese card put in order went back to its first order when its owner added a Japanese phrase.) */
export function wholeOrder(all: string[], prefs: PhrasePrefs): string[] {
  return [...prefs.order, ...all.filter((k) => !prefs.order.includes(k))];
}

/** A phrase just added goes first on the card of the person who added it; everyone else finds it at the bottom of
 *  theirs (Ken, Oct 13: "Anything added by one adds to bottom for others no matter where placed by the person adding
 *  it. It goes to top for the one who adds it.") */
export async function firstOnAddersCard(travelerId: string | undefined, tripId: string, phraseId: string, tab: CardCountry = "japan"): Promise<void> {
  if (!travelerId) return;
  const prefs = await phrasePrefsOf(travelerId, tripId);
  const key = `p:${phraseId}`;
  // (the tab the line is on: its other lines keep the places this person sees them in)
  const all = (await linesForAdd(tripId, tab)).filter((p) => !p.removedAt).map((p) => p.key);
  await savePhrasePrefs(travelerId, tripId, { order: [key, ...wholeOrder(all, prefs).filter((k) => k !== key)] });
}

const firstName = (s: string) => String(s || "").trim().split(/\s+/)[0].toLowerCase();
/** Off everyone's card: only the person who added the phrase and the trip's organizer (the Maybes rule — Ken, Oct 3:
 *  "It is for the person who added it and me") */
export async function mayRemoveForAll(who: { travelerId?: string; displayName: string }, phrase: { tripId: string; addedBy: string }): Promise<boolean> {
  if (firstName(phrase.addedBy) === firstName(who.displayName)) return true;
  const org = await prisma.tripMember.findFirst({ where: { tripId: phrase.tripId }, orderBy: { joinedAt: "asc" }, select: { travelerId: true } });
  return !!who.travelerId && org?.travelerId === who.travelerId;
}

/** The same phrase, letter for letter, ignoring case, punctuation, spacing and long-vowel marks ("chōshi" = "choshi") */
export function samePhrase(a: string, b: string): boolean {
  const flat = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  return !!flat(a) && flat(a) === flat(b);
}

/** The card as this person has it: their order first, anything new after in its first order */
export function arranged(all: string[], prefs: PhrasePrefs): string[] {
  const known = new Set(all);
  return [...prefs.order.filter((k) => known.has(k)), ...all.filter((k) => !prefs.order.includes(k))];
}
const KEY = /^(core:[a-z]+:[^\n]{1,80}|p:[\w-]{1,40})$/;
const clean = (v: unknown): string[] => (Array.isArray(v) ? [...new Set(v.filter((k): k is string => typeof k === "string" && KEY.test(k)))].slice(0, 300) : []);

/** A person's order with the lines that are first for them (TripPhrase.firstFor holds their first name) put first,
 *  when they have not placed those lines themselves. One they placed, anywhere, stays where they put it. */
export function withFirstFor(order: string[], name: string, lines: { id: string; firstFor: string[] }[]): string[] {
  const me = firstName(name);
  const mine = !me ? [] : lines.filter((l) => l.firstFor.some((n) => firstName(n) === me)).map((l) => `p:${l.id}`).filter((k) => !order.includes(k));
  return mine.length ? [...mine, ...order] : order;
}

export async function phrasePrefsOf(travelerId: string, tripId: string): Promise<PhrasePrefs> {
  const t = await prisma.traveler.findUnique({ where: { id: travelerId }, select: { preferences: true, displayName: true } });
  const p = (((t?.preferences as any) || {}).phrases || {})[tripId] || {};
  // (a line that is first for this person: Ken, Dec 2 2026, "only at the top of" one person's list)
  const firsts = t ? await prisma.tripPhrase.findMany({ where: { tripId, removedAt: null, firstFor: { isEmpty: false } }, orderBy: { createdAt: "asc" }, select: { id: true, firstFor: true } }) : [];
  return { order: withFirstFor(clean(p.order), t?.displayName || "", firsts), hidden: clean(p.hidden) };
}

export async function savePhrasePrefs(travelerId: string, tripId: string, next: { order?: unknown; hidden?: unknown }): Promise<PhrasePrefs> {
  const t = await prisma.traveler.findUnique({ where: { id: travelerId }, select: { preferences: true } });
  const prefs = (t?.preferences as any) || {};
  const all = prefs.phrases || {};
  const was = all[tripId] || {};
  const saved: PhrasePrefs = { order: next.order === undefined ? clean(was.order) : clean(next.order), hidden: next.hidden === undefined ? clean(was.hidden) : clean(next.hidden) };
  await prisma.traveler.update({ where: { id: travelerId }, data: { preferences: { ...prefs, phrases: { ...all, [tripId]: saved } } } });
  return saved;
}
