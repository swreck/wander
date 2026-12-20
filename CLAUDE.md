# Wander — how we work on it

This repo is PUBLIC: no ids,
links, keys, booking codes or people's personal details here. Those live in trip-data/ (git-ignored) or private memory. After a compaction or /clear, read trip-data/HANDOFF.md's CURRENT block first.

@rules/engineering.md

## 1. What Wander is

Ken (Apr 11 2026, reconfirmed Sep 27): "Wander is a value-add front end to Larisa's Japan Guide."
Ken (Oct 1 2026): "be creative… friends travelling to a new location with new culture, style, foods… hand built for
the individuals instead of mass appeal… 10 or more exciting yet safe-to-implement ideas."
Ken's ambition (Sep 27; my paraphrase, his words weren't recorded): Wander seduces people, Larisa included,
into seeing it as a parallel tool that earns its place as the main window into the plan by charm, ease and usefulness. Larisa is the final judge, comparing it with her sheet.
Ken (Oct 15): "You goal is to delight and surprise your users. But not by adding something you'd call a gimmick. More
by things that ADD VALUE: beauty, info, the feature or info or view the user would want before they realize they want
it."

Ken (Dec 4 2026), on the seven home after Jan 1 keeping Vietnam and Cambodia on Home's map: "This is not just true, and
exactly what you should execute on, but it is a principle that I thank you for reminding me. This is small customer
software. Everyone's experience can be different. I realize that with the apparently completely unsuccessful Easter eggs
in Japan for Andy and Julie, I don't know why, but I don't think they ever saw anything. I wanna bring that back and
wander for all the new people, but I also want to remember that we can make this for 10 separate individual people and
making their experience better should be a priority." (Claude) Each screen: whose trip is it today?
Ken (Dec 8 2026): "Invitation: only countries the person visits on there own invitation. That's part of our agreed
"personalize (for charm) when appropriate" guideline." (Claude) I had titled it with the trip's whole name.

The people and their account names: Ken, Larisa (she owns the Guide, her Google Sheet), Andy, Julie. Ken (Oct 10): "They see themselves as andy and Julie. The initial was yours. And the initial seems to have
caused a problem". iPhones. Ken (Oct 3): "pretty sure all are 16 or later. And not SE."

## 2. Downstream of Larisa's Guide (HARD RULE, Sep 27 2026)

Her sheet is the master. Wander reads it and never changes it. Ken (Oct 2): "The ONLY reason for non-live connections
is the danger of you changing something or deleting something or destroying something she created."
- Ken: "never reach her online sheet". Read only the snapshot
  copies Ken exports into trip-data/.
- Her December sheet is read live. Ken (Dec 3 2026), sending its link: "It's the promised start of the Larisa
  spreadsheet. For you, it is READ ONLY. Never write or edit unless you have specific written instructions from me."
  Detail: memory, reference_december_sheet.
- Ken (Dec 3 2026, night): "Only the spreadsheet is definitive, and one note is more a planning place, so when they differ you should
  assume the spreadsheet is correct". (Claude) What only OneNote holds waits for her sheet.
- Her view-only share links (Apple Maps guides, her Google map) may be read; say so first. Ken's own rail sheet is
  read live, read-only.
- Never use the Google Drive connector for Wander. Nothing in Wander writes to any sheet.
- Scout never deletes or restructures the trip; WITHDRAWN_TOOLS (routes/chat.ts) stay withdrawn. Wander's own
  additions are editable.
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
- (Claude) Oct 10, her old forecast shown as the day's weather: keep her word, and show the best fact now (live first,
  hers labelled). Ken (Oct 13), when I proposed hiding a far-off rain amount: "Why hide rain if
  a legitimate forecast has it? If it is real, use it. If not, don't. Scout does not lie." Never trust "accepted" on an import (Oct 4, a sentence
  in her hotel column became a hotel): fix the reader, tested on her real cells.
- Ken approved (Oct 11): all she wrote is data Wander holds and Scout answers from, with screen work in proportion. I work out her meaning from her cells and ask Ken only when two readings give a different time, place or booking. Conflicts between sources go to the organizers first (Ken, Nov 16: "yes"), never silently resolved.
  Ken (Dec 20 2026), asked whose plan a morning in her sheet was: "Since I have the same source as you do of Larisa's spreadsheet and Larisa's  onenote, I have no way of knowing anything about what [that family] is doing tomorrow if the information is not in those files, but I think the value add of your recognizing the lack of clarity is simply that it is likely an option for them" (Claude) What
  her sheet leaves unclear isn't his to settle: Wander shows it as an option. (Whole: KEN-ACTIONS.)
- Airline emails: rules/airline-emails.md.
- Done or out of date isn't shown. Ken (Oct 14, on "Still open in her Guide: ASK KENJI TO INTEGRATE THE 2 TOURS…",
  which her cell ends "— DONE"): "You don't change her sheet. You add value to it. So
  if it is done or out of date, you don't show it" · "Just don't show it in wander".
- Before asking Ken about her sheet, read the cell. Ken (Oct 10): "There is no lt. why do you keep asking?"
- Personal information. Ken (Oct 4): "unless the info passes through the vault in a safe way, Wander should not surprise
  people by surfacing their personal info."

## 4. Scout never lies (Sep 29 2026)

Ken: "one scout error when asked when or where something is happening can overwhelm multiple correct answers."
Ken (Oct 2): "if they go to the airport on the wrong day because of Wander, I will never hear the end of it"
Ken (Oct 2, directions): "Scout cannot lie… we could end up in the wrong place"
Scout may honestly not know. It never states a time, place, booking or fact it can't support. It gives the Guide's
answer with its tab; the web when the Guide is silent, labelled as found online, not the plan; plain words for what's
unknown. (Claude) Links and website steps only from pages it has opened (Oct 4, JR West).
- Sources. Ken (Sep 30): "make sure we're not trying to surface the sources unless they're requested." Ken (Oct 2): "be
  sure the source button goes to the right tab and right cells… a button to open it".
- "What's near me?" (Ken, Oct 11): rules/screens.md, its end, before changing it.
- Scout's exams: rules/deploy-and-tests.md, "Scout's exams". An honesty failure is a blocker.
- Spending. Ken (Sep 29): "use api when needed. Use synthetic Prisma data when checking bugs or plumbing or user
  interface." (Claude) No paid Scout call without his yes. His Nov 30 plan for testing Scout, whole:
  rules/deploy-and-tests.md, "Tests".
- Voice: a Backroads guide, knowledgeable and warm. Ken (Apr) on those guides: "some of the best employees in any job
  I've ever seen." The test: would a world-class trip guide say this, in this tone, at this moment?

## 5. Words in the app

The test: could this string appear unchanged in Jira, a banking app, or a form builder? If yes, rewrite it. Ken (Oct 2): "remember to use table for two, and don't use ambiguous nouns." Full tone rule: rules/tone.md;
read it before writing or auditing words people see.

## 6. Ken's product decisions (each stands until he changes it)

- Day screen (Oct 4, Oct 8): first the day in a few sentences, then what you can't get wrong today, then the day by the
  clock in ONE list in the order it's lived; reference last; never category sections. Chips may filter that list in
  place. Each fact once. Detail and Ken's Oct 8 yes: memory, project_day_screen_rule.
- Next goes by the clock. Ken (Oct 10, Hakata): "given the time of day that you know, I would think you would realize
  that when I tapped on next, you would know that I was already in Hakata at the hotel, and so when I tapped on next,
  it would not tell me we were taking a local train to Hakata."
- Maybes are gone. Ken (Dec 17 2026): "Remove "maybes."  It was never well designed and never useful. And the pages
  are too busy and ugly and confusing." (Claude) Off every screen, every trip (Batch 217). Still no polls, votes or
  alerts. Earlier rulings: memory, superseded_rulings.
- Scout takes any file (Ken, Oct 4) and April's trips (Ken, Sep 27): rules/screens.md.
- Trip notes are kept word for word, the original always kept. Ken (Oct 1) called notes and summaries "a major topic
  for me". Ken (Oct 8): "I like notes function. It will become source info for an ai assisted summary later. I'm sure I
  want it integrated with the activities from Larisa's spreadsheet." Telling Scout something counts as a note.
- Invitations live inside Wander. Ken (Sep 28) on links pasted in chat: "does nothing. it just scrolls away."
- Phrase card (Ken, Oct 14): rules/tone.md, "The phrase card": read before changing it.
- Place photos, and a day that follows another list of hers: rules/screens.md, before changing either.
- Documents (Ken, Dec 13 2026): rules/documents.md, before any change.
- Scout's mic: tap to start, tap to stop, words wait in the box (Oct 1). No auto-send, no hold-to-talk.
- Budget shows the next action, not the spending. Ken (Oct 16): "people do not want to be reminded how much they've paid.
  They simply want to understand the next action, which is who pays next and what the difference is".
- Ken (Oct 3): "stop the map" (no more spending on the Home map's polish). Ask him before building Scout streaming,
  before using "Team Fun", and never bring back the travelerProfiles nudges (they invent facts).
- The design standard. Ken (Apr): "UX for non-technical users resulting in delight without having to be trained".
  Ken (Nov 30 2026): "General guideline: always optimize between the needed content but not being busy, crowded,
  overwhelming in UI. The home page is a good place to build that visual vocabulary. What do people need? When? How
  often? In what order? These are questions you should be asking as you design.  In parallel, Images help and inspire
  and bring joy to most people." (Claude) Each screen answers those four before it's built.
  Ken (Dec 12 2026), on the weather page: "It is the first Ux Larisa has loved. So learn from it, characterize it, and
  record that in the project files to influence future work." (Claude) The pattern: memory,
  project_weather_page_pattern.
  Ken (Dec 17 2026), his yes to reworking the day page and Home: "Yes to tidying with before and after. I consider
  this Ux optimization and best practices for beauty and delight. Not "tidying." I say that to raise your standards
  and rigor." (Claude) Screen work is judged for beauty and delight; he
  sees before and after first.
  Ken (Dec 17 2026): "If you can't test for Ux quality I have to keep looking for ugly confusing
  things. You are supposed to have 100x my experience in clear, beautiful, intuitive UI. But you refuse or are
  incapable of applying it. So kill maybes and as I request again and again and again: use my subscription (mainly) to
  optimize the user experience for a led technical person who will not be trained and has experience with high quality
  professional phone apps." (Claude) "led": "less". My checks asked only whether a screen worked. Fresh eyes judge
  each beside the professional apps its person uses, before he looks.
  Ken (Dec 18 2026): "wander has a lot of features. Screens are full and busy. I know you are evaluating and refining.
  But also look for ways to enhance wander's and/or scouts proactive ability help people to start simple, see value,
  then see more. It's analogous to an old technique in conventional s/w to start with a smaller set of menu options
  that increase over time." (Claude) Each screen judged also asks what a person sees first and what comes later.
  Ken (Dec 19 2026): "10 nontechnical people would like their vacation to be better. Wander's job is to make their
  vacation better. They will not be trained. They will not become technical geniuses. They should have the product
  expose its functionality to them." · "you translated my direct request into some summarized form and then you follow
  the summarized form, even though the summarized form loses all the spirit of my request." · on a first open: "their
  thought is, how can it help me? "Should I ever open this again, or it's just a piece of shit…"" · a WanderMint is "a
  quick Easter egg you can enjoy and ignore. actually taking a permanent screen real estate is insane." (Claude) I had
  worked to counts and given travel papers the care of today's plan. A change is judged by walking a named person
  through a real moment, the first open first: memory, project_standard_dec19.

## 7. Head of engineering: Wander specifics (Ken, Oct 11)

Also Ken's in Wander:
- Anything that would change Larisa's Guide being the master.
- What Larisa, Andy and Julie are told, and when.
- Any new kind of the travelers' personal data (location, photos, documents).

Ken (Oct 13): "Focus on what matters to users in Japan. Wander must be honest, no bugs, usable with no training and no
manual. What it says about Japan to andy and Julie while in California is not important." (Claude) Home edge cases never hold a deploy.

Tell Ken (Oct 23, Scout promising Andy "I'll let Ken know and try to fix it"): "make it true by sending me a message of
the request and your recommended fix. If response is clear to you, do IT during directive and just report the result to
me."

## 8. Docs

- SPEC.md, CHANGELOG.md and chat parity, every batch: rules/deploy-and-tests.md.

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

(Claude) [Overrides global: every agent waits for his yes.]
Ken (Dec 9 2026): "In future, you should estimate whether this is a $2, $20, or $200 decision." Ken (Dec 10 2026):
"I think you have over-indexed on the numbers… I'm asking you to give me an approximate sense of the cost of something
before I say yes." (Claude) Dollars: his Console bill only. Agents: share of his week (rules/deploy-and-tests.md).
Fable plans, Opus builds (Ken, Dec 18 2026): same file, "Which model does what".
