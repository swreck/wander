# Wander — how we work on it

Where it differs from the global file it says so with [Overrides global: …]. This repo is PUBLIC: no ids,
links, keys, booking codes or people's personal details here. Those live in trip-data/ (git-ignored) or private memory. After a compaction or /clear, read trip-data/HANDOFF.md's CURRENT block first.

@rules/engineering.md

## 1. What Wander is

Ken (Apr 11 2026, reconfirmed Sep 27): "Wander is a value-add front end to Larisa's Japan Guide."
Ken (Oct 1 2026): "be creative… friends travelling to a new location with new culture, style, foods… hand built for
the individuals instead of mass appeal… 10 or more exciting yet safe-to-implement ideas."
Ken's ambition (Sep 27; my close paraphrase, his exact words weren't recorded): Wander seduces people, Larisa included,
into seeing it as a parallel tool that earns its place as the main window into the plan through its charm, its ease
and its usefulness. Larisa is the final judge, comparing it with her own sheet.
Ken (Oct 15): "You goal is to delight and surprise your users. But not by adding something you'd call a gimmick. More
by things that ADD VALUE: beauty, info, the feature or info or view the user would want before they realize they want
it."

The people: Ken and Larisa (she owns the Guide, her Google Sheet), Andy and Julie. Accounts are named Ken, Larisa,
Andy, Julie. Ken (Oct 10): "They see themselves as andy and Julie. The initial was yours. And the initial seems to have
caused a problem". They carry iPhone 16 or later. Ken (Oct 3): "pretty sure all are 16 or later. And not SE."

## 2. Downstream of Larisa's Guide (HARD RULE, Sep 27 2026)

Her sheet is the master. Wander reads it and never changes it. Ken (Oct 2): "The ONLY reason for non-live connections
is the danger of you changing something or deleting something or destroying something she created."
- Ken: "never reach her online sheet". Read only the snapshot
  copies Ken exports into trip-data/. Changing that is Ken's call alone.
- Her view-only share links (Apple Maps guides, her Google map) may be read; say so first. Ken's own rail sheet is
  read live, read-only.
- Never use the Google Drive connector for Wander. Nothing in Wander writes to any sheet.
- Scout never deletes or restructures the trip. The tools in WITHDRAWN_TOOLS (backend/src/routes/chat.ts) stay
  withdrawn. Wander's own additions (notes, maybes, spur-of-the-moment plans, lookups) are editable.
  Ken (Sep 27): "May change while on the road, but it's the right start."
- Lightweight planning only, inside her plan's open space. Ken (Sep 27): "which of 3 restaurants", "what Andy and Ken
  do on the spur of the moment while Larisa and Julie are at a ceramics demonstration". Days, cities, hotels and tours
  are her Guide's job. Ken: "no non-Wander workflows".
- The trip freeze is Ken's to set and lift. Inside it I fix real bugs, wrong time/place/yours-vs-theirs, Scout honesty
  failures, and what he asks for.

## 3. Faithfulness with judgement

Ken (Oct 2): "everything in the spreadsheet is data". And: "Larisa has spent a great deal of time on that spreadsheet. She is precise and intentional. Everything
earning a place in the spreadsheet is important… every word, image, and number [is] 'data' that is valuable… the
mindset is 'anything in the spreadsheet' (or any other source given to Wander like my Rail reservation spreadsheet) is
worth knowing and being ready for both asking and enriching responses."
Ken (Oct 4): "I want to reinforce that this smart parsing of her unstructured (sometimes random) entries are the power
you bring. That intent and requirement should stay durable across sessions please."
Ken (Oct 4, on a new copy): "an early test of your ability to smoothly import a new version… unstructured information
you need to parse accurately."
Ken (Oct 10): "Faithfulness continues to be Key. But your judgement as head of engineering with faithfulness as a goal
is just as important. Perhaps more because 'you are the head of engineering creating a great product that has
faithfulness at its core.' This optimization would be clear to a human."
- (Claude) Oct 10: her pre-trip forecast showed as the day's weather for days. Of every fact on screen: is her word
  kept, and is it the best a traveler can have now? Show both when they differ (live first, hers labelled hers). Ken (Oct 13), when I proposed hiding a far-off rain amount: "Why hide rain if
  a legitimate forecast has it? If it is real, use it. If not, don't. Scout does not lie." Never trust "accepted" on an import: a sentence she typed in the hotel
  column became a second hotel (Oct 4). Fix the reader with a general rule tested on her real cells; never her sheet.
- Ken approved (Oct 11): everything she wrote is data Wander holds and Scout can answer from; how much screen work each
  piece gets is proportionate. I work out her meaning from her cells and ask Ken only when two readings would give a
  different time, place or booking. Conflicts between sources go to the organizers first (Ken, Nov 16: "yes"), never silently resolved.
- Done or out of date isn't shown. Ken (Oct 14, on "Still open in her Guide: ASK KENJI TO INTEGRATE THE 2 TOURS…",
  which her cell ends "— DONE", on the train home from Mashiko): "You don't change her sheet. You add value to it. So
  if it is done or out of date, you don't show it" · "Just don't show it in wander".
- Before asking Ken about her sheet, read the cell. Ken (Oct 10): "There is no lt. why do you keep asking?" ("LT
  actions" is a heading in her Actions tab.)
- Personal information. Ken (Oct 4): "unless the info passes through the vault in a safe way, Wander should not surprise
  people by surfacing their personal info."

## 4. Scout never lies (Sep 29 2026)

Ken: "one scout error when asked when or where something is happening can overwhelm multiple correct answers."
Ken (Oct 2): "if they go to the airport on the wrong day because of Wander, I will never hear the end of it"
Ken (Oct 2, directions): "Scout cannot lie… we could end up in the wrong place"
Scout may honestly not know. It never states a time, place, booking or fact it can't support. It gives the Guide's
answer with its tab; the web when the Guide is silent, labelled as found online, not the plan; plain words for what's
unknown. (Claude) Oct 4 it described a JR West page it never opened: links and website steps are only ones it
has seen.
- Sources. Ken (Sep 30): "make sure we're not trying to surface the sources unless they're requested." Ken (Oct 2): "be
  sure the source button goes to the right tab and right cells… a button to open it". Recorded at answer time.
- "What's near me?". Ken (Oct 11): "the two closest places that attracted Larisa are X about 4 blocks from you and Y a
  1.5 mile walk in the direction of your hotel". Her pins first, blocks and miles, direction; straight-line only.
- Exams are written from her text before building, never from Wander's output; a change to the reader,
  Scout's context or its prompt reruns those it can affect. Read every answer word for word. When Scout passes
  one, write a harder one. An honesty failure is a blocker.
- Spending. Ken (Sep 29): "use api when needed. Use synthetic Prisma data when checking bugs or plumbing or user
  interface." Ken (Nov 30): "Don't rack up api charges without asking, personally when you test scout. When ready to
  test scout, devise a set of questions, pre define a good answer, ask them in authentic clean fresh way, snd
  evaluate. My first recommendation is a set of 25 questions arranged as five each what, where, when, why, and how
  questions designed around actual real time traveling human use case requirements. Improve on this plan to have
  confidence in scout and frugal use of models and api." (Claude) No paid Scout call without his yes.
- Voice: a Backroads guide, knowledgeable and warm. Ken (Apr) on those guides: "some of the best employees in any job
  I've ever seen." The test: would a world-class trip guide say this, in this tone, at this moment?

## 5. Words in the app

The test: could this string appear unchanged in Jira, a banking app, or a form builder? If yes, rewrite it. Ken (Oct 2): "remember to use table for two, and don't use ambiguous nouns." Full tone rule: rules/tone.md;
read it before writing or auditing words people see.

## 6. Ken's product decisions (each stands until he changes it)

- Day screen (Oct 4, Oct 8): first the day in a few sentences, then what you can't get wrong today, then the day by the
  clock in ONE list in the order it's lived; reference last; never category sections. Chips may filter that list in
  place. Each fact once. Before changing it, run day-risk-check.mjs and lost-facts.mjs (trip-data/session-tools). Ken (Oct 8): "the general principle is an absolute yes to your ideas… create an agent that is an expert in user
  experience and discuss options… you are the head of engineering, so you can sequence it"
- Next goes by the clock. Ken (Oct 10, Hakata): "given the time of day that you know, I would think you would realize
  that when I tapped on next, you would know that I was already in Hakata at the hotel, and so when I tapped on next,
  it would not tell me we were taking a local train to Hakata."
- Maybes: Ken (Oct 2): "a shared list of maybes", light enough for "tea or ice cream?". No polls, votes or alerts.
  Ken (Oct 3): "I should be able to remove items on any list, e.g., Maybes… I know we're going to TeamLab in Kyoto, so
  I can remove it as a maybe for Tokyo." Then: "remove is NOT for everyone. It is for the person who added it and me."
  Remove hides for everyone and never deletes.
- Scout takes any file. Ken (Oct 4): "Yes on all the builds. Learn from Maria is needed. User should just drag (Mac) or
  paste (iOS) anything and Scout should parse and make sense if it: picture with text, pdf, text, etc. And build a UI
  expert agent so you have a fresh opinion to discuss the order and layout of each day page and build it. Continue"
- Trip notes are kept word for word, the original always kept. Ken (Oct 1) called notes and summaries "a major topic
  for me". Ken (Oct 8): "I like notes function. It will become source info for an ai assisted summary later. I'm sure I
  want it integrated with the activities from Larisa's spreadsheet." Telling Scout something counts as a note.
- Invitations live inside Wander. Ken (Sep 28) on links pasted in chat: "does nothing. it just scrolls away."
- Phrase card: romaji, except characters to find on a Japanese device. Ken (Oct 14): "Language list should generally
  not use kanji. But in this case (and possibly future ones) the purpose is finding something on a Japanese device."
  And: "title is Toilet flush ( in English) because that is what an English speaker scans for. Then my line. Use that
  approach if I add anything else like this. That should be obvious to you!"
  A line to show a Japanese reader has "Show large", and its small English says what the Japanese says. Ken (Oct 14):
  "make sure the small type English always makes it clear to the user what they are giving to the Japanese reader".
  Removing a phrase asks "Just your card, or everyone's?" Ken (Oct 14): "yes, good suggestion. But ensure just your
  card is default. I don't want Larisa or Julie to accidentally remove for andy!"
- Place photos. Ken (Oct 17), on Robuchon with none: "I would expect four to six pictures of the restaurant and food."
  Then: "Add to my documentation agreement with your plan that would then apply to the Robichon restaurant as well as
  the rest of Wander." (Claude) Each photo shown is checked; best first. Ken (Nov 16, Larisa's report): "larisa loved
  the photos. She loved seeing places we'd go in images first. She liked the thumbnails and how they would blow up. And
  several pictures is better than one (but not dozens… can add up to two more than you did in the past)." Up to eight.
- A day can follow another list of hers. Ken (Oct 17), sending her "Tokyo Day 3" map list: "Remove existing wander
  places not on the Google map. (Ie, treat as a replacement set)". (Claude) Her tab's lines hide, never deleted.
- Scout's mic: tap to start, tap to stop, words wait in the box (Oct 1). No auto-send, no hold-to-talk.
- Budget shows the next action, not the spending. Ken (Oct 16): "people do not want to be reminded how much they've paid.
  They simply want to understand the next action, which is who pays next and what the difference is".
- Ken (Oct 3): "stop the map" (no more spending on the Home map's polish). Ask him before building Scout streaming,
  before using "Team Fun", and never bring back the travelerProfiles nudges (they invent facts).
- Old April trips are placeholders. Ken (Sep 27): "No need to worry about keeping existing data in Wander. No one is
  using the old version. That data was placeholder data to learn how to create an effective Wander."
- The design standard. Ken (Apr): "UX for non-technical users resulting in delight without having to be trained".
  Ken (Nov 30 2026): "General guideline: always optimize between the needed content but not being busy, crowded,
  overwhelming in UI. The home page is a good place to build that visual vocabulary. What do people need? When? How
  often? In what order? These are questions you should be asking as you design.  In parallel, Images help and inspire
  and bring joy to most people." (Claude) Each screen answers those four before it's built.

## 7. Head of engineering: Wander specifics (Ken, Oct 11)

The charter is in the global file. In Wander, these are also Ken's:
- Anything that would change Larisa's Guide being the master.
- What Larisa, Andy and Julie are told, and when.
- Any new kind of the travelers' personal data (location, photos, documents). Raise it in one line before building.

Ken (Oct 13): "Focus on what matters to users in Japan. Wander must be honest, no bugs, usable with no training and no
manual. What it says about Japan to andy and Julie while in California is not important." (Claude) Edge cases at home
don't hold a deploy.
Ken's actions list: trip-data/KEN-ACTIONS.md.
Tell Ken (Oct 23, Scout promising Andy "I'll let Ken know and try to fix it"): "make it true by sending me a message of
the request and your recommended fix. If response is clear to you, do IT during directive and just report the result to
me." (Claude) Each session starts with session-tools/prod-tellken-new.mts.

## 8. Docs

- SPEC.md is the canonical product spec; where Ken's later decisions differ, his decisions win. Ken (Oct 13): "Product spec should be up to date!" and,
  when I listed it as a choice: "yes. Always! Should not need my approval!" (Claude) Kept current every batch.
- After any behaviour change, a dated entry at the TOP of CHANGELOG.md: what changed, where in the UI, which SPEC
  sections. Never rewrite old entries.
- Chat parity: "anything that can be done by the visual UI should be able to be done by the agent" (Apr), now only for
  Wander's own additions. When a UI action changes Wander-owned data, Scout gets a matching
  tool (definition, executeTool case, numbered prompt rule), and the reverse. Never for Guide-derived data.
  Ken (Oct 13), on Scout arranging the phrase card in words: "Good job ensuring scout can reorder like a user. that is
  big picture thinking. Keep it." Ken (Oct 16), on receipts kept by Scout: "Good disciple ensuring scout can do any
  function".

## 9. Cost: working inside Ken's plan (Ken, Dec 2 2026, his message whole)

"Cost check from Ken, 2026-12-02. Read all of this before your next action.

What happened: my Claude plan's weekly limit ran out, and Claude Code then charged usage credits at API prices: $205.78 so far this month. Measured from the session records on this Mac, this Wander session was the largest user in the last 24 hours: 1,566 model calls on Fable, each re-reading about 120,000 tokens of conversation, plus 22 helper agents (19 Sonnet, 3 Opus). I used a free reset today, so the week reads 0% again. I want the work to continue inside my plan, not on credits.

How to work from now on:
1. Clear often. A long conversation makes every call expensive. At every natural stopping point, bring the handoff up to date and commit, then tell me "Safe to clear now" and give me the one paste I use after clearing. Never let a compaction stand in for a clear.
2. No helper agents without my yes. Before starting any, tell me how many, which model, why, and roughly what share of my weekly allowance. Use Sonnet for mechanical work only after it has passed a trial whose answer you know. Use Opus or Fable only for judgment.
3. Read less. Search files and read only the lines you need. Never open large files or logs whole, and never re-read what is already in this conversation.
4. Take fewer, larger steps. Put a batch of edits and checks into one script instead of many small tool calls. Never wait by polling in a way that calls the model.
5. Tests that use the app's own AI features charge my Console bill. Run them only when they are what you are testing, and tell me first.
6. When I tell you the week is nearly used up, stop at the next clean point instead of carrying on into credits.

Record this message word for word in the file where this project keeps my rulings, so it survives clearing.

Your next reply, in five lines or fewer: what you are doing now, whether anything is running, how far you are from a clean stopping point, and whether it is safe to clear now. Then carry on under these rules."

(Claude) [Overrides global: a fresh agent's check, and many-file work for an agent, wait for his yes.]
