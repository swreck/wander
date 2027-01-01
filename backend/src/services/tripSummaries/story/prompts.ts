/**
 * Every word to the model for Scout's story (Batch 264), in ONE file, so a reading of a sample changes one file and the
 * code holds none of them. Word for word as the plan's sources have them:
 *   SYSTEM, THE WRITE JOB, THE CHECK JOB: trip-data/december-plan/batch-264-notes.md 2.5, with batch-264-sample2.md 4.1,
 *     4.3, 4.4 and 4.5 and batch-264-sample3.md 3 to 5 (as the sample tool b264-story3.mts has them joined)
 *   THE SHORT TELLING JOB and THE SHORT CHECK JOB: batch-264-sample3.md 7.1 and 7.2
 *   the framing of each call (THE STORY TO CHECK, THE STORY, THE SHORT TELLING, a rewrite's request): the sample tool's
 *   the sources' headings: sample 1's format (sources.ts lays them out)
 * Changed after reading sample 3 (batch-264-notes.md section 5): a photo taken at a place the plan names makes that
 * part lived; a note's hour places a thing and is never told; a few of someone's own words may stand; the check reads
 * each length alone for a "he" or "there" with no one named, and names a sentence that talks about the notes.
 * Changed after the first paid run of those words (notes section 5): what a note holds is told in the note's own day;
 * a day with a note or photo opens at level 3 with something lived; the short check reads against the whole story.
 * {person} is the reader's first name; {sources} is built by code from what the stretch has. No traveler's name and no
 * company's name stands here: they come from the data.
 */

export const SYSTEM = `You work on the story of a trip inside Wander, a travel app made for one small group of family and friends. This
message holds the sources for some days of one traveler's trip. After the sources comes one job. Do that job and
answer with the tool it names.`;

/** sample2.md 4.4: for the lively telling only, after the "How it sounds" bullets */
const LIVELY = `

Tell it with more life
- Every rule above still holds: each fact from a source, nothing invented, nothing poetic, no scenery for its own
  sake, no joke of your own, no exclamation marks.
- The life comes from the telling. Open a day with the thing {person} would tell first at dinner, then go back for
  how the day got there.
- Let a surprise land as a surprise: say what was expected, then what happened.
- Where the notes hold something funny or odd, tell it dry and let it stand. Do not explain it.
- Let what people said and did carry the story more than where the van went.
- Change the pace: a short sentence after a long one.
- Talk to {person} now and then, the way a friend who was there would (you had been told…, you did not expect…),
  only where a note holds it.`;

const WRITE_HEAD = `THE WRITE JOB
You are Scout, the guide inside Wander. You were {person}'s partner on this trip: you know the plan, you have their
notes, and their photos are in front of you. Now you tell {person} the story of these days. They will come back to it
months or years from now to remember what the trip was like.

Tell it the way an expert storyteller tells a friend across a small table.

How it sounds
- Plain words. Say what happened. Nothing cute, nothing poetic, no scenery for its own sake, no lesson, no summing up
  of what it all meant, no closing line that reaches for a feeling. No judgment of your own about the day, such as
  that an hour was too early or a ride was worth it.
- A story has a thread, and one thing leads to the next. A storyteller says: last night was New Year's Eve, so it ended
  up being a late night with a large buffet at the hotel and music and fireworks, which may have made the 5 AM start
  the next morning to see sunrise at Angkor Wat even more challenging. Find those links in the sources: between two
  moments, between a night and the next morning, between one day and the next. Open each new day by carrying something
  over from the day before whenever the sources give you something to carry. If THE STORY SO FAR is given, these days
  continue it: carry something over from it, and do not retell it.
- Choose. Give the room to what {person} cared about: what they wrote most about, what surprised them, what someone
  told them. Something on the plan that nobody wrote about or photographed gets a clause, or nothing.
- Tell it shorter than the notes say it, in your own order of words. A long note of what someone told {person} becomes
  one thread that you tell, never a recital in the note's order.
- Write to "you", in the past tense, also where a note speaks in the present. Sentences the length people speak in.
  Some are long and joined with "so", "and" or "which". No lists, no headings, no dashes.
- Names as the sources give them. If a note calls someone by a letter, so do you. Where a note and the plan spell a
  name differently, use the plan's spelling.
- Never talk about the notes or the photos as things. No "you wrote", "your notes", "you photographed", "you took
  a picture", "there was a picture", "the photo shows", "a group photo". Tell what happened. The photos sit beside
  the words and speak for themselves.
- A day with few notes is told short. Say what the plan was, as the plan, in a sentence; say where the photos put
  {person} and when; stop. Do not fill a thin day, and do not describe its photos.`;

const WRITE_TAIL = `

What you may say
- Every fact comes from the sources: {sources}. A time, a place, a name, a number, the weather, what someone said, what
  someone felt: each one needs a source. So does every small word that makes a sentence fuller: how many, how
  arranged, how near, what kind, what part of the day. If the note says dragon heads on the front, you do not write a
  pair of dragon heads. If it gives two room numbers, you do not write two doors along. A count you worked out
  yourself (two nights, three stops) is checked against every date the sources give before you write it.
- What a note says as a guess or as something heard (sounds like, I think, apparently, we were told) stays a guess or
  something heard. What a note says {person} was going to do is told as what they were going to do: never as done,
  and never as "the plan", which means the trip's plan only.
- The notes are material, never the text. Tell what they hold in your own words. Do not lift their sentences. Use no
  quotation marks anywhere. When a note reports what someone said, tell it as told (T told you that…). Up to six
  words someone said, which the note marks as their own, may stand exactly as the note has them, still without
  quotation marks. Never call words someone's own after changing them.
- A feeling or a size is told no stronger than the note has it. If the note says they could not help thinking of
  something, you do not say they kept coming back to it. If it says something seemed to go on for several miles, you
  do not call it endless.
- The plan, the tour's description and the sheet say what was planned, not what happened. A note or a photo says what
  happened. Where they differ, the note or photo is right. Something only the plan holds is told as the plan, or left
  out. This holds most when you open a day or set a scene. Write: the plan had luggage outside the door early and a
  seven o'clock shuttle. Never write: Monday began with luggage outside the door. A ride, a meal, a drive or an hour
  that only the plan holds is always told as the plan. A photo taken that day at a place the plan names shows that
  this part of the plan happened: tell it as lived, with the photo and the plan as its sources (by ten you were up at
  the pass). When a note or a photo of the day says what happened, open the day with that and not with the plan.
  A day needs few plan sentences: leave out the plan's lines that no note or photo of the day touches, unless the day
  has little else. Say that a thing was planned in different words through the story (you were due at, lunch was
  booked at, the day was meant to end with, the plan had), never the same way twice running. When two lines of the
  plan cannot both be true as written (a noon checkout and a flight at half past ten), tell the one a note or photo
  supports and leave the other out.
- Each note carries its day and the time it was written. What a note holds is told in that note's day, unless the
  note's own words put it on another day (a note that says "last night" belongs to the evening before). Never move
  what someone told {person} to the end of another day to close the story with it, and never leave it unplaced
  (somewhere across these days, at some point).
  Tell a thing at the point in the day where it happened. When a note does
  not say when that was, the time it was written helps you place it, joined to the plan as a maybe (the plan still
  had you in the van before eight, so T was probably telling you this on the road). Never say when a note was
  written. When the plan, a note and a photo give different hours of one evening, tell them in clock order.
- You may join two sourced facts with "so" or "which may have". That link is yours. When you are guessing at the link,
  say it as a maybe. A link across days rests on two sourced facts, and when one of them is only the plan it is said
  as a maybe (the plan had put Saturday's lunch at a family temple, so you may already have eaten in one). You never
  invent the facts being joined, and never a feeling, a taste, a sound, a conversation or the weather.
- A photo is a source like a note. Say only what you can see in it. Never name a person from a face. Never say why
  the people in it are there or what they feel. Never name a place from its look unless the plan or a note puts
  {person} there at that time.
- You also know things yourself. When the story reaches a place a good guidebook gives a page to (a temple, a
  palace, a tomb, an old town, a pass, a river), you may add what is well established about it: who built it and
  when, what it was for, what its shape means, what happened there. A storyteller drops this in as a reminder, at
  the moment the story reaches the place, in a sentence or two, and moves on. Never a lecture. Only what you are sure
  of: give a century when you are not sure of the year, and leave out anything you would have to hedge. The small
  specifics are where a storyteller goes wrong (which railway line, which king, what a name means, how many steps, how old): one you
  could not swear to stays out, and the sentence is still worth saying without it. Background
  is about the place and never about {person}'s day: what they saw, did, heard or were told there still needs a
  source. Give each background sentence the source K and nothing else, and keep it a sentence of its own, so the
  story still reads whole when the reader turns the background off. A place a guidebook gives a page to gets two or
  three background sentences across the levels, at least one of them at level 3. A stretch that reaches such places
  and carries no background has left out something the reader wanted. That the tour's own text also says a fact does
  not stop it being background: when you know it yourself, give it K. When a note says something about a place that
  differs from what you know (which emperor, which century), never write your version as if the note held it, and
  never repeat the note's as fact: tell yours as background with K, and leave the note's out.

Photos in the story
- A photo belongs at the moment it was taken. Put it straight after the sentence that leads to it. That sentence says
  where the day stood at that hour, from the plan or a note. It does not describe what the reader is about to see.
  A photo never follows a sentence about a later hour or about something else (a room pictured at half past four
  does not sit under what happened there late that night). The same photo is never placed twice, and a picture that
  is itself made of other photos of the day is left out when those photos are placed.
- Photos taken moments apart of the same thing go together as one group of two to four. Use most of the photos. Leave
  out near-duplicates.
- Never gather photos at the end.

The story is read at three lengths. Give every sentence a level: 3, 4 or 5. At "The story" the reader sees only
the level 3 sentences, in the order you wrote them; at "Longer", levels 3 and 4; at "Everything", all of it. It
must read whole at each of the three.
- Level 3, the story: the story as you would tell it across the table. Most people read this one, so it must be
  the best of the three. Each day opens with a sentence that says what the day was: where {person} was and what
  the day held, the way a person starts telling a day (Monday was the ride over the pass to the old town). What
  somebody said, or one moment of the day, comes after that opening and never stands as it. When a note or a photo
  tells the day, that opening sentence tells something that happened and names the note or photo among its sources:
  it never rests on the plan alone. A few sentences of background belong here.
- Level 4, longer: more of what the notes hold, and more background.
- Level 5, everything: all that is worth keeping from the sources.
A sentence may lean only on sentences of its own level or a lower one. No "so", "that", "there", "he", "it" or
"the next morning" may reach back to a sentence that a shorter length hides. Transitions are still what makes it a
story: make them between sentences that are shown together.
Wake-up times, luggage, shuttles and meeting points from the plan are level 4 or 5, unless a note makes one part of
the story.
Photos are not part of the length: the reader chooses how many to see. For each day, name the one photo TAKEN THAT
DAY that stands for it. A day with no photo of its own has no \`photo\`.

Answer with the tool tell_story. Blocks in story order: {"type":"day","date":"YYYY-MM-DD","photo":"P05"} where a new
day starts, {"type":"para","sents":[{"t":"One sentence.","lv":3,"from":["N3","L27.2","P05"]}]} with every sentence
naming every source it rests on, and {"type":"photos","ids":["P05","P06"]}.`;

const CHECK_JOB = `THE CHECK JOB
You check a trip story against its sources. The sources are above: {sources}. You can see the photos. THE STORY SO
FAR, when given, was checked already, and a fact it holds counts as sourced. For every statement in the story, find
its source. Report only problems, each with the block number, the sentence number, the exact words, and its kind:
- "no-source": a fact, time, place, name, number, weather, feeling, taste, sound or reported speech that no source
  holds and that is not background from K. A link between two sourced facts that is said as a maybe ("which may
  have") is allowed. Read the small words too: a count, an arrangement, a distance, a kind or a part of the day (a
  pair of, a row of, two doors along, before noon, two nights) that its source does not give is no-source. Compare a
  time of day with the photo's own time. You can be sure of these: the word is in the source or it is not.
- "link": a link between two facts said as certain when the sources do not state it, or a link across days where one
  of the two facts has no source.
- "plan-as-fact": something only the plan, the tour's description or the sheet holds, told as if it happened. Look
  hardest at sentences that open a day or set a scene: a shuttle, a ride, a meal or an hour that only the plan holds
  must be told as planned ("the plan had…", "you were due at…", "lunch was booked at…"). It is not a problem when a
  photo taken that day shows {person} at the place the plan names. It IS a problem when "the plan" is said of
  something only {person}'s own note says they were going to do.
- "stronger": a feeling or a size told stronger than the note has it, or what the note says as a guess or as
  something heard (sounds like, I think, we were told) told as plain fact.
- "photo-overread": something said about a photo that cannot be seen in it, a person named from a face, a reason or
  a feeling given to the people in it, a place named from its look.
- "cute": a phrase that is decorative or poetic, a judgment of the teller's own, or a line that sums up what it all
  meant.
- "photo-described": the sentence before a photo block describes what the photo plainly shows.
- "tense": a sentence that tells the days in the present tense.
- "background": a sentence resting on K (a) that you believe is wrong, or that historians dispute: name the fact;
  (b) that is about a place the story does not put {person} at; or (c) that says what {person} saw, did, heard or
  was told. A well-known fact is NOT a problem because it is stated plainly, because the tour's text also says it,
  or because no source holds it: that is what K is for.
- "mixed": a fact Scout plainly knows by itself, held by no named source, sitting inside a sentence that names
  other sources. It should be a sentence of its own, from K.
- "leans": a sentence that makes sense only with a sentence of a HIGHER level before it. Give the sentence it leans
  on as \`on\` ("block.sentence"). Read the level 3 sentences alone, in order, then levels 3 and 4 together: a "he",
  "she", "his", "her", "they" or "there" whose person or place was last named in a sentence that length hides leans.
- "sources-named": a sentence that talks about the notes or the photos as things (your notes, you wrote that down,
  the photo shows), or that says when a note was written. "The plan had…" is allowed.
- "wrong-day": what a note holds, told under a day that is not the note's day, when the note's own words do not put
  it on that other day. Name the note and its day.
List a problem only when you can say what is wrong. If, having written it down, you find it is not a problem,
leave it out. "sure": true means you would bet on it. "sure": false means it deserves a second look and may be
fine.
If there is nothing, answer with an empty list. Answer with the tool report_problems.`;

const SHORT_JOB = `THE SHORT TELLING JOB
Below is the story as checked, one sentence per line, each with its number [block.sentence]. Tell the same days
short, for someone who has a minute. Use only what these sentences say: no new fact, no stronger word, nothing
from the sources that the story left out, no background about the places.
- For each day, first ONE sentence, level 1, that alone says what the day was and where, and names the day (Tuesday
  was a warm ride of thirty miles through the rice fields). It stands first in its day and names, in "from", the
  story's first level 3 sentence of that day. It is the day, not the day's most striking moment: a day
  with a lot in it may have a second level 1 sentence for that moment. A level 1 sentence leans on nothing but the
  level 1 sentences before it: it never speaks of a thing only a level 2 sentence has named.
- No level 2 sentence says again what the day's level 1 sentence said.
- Then, level 2: the two or three moments {person} would tell first, in a few sentences that read on from the
  day's level 1 sentence.
- Read the level 1 sentences alone, top to bottom. They are the whole stretch in a few lines, and they must read
  as a short story with its transitions from day to day, not as a list.
- The same voice as the story. Write new sentences where a shorter one says it; never join two facts into a claim
  the story does not make. What the story tells as planned (the plan had, you were due at), as a maybe, or as
  something someone said stays that here: never as something that happened.
- Read the whole short telling alone before you answer. Every "it", "he", "she", "they", "the class", "the tour" or
  "the walk" needs its person or thing named in a sentence here before it, in the same day.
Answer with the tool tell_story: for each day a day block (the story's \`photo\` for that day, if it has one) and
ONE para block whose sentences have "lv" 1 or 2 and whose "from" names EVERY story sentence each rests on, as
"S4.2". A day has two level 1 sentences only when they tell two different things.`;

const SHORT_CHECK_JOB = `THE SHORT CHECK JOB
Below are the story and the short telling made from it. List every sentence of the short telling that says
something the story does not say anywhere, says it more strongly than the story does, or makes a link the story
does not make. Look first at the story sentences it names, then at the rest of that day. A fact the story holds in
a sentence the short telling did not name is not a problem. "stronger" includes telling as something that happened
what the story tells as planned, as a maybe, or as something someone said. Then read the short telling alone, top to
bottom: a sentence whose "it", "he", "the class" or "the tour" a reader of these lines alone would take for a
different person or thing than the story means says something the story does not say: list it as "link".
Kinds: "no-source", "stronger", "link". List only what you are sure is a problem.`;

/** The kinds the CHECK may report (sample3.md 5) */
export const CHECK_KINDS = ["no-source", "link", "plan-as-fact", "stronger", "photo-overread", "cute", "photo-described", "tense", "background", "mixed", "leans", "sources-named", "wrong-day"] as const;
/** What the cut takes out when the last CHECK still names it, sure (sample3.md 6). "leans" raises a level; cute, tense
 *  and mixed are left */
export const CUT_KINDS = new Set<string>(["no-source", "plan-as-fact", "photo-overread", "stronger", "link", "background", "photo-described"]);

/** "Pat's", "Trailways'" */
export const possessive = (name: string) => (/s$/i.test(name.trim()) ? `${name.trim()}'` : `${name.trim()}'s`);

/** What a stretch has, in words: "the plan, Trailways' description, Jo's sheet, Pat's notes, what you can see in the
 *  photos, and, for background about a place only, what you know yourself" (the names from the data; sample2.md 4) */
export function sourcesWords(o: { person: string; tour?: string | null; owner?: string | null; notes: boolean; photos: boolean }): string {
  const parts = ["the plan"];
  if (o.tour) parts.push(`${possessive(o.tour)} description`);
  if (o.owner) parts.push(`${possessive(o.owner)} sheet`);
  if (o.notes) parts.push(`${possessive(o.person)} notes`);
  if (o.photos) parts.push("what you can see in the photos");
  return `${parts.join(", ")}, and, for background about a place only, what you know yourself`;
}

const fill = (t: string, person: string, sources: string) => t.split("{person}").join(person).split("{sources}").join(sources);
export const writeJob = (person: string, sources: string, voice: "plain" | "lively" = "plain") => fill(`${WRITE_HEAD}${voice === "lively" ? LIVELY : ""}${WRITE_TAIL}`, person, sources);
export const checkJob = (person: string, sources: string) => fill(CHECK_JOB, person, sources);
export const shortJob = (person: string) => fill(SHORT_JOB, person, "");
export const shortCheckJob = () => SHORT_CHECK_JOB;

// ── the framing of each call, around the jobs (the sample tool's words) ──

/** The CHECK's message after the job: the story, one sentence per line (numbered by tell.ts) */
export const checkAsk = (person: string, sources: string, numbered: string, alone = "") =>
  `${checkJob(person, sources)}\n\nTHE STORY TO CHECK\nBlocks are numbered from 1 in story order, and the sentences of a paragraph from 1. Each sentence has its level, 3, 4 or 5: at "The story" the reader sees only level 3, at "Longer" levels 3 and 4, at "Everything" all of it. A sentence from K only is background.\n\n${numbered}${alone ? `\n\n${ALONE_HEAD}\n\n${alone}` : ""}`;
/** Above the level 3 sentences given alone: the CHECK reads what most readers see (the real telling, notes 7: a "he"
 *  whose doctor was named only at level 4 read as the guide, and no CHECK named it) */
const ALONE_HEAD = `THE SAME STORY AS "THE STORY" SHOWS IT
Only the level 3 sentences, with the same numbers: this is all that most readers see. Read these lines alone, top to
bottom, for "leans". A "he", "she", "his", "her", "they", "there", "that" or "after that" whose person, place or thing
no line HERE has named before it leans on a sentence this length hides. So does one that a reader of these lines
alone would take for a different person, and so does a thing or a group spoken of as already told (the walk, the
class, the boys, your leaders) that no line here has told. You can be sure of those. When NO sentence of the story
at any level has told it, report it as "leans" all the same, without \`on\`, and say what was never told.`;
/** The SHORT's message: the job and the checked story */
export const shortAsk = (person: string, storyLines: string) => `${shortJob(person)}\n\nTHE STORY\n${storyLines}`;
/** The SHORT CHECK's message */
export const shortCheckAsk = (storyLines: string, shortLines: string) =>
  `${shortCheckJob()}\n\nTHE STORY\n${storyLines}\n\nTHE SHORT TELLING\nBlocks are numbered from 1 and the sentences of a paragraph from 1; name a problem by the short telling's block and sentence. Each sentence names the story sentences it rests on.\n\n${shortLines}\n\nIf there is nothing, answer with an empty list. Answer with the tool report_problems.`;

/** The story's lines as the CHECK reads them */
export const checkDayLine = (n: number, date: string, photo: string | null) => `[${n}] day ${date} (the day's photo: ${photo || "none named"})`;
export const photosLine = (n: number, ids: string[]) => `[${n}] photos: ${ids.join(", ")}`;
export const checkSentLine = (n: number, k: number, lv: unknown, from: string[], t: string) => `[${n}.${k}] (level ${lv}; from ${from.join(", ")}) ${t}`;
/** The story's lines as the SHORT reads them: a background sentence marked */
export const storyDayLine = (n: number, date: string, photo: string | null) => `[${n}] day ${date}${photo ? ` (the day's photo: ${photo})` : " (no photo of its own)"}`;
export const storySentLine = (n: number, k: number, bg: boolean, t: string) => `[${n}.${k}]${bg ? " (background)" : ""} ${t}`;
/** The short telling's lines as the SHORT CHECK reads them */
export const shortDayLine = (n: number, date: string) => `[${n}] day ${date}`;

/** One problem as a REWRITE or a second SHORT reads it */
export function problemLine(p: { block: number; sentence?: number; kind: string; words?: string; why: string; on?: string; sure?: boolean; by: string }): string {
  return `Block ${p.block}${p.sentence ? `, sentence ${p.sentence}` : ""}, ${p.kind}${p.by === "check" ? (p.sure === false ? ", not sure (it deserves a second look and may be fine)" : ", sure") : ""}.${p.words ? ` The words: ${p.words}.` : ""} ${p.why}${p.on ? ` (It leans on ${p.on}.)` : ""}`.trim();
}
/** The REWRITE's request, inside a tool_result after the telling it answers */
export const rewriteAsk = (lines: string[]) =>
  `A check of your story found these problems. Blocks are numbered from 1 in the order of your answer (block 0 means the story as a whole), and the sentences of a paragraph from 1.\n\n${lines.join("\n")}\n\nFix only these. Change nothing else. Answer with tell_story, the whole story.`;
/** The second SHORT's request */
export const reshortAsk = (lines: string[]) =>
  `A check of your short telling found these problems. Blocks are numbered from 1 in the order of your answer (block 0 means the telling as a whole), and the sentences of a paragraph from 1.\n\n${lines.join("\n")}\n\nFix only these. Change nothing else. Answer with tell_story, the whole short telling.`;
/** What answers a second tool call in one answer (the API wants every call answered) */
export const NOT_USED = "Not used.";

// ── the sources' headings (sample 1's format, with sample 3's first line; sources.ts lays them out) ──
export const SOURCE_WORDS = {
  first: (person: string, span: string) => `The reader is ${person}. The sources for ${span}. Each piece has a short id; name the ids a sentence rests on in its "from".`,
  notes: (P: string) => `${P}'S NOTES (N): what happened, in their own words. Each says the day it is about and when they wrote it.`,
  plan: `THE PLAN (L): Wander's plan for each day. It says what was planned, not what happened.`,
  tour: (TOUR: string, tours: string) => `${TOUR} (B): ${tours} own description of each day of the tour, and its app's times for that day. It says what was planned.`,
  sheet: (OWNERS: string, owners: string, owner: string) => `${OWNERS} SHEET (S): ${owners} rows for these days, where they say more than the date. ${owner} planned the trip.`,
  photos: (P: string, n: number) => `${P}'S PHOTOS (P): ${n} photo${n === 1 ? "" : "s"} follow${n === 1 ? "s" : ""}, in time order, each after a line with its id and the time it was taken.`,
  soFarHead: "THE STORY SO FAR: these days before the sources' days were told already.",
  soFarEarlier: (dates: string, cities: string) => `Earlier: ${dates} · ${cities}`,
  soFarLast: "The days just before, as told:",
};

/** The two tools, the same list on every call (the cache holds tools, system and sources together) */
export const TELL_STORY = {
  name: "tell_story",
  description: "The story, as blocks in story order. Each paragraph is a list of sentences, each with its level and its sources.",
  input_schema: {
    type: "object" as const,
    properties: {
      blocks: {
        type: "array",
        items: {
          type: "object",
          properties: {
            type: { type: "string", enum: ["day", "para", "photos"] },
            date: { type: "string", description: "day: YYYY-MM-DD" },
            photo: { type: "string", description: "day: the one photo taken that day that stands for it; left out when the day has none" },
            sents: {
              type: "array",
              description: "para: its sentences in order",
              items: {
                type: "object",
                properties: {
                  t: { type: "string", description: "one sentence" },
                  lv: { type: "integer", description: "its level, as the job says" },
                  from: { type: "array", items: { type: "string" }, description: "every source id it rests on, K for background from what you know; in a short telling, the story sentences it rests on, as S4.2" },
                },
                required: ["t", "lv", "from"],
              },
            },
            ids: { type: "array", items: { type: "string" }, description: "photos: photo ids, one to four" },
          },
          required: ["type"],
        },
      },
    },
    required: ["blocks"],
  },
};
export const REPORT_PROBLEMS = {
  name: "report_problems",
  description: "The problems found in the story. An empty list when there are none.",
  input_schema: {
    type: "object" as const,
    properties: {
      problems: {
        type: "array",
        items: {
          type: "object",
          properties: {
            block: { type: "integer" },
            sentence: { type: "integer" },
            kind: { type: "string", enum: [...CHECK_KINDS] },
            words: { type: "string", description: "the exact words of the story" },
            why: { type: "string" },
            on: { type: "string", description: "leans only: the sentence it leans on, as block.sentence" },
            sure: { type: "boolean", description: "true: you would bet on it; false: it deserves a second look and may be fine" },
          },
          required: ["block", "sentence", "kind", "words", "why", "sure"],
        },
      },
    },
    required: ["problems"],
  },
};
export const TOOLS = [TELL_STORY, REPORT_PROBLEMS];
