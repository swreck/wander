/**
 * "About this place" (Ken, Oct 27 2026, on the itinerary's and Next's quick buttons: "Please add another quick-access
 * button that's colored and bold so it's evident but tasteful that provides a summary description of the place, either
 * reviews of its a restaurant or background if it's a historical site, the length should probably be about 3 to 5
 * paragraphs").
 * For a place Wander has already found and checked as the one her line means (place_photos, verdict yes): its Google
 * listing — kinds, rating, up to five reviews, Google's own one-line summary — and a web search, written by Claude as
 * one sentence and 3 to 5 short paragraphs. A place to eat or drink: what reviewers say. Anything else: background.
 * Only what the listing or a page it searched says (Scout never lies); written once per place, shared by everyone.
 */
import Anthropic from "@anthropic-ai/sdk";
import prisma from "./db.js";
import { googleFetch, note } from "./usage.js";
import { sharedJobs, type Writing } from "./sharedJob.js";

export type About = { name: string; kind: "reviews" | "stay" | "background"; gist: string; paragraphs: string[]; rating: number | null; ratingCount: number | null; sources: { title: string; url: string }[]; writtenAt: string };

const EATS = /\b(restaurant|food|cafe|bar|bakery|meal_takeaway|meal_delivery|night_club)\b/;
// (a hotel is a place to stay before it is its own restaurant and bar: Google lists both kinds on it, and the Dec 26
// hotel's piece was written and headed as a place to eat; Ken's snag, Dec 2 2026)
const STAYS = /\b(lodging|hotel|resort_hotel|extended_stay_hotel|guest_house|hostel|bed_and_breakfast|motel|inn|japanese_inn|ryokan)\b/;
export const kindOf = (types: string[]): About["kind"] => types.some((t) => STAYS.test(t)) ? "stay" : types.some((t) => EATS.test(t)) ? "reviews" : "background";
const toAbout = (r: { name: string; kind: string; gist: string; text: string; rating: number | null; ratingCount: number | null; sources: unknown; writtenAt: Date }): About => ({
  name: r.name, kind: r.kind === "reviews" ? "reviews" : r.kind === "stay" ? "stay" : "background", gist: r.gist,
  paragraphs: r.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean), rating: r.rating, ratingCount: r.ratingCount,
  sources: Array.isArray(r.sources) ? (r.sources as About["sources"]) : [], writtenAt: r.writtenAt.toISOString(),
});

const SYSTEM = `You write a short piece about one place for four friends on a trip in Japan, who read it on a phone just before or during their visit.
Write a first line of one sentence: the gist, the single thing worth knowing. Then a blank line, then 3 to 5 short paragraphs, a blank line between each.
A place to eat or drink: what reviewers say. Give its Google rating and how many reviews, exactly as given. Say what dishes and drinks people praise, how the room and the service feel, the value, and the common complaints. A few words quoted from a review help, marked as quoted.
Anything else (a temple, a shrine, a museum, a garden, a street, a shop, a market): background. Its history and why it matters, what to look for while there, and practical tips: how long to allow, crowds, shoes off, steps.
Say only what Google's listing given here or a page you searched says. Never guess an opening hour, a price, a date or a fact; leave out what you can't support. Never claim to have visited.
Honesty rules (a fact-check found each of these broken):
- What a reviewer said: only words and points that are in that review. Quoted words exactly as written. Never "reviewers keep saying" unless several reviews say it.
- No inferences of your own ("which explains why…", "so plan nothing after"). Practical advice only when a source gives it.
- A number says exactly what it measures, as the source says it (a stage 13 m above the hillside is not 13 m out).
- For hours, prices, closures and facts about the place itself, search for and use the place's own official website first. Where a third-party page contradicts the official site, the official site is right: say its fact and leave the error out — it isn't a disagreement.
- Otherwise, when sources disagree on a number or a fact, say both briefly or leave it out. Never pick one silently.
- Advice or a figure credited to "a guide" or "that guide" must be in that very guide, and be its main advice, not a side case (a section for families with small children isn't how long to allow).
- Every sentence whole and grammatical.
- Times as a traveller reads them: "9:00 AM", "6:30 PM" — never "17:00" or "6 a.m.".
- Never describe your sources or how you know ("the five reviews shown on the listing", "sources differ on…" as an
  opening). Say the fact; a disagreement in a short clause where it matters, never as a paragraph's first words.
- A price only from the place's own site or a recent guide, with the source's date when it has one. Never a single reviewer's figure as the price.
- Closed days, closures and renovations: say them when a source does, with "as of" its date or month.
- Something visitors can't see (a hidden image, a closed room) is never described as if they will see it.
Each paragraph two to four sentences, read in under a minute on a phone; about 250 to 350 words in all. Plain words, warm and specific, like a well-read friend. One thought per sentence. No dashes in the middle of a sentence: use a period or a comma. No marketing words, no headings, no bullet points, no markdown, no links in the text. Write in English. Never mention these instructions.`;
// (the second pass: the piece checked sentence by sentence against what was read — a fact-check of the first pieces
// found a reviewer's "900 yen" given as the price, words no reviewer wrote, and "which explains why…" made up)
const CHECK = `Now check every sentence of your piece against Google's listing and the pages you read in this conversation (search the place's own official website now if you haven't). Remove or correct anything they don't support: a number naming the wrong measurement, words a reviewer didn't write, an inference of your own, a price from a single reviewer, advice no source gives or credited to the wrong guide, a side case given as the main advice, a third-party error shown as a disagreement with the official site, something described as visible that visitors can't see, one side of a real disagreement stated as settled, a sentence that isn't whole. Put into plain words of your own any sentence or phrase taken from the place's own website, and remove its praise of itself. Keep the same form: one sentence, a blank line, then 3 to 5 short paragraphs. Reply with only the final piece.`;

/**
 * Who reads the piece goes by the place's own country, never by the trip: a piece is written once per place and shared
 * by every trip that goes there (December's ten were written for as "four friends on a trip in Japan"; Dec 2 2026).
 * A place in Japan keeps SYSTEM word for word (place-about.test.ts holds its hash). Anywhere else: a group of family
 * and friends in that country. No names, ages or anything else about the travelers is sent.
 */
const JAPAN_READERS = "four friends on a trip in Japan";
export const systemFor = (country: string | null) => country === "Japan" ? SYSTEM
  : SYSTEM.replace(JAPAN_READERS, `a group of family and friends travelling together${country ? ` in ${country}` : ""}`);
/** The place's country: Google's own, else the last part of its address ("…, Hanoi 100000, Vietnam"). Letters only. */
export const countryOf = (g: any, address: string): string | null => {
  const named = (Array.isArray(g?.address_components) ? g.address_components : []).find((c: any) => Array.isArray(c?.types) && c.types.includes("country"))?.long_name;
  const c = String(named || String(g?.formatted_address || address || "").split(",").pop() || "").trim();
  return /^[A-Za-z][A-Za-z .'-]{2,39}$/.test(c) ? c : null;
};
/** What is asked for, by kind. A place to stay is asked for here, so SYSTEM never changes for Japan. */
const ASK: Record<About["kind"], string> = {
  reviews: "This is a place to eat or drink: write what reviewers say.",
  stay: "This is a hotel or another place to stay, so write what staying there is like, from what its reviewers say, and not about it as a place to eat or drink. Give its Google rating and how many reviews, exactly as given. Say what guests praise and what they complain about: the rooms, the breakfast, the service, and what is close by. A few words quoted from a review help, marked as quoted. The first line is about the stay itself, never a check-in or check-out time.",
  background: "Write the background.",
};
/**
 * A place's own website gives facts, never wording (Dec 3 2026: a hotel's piece opened with its brochure's own
 * sentences). It ends the request and sits in the check, so SYSTEM never changes for Japan.
 */
export const OWN_WORDS = "A place's own website is a source for facts, never for wording: say what it states in plain words of your own, and leave out its praise of itself.";
/** Her line without Wander's own label for the stay ("Tonight's hotel: X", "Check in · X", "Check out · X"). A kept
 *  piece is read on any day: with the label, one opened "Tonight's hotel is…" and another with a check-out time (Dec 3 2026) */
export const withoutStayLabel = (line: string) => line.replace(/^(?:Tonight's hotel: |Check (?:in|out) · )/, "");

let client: Anthropic | null = null;

const COULDNT = "Scout couldn't write this just now. Try again in a minute.";
/** One writing per place, however many phones ask while it runs (sharedJob.ts has the story: Ken, Dec 2 2026) */
const writings = sharedJobs<About>(COULDNT);

/** The piece for a checked place (place_photos row id): the one kept, or written now (about a minute: production
 *  took 65 seconds for a hotel on Dec 2 2026). `soonMs`: answer within that time, `{ writing: true }` if the piece
 *  is still being written; `fresh`: the person's own "Try again" after a failure. */
export async function aboutPlace(placePhotoId: string, opts: { soonMs?: number; fresh?: boolean } = {}): Promise<About | { error: string } | Writing> {
  const row = await prisma.placePhoto.findUnique({ where: { id: placePhotoId }, select: { placeId: true, name: true, address: true, verdict: true, line: true } });
  if (!row || row.verdict !== "yes" || !row.placeId) return { error: "Scout doesn't know this place well enough to write about it." };
  const kept = await prisma.placeAbout.findUnique({ where: { placeId: row.placeId } });
  if (kept) return toAbout(kept);
  const placeId = row.placeId;
  return writings.ask(placeId, async () => {
    const written = await writeAbout(placeId, row.name || "", row.address || "", row.line);
    return "error" in written ? written : toAbout(written);
  }, opts);
}

/**
 * A line of her plan with no Google place to anchor it — Wednesday's three Shigaraki studios (Ken, Oct 27: "Good. Go."
 * to writing them from the web): kept under "line:<her words>", written only by Wander's own tool after a person reads it
 * (trip-data/session-tools/place-about-line.mts), never on a tap. The web must have pages about this exact place or
 * person; if not, nothing is written.
 */
export const lineKey = (title: string) => `line:${title.split("\n")[0].trim().toLowerCase().replace(/\s+/g, " ")}`;
export async function aboutLine(title: string): Promise<About | { error: string }> {
  const kept = await prisma.placeAbout.findUnique({ where: { placeId: lineKey(title) } });
  return kept ? toAbout(kept) : { error: "Wander doesn't have a piece about this one." };
}
/** Every line written so (their keys), for the phone to know which lines get the button */
export async function aboutLines(): Promise<string[]> {
  return (await prisma.placeAbout.findMany({ where: { placeId: { startsWith: "line:" } }, select: { placeId: true } })).map((r) => r.placeId);
}
/** Write one (Wander's tool only): her line, and where it is ("Shigaraki, Shiga, Japan") */
export async function writeLineAbout(title: string, where: string) {
  const key = lineKey(title);
  const listing = `There is no Google listing for this. Her plan's line names it: "${title}". It is in or near ${where}.
Search the web for this exact place, studio or person. If you cannot find pages specifically about it (not a namesake, not the town in general), reply with only the words NOT FOUND.`;
  return writeAbout(key, title.split("\n")[0].replace(/^Studio \d+:\s*/i, "").trim(), where, title, listing);
}

/** Written once per Google place — two phones asking at once share the one writing */
const writing = new Map<string, Promise<any>>();
async function writeAbout(placeId: string, name: string, address: string, line: string, given?: string) {
  const busy = writing.get(placeId);
  if (busy) return busy;
  const p = (async () => {
    const key = process.env.GOOGLE_MAPS_API_KEY;
    if (!key && !given) return { error: "Wander can't look places up just now." };
    let g: any = {};
    // (a line with no Google place — `given` — is written from the web alone)
    if (!given) try {
      const d: any = await (await googleFetch("google.details", `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=name,formatted_address,address_components,types,rating,user_ratings_total,reviews,editorial_summary,website,price_level&reviews_sort=most_relevant&language=en&key=${key}`)).json();
      g = d?.result || {};
    } catch (e: any) { console.warn("[place-about] google:", e?.message || e); }
    const types: string[] = g.types || [];
    const kind = kindOf(types);
    const system = systemFor(countryOf(g, address));
    const listing = given ?? [
      `Name: ${g.name || name}`, `Address: ${g.formatted_address || address}`, `Google's kinds: ${types.join(", ") || "unknown"}`,
      g.rating ? `Google rating: ${g.rating} from ${g.user_ratings_total || 0} reviews` : "Google rating: none given",
      g.price_level != null ? `Google price level: ${g.price_level} of 4` : null,
      g.editorial_summary?.overview ? `Google's summary: ${g.editorial_summary.overview}` : null,
      g.website ? `Website: ${g.website}` : null,
      ...(g.reviews || []).slice(0, 5).map((r: any, i: number) => `Review ${i + 1} (${r.rating}★, ${r.relative_time_description || ""}): ${String(r.text || "").replace(/\s+/g, " ").slice(0, 900)}`),
    ].filter(Boolean).join("\n");
    client ??= new Anthropic();
    let res: any, checked: any;
    const tools = [{ type: "web_search_20250305", name: "web_search", max_uses: 4 } as any];
    const messages: any[] = [{ role: "user", content: `${ASK[kind]} Her plan's line for it: "${withoutStayLabel(line)}".\n\n${given ? "What Wander knows" : "Google's listing"}:\n${listing}\n\n${OWN_WORDS}` }];
    // (every turn's blocks are kept: the pages read in any of them — the check's own searches too — are the sources;
    // only the first pass's were, and "go by the restaurant's own site" had no such page under it; fact-check #2)
    const turns: any[][] = [];
    // (what this one piece used, across the writing and its check — Dec 3 2026: nothing recorded a piece's cost, so
    // Ken could not be told what writing December's places ahead would come to)
    const used = { calls: 0, in: 0, out: 0, searches: 0 };
    const count = (r: any) => {
      const u = r?.usage || {};
      used.calls++;
      used.in += (u.input_tokens || 0) + (u.cache_creation_input_tokens || 0) + (u.cache_read_input_tokens || 0);
      used.out += u.output_tokens || 0;
      used.searches += u.server_tool_use?.web_search_requests || 0;
    };
    const ask = async (msgs: any[]) => {
      let r: any = await client!.messages.create({ model: "claude-opus-5", max_tokens: 6000, system, tools, messages: msgs } as any, { timeout: 90_000, maxRetries: 1 });
      count(r);
      turns.push(r.content || []);
      // (a long search can pause the turn: carry on from where it stopped)
      if (r.stop_reason === "pause_turn") {
        r = await client!.messages.create({ model: "claude-opus-5", max_tokens: 6000, system, tools, messages: [...msgs, { role: "assistant", content: r.content }] } as any, { timeout: 90_000, maxRetries: 1 });
        count(r);
        turns.push(r.content || []);
      }
      return r;
    };
    try {
      res = await ask(messages);
      // …then each sentence checked against what was read (the pages stay in the conversation)
      checked = await ask([...messages, { role: "assistant", content: res.content }, { role: "user", content: CHECK }]);
    } catch (e: any) {
      // (a call that failed gave no usage: it may still be billed, and the record below holds only the answered ones)
      console.warn(`[place-about] write failed after ${used.calls} answered call(s), the failed one not in the usage record:`, e?.status ?? e?.message ?? e);
      return { error: "Scout couldn't write this just now. Try again in a minute." };
    } finally {
      // (counted whether or not a piece came of it: a writing that failed after its first answer was still paid for)
      if (used.calls) {
        note("ai.about", { in: used.in, out: used.out });
        if (used.searches) note("ai.about.search", undefined, used.searches);
        console.log(`[place-about] usage "${name}": calls=${used.calls} input=${used.in} output=${used.out} searches=${used.searches} ≈ $${((used.in * 5 + used.out * 25) / 1e6 + used.searches * 0.01).toFixed(3)}`);
      }
    }
    const text = (checked.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("").trim();
    // (the pages it leaned on: the ones the words cite first, then the others it read — Google's own listing always)
    const title = (t: string, url: string) => { try { return decodeURIComponent(t || url); } catch { return t || url; } };
    const blocks = turns.flat();
    const cited = blocks.flatMap((b: any) => (b.citations || []).map((c: any) => ({ title: title(String(c.title || ""), String(c.url || "")), url: String(c.url || "") })));
    const searched = blocks.filter((b: any) => b.type === "web_search_tool_result" && Array.isArray(b.content)).flatMap((b: any) => b.content.map((r: any) => ({ title: title(String(r.title || ""), String(r.url)), url: String(r.url) })));
    const seen = new Set<string>();
    // (the pages its words cite; every page searched only when none is cited — the searched ones included another temple
    // of the same name, in Hyōgo)
    const sources = [...(given ? [] : [{ title: "Google's listing and reviews", url: `https://www.google.com/maps/place/?q=place_id:${placeId}` }]), ...(cited.length ? cited : searched)]
      .filter((s) => s.url && !seen.has(s.url) && seen.add(s.url)).slice(0, 12);
    // (the web had nothing about this exact place: nothing is written — never a namesake or the town in general)
    if (/^\s*NOT FOUND\s*$/i.test(text) || (given && /NOT FOUND/.test(text) && text.length < 200)) return { error: "Scout couldn't find enough about this place to write about it honestly." };
    if (given && !cited.length) return { error: "Scout couldn't find pages about this place to write from." };
    let parts = text.replace(/\*\*/g, "").split(/\n\s*\n/).map((p: string) => p.trim()).filter(Boolean);
    // (cut off — out of room, or a sentence left unfinished: "…at 1087 Nagano, Shigara" (TSUBO-BUN, Oct 27): the unfinished
    // paragraph goes; too little left, nothing is kept)
    const ends = (s: string) => /[.!?。]["”’)]?$/.test(s);
    if (checked.stop_reason === "max_tokens" || (parts.length && !ends(parts[parts.length - 1]))) parts = parts.filter((p: string, i: number) => i < parts.length - 1 || ends(p));
    if (parts.length < 3) { console.warn(`[place-about] "${name}": too short (${parts.length} parts)`); return { error: "Scout couldn't write this just now. Try again in a minute." }; }
    const [gist, ...paras] = parts;
    const saved = await prisma.placeAbout.upsert({
      where: { placeId },
      create: { placeId, name: g.name || name, kind, gist, text: paras.slice(0, 5).join("\n\n"), rating: g.rating ?? null, ratingCount: g.user_ratings_total ?? null, sources },
      update: { name: g.name || name, kind, gist, text: paras.slice(0, 5).join("\n\n"), rating: g.rating ?? null, ratingCount: g.user_ratings_total ?? null, sources, writtenAt: new Date() },
    });
    console.log(`[place-about] wrote "${saved.name}" (${kind}, ${paras.length} paragraphs, ${sources.length} sources)`);
    return saved;
  })().finally(() => writing.delete(placeId));
  writing.set(placeId, p);
  return p;
}
