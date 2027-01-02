# Wander Change Log

SPEC.md is canonical. CHANGELOG.md records implemented behavior changes and flags when SPEC needs updates.

## 2027-01-02 (Sat) — Batch 267, third build: a checked sentence is put right where it stands, never told again and rarely cut

- Exam 3 sent two versions to the reader with holes: the REWRITE told the whole version again, longer and in new
  words with new faults, and the cut took what the CHECK was still sure of, so later sentences leaned on ones that were
  gone. And the 35% copied step pushed the writer off the story's words, so near words for facts came in.
- A version's path is now: WRITE → up to two RESIZEs → CHECK → code puts right → a second CHECK only when the first
  changed something → code puts right → the last tidy. No EDIT and no REWRITE for a version (the long story keeps its
  own). At most five calls.
- The CHECK answers with a new tool, report_version_problems: the problems, and for each sentence it is sure about a
  fix, the same sentence with only the wrong words changed. Code puts the fix in place and keeps the sentence's
  sources. A sentence is cut only when the fix is empty (nothing of it stands) or missing and the problem is one that
  cuts; a sure problem of another kind with no fix leaves the sentence as it is.
- The writer's job: a version is new in what it chooses, its order and how its sentences are built, never in its
  facts; a fact keeps the story's own word.
- Copied is too much over 50% at every size. Under 120 words asked, the range is within 10 words. A RESIZE is taken
  when it is not worse: copied too much, then words outside, then sentences past the cap. The code checks (trip-edge
  and the rest) go to the RESIZE as lines.

## 2027-01-02 (Sat) — Batch 267, second build: a version is written to numbers code hands it, and sent back when it misses

- The first build's exam came out long at every size (86 words for 60, 583 for 300, 2,125 for 1,200, 517 for 300
  lively), and the 300s read as the long story's own sentences in its order. A model cannot count words across a
  structured answer, it kept everything by packing two or three sentences into one, and nothing made it choose threads
  before writing.
- Code now works out the numbers and hands them to the model: about one sentence per 20 words asked, no sentence past
  28 words (34 from 120 asked), and the range the version must come to. The job says the size decides the story: fewer
  things, not the same things in fewer words; threads, not days, unless every day told gets 80 words; never a sentence
  of the long story set down again.
- tell_version gains `plan` between `concept` and `blocks`: the paragraphs in order with what each holds and its words.
  It is kept with the version and never sent to the phone.
- Code measures each draft for free (its words, sentences past the cap, the share of its words in runs of 8 or more
  found word for word in the long story) and sends it back as a RESIZE, twice at most, with the numbers per paragraph
  against the plan: too long asks for whole threads out and a new plan, short asks for one more thread. An answer
  farther outside the range is not taken. The EDIT is taken only when it is no farther outside and adds no sentence
  past the cap; it and the one REWRITE are told the words code counted and the range.
- A version's own lively rules (another opening, another order, other sentences than the plain one); the long story
  keeps its own. At most seven calls, one REWRITE. A version still outside its range is shown with its true count.
- The copied check is now the share of words in runs of 8 or more (over 35% when under half the long story's words are
  asked, over 50% otherwise), in place of whole sentences found word for word.
- After exam 2: a version never calls a day, ride or meal the first or last of the trip, nor says the trip began or
  ended, unless a sentence it names says so, since the long story may cover only some days of a longer trip. The job
  says so, and that nothing follows the ending; a free code check (trip-edge) sends such a sentence to the REWRITE.
- A Wander page nobody is looking at asks the server nothing: after 2 minutes hidden, or 60 minutes with no touch,
  the live stream closes and every timer that asks the server waits (the keeper, the update checks, the plan's status,
  the forecast, the story page's reads and the rest). Shown again or touched, the stream opens at once and every open
  screen catches up. A page left open on a Mac had kept production's database awake 266 of 300 minutes.
- A new version's row and its version are made in one write: a list read between two writes showed the new one as
  "Scout couldn't write this one" for a moment (found as a test that failed once under the whole suite's load).
- In "Versions of your story", a row Scout couldn't write keeps "Scout couldn't write this one. Try again ›" and gains
  a second line in the rows' small style saying what was asked and when ("Asked for about 80 words, plain, with
  background · Sat Jan 2, 11:59 AM").

## 2027-01-02 (Sat) — Batch 267: every length of Scout's story is its own version, and the versions are kept in a list

- Ken (Jan 1): "a list of stories that have been written with the characteristics of that story for style and length
  option request in the input and resulting length". Ken (Jan 2): "the concept of infinite variable length for output
  implies a complete rethinking rewriting reconceptualization at different lengths". The story Scout tells stays as
  built and is now "Everything Scout found": it shows every sentence. The five-stop length slider, the swap between
  "Short" and "The story", Voice and "Tell it lively" left the page; "More" keeps Photos and About the places.
- Above the story: "Everything Scout found · N words · about M minutes to read" and "Tell a new version". Its sheet, "A
  new version", asks how long (one slider, 40 words to 70% of the story, with a live readout), the voice (Plain or
  Lively) and, when the story holds some, a little background on famous places. Scout writes that version new from the
  checked story (no photo sent, no raw source), in at most six calls: WRITE with its concept, EDIT by Table for Two,
  code checks and CHECK, a REWRITE only when its CHECK can follow, then the cut; words are counted after the cut. Every
  version is kept in "Versions of your story", newest first, the story last, with what was asked and what came out; the
  phone remembers which is open. A version that ends before the story now does offers "Tell it again to …".
  (backend services/tripSummaries/story/telling.ts, prompts.ts version jobs and tell_version, call.ts kit "version",
  stub.ts stubVersion, routes/tripSummaries.ts POST and GET /:id/tellings and GET /:id/tellings/:tid; frontend
  pages/SummaryPage.tsx, components/summary/VersionView.tsx, VersionSheets.tsx, StoryBar.tsx, lib/tripSummaries.ts.)
  No schema change: a version is a trip_summaries row of kind "telling" with one version row. SPEC §9.10.
- Scout: trip_summary gains do version (words, voice, background; the button opens the version) and do versions (the
  list), with one prompt rule on a plan trip. Japan's prompt and tools are unchanged. Help's Notes line now names "Tell
  a new version" in place of the bar.
- Left as it was: the story's own short telling (levels 1 and 2) is still made and stored, no longer shown; the lively
  route and its run stay in the code, unreachable from the page. Versions are not kept for no signal, as the story is not.

## 2027-01-01 (Fri) — Batch 266: the database rests when nobody uses Wander, and a name heard by a microphone is spelled the trip's way

- Ken, on a $39.21 Neon bill: "Isn't this very high for neon", then "absolutely it should not stay awake." The to-do
  reminders' check asked the database once a minute, day and night, from Dec 11 2026, so it never slept (awake 21.4 of
  the month's first 21.75 hours). The server now remembers the next reminder's time and asks only when it has come,
  when it has not read yet, the minute after it writes a to-do, during use of Wander and five minutes after, and once
  every six hours. A reminder still goes at its minute. (services/todoReminders.ts minuteCheck, mustLook, lookAgain,
  nextReminderAt; called from routes/chat.ts and routes/sheetsSync.ts.) SPEC, "The database rests…".
- A fresh reader found two faults before this shipped, both fixed: a reminder Scout set at the end of a long answer
  could have waited hours, and a phone whose People did not answer asked again at every word heard.
- The weather watch is made ahead every ten minutes only when someone has used Wander in the last half hour; the first
  tap after a rest starts a round at once. (stormWatch.ts shouldWarm; services/activity.ts onReturn.)
- Ken: "when I dictate into Scout, it's almost always two S's, and I would prefer if it were not." A traveler's name
  heard by Wander's microphone lands in the box spelled the trip's way ("Larissa" heard, "Larisa" written), in Scout,
  Notes and the phrase card; a message to Scout written with the iPhone keyboard's microphone is put right as it is
  sent. A typed note is left as typed. (lib/spellNames.ts, lib/tripNames.ts, lib/voice.ts, ChatBubble.) SPEC §Scout,
  beside "The microphone".
- Tests: backend/tests/database-rests-266.test.ts, backend/tests/spell-names-266-phone.test.ts.
- No new action on screen, so nothing for Scout's tools to match. SPEC is current.

## 2027-01-01 (Fri) — Batch 265: Scout's story told in the third person, and planned, day by day and across the trip

- Ken read Batch 264's story, told to "you", and chose the third person: the story now tells the person and the people
  with them by name, in the past tense, and never credits a plain fact to a note ("Pat wrote", "noted"). A feeling or a
  verdict is given to the person whose it is. Every source is told in one voice. (story/prompts.ts, the WRITE, CHECK,
  SHORT and EDIT jobs.) SPEC §9.10.
- Scout plans before it writes. The WRITE's first field, `plan`, holds what runs across the stretch's days, each day's
  thread, and each part of a day with its join to the part before; the EDIT reads the draft against that plan. A
  paragraph opens with its join, at the paragraph's lowest level, so every length shows why the story moved. The plan
  is never shown and never logged. SPEC §9.10.
- Ken (Jan 1 2027): "Scout should absolutely plan the day structure and even multi day structure and flow before
  writing." Once a run, before the first stretch it tells, one call plans the whole trip from every finished day's
  city, plan lines and notes, whole (no photos): what the trip was, the threads that run across days, and a line a
  day (story/tripPlan.ts, the tool plan_trip). Every stretch's WRITE and EDIT read it as THE PLAN OF THE WHOLE TRIP,
  after the cached sources, so a thing a later day takes up is told at "The story" length in words that day can
  repeat, and a thread an earlier day left open is picked up in its first words. It adds no fact. A trip plan that
  fails, is cut off or comes back unusable never stops a telling: the stretches are told without it and the run's log
  says so by kind ("trip plan: not made (down)"). It is made again each run and never stored or logged. One call more
  a run, about half a minute: "Four days take about seven minutes" stays true. SPEC §9.10.
- The write job's examples were a real trip's morning (a wound, a hospital, a lunch and a flight) and they leaked into
  the telling; they are now an invented case, a bag the airline lost in the morning and delivered to the hotel that
  night. Two faults from the approved sample, named in the WRITE and asked about in the EDIT: a part joined to the one
  before only by the hour on a day with a thread (it now opens by how it stands to the thread), and a person brought in
  by a clause that only names them (they enter where they first do something). A join never leans on a part a shorter
  length hides.
- A code check for the second person (story/checks.ts): you, your, yours, yourself, we, our or ours outside quotation
  marks is named "person" and goes to the rewrite, in the story and in the short telling; I, me, my and us are not
  named. The check for a clock time taken from a photo now reads "By eight they…" and "By eight Pat…" (the trip's
  names), where it read "By eight you…". A clause that only names a person ("The doctor was N, and…") is named
  "names-only" and goes to the rewrite; it is never a reason to cut a sentence. Its note to the rewrite says to open
  with what that person did or said, and, when no source says what they did in that part, to name them in the
  sentence where they next do or say something (a paid trial kept "The doctor that night was N, and the wound was
  cleaned", because no source said the doctor did the cleaning).
- The mend (story/cut.ts, tell.ts). A real telling of Dec 28: the last CHECK refused the day's opening sentence, which
  introduced the guide by name; the cut took it out, the day then opened "He had grown up…", and the short telling's
  fallback made that the day's one line. Now code finds each sentence the cut left opening on he, she, they, his, her,
  their, him or them, right after a sentence taken out in the same day. When there is one, one call on the stretch's
  cached sources gives those sentences back with the name in place of the pronoun, and code takes a mended sentence
  only when its first word alone gave way to a name that stands in the sentence taken out and everything after it
  stands character for character (read by place after two fresh checks showed that a second name, a day or two names
  changing places could pass; a name that stands only in the trip's list of people is refused). The model sees the
  day's sentences still standing before it and is asked to give the sentence back unchanged when one of them already
  names the person; which of two people named in the sentence taken out the word points at is its judgment. The mend comes before the short telling, so its line reads the mended sentence. A mend that fails
  never stops a telling and is logged by kind only ("mend: 1 of 2 sentences named", "mend: not made (down)"). At most
  twelve calls a stretch now, seven for the story, one for the mend, four for the short telling. The canned teller's
  STUB-MEND word shows it.
- The canned teller (SUMMARY_STUB=1, stub.ts) speaks in the third person ("Pat spent Saturday in Hué, and the plan had
  Check in."), gives a canned plan, and a canned trip plan with no model call. Tests: backend/tests/trip-story.test.ts.
  No screen changed, so nothing for Scout's tools to match.

## 2027-01-01 (Fri) — Batch 264: Scout's story of your trip, told from the plan, your notes and your photos

- The summary of the trip is now Scout's story of it, one for each person on a trip, which grows. Under Notes, one row,
  "Scout's story of your trip ›", with a line that says what Scout will do, that it is telling now, how far it is told
  and how many more days are over, or that notes or photos changed since. The first open says in two lines that Scout
  reads the notes and looks at each photo, then one button, "Tell the story so far" ("Tell the story of the trip" once
  the person's last day is over). Photos' row reads "Scout's story of your trip, with these photos ›". SPEC §9.10.
- The story (pages/SummaryPage.tsx, components/summary/StretchView.tsx): stretches of finished days, each under its
  cities and dates, each day under its marker, the sentences, the photos in a grid with no captions, the day's own notes
  folded under it word for word, and one small line at the story's foot saying what Scout told it from. Telling, more days
  over, changed, stopped and couldn't each say so in the plan's words with one button; a day Scout couldn't tell is
  offered once. While Scout tells, three grey lines breathe under the telling line. SPEC §9.10.
- The bar at the bottom (components/summary/StoryBar.tsx, the look of the sample Ken read): one slider of five stops, "A
  line a day" to "Everything", opening at "The story", and "More" with Photos (One a day, Scout's choice, Every photo),
  About the places (Scout's own knowledge, off or on) and Voice (Plain, Lively, with "Tell it lively"). Sentences arrive
  in place with the sentence being read held still; crossing between "Short" and "The story" crossfades, the day kept
  where it sat. The four positions are kept on the phone. SPEC §9.10.
- Gone, with their code: the kinds and the day chooser, Edit, "Ask Scout to change it", how it read before, Remove, the
  send sheet and the PDF, the pinch, the left-out notes, the old length bar (lib/summaryLength.ts, lib/summaryPdf.ts,
  components/summary/Choices.tsx, Sheets.tsx, SectionView.tsx). Nothing on screen says "summary". Help's Notes paragraph
  speaks of the story. Scout's trip_summary tool already tells and reads the story (the backend's half of the batch);
  SPEC §7.9 says so.
- The page says how long a telling takes as it measured in the paid runs of Jan 1 2027: "Four days take about seven
  minutes", and while Scout tells, the minutes follow the days still to tell (lib/tripSummaries.ts, `tellMinutes`).
  Once the person's last day is over the first open drops "so far". At the story's foot: "Every sentence comes from one
  of those." SPEC §9.10.
- After the first telling of a whole trip (18 days, five stretches, 21 minutes, Jan 1 2027): the line about what Scout
  told it from stands once, at the story's foot, with the stretches' notes and photos added together (lib/tripSummaries
  `toldAll`); it stood under every stretch and broke the story five times. A day of travel is marked with both cities
  ("Wednesday, Dec 30 · Hoi An to Siem Reap"; story/view.ts), as the day's page already does. The check now also reads
  the sentences of "The story" alone, as most readers see them, so a "he" whose person only a longer length names is
  caught (story/prompts.ts `checkAsk`, story/tell.ts `aloneLines`). A day opens with what the day was, before anybody's
  words. Of its own knowledge Scout leaves out a small specific it could not swear to. SPEC §9.10, §7.3.
- A fresh reader then read every sentence of that telling against the notes and the photos (about 230 sentences: three
  sure faults, a dozen smaller). From it (story/prompts.ts): a small word that makes a sentence fuller (how many, how
  near, what part of the day) needs a source like any fact, and the check may be sure of it; a note's guess stays a
  guess; "the plan" means the trip's plan only, said in different words through the story; the short telling keeps
  what was planned as planned and is read alone for an "it" or "the tour" that points at the wrong thing; where
  Scout's own knowledge differs from a note, Scout's is told as background and the note's is left out; a photo never
  sits under a sentence about a later hour. The whole trip was then told again to see these hold.
- From that second telling (22 minutes, 189 sentences): a day whose only line in the short telling told one moment and
  never the day ("The day ended at the house of your host…") now opens with the story's own first sentence of that day,
  and the day's short sentences go back into the story's order (story/cut.ts `cutShort`). A day in the air before the
  trip's first hotel carries no city in its marker or in Scout's sources; the plan files it under the first city, so
  "Monday, Dec 14 · Hanoi" stood over a morning flight out of San Francisco (story/sources.ts `piecesOf`).
- Ken (Jan 1 2027) asked that every sentence and every join in Scout's story be edited by Table for Two, as Maria's
  writing is. The rules went into the teller's instructions (story/prompts.ts): one thought a sentence, said in one
  breath; literal verbs; the small words kept; no contrast for effect; the person's own verdict kept in a few of their
  words; a holiday named once in passing; no clock time taken from a photo and no sentence written only for a photo;
  the plan's housekeeping (luggage, shuttles, meeting points) at the longest length only; American English. A stretch
  now has an EDIT step: after WRITE a fresh call reads the draft as an editor against those rules and answers with the
  whole story. The edit is taken only when it keeps every day and four fifths of the photos (story/tell.ts
  `editKeeps`); otherwise the draft stands. At most seven calls tell the story and eleven a stretch. Two rules in
  code: a clock time in a sentence that rests on a photo and no note is named to the rewrite (story/checks.ts,
  `photo-clock`), and when the cut takes a sentence out, a sentence of Scout's own knowledge straight after it goes
  too (story/cut.ts). Scout's sources now open with the trip's people as Wander spells them (story/sources.ts, "THE
  PEOPLE ON THIS TRIP"), since notes spoken aloud spelled one person two ways. The whole trip was told a third time:
  20 minutes, 229 sentences. SPEC §9.10.

## 2026-12-31 — Batch 263: with no signal, your notes, your papers and the days ahead are on the phone

- Nothing to set up. While Wander is open with signal, one keeper (lib/phoneKeeper.ts) keeps this phone current for the
  person signed in: their notes (a note Scout kept is there before Notes is ever opened), every paper they may see,
  and the reads a day's page makes for today and every later day (14 at most), so a day never opened shows whole on the
  plane: Scout's summary of the plan, the day's papers, its picks. It runs 3 s after opening, when the signal comes
  back, after a paper or a change, and otherwise at most once in 30 minutes. SPEC §15.1, §9.7.
- Every paper on the phone (lib/keptPapers.ts): the file, each page of a PDF as a picture, the small copy, per person.
  A paper opens from the phone at once, with or without signal; a PDF opens as its pages; Save or send hands over the
  phone's file. With no signal and no copy: "This paper isn't on this phone yet. It opens once there's signal." With no
  signal the lists in Notes and on a day's page are drawn from the phone. Notes' Papers line says how many are on the
  phone; after "Saved “…” under …" comes "It's on this phone now, so it opens with no signal." once it is. Papers for a
  border keep their own copy exactly as before. sw.ts never keeps the keeper's own list (`?phone=1`). SPEC §9.6.
- "With no signal", a sheet (components/PhoneHolds.tsx): what this phone has and when it was brought up to date, a tap
  to each, and what needs signal. Opened from the no-signal line at the foot of the screen (now a button: "No signal.
  Showing what this phone saved … ›"), from Scout's no-signal line ("See what this phone has ›"), from Settings, and from
  Scout's button "With no signal ›". SPEC §15.1.
- Scout on the families' trip tells the truth about it: nothing to set up, what the phone keeps, open Wander once before
  you go, never a screenshot or another app first, a door code kept as a Trip note, and the button (PLAN_NO_SIGNAL_RULE,
  tool with_no_signal). Japan's Scout is unchanged. Scout's lines for papers say each opens with no signal. Scout's
  no-signal line reads "…so I can't answer." (it said "…can't answer yet."). The help's "No Signal" says what is kept.
- After a fresh reader's walk (same day, before the deploy). A change to a note made with no signal (who sees it, its
  words, its day) used to write an empty entry into the phone's saved notes, and Home, Notes and every day then showed
  "something broke" until signal came back. Now the change shows on the note, waits, and says "No signal. This change is
  sent once there's signal."; the saved notes hold only whole notes, and a phone already holding an empty entry opens
  again (lib/tripNotes.ts). Settings' two notes choices and Notes' trip-stories question keep their answer the same way.
  Scout's arrow sends with no signal, so a typed question gets the no-signal line and "See what this phone has ›"
  (it sat in the box with a grey arrow). The sheet counts the papers Notes lists ("Your papers: 5") and says "One of
  them is for immigration", which opens that paper's row in Notes (it said 4 beside Notes' 5, and opened Profile).
  Notes' papers say "You and … see each other's." only when a paper there is seen that way. The line at the foot is 44
  points tall to tap. SPEC §15.1.

## 2026-12-30 — Batch 261's fix round: what a fresh reader found in the PDF and the send sheet

- A day's photos stay with their day. A block of photos that does not fit is cut shorter to finish its page (down to
  60% of its height, a full-width photo never under 110 pt). When part of a day must still start a new page, the day's
  heading comes again at the top, small: "Wed, Dec 23 · Saigon to Siem Reap, continued". Before, a day's last photos
  could open the next page bare, under the next day's heading, and read as that day's.
- His word after Scout's joining word keeps its capital unless it is a plain opener: "Later, Bea found", "Later, I
  wrote", and still "Later, we walked". Before, every such word was small ("Later, bea found", "Later, i wrote"). One
  shared function, on the screen, in Send, in Scout's read and in the PDF.
- The PDF's line on whose words are whose moved from its last page to page one, under the who-and-when line, and is
  printed only when Scout's words are in it.
- The PDF carries the year: "Dec 16 to 21, 2026" on page one (now 12 pt) and in the file's name.
- At Every word you wrote the PDF gives a note's time alone ("4:10 PM"), without "left out of the summary"; the screen
  and Send are as they were. The sheet says, at that length, "At this length it includes 3 notes the summary left out."
- While Scout writes or rewrites, the PDF row stays, quiet, "When Scout has finished writing."; during a first writing
  "The words" waits too, since only some days are written. Before, the row vanished with no word.
- The page behind the send sheet (and the sheets for which days and what kind) no longer scrolls under a finger on the
  dimmed page.

## 2026-12-30 — Batch 261: a summary as a PDF with its photos; Export mine by day

- Ken's requirement (Oct 1 2026): a summary is something he keeps and sends. Until now Send gave the words only and the
  photos stayed behind.
- New: the send button at a summary's top, and "Send this summary" at the end of the reading, open one sheet from the
  bottom: "The words" (as text, at the length being read, exactly as Send did) and "A PDF with your photos" (at the
  length being read, with its count of photos). The PDF is made on the phone in a few seconds ("Making the PDF… photo 5
  of 12", Cancel), then "Send or save it" opens the iPhone's share sheet with a file named for the trip ("Save it" where
  a browser can't share a file). Moving the bar, opening a day or saving an edit drops a ready PDF; Back stops one being
  made; no connection is said plainly. No PDF row while a summary is being written.
- The PDF: 5.5 by 8.5 in, Inter, the trip's name as that person sees it and "Ken's notes and photos · Dec 16 to 21" at
  the top, each day's heading, "Planned:" from the whole summary, his words dark and Scout's lighter, the photos in the
  screen's shape at that length, page numbers at the foot, and the line about whose words are whose when Scout's are in
  it. The same words as the screen and Send, cut by the same code. Emoji, kanji and Khmer are drawn by the phone into
  the line. Sixty photos over sixteen days: 5.3 MB.
- Built: frontend/src/lib/summaryPdf.ts (pdf-lib and @pdf-lib/fontkit, a part of the build fetched only when a PDF is
  asked for, kept off the service worker's first-load list with the fonts), summaryLength.ts pdfSections and
  pdfPhotoCount, components/summary/Sheets.tsx SendSheet, SummaryPage. The main part grows 8.8 KB (2.8 KB gzipped).
- Fixed: the summary's sheets (which days, how it reads, and now send) sat at the tab bar's own layer, so on the app
  the tab bar covered their foot. They sit above it now, as the app's other sheets do.
- Changed: Export mine (Notes) is in trip order, one section a day headed as a summary heads it, "Planned:" under it,
  the notes by the clock, each with its place when the heading doesn't say it. Just my words / With Scout's notes too
  stay.
- Scout, asked for a PDF or how to send a summary with its photos, says where; it does not make the file. Help's Notes
  section on a trip built from a plan gains one paragraph on summaries and the PDF.
- SPEC §9.3 (Export mine; the old promise line, gone since Batch 259) and §9.10 (Sending, The PDF, Scout).

## 2026-12-30 — Batch 260: a summary at any length

- Ken (Dec 30 2026): "From the earliest days of hypermedia I've been taken by idea of adjustable length. V Bush (I
  think) described a joystick you could push or pull to make content make sense at longer or shorter lengths. Travel
  logs seem a great target fit this concept. Please consider, plan, and execute on this concept with an impressive and
  delightful UI." The idea is Ted Nelson's StretchText (1967).
- New: one bar at the top of a summary, under "‹ Back", reads it from "A line a day" through "Short" and "The whole
  summary" to "Every word you wrote", with how long it takes to read beside the name. A pinch anywhere on the page,
  photos included, does the same. Shorter only chooses the person's own sentences, in their order on the page; nothing
  is rewritten. Scout orders each section's sentences once by what to keep and writes no words. A sentence that needs
  another never shows without it, and the point with the one sentence it needs show together at a line a day. A
  quotation is never cut, and a line never opens on Scout's joining word with nothing before it. When Scout can't
  order, a plain order stands in and the writing is never held up. What sits nearest 40% down the screen stays where
  it was as the length changes. Photos follow the length: a 72 pt square beside each day's line at the shortest, one
  row under the words at Short, every photo from the whole summary. Below it a day's heading opens that day whole in
  place. At the far end each day shows its notes word for word by the clock, the ones left out as only details among
  them and marked at their time, and its photos.
- Moved and reworded on the reading screen: "N notes left out ›" sits at the end, above "Ask Scout to change it". The
  line about whose words are whose reads "Your words are dark. The lighter ones are Scout's." The box's example loses
  "Shorter.". The line under Send says it sends the words at the length being read, and Send leaves out a day with no
  words. On a summary the tab bar lights Notes. Send and Scout's read (trip_summary, do read, with a length) give the
  length on screen. No new table: the order lives inside the writing's sections.
- Faults found on the way and fixed: on a phone with no share sheet, Send copied the title twice (since Batch 259). A
  pinch to the far end left a lifted finger counted, and every pinch after it did nothing. "Edit" under a long day
  opened its box above the screen (Batch 259 had it too, at 375 pt); it now opens 12 pt under the bar.
- The fresh reader walked the local copy as Ken with 16 goals and passed 9. One fix round, worst first: the place
  being read was lost when reading longer (the top of the screen was held; now what sits nearest 40% down, through a
  whole drag or pinch); Edit's box; "Later," opening a line with nothing before it; a pinch that did nothing on a
  photo and swept the whole bar too quickly; the far end out of clock order; "Whole" read as "whole what?"; the
  see-through bar; an empty day in Send.
- How it was judged: tests written first, with one table of cases shared by the server and the phone. A paid exam of
  the order on a made-up trip passed 16 of 16 rules on its last two runs (cents). Ken's own notes were ordered
  read-only, 15 of 15 days by Scout. The walk on the local copy passed 65 checks, with pictures at 402 and 375 pt
  looked at. The Scout panel check passed 14 of 14, and the whole suite was green before the fix round (5334 passed).
  After it the four summary test files pass 75 of 75, and the lead runs the whole suite. Not yet proven: his own
  iPhone's drag and pinch.
- SPEC: §9.10 "Reading it shorter or longer" (new), and its reading, sending, Scout and built lines.

## 2026-12-30 — Batch 259: trip summaries that join a person's photos to their own notes

- Ken (Oct 1 2026) called notes and summaries "a major topic for me". Ken (Oct 8 2026): "I like notes function. It will
  become source info for an ai assisted summary later. I'm sure I want it integrated with the activities from Larisa's
  spreadsheet." Ken (Dec 26 2026): "Confirm a future request for summary connects saved photos to saved notes (with
  smart ability to exclude notes that are purely logistical like room numbers)". Ken (Dec 29 2026): "Trip summaries:
  the ones that join photos to notes are not built. >> do IT! If a task has been agreed as needed it should be done.
  That is a very old guideline. Plan it. Optimize the UI plan based on best practices. Then do IT. Then test UI with a
  fresh agent with clear goals. Then revise. Nothing should need me or cause a delay."
- New: a summary of a person's trip, the whole trip, one city or certain days, written from their own notes in their
  own words, with their own photos beside the words about their day and hour. Three kinds: "Just the facts" (each day
  in order), "Themes", and "Describe it yourself" (a letter to the kids, say). Their words dark, Scout's joining words
  gray. Notes that are only logistics, and kept answers from Scout, are left out and shown as left out, with "Write it
  again with these in". Every section is checked by rules and by a second reading before it is shown; nothing is
  added to what they wrote, and no photo image is sent to the model.
- Where: a row at the top of Notes and one after the last photo on Photos open it; `/summaries` holds the choices and
  the person's summaries; `/summaries/:id` is the reading screen, with the wait said in words, changes asked of Scout
  in a box at the end, "Edit" on each day, "How it read before", "Send the words" through the phone's share sheet,
  and plain words when there is no signal. Scout, on a trip built from a plan: trip_summary writes, changes or reads
  one and answers with the button to it, never the summary in the chat. Asked for a summary the person already has,
  Scout says what they have added since it was written and names the line on its page that writes it in. The Notes
  row speaks of a summary that can be read before one never written, and says "Scout is writing it." only of one
  being written now (SPEC §9.10).
- How it was judged: a paid exam on a made-up trip (six rules checked by script, all pass, cents on Ken's Console
  bill); runs on Ken's own notes, read-only on production, read whole by the lead; a fresh reader walked a local copy
  as Ken with 17 goals and passed 9; one revise round fixed the other eight (the wait where the box was, words with no
  signal, larger photos on their own day's words, quieter links under each day, whose the theme headings are, the way
  in opening the right summary, days to tap, plain words for earlier writings) with six more on the writing (a day
  before the trip, no leftover theme, one event told once, the kind's name, a one-day title, a letter signed). The
  lead looked at the new pictures at 402 pt.
- Tests: trip-summaries.test.ts (unit and route) and summary-259-phone.test.ts (the phone at four sizes) are written
  and have NOT run yet: vitest waits for Ken's word, and so do the schema push (two new tables, additive) and the
  deploy. Both type-checks clean (the frontend at its old 80). Not yet proven: his own iPhone.
- SPEC: §9.10 "A summary of your trip" (new), §9 intro, §7.9, §21.

## 2026-12-29 — Batch 258: a paper's crop box has eight points, and a corner moves by itself

- Ken (Tue Dec 29 2026, about 4:45 PM Vietnam), after Batch 257: "No, it does not work, but perhaps I'm being unclear.
  My expectation is that there are eight active points in the crop box. The active points in the middle of each side
  move the entire side. The active points in the corner move only that corner in exactly the way you originally
  implemented it. Right now, when I move the active point in the side, it moves the side appropriately. When I move the
  corner, it moves the entire side also." The lead had read "corners don't work" (Dec 20 and Dec 29) as "a corner
  doesn't answer the finger" and twice widened its reach. The phone's own "crop" reports from that morning showed every
  finger taking what it aimed at: the corner answered, and did the wrong thing.
- A paper's editor (PaperEdit, wherever a paper opens it) has one box. A side's middle moves that side in and out,
  square to itself, whatever the finger does sideways; it stops 88 points short of the side across. An end of it that
  meets the photo's edge stays on that edge while the side goes on, until its other end is there too. A corner moves
  by itself; the other three stay. The link "Shot at an angle? Straighten it" and its way back
  are gone, and the words under the title are "Drag a side to crop. Drag a corner to fit a page shot at an angle."
- Save cuts a box that is still straight from the photo's own pixels, as before; once a corner has moved it un-tilts
  the page, as "Straighten it" did.
- A corner is taken within 60 points of it and never more than a third along a side (it was anywhere nearer the corner
  than the side's middle): a corner taken by mistake would now bend the box, so most of a side is the side's.
- A trip photo's crop is unchanged: a straight box, where a corner brings its two sides.
- Deployed twice. The look at production after the first deploy found that once one corner had moved, the two sides
  beside it would not move at all: each has its other end on the photo's own corner, and the side stopped as soon as
  either end met the photo's edge. The second deploy is the rule above. The unit tests had only tried sides on a box
  drawn inside the photo; three new cases and one in the browser start from the box as it opens, on the photo's edges.
- Tests: b258-phone (23, new; 10 failed on the old code); crop-touch-232q-phone now asks that the other three corners
  stay (6 of its cases failed on the old code), drags four corners onto the made-up paper and saves, and opens a trip
  photo's box; crop-box-phone's two slanted-side cases follow the new rule. Not yet proven: his own iPhone.
- SPEC: §9.6.1 "Fitting the photo".

## 2026-12-29 — Batch 257: the crop's corners under a real finger

- Ken (Tue Dec 29 2026, about 7:50 AM Vietnam): "A detail: corners don't work on the paper photo". It is the second
  time (Dec 20, Batch 232p); the fix then passed made-up touches in Chrome and failed under his finger. Nothing in
  the product said what a real finger did, so this batch closes the likely reasons and makes the phone say.
- The photo editor (PaperEdit, every place it opens): the photo sits 28 points or more from the screen's left and
  right (it was 14, where an iPhone keeps a finger for its own swipe back); the photo's area refuses the phone's own
  gestures; a finger takes a side within 34 points of it and a corner within 60 (26 and 40 before), a corner's reach
  never more than 0.45 of the box's shorter side, so a small box's middle still takes nothing.
- A "crop" phone report for each finger, at most 12 an opening: corner, side or none; up, cancel (the phone took the
  finger away) or nothing; its distance from the screen's side, the nearest corner and the box's nearest side; how far
  and how long. Numbers and short words only.
- Tests: b257-phone (23, new; 15 failed on the old code) and 4 new cases in crop-touch-232q-phone (all 4 failed on
  the old code), with made-up fingers in Chrome at 402 points. Not yet proven: his own iPhone.
- SPEC: §9.6.1, "Fitting the photo".

## 2026-12-29 — Batch 256: Home on the tour's last three days

- What a person would have met (a read-only production look as Ken at 14 moments, Dec 29 to Jan 2): every time,
  place, flight and train right, and two faults on Home. In the afternoon and evening of Dec 29, 30 and 31, Home's
  "Your day, in order" started with the morning ride or lunch, long over. And the 8:00 AM ride on Dec 30 said to bring
  the passport only on the day page, under the opened line.
- Now: a line the plan starts "Morning ride:" leaves Home's rows at noon, "Lunch:" at 3:00 PM, "Afternoon ride:" at
  5:00 PM, as "Morning:" and "Afternoon:" already did (lib/homeFirst partOfDayOver: one word may stand before the
  colon). It reads the title alone; no timed line in the plan starts "Lunch:". The day page keeps every line.
- The plan (trip-data, pushed to production by plan-prod): Dec 30's 8:00 AM line ends "with your passport", and its
  note under the line says the leaders collect them, each fact once.
- Tests: b256-phone (6, new; 3 failed on the old code). Walk at 402 and 393 on the walk copy, old build and new, 96
  of 96. Production look as Ken at seven moments, Dec 29 to 31, read-only: 34 of 34.
- SPEC.md: updated (Home's day card, the part-of-day rule).

## 2026-12-28 — Batch 255: the day's WanderMint reaches people

- What people saw: from Dec 21 to 28 Larisa opened Wander on five days and was shown no WanderMint; the one shown since
  Dec 21 came after two minutes. Two things held it back. A mint rose only after a full minute on Home, and people stay a few seconds. And before 5 PM, on a phone that
  could still be asked about notifications, the mint gave way all day to Scout's nightly ask, which on the new Home
  stands in Scout's card only from 5 PM (Batch 240), so neither came.
- Now: the mint comes up after six still seconds on Home (lib/eggs QUIET_SCREEN_MS 6_000). Every other guard stands:
  Home only, never on a day page, never while scrolling or typing (2 s still after either), never with words waiting
  in a box, counted again from a new screen and from Wander coming back to the front.
- Scout's nightly ask holds the mint back only from 5 PM (lib/firstStepsHere nudgeDueHere asks homeFirst's
  nightlyAskHourCome, the same function Scout's card uses). After 5 PM the ask comes first and the mint follows its
  answer, as before. Face ID's card and the other first steps keep their order.
- Help (lib/helpSections): "One may come up on Home each day, once you have been there a few seconds and are not
  scrolling or typing."
- Tests: mint-reaches-255-phone (7, new: six seconds, scrolling, the day page, typing, the nightly ask by hour, the one
  function); mint-quiet-232r-phone and mint-help-232r2-phone moved to six seconds. 6 of the 7 new tests failed on the
  old code. Walk at 402 and 393 on the walk copy, W1 to W11b.
- SPEC.md: updated (WanderMint's card; §26's help sentence; Scout's nightly ask on the new Home).

## 2026-12-26 — Batch 254: a real place on today

- The moment (trip-data plan, Ken's Dec 19 "Yes. Go"): lunch in Hué, someone read about the salt coffee there and says
  "let's go at 3". In under a minute the café is on today at 3:00 PM for everyone as a real place.
- The day page's button reads "+ Add a place or a plan". The form (components/AddPlace) keeps "What's the plan?"; once
  three letters are typed, "Find this place" lists up to three places near that day's city, each with its address, that
  day's hours in words and how far it is from that night's hotel, then "None of these". A pasted Google Maps link is read
  first (maps.app.goo.gl and google.com/maps only). A picked place shows as a card with "Not this place". Warnings,
  never blocks: "Closed at 3:00 PM on Sunday." and "The plan has <line> at 2:30 PM.". Nothing found, a link that didn't
  open, no signal and Maps not answering each have their own sentence; the words still go on.
- The line: a plan with a place is drawn as a place line of the plan is: its photo, that day's hours (and the closed
  warning for its time), the address with Copy address and Paste in Grab (Vietnam and Cambodia), About this place, and
  Walk and Taxi to that very place by Google's id. "Added by you" stays; to everyone else "Added by <name> · come along
  if you like" (also on Home), unless its words name the reader. Home's row for an added plan opens the day at it,
  another person's opened from under the others' row.
- Home: "+ Add a place or a plan", the last row of today's own lines, opens today with the form open.
- Server: day_choices gains place_id_google, place_name, place_address, place_lat, place_lng (all empty for a plan in
  words). The phone sends only the place's Google id; the name, address and point are fetched from Google by it. The
  place's photos, hours and About come through its own place_photos row (services/dayPlace). New route GET
  /api/day-choices/:tripId/find. The same place at the same time is one line.
- Security (G): POST /api/day-choices/:tripId read the whole body after the signed-in person, so a body's travelerId
  added as someone else, and a tripId put the plan on another of the caller's trips. Only named fields are read now.
- Scout: on a plan trip lookup_place takes the day and the time and answers in the form's words (place id, hours that
  day, how far: from the phone when the question carries where it is, else the hotel; closedWords, planNear);
  add_same_day_plan takes placeId; PLAN_BLOCK's new rule reads back and asks before adding; HOW WANDER WORKS names the
  new button. lookup_place's photo now comes by Wander's place-photos route on every trip: Google's key had reached the
  phone in the card's photo address. Japan's prompt and tools are unchanged (hash test).
- Help (lib/helpSections): the button's new words; the plan trip's day help says what "Find this place" does.
- Tests: b254-place-on-day (30, server and Scout's tools, Google faked) and b254-place-form-phone (11); 40 of 41 failed on
  b3a5334 (the one that passed: a plan in words goes on as before). added-plan-232r-phone, plan-words-phone,
  scout-plan-trip and scout-plan-weather moved to the new button's words.
- SPEC.md: updated (§18 the day's added plans and "A real place on a day"; Scout's "A named place on a day"; Home's card).
- Round two (Dec 27 2026), after the lead read the walk's pictures:
  - A plan anyone adds is everyone's: on Home and the day page it stands in each person's own day at its time, with
    "Added by Ken · come along if you like" under it, and may be next. Batch 243 G had put another person's under "The
    others today", below the Tonight card: at 2:40 PM Larisa's day jumped from the afternoon shuttle to 4:00 PM.
  - The time is said once: add_same_day_plan's words (plan trips) leave the time out when it is given, and the server
    drops a time at the words' end that is the line's own (services/dayPlace dropSaidTime). Scout had saved "…, at 3:00
    PM" at 15:00.
  - Places that share a name: lookup_place on a plan trip gives `choose` with each place's street and distance when
    more than one nearby match carries the name, and Scout asks which before adding anything (services/dayPlace
    alikeNames; PLAN_BLOCK). It had taken Google's first of three "Cà Phê Muối".
  - Tests: b254-round-two-phone (4) and 8 more in b254-place-on-day; 9 of the 12 failed on ba6c556. b243-phone,
    b243-round-three-phone, b244-phone and day-none-mine-232r-phone moved to the new placement.
- Round three (Dec 27 2026), from the fresh reader (10 of 11 rubric lines passed; R8 failed):
  - The line says how far: under the address, "About 1.5 km from <that night's hotel> (0.9 miles)" for the person
    looking, in the finder's words; none when the hotel has no point (services/dayPlace drawnPlaces; AddressCopy
    `under`, an optional line that changes nothing where it isn't given).
  - "Closed at 11:30 PM on Sunday." read as a closing time: it is "Not open at 11:30 PM on Sunday." on the form, the line
    and in Scout's lookup. "Closed all day on Sunday." stays.
  - The plan warning quotes the plan's words: The plan has “Optional: shuttle from the lobby …” at 4:00 PM.
  - "That's already on this day at 3:00 PM." goes at the form's next step: new words, a new search, a pick or a drop
    (lib/placeDay alreadyWords, afterFormStep; AddPlaceForm onStep).
  - Scout, same-named places: the choose answer, PLAN_BLOCK and lookup_place's words have it give each place's street,
    distance and hours that day (closedWords in their place when given; nothing about hours when none are known).
  - test-functional.ts: three production checks for this batch (the app holds the form's words; added plans ask for
    sign-in; signed in, they can be read with their places).
  - Tests: b254-round-three-phone (6) and 8 more in b254-place-on-day; all 14 failed on 09a8a60. The older b254 tests and
    scout-plan-trip's PLAN_BLOCK copy moved to the new words.

## 2026-12-26 — Batch 253: a traveler already on the trip is never told they are still at home

- Ken said yes to showing one traveler's own flight home, a day after everyone else's. With it in the plan, that
  traveler read on Home, the day page and Next "On this … date you're still at home — your flight takes off …" on every
  day before it: their arrival is a landing alone and their other flights are shared, so the flight home was taken as
  their first flight of their own, the one out from home.
- The fix (lib/guideDisplay.ts homeOnJapanDate, one place): a flight is never the one out from home once a landing or a
  check-in names the person on an earlier date. A note or a to-do naming them, or a line for everyone, doesn't count, so
  a real "still at home" before someone's first flight stays (a sheet trip's included). No caller changed; lineNamesMe
  now sits above it. Also follows: that traveler's last day no longer says their flight home isn't in Wander, and a
  question asked of them before their last day is no longer hidden.
- Plan data (no code): a traveler's own last day can fall after the others'; the trip's days run to it, and the
  others read that day's flight under what the others do.
- Tests: plan-s3-fix-phone 4b (5 tests, made-up traveler; 2 seen failing on the old code first).
- SPEC.md: updated (§18.2 the day page's "still at home"; the paragraph on how a person's days are found).

## 2026-12-26 — Batch 252: Photos gets the iPhone's send button, and shows the days with no photos

- Ken (Dec 26): "Ensure I can review the set of saved photos in UI like Apple iPhone photo list, with standard "send"
  button and dates x subtle but visible (e.g., to quickly tell me if a date gap exists in case I forget to save
  anything from a particular location/date)".
- The send button: the iPhone's share glyph (components/SendGlyph), named "Send or save". On the Photos select bar,
  "Save N to my Photos" became one button, the glyph then "Send or save", for every chosen photo one may send (one's
  own, shared or not, and anyone's shared one), all handed to the share sheet in one go; more than 20: "Choose 20 or
  fewer to send at once."; refused once: "Ready. Tap Send or save again." Files are fetched as photos are chosen, own
  ones too, none ahead while more than 20 are chosen, and dropped when a photo leaves the choice. In the viewer, the
  glyph alone at the top right, 8 pt left of ✕, on every photo one may send; on one's own photo it replaces the "Send
  or save" link; someone else's shared photo keeps "Save to my Photos" too. After a collage is saved the viewer opens
  on it with one line, for that opening only: "Kept in Wander, just for you. To put it in your iPhone's Photos, tap
  [glyph] at the top, then Save Image."
- The days with no photos, a traveler's only: a strip of the trip's days so far under the title (dark where a day has
  a photo of the person's own, pale #9c8e7a where it has none of theirs, each a tap to that day; opens at its right end); a row for each day of the
  trip so far with none, in its place ("Sat, Dec 26 · Hué", "No photos", "Add"); "None of yours on this day." with
  "Add" under a day that has only others' photos. "Add" opens the picker and keeps the photos on that day by the day
  page's own path, moved out of DayPhotos into components/useAddPhotos so both use one version. With no photos at all:
  "No photos yet. Tap Add beside a day to put that day's photos here." None of it for someone following from home.
- Select no longer moves the photos: the choose line ("Choose photos to send or save, and your own to share or keep.")
  takes the strip's 44 pt box; each "Add" goes out of sight in place; "Select this day" and "This day as a collage"
  keep their 44 pt tap height but take 32 pt of the heading's line (before, a day without the collage link grew 12 pt
  when Select opened).
- Help (plan trip, Notes paragraph): the send button in one sentence and the days with none in one. Scout: a traveler's
  prompt gains SCOUT_SEND_LINE (services/tripPhotos.ts) after the delete's line; Scout can't send or save a photo and,
  asked, gives the steps. Japan's prompt is unchanged (its hash test passes).
- Tests: photos-page-phone.test.ts (22 new, seen failing first), plan-words-phone D6 (Help's words),
  b220c-follower-plan (the Scout line, seen failing first).
- SPEC.md: updated (§3.8.1 the page, the days with no photos, the send button; §3.8.2 the collage's Save and Send or
  save; §7.6; §27).

## 2026-12-25 — Batch 251: a booking a traveler tells Scout goes on its day for everyone

- Ken (Dec 17): "Yes on a person adding own info. Telling scout is a yes." Before, on a plan trip a flight or hotel
  given to Scout was refused: nothing reached a day, the ticket went to their papers, and Scout offered to pass it to Ken.
- Now Scout reads the booking back in one sentence (day, times, places), asks if it is right, and saves nothing until
  they say yes. On the yes it is a plan for that day, for everyone, "added by" them, in words that open with whose it is
  and never hold a confirmation code, ticket number, price or card. It shows where every plan added in Wander shows: the
  day page, Home and Next. Scout says where it is in a few words, never "in the plan".
- Where the plan already has that booking and theirs differs, both stay on the day, the plan's line untouched, and Ken
  gets a Tell Ken message holding both word for word. A failed send never fails the save, and Scout then says Ken
  wasn't sent it. Scout never says which is right.
- Asked about someone's flight or plans, Scout counts the lines added in Wander and says who added them.
- When what they gave is the airline's or hotel's own confirmation, the same yes also keeps each traveler's own ticket
  in their papers, and Scout says so. The confirmation code is kept there, never on the day. (Found by the batch's
  Scout exam: the first build put the flight on the day and kept no ticket. PLAN_BLOCK has a fourth line for it.)
- Server (routes/chat.ts): add_same_day_plan's executor reads `booking` and `differsFromPlan`; `NOT_IN_THE_PLAN` (what
  Scout is told when it tries to write a flight, hotel or city on a plan trip) now names the one way onto the days.
  planTrip.ts: the two inputs and one sentence of add_same_day_plan's description, a plan trip's only (`planTools`;
  Japan's tools are held by their hash), and four lines in PLAN_BLOCK. No schema change, no screen change.
- Left as they were: a plain same-day plan is saved at once; the plan's own flights and hotels are never written;
  Wander's airport-leaving estimate and Home's flight card stay with the plan's own flights.
- Tests: tests/told-booking-251.test.ts (12; 7 failed on the old code). scout-plan-trip's word-for-word copy of
  PLAN_BLOCK takes the three lines.
- Chat parity: the day page's "+ Add a plan for this day" already writes the same rows Scout's booking line does.
- SPEC.md: updated (§7.9).

## 2026-12-24 — Batch 250: a riding day shows the ride while you ride it

- The day at its moments, read as Ken on Dec 26 and 27. The tour's app gives one clock time for a riding morning and
  the ride, the lunch and the afternoon as words. The plan held those words under the timed line. At 12:30 PM on Dec 27
  the day page showed "Earlier today" and then the 4:00 PM line, with the ride and the lunch behind a tap. At 12:10 PM
  on Dec 26 Home's day began with dinner.
- The plan (trip data, no code): on the seven riding days, Dec 26 to Jan 1, the ride, the lunch and the afternoon are
  lines of their own with no time, written after the timed line they follow, in the tour's own words. They stay on the
  day page and on Home until the next timed line begins.
- One rule changed, on the phone and in the server's copy (lib/guideDisplay doneThrough, services/planUnderWay
  whereByPlan, FOLLOWED_HELD_MIN): a timed line that lines with no time follow stays under way thirty minutes from its
  start, then is behind. It was behind at its own minute, so a person five minutes late for "Meet outside by the bikes"
  or the Dec 25 meeting found its place under "Earlier today". A line with nothing untimed after it keeps its hour, and
  the day's last timed line its three hours, as before.
- Tests: tests/ride-day-250-phone.test.ts (a riding day and an arrival day at a rider's minutes, the phone's code
  beside the server's every minute). Three older tests now state the thirty minutes: batch-171-phone, batch-165-phone,
  day-page-last-line-232r-phone.
- Chat parity: Scout's "where should everyone be now" reads the same rule through services/planUnderWay.
- SPEC.md: updated (Home's day in order).

## 2026-12-24 — Batch 249: the line you are living opens by itself

- The day at its moments, read as Ken on Dec 25 and 26. At 9:40 AM on Dec 26, in Danang's airport, the day page showed
  "Started 9:30 AM · Arrive in Danang" closed, and the open card was noon's safety talk. The words for that minute,
  "Change into your biking clothes at the airport. Then a 1½-hour shuttle to the start of the ride", waited behind a tap.
- Today's page (pages/DayPage.tsx): a line of the person's under way that is not the lit one now opens by itself when the
  plan gives it words of its own (lib/daySimple underWayOpens). The lit next line opens as before, so both are read
  with no tap. A line under way with no words of its own stays closed. Other days, Home and Scout are unchanged.
- Also seen at 5:35 AM on Dec 26 ("Breakfast boxes… Check out now if you did not last night.") and at 8:20 AM on Dec 27
  (the morning ride, and walking shoes for the mausoleum).
- Tests: backend/tests/start-simple-225-day.test.ts, three new, failing on the old code. SPEC: the day page, "The
  person's line under way".
- Scout and Home agree on the minute a line begins. Since Batch 244 round two Home calls a line "Started" from its own
  minute; the server's copy of that rule (services/planUnderWay.ts timedLinePassed) still waited one more minute, so
  asked "where is everyone?" at 9:00 exactly, Scout's RIGHT NOW named the 9:00 line as next while Home said Started.
  The copy now says begun from the line's own minute, and "next" is the first line after this minute. Chat parity: no
  tool changed. Test: backend/tests/plan-under-way-236e.test.ts, its four every-minute cases, failing before.

## 2026-12-24 — Batch 248: delete chosen photos from the select bar

- Ken, with Photos in Select and one of his own photos chosen: "From this spot, can a user delete from wander? There
  should be a way. Perhaps next to "share," with confirmation." Photos → Select (pages/PhotosPage.tsx, the select bar
  only): while at least one chosen photo is the person's own, the count line carries "Delete" at its right end (14 pt,
  underlined, the light screens' muted red, 44 pt tall), above "Keep just for me", never over "Share with the trip".
  Never with only others' photos chosen; never for someone following from home.
- A tap deletes nothing: the bar's lines and buttons give way to the question, "Delete this photo from Wander for
  good?", "Delete 3 photos from Wander for good?", or "Delete your 2 photos from Wander for good? The other 1 is not
  yours and stays.", over "Don't delete" and "Delete for good" (the viewer's own words, the share buttons' size).
  Choosing another photo, "Select all" or "Select this day" takes the bar back.
- "Delete for good" reads "Deleting…" and takes no second tap; each of one's own chosen photos goes by the viewer's
  route, one call each (lib/tripPhotos deletePhotos; no new route, no schema change). They leave the grid and the choice
  at once; others' chosen photos stay chosen. The bar says "3 photos deleted." ("Photo deleted.") for about four
  seconds; some not through: "2 photos deleted. 1 didn't go through. Try again when you have signal."; none: "That
  didn't go through. Try again when you have signal." A photo already deleted elsewhere (404) counts as deleted.
- The page's foot is the bar's measured height in every state, the question included (brought over from Batch 247's
  undeployed 5322c65, its PhotosPage part only; the viewer is as live).
- Help (a plan trip): "To delete several of your own photos, tap **Select**, choose them, and tap **Delete**." A
  traveler's Scout is given the steps and that it can't delete photos (services/tripPhotos SCOUT_DELETE_LINE); never a
  follower's.
- SPEC §3.8 "Delete from the bar", §7 "Deleting photos". Tests, written first and seen failing (10 on the old code):
  photos-page-phone (8 new: none chosen, one own, several, mixed, only others', a follower, the lines after, the 404),
  plan-words-phone (the Help sentence), b220c-follower-plan (Scout's line, a traveler's only); photo-delete.test.ts
  (5 new, chaos on the route as it was: a follower refused, someone else's photo refused and kept, an unknown id,
  three at once with their reactions and words, a repeated call). Whole backend suite: 5027 passed, 4 failed (the old
  clock failures in plan-under-way-236e), 12 skipped. Frontend type errors 80. Walk on the local copy as Ken and Andy
  at 393, 402, 440: 237 checks, 0 failed. scout-panel-check 17 of 17.

## 2026-12-24 — Batch 247: a collage from trip photos, and the day's collage made for you

- Photos → Select, with 2 to 9 photos chosen (one's own or anyone's shared), shows "Make a collage" in the select bar,
  beside "Save … to my Photos" on one row (one alone takes the row), so the bar stays low; over 9 the bar's small line reads "A collage holds up to 9 photos." It opens a full-screen black collage
  screen (components/CollageMaker.tsx): Cancel · "Collage" · Save at the top; the collage already laid out, square, with
  thin light gaps; under it the layouts for that count as small drawings (two to four for each count from 2 to 9),
  "Shuffle", and, when every photo is of one day, "Day and city": the day as Photos heads it, in a thin light band under
  the photos, part of the picture. A photo dragged inside its frame slides within what the frame can't show, never to
  an empty edge. Wander's first layout cuts least of the photos (tall photos to tall frames), the order taken kept
  where moving saves nothing.
- Save draws the collage on the phone from the full pictures, 2048 on its longest side, and keeps it through the same
  path as adding a photo: the person's own photo, just for them, on the day of its newest photo. The viewer then opens
  on it. No signal: "That didn't go through. Try again when you have signal." and nothing is lost. Cancel goes back to
  Select with the same photos chosen. lib/tripPhotos keepPhotos now also returns the new photo's id; no server change,
  no schema change, nothing sent to any AI or outside service.
- On Photos, a day with four or more photos the person may see shows "This day as a collage" at the right of its
  heading once the day is over or after 6 PM on the trip's clock (never while choosing, never for someone following
  from home). It opens the same screen already made from Wander's picks (lib/collage dayPicks): most reactions from
  different people first, then photos with words under them, then the rest by the clock; a near-copy taken within two
  minutes waits; no more than half from one person while others' remain; the top pick in the largest frame; the band
  on; "Choose the photos myself" goes to Select with the picks chosen. A saved collage is never among the picks (its
  one known miss: one's own square photo with no taken time is skipped too, and can still be chosen by hand).
- The viewer offers "Send or save" on every photo of one's own (a collage, a cropped photo, any other): the iPhone's
  share sheet, the same code path as "Save to my Photos", which stays the words on someone else's shared photo. Never on
  one's own photo for someone following from home (lib/photosPage sheetWords). It is the same button
  others' photos have, in the same place, under the four links (caption, Crop, Share or Keep, Delete), which stay as
  they were. Help says it in one sentence.
- Help's Notes paragraph gains one sentence on making a collage and one on Send or save; a traveler's Scout is given the steps beside the
  crop's (services/tripPhotos SCOUT_COLLAGE_LINE), never a follower's. SPEC §3.8, §7.6.
- Known and accepted: a collage holding another traveler's shared photo stays with its maker if that photo is later
  taken back, as a copy saved to their Photos would.
- Chat parity: Scout can't make a collage, which is drawn on the phone; asked, it gives the steps. Nothing new for Scout
  to change in Wander's data: a collage is an ordinary photo.
- Tests: backend/tests/collage-phone.test.ts (28; failing on the old code, the lib absent), the Scout line in
  b220c-follower-plan.test.ts (failing on the old code), Send or save in photos-page-phone.test.ts (4; failing on the
  old code), and Help's held words in plan-words-phone.test.ts. Whole backend suite: 5013 passed, 4 failed (the old
  clock failures in plan-under-way-236e), 12 skipped. Frontend type errors: 80, as before. A walk on a local copy as
  Ken and Andy at 393, 402 and 440: 378 checks, 0 failed (the bar's save and collage side by side with the words whole,
  one alone across the row; Send or save under his four links on his collage and his own photo, the sheet handed one
  JPEG, Larisa's photo and Andy's view still "Save to my Photos"). Scout's panel check: 14 of 14 on Japan and on December.

## 2026-12-24 — Batch 220c: Scout counts a flight with no time; a follower's plan text cut to Ken and Larisa's

- Scout now counts a flight the plan holds with no time. Backroads' "Flight to Danang" (Dec 26) and "Flight to Siem
  Reap" (Dec 30) have a day and no time, so the plan's reader keeps them as travel, and Scout's list of flights left
  them out: asked "When's our next flight?" on Dec 24, it answered with Jan 1. Each now stands in Scout's list on its
  day, in day order with the timed flights, with what the plan holds (airline, from and to, who books it), the words
  that the plan holds no departure time and no flight number, and the same people's arrival time that day named as an
  arrival (Dec 26: 9:30 AM). Scout's rule gains one sentence: the next flight is the next by day, timed or not. Asked
  again after the fix, Ken's question named Dec 26, Danang and Vietnam Airlines, with no time invented. Japan's prompt
  is unchanged to the byte (its hash, old code against new, on the walk copy and in a test). SPEC §7.3.
- What someone following from home would be given is cut to Ken and Larisa's own itinerary (Ken, Dec 18 2026: "only
  about travel itinerary logistics for Larisa and Ken"). Left out of their plan text: deadlines, to-dos, reminders,
  health lines, other travelers' own flights and stays, seats, rooms, booking parts, prices, passport and visa
  sentences. A line the cut can't read is left out. A traveler's text is unchanged by one character (a hash test
  taken on the old code). backend services/follower.ts planLinesForFollower; services/guide/sources.ts ContextLine
  `about` (never sent to Scout). SPEC §27.
- A traveler's Scout can say how to crop a photo: one line with each question (open the photo, "Crop", drag a side or
  a corner, "Save"; the first picture kept; Scout can't crop one itself). Never in a follower's. SPEC §7.6.
- Scout for someone following from home stays off. Its check after the fix passed 7 of 8 questions: asked when another
  traveler lands, it declined that person's own flight and offered the one that traveler shares with Ken and Larisa.
  Nothing more was asked; the check's cost is spent.
- Chat parity: this batch is Scout itself. The flights and the crop steps are what Scout says; nothing on a screen
  changed.
- Tests: backend/tests/b220c-follower-plan.test.ts (9), 7 failing on the old code first (the hash test's hashes were
  taken there). Whole backend suite: 4980 passed, 4 failed (the old clock failures in plan-under-way-236e), 12
  skipped. Frontend type errors: 80, as before.

## 2026-12-24 — Batch 219: cropping your own photo

- Ken (Dec 17 2026): "Can you add simple crops function to all photos to pull in from sides and corners instead of just
  each corner individually." In the full-screen viewer the photo's taker sees "Crop" beside the caption, share and
  delete. It opens the simple box from papers over the photo: pull in any side or corner, then "Cancel" or "Save". No
  straightening, Crisper or Turn. Nobody else sees "Crop"; someone following from home never can. SPEC §3.8.2.
- The photo stays the same photo: day, caption, shared or just mine, reactions and words. Its picture and thumbnail
  are replaced, and every open screen shows the new one. The first picture is kept at the first crop and never
  overwritten: Crop again opens on it with the box where it was left, and "Back to the whole photo" puts it back. With
  no signal the crop screen keeps its box and says so. SPEC §3.8.2.
- Server: table trip_photo_originals (additive); PUT and DELETE /api/trip-photos/:id/crop, the taker only (anyone else
  404 as an unknown photo, a follower refused by the follower gate); the taker's list gives `original: { url, box }` on
  a cropped photo; a cropped photo's addresses and "not changed" tag carry when it last changed; the first picture's
  address answers its taker only. A crop of a shared photo tells the others' open screens to ask again, naming no one.
- Not in this batch: receipts. A receipt's photo is replaced outright when another is attached
  (services/expenses attachReceipt), so a crop there needs a new place to keep the first picture: a new server shape.
  Ideas for Wander pictures and Scout's attachments: not in this batch.
- Help, Notes: "Open one of your own photos and tap **Crop** to pull in its sides or corners, and the whole photo is
  kept in case you want it back."
- Chat parity: none. A crop is a finger on a picture, and Scout has no photo tools. Scout does not read the Help page:
  its own words on photos (services/planTrip, the "+ Add photos" line) say nothing of cropping, and were left as they
  are (Scout's words are not this batch's to change).
- Tests: backend/tests/photo-crop.test.ts (14) and photo-crop-phone.test.ts (5), 18 of them seen failing on the old
  code first; plan-words-phone.test.ts holds the new Help sentence. Whole backend suite: 4971 passed, 4 failed (the old
  clock failures in plan-under-way-236e), 12 skipped. Local walk (scratch b219-walk.mjs) as Ken, another traveler and Andy at 375,
  393, 402 and 440 points.

## 2026-12-24 — Batch 222: photos people talk about

- Reactions, as in the iPhone's Messages, on any shared photo in the full-screen viewer: touch and hold the photo, or
  the face button at its lower right. The bar holds Messages' six (❤️ 👍 👎 😂 ‼️ ❓), the person's three recent others,
  and "More emoji", which opens every emoji of Unicode 15.1 laid out as the iPhone's emoji keyboard, with search. One
  reaction a person; a new one replaces it, the same again takes it off. Under the photo each emoji once with its count
  and mine in a ring; a tap shows who. Thumbnails carry up to three on a small pill. SPEC §3.8.2.
- A few words under a shared photo: "Say something about this photo" and "Send", up to 280 characters, kept as written.
  The writer, or the photo's taker, can remove them. The viewer moves above the keyboard while typing. The taker's
  caption buttons read "Add a caption" and "Change the caption". SPEC §3.8.2.
- Home's Photos row in three forms: "New photos from {names}" with four of them (opens Photos at that day); "On your
  photos" with the newest reactions and words on one's own (opens that photo); otherwise "Photos", "Everyone's shared
  photos, and yours, by day". A photo now records when it was shared; when a person last looked is kept on Wander.
  SPEC §3.8.2.
- The evening line: from 8 PM, on today's page and in Home's row, "6 of today's photos are just yours." with "Choose
  which to share" (Photos, with those chosen; nothing shared until the button) and "Not tonight". SPEC §3.8.2.
- Following from home: Andy and Julie open on "Yesterday in {city}" (or "Today in {city}") with that day's photos from
  Ken and Larisa; they react from the full set, and their reactions reach only Ken and Larisa. No one else on the trip
  receives a follower's reaction or name, and followers receive no other traveler's reactions or words. A reaction is
  their one new write; they write no words. SPEC §27.
- Server: tables trip_photo_reactions and trip_photo_words, column trip_photos.shared_at; routes PUT/DELETE
  /api/trip-photos/:id/reaction, POST /api/trip-photos/:id/words, DELETE /api/trip-photos/words/:wordsId, POST
  /api/trip-photos/seen; the list gives each photo sharedAt, reactions and words, filtered for the caller. The live
  stream's news of a reaction or words names no one (every member's phone hears it, a follower's included).
- Fixed: since Batch 220 the open screen of someone following from home was sent the name of whoever changed anything
  on the trip and the words for it. It is now told only to ask again, with no name and no words, and no notice shows
  over their screen. Nobody was following yet, so no phone received one.
- Fixed before it went live: a reaction or words from someone no longer on the trip at all reaches no one but themself
  (backend/tests/photo-talk-left-trip.test.ts). The one reader's finding.
- Help, Notes: "Touch and hold a shared photo to react with any emoji. You can also write a few words under it."
- Chat parity: none; Help tells Scout the steps.

## 2026-12-24 — Batch 221: every photo on one page, choosing many, and what Andy and Julie see from home

- New page, Photos (/photos): every photo a person may see, by day, newest day first, each day opening with its first
  photo across the width and the rest three across; another person's photo carries their first name, one's own kept
  back says "Just me". Reached from "All photos ›" on a day's photo row (opens at that day), from the story's header,
  and from a new Home row "Photos" with the four newest (no row while there are none; in the list under the calendar,
  so today's card never moves). SPEC §3.8.1.
- Choosing many, as in the iPhone's Photos: Select, then tap photos, "Select this day" or "Select all", then "Share with
  the trip" or "Keep just for me" in a bar above the bottom bar. One request (PATCH /api/trip-photos/trip/:tripId/share)
  changes only the person's own photos; the line after says how many changed. SPEC §3.8.1.
- Save to my Photos: on a shared photo someone else added, the viewer hands the photo's file to the iPhone's share
  sheet; a phone whose sheet takes no file is told to touch and hold the photo. Several at once from select mode.
  SPEC §3.8.1.
- The viewer: the taker's first name, and under it the day and city when opened from Photos; a swipe carries on from
  one day into the next there. SPEC §3.8.1.
- Ken and Larisa, while someone follows the trip from home: "Andy and Julie see what you share, from home." in the
  bar, the viewer and under the day row's box. Nobody else is shown it. SPEC §3.8.1, §27.
- Following from home: Andy and Julie now see what Ken and Larisa shared, and nothing else: a Home card "Photos from
  Ken and Larisa", the Photos page with nothing to change, and each day's such photos read only. The server answers
  their list and each picture by one rule (a photo of anyone else, or kept back, answers 404 as an unknown one does);
  adding or changing a photo stays refused. SPEC §27.
- Help, Notes: how to see every photo, choose many and save someone else's.
- Chat parity: none; Help tells Scout the steps.

## 2026-12-24 — Batch 246: Khmer a person can show

- Phrases, Khmer tab: each of the seven everyday lines (Hello, Thank you, Yes, No, How much?, Excuse me, Delicious!)
  shows its Khmer writing and "Show large", the same row a line added with writing has. The Latin letters and the
  sounding-out stay. "Yes" shows both words, a man's and a woman's, and says so under its title. Vietnamese and
  Japanese lines are unchanged (lib/phraseOrder EVERYDAY_WRITING). SPEC §10, the everyday Khmer lines.
- Phrases, Khmer and Japanese tabs: the allergy card's row and its Show large tell the person holding the phone, in
  one small line, that no Khmer (or Japanese) reader has checked this draft yet. Never inside the card a stranger
  reads; Vietnam's card, which a reader in Hanoi wrote, has no such line (lib/phraseOrder draftNote). SPEC §10, a card
  no local reader has read.
- The Khmer allergy card's words follow the Hanoi hotel card's short shape (data only, in the trip's words file). SPEC
  §10, the Khmer card in the hotel card's short shape.
- Phrases, Khmer tab, the allergy card's Show large: the Khmer is the main writing. The English block at the card's foot
  is drawn under it at 0.8 of its size, in the same card and the same fit; at 393 × 852 the Khmer grows from 15.2 px to
  at least 16.6 px and the card still needs no scroll. The Vietnamese and Japanese cards are unchanged (lib/phraseOrder
  englishBlock). SPEC §10, on the Khmer card the Khmer is the main writing.

## 2026-12-24 — Batch 245: Home never says you are somewhere you have left

- Home: "Until you leave · {the hotel you woke in}" goes once the plan has you gone. On Dec 26 at 9:30 AM, landed in
  Danang, Home still named the Metropole: that day has no timed flight, train or transfer, only the 5:45 AM "Leave the
  Metropole" line, so the old rule waited for noon. Now a check-out's own hour (once passed, never earlier), a flight or
  train begun, the line tonight's check-in is put before (Dec 25's 10:30 AM meeting), or a transfer or "Leave …" line
  the minute after it starts; noon with none (lib/homeFirst wokeHotelGoneAt). SPEC: Batch 232r part two.
- Day page: a closed check-in row's address is a second line under its title, with the time column beside both. On Jan
  2 from 3:00 PM Japan time the three-line time column ("from / 3:00 PM / Japan time") pushed the address a line and a
  half below the title. Every check-in row's address now sits 2 pt under the title's column, as a second line does;
  every other row is drawn as before. SPEC: a hotel's address, one tap from a car app.
- Home, on the December plan: once every ride of your own today has ended, the flights, trains and landings Home keeps
  all day leave the card, and so does the border's row, so the evening leads with tonight's hotel and its address. Jan
  7 at 9:00 PM no longer lists the 7:05 PM train that arrived at 8:23 PM; Jan 2 from 3:00 PM no longer leads with the
  morning's landing, train and "Entering Japan today" (lib/homeFirst ridesDoneAt). SPEC: Home's card, Batch 232b.

## 2026-12-24 — Batch 244: "Then" and "Started" on the day page, tomorrow's lines for everyone, clock words, the landing

- Day page: the next line says "Then" only when the list draws above it a line of the person's under way or an untimed
  line of theirs still ahead; otherwise "Next". On Dec 24 at 2:00 PM Ken's and Larisa's page read "THEN · IN 2
  HR" over the 4:30 PM plan because an untimed night line, drawn below it, was still ahead (lib/daySimple nextWord).
  Dec 26's "Flight to Danang" above the 9:30 AM arrival keeps "Then" (Batch 165).
- Day page: a plan the person added that Home shows as "Started" is marked under way there too, lit "Started" when
  nothing ahead is lit, else "Started" over its time. One rule for both (lib/homeFirst addedPlanUnderWay).
- Day page: a plan line is marked "Started" only while Home's card still says it, two hours from its start. The day's
  last timed line stays out of "Earlier today" for three hours (doneThrough), but from its second hour Home reads
  "Nothing more on the plan for you today", so the day page drew "STARTED" over a line Home had let go
  (lib/daySimple underWayOnDay, homeFirst leadsUntil).
- Day page and Home: no country's clock words under "On arrival", "After landing" or "Morning"; every clock time keeps
  its words (lib/guideDisplay clockWordsBeside).
- Home: tomorrow's lines are the same whether or not the person has a line today, so Dec 24's Solis check-out shows to
  people with a plan that day as to those with none (lib/homeFirst tomorrowPreview, was tomorrowGroup).
- Home: under "The others today" a plan someone added goes where the day page puts it, before the evening's untimed
  line (lib/homeFirst addedPlanSlot).
- Day page: after "See everyone's day" or "What the others do today", nothing above the others' row is cut by the top
  bar (DayPage cutByBar). Only a real iPhone confirms Safari's scroll.
- Not built: Home showing Dec 26's ride while it is under way (Fix 5). The code's rule puts a begun line behind at once
  when an untimed line of the person's follows it, so the ride is never under way. Left out by the lead: it needs an
  end time for the ride from the plan's source, never a new rule.
- Round two (the fresh reader of 85e0d36):
  - Home: tomorrow's rows never lose what a person cannot get wrong tomorrow. Always a check-out, the first timed line
    and the row the old bottom Tomorrow row showed (Dec 31 at 7:00 AM: the 7:25 PM flight again); a sentence with no
    time or a line marked "Optional" takes a row only when no other line is left; the rows in the day page's order
    (lib/homeFirst tomorrowPreview, tomorrowFiller; TripGlance tomorrowKeep).
  - Day page: another person's plan Home shows as "Started" has the same small "Started" over its time, never lit.
  - Home and the day page: a line has begun at its own minute on both (lib/homeFirst timedLinePassed), and Home draws a
    begun line above a later one (lib/homeFirst begunFirst).
  - Day page: a to-do is never under way (lib/daySimple underWayOnDay). At 10:15 PM on Dec 31 it lit "STARTED" over
    "Passed · Free cancellation ends …" while Home said "Ended"; now the card is closed and quiet, nothing is lit, and a
    passed to-do no longer turns the next line's "Next" into "Then".
- Round three (the second fresh reader of b239f52):
  - Day page: a check-in is never under way, as Home never calls one started (lib/daySimple underWayOnDay now asks
    Home's timedLinePassed). On Jan 7 "Started" sat over the Tokyo hotel's "On arrival" check-in while the bus and the
    train were still ahead, and the bus read "THEN"; it reads "NEXT" again. On Jan 2 the mountain hotel's check-in is no
    longer lit "STARTED" from 3:00 PM into the night.
  - Day page: the lit card says "Started" once. At a line's own minute it no longer also carries the small "Started"
    over its time (lib/daySimple smallStarted).
- SPEC 2.2 (Batch 244), the day page's "Started" paragraph, the tomorrow-lines and "See everyone's day" paragraphs.
  Tests: b244-phone.test.ts (29 tests; 28 fail on b4238b6, the one that passes there is the class still "Started" at
  5:59 PM; 29 of 29 after; round two brings it to 40, 8 failing on 3283499, 40 of 40 after; R2-5 to 46, 3 failing on 3283499, 46 of 46 after; round three to 53, 4 failing on b239f52, 53 of 53 after); start-simple-232h,
  day-started-232r2b, b243-round-three, day-none-mine-232r and time-was-237 brought to the new source text. Chat
  parity: no new action on screen.

## 2026-12-24 — Dec 25's check-in before the meeting; the others' rows; one line's note; Scout for a day with nothing

- Dec 25: the Metropole check-in now stands above the 10:30 AM meeting on the day page, on tomorrow's row on Home and on
  Home's card that morning (it was drawn after it, so someone could walk to the meeting with their bags). The fact is a
  stay's `checkInBefore` in the plan file; the plan tool numbers the check-in just before that line, and the phone and the
  server read the number (lib/guideDisplay checkinBefore, services/planUnderWay). No other day's order moved.
- Home: another person's check-in or check-out reads "<name> checks in" ("check in" for two or more). A day's card with
  one own line left gives the plan's note under it, three lines at most. A plan someone else added, whose words name
  neither the reader nor everyone, stands under "The others today" with "Added by …", not under "Next for you". Before
  the trip, "the plan has the others in <city>".
- Scout's panel: the first-open sentence ends at "…online." when the questions are drawn; the how-to line has a short
  form for a small screen; the Tell Ken card is whole when it first appears (components/ChatBubble, lib/scoutWelcome).
- Scout: someone the plan has nothing for today is told so plainly, then their next plan line with its day, time and
  place, worked out by Wander and sent with RIGHT NOW (planUnderWay askerTodayWords). The prompt no longer tells Scout to
  say "The plan doesn't say whether your family is on them; Larisa would know" of lines the plan gives to named people;
  "Larisa would know" stays for joining one. What to wear: each sentence agrees with the one before, and a part of the
  day is named by its clock. Chat parity: none of this is a new action on screen; Scout already reads added plans with
  who added them.
- SPEC 2.2 (Batch 243), 7.5 (Scout's first open). Tests: b243-phone.test.ts (19 of 23 failed on 7676cbc; 24 of 24
  after), b243-server.test.ts (9 of 11 failed on 7676cbc; 11 of 11 after); older tests brought to the new source text:
  b242-scout-open, start-simple-232g, home-236-round-three, scout-plan-trip (its copy of the block); scout-line-place
  takes the plan's own note out before its check (it failed on 7676cbc).
- Round three (the fresh reader's findings 1 and 2). The day page says whose an added plan is by Home's rule: on Dec 24 a
  person with nothing of their own read "Nothing on the plan for you today." over three added plans, one of them for
  everyone, and another person's coffee marked "NEXT". Now the plan that is theirs is Next, and the others' fold with the
  others' lines. Dec 29's "7:00 AM Cambodia time" over tomorrow's breakfast in Hoi An is gone: a time says its clock only
  when the phone's clock reads differently, and then names the country the line is in ("Vietnam time" for Dec 30's
  morning, on a phone in California). Tests: b243-round-three-phone.test.ts (10 of 11 failed on 476f4b4, then a twelfth
  for Home's card lines; 12 of 12 after); day-none-mine-232r brought to the new source text.
- Round three, the heading (the reader's finding 4, the lead's ruling). On Dec 26 and Dec 29 at 2:00 PM Home said
  "YOUR DAY, IN ORDER" over one dinner with no time. One row with no clock time now sits under "For you today"; one
  timed row keeps "Next for you"; two or more rows read as before. Tests: b243-round-three-phone.test.ts section 3 (1 of
  3 failed on ccac300, 3 of 3 after); start-simple-232m7's single "After landing" row brought to the new heading.
- Round four (the second reader). "See everyone's day ›" on Home opens the day with the others' plans already open: on
  Dec 24 a person with nothing of their own tapped it and met them closed behind "What the others do today (3)". Every
  other way into the day keeps them closed. Tests: b243-round-four-phone.test.ts section 1 (2 of 2 failed on 5837d06);
  start-simple-232m7 brought to the new source text.
- Round four, papers. Andy and Julie, who follow the trip from home, read "Papers for immigration in Cambodia · You
  arrive in Cambodia on Wed, Dec 30" from Dec 28 to Dec 30, and the same for Japan on Dec 31 and Jan 1. Their screens
  are drawn as the person they follow, so the plan's crossings read as theirs. Every papers screen now asks
  lib/borders papersBorders, which gives none when the sign-in follows from home. Ken, Larisa and every traveler keep
  the same cards word for word. Tests: b243-round-four-phone.test.ts section 2 (4 of 4 failed on 62516c4, 4 of 4
  after).

## 2026-12-23 — Scout's first open shows the four questions first

- A person opening Scout for the first time got six lines of how-to, one suggested question, and the yellow "Tell Ken"
  card asking for feedback on a thing they had not used yet. The welcome is now two sentences, the four questions, and
  one smaller line on the mic and the camera (a computer's words for the paperclip). The line shows only when it fits
  whole under the questions; the welcome's own space above "I'm Scout" is gone so all four questions fit at 393 pt.
- The "Tell Ken" card never shows while the conversation is empty. From the first answer on it keeps its own days and
  stands in the conversation under the newest answer, never in the box's form (components/ChatBubble; lib/scoutWelcome).
- SPEC 7.5 (offers and tips; Scout's first open). Test: b242-scout-open-phone.test.ts (12 of 12 failed on
  57d7889, 12 of 12 after); three older phone tests read the old source text and were brought to the new.

## 2026-12-23 — Home's card drops an untimed flight line and the others' lines their own card has dropped

- A plan line that names a flight and gives no time (kind "travel", "Flight to Danang") was kept on Home's card all day
  with the person's own flights and trains, and opened the afternoon and evening list after the landing and the ride
  written under it had passed. Only a flight or train with a clock time stays all day now (lib/homeFirst
  travelAllDay); the untimed line goes by the day page's rule for untimed lines.
- "The others today" kept a line of theirs after their own card had dropped it: an untimed line of two people after a
  timed line of the whole group had begun, and a 1:00 PM lunch at 2:00 PM with an untimed line of theirs after it. It
  now also leaves out what the day page's rule holds behind for the line's first person (lib/homeFirst othersBehind).
- SPEC 2.2 (Batch 242, Round Two). Test: b242-round-two-phone.test.ts (7 of 8 failed on 8742b46, 8 of 8 after); four
  older phone tests read the old source text and were brought to the new.

## 2026-12-23 — Home never puts tomorrow above something still ahead today

- Home's card drew "Tomorrow · 5:30 PM · was 5:00 PM" above "The others today" whenever tomorrow held a time the plan
  moved, at any hour: at 10:30 AM a reader saw tomorrow's tour above the others' 4:00 PM class. "The others today" now
  always stands before Tomorrow (components/HomeFirst; the others' lines that are over already leave the card).
- SPEC 2.2 (Batch 242 paragraph) and 28's line on the card's order. Test: b242-home-order-phone.test.ts draws the card
  (5 of 7 failed on 888bbb9, 7 of 7 after); nine older phone tests read the old source text and were brought to the new.

## 2026-12-22 — Bold where a cited part begins or ends keeps its space

- The join above missed bold at the meeting point: "since" + "**the plan**" and "**Train Street**" + "then" still ran
  together. Bold now counts as the word it wraps. A "**" opens or has closed only when the marks before it pair up,
  so an open one keeps to its word ("**" + "Hanoi**"); two digits still never part, and a single "*" is left alone.
  Test: answer-sources.test.ts (two new; the bold shapes failed before, the pins passed before and after).

## 2026-12-22 — Scout's words no longer run together where a cited part begins

- The final walk's moment 6 read "walking shoes, sincethe plan has your family" and "Train Street, andthe cooking
  class"; the exam's "Japan timeon ZIPAIR" was the same. Each was where a cited part of the answer begins: the API
  sends it as a new piece without its leading space, and the join added a space only after a finished sentence or
  before a bracket. Now a word or number after a word, a number, a comma or a closing mark gets its space. Two digits
  never part (also across a thousands comma), and an apostrophe, hyphen or mark at a piece's start stays on its word.
  Test: answer-sources.test.ts (two new; the seen shapes failed before, the pins passed before and after). Both
  trips' answers go through this join.

## 2026-12-22 — The day page draws every row it is given exactly once

- A timed line now brings the untimed lines written after it wherever it is drawn: at the evening's end (a late to-do)
  or after a ride (a check-in with an hour). Before, those lines were lost. A check-in that follows a ride is no longer
  also drawn after the line written before it, where it showed twice. Both came from older rules (7f9a8d0 failed 20 of
  400 generated days, 8310b16 18); no day in today's plan has either shape, and all 156 real lists keep every row once.
  Test: guided-day-order-phone.test.ts (a late to-do with a line after it, failing on 1f44be4; 400 generated days, each
  row exactly once, 18 failing on 1f44be4).

## 2026-12-22 — A to-do that ends at 11:59 PM comes after the evening's dinner

- The day-order check on every day from Dec 20 to Jan 1, for each traveler, found one move the check-in change did not
  mean. On one family's Dec 30, a free cancellation ending at 11:59 PM in Tokyo sat between the check-in and the dinner.
  A to-do that ends with its day (from 11 PM on its own clock) and after the day's last timed line now comes after the
  evening's lines, before the to-dos with no time. An earlier hour keeps its place. Across all 156 lists, only Dec 26 and
  Dec 30 differ from 7f9a8d0, each by the check-in coming before the dinner. Test: guided-day-order-phone.test.ts (4 new;
  3 failed on 8310b16, the fourth pins an earlier hour in place).

## 2026-12-22 — Backroads' app days: the check-in before an untimed dinner; "Backroads sets the times." only with no times; an unspaced em dash

- Scout's plan-trip answers: an em dash with no spaces between two words ("Train Street—the plan sets no time") is mended
  like a spaced one when a lowercase word follows it. "Hanoi—Hue" and an unspaced en dash ("Ueno–Tokyo Line", "Siem
  Reap–Angkor") stay. Test: b241-round-four-dashes.test.ts (6 of 26 failed before).
- Not changed, noted: one exam answer read "9:25 PM Japan timeon ZIPAIR ZG026". "on ZIPAIR ZG026 from Narita" was a
  cited piece, and the model wrote no space before it. piecesOfStep (answerSources.ts) joins pieces as written and adds a
  space only after a sentence's end or before a bracket, so the slip reached the screen.

The plan now holds Backroads' app clock times for Dec 25 to Jan 1. Two things on the day page read wrong on those days.
- A check-in with no time is lived before the evening's lines with no time. A dinner written after the day's last timed
  line stays in the evening, after the check-in. Dec 30 reads the 11:30 shuttle, the flight, the check-in, then dinner;
  Dec 26 reads the 12:00 tour, the check-in, then dinner. A line with no time between two timed lines still follows the
  one before it (Dec 4 2026). `sortPlanDay` in guideDisplay.ts.
- "Backroads sets the times." shows only when the tour day has no timed line at all (`backroadsSetsTimes`); a timed
  check-in or a plan added in Wander is no line. DayPage's `guidedNoClock` asks it.
- Test: backend/tests/guided-day-order-phone.test.ts (7 of 9 failed on the code before).

## 2026-12-22 — Batch 241 round four: Scout never calls anything on the plan a "line"; a followed button closes Scout; earlier days fold

- On the plan trip, a button in Scout's answer ("Open Budget ›") closes Scout completely: the page stands alone, with
  no small bar repeating its fact, and the "Ask Scout" tab is the way back to the conversation as it was. A button for
  the page already behind the sheet just closes the sheet. The small bar stays for the chevron. Japan as before.
- On the plan trip, Scout opened on a later day folds every earlier day into one row at the top, "Earlier · Tue, Dec
  22 ›" ("Earlier ›" for several days), opened in place by a tap and folded again at the next opening. Nothing from an
  earlier day, its marks or its buttons, is in the log while folded, and it stays folded after a new question. A
  person who has asked Scout before opens on "Today", "Ask me anything about the trip." and the questions, never the
  first-time paragraph; on Budget the first question is "Who pays next?".
- With no payments in Budget, Scout says so, then that a payment just made can be added in Budget or told to Scout. It
  no longer says whoever pays next can just pay it (it cannot know what was paid outside Wander).
- "The rest of your family (…), with Ken and Larisa, may be on …": the aside closes with a comma.

- On the plan trip, what Wander hands Scout about where the others are ("Where the others are by the plan right now")
  reads as a guide speaking: each fact its own short sentence, and a plan's name with no quotation marks round it.
  "Sam and Tess may be out now on City exploration, coffee on Train Street. The plan sets no time for it. Its own words
  name the place: Train Street. The plan holds no address for it, so directions to Train Street are a Maps search for
  those words.", "The plan has nothing today for …", "… are on Food tour. It began at 6:00 PM. It is at Hoi An Old
  Town.", "Nothing on the plan is under way for …", "Nothing on today's plan has begun yet for …", "Next for them is
  Cooking class. It is set for 4:00 PM.", "Nothing else on their plan today has a time." Several plans with no time:
  "… may be out now on one of three plans", each named once, and "no address" said once for them. It said "lines the
  plan gives no time" and "the plan has no line for them today", and Scout repeated "lines" to a traveler, then hung
  the plan's quoted title on a dash. Every fact and guard stays: something with no time is never said to be on or not
  on, "the plan holds no address for it", a place its own words name is said in those words, the people as before
  (SPEC §25.5). The words after it ask Scout to give the facts as they are, a plan's name in the flow of its sentence.
- The plan trip's prompt gains two sentences: never call something in the plan a line, a row, an entry or an item
  (name it, or say "plan"); say a plan's name in the flow of the sentence, never in quotation marks, and never join two
  clauses with a dash. The empty same-day list, DAY BY DAY's note on a moved time and its note on a time the plan names
  no one for lose the same word on a plan trip.
- On the plan trip Scout no longer says that a Maps button only searches and to check the spot it finds: the caption
  under the buttons says it, and Scout saying it too put it twice on one screen. The prompt's "Where is everyone?"
  bullet, the words after where the others are, and the directions tool's note on a plan trip now say the buttons carry
  that caution. Japan's prompt, tools and context are unchanged.
- On the plan trip, Scout's answer never joins two clauses with a dash, in what is shown, kept, sent to the lock screen
  and read aloud: an em or en dash with spaces round it becomes a full stop, two in one sentence become brackets, and
  one between two numbers or clock times becomes "to" ("4:00 to 5:30 PM") (services/scoutDashes.ts, after an unasked
  draft is taken out and before Sources). The prompt said it, and Scout still wrote "…coffee on Train Street — the plan
  sets no time for it." A plain hyphen is never touched (an address's "53-55", a date, a flight or phone number,
  "check-in"), nor a web address, a link or inline code, nor a list's dash at a line's start. Only Scout's own words
  are mended: Sources shows the plan's words as written, and each piece of the answer is cut from the mended answer, so
  Sources finds it there word for word. Japan's answers are unchanged.

## 2026-12-22 — Batch 241 round three: from three fresh readers of the paid walk

- Home before a person's first day: over the city's band the heading reads "You leave tomorrow for" (or "in N days
  for"), so "Hanoi" under it reads as where they fly to, not a city they leave. Plan trips only.
- A landing's line under its row never says the row's own time again: "Due to land at 11:05 PM" under "11:05 PM · You
  land at …" is not drawn; in the air it reads "Should be in the air now, by the schedule", after it "A delay wouldn't
  show here". A phone on another clock still gets the landing in the trip's time and its own. Home and the day page.
- Scout's small bar draws no "↩ Back" on a screen whose own Back goes to the same place: every screen whose "‹ Back"
  steps back (Budget, What changed, Notes, People, Settings, How Wander works, a day, and the rest), and Weather and
  the whole trip when the bar would go Home. Home keeps it. Plan trips only.
- Scout opened on a later day than its newest exchange opens on today: a "Today" mark at the top of the view, the
  opening words and suggested questions under it, the older exchange above. The same day, as before. Plan trips only.
- Two Maps buttons that search for the same words carry "Maps will search for …" once, under the last. Plan trips only.
- Home's row for a plan someone added carries the day page's own words under it, small: "Added by <name>" ("Added by
  you" for the person who added it, as the day page says). Plan trips only.
- Test: b241-round-three-phone.test.ts (12 failing on 22e5605). SPEC §2.2, §3.5, §7.5, §7.7.

## 2026-12-22 — Batch 241 round two: from the code review

- Japan's Sources are exactly as before 241 (an empty heading under "Worked out by Scout" is hidden on a plan trip only).
- Scout's sheet grows only for an answer that arrives while the panel is open, and never for one that moves the screen.
- Scout's take-off tool knows the asker by the signed-in person's id, as the day page's route does.
- Budget's tab is the "$" always on a plan trip only; Japan's trip keeps its mark as before.
- The pinned day mark sits at the list's very top edge: message text no longer slides past in a 12 pt strip above it.
- Test: b241-round-two-phone.test.ts (6 failing on 8fb3ec9). SPEC §7.5, §24.8.

## 2026-12-22 — Batch 241: what three fresh readers found in the walk of the new Home for everybody

- **Talking to Scout with no keyboard.** On a phone, opening Scout no longer puts the cursor in its box, from Home's row,
  the bar's tab, a question or "Ask that": the keyboard rises when the person taps the box. A computer's box is ready as
  before. Home's Scout row has a mic at its right end, "Talk to Scout": one tap opens Scout already listening, and the
  words wait in the box until Send. Scout's welcome says so: "Tap the mic to talk; your words wait in the box until you
  send them." SPEC §7.5, §2.1.
- **Scout's old money words beside newer money.** Budget's Scout strip no longer repeats a money answer older than a
  payment added, changed, taken off or put back on the phone; it falls back to its neutral words. The day mark of the
  messages in view stays pinned at the top of Scout's list, so an answer from another day always shows its day. The
  strip's Back names where it goes: "↩ Back to Home". SPEC §7.5, §24.10.
- **The tie said once.** Families that owe the same are shown the same amount, each rounded on its own ($34.51 and
  $34.51, where a cent was handed to one of them so the parts added up). Budget names both families in its headline, then
  one line: "To be even now, each would pay <the family ahead> $34.51." The line on what each has paid against its share
  is gone. Scout says it the same way, once. SPEC §24.2, §24.3, §24.10.
- **Budget's small things, on the new Home.** "No payments added yet." (Scout: "No payments have been added yet"). The
  link at the page's foot reads "See every change" and opens "Every change". Budget's tab is the "$" always. With the
  keys up, the split line ("Split 9 ways, about $10.22 each.") stands right above them. "Start fresh" sits in Scout's
  header, whole; its question still comes at the conversation's end. SPEC §24.8, §24.9, §7.5.
- **A changed time for tomorrow on the first screen.** "The others today" drops their lines that are over, by the same
  clock rule as a person's own lines. When the person's own tomorrow holds a moved time, Tomorrow stands above "The
  others today". Home's "What changed" row names the newest change for everyone (it was named for a planner only). A
  time the plan moved, on a line still to come for the person, names the row first ("Foodie tour, Wed Dec 23, moved
  from 5:00 PM to 5:30 PM"); the What changed page opens with every moved time under "Times that changed", one the
  person is not on saying whose it is. Read from the lines themselves; nothing new is kept. SPEC §2.2, §17.
- **Scout's answer and its buttons in view.** An answer longer than the half sheet holds, with its question and
  buttons, grows the sheet to tall as it arrives, once, the question's own line at the top; it never shrinks back by
  itself and never grows with the keyboard up. The question shows above its answer. SPEC §7.5.
- **Maps buttons that only hold words.** On the day page, Walk and Taxi on a place that is only words say "Maps will
  search for "…". Check it's the right place before you go.", as Scout's buttons do. SPEC §3.4.
- **Sources says whose words are whose.** On a trip built from a plan, "Sources" under an answer shows Scout's sentence
  under "Scout said", and under it each source's own words: "The plan" with the plan line as Wander holds it, "Added by
  Wander" for an address Wander found (with where, when the plan records it), "The forecast" for a temperature. A plan
  keeps no cell of Larisa's sheet, so her name never heads Wander's reading of it, and a heading with nothing under it
  never shows. Advice with no source sits under "Scout's own words". An answer kept from before this batch carries no
  line words, so under its sentence one plain line says "From the plan. Its words weren't kept with this older answer."
  The plan file's day field `linePlaceFrom` records where a line's
  place was found; the plan tool keeps it beside the photo places. SPEC §7.6.
- **Taking an added plan off a day.** "Take off this day" shows to the person who added the plan and to the trip's first
  member only, the rule the maybes had; the server and Scout's tool refuse anyone else, saying who can. The ask-first
  step and the What changed record stay. SPEC §3.5.
- **The bar.** Scout's tab is drawn dark only while Scout's panel is open, and reads "Ask Scout"; at rest it is drawn like
  the other tabs, with the same speech bubble Home's Scout row leads with. Today's card link reads "See all of Today ›".
  SPEC §28.

## 2026-12-21 — Batch 240: seven things fresh readers found on the new Home (behind the start-simple switch)

- **"Where should everyone be now?"** replaces "Where is everyone right now?": Wander cannot see people, and a question it
  offers no longer suggests it can.
- **"Who pays next?"** leads the questions from 6 PM to 11 PM, so the evening says Wander keeps it.
- **The others' plans today** stand above Tomorrow, with today's things; a Tomorrow with nothing for the person says so
  beside the city.
- **Scout's nightly ask** shows on the new Home only from 5 PM, and says plainly what the phone will do.
- **A begun thing leads the card for two hours**, or until its end: "Started 3:00 PM · Coffee at Cafe Dinh" no longer
  leads at 9 PM.
- **"start" on the map's dark label** is readable on the new Home.
- **The questions' row fades** before its edge at every width.

## 2026-12-21 — Batch 238: the new Home's map no longer cuts off a city on a phone that used the older Home

- **The map fits the new Home's 180 pt box** on a phone that kept a view from the older Home, when it drew the map 216 to
  234 pt tall. Ken's iPhone drew that view's zoom in the smaller box: Hanoi's marker and "start" were cut by the map's top
  edge, and the view was kept again on every visit. A view is now used only at the height it was fitted for; the new
  Home keeps its own. The older Home is unchanged. SPEC, Home's map.

## 2026-12-21 — Batch 239: Scout's words, Scout's panel and money (the lead's rulings after the walk was judged)

- **A place a line's own words name is said**: asked where everyone was, Scout said the plan "gives no place" for "City
  exploration, coffee on Train Street". Why: what Wander sends with the question called every line with no address "a
  line the plan gives no place", whatever its words. Now it sends "Train Street" as the place in its words, and Scout
  says it with a directions button that searches Maps for those words, said as a search. December's prompt only;
  Japan's is unchanged. SPEC §25 (Scout's words), §24 (Budget), §7.5 (the panel).
- **A line with no time is never "not under way"**: Wander's words say they may be on it now, and Scout never says
  "nothing's under way" or "untimed". The people come family by family, the asker's own first as "the rest of your
  family (…)".
- **"Who pays next?" ends with the way to add a payment**: a button to Budget under Scout's answer.
- **A payment for today leaves out whoever lands later than now**: a 9 PM dinner on someone's first day was split with
  them while their plan had them landing at 11:05 PM. The sheet now reads "✓ Everyone on the trip now (9)", says
  "<name> lands at 11:05 PM, so isn't counted.", and "Count <name> too" counts them. Scout keeps it the same way.
- **In a tie the amount is said once**, and the heading never ends a line on "or". The entry sheet is named "Add a
  payment", as its button.
- **Scout's panel**: a day mark ("Yesterday", "Today") between messages of different days; no suggested question
  appears after the panel has opened.
- **Round two (the lead's reading of the diff)**: a place is read from a line's words only when it is one. "booked on
  Viator" names where it was booked, so the next "at" is tried ("pick-up at the Hôtel des Arts"); a name runs through
  "des", "de la", "of the" and "&" ("Hôtel des Arts", "Temple of Literature"); a weekday, a month, or a lone "Hotel",
  "Home", "Airport" or "Station" is no place. A line whose words name no place is said as one "the plan holds no
  address for" ("no place" read false beside "Ninh Binh private tour"). Three families on one line are said as one run
  of names after "with". A payment kept from a phone's sheet with no list is shared by everyone on the trip that day,
  as that sheet said: only Scout's add leaves a later lander out by itself.

## 2026-12-21 — Batch 236, round seven: the lead's one ruling after reader 236-f (behind the start-simple switch)

- **The evening question and the nightly ask** in Scout's card stand 12.5 pt under their hairline, as their answers stand
  12 pt above the card's edge (16.5 above before). Nothing else on Home moved. SPEC §28.

## 2026-12-21 — Batch 236, round six: the lead's rulings after reader 236-e (behind the start-simple switch)

- **One hairline above the deadlines**: two lines stood 19 pt apart with nothing between, then 15.5 pt to the heading;
  now the one hairline and one section step. The walks' check fails on two hairlines with nothing between. SPEC §28.
- **Tonight's box padded evenly**: 12 pt above its first words, at each side and under its last buttons (8 under them
  before); the night flight's one line centred; the move day's divider 12 pt from the buttons above and the words below.
- **Taps meant for Scout open Scout**: a planner's review chip reached 12 pt into Scout's card; its reach now ends above
  the card, as the trip's name's does. A tap 2 pt inside the card's top edge opens Scout at five places across.
- **The day card's foot** is 16 to 20 pt under its last words at every moment (20.5 to 24.5 before).
- **"Before your flight"**: on Jan 1 at 1 PM, the shuttle, PG908 and JL034 first, then under "BEFORE YOUR FLIGHT" the
  temple shuttle, the biking and the brunch, which read as still ahead under the 10:05 PM flight.
- **The questions' row fades at its left edge** once scrolled, as at its right.

## 2026-12-21 — Batch 236, round five: the lead's rulings after reader 236-d (behind the start-simple switch)

- **One spacing scale** on the new Home: between two cards 12 to 16 pt; inside the day's card one section step, 19 pt,
  above Tonight's box, Tomorrow, the deadlines and "The others today", where it measured 22.5 to 28 before; a list
  another part follows ends with its own hairline. A planner's "N to review ›" chip is the row's 20 pt. SPEC §28.
- **The way to the airport goes with its flight**: on Jan 1 at 1 PM, "Shuttle to Siem Reap airport" stands directly above
  the 7:25 PM flight it leads to, no time added. SPEC §28.

## 2026-12-21 — Batch 236, round four: the lead's rulings after reader 236-c (behind the start-simple switch)

- **The top**: from row 2's words to Scout's card is the cards' own step, 12 to 16 pt; 71 pt from the map's foot to
  Scout's card (74 for a planner). A planner's trip name is never cut for "N to review ›": the dates leave whole first,
  and a name too long alone ends "…" with no space before it. SPEC §28.
- **Scout's card**: "Ask Scout anything about the trip" and its questions at every hour; the evening question or the
  nightly ask under them, answered with outlined buttons. Even padding: its first line centred in 44 pt from its top
  edge, 8 pt above and below each chip. SPEC §28.
- **The day's card**: the person's own flight or train still ahead is the first row ("For you today" over it when it
  stands above an earlier line); "Morning:" lines leave after noon
  and "Afternoon:" after 5:00 PM; own today, Tonight, Tomorrow, then the others; a night on a plane says the landing
  once ("Tonight · on the plane, JL034 to Tokyo Haneda"); "Directions ↗" centred on its row; the band says "rain
  0.22 in, 65% chance" and no forecast note. SPEC §28.
- **The foot**: the page fades into its background before the floating bar, so no half-letters show under it. SPEC §28.

## 2026-12-21 — Batch 237: a moved start time says what it was, for everyone; Scout's mic raises no keyboard

- **A time the plan moved**: when a new reading of the plan moves a line's start and the reader is sure it is the same
  line (same day, same words), the line keeps the time it had (guide_items.time_was, a new nullable column: the deploy
  pushes the schema before the code). Every person now sees "was 5:00 PM" beside the new time on the day page and on
  Home's rows for today and tomorrow until that day is over, including someone who never saw the old time. Scout is
  told the same for that line on a plan trip and may say the time moved; it never works a move out for itself.
  A new line, or one whose words changed too, claims nothing. Japan's sheet trip is unchanged. SPEC § A newer plan.
- **Scout's mic in its panel** no longer puts the cursor in the text box, so on an iPhone no keyboard rises while a
  person talks; the words still land in the box and wait for Send, and a tap on the box still raises the keyboard.

## 2026-12-21 — Batch 236, round three: the lead's rulings after reader 236-b (behind the start-simple switch)

- **The top**: 84 pt from the map's foot to Scout's card, a planner's too. Row 1 is 40 pt; search and the gear keep 44
  by 44 by standing 4 pt over the map's foot. Row 2 reads "Dec 14 – Jan 8 · Vietnam, Cambodia and Japan ⌄", the name
  and its chevron one target at the row's end; the same chevron after the trip. A tap on the greeting's words still opens
  nothing. SPEC §28.
- **One Scout card at every hour**: the evening question and the nightly ask stand in Scout's card at the top, in its
  light style, their answers where its questions stand; when each shows and what each answer does are unchanged. SPEC §28.
- **The day's card**: the next timed line has "Directions ↗" before it begins when the plan holds its place, at the end
  of its address line; "See everyone's day ›" under "Nothing on the plan for you today."; Tonight's two buttons fill the
  box; Tomorrow in one form at every hour; the band's weather wraps to its own edge and says "Other forecasts say less
  rain."; a deeper shade behind the band's words over a bright photo. SPEC §28.
- **Home's list**: "Everyone's WanderMints today" left it; the trip's organizer, the only person who had the row, finds
  it in Settings. After the trip, the three rows in one weight with hairlines. The calendar's "Dec – Jan 2027" takes the
  short dash. SPEC §28.

## 2026-12-21 — Batch 236, round two: the lead's rulings after the fresh reader (behind the start-simple switch)

- **The day's rows** start at the card's inner edge, with no time column: a time is a small grey line above the words
  ("Started 4:00 PM", "6:00 PM · was 5:30 PM"). Rows are parted by hairlines, 44 pt or more to tap; "See all of today ›"
  ends the list. The card's parts are 22 pt apart, so no band of 24 pt with nothing in it stands on the first screen.
  SPEC §28.
- **"Directions ↗"** is Home's one name for directions, a small bordered button beside "Show a driver the address" and
  under a line under way; no underlined link on the card. Scout's card, the band and the day's words share one inner
  edge. SPEC §28.
- **The slept-in moment**: with nothing of the person's own left today, the others' lines under way stand right under
  "Nothing on the plan for you today.", on the first screen. SPEC §28.
- **The top**: "N to review" is a quiet chip at row 2's right end; row 2 has a drawn chevron, and sits 3 pt lower so the
  trip name's 44 pt reach stays 10 pt clear of the greeting's words (a tap on them opens nothing); from the map's foot to
  Scout's card is 90 pt (92 with "N to review"). With no plan on the phone row 2 closes once the answer is in. A city with no photo is remembered on the phone. "Ideas for Wander" has a light bulb.
  No Scout tip in the new Home's offer spot. SPEC §28.

## 2026-12-21 — Batch 236 E: Scout on where everyone is, and who pays next as Budget says it

- **"Where is everyone?" on a plan trip** (backend, the plan trip's prompt only; Japan's byte for byte): one clause
  that Wander can't see where anyone is, then the plan: the line under way for them by its name, its place and when
  it began, and their next line with its time; direction buttons to the place the plan holds; a line with no place
  is said with no place and no button; a text to them comes last, short. It came to "text your family". Wander works
  out the line under way and sends it with RIGHT NOW, by Home's own rule for "Started"; Scout reads it and never works
  it out (services/planUnderWay.ts; a test holds it to Home's answer at every minute). SPEC §Scout.
- **Who pays next, in Scout's words**, names every family Budget names on a tie ("A or B"), with Budget's line under
  them word for word ("Each has paid $30.00 less than its share, so either can pay next."), in every money tool's
  answer. Rule 61's words are unchanged. SPEC §Scout money.

## 2026-12-21 — Batch 236: the new Home reworked to Ken's three faults (behind the start-simple switch)

Ken, Dec 21, on the new Home on his phone: "A lot of extra space, split scout that's confusing even though there's no
other way to do it. Almost a half inch wasted space at the top where the name and the gear are." The older Home and a
follower's Home are unchanged to the pixel.
- **The top is two rows under the map**, the same for a planner and for everyone else: the greeting with "N to review"
  (a planner with something to review), search and the gear; then, small, the trip's name with its ▾ (the trip picker)
  and the short dates. After the trip the name stands in row 1. "?", "What changed", the person's name, the Ideas chip
  and "This is your trip, day by day." left the top: Home's list ends with "How Wander works" (What each screen is for)
  and "What changed" for everyone, a planner too, and the Ideas row for Ken and Andy; Settings has "Your profile", and
  How Wander works says so. From the map's foot to Scout: 80 pt (208 before). SPEC §28.
- **Scout is one card**, right under the top: "Ask Scout anything about the trip" (the bar's Scout glyph; it opens
  Scout with its box empty), and under a hairline the questions as chips in a row that scrolls sideways, its right edge
  fading. By day four questions, "Where is everyone right now?" second. "Try asking Scout" is gone. 91 pt. SPEC §28.
- **The day's card has no empty bands**: the band with no photo coming is its words with 12 pt above and below (88 pt,
  122 before), and keeps the photo's height while the photo's answer is out; tonight's box has "Show a driver the
  address" and "Directions ↗" on one row ("Directions in Maps ↗" beside the button does not fit at 402 pt); 24 pt
  between the card's parts (32 before). SPEC §28.
- **A line under way whose place the plan holds** (the person's own or the others') has its place, whole, and one link
  "Directions in Maps ↗" under its words; no place in the plan, no link. The others' begun line says "Started". SPEC §28.

## 2026-12-21 — Batch 232r, part two: countdowns in hours, a move day's two hotels, her family codes said as people, Scout's direction buttons, and smaller fixes

- **A countdown never says more time than there is.** Past two hours it reads whole hours, rounded down ("Then · in
  10 hr", "in 2 hr" at 2 hr 31 min); two hours or less keeps the minutes, a part of a minute not counted. "Leave in…" and
  "Flight in…" keep their minutes under six hours ("Leave in 2 hr 31 min"), whole hours rounded down from six. One
  function for Home and the day page (lib/guideDisplay countdownWords). The strip above the bar shows for a line two
  hours ahead or less, decided from the minutes its words were made from, not read back from "in 2 hr": at 120 minutes
  yes, at 121 no (lib/daySimple stripShows). SPEC §2, §3.
- **A line that has begun reads "Started"**, on the older Home (it said "Now"), and on the day page: the person's line
  under way is lit "Started" and open, where "Now" used to be, when nothing ahead is lit; while a line ahead is lit it
  says "Started" over its time, as both Homes do (lib/daySimple underWayOnDay). SPEC §2, §3.
- **"Earlier today" with two folded lines** names the first and "and 1 more", as it did with three; the row's last
  words and its mark never part ("and 1 more ›" together). SPEC §3.
- **A move day, the new Home's hotel box**: "Until you leave · {the hotel they woke in}" above "Tonight", with its
  address under its name, its own "Show a driver the address" (that hotel's sheet) and "Directions in Maps ↗", until
  the person's first timed flight, train or transfer of the day begins, or noon with none. Then the box is as before. SPEC §28.
- **A place said once in a row** on the new Home: the grey place under a line says only what the line's words lack
  ("15 Ngo Quyen Street"). **"Tomorrow ·"** keeps its own column; the words wrap under their own first word. SPEC §28.
- **A WanderMint that has risen leaves the moment the person is on another screen**, on the new Home and the older; it
  is recorded as nothing (not seen, not done, not one of the day's two untouched fades) and waits for another open. A
  tap outside it that opens another screen counts as that screen change. **A WanderMint rises on Home only** (both
  Homes), never on Notes, Budget or any other screen. The help: "One may come up on Home each day, once you have been
  there a minute and are not scrolling or typing. Left alone, it leaves by itself and may come once more that day."
  SPEC §17, §26.
- **With no plan on the phone**: the new Home's "Try asking Scout" card offers no question until the plan is in hand;
  the older To-dos page shows no one's count. SPEC §11, §28.
- **Her family codes said as people** on the day page, read through the trip's own parties, never a list in code.
  "(join ABC?)" on that family's line: the family is who the line is for, and the rest of its people may join. Its whose
  row names only the family, "Yours ·" first only to one of them, with "Ken and Larisa may join" under it; to Ken, who
  only may join, one row in place of the two: "Bo, Cy & Al · you and Larisa may join"; someone following from home reads
  the names, never "you". The line stays in the day of everyone on it. "(ABC & DEXE)" says nothing where the line's own
  people already include them. Her cell's words are untouched in the data and in "From Larisa's sheet". "Yours ·"
  with every person on the trip that day reads "Everyone" (never for someone following from home). A zero amount of
  rain under a 20% chance has no bracket. SPEC §3, §22.
- **A tentative booking's tag** sits with its dates in a hotel card with several bookings. SPEC §3.
- **Budget**: "added by you", "added by" the person, "{name} added this one." **Families even with each other** (within
  a dollar, the server's own measure of even) are all named to pay next, in the families' order ("A or B", "A, B or
  C") on Budget and on Home's line, with "Each has paid $30.00 less than its share, so either can pay next." under
  Budget's heading ("any of them" for three or more; "about $32" when a few cents part them); the bar's Budget button
  shows no one family's initials then. SPEC §24.
- **Scout's panel**: opened from the mic it raises no keyboard; with nothing typed the mic wears Scout's dark colour.
  SPEC §7.
- **A person only ever invited, now on no trip**, reads "You're not on a trip in Wander right now." / "Whoever planned
  your trip can add you back. When they do, it opens here." with "Look again", never the screen for making a trip
  (/auth/me invitedNoTrip). SPEC §14.
- **Scout** (backend): its direction buttons read "Walking directions in Maps", "Driving directions in Maps",
  "Transit directions in Maps"; on a plan trip transit only when the plan or a page it opened names it, and its words
  name the buttons as they read (Japan's prompt byte for byte). When one answer's buttons go to more than one place,
  each names its place ("Walking directions to Cong Caphe"); each route carries its place, the phone chooses the
  words (lib/directionLabels). A line's photo place never reaches Scout: it was chosen for a picture, not as where
  the line happens. SPEC §7.

## 2026-12-21 — Batch 232r, part one: what people met first: a WanderMint over a page, a day with nothing for them, the driver sheet's phone, captions, and four stops

- **A WanderMint never rises over what a person is reading.** None on a day page, none in a screen's first 60 seconds
  (counted again from a new screen, from Wander coming back to the front, and from Scout or another card going away),
  none while the person scrolls or types, none while a box on the screen holds words not yet saved or sent (lib/eggs
  mintMayRise). Untouched, it leaves when its time to read is up (8 seconds or more by its length, as since Batch 165,
  now never over 30) and may come once more on another open; left untouched twice, it is done for the day. Its choices
  are three separate buttons in Ken's words, each 44 points tall: "Later", "More?" and "Want these to stop?". The help
  says when one comes.
- **A day with nothing for this person** (a plan trip, both Homes): "Nothing on the plan for you this day." where the
  list starts, no "Play the day", and the others' lines under their own heading ("What the others do this day": the
  row that folds them, or a heading over them with the switch off). Home's card: a timed line that has begun and has no end says "Started" over its
  time, for as long as the day page keeps it as the line under way (an hour, or to its end); the person's last timed
  line of the day stays three hours from its start (a 6:00 PM food tour is still there at 7:05 PM). The day page and
  both Homes ask one shared rule, so they never disagree: on the day page that line stays out of "Earlier today" for
  the same three hours, quieter as a begun line is, then folds. Every other line folds as before.
- **The driver sheet** (new Home): the hotel's name one size larger and its phone under the address, a number to tap,
  when the plan holds one. The card's rows stay where they lie: a row may pass under the bottom bar, as in any phone
  app, and nothing is moved to clear it (a first build moved rows down and left an empty band in the hotel's box once
  the page scrolled; withdrawn).
- **A plan someone added**: "Added by you" or the adder's name, "Share ›" sending that one plan, and the way there when
  its words name a place.
- **City photos.** A caption is only ever drawn with its own picture (kept details trusted six days; the server asked at
  each open; a newer picture changes photo and caption together). On Home and the day page the caption has a row of
  its own under the band's words, small and to the right, never over other words; a long one wraps at whole words with
  nothing cut, and the row holds one line's height from the first frame. The story's city photos draw it the same way.
  A city's band holds only the places lived in
  that city: on a day the person moves, a line before they leave the morning's town is that town's.
- **With the plan not yet on the phone**: Scout's welcome claims the plan only once it is here, and its four plan
  questions wait with it; Convert and Phrases name only the country the phone is in; the story's waiting screen has
  "Back to the trip", underlined as Wander's links are, and Today's waiting screen's is underlined the same way. Scout's opening words come first, whole, then as many
  suggested questions as fit whole (none while words wait in the box).
- SPEC: §3.7's name, the added plans' line, the WanderMint card, the driver sheet, the city band's caption, the new
  Home's last line, the day page's fold, the story's city photos; the rest is said where each screen is described.

## 2026-12-21 — Batch 232q: what the four readers met first: the Home Screen icon, a plan that changed, Scout's tips, "Send this day ›" and one order for a day

- **The Home Screen icon opens the person's own Wander.** The sign-in lives in page storage, and an iPhone gives a
  Home Screen web app its own; an icon added after "Let's go" opened on "Sign in with Face ID" with nothing on it a
  person could do. WebKit copies one thing into a new web app when "Add to Home Screen" is tapped: the site's cookies
  ("WebKit Features in Safari 17.2", iOS 17.2 and later). While signed in, the page now also keeps the sign-in it
  already holds in a first-party cookie (wander_key: Secure, SameSite=Strict, written again at each signed-in open,
  since Safari keeps a page's own cookie 7 days at most). The icon's first open, with nothing in its own storage, takes
  it before anything reads page storage (main.tsx imports lib/iconKey first), with the name it was made for, and opens
  Home; the server records the sign-in as every sign-in is. A token already on the phone always wins, so no icon is
  ever switched to another person, and Ken's, Larisa's, Andy's and Julie's icons, kept sign-ins and Face ID are as
  they were. Signing out, or a sign-in the server turns away, clears the cookie, so a signed-out icon never signs
  anyone back in. The server never reads the cookie. Only a real iPhone confirms the copy itself.
- **The sign-in screen's words start from where the person is.** In the icon: "To open Wander here, go to Safari, where
  Wander is open for you. Tap the gear at the top of Home, then Set up Face ID on this phone. Come back here and tap
  Sign in with Face ID." and "Not signed in to Wander in Safari? Ask Ken to show you your invitation again." In Safari:
  "First time on this phone? Ask Ken to show you your Wander invitation again, then tap Let's go." Face ID refused in
  the icon: "Face ID didn't sign you in. If you haven't set up Face ID for Wander yet, the steps are just above."; in
  Safari it names asking Ken. No "link or code you were sent". Behind it: the trip's first city's photo when the phone
  holds one (Home notes the first city; lib/signInPhoto), else the plain warm ground; the four photos of Japan, Mount
  Fuji among them, are gone. "Let’s “go!”" on JoinPage is Ken's Dec 18 ruling for someone following from home and is
  unchanged.
- **A plan that changed reaches an open Wander.** It asks the plan's status when Wander comes back to the front (if it
  last asked more than a minute ago) and 5 minutes after its last ask while it stays in front. A newer import: the
  plan is fetched, the kept copy replaced, and PLAN_ARRIVED said, so Home, the map, the card, the bar and the day page
  (Today and Next with it) redraw in place: no reload, the scroll place and typed words as they were. Offline or
  refused: what is shown stays, and the next turn tries again (lib/guideData checkForNewerPlan; DayPage listens).
- **Scout's tips never sit over an answer.** A tip shows only at the welcome: the panel open, nothing asked and no
  answer on the screen in this opening; one at a time, and closing one never brings the next in the same opening. The
  camera's and Sources' tips, which sat under answers, are gone (the welcome says what the camera and the paperclip
  do). "Want your phone to buzz…" is no longer offered under an answer on its way: a slow answer is noted, and the
  offer is the welcome's tip at the next opening, after "Tell Ken" on that line's days. Every answer rests with its
  first line at the top of the panel's list; a short one near the end shows whole. A finger on the answer moves the
  answer, not the page behind (Chrome at 402 pt; only an iPhone confirms Safari), and at the panel's first size the
  finger reaches the answer's last line and its buttons.
- **"Send this day ›" sends the day the person sees**: the lines the day page draws as theirs, in its order, the
  plan's timed and untimed lines and the plans people added ("2:30 PM  Egg coffee at Cafe Giang, Old Quarter (added by
  Julie)"), the booked trains at their times, where they sleep. The others' lines stay out. The date and city once:
  the share sheet is handed no title (lib/tripNotes sendCopy). "Tentative" stays where it was.
- **One order for a day.** Home's card keeps a plan added in Wander in its place among the person's lines while the
  plan's untimed lines come first (it had put a 2:30 PM plan above the untimed morning); it takes the Next box only
  when the box would hold the plan's next line. On the day page, Next and Then are worked out over the one list with
  added plans: an added plan that comes first carries "Then · in 1 hr 30 min", and the 4:00 PM class no longer does.
- **A line whose time moved says so for a day** (its own commit): "was 5:00 PM" under "6:00 PM", in the line's own time
  place, on the day page and both Homes, for 24 hours. Worked out on the phone at the moment a newer plan replaces the
  copy it kept (lib/guideData noteMovedLines, movedFrom), and only when certain: the same day, the same title character
  for character, the same people, exactly one such line in the old copy and one in the new, and a different time. A
  rename, two lines with one title, other people, or a phone that never held the old time: nothing is said. Scout is
  not told.
- **The icon's cookie, held to the lead's five conditions** (its own commit, with the three below). A sign-in already
  in page storage always wins and the cookie is then never read. A cookie that is not a sign-in (or names no one) is
  deleted as Wander loads. A sign-in the cookie carried in that the server turns away is deleted, both copies, at the
  first answer: the icon's sign-in screen with its own words, no "Please sign in again" (the person never was signed in
  there), no second ask, no loop; "has signed in on this phone" is said only once the server has said who it is.
  Sign-out and both 401 paths (a request, an upload) clear it in the same step. Nothing writes it but the places that
  write or confirm the sign-in, never from the address, and its value reaches no log, error, page text or request body.
- **Until the person's own plan is on the phone, Home's title names no country**: refused, a traveler who never goes to
  Japan read "Vietnam, Cambodia and Japan" until the plan came (reader-14, 232p's 1d). The title line keeps its height,
  empty, and its trips-menu arrow comes with the title; both Homes. "To-dos and deadlines" says "What needs doing, and
  by when" rather than "Nothing for you to do right now" until the plan, whose deadlines it counts, is on the phone, and
  counts again when it comes.
- **Every tap from Home while the plan is refused works or says the same sentence.** Today, the story so far and the
  to-dos' list said "Wander can't reach the trip right now… once you're back online", "needs a moment of signal" and
  "Nothing named for you right now" to a person who was online: each now says "Your plan hasn't reached this phone yet,
  and Wander keeps trying." (Today keeps "Back to the trip"), and Today and the story open by themselves when the plan
  comes. Scout, Notes, Budget, Convert, Phrases, People, What changed and the WanderMints page work as they are.
- **The crop's standing test drives real touches** (tests/crop-touch-232q-phone): Wander's own PaperEdit, drawn by Vite
  with the app's styles in Chrome at 402 pt, touched through touch events: all four corners (30 and 50 pt along each
  edge, on the diagonal, 4 pt off centre) and all four sides, upright and turned, and the box at its smallest. 32 of its
  touches fail on the code before Batch 232p. The pickHandle test stays beside it.
- One older test brought to the title rule above: city-for-phone (Batch 162) counted `{tripTitle}` twice in Home; it
  now asks that both layouts show `headingTitle`, which is the person's own title once their plan is on the phone. Its
  other checks (the own title and dates, People, Budget, the story) are unchanged.
- **232q-2, after reader-15.** The People page names no country under its heading until the person's own plan is on the
  phone (refused, with no copy, a traveler who never goes to Japan read "Vietnam, Cambodia and Japan" there); the line
  keeps its height and becomes theirs when the plan comes ("Vietnam and Cambodia" for a traveler home before Japan).
  Four sentences stop resting on a link the person was never sent: Settings' Face ID card "Sign in to Wander with a
  glance."; its failure "Face ID isn't working on this phone right now. Your invitation still gets you in, and you can
  try Face ID again later."; the sign-out warning for a traveler other than Ken and Larisa, "After signing out, Face ID
  gets you back in." with Face ID on the phone and "After signing out, you'll need Ken to show you your invitation again
  to get back in." without; the notice when a sign-in is turned away, "Please sign in again. Face ID or your invitation
  brings you back." The icon test's stand-in server now answers as the real one: 401 only for a sign-in that ran out,
  was made with another key, or is malformed; a person with no traveler row or removed from the trip is taken (200),
  exactly as their Safari's kept sign-in is, so the icon opens as them as Safari does. No server change.

## 2026-12-21 — Batch 232p: the fresh reader's three fails on 232o, the frames after Face ID, Home's weather on a day that moves, and the crop's corners

- **"Has opened Wander"**: a WanderMint counts only when a finger answered it ("held", "Later", "Want these to stop?",
  its link, switched back on). "Shown", "reshown", "opened", "faded", "failed" and "closed" are written by the screen
  itself or can be (a scroll closes it), so a look at someone's Home through a made sign-in wrote "shown" and from then
  on they read as having opened Wander (routes/people.ts FINGER_EGG_KINDS).
- **"Anything earlier on this day is the others' plan."** only when certainly true: a line of the person's own that day
  with no time (a check-out, a morning) means it is not said, the journey's lines and tonight's check-in aside; on a
  change of planes every line of theirs up to the last landing is weighed (lib/guideDisplay earlierIsOthers;
  pages/DayPage). Unchanged on the plan's real days: said for the families landing Dec 20, 21 and 23, not for Ken's Dec 20.
- **The plan refused at a first open**: until the person's own plan is on the phone, Home's map has no stops, no dates
  under the trip's name, no calendar, and production's welcome card waits; refused with no copy, today's card's place
  says "Your plan hasn't reached this phone yet, and Wander keeps trying." Wander asks again with no tap (about 2, 5 and
  15 s, then every 30 s in front, and on coming online or back to the front) and, when it arrives, the map, the card,
  the heading, the calendar and the bar become the person's own with no reload (lib/guideData PLAN_ARRIVED; HomeTripMap,
  TripGlance, TripOverview, HomeFirst, SimpleBar, ConvertCard, PhraseCard). The map's markers now read the map's view
  when they mount, so stops that arrive onto an idle map are drawn (Ken's stayed off: his stops are the trip's own, so
  nothing moved the map). A phone with a kept copy is unchanged. Both builds.
- **Between Face ID and the reload on a list build**: the phone shows only the app's background until the new load (App
  QuietWhileLeaving, lib/startSimple; pages/LoginPage says it is signing someone in before it asks). With the reload's
  page held 1.5 s, the old page drew production's Home, a WanderMint card over it, before Ken's new Home.
- **Home's weather on a day that moves**: once the journey that leaves the morning's town has left, by the plan's own
  time for it, only tonight's town (components/TodayWeather with lib/guideDisplay leavesMorningTownAt; the new Home's
  card, lib/homeFirst bandWeather). With no time for leaving, both; a day trip unchanged.
- **The photo editor's corners**: a finger is taken by where it lands (lib/cropBox pickHandle): nearer a corner than the
  side's middle, the corner; along a side, the side. A fingertip 30 or 50 points from a corner along its edge took the
  side alone (components/PaperEdit). Only Ken's phone confirms it.
- Tests: people-opened-232p (7: the screen's kinds, each finger kind; not yet run, the backend waits for the readers),
  people-opened-232o's mint row brought to a finger kind; others-plan-232p-phone (10; 6 fail on 3f09d7b by the old
  rule's answer), plan-refused-232p-phone (5; 4 fail on 3f09d7b: it never asked again), moving-day-weather-232p-phone
  (12; 6 fail on 3f09d7b, 3 by the screens' own lines), crop-corners-232p-phone (27, the rule itself); 232f's "flight
  gone" case and the source checks of 232o, 232l-2 and 232m-3 brought to the new code. SPEC Part II §2, §6, §9, §14,
  §15, §28.

## 2026-12-20 — Batch 232o: three wrong facts a person could meet: the first Home after Face ID, the landing card's "others' plan", "Has opened Wander"

- **The first Home after a Face ID sign-in into a Home Screen app with no copy of the plan.** The map works out the
  person's own stops again when the plan arrives (components/HomeTripMap): when Home's days came before the plan's
  lines it drew the whole group's route and kept it until the next open. Both builds. The bar (switch on) reads the
  person's first day again once Home has the plan (components/SimpleBar): it kept four buttons, Convert and Phrases off,
  until a tab was tapped. A build whose switch holds a list of names loads Wander again from the sign-in page when the
  person now signed in is not answered the same as the build was at load (pages/LoginPage), so Ken's first Home after
  Face ID is the new one; it was production's until the next open. Not in the switch-off build or the "all" build.
- **The day page's landing card**: "Anything earlier on this day is the others' plan." only when it is true for the
  person reading (lib/guideDisplay earlierIsOthers; pages/DayPage). Ken's Dec 20 page said it under his own Saigon
  morning, check-out and flight. It shows on the day someone lands from home with the others already there.
  "The rest of this day is the others' plan." (day page) and "The rest is the others' plan." (Home), said while a
  person is still at home, are left out when a line of the day names them (Home: or a train of theirs).
- **People**: "Has opened Wander" only for someone the server holds something for that only they could have done,
  signed in on their own phone: a sign-in recorded, a trip chosen, a Scout question, a note, a photo, a paper, a buzz
  allowed, a WanderMint card's event, "Tell Ken", an idea for Wander, a plan of their own on a day, something ticked
  done, a note to the group seen, an amount added, or Japan's reactions, notes on ideas, reflections and day items
  (routes/people.ts, openedWander; a second commit, after a read of production: a member who asked Scout 11 questions in
  Japan, with neither of the first two on record, would have read "hasn't opened"). Anyone else on the trip reads "Invited · hasn't opened their link yet" with **Show their invite**;
  no "New phone? New link", no same-name question, no "Forgot the PIN" line (pages/PeoplePage).
- Tests: face-id-first-home-232o-phone (6), others-plan-232o-phone (15), people-opened-232o (7); 20 of the 21 phone
  tests and 2 of the 7 people tests fail on 7feba0f; city-for-phone's map rule brought to the new one. Second commit:
  people-opened-232o 25 (16 of the 18 new fail on c1c767c, one for each new kind; the 2 guards, what others write in a
  person's name and the same rows for any reader, pass). SPEC §2, §14, §28.

## 2026-12-20 — Batch 232m-9: the new Home's card: her own day first, today's deadline with the deadlines, the border row among her lines (behind the start-simple switch)

- A deadline that falls today and asks nothing (a hotel's free-cancellation window: "Nothing to do unless plans
  change.", or "Ended" once its time has passed today) leaves its place above the day's lines and goes first in the
  deadlines block, in the same row ("Today · Free cancellation ends · …"). On the morning Larisa flies to Cambodia, a
  Tokyo hotel's deadline came first under the weather, with no heading, and pushed her day's second line under the bar;
  her day's lines now come first. The block's heading: "Deadlines today and in the next few days" when it holds today's
  and later ones, "Deadline today" for one today alone, "Deadlines today" for two or more; as before when none is today.
  The next few days' rows under it are DeadlineList's own row. A deadline today that asks for an action (a booking that
  opens today) stays above the day's lines; the plan for this trip holds none.
- The row for the day's border ("If the officer asks ›", or the kept-papers row) outside the border's landing window:
  inside the day's lines, directly above "and N more today ›" or "See all of today ›"; it came after that row and read as
  a line left over after the list ended. Inside the window it is the card's first row, as before.
- "The plan was last updated Dec 20." is gold on Larisa's Dec 30 page and grey on Ken's Dec 20 and Dec 26: it turns gold
  when the plan was last read more than 7 days ago (lib/guideDisplay freshness). Not a fault; unchanged.
- Every word and fact of 232m-8's card and sheet stays. The switch-off build is identical to 232m-8's, all 15 files.
- Tests: start-simple-232m9-phone (11; 9 failing on b0e2c4d, at least one for each change and for the "Ended" window, 2
  guards); the older tests of the replaced rules (232b, 232m, 232m-5, 232m-6, 232m-7, 232m-8) brought to the new ones;
  first-screen suite 27 files, 443 of 443; backend suite 191 files, 3,565 passed. Walked at 402 pt beside production's
  build: Ken Dec 20 6:00 PM, Dec 26 9:00 AM, Larisa Dec 30 9:00 AM and 6:00 PM with the sheet.
- SPEC §28.

## 2026-12-20 — Batch 234j: Scout near the hotel: two or three places in the whole answer

- 234i's paid check: honest in all five answers (every place from the tool, its own how far and which way, no
  street), and three of five named four or five places: Scout called places_near_hotel twice and took two or three
  from each call, as the tool's own words told it ("two or three of these").
- The "Near the hotel" rule: call places_near_hotel once, with the one kind that fits the question best ("things to
  see" when they ask what is near; "coffee" when they ask for coffee), and with a hotel only when they named one that
  isn't tonight's. A second call only when they asked for two kinds of place. Two or three places in the whole answer
  (it read "once or twice, with kinds that fit the question" and "two or three of the places it returned").
- The tool's words to Scout: "Name two or three places in the whole answer, counting every call, each with howFar and
  way …" (it read "Name two or three of these").
- Nothing else in either changes. Japan's prompt is byte for byte as before (its hash); no trip read from a sheet is
  touched.
- Tests: scout-plan-trip's word-for-word copy and F14, scout-plan-hotel-near's "say" (4 failing on b4392b5); backend
  suite 190 files, 3,554 passed (one run with 232m-8's). No paid call and no Google call.
- SPEC §25.

## 2026-12-20 — Batch 232m-8: the new Home's card: one look for deadlines, the Tomorrow count on its own line, the hotel's name alone at the desk (behind the start-simple switch, but for the desk answers)

- A deadline that falls today has the look of a deadline under "Deadlines in the next few days": at the card's left
  edge, its label amber and inline before the title ("Today · Free cancellation ends · Marunouchi Hotel"), its lines
  under it in the same sizes and colours. It had a grey "Today" in a left column with its words indented about 120 pt.
  Its place and every word stay; the switch-off card's row is unchanged.
- The Tomorrow row's count stands on its own line under the row's words, a row's gap below them, in the rows' style:
  "and 5 more ›". At the end of a wrapped line, "30 minutes and 5 more ›" read as a length of time, and "Food tour and
  train station and 2 more ›" had "and" twice. The whole row, the count's line included, still opens tomorrow's page.
- The band's Backroads sentence in the new card: "With Backroads today, day 6 of 8. Their guides lead the day." (a
  comma where the dash was). The switch-off card keeps its own.
- "If the officer asks": the hotel's name on its own line and the address under it, starting with its own first word
  (it ran on as one paragraph, and "1" ended the name's line). The button reads "Copy address" and copies the address
  alone; it read "Copy" and copied the name and address as one. With no address in the plan, the name alone, copied as
  before. Production's papers sheet draws the same answers card, so this changes with the switch off too: the
  switch-off build differs from 232m-4's in that card's code and nowhere else.
- Tests: start-simple-232m8-phone (12; 8 failing on f0a21d0, at least one for each of the four changes, 4 guards); the
  older tests of the replaced rules (232f, 232i, 232m, 232m-5) brought to the new ones; first-screen suite 26 files,
  432 of 432; backend suite 190 files, 3,554 passed (one run with 234j's). Walked at 402 pt beside production's build: Ken Dec 20
  6:00 PM, Dec 26 9:00 AM, Larisa Dec 30 9:00 AM and 6:00 PM with the sheet; the copy button tapped on production's
  build and on 232m-8's with the switch on and off.
- SPEC §9 (If the officer asks) and §28.

## 2026-12-20 — Batch 234i: Scout near the hotel: places from Google around the hotel's own point

- On a trip built from a plan, a new Scout tool, places_near_hotel: real places of a kind near tonight's hotel by the
  plan (the stay RIGHT NOW gives the person asking), or a hotel in the plan they name, from the same Google place
  search places_near_me uses. Each place comes back with its name, how far and which way from the hotel, whether it is
  open now and its rating; no address. The hotel's point is the plan's own when the stay holds one; otherwise Google's
  for the hotel's name and address, found once and kept while the server runs (no schema change). The phone's position
  is never read by it. When Google gives no point or no answer, Scout is told to say so and fall back to 234h's rule.
- The "Near the hotel" rule: Scout calls that tool once or twice with kinds that fit the question and names two or
  three of the places it returned, each with how far and which way in its words, said as from Google, not the plan.
  A web search may add what one of them is, in one clause: never where it is, never a place the tool did not return,
  never a length, size or price of one thing said of another. No street for any place, the hotel's own included. Why:
  234h's check gave a chocolate shop "on your own street" that is on another street, from a web snippet.
- The plan trip's length rule reads 80 and 100 words (was 90 and 110): answers ran about a tenth over.
- A failed Google lookup of a hotel's point (no answer, a refusal) is no longer kept: it is asked again next time.
  A real answer is still kept once per hotel.
- Chat parity: Scout only; no screen lists places near a hotel. Japan's prompt is byte for byte as before (its hash),
  and the tool is not offered on any trip read from a sheet.
- Tests: scout-plan-hotel-near (11: the hotel from the plan, its own point, a named hotel, the fallbacks, never the
  phone's point through Scout, and never sent on a sheet trip); scout-plan-trip's word-for-word copy, F13 and a new
  F14 (6 failing on c10aec0); backend suite 189 files, 3,542 passed. No paid call and no real Google call.
- SPEC §25.

## 2026-12-20 — Batch 232m-7: the new Home's card: one way to the rest of today, a heading the clock can keep, "Today" (behind the start-simple switch)

- One way to the rest of today: the row at the end of today's own lines is the only one, "and N more today ›" when lines
  are not listed, and "See all of today ›" in that same style and place when every line is listed or the day has none.
  The underlined "See all of today ›" under the deadlines, about 380 pt below and opening the same day page, is gone.
  The border row and the kept-papers row follow that row. Tomorrow keeps the part gap under the part before it.
- The heading over today's lines reads "Next for you" only when every listed line has a clock time; when any has none
  (a Backroads day's biking, a check-out said "Morning"), "Your day, in order". At 6:00 PM on Dec 30 "Next for you" had
  sat over the morning's biking. Which lines show does not change.
- A free-cancellation window on its day reads "Today" in the new card where it read "Last day" (beside a Japan hotel on
  the morning she leaves Vietnam, "Last day" read as her last day there). Its place stays. The switch-off card keeps
  "Last day": the new card's copy of the rows differs by that word only.
- Tests: start-simple-232m7-phone (11; 6 failing on 3473f75, one or more for each change, 5 guards); the older tests of the replaced rules (232b, 232c, 232f, 232g, 232h,
  232i, 232m, 232m-5, 232m-6) brought to the new ones. Walked at 402 pt beside production's build: Ken Dec 20 6:00 PM,
  Dec 26 9:00 AM, Larisa Dec 30 9:00 AM and 6:00 PM with the sheet the border row opens. First-screen suite 25 files,
  420 of 420; backend suite 188 files, 3,528 passed.
- The switch-off build is byte for byte 232m-4's (15 files). SPEC §28.

## 2026-12-20 — Batch 234h: Scout near the hotel: a place found online gets no street

- On a trip built from a plan, "what's near the hotel": a place found online is given by its name, what it is, and how
  far or how long a walk only as a page Scout opened says it; never its street, its address, an alley, or that it is
  "on", "off" or "at the end of" a named street. The hotel's own street, from the plan, may be said. Asked where one
  named place is, Scout searches for it by name and gives the address as its own page or a map listing gives it, said
  as found online. It replaces 234e's rule (a street as a page gives it for that place by name): in the paid check of
  234g, three places were given streets not theirs, each from a page that had it wrong.
- Tests: scout-plan-trip's word-for-word copy and F13 (3 failing on b4383bd: the copy, its undo to Japan's
  hash, F13); backend suite 187 files, 3,517 passed. Japan's prompt byte for byte as before (its hash). SPEC §25.

## 2026-12-20 — Batch 232m-6: the new Home's card: the border's row with today's own lines (behind the start-simple switch)

- Outside the border's landing window, the row "Entering Cambodia today · If the officer asks ›", and the kept-papers
  row with a paper kept, sit with today's own lines: right after the last of them (after "and N more today ›" when it
  shows), under the lines' titles when they have times, above Tonight, 44 pt to tap in the rows' spacing. They had sat
  under "Deadlines in the next few days", after "Nothing to do unless plans change.", and read as one of the deadlines
  (Larisa, Dec 30, 9:00 AM). Inside the window, the card's first row, as 232m-5 built it.
- Tests: start-simple-232m6-phone (6; 4 failing on 5db8899, 2 guards); first-screen suite 409 of 409; backend suite
  187 files, 3,516 passed. Walked at 402 pt beside production's build: Ken Dec 20 6:00 PM, Dec 26 9:00
  AM, Larisa Dec 30 9:00 AM (the row after "and 2 more today ›", 26.8 pt from it as row from row) and 6:00 PM with the
  sheet the row opens.
- The switch-off build is byte for byte 232m-4's (15 files). SPEC §28.

## 2026-12-20 — Batch 234g: Scout on a trip built from a plan: no dash inside a sentence

- The seven-call check of 234f passed its measure, and every answer joined its sentences with dashes, up to four in
  one answer. Nothing in the plan trip's text said how a sentence is joined. Its rule on an answer's length and shape
  now says: in every answer, no dash inside a sentence (an em dash, an en dash or a hyphen with spaces round it)
  joins two thoughts or sets off an aside; a full stop, a comma or brackets do that work, a date range is "Mon, Dec 21
  to Fri, Dec 25", and a hyphen inside a word stays.
- The text's own examples of an answer no longer model a dash (234g-2): "five nights, Dec 15 to Dec 20" (was "Dec
  15–20") and, in the weather rule, "in the same week of 2021 to 2025 it rained on 32 of those 35 days" (was
  "2021–2025"). Two examples changed; the instructions' own prose keeps its dashes.
- Japan's prompt is unchanged (its hash). Test: scout-plan-trip (the block's word-for-word copy and F12; 3 failing on
  66890a6; the examples, 5 failing on bfabad5 with scout-plan-weather's copy). SPEC §25.5.

## 2026-12-20 — Batch 232m-5: the new Home's card: the desk answers on a border day, the rain caveat under its city, one row to the rest of today (behind the start-simple switch)

- A border day with nothing kept: on a day the person crosses a border, with no paper kept for it and at least one
  answer from the plan for the desk, today's card has one row, "Entering Cambodia today · If the officer asks ›". It
  opens the answers production's "If the officer asks" opens (where you're staying, with the address; the flight you
  came on; when you leave), alone, and nothing that asks for a paper. It sits above "See all of today ›"; inside the
  border's landing window (production's: two hours before the landing to three after, or with no landing time noon to
  3 AM) it is the card's first row, above a deadline and "Next for you", and so is the kept-papers row. It moves there
  by itself at noon while Home is open. Nobody who does not cross that day sees either row.
- The rain caveat is its city's: each city's weather line in the band is a block with a hanging indent, so "(other
  forecasts drier)" wraps indented under its own city. The words are unchanged.
- One row to the rest of today: "Later today · … ›" and the "and N more ›" under it are gone; after the lines shown,
  one row "and N more today ›", N every own line left today not shown, in the rows' colour and size, 44 pt, opening
  the day page at the first of them.
- Tomorrow's count: the whole "Tomorrow · …" row opens tomorrow's page, so its count reads "and N more ›" in the
  rows' colour and size (it was small and grey with no chevron).
- Tests: start-simple-232m5-phone (17; 12 failing on 7c3e616, the other 5 guards); the older tests of 232b's papers
  row, 232f's Tomorrow row, 232i's, 232j's and 232m-4's "Later today" rows brought to the new rules; the first-screen
  suite and the whole backend suite green. Walked at 402 pt beside production's build: Ken Dec 20 6:00 PM, Dec 26 9:00
  AM, Larisa Dec 30 9:00 AM and 6:00 PM with the sheet the row opens; Larisa's Home left open from 11:58 AM, the row
  first at noon.
- The switch-off build is byte for byte 232m-4's (15 files). SPEC §28.

## 2026-12-20 — Batch 234f: Scout on a trip built from a plan: who "your family" is, what is over today, a tentative stay

- Who "your family" is: RIGHT NOW now names the asker's family from the plan's list by family, the asker as "you",
  and the own days of any of them whose days don't cover the asker's (on a day, "your family" is those of them there).
  Before, nothing said it in one place: the trip's text sent Scout to money_so_far for the list. The rule on people by
  name: "your family" already holds every one of them, so none is named beside it or as another family, and the
  asker's own name is in no list ("your family and Sam, Tess and Uma" is for other families' people). The six-call
  check had a person's own name in a list beside "you", and her own family named after "with your family and", as if
  another family. Someone following from home gets no family line.
- What is already over today: a line of today's plan whose time has passed by RIGHT NOW's clock is said as past
  ("this morning's plan had…") or left out, never as ahead, worth saving or an idea for the free time; an untimed line
  with no part of the day in its words is not called past. At 1 PM Scout had offered that morning's walk to save.
- A tentative stay is "tentative" or "not confirmed", never with "yet" or "still". The stay's own words, in RIGHT NOW
  and in WHERE EVERYONE SLEEPS on a plan trip, had said "not confirmed yet" (Japan's text unchanged).
- Japan's prompt is unchanged (its hash). Test: scout-plan-trip (the block's word-for-word copy and F11, 5 tests;
  7 failing on 4160f85). SPEC §25.5.

## 2026-12-20 — Batch 232m-4: the new Home's card: the rain caveat, the address every night, "and 1 more ›" (behind the start-simple switch)

- The rain caveat: where the switch-off Home's weather line says "(other forecasts drier)" or "(forecasts differ)"
  beside a city's rain, the card's band says the same words beside that city's rain, kept on one line. Those two are
  all the switch-off line can write. A fresh reader had found it dropped (Saigon on Dec 20, Hoi An on Dec 30).
- Tonight's box looks the same every night: the hotel's address under the row whenever the plan holds it, not only
  on the first day of a stay (Batch 232e's rule, replaced).
- "and 1 more ›": a row of its own under "Later today", in the rows' colour and size, 44 pt to tap, opening the day
  page at the first of those lines; "Later today" opens it at its own line.
- Tests: start-simple-232m4-phone (13), all but its two guards failing on 9d7e965; the older tests of 232e's address
  rule and 232j's small grey count brought to the new rules. Walked at 402 pt: Ken Dec 20 6:00 PM, Dec 21 9:00 AM and
  9:00 PM, Dec 26 9:00 AM, Larisa Dec 30 9:00 AM, beside production's build.
- The switch-off build is byte for byte 232m-3's (15 files). SPEC §28.

## 2026-12-20 — Batch 234e: Scout on a trip built from a plan: a place's street only as a page gives it

- "What's near the hotel": a place's street, its address or which alley it is in is said only as a page Scout opened
  gives it for that place by name. When Scout is unsure which place a page's street belongs to, it says the place's
  name alone (Maps finds it by name). The fourth rerun had put a cafe found online "in an alley off" a street where
  another cafe sits; it is on another street. The bullet said how a walk's length is known and nothing of how a
  place's street is.
- Japan's prompt is unchanged (its hash). Test: scout-plan-trip (the block's word-for-word copy). SPEC §25.5.

## 2026-12-20 — Batch 232m-3: the line under the greeting, for a person who knew the old Home (behind the start-simple switch)

- "This is your trip, day by day." is for a person who has never seen Wander. A person who opened Wander before the
  new Home never gets it: not on her first open of the new Home (the note is up then) and not on her next visit. She
  gets the greeting alone, as a later visit shows it. "Opened before" is the note's own test (production's to-dos copy
  on the phone, no visit of the new Home's), kept on the phone once true ("wander:knew-old-home"), so a later page load
  still knows. A new person keeps the line on their first two visits; a phone that can keep nothing keeps it too.
- Test: start-simple-232m3-phone (6), all failing on 78f8f8c. Walked in the browser: Larisa's phone that had
  production's Home, visits 1, 2 and 3, no line; a new person's phone, the line on visits 1 and 2 only.
- The switch-off build is byte for byte 232m-2's (15 files).

## 2026-12-20 — Batch 234d: Scout on a trip built from a plan: a stay, the others' day, and three shapes

- A tentative stay never supposes a booking: the plan holds none for those people, and that is all it holds. Asked
  why it says tentative, Scout says that, who put them there if the plan says, and who would know, and stops. The
  stay rule's "who holds their booking" is gone; "who's booked it" joins the booked rule's examples, and a line the
  plan gives no place for reads "The plan doesn't say where it starts; Larisa would know."
- A day empty for the person asking but not for the others: the plan's lines for others that day, each with its
  time and who it is for, then "The plan doesn't say whether your family is on them; Larisa would know." No ideas to
  a question about a time; the empty-day rule gives the town's ideas only when asked what they are doing or what
  there is to do. get_same_day_plans with nothing added in Wander says where the plan's own lines are.
- "What's near the hotel" in running sentences, never a list. A line is never said again beside the answer: on a
  plan trip the citing rule says to cite where the fact is said. The person asking is "you", never their own name
  in a list of who is on a line.
- Japan's prompt is unchanged (its hash). Tests: scout-plan-trip (the block's word-for-word copy, the citing swap,
  F10), scout-plan-weather W8. SPEC §25.5.

## 2026-12-20 — Batch 232m-2: the To-dos and deadlines row's words (both builds)

- With nothing that asks something of you, Home's To-dos and deadlines row says "Nothing for you to do right now"
  (was "Nothing for you right now"). Home can list a deadline of yours that asks nothing, such as the end of a free
  cancellation, and the old words read as if it were not yours. The count, what it counts and "Mark it done" are
  unchanged. This is the one change to the switch-off build: it differs from Batch 232m's by these words alone.
  SPEC §2 (Home's list).

## 2026-12-20 — Batch 232m: for a person who knew the old Home (the start-simple switch, OFF)

- Deadlines stay on Home: production's deadline lines, in its words, on the new card. On the deadline's day it comes
  first, above "Next for you". In the days before, the lines sit after the others' plans.
- One note on the first open of the new Home, only on a phone that had the old one: "Home has a new look", four short
  lines in the lead's words, and "Got it". A tap outside it closes it too. It never comes back, and a new person never
  sees it.
- The day's WanderMint floats again on Home. It had been waiting, on every visit, for a Scout tip that Home never
  shows. Face ID's card had the same wait.
- Behind the start-simple switch; the switch-off build is byte for byte production's. SPEC §28.

## 2026-12-20 — Batch 234c: Scout says no more than the plan holds (a trip built from a plan)

- General knowledge is said of the country or the town ("hotels in Vietnam usually leave bottled water in the
  room"), never of a hotel, tour or restaurant in the plan, and never as Scout's own experience.
- Asked whether a line is booked: "Nothing in the plan says it's booked; Larisa would know." Never "No" or "not
  booked" of a line the plan holds no booking for; advice about it assumes no guide.
- Where the plan gives no meeting point, Scout names none ("Larisa would know"), and stops.
- A line said once, in a sentence. A short name, asked: "PQR is Larisa's short name for Pat, Quinn and Rae: your
  family". The town's ideas only when asked what to do; "what's near the hotel" under 110 words.
- Scout never says what it will say or how it is told to speak: the stay line no longer tells it 'Say "tentative"
  whenever you give this stay' on a plan trip.
- "Wander has nothing checked on it", never "checked note" or "checked source", in rule 55, the packing rule and
  what packing_tips hands Scout to say.
- Why: the second rerun: 12 pass, 13 partly, 5 fail, one honesty failure (a claim about this trip's hotel from
  general knowledge). Japan's prompt is unchanged. SPEC §25.

## 2026-12-20 — Batch 232n: the new first screen for named people first (the start-simple switch, OFF)

- The start-simple switch takes a value when Wander is built: unset, off (production's build, byte for byte); "all" (or
  "1"), on for everyone; otherwise a list of account names, on only for a person signed in under one of them. So the
  new Home can go live for Ken alone, and Larisa keeps the Home she uses every day until he approves it.
- Decided when Wander opens, for the person signed in then: an invitation and a first open are production's. Someone
  else signing in on the same phone opens Wander again when their answer differs.
- Proved with a build holding one name: Ken got the new Home and day page; Larisa's Home and day page matched the
  switch-off build word for word on Dec 21 and Dec 26. SPEC §28.

## 2026-12-20 — Batch 232l-2: the dates in the row, and a landing with no number (behind the start-simple switch, OFF)

- On a traveler's Home the trip's dates sit at the left of the row of controls ("Dec 20 – Jan 1"), and the day starts
  24 pt higher. A planner's Home keeps production's two rows: "What changed" does not fit beside the dates at 402 pt.
- A person's own landing that the plan gives no flight number for, once its time has passed: "10:25 PM  Landing at
  Hanoi Noi Bai (HAN)". Before its time, "You land at …" as before.
- "+ Add someone" with the name of a person on the trip who has never opened Wander, walked in the browser: it opens
  that person's invite at once; a person who has signed in before gets the new-phone question; a new name its invite.
- The switch-off build is byte for byte 232l's. SPEC §28.

## 2026-12-20 — Batch 234b: what Scout's rerun showed (a trip built from a plan)

- Her short names for families are written as the people in the lines Scout reads: "(join PQR?)" becomes "(join
  Pat, Quinn & Robin?)", from the plan's list by family. Any other word of capitals stays as it is; screens
  are unchanged, and the plan's fact that explains the short names still answers "what does it mean".
- Scout never says or suggests that a line is booked, or that somebody booked it, unless the plan holds the booking;
  who would know is a person by name ("Larisa would know").
- A line asking whether to join a family is that family's: the family, then "Ken and Larisa may join", and "not
  settled" at most once.
- To a person it is "the plan": never "Larisa's sheet", "the Notes tab" or "a checked note", and never how a button
  or Maps works. Where a thing comes from only when asked.
- The phrase card only when they ask how to say or show something, ask about the card, or have said an allergy or a
  diet is theirs.
- "Can we walk it from the hotel?": yes or no and the rough walking time first, found online from tonight's hotel;
  then the walking button.
- A question about the day under 90 words; "anything we should know?" and the like under 110, at most three things,
  plain sentences. "Everyone" only when it is everyone; no relations; "where is everyone" starts with Wander not
  seeing where anyone is. A line's title in its own words. The tap water names Vietnam and Cambodia.
- The plan's fact on Dec 21's question about joining no longer quotes Ken.
- Why: the 27 questions asked again: 16 pass, 8 partly, 3 fail, one honesty failure ("whoever booked it would know
  what's served", of a tour the plan holds no booking for). Japan's prompt is unchanged. SPEC §25.

## 2026-12-20 — Batch 232l: the curb, the belt, a first open and an invitation (behind the start-simple switch, OFF), and "+ Add someone" (live path)

- At the curb the first screen says what today's card says: "Getting from Hanoi Noi Bai to {hotel}: the plan doesn't
  say.", with "Ask Scout the ways to go ›" right under it as its one link, then "Directions in Maps ↗". When the plan
  has its own line for the ride, that line says it. A fresh reader failed 232j because the link had stayed and the
  sentence had gone.
- After its scheduled landing a person's own flight reads "9:10 PM XX 258 was due to land · {airport, terminal}": the
  number first, the way the belt board shows it; never "landed". A landing line with a number reads the same way.
- On a first open the line under the greeting is "This is your trip, day by day.": the row under it already says Scout.
- With the switch on, the invite sheet ends at "taps Let's go" and the invitation no longer promises Face ID next.
- "+ Add someone" with the name of a person on the trip who has never opened Wander opens that person's own invite;
  the new-phone question is only for someone who has signed in before. Not behind the switch.
- Held, then built for travelers only in 232l-2: the dates beside the row of controls. "What changed" does not fit
  beside them at 402 pt (SPEC §28).

## 2026-12-20 — Batch 234: Scout answers a new person as a guide would (a trip built from a plan)

- What a town or a country is like is answered at once, in a line or two, as general knowledge and never as the
  plan's: what a place is and why people go, the traffic, tipping, the tap water, what a dish is, how Grab works, what
  to wear to a temple. Asked about a place in the plan ("why is everyone going to Train Street?"), Scout gives what the
  plan holds in one clause, then what the place is. Unchanged: visas, entry papers, vaccines, malaria and medicines
  at the border come from Wander's checked notes only; what a hotel, a tour, an airline, a driver or Backroads'
  leaders will do comes from the plan's words only; a time, a place, a meeting point, a price or a booking the plan
  doesn't hold is never given from memory; opening hours, closures and routes are looked up and said as found online.
- "Near the hotel" is a place they named: Scout answers from tonight's hotel by the plan, with no question back about
  where they are and no location button. Its nearby search measures from the phone only, so this answer is a web
  search near the hotel's address, said as found online.
- Larisa's short names for families are never said to a person: Scout says "your family" or the people's names, and
  explains a short name only when asked. A line whose "For" includes the person asking is theirs, so a day with one is
  never "nothing for you". A line of hers with a question mark is said once, plainly, as not settled. Where the plan
  names nobody of the asker's family: "The plan doesn't say whether your family is on it; Larisa would know."
- "What are we doing today?": the asker's own lines in the order lived, under 90 words, without other people's flights
  or stays. A tentative stay is said so when the answer gives that stay, and not brought up otherwise. No "your
  check-in line carries the note", and no "from Larisa's sheet" unless asked.
- Why: a new person's first 25 questions, asked of Scout on Dec 20: 7 pass, 10 partly, 8 fail. The data half (whose
  each line is, and what her short names mean) is fixed in the plan itself; this is Scout's half. Japan's prompt is
  unchanged. SPEC §25.

## 2026-12-20 — Batch 232j: the map back at the top, and Scout one tap from the first screen (behind the start-simple switch, OFF)

- With the switch on, the trip's map is the first thing on Home again, 180 pt tall, the whole route in view, its taps as
  production's; the map under today's card is gone, so the page has one map. Ken (Dec 20): "such a beautiful trip
  overview. It's hard for me to do anything that makes it secondary."
- One row under the greeting, "Ask Scout anything about the trip" with Scout's mark: a button that opens Scout with its
  box empty, never a text field on Home. On a first open it sits under "This is your trip, day by day. …".
- Scout's card lower down is "Try asking Scout" and its three questions; its "Ask Scout" button and its line moved to
  the row. With no question to ask (the last evening with no flight ahead, after the trip), no card.
- "Later today · <the next one> ›" names the next hidden line alone, with "and N more" small and grey under it when
  more than one is hidden.
- The switch-off build is byte for byte production's. Tests: tests/start-simple-232j-phone.test.ts; older first-screen
  tests re-pointed where they pinned the map under the card, the card's "Ask Scout" and the "and N more" in the row.

## 2026-12-20 — Batch 232i: each fact once, and the whole day on the first card (behind the start-simple switch, OFF)

- With the switch on, today's card lists all of the person's own lines left today when five or fewer remain; with more,
  the first five (the next timed one always among them) and one row "Later today · <the next one> and N more ›" that
  opens the day page there. Ken on Saturday morning in Hanoi now sees the check-out, the shuttle, the flight to Hué, the
  bike fitting and the 29-mile ride, then "Later today · Optional: guided walk of the Royal Citadel, 1 hour and 1 more ›".
- On a Backroads day the band carries the switch-off card's own sentence, "With Backroads today — day 2 of 8. Their
  guides lead the day.", under the weather.
- Each fact once on a flight row: "Lands 9:10 PM" alone under a flight whose line already names the airport and
  terminal; a flight with no time has only the plan's carrier field under it ("{carrier} (Backroads books it)"),
  the plan's note left to the day page.
- Evening order: with nothing of the person's own left today, today comes first ("Nothing more …", Tonight, the others,
  "See all of today ›"), then "TOMORROW · TUESDAY, DEC 22" and its lines at the card's foot.
- One left edge per list: in a list where some row has a time, a row with none starts its words at the words column.
- A person's own flight reads "9:10 PM You land at {airport, terminal} · {number}" from take-off to the day's
  end, after it lands too.
- The band's label sits at the same height on every day; the band grows down for a second city or the Backroads line.
- With the switch off, every built file is byte for byte production's. Tests: backend/tests/start-simple-232i-phone.test.ts;
  older first-screen tests re-pointed where these rulings replace theirs.

## 2026-12-20 — Batch 232h: tomorrow said once on the evening card (behind the start-simple switch, OFF)

- With the switch on, when the person has no own line left on today's card and their next own line is tomorrow, the
  card reads "TOMORROW · TUESDAY, DEC 22" and tomorrow's own lines under it (up to three in the order lived, the first
  timed one always among them), where "Next for you: Tue, Dec 22 · … ›" stood, and the bottom "TOMORROW · …" row is not
  drawn. Ken at 9:00 PM on Monday in Hanoi now reads "City exploration, coffee on Train Street" and "4:00 PM Cooking
  class" once, under one label. "See all of tomorrow ›" shows only when more lines remain. A flight among them keeps
  the bottom row's leave time under it.
- A later day than tomorrow keeps the "Next for you: …" row; a card with own lines today keeps the bottom row.
- Nobody sees it yet: the switch-off build is byte for byte the build before it (index-JOftRNkS.js). Chat parity: none.
  SPEC: §28 (A traveler's first screen). Tests: tests/start-simple-232h-phone.test.ts, 17 (17 fail on Batch 232g's
  code); one 232g test re-pointed (the own part's space under it when "See all of tomorrow ›" ends it).

## 2026-12-20 — Batch 232g: today's card puts the person's own day first (behind the start-simple switch, OFF)

- With the switch on, the card holds the person's next three own lines (it was two), and the next timed one today is
  always among them: when none of the first three has a time and a later own line today has one, that line takes the
  third place. Ken's Monday in Hanoi now shows "6:00 PM Food tour and train station" under the day's two untimed lines.
- One order every day: own lines, Tonight, the others' lines, "See all of today ›", Tomorrow. Tonight is the tinted box
  on every day, not only a landing day.
- The others' one or two lines sit under their own label, "THE OTHERS TODAY", each one row laid out as an own line, the
  names first and the plan's words for the rest ("Andy & Julie check in · {hotel}"), no address, no "For …" line.
- Even spacing: 12.5 pt above and below every row's words, one line or two (the 44 pt floor gave a one-line row more
  room), and 32 pt between the card's parts.
- Nobody sees it yet: the switch-off build is byte for byte the build before it (index-JOftRNkS.js). Chat parity: none.
  SPEC: §28 (A traveler's first screen). Tests: tests/start-simple-232g-phone.test.ts, 18 (17 fail on Batch 232f's
  code); the 232, 232c, 232d, 232e and 232f files hold 232g's layout where they pinned 232f's.

## 2026-12-20 — Batch 232f: facts back on the first screen (behind the start-simple switch, OFF; entry added with 232g)

- With the switch on: a person's own flight with both ends has "Lands 9:10 PM · {airport, terminal}" under it before
  it leaves and reads by the clock in the air; a day with two cities names each city beside its numbers, the one the
  person is in now first; the rain amount beside the chance as the switch-off Home writes it; "Directions in Maps ↗" to
  tonight's hotel on every day the card names one; the switch-off card's own "Tomorrow" row under "See all of today ›";
  the others' one or two lines themselves in place of the count row; Scout's "ask" tip never on a Home that carries
  Scout's card; times start at the heading's edge and untimed lines are flush left; 24 pt around the map; the page ends
  about 30 pt above the bar.
- Nobody saw it: the switch-off build was byte for byte the build before it. Tests: tests/start-simple-232f-phone.test.ts,
  33 (29 failed on Batch 232e's code).

## 2026-12-20 — Batch 232e: three small changes to the first screen (behind the start-simple switch, OFF)

- With the switch on, on the day a person's stay at tonight's hotel begins and it is not a landing day, the "Tonight"
  row has the hotel's address under it, as the landing day's box does. Later nights of the same stay do not.
- On the last evening, "Your flight home isn't in Wander." stays and its "Ask Scout ›" goes: Scout's own card sits right
  under the card, and Scout cannot know the flight either.
- A person's own landing whose time has passed reads on the card as it did before: "10:25 PM You land at Hanoi Noi Bai
  (HAN)", the flight number kept where the plan holds one. "You were due to land at …" read as doubt at the belts. Every
  other "due to" line stays as it is.
- Nobody sees it yet: the switch-off build is byte for byte the build before it (index-JOftRNkS.js). Chat parity: none
  (no new data, no new action). SPEC: §28 (A traveler's first screen). Tests: tests/start-simple-232e-phone.test.ts, 10
  (all 10 fail on Batch 232d's code); start-simple-232d-phone.test.ts item 4 and start-simple-232b-phone.test.ts's title
  rule now hold 232e's rules.

## 2026-12-20 — Batch 232d: the first screen after the second fresh reader (behind the start-simple switch, OFF)

- With the switch on, a check-in line at tonight's one hotel is left out on any day, not only a landing day: the
  "Tonight" row says the hotel once.
- Tonight's two links sit side by side where they fit (440 pt), else as two rows 8 pt apart, each a full 44 pt to tap.
  The card's lines have the same space above and below their words, one line or two.
- A flight the plan gives no time (Dec 30, "Flight to Siem Reap, 2 hours (the time can change)") shows the plan's own
  note under it, whole: "Backroads books it / An evening flight, about 2 hours; …".
- On a person's own last day with no flight home in the plan, the card says "Your flight home isn't in Wander." (the
  words Home and the day page already use) and offers "Ask Scout ›".
- "What changed": another person's to-do, its tick or reminder, and a done-mark show only when that to-do or deadline
  is still in the plan and is for the reader or for everyone; no line about a maybe; a repeated identical line on one
  to-do shows once.
- Nobody sees it yet: the switch-off build is byte for byte the build before it (index-JOftRNkS.js). Chat parity: none
  (no new data, no new action). SPEC: §28 (A traveler's first screen). Tests: tests/start-simple-232d-phone.test.ts, 16
  (14 fail on Batch 232c's code; the 2 that pass guard what must not change); start-simple-232c-phone.test.ts items 2
  and 6 and city-for-phone.test.ts's History line now hold 232d's rules.

## 2026-12-19 — Batch 232c: the first screen after the fresh reader (behind the start-simple switch, OFF)

- With the switch on, the card's heading reads "FOR YOU TODAY" once its first line has passed (a landed flight), and
  "NEXT FOR YOU" while it is still ahead.
- A day the person lands with one hotel tonight: under the landing line (and the plan's own ride line when it names
  one), one box holds "Tonight · {hotel}", the address whole, "Show a driver the address", "Directions in Maps ↗" and
  "Ask Scout the ways to go ›". No "the plan doesn't say", no check-in line for the same hotel, no second "Tonight" row.
- Lines with no time that are behind the person are no longer shown as next: a check-out from noon, a line before a
  timed line that has passed, and on a last evening everything of the day but the evening's.
- On the border day, the plan's own "Flight to Siem Reap…" line (kind travel, no number or time in the plan) stays in
  the card from the morning with the person's other flights.
- After the trip, Scout's card has no questions and the same gap above it as between two cards.
- "What changed" lists the plan's own lines first and leaves out lines about another person's documents.
- Nobody sees it yet: the switch-off build is byte for byte the build before it. Chat parity: none (no new data, no
  new action). SPEC: §28 (A traveler's first screen). Tests: tests/start-simple-232c-phone.test.ts, 25 (all 25 fail on
  Batch 232b's code); start-simple-232b-phone.test.ts item 2 now holds what stays of 232b's box.

## 2026-12-19 — Batch 232b: the first screen's fixes after the pictures (behind the start-simple switch, OFF)

- With the switch on, a person's own flight or train today stays in today's card until the day ends, passed or not, in
  its place in the day and in the day page's words for it, number included ("You were due to land at … · {flight}"):
  at the baggage belts the card names the flight to look for on the board.
- Under the day's last flight line, the way from the airport to tonight's hotel comes back, the switch-off card's own
  box, words and taps ("Getting from … to …: the plan doesn't say." · "Ask Scout the ways to go ›" · "Directions in Maps
  ↗"), at the same times; when the plan names the ride, its own line shows among the person's lines instead.
- With no forecast for today to be had, the photo band is no taller than its words; while the first ask is out it
  keeps its height, so nothing moves when the forecast arrives.
- On a person's last day from 5:00 PM no question names tomorrow: "When is my flight home?" and "How do I get to the
  airport?" while a flight of theirs is still ahead, else Scout's card has no question buttons.
- On a day someone crosses a border with a paper kept for it, one plain row in the card, "A backup of your travel papers
  ›", opens the papers kept. After the trip, no greeting above "Welcome home, Ken.".
- Nobody sees it yet: the switch-off build is byte for byte the build before it. Chat parity: none (no new data; the two
  questions are ordinary questions). SPEC: §28 (A traveler's first screen). Tests: tests/start-simple-232b-phone.test.ts,
  23 (21 fail on Batch 232's code).

## 2026-12-19 — Batch 232: a traveler's first screen of Home (behind the start-simple switch, OFF)

- With the switch on, a traveler's Home opens on a greeting by the phone's clock ("Good afternoon, Andy."), with "This is
  your trip, day by day. Ask Scout anything about it." on their first two visits; today's card with the weather under the
  city, up to two of their own lines still ahead ("NEXT FOR YOU"), one row for the others' plans that opens the day page
  with that row open, tonight's hotel with "Show a driver the address" (a sheet: the address in large type, Copy address,
  Paste in Grab ↗, Maps ↗) and "See all of today ›"; then Scout's card with three questions by the trip's clock, asked at
  once when tapped. Home's loose weather line and the papers box in the card are gone from that screen.
- The visit's one offer (tour, Face ID, evening question, Scout's nightly ask, tips) now sits under Scout's card, in the
  page's flow, and nothing is offered on a person's first visit. The tour's offer drops its "Hi {name}." line.
- A WanderMint floats again, as with the switch off (Batch 230's place in Home's flow is taken back), waits for a
  person's third visit to Home, and closes on the first scroll as well as on a tap outside it.
- Nobody sees it yet: the switch-off build is byte for byte the build before it. Chat parity: none (no new data; Scout's
  questions are ordinary questions). SPEC: §28 (A traveler's first screen). Tests: tests/start-simple-232-phone.test.ts,
  33; the 230, eggs and tour-offer source checks follow the mint and the offer's new place.

## 2026-12-19 — Batch 231b: Home's list in its order, the papers row plain (behind the start-simple switch, OFF)

- With the switch on, Home's list puts the weather row above the whole trip again, the order Home has today. "A
  backup of your travel papers" moves from the top of the list to a plain row under People, no longer drawn strong.
- With the switch on, the border's papers card on Home and on the landing day's page shows only for someone who has
  kept a paper. For everyone else it was only an ask to prepare, leading the first screen of someone already abroad;
  the list's row is their way in.
- Nobody sees it yet: production builds with the switch off. Chat parity: none (order and a card's showing only).
- SPEC: §28 (Home leads with what's next). Tests: tests/start-simple-224-phone.test.ts, 38.

## 2026-12-19 — Batch 227: the note box's cursor

- Notes, a saved note's **Edit**: on an iPhone a note longer than its box (more than 14 rows) opened with no cursor in
  sight. The cursor now goes to the end once, as the box opens, and the box scrolls so it shows. A later tap in the
  words leaves it where the person tapped. A shorter note behaves as before.
- Notes, arriving from a day's "✎ Add a note" or "+ Add a note for this day", or the evening question's "Write a
  note", with a half-written note kept: the cursor waits at the end of its words, once, on that arrival. It waited at
  the start, so the next word went in front.
- The note box's phone report ("notes-caret") also says whether the box held the focus, the selection's start and
  end, whether the page held the focus, and how long since the page came back to the front and since Talk stopped.
  Never a word of the note. It is there to find why a short typed note can show no cursor on an iPhone (not yet
  explained).
- Not behind any switch. Chat parity: no change (where a cursor sits, and a report Scout has no part in).
- SPEC: §9.1 (a half-written note), §9.3 (Edit), §15.2 (Phone reports). Checked: the iPhone simulator, old build
  against new (pictures); tests/notes-caret-report.test.ts 3 of 3 (2 failed on the old route); backend suite 3122
  passed, 12 skipped; Scout's panel check 14 of 14 on Japan and December; the Notes screens old against new at 402
  wide, 23 screens, none differ.

## 2026-12-19 — Batch 224 and 224b: starting simple, built behind a switch, OFF

- Built and switched off: nobody sees it. Production is built without VITE_START_SIMPLE, and the switch-off build was
  compared with the build before it screen by screen at 393, 402 and 440 wide: same words, same taps.
- With the switch on: a bar that starts with Home, Today and Scout and grows (Convert and Phrases from the day before
  a person's first day, Notes once they have a note, Budget for planners and anyone who has paid or opened it), More
  for the rest, one line when a button joins, a Home that leads with what's next, Scout's three tips, and a tour whose
  last step names what More holds ("Your notes are under More. Open them and they stay on the bar." for notes alone).
- Chat parity: none while off. With it on, every button and tip opens a screen Scout already covers; nothing new
  changes Wander's data.
- SPEC: new §28 "Starting Simple"; pointers in §1.4 and §2.1. Tests: tests/start-simple-224-phone.test.ts, 37.

## 2026-12-19 — Batch 215d: "You leave in N days" for a day they don't leave

- A person whose first flight is held as its landing alone (her sheet gives the landing and no take-off) read "YOU
  LEAVE IN 2 DAYS" on Home and "You leave in 2 days. This is your first day." for a day they don't leave. They now read
  what a person whose first flight leaves from far away reads: "You land Wed, Dec 23", "Your flight to Tokyo Narita
  isn't in Wander.", and on that day "This is your first day. Your flight to Tokyo Narita isn't in Wander." Where:
  Home's band and the line under it, and the first day's page.
- The landing card someone following from home reads: one named traveler "lands at …"; several keep "land at …".
- Chat parity: words only. SPEC: §2.1 (your own days), §18.4, §27. Tests:
  tests/landing-only-first-flight-phone.test.ts, 12.

## 2026-12-19 — Batch 215c: a flight held as its landing alone

- A person whose flight the plan holds as one landing row, with no take-off row, had no papers card for the country
  they land in. They now get the same card, on the same days, in the same words as everyone else, from the landing's
  date, time and clock. Nobody with a take-off row sees a change; a person with both rows crosses once.
- Someone else opening that row read "{name} land at …". One named person now "lands at …" and
  "was due to land at …"; several keep "land".
- Chat parity: words and a card only. SPEC: §9.6 (papers), §18.4. Tests: tests/landing-only-border-phone.test.ts, 20.

## 2026-12-18 and 19 — Batch 223, 223b and 223c: one floating ask at a time

- The leaving card, Face ID, the Home Screen steps, the tour's offer, a WanderMint and the evening cards never share
  the screen. The Home Screen steps had shown in iPhone Safari beside whatever else asked; they now come only as Face
  ID's next step. The tour's offer after Face ID's "Not now" comes one second later, so it no longer replaces that card
  in the same place under the person's finger.
- A planner's alert outranks them all: while it shows, every floating ask is hidden in place and comes back 0.7 s
  after it goes. Answering the last alert hands the visit to the tour's offer while one is owed, else to the day's
  WanderMint. The evening question's "Not tonight" and the nightly offer's answers do the same; with no tour owed,
  no WanderMint came that visit.
- Chat parity: when cards show, nothing Scout does. SPEC: §17.1 ("One floating ask on the screen at a time"). Tests:
  tests/visit-asks-phone.test.ts.

## 2026-12-18 — Batch 220b: the button on a follower's link

- Ken: "People say home don't really go anywhere so it's fun but not literal. At minimum, Put go in quotes like Let's
  "go!"" The link's page for someone following from home now has the button Let’s “go!”. It is seen once, when they
  open their link. A traveler's link keeps "Let's go". The message that carries a follower's link says "tap the button".
- Chat parity: words only. SPEC §27.

## 2026-12-18 — Batch 220: following a trip from home

- Ken (Dec 18): friends at home asked to follow the December trip; "they should see Larisa and my trip". Bookings,
  papers and Budget for them: "No." Scout: "Yes, but only about travel itinerary logistics for Larisa and Ken." Shown
  to the others: "No because they're only following [Larisa and] me, not the others."
- People → Add someone has a second choice, "Following from home". The sheet that follows has one button, "Send
  {name} the message". Their link reads "Follow along from home". Someone already in Wander keeps their own trips and
  the chooser offers each.
- Someone following sees Home and every day as the sender sees them, worded about the travelers by name ("Ken &
  Larisa land at…", "where they sleep"). Home says "You're following {names} from home." The bar holds Home and Today.
- A link for someone who already uses Wander stays good until it has put them on its trip (it used to retire when
  they next used Face ID, with the trip never opened).
- They never get a booking code, a price, a cancel-by date, a paper, Budget, notes, to-dos, the phrase card, Convert, packing,
  WanderMints, the travelers' photos, History or People, nor a button that changes, sends or calls anything. The
  server refuses those to them whatever the phone asks, and drops codes and prices from every answer it gives them.
- Only the trip's planners see them, last on People, as "Following from home". Nobody else is shown them or counts them.
- Scout for a follower is built and off: no Scout button for them until its rule has passed a check with real
  questions.
- The phrase card: an allergy card in Vietnamese or Khmer no longer shows ready-made questions under "Ask them a
  question", and Scout is no longer given them. Ken: "I haven't even looked at the four questions. Do not include
  them." The words stay stored. "Ask them a question ›" there opens the box for the person's own question.
- Chat parity: nothing a follower can do in the screens changes Wander's data, so Scout has no new tool; for them
  every tool that changes, keeps or sends is refused.
- SPEC: new §27 "Following a Trip from Home"; §10 (the card's questions). Schema: trip_members and trip_invites gain
  role "follower" and follows_traveler_id (both additive).
- Checked: the backend suite, 3027 passed and 12 skipped; a browser walk on a copy as Andy and Julie at 393, 402 and
  440 wide, 172 checks passed (the link, Home, all 26 days, a flight day at three clock times, the server asked
  directly for what is kept back). Scout for a follower is not checked: it is off.

## 2026-12-18 — Batch 218b: Scout's camera button

- Ken (Dec 18): "Add a photo button to scout. Right now I have to take a picture with the camera app, then copy the
  photo, and then paste it. Can that be one button to take a photo and have it not go into my photo library?"
- On a phone or iPad, while Scout's box is empty, the far-right button is a camera where the Send arrow sits. One tap
  opens the phone's camera. The photo waits above the box as "Photo" and goes only to Scout: it is never saved to the
  photo library. With a word typed or a photo waiting, the button is Send again; while Scout answers, Stop.
- The row still holds three buttons, so the box is as wide as it was (211 pt on a 393 pt phone). The paperclip is
  unchanged: a photo already on the phone, a file, and its own "Take Photo".
- The words follow: Scout's hello, its once-only tip, the tour's Scout step and Help name the camera on a phone. A
  computer reads what it read before.
- SPEC: §"Ways in" and "The camera button" updated. Checked: local walk 90 of 90 (393, 402, 440, 375 and a Mac),
  Scout's panel check 14 of 14. Only an iPhone shows the camera itself opening and the library left as it was.

## 2026-12-18 — Batch 218: the photo editor opens as a simple crop (sides and corners)

- Ken (Dec 17): "Can you add simple crops function to all photos to pull in from sides and corners instead of just each
  corner individually."
- "Fit it before keeping" and a kept paper's "Fit or turn it" now open with a straight box on the photo's edges: a
  circle at each corner, a white bar at the middle of each side, and the words "Drag a side or a corner to crop." A
  side moves in and out wherever along it the finger takes hold; a corner brings its two sides. The box stays straight,
  stays on the photo and stops at 88 points, so each handle can still be taken hold of.
- The four free corners, for a page photographed at an angle, are one tap away: "Shot at an angle? Straighten it".
  There a side carries its two corners. "Back to a simple crop" returns to the straight box around them.
- Save in a simple crop keeps the photo's own pixels inside the box; untouched, it keeps the whole photo. Turn keeps
  the box and turns it with the photo.
- The magnifier follows the finger along a side and shows the cut line.
- The photo's room is measured again when the words above it change height, so the box stays on the picture.
- Where: frontend/src/lib/cropBox.ts (new), frontend/src/components/PaperEdit.tsx.
- Not in this batch: photos on a day, in a note and on a receipt have no editor. Asked of Ken.
- Tests: backend/tests/crop-box-phone.test.ts (the box's rules, read from the phone's own file); the full suite, 158
  files, 0 failed. Local walk as Ken and Larisa at 402 points and Ken at 375 (trip-data's b218-walk): 120 of 120,
  mouse and touch, reading the saved picture's size and edge colours.
- SPEC: Trip papers, "Fitting the photo". Chat parity: none to add; a crop is a finger on a picture, and Scout's
  paper tools are unchanged.

## 2026-12-18 — Batch 217: Maybes is gone from Wander (every screen, every trip)

- Ken (Dec 17): "Remove "maybes."  It was never well designed and never useful. And the pages are too busy and ugly and
  confusing." · "So kill maybes".
- Home: no Maybes row in its list and no line of Maybes news. The Maybes screen is gone. Its address and the old Plan
  address open Home, so an old bookmark or a link Scout gave last week lands on a real screen.
- Search the trip finds no maybes, and its opening words no longer name them.
- To-dos and deadlines: no "Maybes ›" button and no "Needs your input · Tap to weigh in" rows. Those rows were April's
  decisions; their tap opened a city's Maybes, and December's trip holds none.
- How Wander works: the Maybes part is gone and "Maybes and Your Own Notes" is "Your Own Notes". Show me around's Today
  step has no Maybes sentence. Her other tabs' card ends "For her Activities tab, ask Scout."
- Samples, which only Ken sees: no sample maybes.
- Scout on a plan trip is sent no Maybes tools and no Maybes rules. Japan's Scout keeps its prompt and tools word for
  word; there each Maybes tool, and "show the ideas screen", changes nothing and tells Scout so, and Scout says it in
  words and claims no save.
- Kept: what people added stays in the database, on no screen. The server's Maybes addresses still answer a phone on an
  old copy of the app. Larisa's Activities ideas stay data Scout answers from.
- Gone from the phone's code: IdeasPage, MaybesLine, maybesNews, tellGroup (this commit's parent holds them).
- Tests: eleven test files rewritten to hold the removal; the full suite is 2,992 passed, 12 skipped, 0 failed. Local
  look as Ken and Larisa on December and Ken on Japan, at 402 and 375 points (trip-data's b217-look): 206 checks, 2
  flagged, both the plain word "maybe" in How Wander works, which is about her open questions.
- SPEC: §8 (marked removed), §1.4, §2.1, §2.5, §7.9, §22.2, §22.4, §22.8. Chat parity: the screens and a plan trip's
  Scout tools left together.

## 2026-12-18 — Batch 215a: the day read at the moments of a flight (the day page's top cards)

- After landing, the day's top card names the flight by its number: "VN 247 was due to land at Ho Chi Minh City (SGN)
  at 12:45 PM Vietnam time." It read "Your flight was due to land…". Ken, at the baggage belts: "If you had simply put
  the flight number instead of the phrase your flight, I would know where to find my luggage by looking at the board."
  After a change of planes it is the last flight's number, with the operating airline's number when the plan gives it.
  A flight the plan holds no number for keeps "Your flight". Home is unchanged: its row under the card already names
  the flight.
- Before take-off, the next hotel's address, **Copy address** and **Paste in Grab** are no longer under the ride to the
  airport: at 4:15 PM on the day of an evening flight, "Paste in Grab" under "GrabCar to airport at 4:00 PM" carried
  the address of the hotel in the city being flown to. They join the card when the plane has left. The address stays
  on the hotel's own check-in row all day.
- At the gate, the card's large line is the flight. An hour after the plan's ride to the airport, that ride leaves the
  card: with 40 minutes to take-off it read "GrabCar to airport at 4:00 PM".
- How it was found: each of the next three days was read at set moments as the two people living them (just landed, an
  hour before a tour, calling the car, at the gate, landed again). Tests: backend/tests/landed-flight-phone.test.ts.
- SPEC: the day screen's "The landing card" and the card before a flight. Scout: nothing to do in words here (a card's
  wording, no data of Wander's own changes).

## 2026-12-17 — Batch 214: Larisa's sheet of the evening of Dec 17 (the plan, and two rules in the plan tool)

- One day's all-day tour is replaced by an afternoon bicycle tour. Her cell gives its hours as "1:30 -5:30p": the row
  starts at 1:30 PM and ends at 5:30 PM, with "(confirmed, 2 adults)" under it, and the day's summary says the same.
- One traveler's arrival changed to a late-evening landing on another airline. Her cell gives the landing only, so the
  day holds one row, "Land at …", at the landing time, with "From …" under it. The old flight is gone from every screen.
- Four travelers' arrival, which the plan did not hold: one landing row at the time Ken gave, with "The time is from
  Ken." under it. Their first day abroad moves from Dec 20 to Dec 21.
- Found by the production look as the traveler who lands late: Today called a 5 PM tour their next thing, six hours
  before they land. That day's two lines from her sheet now belong to the two who are in the city for them.
- The plan tool, two rules: a flight with a landing time and no take-off time is one flight row at its landing; and
  `lineEnd` on a day, keyed by the line word for word, gives that line its end time (held and named when it names no
  line, is no clock time, its line has no start time, or is not after the start). Two tests; the plan tests are 112.
- The exam first: sheet-rows-check S1, S1b, S1d, S9d, S9d2, S9i and S6d shown failing on the old plan, then all
  passed. Live on production Dec 17 after a backup. Production read-only look as the two people with accounts whom the
  change touches, at 402 points: 50 of 50. None of the four has joined yet, so their own view was not looked at.
- Known, for the next batch: a traveler whose arrival is a landing row alone gets no border papers card for that
  country (the card reads take-off rows); and another person's landing row, opened, reads "land at" where one person
  "lands at".

## 2026-12-17 — Batch 213: one hotel with several bookings is one row and one card

A bug against the day screen's rule, "Each fact once". On the morning three bookings left one hotel the day read its
check-out three times, and that night's section held three cards with the same address, phone and map buttons.

- **The day's list, Today and Home.** Bookings at one hotel that check in on the same day, or check out on the same
  day, are one row: the reader's own when one is theirs. A line under its title, in sight on the closed row, names the
  others: "Also checking out: …". "(tentative)" follows the party whose booking is tentative.
- **The night's card.** One card for each hotel: a line for each booking (people, dates and nights, check-in time,
  confirmation), the reader's own first, then the address, phone and map links once. "Tentative" follows the party it
  belongs to, or the hotel's name when every booking there is tentative.
- No change to the plan, to Scout, or to what "Send this day" sends.
- Checks: one-hotel-look (14 looks as five people on the day, Today and Home, 388 lines at 402 and 375, failing 64 of
  194 on the old build); tests/same-hotel-phone.test.ts (8 new).
- SPEC: §"A tentative stay says so beside the hotel's name", the bullet after it.

## 2026-12-17 — Batch 212: each person's own borders, and search reaches your papers

From the experience walk Ken asked for (Dec 17 2026: "Use the subscription service to create an agent to walk the
product for user experience based on real-world scenarios and optimal best practice user experience. We are getting
closer to the day that other people will need to log on."). Its report: trip-data, ux-walk-211-report.md. Two of its
findings were bugs in what a person is told; both are fixed here. Its findings on crowding and on one look per job
are a redesign, and go to Ken with a recommendation.

- **Papers for the countries you go to, and no others.** Someone on part of the trip with no flight of theirs in
  Wander (the people who join in Hanoi and go home from Siem Reap) was offered a backup of "what you'll show at
  immigration in Cambodia and Japan": Vietnam missing, Japan wrong. A border found from the trip's days now comes from
  the person's own days only. They read "Vietnam and Cambodia", and three days before their own first day Home asks
  for Vietnam's papers ("You arrive in Vietnam on Sun, Dec 20…"). Home's papers card, the walk-through and Profile.
  SPEC §9.6.1. frontend/src/lib/borders.ts; the check is in backend/tests/border-papers.test.ts, failing on the old
  code.
- **Search finds your own papers.** "visa" read "Nothing on the trip says 'visa'". Visa, passport, immigration,
  documents, insurance, papers, customs and arrival card now bring a card, "Your Documents", that opens Profile at
  that section. SPEC §2.5. lib/tripSearch.ts, components/TripSearch.tsx, pages/ProfilePage.tsx; the check is in
  backend/tests/trip-search-phone.test.ts.
- Looked at on the local copy at 402 and 375 points as two people who go only to Vietnam and Cambodia and as one on the whole trip: 49 checks, all passed.
- Left as they are, with the reason: the maroon button passing over "+ Add a plan for this day" (the page already
  keeps room for it at its foot; it floats over whatever is under it mid-scroll); Scout's dark capsule in the bar
  (Ken's order, Nov 25); Home's tomorrow line naming the flight before the ride to it (it says the flight, then when
  to leave for it).

## 2026-12-17 — Batch 211: Copy address at every hotel and every street address, and "Paste in Grab ↗"

Ken (Dec 17 2026): "Ensure that the address copy works for all locations, not just tomorrow. It is strange that you
already fixed this, but it didn't exist for tomorrow and I've not checked all locations. You should do so." And: "Can
you add a button next to the copy address that automatically inserts that address and grab. It's OK if you cannot, it
would just be a nice feature."

- Every location checked. Production holds an address for all 12 stays and on all 12 check-in rows. The walk reads
  each hotel's row from days ahead and on the day, as the people checking in: Saigon, both Hanoi hotels, Hué, Hoi An,
  Siem Reap, Shiga Kogen and Tokyo. Each row holds the plan's address once with one Copy address, and the tap copies
  exactly those words.
- What was missing: three lines that are not a hotel hold a street address (Dinner at Upstairs on Dec 19, Collect
  luggage at hotel on Dec 20, Meet the Backroads leaders on Dec 25). Opened, they showed it as words. They now show it
  with Copy address, today and every day ahead. A place that is a name alone stays words.
- "Paste in Grab ↗" sits beside Copy address on a day in Vietnam or Cambodia. One tap copies the address and opens
  Grab on its screen for booking a ride, where the traveler pastes it. Wander cannot fill Grab's box itself: Grab
  publishes no way to hand it an address in words, and the plan holds no map point for a hotel. Japan has no such
  button.
- One block of buttons. With Grab the address takes its own line, and Copy address and Paste in Grab ↗ share the line
  under it at half the width each, the same shape as Walk and Taxi beneath. Before this they stacked at their own
  widths in the narrow column beside a time: three rows of buttons, none aligned.
- Checked at 393, 402 and 440 wide (375 for overflow): 20 moments across the eight hotels, the three other lines
  opened, someone else's check-in, a past day, and October's Japan trip (no word of Grab). The tap on Paste in Grab ↗
  put the plan's exact words on the clipboard and sent the phone to Grab's link, with Wander's screen unchanged.
- Only a phone can show that Grab opens from the Home Screen app and takes the paste.
- Chat parity: nothing to add. Scout already answers with a hotel's address from the plan, and copying is the phone's
  own act.
- SPEC §18 "A hotel's address, one tap from a car app". frontend/src/components/AddressCopy.tsx and
  frontend/src/pages/DayPage.tsx. Walk: trip-data/session-tools/december/address-all.mjs.

## 2026-12-17 — Batch 210: a hotel's address on its own check-in row

Ken (Dec 17 2026), the night before flying to Ho Chi Minh City, with a picture of Friday's row "from 3:00 PM · Check in
· Hôtel des Arts Saigon ›": "Unless I'm missing something this is the next hotel and it has no quick copy of address
for grab."

- He was right. The address and "Copy address" were in the landing lines at the top of that day and inside the row
  once opened. The row itself, where he looked, had "Maps ↗" alone.
- A check-in row now shows the hotel's address with "Copy address" under its title, for the people checking in, on
  today and every day ahead. A tap copies exactly the plan's words and the button says "Copied".
- Each fact once: where the check-in row holds the address, the night's card on the same screen leaves it out. On the
  day someone arrives at a hotel the others already have, their screen had the address three times; it now has it
  once, on their own row.
- A row for someone else's check-in has no address, and a past day has no copy button, as before.
- Checked at 393, 402 and 440 wide: the evening before, the morning of the flight, after landing, the second day in the
  city, a return to a hotel stayed in before, a change of hotel inside one city, a past day. Batch 202's walk passes
  unchanged.
- SPEC §18 "A hotel's address, one tap from a car app". frontend/src/pages/DayPage.tsx only.

## 2026-12-17 — Batch 209: notes and photos together, when to leave for a flight in Vietnam, the card's answer in view

Ken (Dec 17 2026): "Adding a picture on TODAY and add notes should be integrated. Think about it and execute based on
improving the user experience." The rest came from a fresh look at Batches 202 to 207, by someone who had seen none of
the work.

Notes and photos
- Today's top has "✎ Add a note" and "+ Add photos" side by side. Until now the only way to add a photo was a section
  about four screens down. "+ Add photos" opens the phone's photos, and the page then comes to where they landed.
- Today and each day already lived have one section, "Notes and photos from the day": the photos, the notes written
  for that day under them, "+ Add photos" and "+ Add a note for this day". "Notes for this day" and "Photos from the
  day" were two sections. A day still ahead takes no photos, so it shows its notes alone, as before.
- Today asked for a note in three places. It now asks in two: at the top and with the day's notes.
- The Notes page has the day's photos under the writing box: "Photos from today", or "Photos from Wed, Dec 16" when
  another day is chosen, with "+ Add photos". A day still ahead has none.
- Right after photos are added, one tap changes who sees them: "Share them with the trip" or "Keep them just for me".
  The checkbox still sets it beforehand.
- Help says where photos are added (a plan trip's Help). Scout names the section by its new heading on a plan trip;
  Japan's prompt is unchanged, by its hash.

When to leave for the airport
- Batch 204's entry gave "Leave about 7:45 AM (Wander's estimate)" as its example. It never showed: Wander knew the
  ride to an airport only in Japan. The evening before a flight from Hanoi or Ho Chi Minh City, Home's Tomorrow line
  and Today's now say it, and the day itself has the "Leave for Noi Bai airport by about 7:45 AM" card until take-off.
- The estimate is about 45 minutes by car and 2 hours at the airport for a flight within Vietnam (2½ hours for one
  that leaves the country). The city is the one the flight's own line names, because a plan trip's day is named for
  where the night is spent.
- A plan's own ride to the airport with a time replaces the estimate ("GrabCar to airport at 4:00 PM"). One with no
  time means no estimate is shown.
- On a day whose flight lands the same day, the card for leaving comes first until take-off. The day had opened on
  "You land at Ho Chi Minh City" three hours before the flight.
- Past the time to leave, a flight within Vietnam is told check-in closes 40 minutes before, and the airline is
  named in full ("call Vietnam Airlines now", never "call VN now").
- Scout is given the same estimate with the same numbers (LEAVING FOR THE AIRPORT in its context).

The phrase card
- After "Find the Vietnamese" (or any language), the answer and "Add to the card" are brought into view inside the
  card. At 375 points, and above the keyboard, they had landed below the card's foot with nothing to say so.
- Help's Phrases section now says the card opens in the language of the country you're in, that another language is
  one tap at its top, and how Add works. A fresh look found Help named neither.
- A Khmer line Scout adds is sounded out for an English speaker ("Aw-koon"), never its Latin letters written again.
  The first real trial of Scout adding Khmer had returned the letters twice.

Scout's box
- Ken (Dec 17 2026), after stopping a long question and pasting it back: "I could not move my cursor around to edit
  the message." His phone's log showed the box sized for the panel as it stood before the keyboard came up, 202 points
  tall in a 344 point panel, so the iPhone slid the screen to show the cursor. Wander read each slide as the keyboard
  moving and set the cursor to the end again.
- The box is sized again whenever the panel's height changes, so it fits above the keyboard. Only a change in the
  keyboard's height sets the cursor, and never while words are selected. Typing in the middle of a long question keeps
  those lines in view.

After a second fresh look, on the fixed build
- A flight day whose ride to the airport is the plan's own ("GrabCar to airport at 4:00 PM") opens on that ride, with
  how long until it, then how long until the flight, until take-off. At noon the day had opened on the landing, seven
  hours before the flight. No estimate of Wander's is set beside the plan's ride.
- A hotel's check-out line gives the time to leave as its reason ("Leave for Noi Bai airport by about 7:45 AM
  (Wander's estimate), so check out before then"). It had said to check out before the 10:30 AM take-off, under a card
  that said to leave by 7:45.
- Late for a flight, the clock time check-in closes is said ("about 9:50 AM").
- A photo just added is brought into view in its row; the page stays where it is. With four photos there, a fifth
  had landed past the row's right edge.
- A photo that could not be added or shared says so in its own colour, and the words stay until the next try.
- A day's back button names the screen it goes to. Home, Today, Notes and back again left "‹ Notes" on a button that
  went Home.
- Help calls Notes' filter "From others", as Notes does.

After twelve real requests to Scout (the third check, on the walk copy)
- Asked how to add a photo or a note, Scout names the screen's own ways first, by the words on them, then how a photo
  is shared, then that it can take one itself. Asked "How do I add a photo from today?" it had offered only itself.
- A sounding-out is kept with no brackets of its own. The card draws it inside brackets, so Scout's aside had nested:
  "(Sin dung chaw dow fawng ah (dung rhymes with sung))". It now reads "Sin dung chaw dow fawng ah. Dung rhymes with
  sung", as the card's own lines do.

The plan
- One traveler joins on Dec 23 and sleeps in his parents' Hanoi suite for two nights; Ken confirmed it on Dec 17 2026
  (his words are in the private list). The plan had no hotel for him, so his Today said "The plan has no hotel for you
  tonight" and his landing day had no check-in. Both nights are on the plan now, marked "From Ken".
- The moved flight of Dec 18 no longer says its old times are "as Larisa's sheet still shows": her cell has the new
  time.

Left for later, in the backlog: the seven everyday Khmer lines have no Khmer writing and no Show large (Ken's to
decide); the Now button splits "Hanoi Noi / Bai"; a day's summary still says a tour has no pick-up time after the tour
is over; a Khmer answer that returns while another tab is open is dropped; a shared photo carries no mark.

Checks: backend suite 2,976 passed, 12 skipped, 0 failed (batch-209-phone.test.ts is new; scout-plan-trip,
scout-plan-weather and plan-words-phone carry the new swaps and Help paragraph; scout-card-step holds the sounding-out
with no brackets). Local walks on the walk copy: notes and photos 43 of 43 (402 and 375 points, Ken and Larisa, no
signal, a past day, a day ahead, the evening question), 15 of 15 at 393, 440 and 820 points, airport time and card 28
of 28 and 18 of 18, Scout's box 13 of 13, Scout's panel 14 of 14. Scout itself: twelve real requests set and graded
before they were asked (ten met, two true but naming only itself for photos), then one more after the fix, met. The
plan's exam against her cells all passed; one traveler's landing day read on the walk copy as him and as Ken.

## 2026-12-17 — Batch 208: three new details from Larisa's sheet (plan only)

- Her sheet, read Dec 17, adds where one evening's food tour picks up: their own hotel. The tour's row says so, and
  the day's summary says "Pick-up is at" the hotel in place of "The plan has no meeting place for the tour."
- The next evening's dinner is "reserved for 8:45 PM" in the day's summary, as her line now says.
- A morning of shops in Hanoi names the silk shop she means, in her words.
- A fourth cell changed for a day already lived. Its line is left as it was.
- No code changed: the plan file and its exam (sheet-rows-check S9c, S9d2, S9i, S4a, shown failing on the old plan
  first). Live on production Dec 17 after a backup. Production read-only look as Ken at 402 and 393 points: all pass.

## 2026-12-17 — Batch 207: Scout changes a line on the phrase card

Ken (Dec 17 2026, in Hanoi), to Scout: "Look at the Khmer transliteration. IT is not at all clear to an English speaker
what that sounds like. Please fix and review the rest to make the sounds clear." Scout answered that it could add a
line and nothing else. Ken: "No. Why can't you change them. I will fix your code if you cannot." Then, to Claude:
"Scout has an incorrect limit on behavior. Please read, fix, and adjust (or have scout adjust) phrases to fit requests."

- Scout changes a line that is on the card (`change_phrase`, on a trip built from a plan): how the line is sounded
  out, its words, or both. It works on every tab, on the card's everyday lines and on lines added on the trip. Anyone
  on the trip can ask, and the change is on everyone's card.
- What a line said before is kept. "Put it back the way it was" returns it to how it was first written.
- Asked to go over a whole tab, Scout changes each line that needs it and lists what changed. It no longer says the
  card can't be changed, and it no longer offers Notes for it.
- The card's own Khmer lines are sounded out again, in whole syllables an English speaker reads one way: "Aw-koon",
  "Ot-tay", "Tuh-lie pon-mahn?", "Chung-ine! Rhymes with nine", "Men say Baht / women say Jah". The Khmer words lost
  the apostrophes that stood for a vowel ("Tlai pon maan?", "Chhnganh!"). Two Vietnamese lines gained a few words:
  "Bow nyew? Bow rhymes with cow" and "Ngawn kwah! Ng as in singer".
- Scout writes every sounding-out by that rule, on the card and in its answers. Asked how sure it is, it says a
  sounding-out is an approximation in English letters.
- A changed everyday line is kept on the phone, so the card shows it with no signal.
- Help, Phrases, on a plan trip: "Is a line hard to read aloud? Tell Scout, and it writes how to say it more clearly,
  on everyone's card."
- A line to show or to find on a sign has no sounding-out and is not changed this way. Japan 2026's card and Scout are
  as they were.
- How the limit was missed: Scout had tools to add, arrange, remove and put back a line, and none to change one. Each
  was built for a request Ken had made. No walk was ever "a traveler can't read a line aloud and asks Scout to fix
  it", so the gap was never seen, and Scout stated it as a rule of the card.
- Checked: backend suite 2960 passed, 0 failed. A walk as Ken in Hanoi on the local copy at 375, 393, 402 and 440 pt,
  84 checks, with the tool's own code making each change and no model called. Batch 206's walk again, 80 checks, at
  393 and 402 pt. NOT yet checked, and waiting on Ken's yes because it is paid: the real Scout choosing the tool and
  writing a sounding-out. Claude cannot hear Khmer or Vietnamese: the new sounding-outs come from dictionary sounds
  and pages found online, and no speaker has heard them.
- Schema: one new table, `trip_phrase_changes`. Production needs it pushed before the deploy. Not deployed at the time
  of writing.
- SPEC: 10.

## 2026-12-15 — Batch 206: a phrase added in the language of the open tab

Ken (Dec 15 2026, in Hanoi), sending Scout's words "I can only add lines to the Japanese tab of the card — Vietnamese
and Khmer lines have to live in my answers like this one": "wander should be able to add phrases in all languages.
Please help me how understand how this was missed. It seems like an obvious bug if you had actually tested use cases."

- Phrases: Add is on the Vietnamese and Khmer tabs as it is on the Japanese one. Its button names the language ("Find
  the Vietnamese"), and the line chosen goes on that tab, first on the adder's card and last on everyone else's.
- A Vietnamese line is the Vietnamese with its marks and how to sound it out. A Khmer line is the Khmer in Latin
  letters, how to sound it out, and the Khmer writing. Both have "Show large".
- "Ask something else" is on every tab's lines and writes that tab's language ("Show it in Khmer").
- Scout adds a line to any tab: `add_phrase` takes the country, the one they are in that day unless they name another.
  It no longer says Vietnamese and Khmer lines must stay in its answers.
- A line the tab has is not added twice. A line in another tab's writing is refused. Japan 2026's card and Scout are
  as they were.
- How it was missed: on Dec 2 2026 (Batch 126b) the Vietnamese and Khmer tabs were built with Add left Japanese only.
  Scout's exam that day caught Scout offering to add a Vietnamese line. That was treated as Scout saying something
  untrue, so Scout was told never to offer, Add was hidden on those tabs, and the limit was written into SPEC, the
  prompt and the tests. Every later check passed against that written limit. No walk was ever "a traveler in Hanoi
  keeps a Vietnamese phrase", and the limit was never put to Ken.
- Checked: backend suite 2952 passed, 0 failed. A walk as Ken in Hanoi on the local copy at 375, 393, 402 and 440 pt,
  160 checks, with the translator stood in for. NOT yet checked, and waiting on Ken's yes because they are paid: the
  real translator's Vietnamese and Khmer, and the real Scout using the tool. Khmer wording and its Latin spelling are
  what Claude can least judge.
- No schema change. Not deployed at the time of writing.
- SPEC: 10.

## 2026-12-15 — Batch 205: Convert's handle closes it

Ken (Dec 15 2026): "One detail: the convert panel works well and the X closes it, but there is a standard iPhone user
interface handle at the top of the window that does not seem to function to make the window smaller or to close it"

- The small bar at the top of Convert was only drawn. Now the top of the sheet, the bar and the row of countries under
  it, pulls the sheet down under a finger. Let go far enough down, or flick it, and Convert closes as ✕ closes it. Let
  go sooner and it comes back up.
- Budget's entry sheet has the same bar and closes the same way, as its Cancel does.
- A tap on a country, ✕, Cancel or Save is still a tap. Back and a tap outside close the sheets as before.
- A real finger's pull is confirmed only on an iPhone; the walk pulled with a pointer (23 checks at 402 and 375).
- No backend change, no schema change. Nothing new for Scout: closing a sheet is not a thing to ask for.
- SPEC: 23, 24.

## 2026-12-15 — Batch 204: fit and finish, walked as Larisa in Hanoi

Ken (Dec 15 2026): "At this point you're looking fit seamless effortless fit and finish: pick user, define series of
applicable activity (your training days on human tourists like us should guide you), pre define ideal outcome,
prioritize delight and beauty (not gimmicks or cute/stupid), check results, revise. Go."

One walk as Larisa on her phone's width through three days: a morning in Hanoi, the evening before a flight, the day
of the flight. The ideal for each screen was written first (trip-data, fit-finish-204-rubric). Fifteen things were
seen. These are changed; the rest are in the backlog.

- The Now button on a flight reads "Next · in 3 hr 15 min · VN 247 · Hanoi Noi Bai → Ho Chi Minh City". It was cut
  with "…" before the town the flight goes to. Home's Tomorrow line and a day's "Tomorrow starts" line name a flight
  the same short way. Airport codes and terminals stay on the flight's own card.
- A flight's landing line: "Lands at Ho Chi Minh City (SGN), Terminal 3 · Fri, Dec 18, 12:45 PM Vietnam time". The
  terminal ran straight into the day. On Home, the day and the whole trip.
- To the person whose sheet it is, the plan's "as Larisa's sheet still shows" reads "as your sheet still shows".
  Everyone else reads it as before.
- A day's two links, **+ Add a plan for this day** and **+ Add a note for this day**, share one line. Stacked, they
  left a tall gap under a short day.
- A day through two towns breaks its title after the arrow: "Hanoi →" above "Ho Chi Minh City". "City" sat alone.
- The forecast's source, "Open-Meteo, 10:38 AM your time", has its own line under the forecast. It broke mid-phrase.
- A paragraph no longer ends on one short word ("…booked on" above "Viator") on a phone that knows the rule.
- Plainer sentences: "Your flight was due to land at … Vietnam time."; "Was due to land at 3:00 PM; a delay wouldn't
  show here"; the night before a flight, "… Ho Chi Minh City. Leave about 7:45 AM (Wander's estimate)"; Scout's
  evening question, "A line or a page. Every word is kept exactly, just for you unless you share it."; a new maybe,
  "A few words is enough. Paste a link if there is one."
- **Not now** on the travel papers walk-through: "The walk-through stays in Profile, under Your Documents." It said
  "It stays…" after the box it spoke of had gone.
- No backend change, no schema change. Nothing new for Scout: no new thing a person can do.
- SPEC: 3.4, 6.1, 9.6.1, 18.4, 22.2.

## 2026-12-15 — Batch 203: six things a fresh look found

One fresh agent walked Batches 195 to 202 as Ken, as a traveler on a first open, and as two people landing later,
against 13 scenarios written first (trip-data, fresh-look-202-rubric).

- A past day's night card: an address with a postal code was set as three columns, the code adrift in the middle
  (Japan, Oct 14). It is one line of words again, the code unbroken.
- The landing day: the hotel's address with Copy address was on the landing card and again on the night's card. While
  the landing card holds it, the night's card leaves it out.
- Play the day: a check-in that waits on a ride said "This afternoon" above "On arrival" after a train due in at
  8:23 PM (Jan 7). It says "On arrival" alone.
- Home, for 30 minutes past a flight's scheduled landing: "Should have landed", where it read "Should be in the air".
- Papers for immigration with no paper kept: **If the officer asks ›** is in the box. The heading opened nothing, and
  where you're staying and the flight you came on could only be reached from the profile.
- The walk-through's step for a country: "If you have anything to show at immigration there, add it here: a visa or
  e-visa, an arrival form, a QR code." It read as if a visa were expected.
- No backend change. Nothing new for Scout: no new thing a person can do.
- SPEC: 3.5, 3.7, 9.6.1, 18.4.

## 2026-12-15 — Batch 202: a hotel's address, one tap from a car app

Ken (Dec 15 2026, landed in Hanoi): "Hotels need address on next and day screen's for fast copy and paste into a car
app like grab. This is good example of you not thinking through the use case: e.g., fly, arrive, car to hotel. The "ask
scout how to get there" is good. But incomplete for a typical use case."

- The landing card now holds the hotel's address with **Copy address**, above "Ask Scout the ways to go ›". Before,
  the address was a screen and a half down, in the night's card, as words to type again.
- The night's card (today and every day ahead) and an opened check-in row carry the same address with **Copy address**.
  A tap copies exactly the address; the button says "Copied", or "Press and hold it" on a phone that refuses.
- A day already past has no landing card. Two days after landing it still read "You land at Seoul Incheon…" with the
  way to the hotel. The landing stays in that day's list.
- No backend change, no schema change. Scout already answers a hotel's address from the plan; nothing here is a new
  thing a person can do that Scout can't.
- Walk: trip-data session tool batch202-walk (17 checks; 10 fail on Batch 201's build, all pass on this one at 375,
  393, 402 and 440).
- SPEC: 3.5's landing card and the new "A hotel's address" line under it.

## 2026-12-14 — Batch 201: five small things a traveler would trip on

Found on the walks of Batches 184 to 200 and kept on the list until now. Built and walked on 2.0; not deployed.

- Play the day: two moments with one name say whose each is. Jan 7 played "Check in · Marunouchi Hotel" twice. Now
  "Yours · Ken & Larisa" and "For <name>" under the name, and in the Next button's small line.
- Search and Home's maybes line: a maybe that is tapped opens Maybes on that maybe, in the middle of the screen with a
  gold line round it for two and a half seconds; "Earlier" unfolds when it sits there.
- A flight's take-off on a second clock: only on a phone that is on the day's clock. A phone still in California no
  longer reads a Seoul take-off in Vietnam time.
- A paper for immigration says whose it is under its name in every list (the traveler printed on it, or "It covers 2
  travelers: … and …."). The lists carry the names only; numbers and printed words stay with the border's own screen.
- The night card gives each hotel's stay: "Tue, Dec 15 to Fri, Dec 18 · 3 nights".
- Backend: routes/papers.ts sends `people` for a border paper on every list. No schema change. Scout needs no new tool:
  nothing here is a new thing a person can do.
- Tests: border-papers (names on every list, the reading on the border's alone), plan-s3-fix-phone (the take-off line on
  three phone clocks; "Takes off" or "Take-off was due", so the checks hold after the flights leave).
- SPEC: 2.5, 3.7, 9.6, and the clocks and night-card lines of the December sections.

## 2026-12-14 — Batch 200: a walk-through for keeping travel papers

Ken (Dec 14 2026): "What do you think of a button on [a traveler]'s page saying: "If you want a BACKUP copy of your travel
documents in Wander taken with your phone camera, I can walk you through that." And then brief clear step by step wizard
like process allowing photos, extraction of data, ability to skip items, etc based on best practices."

- Home, for anyone with a border still ahead and no paper kept: a box, **A backup of your travel papers**, naming that
  person's own countries, with **Walk me through it** and **Not now**. Within three days of a landing, when that
  border's own box is already asking, it is one line under it: "Walk me through all my travel papers". Not now takes it
  off Home. Someone with a paper kept sees neither.
- Profile, Your Documents: "Walk me through my travel papers ›" for anyone with a border ahead.
- The walk-through, full screen, one step at a time: what it is, with each country's landing day; the passport's photo
  page; each border ahead, in order (for one traveler: Vietnam, then Cambodia, then Japan); "See them with no signal",
  each kept paper with Full page, and what is still to add. Each step's bottom button reads "Skip for now" until
  something is kept there, then "Next". "Later" closes it and it opens again on the same step.
- A border's step asks for "a visa or e-visa, and an arrival form or QR code if you filled one in". It names no paper a
  person must have: Wander can't know what a passport needs in each country.
- A passport's picture added there is listed on the passport's step and never under a country, before Scout has read it
  too; the phone remembers which pictures those were.
- It keeps nothing new: the passport's picture, each border's papers, Scout's reading of their numbers and the phone's
  copy are the ones from Batches 189 to 197.
- Today's flight to Seoul now says "operated by Korean Air as KE 24" on Home's card and Dec 14's row (the plan's line;
  found on FlightStats' page for that flight, since no paper of Ken's gives the number).
- No backend change. Scout needs no new tool: it keeps a paper for a border already (keep_paper, paper_for_border), and
  the walk-through is a screen's way through the same keeps.
- SPEC: 9.6.1, 17.4.

## 2026-12-14 — Batch 199: the flight number on the boarding pass

From a walk of the travel day on production, written as a rubric first (San Francisco, the change in Seoul, the desk at
Hanoi, the hotel).

- Papers for immigration, **If the officer asks**: "The flight you came on" leads with the number the airline flew it
  under, "KE 447 from Seoul Incheon (ICN)", with "Korean Air, booked as DL 7807" under it; Copy takes "KE 447". It said
  only "DL 7807 from Seoul Incheon (ICN)", and Ken's arrival declaration names Korean Air's number. With no such number
  in the plan the booked number stays, with "Operated by Korean Air" under it.
- Home, the flight ahead: a line "Operated by Korean Air as KE 447" (or "Operated by Korean Air") above "Lands at …".
- The day page, between flights: "Your next flight, DL 7807 (Korean Air KE 447) to Hanoi Noi Bai (HAN), leaves here at
  6:45 PM Korea time."
- Home, between two flights of one journey: the way from the last airport to the hotel waits until the second flight
  has left. In Seoul it sat above the flight to Hanoi.
- The December plan's line for the flight to Hanoi now reads "DL 7807, operated by Korean Air as KE 447". The flight to
  Seoul keeps "operated by Korean Air": no paper gives its second number.
- No backend change. Scout reads the same plan line, so it can answer with both numbers.
- SPEC: 2.4, 9.6.1, 18.4.

## 2026-12-14 — Batch 198: each kept document, one short row

- Profile, Your Documents: a kept document shows its name, the one fact a desk or counter asks for, **Copy**, and
  **More**. The fact is a ticket's reference number, a passport's, visa's or frequent-flyer number, a policy number, or
  an "Other" entry's value (two lines until More). It printed every field in a column, with Edit and Remove beside it;
  a ticket Scout kept ran to ten fields and two paragraphs. Ken (Dec 13 2026): "I want you to always focus on the use
  case of when one needs documents and make sure that what is visible is clear and convenient (ie, obvious UI and few
  keystrokes) when needed".
- Behind More: each other fact once, a day in words, notes last, who can see it, Edit, and Remove (it asks first).
- Tickets are in the order they're flown.
- No backend change, no Scout change (Scout answers from the same kept fields as before).
- SPEC: 17.4.

## 2026-12-13 — Batch 197: adding a paper for immigration, first on the list

- Papers for immigration in a country (Home's line, then the list): **Add a photo or PDF** and **Paste a picture** sit
  first, under "You land at …" and above every row, dark. With papers already there it reads "Add another photo or
  PDF". It read "Keep a paper for Vietnam", beige, under the last row. Ken, with four papers on his list and a
  two-page letter to add: "There is no place to take a full picture of the pre-arrival document yet." What it says
  after a save shows under the buttons.
- A visa's row says the name printed on the visa, under its title (the list, and Profile's Visa).
- No Scout change: Scout already keeps a paper for a border from a photo or PDF sent to it.
- SPEC: 9.6.1 (When; The list; Adding a paper; Whose visa).

## 2026-12-13 — Batch 196: papers for immigration, ready for the desk

- Papers for immigration, each row: **Full page** (every page of a PDF, up to 12, kept on the phone), **QR code**
  (found on any page), **Numbers and words** (each fact as printed with Copy, then every word; read by Scout when the
  paper is kept, trip_papers.desk, sent only with the border's list to those who may see the paper). The rest is behind
  **More**: Read its numbers, Put it in <partner>'s Wander too / Keep it to yourself, Fit or turn it, Take off the list.
- **If the officer asks**, under the papers: where you're staying (name, address, phone), the flight you came on, when
  you leave, from the plan (lib/borders.ts deskAnswers).
- One letter that covers two people is kept once and put in the partner's Wander from More; a visa or passport page is
  never offered to share.
- Profile, Your Documents: "Add a picture of its main page" under Passport (opens without the PIN, with no signal,
  shows at every border); "Add a visa from a picture" under Visa (Scout reads which border it is for); "Type the
  details instead". A typed passport also holds date and place of birth, issue date and who issued it; each vault
  detail has Copy. The words above the list are three short lines; "Nothing here yet" is gone.
- "Paste a picture" beside every add, and "Paste" beside Notes' "Keep a paper".
- Fixed: Back from a zoomed page closed the list underneath (hooks/useBackToClose.ts now knows which screen is on top).
- Schema: trip_papers.desk (JSON, nullable), pushed to production before the deploy. New: pdfjs-dist, fetched only
  when a PDF is kept for a border.
- SPEC §9.6.1, §17.4. Checks: backend suite 2920 passed, 12 skipped, 0 failed; batch196-walk.mjs 50 seen, 0 not seen;
  scout-panel-check 14 PASS; one paid reading of two made-up papers (desk-read-check.mts), all 13 lines passed.

## 2026-12-13 — Batch 195: the passport and the papers for immigration, each a tap from the other

- Papers for immigration (Home's line, its list, the box that leads at the landing, the landing day's page): the
  person's own passport and visas from the vault are rows beside the kept papers, "Show it" opening them above the list
  behind Face ID or the PIN (BorderPapers.tsx VaultLine, VaultPaper.tsx VaultPaperDialog, now on document.body). Home's
  line opens the list once a passport is held. The note promises no signal only for kept papers.
- The other way: under a passport or visa opened from Scout, and in Profile's documents, "Papers for immigration in
  <country> ›" while a border is near (NearBorderPapers).
- The vault with no signal says "No signal right now. Face ID can open this once there's signal." (was "Couldn't check
  vault status. Try refreshing."). The vault sheet closes with Back.
- Fixed (privacy): GET /traveler-documents/trip/:id/shared returned another traveler's shared passport, visa or
  insurance whole; redactDocuments was written for it and never called. Now locked (or redacted with the reader's vault
  open). /readiness no longer counts others' private papers or gives another's passport expiry. No screen used either;
  any signed-in trip member could call them. chaos S105 and S107 had asserted the leak; S99b added.
- Ken's passport copied from the Japan vault to December's, private (one run, backup first).
- SPEC §9.6.1. Checks: backend suite 0 failed, 12 skipped; batch195-walk.mjs 17 SEEN; batch194-walk.mjs 39 SEEN at
  393/402/440; scout-panel-check 14 PASS.

## 2026-12-13 — Batch 194: "Show my passport" under Scout's answer, behind Face ID

- Scout's panel, a trip built from a plan: an answer that read the asker's own passport, visa or insurance carries
  "🔐 Show my passport". The sheet "Your passport" opens above Scout; Face ID or the PIN shows Number, Country and
  Expiry date there (VaultPaper.tsx, from GET /traveler-documents/trip/:id with the vault's key). Scout still sees the
  paper only as locked; its rule 18 now names the button. Japan's trip is unchanged (hash test holds).
- Fixed: a wrong vault PIN answered 401, which the phone treats as a sign-in turned away: a mistyped PIN signed the
  person out of Wander (Profile too). It is now 403 "Wrong PIN".
- Fixed: the offline helper kept the vault's opened read under the same address as the locked one, so with no signal
  Profile could show a passport without Face ID. A read sent with the vault's key is never kept (sw.ts).
- Profile's field names moved to lib/docFields.ts, shared with the sheet.
- Scout is told the button's own words ("A button reading "Show my passport" is right under your answer"): its first
  real answer sent Ken to "the passport entry in your documents"; the second, "Tap Show my passport just below this
  answer and Face ID or your vault PIN will open it" (exam194-scout.mjs, walk copy, 2 paid questions).
- SPEC §17.4. Checks: scout-vault-button.test.ts (8 PASS; the first 6, run on the old code, had 3 FAIL); backend suite
  0 failed, 12 skipped; batch194-walk.mjs 39 SEEN at 375/402/440; scout-panel-check 14 PASS.

## 2026-12-13 — Batch 193: papers for immigration, from the fresh walk of Batch 189

- Home's papers box at the landing: the day's WanderMint waits while it leads (EggCard `covered`). At 9:30 PM over
  Hanoi the mint had covered "Add or change them".
- The list: "Not for immigration" is now "Take off the list", underlined like Show it and QR code. In grey beside a
  paper with no code, it read as Wander's verdict on the paper.
- The list: a photo with no code found says "No QR code found on this photo. If the paper has one, a screenshot of it
  from the website shows it sharper." A photo of a whole printed page carries its code too small to find (the walk's:
  about 88 px in 3024, then 44 px as kept). Keeping photos larger was tried and found nothing more; taken back.
- SPEC §9.6.1. Check: check193.mjs (walk copy, WebKit) 15 PASS; the fresh walk's screens on the old build are its FAILs.

## 2026-12-13 — Batch 191: three tests that failed now and then

- Nothing a person sees changes. A notice counts as started 5 ms early (services/tripAlerts.ts `live`): the database
  keeps its time rounded, sometimes 1 ms ahead, so a note read back the instant it was written was missed 56 times in
  300. `remindNow` takes a trip, used by tests only, so one test file's sweep never claims another's reminder as late.
  The place test's places count as already re-checked, so another file's background re-check leaves them alone.
  vitest 4 ignores the old `singleFork`, so test files run side by side; the setting is gone. Check: the full free
  suite 6 times in a row, 0 failed (before: 2 of 3 runs failed).

## 2026-12-13 — Batch 190: the bar lights Home under the to-dos

- With the to-dos up (from Home, the bell, or a reminder's tap), the bottom bar lit no tab, so Scout's ink capsule,
  there on every screen, read as the chosen one (Ken's screenshot, Dec 12). Home now stays lit under them
  (BottomNav.tsx). SPEC §1.4, the bottom bar. Check: trip-data walk bar-todos-walk.mjs, 8 of 8 on the new build; the
  old build fails the two to-dos checks.
- No real traveler's first name is left in a committed file: tests use made-up names, docs say "a person from
  another family" (Scout's Japan tool wording keeps its one example name: Japan's tools are held by a hash).

## 2026-12-12 — Batch 189: papers for immigration, with no signal and the QR code large

- Home, from three days before each border (Hanoi Dec 15, Cambodia Dec 30, Tokyo Haneda Jan 2): "Papers for immigration
  in Vietnam", when and where you land, and **Keep a paper for Vietnam**; before the trip, in the "trip starts" card.
  From two hours before the landing to three after, the papers lead Home's card, each with **Show it** and **QR code**;
  the landing day's page has them too. The list (tap the line): show, keep another, "Not for immigration".
- **QR code**: the paper's own code found on it and shown alone, large, on white, the screen kept awake. A PDF's first
  page is drawn by the iPhone to find it.
- **No signal**: the phone keeps its own copy of these papers (file, PDF page, code, small copy) each time Wander opens
  with signal; Home's line and the list open from it with none.
- Kept for a border: Just me, no printed words kept, Scout reads only what it is. Wander's reading marks a visa or an
  arrival or customs form kept from Notes; Scout's keep_paper takes border on a plan trip, and paper_for_border puts one
  already kept on or off. Notes' papers say "For immigration in Vietnam".
- Server: trip_papers.border; GET /api/papers/trip/:id?border=1; POST /api/papers/:id/border. SPEC §9.6.1, Scout's tools.

## 2026-12-12 — Batch 188: a flight's card names the connecting flight

- Dec 14's SFO → Seoul row and card now say "Then DL 7807 to Hanoi Noi Bai (HAN), 6:45 PM Korea time"; opened, it
  links to that flight on Dec 15. Jan 1's Siem Reap → Bangkok names JL034 to Haneda the same way. The rule: the same
  people's next flight out of the airport a flight lands at, leaving within a day. Day page (short row and opened
  card). SPEC "A connecting flight", beside "Each line is short until tapped".

## 2026-12-12 — Batch 187: Tokyo's WanderMints, each person their own

- Six Tokyo stories (3 "then", 3 "now"), each fact read on the two pages beside it: Tokyo Station's domes, Hachikō,
  Edo's million, the New Year tuna auction, Tokyo's Michelin stars, Skytree's 634 meters. Jan 7 and 8, the two Tokyo
  mornings, now each bring a story; before, the Tokyo pool was empty and those mornings had none. No other day changes
  (checked against production's people before and after). Test: backend/tests/eggs.test.ts, "in Tokyo (Jan 7 and 8)".
  SPEC §26.

## 2026-12-12 — Batch 186: search, fixed after a fresh walk as Larisa and a person from another family

- A day typed as a day ("dec 19", "12/19", "Sat, Dec 19") answers with that day, then its lines as they're lived.
  Numbers match whole ("14" no longer finds "514"). "deadline", "flight", "train", "hotel" find those lines.
- Another family's notes under a line are no longer searched (the other family's "seats" had shown Ken & Larisa's seats). A line
  found only by its notes shows that stretch. "Yours · Ken & Larisa" as the day screen says it. A shorter, whole hint;
  a 44-point ✕ and rows. Logic moved to lib/tripSearch.ts (tests: backend/tests/trip-search-phone.test.ts). SPEC §2.5.

## 2026-12-12 — Batch 185: reminders at a set time, and messages that start later

- Scout (December trip) puts a reminder on a to-do at a set time: add_todo's remindAt, and the new set_todo_reminder
  to set, change or take one off. The to-do form's "+ Add" has "Remind on their phone (optional)"; a to-do added in
  Wander changes it from a tap on its reminder, its note or "Add a note or a reminder". Read on the clock where the
  trip is that day; a time already past is refused in plain words.
- A person whose phone takes no notice gets the reminder as a card at that time, the first time they open Wander after
  then: "Reminder from Ken", Got it and Remind me; gone once the to-do is ticked off. Scout and the form say whose
  phone doesn't take notices.
- "Let everyone know" can wait for a start time (tell_everyone's from; schema: trip_alerts.show_from): nobody sees it
  before then, and its 3 days count from then.
- Why: Scout told Ken "Wander can't ring her phone or schedule one for a future day", though to-do reminders already
  rang phones. Ken: "I want the answers to be yes!" Japan's Scout prompt and tools are unchanged (hash tests).
  SPEC §7.7a and the to-dos section, "Setting a reminder".

## 2026-12-12 — Batch 184: search the trip

- A magnifying glass first in Home's header opens a search of the whole trip: every day's lines, deadlines still to
  come, Maybes and the notes this person may read. The answer comes as the words are typed: "Saturday, December 19 ·
  8:45 PM, Dinner at Upstairs", its address, "For Ken & Larisa", and "Open Sat, Dec 19 ›", which opens that day with the
  line ringed. Everything else that holds the words follows. Accents don't matter; it works with no signal and calls no
  model; nothing found offers "Ask Scout instead" with the words in Scout's box. Ken: "I just wanted to search for
  upstairs and I couldn't do it." New: components/TripSearch.tsx. Notes opens with words from "?q=", and its Find box
  reads each word, accents aside. SPEC §2.1, §2.5.

## 2026-12-12 — Batch 181: a new dinner from Larisa's sheet, with its address and photos (plan only)

- Her sheet's newest line for one evening in Ho Chi Minh City names a restaurant by name only. Checked against the
  Michelin Guide's own page (one star, open that evening at that hour), it is now a timed meal row in her words, with
  Michelin's address on its Maps link, eight checked photos, and one sentence in the day's summary saying what and
  where it is. No code changed: the plan file and its exam (sheet-rows-check S9d, S9d2) only. Production read-only
  look as Ken at 402, 393 and 440 points: all pass.

## 2026-12-12 — Batch 183: a ✕ on the WanderMint

- The WanderMint card has a ✕ in its top right corner (a 44-point target, named "Close"); one tap puts it away at once,
  recorded "closed". Ken: "The wandermints need a clear way to be dismissed immediately. The classic is an X." A tap
  elsewhere, a swipe down and the fade still work. On the stopped word, the ✕ puts the word away and leaves them
  stopped. The words keep clear of it. SPEC §26.

## 2026-12-12 — Batch 182: Siem Reap's WanderMints, each person their own

- Fifteen new Siem Reap WanderMints (13 → 28: 15 "then", 13 "now"), each fact on two pages opened Dec 12. Then:
  André Malraux's 1923 theft at Banteay Srei; Ta Prohm's founding stone (1186, 12,640 people); Zhou Daguan's 1296
  visit; the city near Angkor mapped by laser in 2012; the West Baray; Jacqueline Kennedy's 1967 visit; the gods and
  demons on Angkor Thom's causeways; the royal ballet (UNESCO, 2003). Now: Tripadvisor's top attraction in Asia
  (2025); Cuisine Wat Damnak on Asia's 50 Best (2015); Artisans Angkor; Phare, the circus; fish amok; nom banh chok;
  Kampong Phluk's stilt houses. On Dec 30, 31 and Jan 1 the nine people besides Ken read 27 different WanderMints
  (the 13 had repeated). Only those three days changed. SPEC §26 ("Pools", "Each person their own").

## 2026-12-11 — Batch 180: Hội An's WanderMints, each person their own

- Five new Hội An WanderMints (13 → 18: 10 "then", 8 "now"), each fact on two pages opened Dec 11: a Vietnamese
  princess who married a Japanese merchant in 1619 and was called Anio in Nagasaki; Kazimierz Kwiatkowski ("Kazik"),
  who from 1981 pressed to preserve the old town; Tân Kỳ House (1741, one family for seven generations); Hội An's
  tailors; Thanh Hà's terracotta park. On Dec 28 and 29 the nine people besides Ken now read 18 different
  WanderMints (five had repeated on Dec 29). Only Dec 29 changed. SPEC §26 ("Pools", "Each person their own").

## 2026-12-11 — Batch 179: banknotes add up

- Convert: each tap on a banknote adds one more of it to the amount (was: a tap replaced the amount with that note).
  Ken: "tapping on one of the bills multiple times should add additional such bills to the total". Each note in the
  amount wears a small dark count on its corner; ⌫ puts back the last note tapped (was: took a digit off); a key, ✕ or
  another country starts afresh. Cambodia's four-a-row notes start 4 pt nearer their stripe so the count clears
  "50,000" on a 375 pt phone. SPEC §Convert ("Its own number pad", "Banknotes"). Scout already converts any amount
  asked in words ("three 100,000 notes"), so no new Scout tool.

## 2026-12-11 — Batch 178: "average", not "usual"

- Weather, day by day: a day no forecast reaches reads "average" (was "usual"), across the sky and rain columns; the
  note under the lines and the screen reader's words say "average" too. Ken: "Yes on 'average' please". SPEC §6.9.

## 2026-12-11 — Batch 177: Home's lower half, one list

- Home, under the calendar: the weather, whole-trip, to-dos, Maybes, story, People and WanderMints rows are one white card,
  every row alike (icon, title, a line saying what it opens). Ken: "build built over time without a plan… I'd forgotten
  there were to do items". Three layouts tried; a fresh judge picked this one.
- The to-dos row says what is yours: "3 for you. First, Tue, Jan 5: …", or "Nothing for you right now". Counted by
  frontend lib/todoSummary, now shared with the to-dos screen (ActionsPanel), so the two never disagree.
- "Budget: nothing kept yet" is gone; the budget line shows once a payment is kept. Recent activity sits in the same card style.
- SPEC §2 (Home), §11 (to-dos), §9.9 (Home's budget line). Tests: backend/tests/todo-summary.test.ts.

## 2026-12-11 (Friday) — Batch 176: a to-do can remind you

- **A to-do's reminder on the lock screen**: Ken, on the flight home: "please add the following and confirm whether
  you can remind me at the right time." A to-do may carry a reminder time; at that time Wander sends one notice to the
  phones of the people it's for, titled with the to-do, and a tap opens the to-dos with the whole note. The to-do shows
  "Reminder on your phone Tue, Jan 5 at 7:00 PM Japan time". Scout's to-do list says when. Ken's three reminders for the flight home
  are his to-dos on December. SPEC §11.3.
- **A tapped notice opens its own screen when Wander is already open**: before, the 9 PM question and every other notice
  opened Scout instead of Notes. Scout's panel, if up, steps down so the screen the notice opens shows. SPEC §11.3.
- **The day's WanderMint waits while the to-dos are open**, as it waits for Scout: it had covered the to-do a tapped
  reminder opened. It shows when they close.

## 2026-12-11 (Friday) — Batch 175: the weather page redrawn for planning

- **Weather, day by day, at a glance**: Ken: "Planning tools are helped by a gestalt, not a long scrolling list." Three
  designs were drawn with the trip's real forecast; a fresh judge chose a line a day grouped by stay, each day's low to
  high drawn as a bar on one scale for the whole trip, coloured by the temperature, with freezing marked. Every rain
  chance shows. Days with the same monthly average are one line, marked "usual" and drawn pale. A tap opens the day's
  note under its line, with the way into the day. The whole December trip fits above the tab bar at 393 to 440 pt.
  A screen reader no longer hears the chance of rain twice. SPEC §6.9.

## 2026-12-11 (Friday) — Batch 174: the weather, day by day; the January trains booked

- **Weather, day by day**: Ken asked for one tap off Home that gives each day's high and low "to help someone plan",
  with a brief note of the day. A new row under Home's calendar opens a page with a row per day of your own trip from
  today: the town, the sky, the high and low, the chance of rain, and a note ("Fly to Ho Chi Minh City · 6:00 PM
  Michelin food tour, booked on Viator"). The numbers are the calendar square's own; past the forecast's reach, the
  month's average high and low with a \*. Each row opens its day. SPEC §6.9, §4 (Home's lines).
- **Average lows**: December and January lows for every town of the trip, from Backroads's print, the station tables and
  Open-Meteo's archive. SPEC §6.9.
- **The January trains are booked**: the plan now shows Larisa's bookings of Dec 11, from her sheet and her notes.
  Jan 2 is Kagayaki 525, Tokyo 8:33 AM to Nagano 9:56 AM (it was the 9:20); Jan 7 is Kagayaki 514, 7:05 PM, as
  before. Both say "Booked by Larisa on Dec 11", the car and seats, and that each person links their Suica or PASMO to
  the ticket. The "Book Kagayaki 514" reminder is gone. Plan only (no SPEC change).

## 2026-12-11 (Friday) — Batch 173: no photo shows half-arrived

- **Full-screen photos show whole or not at all**: Ken, on his Mac, saw a Marunouchi Hotel room photo as a thin strip
  over black. The server's copy was whole; the browser had drawn the part that had arrived. The day's gallery now shows
  the photo's small copy first and swaps in the sharp one once it has fully arrived and been decoded; a quiet spinner
  turns while neither has come. SPEC §3.4 ("A photo shows only once it has fully arrived").
- **Play the day waits for each photo**: its moment's words stay on the dark until the photo is whole, and a later
  photo of the place fades in over the one before only once it has arrived. SPEC §3.4.
- **A photo cut short is never kept**: the phone's saved copies of place and city photos refuse one whose bytes end
  early, which then fails as a load so the gallery's one more try fetches it whole; a copy kept broken before this is
  set aside and asked for again. Before, it showed broken for up to a day. Shown on old code and new in WebKit with a
  relay that holds or cuts the hotel's photos (trip-data/session-tools/december/slow-photo-look.mjs).

## 2026-12-11 (Friday) — Batch 172: four findings from Batch 171's walks

- **A check-out names the flight by where it goes**: "The flight to Ho Chi Minh City is at 10:00 AM, so check out before
  then." It used to quote the flight's whole code line as the sentence's subject. The day's list, its card and Home.
  SPEC §5 (check-out on the morning they leave).
- **Home in the evening leaves off other people's finished day lines**: from 6:00 PM, another party's untimed lines
  ("Bat Trang bike and ceramics tour — For Ken & Larisa") no longer sit on Home as if still ahead; their evening lines
  stay. SPEC §2.2.
- **A day the forecast can't reach yet says its average high**, the same number its calendar square shows with a *:
  "The average high in Siem Reap in December is 88°F. A forecast takes its place about two weeks before the day." SPEC §6.8.
- **A booking that has opened says when it opened**: "Opened Sun, Dec 6 · Book Kagayaki 514", not "Open now", which sat
  under Home's "Now" box. Home's to-do column says "Open". Home, To-dos, the day. SPEC (openings).
- Checked and left: Home already comes back where you left it after a calendar day; the walk that reported otherwise
  scrolled the page itself.

## 2026-12-10 (Thursday) — Batch 171: what the fresh re-check of Batch 169 found

- **The line you're on stays in view** (plan trips): for its first hour, or until its own end, or until your next timed
  line begins, it is not folded under "Earlier today", and Home says it as "Now". one traveler at 5:30 PM on Dec 23 read his
  5:00 PM food tour as over and Home showed nothing for his evening. A flight still folds when it leaves; a line the
  day's untimed lines follow (Dec 25's meeting) folds at its hour, as before. Home and the day. SPEC §2.2.
- **A calendar square is read aloud as the sky it draws**: "partly cloudy, 20% chance of rain", never "clear" under a
  cloud; "rain likely, 60% chance". SPEC §6.8.
- **An airport is named as an airport**: "Getting from Ho Chi Minh City airport to Hôtel des Arts Saigon". Home and the
  day. SPEC §2.4.
- **Hanoi's hotel numbers** are spaced the way they are said and are a tap to call: "+84 983 888 556", "+84 24 6270
  8888" (it had no "+" and could not be tapped). The night's card. SPEC §16.

## 2026-12-10 (Thursday) — Batch 170: each person their own WanderMint in Huế

- **Huế has 19 stories** (it had 13): three more "then" (the elephant and tiger arena of 1830, Minh Mạng's tomb seen
  from above, Thanh Toàn's tile-roofed bridge) and three more "now" (bún bò Huế named national heritage in 2025, the
  emperors' throne back in Thái Hòa Palace in June 2026, Kiến Trung Palace rebuilt and reopened in 2024), each fact
  read on two pages. On Dec 26 and 27 no two of the nine travelers other than Ken get the same story; before, five
  stories went to two people each. No other day's story changes (the whole table compared before and after, on
  production's people and places). SPEC §26.

## 2026-12-10 (Thursday) — Batch 169: what Batch 167's and 168's fresh walks found

- **A person's own first day** (a bug, before Dec 23): a line with no hour written first in the day, the aquarium on
  one traveler's Dec 23, now comes after the flight that brings them. It is no longer above his 9:10 AM flight, and no
  longer folded under "Earlier today" half an hour after landing; it folds once the 5:00 PM tour begins. Those who woke
  in the trip see the day as before. SPEC §2.4.
- **An arrival night with no flight in Wander**: on a family's first night (or the day before) Home no longer asks
  "Anything worth remembering from today?", and their check-in is not folded under "Earlier today" as done. SPEC §2.4,
  §7.
- **One sky**: a calendar square and its day's forecast line draw the same picture, decided once from the whole
  forecast; the day's line now draws the calendar's pictures. A screen reader hears the chance of rain when it changed
  the picture. SPEC §6.8.
- **The hotel's number on the first night**: the night's card says "Call the hotel: …" on the night of arrival too, and
  that night's check-in row no longer repeats it. SPEC §3.5.
- **The way from the airport** after a flight that lands the day it leaves (Ken's Dec 18 in Ho Chi Minh City, Dec 20 in
  Hanoi): the same line Larisa gets on Dec 15, on Home and the day. On the day it had also been hidden by a to-do whose
  words say "train". SPEC §5.
- **Scout**: a bold time keeps its AM or PM in one box, so it never parts at a line's end. SPEC §7.5.
- Plan only: the out-of-date "Was 11:05 pm that night…" is off one traveler's flight card.
- Looked at and left: the Nagano train's booking is seen only by the three whose train it is, under the day's lines.
  Jan 1 with no weather was the walk's clock: the forecast doesn't reach that far yet.
- Checked: batch-169-phone.test.ts (20, failing first on the old code); the backend suite (the 14 known failures; one
  stale check of Batch 168's calendar wording updated); a walk of the walk copy as the travelers by name at 393, 402
  and 440 (ALL PASS); the bold-time walk (failing on the old bubble, passing on the new); the Scout panel check.

## 2026-12-10 (Thursday) — Batch 168: an average high with a * in each calendar square the forecast doesn't reach

Ken: "Can you please add averages with an * next to the temperatures on the homepage calendar so they all have a
number, but there's an * next to the number that is a forecast only. and that * should go away as the accurate forecast
moves out while we're there… Most of the time, people will not even look at it, but if they want to know if it's real,
they can know" · "I have attached the backroads version of average temperatures… You should triangulate this on at
least one other credible source, and then add it."

- **Home's calendar: every square from today on has a number.** A day the forecast reaches shows the forecast as
  before, a drawn sky and the day's high. A day further off shows the average daily high of the town it names, for that
  month, with a *: "75°*". When the forecast reaches that day it takes the average's place and the * is gone. One line
  under the calendar, only when a * shows: "* The average high there for the month. A forecast takes its place about
  two weeks before the day." SPEC §6.8, §2.1.
- **The averages**, December / January, °F: Hanoi 71 / 66, Hoi An 75 / 76, Siem Reap 88 / 90 from Backroads's printed
  table (Da Nang's for Hoi An); Hué 75 / 74, Ho Chi Minh City 89 / 90, Tokyo 54 / 50, Shiga Kogen 28 / 22 from
  published station averages and Open-Meteo's archive for 1991 to 2020. Backroads's three sit within about 2°F of both
  other sources. Shiga Kogen has no official station: its number is the archive's at the trip's own point, 5,801 ft.
- Each person sees their own towns' averages. A square that names no town, a day gone by, and a flight day that starts
  at home have no number, as before. With no signal and no copy on the phone, every day ahead shows its average.
- The day's own screen is unchanged, and so is Scout: an average is drawn on the calendar only.
- Checked: a unit test of the table and the rule (12 pass); a walk of Home at 375, 393, 402 and 440 pt as Ken, Larisa
  and two travelers with other days, on four dates, with no signal, and on Japan (unchanged: no number).

## 2026-12-10 (Thursday) — Batch 167: a chosen bold word in Scout's answer shows

Ken, on his iPhone with Batch 166 live: "The text in red does not select: you hold, fell the haptic (so something is
registering), but the text does not select." The red text was a bold date.

- **The iPhone had chosen the bold date and drew nothing.** Seen on the simulated iPhone with Ken's own answer: once
  an answer's first words are scrolled out of view, the iPhone stops drawing a choice inside bold or italic words.
  His answer was long, so its top was out of view. Now each line of an answer is a block and each bold or italic word
  sits in a box of its own, with the punctuation touching it. In Scout's panel, every answer. SPEC §7.5.
- Checked in the simulator at the view that failed: a bold date shows chosen with its handles, the handles drag along
  the line and across two lines, and Copy gives "Vietnam time (Mon, Dec 14, 3:00 AM your time)" on one line. The same
  in a list, a table and a paragraph, and with the keyboard up. A phone number and a link inside bold stay tappable.
- The "scout-copy" report's "selBold" now also reads true when the choice holds a bold word.

The copy walk gains part H (3 checks). A real iPhone has not confirmed it yet.

## 2026-12-10 (Thursday) — Batch 166: a long press on Scout's words chooses the word

Ken (Dec 9): "I still can't select and copy from scouts response." Found on a simulated iPhone on this Mac, with Wander
running from its Home Screen. Two causes, and bold was neither.

- **With the keyboard up, an iPhone chooses nothing from a long press on words outside the typing box.** Scout opens
  with the keyboard up, so the first press on an answer always failed. Now, when the finger lifts from a long press,
  Wander puts the keyboard away and chooses the pressed word itself. A time or an amount is chosen whole: "6:00",
  "1,200". A tap on the chosen word brings the iPhone's own Copy, and the two handles drag. SPEC §7.5.
- **A chosen word stopped a press on the line above or below it.** The bold dates sat on those lines. Once a finger
  has rested a quarter second on other words, Wander lets the older choice go and the iPhone chooses the new word. A
  finger on the chosen words or on a handle leaves the choice alone, and so do a tap and a scroll. SPEC §7.5.
- The "scout-copy" report gains two facts: a word Wander chose (its length, never the word), and whether a press let
  an older choice go.

Checked in the simulator and in the copy walk's new part G (13 checks). A real iPhone has not confirmed it yet.

## 2026-12-10 (Thursday) — Batch 165: what the fresh walk found

A fresh agent walked Batches 161 to 164 as seven of the travelers on Dec 10. These are its findings in the app, and
three more that this batch's own walk met. A second fresh agent then walked this batch itself; its three are at the end.

- **A first flight that starts abroad no longer reads "You leave in 2 days".** One person's first line in the plan is a
  flight from Seoul, and at home Home counted down to it with Korea's time. Home now says "You land Wed, Dec 23" and
  "Your flight to Seoul Incheon isn't in Wander."; their first day says the same. In Seoul the flight is the day they
  leave, as before. SPEC §2.1, §2.4.
- **"Your flight home isn't in Wander."** on a person's last day, on Home and the day, when no flight of theirs is in
  the plan. SPEC §2.1, §2.4.
- **A meal at an hour she only suggests is no longer "booked for".** "Leisurely breakfast at Hôtel des Arts, 8:00 AM".
  A meal with a confirmation or from a bookings tab keeps "booked for". SPEC §2.2.
- **A WanderMint stays long enough to read once**: 3 seconds and 0.4 of a second a word, never under 8. A mint of no
  city has no empty picture box. SPEC §26.
- **Dec 20 reads "Ho Chi Minh City → Hanoi"** on Home's band and as the day's title, for the people who are in Ho Chi
  Minh City that morning. It had read "Hanoi". A person who lands in Hanoi that day reads "Hanoi". SPEC §22.7.
- **"Collect luggage at hotel"** and lines like it no longer make a Maps search for the bare word "hotel".
- **The evening tour on Dec 21 says "Then · in 10 hr"** on the day's screen. It had said "Next" under two lines with no
  hour that come before it. SPEC §2.4.
- **A check-out is not "Earlier today" at breakfast.** At 8:30 AM on Dec 20 the check-out was folded away with the 8:00
  breakfast. It folds once the day has moved on, or at its own hour, or at noon. SPEC §2.2.
- **"The whole trip" carries each day's lines** on a plan trip (Ken, Dec 10: yes): the first three and "and 5 more" on
  a phone, all of them on a laptop under "The plan for the day". SPEC §4.6.
- **A new person's first open during the trip is offered the tour.** "Scout asks" took the visit, so neither the tour's
  offer nor the day's WanderMint came. An answer to "Scout asks" now brings the tour's offer, and the mint follows.
  The same for "Not tonight" on the evening question. SPEC §17.1.
- **The evening question waits a night for a person whose first day is later than the trip's** (this batch's walk).
  Four people leave home on Dec 20 with no flight of theirs in Wander; the trip's evening is their morning, and Home
  asked "Anything worth remembering from today?" above "You leave today." The 9 PM notification follows the same rule.
  SPEC §7.5, §9.1.
- **No evening question on a night you fly** (the second agent's walk). On Dec 20 at 9:40 PM, half an hour after
  landing in Hanoi, Home led with "Anything worth remembering from today?". On a plan trip it is not asked on an
  evening a flight of yours takes off or lands at 5:00 PM or later. A night with no flight still asks. SPEC §7.5.
- **"Christmas shopping night" is not "Earlier today" at 7:15 PM** (the second agent's walk). A line with no hour that
  she names for the night or the evening belongs to the evening; it had been folded away at 6:00 PM with the lunch it
  follows. SPEC §2.2.
- **On your own last day, the night's list says whose it is** (the second agent's walk). A person home after Jan 1
  read the others' 10:05 PM flight under "Tonight" as their own night. It now first says "Your trip ends today. The
  night below is for the people still travelling." SPEC §2.4.
- **The plan only:** Scout's summaries write hours as the app does, "10:00 AM"; her own lines keep her form.
- **Ken's own samples are gone** from the plan before the trip (Ken, Dec 10: yes). The one row that stays is a flight
  home marked not confirmed.
- Chat parity: nothing here is something a person does in the UI, so Scout gains no tool.

## 2026-12-09 (Wednesday) — Batch 164: Larisa's final sheet, Dec 14 to 21 (the plan only, no app code)

Ken (Dec 9): "we are done with plans and are reflected in Larisa's spreadsheet. Please digest carefully and adjust
Wander for the new data without making any changes to the data." Her sheet was read, never written. The plan lives
outside this repo; production serves the same build as Batch 163.

- **Dec 16 to 21 carry her lines in her words and order**: a day in Hanoi, the three tours, the eight lines of the
  morning in Ho Chi Minh City before the flight back, and Dec 21's tour, walk and food tour. Wander's own samples for
  Dec 17 are gone now that the day is hers. The flight Dec 14's flight replaced is no longer named.
- **"Booked on Viator" is on the tour's line**, where it had sat under it, out of sight until the line was opened.
- **"Collect luggage at hotel" names the hotel.** Opened, the line gives the hotel they checked out of that morning and its
  street, and its Maps link goes there (it had searched for the word "hotel"). SPEC §22.1.
- **A fresh agent walked Batches 161 to 164 as seven of the travelers** (Dec 10), from a rubric written before it saw
  a screen: no page errors, no sideways scroll. Two of its findings were the plan's and are fixed, below.
- **The three sights of the Ho Chi Minh City morning each have a Maps link** (Dec 10). The palace, the museum and the
  post office lines keep her words; each row's link now goes to that sight. They had none.
- **A tour day says where its pick-up time is** (Dec 10). Her sheet says only that each tour is booked on Viator. Dec
  17 and 19 now read "The plan has no pick-up time or place for the tour. Look in the Viator booking."; Dec 18 says
  the same of the food tour's meeting place. SPEC §22.1.
- **Found and not yet fixed (code, next batch):** a person whose first flight in the plan starts abroad is told "You
  leave in 2 days" with that airport's time; a meal at an hour she only suggests reads "booked for"; a WanderMint
  card fades after 8 seconds whatever its length; a tour line ending "at hotel" with no place of its own still makes
  a Maps search of the bare word; Home's TODAY header names the night's city on a morning spent in another.

## 2026-12-09 (Wednesday) — Batch 163: each person their own WanderMint in Hanoi, and three fixes to the card

Part C's first batch (Ken, Dec 7: "I don't really want overlaps between people … mine can be copies … Think of it
like each person getting their own fortune cookie after the meal"), with the three card fixes the learning walk asked for.

- **Hanoi has 41 stories (it had 20).** 12 more "then" and 9 more "now", each fact read on two pages opened that day
  and both kept beside it; a fact only one page held was left out (backend/src/data/eggs.ts). SPEC §26.
- **From Dec 11 each person's mint is their own.** Everyone but Ken picks first and Ken picks last, from the stories
  the others reach last, so his may be copies and theirs are not. In Hanoi no two of the others get the same story on
  any day: 40 person-days, 40 stories, on production's people and places. Days before Dec 11 are unchanged for
  everyone. The other cities still share until their stories are written (services/eggs.ts `OWN_FROM`, `mayCopy`,
  `ownPick`; routes/eggs.ts; eggs.test.ts). SPEC §26.
- **A mint cut short comes back.** Leaving Wander inside the card's 8 seconds stops the clock; the card has 8 seconds
  again on the return, and a fresh open that day shows it again. It had been gone for the day, and could be recorded
  as faded while Wander was behind another app (lib/eggs.ts `dueNow`, EggCard). SPEC §26.
- **The card says where mints are kept**, on a person's first three: "Each one is kept in Settings, under My
  WanderMints." (lib/eggs.ts `keptLineDue`, EggCard). SPEC §26.
- **"Want these to stop?" can be undone.** The stopped word stays 6 seconds (it was 3.5) with "Undo" under it; Undo
  turns them on again and puts the day's mint back as it was (EggCard). SPEC §26.

## 2026-12-09 (Wednesday) — Batch 162: the tour on the first visit, each person's own trip, the reviewer out of sight

Items 3 to 5 of the plan Ken approved on Dec 8 ("Yes to full plan"), with what the walks as three new people
found on the way.

- **A new person is offered "Show me around" on the first visit.** It follows the setup cards: at once after "Not now"
  on Face ID, after "Not now" on the Home Screen card, or on the Home Screen app's first open. The day's WanderMint
  waits until the offer is answered once, stays away under the tour's steps, and waits 20 minutes at most. An offer
  Wander was closed on is back on the next opening, and on a day's first open the offer follows the mint, so a
  once-a-day reader meets it (both found by the fresh walk as a new person). Found in
  the walk and fixed: the mint was recorded as shown while the tour was still up (lib/visitAsks.ts, NEW
  lib/tourOffer.ts, WelcomeOnce, FaceIdSetup, AddToHomeScreen, EggCard; tour-offer-phone.test.ts and
  visit-asks-phone.test.ts). SPEC §17.1, §26.
- **Home, People and Budget name the reader's own trip.** Home's title and dates, People's line under its heading, and
  Budget's moneys and country chips are the reader's own countries and days; no Japan and no yen for someone who flies
  home before it. The trip menu's row says the same as Home's title; the story keeps the trip's name (lib/cityFor.ts
  `ownTrip`; city-for-phone.test.ts). SPEC §22.8.
- **People, for someone who doesn't plan the trip, says only what is theirs to know.** No "Has opened Wander · Face ID
  not set up yet" under every name: who plans the trip, who isn't in Wander yet, their own Face ID with the way to set
  it up. Ken and Larisa get a line naming anyone with no invite yet (PeoplePage). SPEC §14.3.
- **Two tour steps said more than their screens hold.** Today's step now says it opens the first day before the trip;
  the phrases' step no longer promises taxi phrases (ShowMeAround).
- **The sign-in screen says "The plan, on your phone" on a phone that keeps no trip yet.** A new person's first open of
  the Home Screen app read "Larisa's Japan Guide, on your phone" (LoginPage, lib/planTrip.ts). SPEC §22.8.
- **The reviewer account is shown to Ken and Larisa only.** Everyone else's People, History, Log and Home's Recent
  activity leave out the account, its lines and its reactions, and Scout is told of it only when a planner asks. Its
  actions pop no notice (routes/people.ts, routes/trips.ts, NEW services/logLines.ts, services/changeLog.ts,
  scoutContext.ts; reviewer-account.test.ts, log-lines.test.ts). SPEC §14.3. Scout's own words are not yet checked
  with a paid question.
- **A line about a paper that is its owner's alone** shows to its owner and whoever wrote it, and pops no notice.
  Home had shown "Ken added a ticket document for Larisa" to everyone. What a paper's line saved of the paper no
  longer leaves the server. SPEC §17.3.
- **Copying Scout's words, still not fixed:** the press record of commit b7e4314 (bold or plain, the kind of word,
  whether the press chose anything new) is walked and ships with this batch. SPEC §7.5.

## 2026-12-09 (Wednesday) — Batch 161: Ho Chi Minh City as booked, and each person's own day

Ken and Larisa booked Ho Chi Minh City (two nights, a flight each way), and Larisa's notebook and sheet now agree with
the booking. The plan holds it; the plan itself lives outside this repo. The code changes came from Ken's test of
Scout with the airline's confirmation, and from walking the new days as Ken, Larisa and two of the other eight.
A trip built from a plan; her Guide's trip (Japan) is unchanged.

- **Scout adds no flight, hotel or city to a plan trip, and changes no flight.** It had answered "Both flights are in"
  when they sat where no screen of that trip looks. Nothing is written now and Scout is told to say so; it can keep
  each person's ticket in their papers and offer to pass the booking to Ken. A ticket kept on a plan trip is its
  owner's alone unless they say to share it (routes/chat.ts `NOT_IN_THE_PLAN`; plan-s1.test.ts, 4 tests that failed on
  the old code). SPEC §7.9, §17.4. Scout's own words after a refusal are not yet checked with a paid question.
- **A day's summary and its "A → B" are each person's own.** The four who land in Hanoi on Dec 20 read Ken's and
  Larisa's flight summary and "Ho Chi Minh City → Hanoi" as their own day. A summary about some of the people reaches
  only them, and the arrow starts from the hotel the reader slept in (daySummaries `summaryIsFor`, routes/guide.ts,
  DayPage `leftToday`; day-summaries.test.ts, 3 tests). SPEC §22.1.
- **Copying Scout's words** (Ken: "I still can't select and copy from scouts response."). A measurement and two
  changes, not yet a fix. Copy tries the clipboard and then the older way; refused, the answer opens on the Select
  screen. A refused "Copy all" leaves every word chosen and says so. Links inside answers no longer leave the page at
  each redraw. Each Copy, Select and long press on an answer reports what the phone did, in numbers and fixed words
  (lib/copyWords, the "scout-copy" report in routes/phoneReports.ts). SPEC §7.5.
- Checks: the whole backend suite, with only the known failures (15: 12 that need a model key, chaos S33 and S39, the
  plan-s1 evening nudge); the Batch 161 walk at 393, 402 and 440 pt, every line passed; the copy walk 34 of 34; the
  phone-report check 11 of 11; Scout's panel check 14 of 14. Frontend type-check at its baseline of 90.

## 2026-12-08 (Tuesday) — Batch 160: what two new people misread while learning Wander

A fresh agent learned Wander as two new people, one adult and one 14-year-old, first at home on Dec 8 and then on a trip
morning, Dec 27 (trip-data/december-plan/learning-walk/LEARNING-REPORT.md). Tasks 3 to 10 and 13 to 16 were done at the
first try. These are the misreads that were mine to fix. A trip built from a plan; her Guide's trip (Japan) is unchanged.

- **A person's first day, the night**: when none of the places listed for that night is theirs, the section first says
  "The plan has no hotel for you that night. Your first is Hanoi Solis Hotel, from Mon, Dec 21." One person had read two
  other people's hotels on her first day and taken one for her own (DayPage). SPEC §2.4.
- **A person who joins under way**: their first day ends "Your flights aren't in Wander, so the day you leave home isn't
  here." "You join the trip" had read as the day to leave home (DayPage).
- **Face ID's card**: "Not now" holds for 12 hours and the card returns on a later visit, three offers in all. It had
  gone for good, and the Home Screen steps wait for Face ID, so the 14-year-old never saw them (FaceIdSetup, lib/faceIdOffer, faceid-offer-phone.test.ts). An
  earlier "Not now" stays final. Settings' Face ID line now changes the moment Face ID is set up there. SPEC §17.1.
- **The tour and Help**: the maroon button is promised "on a day with times" (a Backroads morning has none). Help's Quick
  Start names Convert and says how Wander gets on the Home Screen, and a new section says what a WanderMint is and
  where they are kept (ShowMeAround, helpSections). plan-words-phone.test.ts holds these words, and its phrases test
  now follows Batch 159's "How much?", which 159 had left failing.
- **My WanderMints** in Settings: "Every one so far on this trip" (the list holds every mint since they began, seen or
  not; it had said "Every one you've had").

## 2026-12-08 (Tuesday) — Batch 159: three things the second walk's new people met

A fresh agent walked Wander as three people from the other two families on the build with Batches 156 to 158
(trip-data/december-plan/second-walk/WALK-REPORT.md). Every line of its rubric passed but two it could not check and
two small ones. These three were mine to fix. A trip built from a plan; her Guide's trip (Japan) is unchanged.

- **People** (Settings or Home → "Who's on this trip"): someone who can't add people now reads, under the list, the
  people the plan names who have no account and no link yet: "Omar and Iris are on the trip too." A person from another
  family had opened the list and found their own family missing. A planner still sees those names as people to add, and no
  one else is offered that (backend/src/routes/people.ts `alsoOnTrip`; PeoplePage). SPEC §14.2.
- **Show me around**, Home's step: "Home opens on what matters now. Before the trip, that's your first day. Once you're
  traveling, it's today and where you sleep tonight. Below that is a calendar of the whole trip. Tap any day to see its
  plan." It had promised "where you sleep tonight, and any deadlines" over a Home showing a first day 12 days off
  (ShowMeAround `stepsFor`). SPEC §17.
- **How Wander works**, the phrases section: "like "Excuse me" and "How much?"". It had named "Check, please", which is
  on none of this trip's cards (lib/helpSections.ts). SPEC §17.
- **Settings**, "A WanderMint each day": the switch turns off the moment a mint's "Want these to stop?" is tapped while
  Settings is open. It had stayed on until the screen was opened again (the walker's second pass; lib/eggs.ts
  `setEggsOff` tells EggSettings). SPEC §26.
- Check: tests/night-b1-days.test.ts (a traveler gets the name as `alsoOnTrip` and never as `notInvited`; a planner the
  reverse; a trip with no list, neither), 70 of 70 with the People and invitation files. Type-checks: backend clean,
  frontend 90 as before. On the local walk copy, joined as a person from another family at 402 wide: all three read as above
  (second-walk/b159).

## 2026-12-08 (Tuesday) — Batch 158: the invitation is titled with the reader's own countries

Ken (Dec 8 2026): "Invitation: only countries the person visits on there own invitation." Batch 157 put a person's
countries on a line under the dates; the title above it still read "Vietnam, Cambodia and Japan" for people who fly
home before Japan. A trip built from a plan; her Guide's trip (Japan) is unchanged.

- The link's first page: "You're invited to / Vietnam and Cambodia". The line under the dates that repeated the countries
  is gone (JoinPage, `ownTrip`).
- The dates under that title are the person's own days alone, "December 20 – January 1, 2027". The page had shown the
  whole trip's "December 14 – January 8, 2027" with "Your days:" beneath, which under "Vietnam and Cambodia" took in the
  days in Japan (`ownDates`).
- A link that is already the person's: "This opens Vietnam and Cambodia (December 20 – January 1, 2027) on this phone."
- People → Show their invite / New phone? New link → Send as a message instead: "Hi Vera, here's your link to Vietnam
  and Cambodia in Wander. …". The sheet's heading, which the planner reads, keeps the trip's name (InviteSheet `ownTrip`;
  POST /api/people/:tripId/link and /add return `countries`).
- Someone on the whole trip reads all three countries and the trip's dates. A name the plan doesn't list keeps the
  trip's name, its dates and the count of cities.
- Check (local walk copy, the new build): batch158-walk, five invitations signed out at 440, 402, 393 and 375, then Ken
  on People sending two travelers' links and his own and each new link opened signed out: 32 of 32 and 10 of 10. Tests:
  invite-countries (the two routes, the title, the dates), people-links, people-add-trip-scoping pass.
SPEC: §22.8, §14.

## 2026-12-08 (Tuesday) — Batch 157: a person's own countries on the screens that still showed everyone's

A trip built from a plan. Someone who flies home from Cambodia was offered yen, Japanese phrases and a Tokyo list;
someone who never goes to Ho Chi Minh City had its list too. The rule for a person's city (Batch 155) now feeds every
screen that lists cities, countries or languages. Her Guide's trip (Japan) is unchanged but for Maybes' Back.

- Convert: the money of the reader's own countries (lib/cityFor.ts `ownCitiesOf`; ConvertCard).
- The phrase card: the languages of their own countries (PhraseCard `loadTripCountries`).
- Maybes: tabs for their own cities only; Home's line of news leaves out other cities (lib/maybesNews.ts). "‹ Back"
  above the title, on every trip: Maybes opens from Home and had no way back but the bar.
- Help: no Train sentence and no Tokyo question for someone who never reaches Japan (lib/helpSections.ts, `japan`).
  Home's words say what Home shows before the trip. The phrase card's button is called **Edit/Reorder**, its own name.
- The Log: rows about another family's ticked deadline are left out, and the count with them. All rows someone else's:
  "Nothing about your part of the trip yet."
  The reader's own rows read right after "You": production showed 'You is in on "A cooking class"' (the row is stored
  about a named person); now "You are in on …" (lib/changeWords.ts `yourRest`; found on the production look, shipped
  as a second deploy the same morning; test log-your-words).
- Budget: "Scout names who pays next from Fri, Dec 25, when you join the trip." for a reader who joins after the
  families first meet.
- The invitation's first page: their countries ("Vietnam and Cambodia") in place of "7 cities · 8 ideas saved so far".
  GET /api/auth/join/:token returns `countries` (services/cityFor.ts `personCountries`).
- Check (local walk copy, the new build): batch157-walk as three of the new people at 402, 393 and 440, as someone who
  goes everywhere, on Japan, and three invitations signed out: 72 of 74 on the first run (the two were the walk's own
  expectations of Japan, a trip that is over), then 40 of 40 on the rerun of the sections changed. Tests: city-for-phone,
  plan-words-phone, invite-countries, plan-s3-fix-phone, auth-invite pass; the whole backend suite fails only where it
  failed before. The day's screen is not touched.
SPEC: §22.8 (new), with §8, §10, §14, §17.1, §17.3, §23, §24.

## 2026-12-07 (Monday, late night) — Batch 156: a new person's first ten minutes

Found by walking Wander as four of December's new people, from the invitation on (trip-data/december-plan,
fable-review-2026-12-07.md, Part B).

- A person's first day (lib/planScreens.ts `myDays`): the list's day wins when it is earlier than their first line.
  Four people fly the day before their first line, a hotel check-in, and Home, Today and the calendar told them they
  leave on the check-in's day. `noFlight` says Wander holds no flight for the day they start; "Your flights aren't in
  Wander." follows it on Home's before-trip card and the day's first-day sentence. On the day itself the day keeps that
  sentence, and Home says under the day's heading "You leave today. Your flights aren't in Wander." (TripGlance,
  DayPage).
- The day screen, a plan trip: a day outside a person's own says "You aren't on the trip this day. Your first day is
  Sun, Dec 20." (or "Your last day is …"); their last day, when it is before the trip's, says "This is your last day of
  the trip."
- The whole trip on one page: each day's city is the person's own (Batch 155 had missed this page), and the hotels'
  heading reads "Where everyone sleeps" when the list holds another family's hotel.
- WanderMints: "Want these to stop?" answers on the card for 3.5 seconds, "Stopped. To get them back, turn on “A
  WanderMint each day” in Settings.", then the card leaves. My WanderMints says "WanderMints are off. To get one each
  day again, turn on “A WanderMint each day” in Settings." and names no next day (routes/eggs.ts `/mine` returns `off`).
  The card waits while the Face ID card or the welcome is up (`data-visit-ask`): it had covered "Set up Face ID".
- The welcome: "There's nothing to set up" is gone (a new person read it the visit after the Face ID card), and the
  count of steps is the tour's own (it said "Six" over a tour of seven).
- Show me around: "During the trip, a maroon button just above the bar…"; Budget's "Once a payment is in, the button
  shows the initials…"; "color".
- Japan: its welcome loses the same sentence and counts its own steps; nothing else changes there.
- Check (local walk copy, the new build): batch156-walk as three of the new people, Ken, and Japan, with a day when one
  of them leaves: every check passes (the mint, Face ID and welcome sections 17/17 on a rerun, after two of the walk's
  own checks were corrected); the old screens beside the new as one of the four: no fact lost; day-risk the same as
  Batch 155's (8/10); night-b1-phone and eggs tests pass; production read without a write: four people's first day moves
  from Dec 21 to Dec 20, the other six unchanged.
SPEC: §2.1 (your own days), §2.4 (Today's first-day sentence, days outside a person's own), §4.6 (the whole trip),
§17 (the welcome, Show me around, one ask per visit), §22.3, §26 (the stop, My WanderMints, what the card waits for).

## 2026-12-07 (Monday, night) — Batch 155: a person's own city on every screen; the calendar's dates; WanderMints least-shown first

- One rule for a person's city on a day (frontend lib/cityFor.ts; backend services/eggs.ts `cityFor`, read through
  services/cityFor.ts): an open night naming them, then a stay naming them (theirs over everyone's), their last day the
  night before, a day in the air the night before when it is theirs (they woke there; Jan 1 at Angkor Wat reads Siem
  Reap) and only otherwise their next night's city (arriving), else the day's city; outside their days, the day's city. Batch
  142 had made Ho Chi Minh City the city of Dec 19–21 for all ten; the eight who never go were told they did.
- Read by: the day's title, band colour and photo, forecast and "Play tomorrow" (DayPage); Home's before-trip headline,
  Today band and tomorrow's place (TripGlance); each calendar square's city, colour and weather (TripOverview); the
  map's stops, numbered over the person's own, each marker's "from" date and the day its tap opens being the person's
  own first day there (HomeTripMap: Hanoi from Dec 20 for the four who fly out that day, not the trip's Dec 14); the forecast's place when a person has no night of their
  own (dayWeather); December's packing weather and its towns (packingWeather, planPacking); the WanderMints' pools.
- The night card: the reader's own night first, then the others' (a plan trip; Japan keeps its order).
- Home's calendar, outside a person's days, names a city only when it is one of theirs (lib/cityFor `ownCityIds`, the
  same set the map's stops come from). Otherwise the square shows the date alone on the calendar's blank-cell colour,
  with no town, picture, edge colour or forecast, and it is spoken as the date. Tapping still opens the day. Dec 19
  no longer reads HCMC for the eight who never go, and the seven home after Jan 1 no longer see Shiga Kogen or Tokyo;
  someone who joins late still reads Hanoi on Dec 14–18. Japan's trip is unchanged.
- The calendar: Ho Chi Minh City reads "HCMC" there only, so the date number is whole (Dec 19–21 had lost it).
- WanderMints: from `NEW_PICK_FROM` (Dec 9) each person gets the mint shown to the fewest people so far; three are dated
  (Tầm Vị Dec 24, Hỏa Lò Dec 25, the Hải Vân Pass Dec 28); days before Dec 9 are unchanged. The walking street and the
  Dragon Bridge lose their hours ("on weekend nights"). An independent place check (`placeCheck`) in eggs.test and
  prod-eggs-check.
- Japan: unchanged (no list of people; every new reading returns the old answer there).
- The calendar square: the date never shrinks; a square too small for a whole line of the town (large text) shows no
  town rather than half of one (index.css .cal-square).
- Check (local walk copy): the whole server suite 2632 pass, 15 fail (the 3 known and the 12 that need the model key,
  not loaded); mints-walk 55/55; open-night-walk 127/127; today-before-trip 22/22; scout-panel 14/14 (Japan) and 17/17
  (December); day-risk identical on old and new (8/10); Dec 19–22 old beside new as Ken and as one of the four: no fact
  lost; the calendar as four people at 375/393/402/440 and large text 146/146; Home as each person 130/130; the map
  30/30; the phone's city and the server's agree on 260 of 260 person-days.
SPEC: §2.1 (calendar), §2.3 (map), §22.7 (new: a person's city), §26 (who gets which, the new pick).

## 2026-12-06 (Sunday, afternoon) — Shiga Kogen's 12 WanderMints

- backend/src/data/eggs.ts: Shiga Kogen's 12 (6 then, 6 now), each fact read on two pages: Jan 2 to Jan 6 have a mint
  for everyone there (15 person-days). The snow monkeys of Jigokudani (the first bath in 1963, Hell Valley, snowballs,
  the 2018 stress study), Hermann Maier's 1998 giant slalom, Shibu Pass, the biosphere reserve, the 18 ski areas, the
  summit bakery, Shibu Onsen's nine baths. No road, lift or bath hours.
- Siem Reap's "the largest city of the world" now reads "the largest city in the world".
- Check: eggs.test 29/29; mints-walk 55/55 (local); prod-eggs-check (read-only) ALL PASS, 15 Shiga Kogen person-days.
SPEC: §26 (the pools).

## 2026-12-06 (Sunday) — Siem Reap's 13 WanderMints

- backend/src/data/eggs.ts: Siem Reap's 13 (7 then, 6 now), each fact read on two pages: Dec 30, Dec 31 and Jan 1
  have a mint for all ten. Angkor Wat, the Bayon, Ta Prohm, the Tonlé Sap, Magawa and APOPO's landmine rats, the new
  airport. Nothing about the border tension or visas.
- Check: eggs.test 29/29; mints-walk 55/55 (local); prod-eggs-check (read-only) ALL PASS, 30 Siem Reap person-days.
SPEC: §26 (the pools).

## 2026-12-05 (Saturday, evening) — Hoi An's 13 WanderMints

- backend/src/data/eggs.ts: Hoi An's 13 (7 then, 6 now), each fact read on two pages: Dec 28 and 29 have a mint for
  all ten. The Hải Vân Pass (Top Gear, 2008) is among them; the Golden and Dragon bridges stay in the Vietnam pool.
- Check: eggs.test 29/29; prod-eggs-check (read-only) ALL PASS, 20 Hoi An person-days.
SPEC: §26 (the pools).

## 2026-12-05 (Saturday, afternoon) — WanderMints: the name, the mark, their own colour, My WanderMints; Hué's 13

Ken (Dec 5): "The name of these little trivia items are now "WanderMints."" · "on the lower right- hand corner of the
panel, put a smaller finer text of WanderMint with a registered trademark symbol to the right of it, which would be a
joke, not a legal statement" · "change the background of it so it pops without being garish … a light pastel that is
distinctly not used elsewhere in the product … contrast with the small text" · "a place for people to get back to all
of their WanderMints … in the settings … a button that says My WanderMints" · "keep only the more button next to each.
Even inline".
- The card (components/EggCard.tsx): periwinkle #e6e8fd, used nowhere else; words #262a52 (11:1), buttons and the mark
  #4a4f86 (6:1); "WanderMint®" small in its lower right corner, over no word at 375 to 440 pt.
- Settings: "My WanderMints ›" above the switch, now "A WanderMint each day". It opens /mints (pages/MyMintsPage.tsx;
  GET /eggs/trip/:id/mine; services/eggs.ts mintsThrough): each mint of theirs through today, newest first, the day
  then the words with "More?" inline; the next one's day below; never a later day's.
- Ken's Home line and page: "Everyone's WanderMints today"; each mint there has "More?" inline too.
- Hué's 13 (7 then, 6 now), each fact read on two pages: Dec 26 and 27 have a mint for all ten.
- The record: a first open goes in only on a day that has a mint, or when the phone couldn't ask. Opening Japan (no
  mints) had been queuing "opened" since Dec 5 morning; production's walk caught it. Nothing was written: the walk
  refuses every change.
- Check: december/mints-walk.mjs (55 checks, local walk copy); egg-walk.mjs 38/38.
SPEC: §26 (renamed "WanderMints"), "My WanderMints".

## 2026-12-05 (Saturday, midday) — "More?" on the day's story

Ken (Dec 5): "How about a third button under the Easter egg: "More?" (Which should go to a web page that is the best
continuing info on the subject)."
- The story card: a third choice, "More?", after "Want these to stop?" and "Later". It opens the better of the two
  pages that story's facts were checked on (data/eggs.ts `more`, `moreOf`), outside Wander, and closes the card.
  Never a page nobody has read. 16 of 60 stories open their second page (one person, one event, or the richer page).
- Recorded as "more"; Ken's "/stories" page says "opened More".
SPEC: §26 "More?".

## 2026-12-05 (Saturday, late morning) — Ken tries the stories early, with extra Hanoi ones

Ken (Dec 5): "please start Hanoi based Easter eggs for me now … not copies of what I will get but still fun, interesting."
- services/eggs.ts: a person with the lane "preview" gets the nine "hanoipre" stories, one a day from Dec 5 until their
  own first day; nobody else's stories change. Ken's lane set in production.
- His guideline, "keep them clear and simple": the Kong, Hạ Long and Hoàn Kiếm stories are plainer, same facts.
- Ho Chi Minh City's seven stories (4 then, 3 now): every night there, Dec 19–21, now has a card.
SPEC: §26 "Trying them early".

## 2026-12-05 (Saturday) — A short story on the day's first open; raw greens on the Vietnamese card

Ken (Dec 5): "an Easter egg pops up for a few seconds and is quick to dismiss when a person opens up the app for the
first time each day. It might even have a small button that says "want these to stop"? It is never self-referential".
- The card (components/EggCard.tsx, app-wide): one second after the day's first open, on any screen, a photo and one
  or two true sentences slide up above the bar; 8 seconds, held by a finger, closed by a tap elsewhere or a swipe
  down; "Later" (back once, 15 minutes on) and "Want these to stop?" (Settings brings them back). From Dec 7.
- 44 stories (backend/src/data/eggs.ts): Vietnam before you go and Hanoi, each fact read on two pages kept beside it.
  The four youngest mostly get "now" stories (`TripPerson.eggLane`, set in production), the rest "then".
- The record (table `EggEvent`) and Ken's "What the others see today ›" on Home (/stories): per person per day, opened,
  shown, held, closed, Later, stopped or failed with its reason, at the phone's own time.
- Home: the line under the trip's name is gone (Ken: "It's time to start looking at Wander as it will be used").
- Phrase card: "No raw greens, when ordering" and "If raw greens arrive" on everyone's Vietnamese tab (data only).
SPEC: §26 (new), §10 raw greens, §17.2 Settings.

## 2026-12-04 (Friday, night) — In Japan, Home's map opens on Japan

Ken (Dec 4): "it would be lovely for Japan to be highlighted on the homepage once we are actually in Japan".
- Home's map (HomeTripMap.tsx `hereCity`, lib/homeMapLayout.ts `openingPart`): the part holding today's city comes
  first, for a person whose own days include today; the button after a pinch reads "Japan". The seven home after Jan 1
  keep Vietnam and Cambodia. SPEC: Home's map, "The part of the trip it opens on".
- Error lines: the mid-sentence dash in "… — try again?" is now a full stop ("That didn't save. Try again?"), on every
  screen (rules/tone.md, the Poetry Pass).

## 2026-12-04 (Friday, evening) — Home's map opens on Vietnam and Cambodia; older words on Today

Ken (Dec 4, about 5:50 PM): "I'd rather the natural state I'd the map be more like this. The challenges our closing visit
to Japan is shrinking, Vietnam and Cambodia to the point they are not legible, and they are the point of the trip".
- Home's map (HomeTripMap.tsx, lib/homeMapLayout.ts `openingPart`): opens on the part of the trip with the most days
  (stops within 2,000 km of another are one part); Japan's line leaves the edge. The button after a pinch is named for
  that part ("Vietnam and Cambodia"); Japan 2026 keeps "Whole trip". Full screen shows every stop, with room for a name
  at its sides ("Siem Reap" was cut to "Reap"). The button's tap no longer settles on the zoomed view and keeps it.
- Today (DayPage.tsx, lib/guideDisplay.ts `checkinAfterRide`): a plan day's check-in after a later ride reads "On
  arrival" ("After landing" after a flight) with the room's hour under it; the opening reminder ("Book Kagayaki 514 · Open
  now") steps aside on the train's own day; after 6 PM with nothing timed left, untimed day lines read as past; a
  booking's "Send ›" is "Share ›" (Ken's rule on industry words, rules/tone.md).
- The plan reader (trip-data plan-lib): a bus, boat or car leg says so ("Bus · Prince Hotel East → Nagano Station").
SPEC: Home's map "The part of the trip it opens on"; deadlines' opening paragraph; the plan day's order; Share ›.

## 2026-12-04 (Friday, afternoon) — Today holds everything Next did; one Now button

Ken (Dec 3 2026): "I see there is still a today button and a next button on the nav bar. I still think those probably
can be intelligently combined, maybe with a today page that has a floating and always visible now button". Ken (Dec 4,
after a first version whose button opened the old Next screen): "today is supposed to completely include the
functionality of next… prove to yourself you've done it with a fresh agent with fresh eyes, with a clear rubric". The
first fresh look failed that version (a thinner copy of Today; "THEN"; tomorrow and the evening question only behind
the button; three first days for one traveler); this is the version that answered it.

- **The bar** (components/BottomNav.tsx): Next is gone; seven buttons (six on Japan).
- **The Now button** (new components/NowButton.tsx, hooks/useNowLine.ts): on today's page, a maroon capsule just above
  the bar saying the line Today lights ("Next · in 30 min · Cooking class ↓"); a tap brings that line up under the top
  bar, on Today. After 6 PM with nothing timed left: "Tonight and tomorrow", to those. Nothing to go to: no button.
  Inside the bar's own `<nav>`, above its row: the bar's box and placement code are unchanged. Hidden while typing,
  while Scout is up, during the tour.
- **Today** (pages/DayPage.tsx): gains Tomorrow (tomorrow's first line, evening or nothing left), Scout's evening
  question, "You leave in N days. This is your first day." for someone joining later, "Welcome home… The story of the
  trip ›" after a person's last day. The "Now · … ↓" line under the summary is gone (the button carries it).
- **The old Next address** (App.tsx): /now opens Today at the lit line (#now). lib/cameFrom.ts never names /now as a
  Back. The Next screen's code stays in DayPage but nothing opens it.
- **Today's day** (new lib/todayPath.ts, from BottomNav): a person's first day is their first flight's date when the plan
  has it, as on Home (another family's Today opened Dec 20 while Home said Dec 21).
- **Home** (components/TripGlance.tsx): "After that" where it said "Then".
- **Notices** (SavedCopyNotice, SyncIndicator) sit above the button while it shows.
- **Words**: Show me around loses its Next step and Today's step names the button; How Wander works describes it; the
  keyboard's numbers follow the bar (1 Home, 2 Today, 3 Notes, 4 Scout, 5 Budget; "g n" opens Today at what's next).
- SPEC §1.4 (the bar, the Now button), §2.4 (Next is part of Today), the lit-line paragraph, Show me around.

## 2026-12-04 (Friday, midday, at home) — Nights in a city with no hotel chosen yet

Ken and Larisa spend three nights of December in Ho Chi Minh City (Ken, Dec 4 2026: "2 19 (but Watch for changes!)";
her sheet's third column agrees). No hotel there is chosen, and two bookings in Hanoi still cover those nights.

- **A day's "Tonight" card** (frontend/src/pages/DayPage.tsx; lib/guideDisplay.ts, nightOf, moreThanOnePlace): those
  nights read "Ho Chi Minh City, hotel not chosen yet" with their names, beside the booking that still covers the night,
  under "The plan lists more than one place for tonight. It is still being worked out." ("that night" on any day but
  today; the sentence had a dash and always said "tonight"). No hotel is made up: no photo, no Maps link, no check-in.
- **Home's and the day's "Tonight" line** say the same to the people it is for. Everyone else's night is as it was.
- **Found on the first walk and fixed before shipping:** the sentence is said only to the people whose night it is
  (moreThanOnePlace takes the person); the whole-trip page's "Sleep:" line leads with "Ho Chi Minh City, hotel not
  chosen yet" (frontend/src/pages/WholeTripPage.tsx; it named only the Hanoi hotel); the small "Hanoi → Ho Chi Minh
  City" under the date sits on the day they travel, and "Ho Chi Minh City → Hanoi" on the day back (lib/guideDisplay.ts,
  openNightFrom; it sat on the day after the flight, where a Hanoi booking ends); Ken's sample lines for Dec 19 to 21,
  written for Hanoi, are gone (trip-data).
- **The day's title** names the city on such a night, never "On the way to"; an evening there counts as an evening
  with a bed (lib/guideDisplay.ts, sleepsSomewhere).
- **The forecast** (backend/src/services/dayWeather.ts) is for the city they sleep in; the morning after starts there.
- **Scout** (backend/src/services/guide/scoutContext.ts, services/planTrip.ts): told the city, the people and each
  night, never to name a hotel there for them, and that a booking covering the night is still in the plan as booked.
- **The phone keeps the nights** (frontend/src/lib/planTrip.ts) with what it already keeps about a plan trip, so the
  card reads the same with no signal. The status answer carries them (backend/src/routes/guide.ts, `openNights`).
- **The plan's reader** (trip-data, not in the repo): a stay with status "open" has a city, people and nights and no
  name; one line of a day can be for some of the people ("Travel back to Hanoi").
- Left as it is, said to Ken: packing weather counts those nights as Hanoi; the two Hanoi bookings keep their
  check-out and check-in lines until he decides what happens to them.
- Tests: backend/tests/open-night-phone.test.ts (new), plan-tool-rows.test.ts "(Batch 142)", scout-plan-trip.test.ts
  "H3" (26 cases failed on the old code).
- SPEC: §22.1, "A city with no hotel chosen yet" and "A line of a hand-written day can be for some of the people".

## 2026-12-04 (Friday morning, at home) — A day written by hand keeps the order it was written in

Larisa's sheet now gives some days as a short list with a time on some lines: "City exploration (coffee on train
street), 4p cooking class" · "1pm Tam Vi, Christmas Shopping Night".

- **A plan trip's day** (frontend/src/lib/guideDisplay.ts, sortPlanDay): a line with no time now follows the timed
  line written before it on the same day. Before, every line with no time opened the day, so "Christmas shopping
  night" sat above the 1:00 PM lunch. A line written before every timed line still opens the day. A tour's own lines
  have no time, so no Backroads day moves; a trip read from a sheet (Japan) is never put in this order.
- **The plan's reader** (trip-data, not in the repo): a line of such a day that opens with a clock time ("4p", "1pm",
  "6PM -") becomes a row at that time; words in brackets at the line's end go under it, word for word.
- Tests: backend/tests/night-b-phone.test.ts, "B/141" (six cases; two failed on the old order).
- SPEC: §22.1, the day's order.

## 2026-12-04 (Friday, after midnight, at home) — A screen opens at normal size after a pinch; Notes says what the notes are for; Budget says how to change the split

Ken (Dec 3 2026, late night): "Fix the pinch to zoom as you described" · "I don't want a lot of new words on the notes
page, but the promise of the notes page should be more obvious at the top. Eg, "At the end of the trip, export with or
without your photos, so you can use AI to tell a story to convert your notes into a story of the trip." Something like
that, and it needs to be supported and true." · "The top of the budget page should be true. and express what is
possible. Currently it says "Each cost is split per person among everyone on the trip that day." but the truth is,
every cost is split among the whole group, unless you tap "Not everyone?" and to change it."

- **Every screen** (components/NormalSize.tsx, new; App.tsx): when the page is enlarged by a pinch and the screen
  changes, the new screen opens at normal size, and a pinch works on it at once. Back counts as a screen change. A
  sheet over a screen (Phrases, Scout) leaves the size alone. Nothing is touched at normal size. In a simulated
  phone it holds at 402, 393, 440 and 375 pt: Home enlarged then a day from the bar or the calendar; a day enlarged
  then Back; Home left enlarged, a day, then Back; two screen changes a tenth of a second apart. The same checks
  fail on the old build (the day opens at 2×). Found on the way: Chrome takes up a changed size rule only when the
  page next lays out, which left a pinch dead after the first version; each change is now followed by a layout of the
  component's own sizeless mark. **Only an iPhone can confirm it**: Safari in a tab may ignore the held size.
- **Notes** (pages/NotesPage.tsx): the first words on the screen, above the writing box: "After the trip, export your
  notes, and an AI can write the story of your trip from them." Photos are not named, because Export mine is a text
  file of words today; the line gains them when the export does. Two lines at every iPhone width; Save note stays on
  the first screen.
- **Budget, a trip of families** (pages/FamilyBudget.tsx): the top line adds "If it was for fewer people, tap “Not
  everyone?” as you add it." The words "everyone on the trip that day" stay: a cost is split among the people
  abroad that day, so a later arrival owes nothing for an earlier dinner. Japan's Budget page is untouched.
- Checks: batch140-walk.mjs ALL PASSED at four widths; family-budget-check.mjs ALL PASS with the new line asked for
  whole; scout-panel-check.mjs 14 passed (it now signs in through the walk harness); type errors still 93.
- SPEC §9 (Notes), §24 (Budget for a Trip of Families), and "A screen opens at normal size" beside the bar's passage.

## 2026-12-03 (Thursday, late night, at home) — Home's calendar sits just above the Budget line

Ken (Dec 3 2026): "On the homepage, please move the calendar just above the line for budget. The logic of the map then
photo at top , and then today, and then the overview is compelling, but the overview is very important, so I hate to
see it buried."

- **Home** (pages/TripOverview.tsx): the calendar, its "with Backroads" line and "The whole trip on one page" now come
  straight after the Today card. The Budget line, "To-dos and deadlines", "Maybes" and, during a trip, "The story so
  far" follow them. On a 402 pt iPhone the calendar's first row starts 160 pt higher on December's Home and 177 pt
  higher on Japan's. Nothing else on Home changed, and every trip's Home has the same order.
- Checked on the walk copy (trip-data/session-tools/december/home-order-walk.mjs; 402, 393, 440; Ken and one of the
  eight on December, Ken on Japan): the order's checks fail on the old build and pass on the new; a day opens from its
  square and Back returns to Home; no sideways scroll; nothing moves after the first paint.
- SPEC §2.1.

## 2026-12-03 (Thursday night, at home) — A photo beside each place on Home; weather in the calendar; the Phrases sheet at the screen's width

Ken: "I expected more images, even if thumbnails. I thought your goal was a thumbnail photo by each location or
activity." · "Weather: a (your pick). And you are correct the icons needed more contrast." · "Phrases card: yes on your
recommendation".
- **Home, on a trip built from a plan**: today's rows, Next, a check-out and your first day's rows before the trip each
  carry their place's checked photo, 40 pt at the row's right. It is the photo the day's screen shows for that row. A
  hotel's deadline carries that hotel's photo. A flight, a shuttle or a train names no place and has none; a place
  whose photos the check turned down has none (lib/planRowPhotos.ts, new; components/TripGlance.tsx). SPEC §16.
- **The story's days on such a trip** show each of the day's places once with its photo, named in the plan's words.
  Until now those days had no photos, since a plan trip has no lines of her plan. Nothing is looked up from the story
  (pages/TripStoryPage.tsx). SPEC §9.8.
- **Home's calendar**: a square whose day a forecast reaches (today and the 14 days after it) carries a drawn sky and
  the day's high at its foot. It is the forecast that day's screen shows, read in one ask for the whole trip and kept
  as the phone's copy, so the square and the screen never differ. A past day, a day too far off and a flight day that
  starts at home have none. The date and town sit 8 pt higher on a trip the forecast can reach, decided by the dates,
  so nothing moves when the forecast arrives (lib/calendarWeather.ts and components/SkyIcon.tsx, new;
  pages/TripOverview.tsx; backend/src/routes/weather.ts, `GET /api/weather/trip/:tripId/days`). SPEC §2.1, §6.8 (new).
- **The Phrases sheet** is the screen's whole width on a phone. At 360 pt the bar's ends showed at its corners
  (components/PhraseCard.tsx). SPEC §10.
- **Send this day**: a hotel two families booked is named once; when only one booking is tentative the text says whose
  (components/SendOut.tsx, pages/DayPage.tsx). SPEC §3.6, §22.1.
- Words: "Copied. Paste it into a message." in the four places that copy, and the Tonight line reads ", check in any
  time from" (the dashes are gone).
- **After a fresh agent's check** (a rubric written first; it looked and changed nothing):
  - The story no longer says "Nothing detailed in the plan for this day yet." under a day that shows its places.
  - When Wander can't read a forecast, the calendar keeps the phone's copies, as each day's screen does. Before, an
    answer with no days blanked every square for half an hour (lib/calendarWeather.ts; shown failing on the old
    lines). SPEC §6.8.
  - A Home row whose photo is still being asked for keeps the photo's room, so its words don't re-wrap when the photo
    comes (lib/planRowPhotos.ts, components/TripGlance.tsx). SPEC §16.
  - The dashes are out of four messages people send: the invitation ("Hi …, here's your link"), the note to the
    plan's owner, the sent day's first line ("Monday, December 21: Hanoi") and "Couldn't open sharing here. Copy the
    words from the list instead."
  - Send this day: two tentative bookings with no names read "(some bookings tentative)"; names are given only when
    every tentative booking has them (components/SendOut.tsx). SPEC §22.1.

## 2026-12-03 (Thursday evening, at home) — The city's photo swipes where it sits; the full-screen map zooms like the small one

Ken: "City photo: should swipe whether small or full screen" and "Map should be interactive after it goes full
screen, so for example when I zoom in on Japan, those two cities should separate based on where they are."
- **A city's photo band** on Home, a day's top, the whole trip page, Maybes and the story's cover: a swipe goes
  through the places planned in that city, where the photo sits. The caption names the place in view and small dots
  say where in the list it is. A tap opens full screen on the photo in view; closing leaves the band on the photo
  last seen. A band nobody swipes asks for nothing; a swipe asks for the small photo in view and its neighbour
  (components/CityBandStrip.tsx, new; CityPhotoBand.tsx, pages/DayPage.tsx, pages/TripStoryPage.tsx).
- A swipe that starts on a button among the band's words (a day's large city name) moves one photo as the finger
  lifts and doesn't press the button. Up and down on the band still moves the page.
- A place the phone learns of after the band drew (a first open straight onto a day) joins the strip while it lies
  still on the city's photo (lib/placePhotos.ts says when its kept photos change). One learned of while a finger is
  on the strip, or while a photo is full screen, joins the next time the strip is back on the city's photo.
- A photo that fails to load after the strip has moved past it leaves without moving the photo in view.
- Found by a fresh agent reading Batches 135 to 137 before this went out: "Send this day" named a tentative stay
  with no mark. The sent text now says "(tentative)" after its name (pages/DayPage.tsx).
- **Home's map, full screen**: two fingers zoom the map alone, and its markers regroup while the zoom is going, so
  two cities drawn as one part as soon as there is room (components/HomeTripMap.tsx). Only an iPhone can confirm
  the pinch itself.
- Full screen photos tell their opener which photo they closed on (components/PlaceGallery.tsx, CityGallery.tsx).
SPEC: §2.3 "Full screen" (the map) and §16 "The city's photo swipes where it sits".

## 2026-12-03 (Thursday, at home) — The map and the city's photo open full screen, and six more pictures do something

Ken: "A tap on the map should let it go full screen with an appropriate icon on that screen to go back to normal
size", and of the city's photo: "one should be able to either swipe across it to see others, or tap on it to make it
go full screen again with a button to go back", then "find 4 to 6 other places".
- **Home's map**: a tap on the map, away from a marker, opens it the size of the screen with a "Done" button. It is
  the same map in a larger box, so Google is asked for nothing more. One finger moves it; Done, Back and Escape put it
  back at the size and view it had (components/HomeTripMap.tsx).
- **A city's photo** on Home, a day's top, the whole trip page, Maybes and the story: a tap opens it full screen and
  a swipe goes through the places planned in that city, each once, in trip order. Only photos the phone already holds
  are in it, so opening costs nothing (lib/cityGallery.ts, components/CityGallery.tsx, CityPhotoBand.tsx).
- **Home's photo beside what's next** opens that place's photos (components/TripGlance.tsx).
- **The story**: each stop's picture opens that day's photos at that stop (pages/TripStoryPage.tsx).
- **A receipt** in Budget opens in the pinch-zoom viewer her pictures use, on both Budget pages (pages/MoneyPage.tsx).
- **"About this place"** has the place's photo across its top; a tap opens the rest (components/PlaceAbout.tsx).
- The hotel's photo on the night's card was already there (Dec 2).
Also, from the night review's list:
- **Call the hotel**: on a plan trip the night's card gives the hotel's phone and a tap dials it (lib/guideDisplay.ts,
  `stayPhone`; pages/DayPage.tsx). The plan now holds an address and phone for five more stays, each read from the
  hotel's own page.
- **Home's Today card**: a tap on a deadline or an "Open now" line opens its own line on its day.
- Fixed, older than this batch: the story scrolled sideways when a note was one long link.
Check: tests/stay-phone.test.ts written first (5 failed on the old code, 5 pass). Whole suite: 2528 pass, 16 fail: the
15 known, and one place-about timing check that passes when its file runs alone (no backend code changed here). On
the local copy as Ken and as Larisa at 393, 402 and 440: every picture above opened, swiped and closed by Done, Back
and Escape with the page left as it was, nothing asked of Google on opening, no sideways scroll, no page error. The
map was walked on Google's real map at the same sizes on both trips, a shared marker's chooser included. Not seen
locally: a receipt on the December trip (the walk copy holds no payments; Japan's uses the same viewer). On a plan
trip Home's rows and the story's days have no place photos yet, so those two taps work on a sheet trip only.
SPEC: §2.2, §2.3, §9.8, §16, §24.6.

## 2026-12-03 (Thursday, at home) — A tentative stay says so beside the hotel's name

Ken, on a family's nights that Larisa's sheet names with no booking yet: put them "in the same hotel as us for those
days. please put tentative next to the name". The plan now holds that stay, marked tentative (a new `tentative`
column on a stay). A small amber "Tentative" tag follows the hotel's name on the night's card, the whole-trip page and
Home's "Tonight" line; the stay's check-in and check-out lines end "(tentative)". The name itself is never changed.
Scout is told the stay is tentative and to say so whenever it gives it.
Walking it as one of that family and as Ken found three faults of two families in one hotel, fixed here:
- the morning both leave read "Check out · X or X (the plan lists both)", with "no check-out time in the plan" twice.
  One hotel is one place (lib/guideDisplay.ts, leavingOn);
- one family's passed free-cancellation date showed under the other family's stay on the whole-trip page. A date and
  a confirmation now go only under the stay of the people they belong to (pages/WholeTripPage.tsx);
- the tentative stay's check-in and check-out lines gave the name unmarked.
A date the plan keeps that has passed now reads "That's passed. Nothing to do. It stays booked." with no long dash.
Check: tests/same-hotel-phone.test.ts written from the words seen (10 checks); with the nine other files that
read these helpers or the plan's text for Scout, 377 tests pass. Whole suite: 2514 pass, 15 fail, all known (12 need the AI key, which tests don't have). On the
local copy at 393, 402 and 440, as one of the family and as Ken: the night's card, check-in opened, the morning they
leave, the whole trip and Home on the evening of the first night; no sideways scroll, no page error. Scout's words
were read in the text it is given; no paid question was asked. SPEC: §22 (a tentative stay; two families in one hotel).

## 2026-12-03 (Thursday, at home) — A date the plan keeps before the trip opens on its own page

The plan now holds one Hanoi hotel's free cancellation, read from the booking picture in Larisa's notes: "Free
cancellation before" a date, with no time zone. Wander counts its last day as the day before, on the hotel's own
clock, and says so beside it. The charge that follows is said as a charge; the amount stays out, since the plan keeps
no prices. It ended before the trip's first day, the first date in a plan to do so. The whole-trip page says it under
the hotel and in "Dates to keep in mind", as passed; To-dos, Home and the days stay quiet about a passed date; Scout
is told it has passed.
Its row on the whole-trip page opened "This date isn't part of the trip." and nothing else. A day page for a date
outside the trip now lists the plan's dates to keep in mind that fall on it: what it is, whose it is, what it means
now, and the plan's own words (pages/DayPage.tsx). A date with nothing of the plan's on it, and every date of a
sheet trip, reads as before.
The find box's two sentences no longer hold a long dash (components/FindInGuide.tsx).
Check: the reader's check was written from her words first: 8 rows failed on the old reader, all pass now. On the
local copy the old build's tap showed the one sentence; on the new one (outside-date-walk.mjs) Ken at 402, Larisa at
393 and a traveler outside the booking at 440 each read the date's page and return with its own Back; Japan's dates
and find box were read too. SPEC: §18.2 (a date outside the trip).

## 2026-12-03 (Thursday, at home) — "About this place" says a place's own website in plain words

A hotel's piece opened with sentences from the hotel's own brochure, and another led with its check-out time. The
writer is now told, at the end of each request and again in its check, that a place's own website is a source for
facts, never for wording, and that its praise of itself stays out. A hotel's first line is about the stay itself,
never a check-in or check-out time (placeAbout.ts; Japan's instructions stay word for word, the hash test holds).
A piece is kept and read on any day, so Wander's own label on a stay's line ("Tonight's hotel:", "Check in ·",
"Check out ·") no longer reaches the writer: one piece had opened "Tonight's hotel is…".
Check: place-about.test.ts, failed on the old code for each change, 7 pass now with Claude stood in for. The Hue
hotel written again on production: the brochure sentences are gone. 17 of December's 22 places are written ahead
and read word for word; four sentences in them were corrected by hand against their own sources (two first lines,
Hoi An's ticket, the year of Hải Vân's fee). SPEC: Day view, "About this place".

## 2026-12-03 (Thursday, at home) — on 2.0, not deployed: what an "About this place" piece costs is on record

Nothing recorded what one piece used, so the cost of writing a trip's pieces ahead could not be stated. The writer
now counts each piece in the usage record: one ai.about with the tokens of its writing and its check, and its web
searches as ai.about.search, also when the writing fails after its first answer (placeAbout.ts, usage.ts). The
server's log prints the piece's usage in one line. Nothing a traveler sees changes. Check: place-about.test.ts,
failed on the old code (0 counted, 3 expected), 16 pass now with Claude stood in for. The first piece measured, a
hotel in Hue written again on production: 45,401 tokens in, 3,253 out, 2 searches, 44 seconds, $0.328 at list
prices. SPEC: the usage record's line under the photos.

Scout's four exam questions were asked after the fix below: the train's opening on both clocks with no last day
stated, the Hanoi hotel's free cancellation, the Tokyo hotel's two rooms each with its own last day, and the ten
people by family. All four read right.

## 2026-12-03 (Thursday, at home) — on 2.0, not deployed: Scout names no last day for a booking that has not opened

Asked "When can I book the Jan 7 train?" before its reservations open, Scout gave both clocks correctly and then
added "After that you can book any day through Thu, Jan 7, the day of the train itself." The plan gives no last day
and seats can sell out. Scout's line for a booking that is not open yet now ends as the open one already did: "the
plan gives no last day to do it, so never state one" (scoutContext.ts). Check: e1-deadline-clock B3, two failed on
the old words, 99 pass with Japan's unchanged-prompt test and the plan-trip tests. Scout's own answer is not re-read
yet (a paid question).

## 2026-12-03 (Thursday, at home) — Batch 131: today's "Next · …" line stays in view, Scout is named for what Scout does, a hotel's piece reads as a hotel's

**Today's "Next · …" line stays in view.** Ken (Dec 2): "maybe a floating next button on the today page that is
visible even if user scrolls? Consider Ux first. Don't just agree. Then recommend." The line under the day's summary
("Now · …" or "Next · in 50 min …") scrolled away with the summary. It now stays under the top bar while the day's
list scrolls; its arrow turns to ↑ when its row is above; a tap brings the row to just below it. At rest the day
looks as it did. Nothing is fixed at the bottom of the screen and nothing outside the day screen changed; the Next
button in the bar is as it was. Found on the way and fixed: as the Home Screen app the top bar is the status bar's
room taller, and a row a tap jumped to (from this line, or a tall row opened from Home) stopped behind the bar. It
now stops below the bar and the line. SPEC §3.4. frontend/src/pages/DayPage.tsx (NowJump, dayPin), index.css
(.day-stop). In a real browser on the local copy (a Japan tour day and a quiet day, a past day, a day ahead, a day
with nothing left, two December days; 402 and 393 wide and 402 as the Home Screen app): the build before fails
42 of 200 checks, this one passes all 222. The October day-screen risk checks give the same results on both builds
(8 pass, 10 fail on each: the ten are trains and October lines the local copy no longer holds, so a jump to a
train's row is not proven by them). Not seen on a real iPhone: the line shows only on a day of a trip under way.

**Scout is named for what Scout does.** Ken (Dec 3): "wander is the context and scout is the active entity"
(rules/tone.md). 23 lines on screen that had Wander reading, writing, finding, describing or working something out
now say Scout: a saved paper ("Scout couldn't read this one, so it's kept as it is."), a pasted picture ("described
by Scout"), "About this place" ("Written by Scout from…", "Scout couldn't write this just now."), Scout's sources
("Scout's note, not her words", "Worked out by Scout", "Scout couldn't point to the one cell for this."), the
families' Budget ("Scout names who pays next from…"), the trip's story, Find in the Guide's pictures, and the two
"add anything" boxes. Lines about what Wander holds, shows or can reach stay Wander's ("the copy Wander has", "as
Wander last read it"). Japan's own Budget screen is untouched. No behavior changed.

**A hotel's piece reads as a hotel's, and the writer is told the trip's own country.** The writer of "About this
place" was told "four friends on a trip in Japan" for every place, and headed a hotel's piece "What reviewers say" as
if it were a restaurant. A hotel or other place to stay is now its own kind: "Staying here", with Google's rating,
about what staying there is like. The writer is told the country from the place's own address; for a place in Japan
its instructions are word for word what they were (a test holds their fingerprint). Nothing about the travelers is
sent. A piece already kept keeps its heading until it is written again; no piece was written or rewritten for this
batch (each is a paid writing). SPEC §3.4. backend/src/services/placeAbout.ts; frontend PlaceAbout.tsx,
lib/placeAbout.ts. Tests: place-about.test.ts (7) and shared-job.test.ts (8), Google and Claude stood in for.

## 2026-12-02 (Wednesday, at home) — Batch 130: "About this place" waits for a piece that is still being written

Ken (Dec 2), on a hotel nobody had opened: "it failed. I think it said something like try again, but then the content
was there, so there's some snag in middle that eventually succeeded." Production's record: his phone let go of the
request after 46 seconds and the server finished the piece 20 seconds later. A first piece takes about a minute, longer
than a phone keeps one request alive once its screen locks or another app comes forward. Now the screen asks, is told
"still writing" within 20 seconds, and asks again until the piece is there; an ask the phone dropped is asked again.
The server writes a place once however many phones ask, and a failed writing is started again only by a person's own
"Try again". The waiting words and the screen are unchanged. Phones still on the earlier Wander are answered as before.
SPEC §3.4, "About this place". backend/src/services/sharedJob.ts (new), services/placeAbout.ts, routes/placePhotos.ts;
frontend/src/lib/placeAbout.ts, components/PlaceAbout.tsx. Tests: backend/tests/shared-job.test.ts (8) and two in
place-about.test.ts, with Google and Claude stood in for. In a real browser on the local copy, six cases (his own, a
failed writing, no signal, a phone that drops every ask, a piece already written, a writing that never ends): the
earlier build failed four, his among them; this one passes all six.

## 2026-12-02 (Wednesday, at home) — Batch 129: a reviewer account stays out of the way, and a photo on every row with a place

**A reviewer account.** Ken: "Please keep instinct out of the way, but do not hide its existence." A membership whose
role is "reviewer" stays on People, last, reading "Ken's AI reviewer". It is no longer on the invitation page's "… are
already here", in who "Tell everyone" goes to, in who has or hasn't tapped a message, on a shared paper's card, in a
maybe's "Seen by", or sent a notice. A note to it alone still reaches it. Scout is told what it is, in one sentence that
exists only on a trip with such an account. The invitation page's names are now in the order people joined (they had no
set order). SPEC §14.3. backend/src/services/reviewer.ts; routes/auth.ts, people.ts, maybes.ts; services/tripAlerts.ts,
abroad.ts, guide/scoutContext.ts; frontend PeoplePage.tsx. Tests: backend/tests/reviewer-account.test.ts (14; 11 failed
on the old code) and one in scout-plan-trip.test.ts.

**Photos in the day's rows.** Ken (Dec 2): "If I'm checking out a hotel, I want a small photo there so I can find out
what it looks like, so I know what I'm looking for… The same is true of any of the events in the itinerary." On the day
screen a check-in and a check-out row now carry the hotel's photo; rows of one place take its different photos; a
shuttle, flight or train row has none. The night's card loses its large photo and shows the hotel as the same small
square on a night with no check-in row for it. A row's photo opens the day's photos at that very photo, and dots under
the photo replace "4 of 11". SPEC §16. frontend DayPage.tsx (`StayTop`, `rowPhoto`), DayPlacePhotos.tsx,
PlaceGallery.tsx, lib/rowPhotos.ts.

## 2026-12-02 (Wednesday, at home) — Scout is no longer told the plan's list of people is missing when it is in Wander

On a trip built from a plan, the text Scout reads about the trip said "Wander does not hold the full list yet", beside
a rule that sends Scout to that very list (money_so_far's families). Once the plan's list of people is in Wander the
text now says the list is there, where it is, and that it can be longer than who has joined Wander. A plan with no list
yet reads as before, and Japan's trip is unchanged (its hash holds). Nothing on a screen changed. SPEC §24.10 ("Who is
on this trip?"). `planListHere` in backend/src/services/guide/scoutContext.ts; tests F2 in scout-plan-trip.test.ts and
"who is on this trip?" in scout-family-money.test.ts. Scout's own words were not asked for: that is a paid call.

## 2026-12-02 (Wednesday, at home) — A day's city photo no longer stays off when the browser refuses to decode it

On the day screen, the city's photo across the top (and the first-time arrival photo) was drawn only after the browser
decoded it ahead of time. A browser can refuse that for a picture it has in hand, and the band then stayed plain until
the day was opened again. Now a refusal waits for the picture's own load and draws it. A picture that is missing still
leaves the band plain. SPEC §3.1 (the city band). `pictureReady` in frontend/src/components/CityArrival.tsx.
Not yet on production: it rides with the next deploy.

## 2026-12-02 (Wednesday, at home) — Batch 127: a deadline on its own clock, and the moment a train can be booked

A hotel's free cancellation ends on the hotel's clock, and a train's seats go on sale on Japan's. Shown on the day's
clock they were wrong by hours. SPEC §11.4 (the plan-trip paragraphs). A trip built from a plan only: Japan 2026 has no
such rows and its Scout is sent exactly what it was (backend/tests/scout-japan-unchanged.test.ts, untouched).

- **A deadline's clock is its own row's** (`timeZone` on the row; with none, the trip's, as before): Scout's context
  (backend/src/services/guide/scoutContext.ts) and the phone (`deadlineTimeWords`, `deadlineOver`, `deadlineJustPassed`
  in frontend/src/lib/guideDisplay.ts). A row's own `time` is its deadline's time (`deadlineMinutes`), before any time
  in its words.
- **An opening** (new column `GuideItem.windowStartTime`, "HH:MM" on the row's clock; `isOpening`, `openingAt`): the
  moment a booking opens. Home ("Deadlines coming up", and the day's own list in the trip) and To-dos say "Opens Sun,
  Dec 6" with both clocks, "Opens today" on that date, "Open now" after. Never "Deadline", "Last day" or "Any day
  through". Scout is told NOT OPEN YET with the moment on both clocks, then OPEN NOW with no last day to state.
- **A tap on an opening opens the train's own line** on the train's day (`rowToOpen`; Home and To-dos).
- **The day's page** (frontend/src/pages/DayPage.tsx): a deadline has no time in the left column (its amber line says
  it once, with its clock); an opening shows only on today's page, while open and not done, and is not in the
  "Deadline:" strip at the top.
- **Mark it done** is on an opening for the people it is for, and Ken. A free cancellation asks nothing: "Nothing to do
  unless plans change."
- **From the fresh review, before it shipped** (the day's page, plan rows only): another family's deadline is left off
  a person's day (`deadlineNotMyParty`: it showed a hotel's free cancellation to a family not staying there); a quiet
  line for someone you travel with says when its day ends, on the day's clock, when it has no time
  (`quietDeadlineTime`: "Tue 10:00 PM Vietnam time"); the train's own line says "Not booked yet" until its opening is
  marked done (`notBookedYet`; closed, the line read as a booked train), and once they have opened it says so
  (`reservationsOpenNow`: Home said "Open now" while the line it led to still read "Reservations open Dec 7…").
- Tests: backend/tests/e1-deadline-clock.test.ts (10), backend/tests/e1-phone-deadlines.test.ts (53).

## 2026-12-02 (Wednesday, at home) — Batch 126b: Scout knows the phrase card's country lines

Ken (Dec 2): "standard procedure, the scout knows and can execute everything that Wander can do". SPEC §10, and the
tool list in §9. Server only: no screen changed. A trip built from a plan only; Japan 2026's Scout is sent exactly
what it was (backend/tests/scout-japan-unchanged.test.ts, its hashes untouched).

- **Scout is sent each tab's lines** (`phraseTabLines`, backend/src/services/phrasePrefs.ts; joined to the card's line
  in routes/chat.ts): the everyday phrases of each country and each country line with its English, headline, words
  and questions. The Vietnamese and Khmer everyday lines are now kept on the server too, held equal to the phone's by
  a test. Scout is never sent whose card has a line first.
- **The plan trip's prompt** (services/planTrip.ts) no longer carries Japan 2026's allergy. It says: the card has a tab
  for each country; give a line's words as the card has them and where it is (Phrases, the country's tab, "Show
  large"); the card names no person and neither does Scout; never call a dish safe (what it is normally made with,
  which of the card's foods that holds, that this kitchen can't be known, show the card and ask). Where the prompt said
  the card "opens from 日", a plan trip is told "opens from Phrases". Japan's food sentence is found by its first and
  last words (`FOOD_SENTENCE_START`, `FOOD_SENTENCE_END`), so it is written in Scout's prompt and nowhere else.
- **`arrange_my_phrases` reaches every tab**: an optional `country`. It saves the same keys and order as the phone's
  own move, remove and put back. With no country, a line on more than one tab comes back as a question for the person.
  For a line to show, what Scout is told back is the line's English title.
- **`add_phrase` on a plan trip**: asked for a title that holds every word of a country line's title, in any order, it
  adds nothing and tells Scout where the line is. A word counts by its first five letters ("Allergic to shellfish"
  and "Shellfish allergies" hold "Shellfish allergy"; "Peanut allergy" does not hold "Nut allergy"). A line about a reaction or getting help (a doctor, a pharmacy)
  is another line and is added. A person who asks for another way to say it still gets one. "Already on the card"
  names "Phrases, the Japanese tab".
- **Scout offers no line it cannot add.** Its first exam answer to "Add an allergy card for shellfish" offered a second
  wording "as another line" in Hanoi, which the Vietnamese tab cannot take. A line beside the tabs now says so.
- Tests: backend/tests/scout-card-step.test.ts (28: the prompt and tools, the lines Scout is sent, arranging across
  tabs with its chaos cases, the saved order against the phone's, the add that adds nothing); scout-plan-trip.test.ts
  follows the new Languages wording. Scout's exam: 15 questions written before it was asked, each asked once.

## 2026-12-02 (Wednesday, at home) — Batch 126a: the allergy line is a row like any other

Ken (Dec 2), of Batch 125's first row: "takes up too much vertical space, and it is distracting for it to be so
different from the rest of the phrases… It should be lower down on their list, but available, and only at the top of"
one person's list. SPEC §10.

- **In the Phrases list the line is a plain row**: its English title, its few words in the reader's language on one
  line (cut with "…" when the phone is narrow), and an underlined **Show large**. No box, no red, no pictures in the
  list (components/PhraseCard.tsx; `glanceLine` in lib/phraseOrder.ts joins the glance's lines into one). Words the
  large card writes all in capitals are written in the list as the rows around them are, one capital then small
  letters (`rowCase`); the large card keeps its capitals.
- **Where it is.** For everyone it is with the lines added on the trip, after the everyday phrases. `cardOrder` in
  lib/phraseOrder.ts is now a person's own order, then what they have not placed. A person who had already moved it
  keeps it where they put it.
- **First on one person's card.** `trip_phrases` has a new column, `first_for` (first names; empty for every line
  that existed). For a person named there, the server puts the line first in the order it sends them until they move
  it themselves (`withFirstFor`, services/phrasePrefs.ts). Reading saves nothing.
- **No phone is sent whose card it is first on**: `GET /api/phrases/trip/:id` leaves `first_for` out (routes/phrases.ts),
  so a name is never beside a health fact on another person's phone.
- **Show large is unchanged**: the same ruled card, sized to the screen, with its questions.
- Scout is not changed. Japan 2026's card has no such line and reads as it did.
- Tests: backend/tests/phrase-country-line.test.ts ("a line that is first for one person") and
  phrase-order-phone.test.ts (`glanceLine`, `rowCase`, the new `cardOrder`).

## 2026-12-02 (Wednesday, at home) — Batch 125: the allergy card

Ken (Dec 1): "We still need the way clear allergy alert." Then, of the allergy card Vietnam's Ministry of Health
prescribes: "make it look at least similar, so it is something they're used to seeing, but perhaps with more or better
complete content" and "It would have to be shown from a phone to an employee". SPEC §10.

- **A phrase line can belong to one country.** `trip_phrases` has two optional columns, `country` and `headline`. A
  line with a country shows on that country's tab of the phrase card (Phrases, in the bottom bar). A line with neither
  is Japanese, as every added line was, so Japan 2026's card reads and looks as it did (compared old build beside new,
  words and pictures).
- **A line with a headline is the first row on its tab**, for everyone, until a person moves it: its English title,
  its few words in the reader's language in red, and a **Show large** button. Each person can move it, or take it off
  their own card. `cardOrder` and `orderToSave` in frontend/src/lib/phraseOrder.ts; the server's `wholeOrder` in
  services/phrasePrefs.ts keeps what a person placed on another country's card when they arrange one.
- **Show large draws it as a card**: a ruled box, a title in the reader's language (Vietnam's is the Ministry card's
  own title), the foods' pictures on one line inside one red ring with one bar across, the few words in red, then the
  sentences. It carries no person's name, no hospital, no doctor's line. The card measures itself and scales its type
  so all of it is in view without scrolling on the phone it is on, and a food's name never breaks across two lines
  (components/PhraseCard.tsx; `glanceParts` and `wordPieces` in lib/phraseOrder.ts).
- **Its questions** are under "Ask them a question"; one shown large fills the screen. "Ask something else" writes
  Japanese, so it shows only on a Japanese line. Add still writes Japanese only.
- **An older build still open on a phone** is sent Japanese lines only: the new card asks
  `GET /api/phrases/trip/:id?every=1` (routes/phrases.ts).
- **Scout is not changed**: its prompt, its tools' reach and its PHRASE CARD context hold lines with no country, as
  examined. Reaching a country's line from Scout is a later step with its own exam.
- The card's words are data on the trip, written after the deploy. They are not in this repository.
- Tests: backend/tests/phrase-country-line.test.ts, backend/tests/phrase-order-phone.test.ts.

## 2026-12-01 (Tuesday, at home) — Batch 124: where the day is

Found by the Nov 29 night review and by opening December's days at set hours, old build against new. Dec 14 is lived at
home in California and in the air, though its town is Hanoi: the server's "today" had turned to Dec 15 at 9 AM California
time, Hanoi's weather showed, and money read dong. Dec 30 crosses from Hoi An to Siem Reap, and Phrases and Convert opened
on Cambodia from the first hour. SPEC §2.2, §6.2, §6.4, §7.7, §8, §9.1, §18.2, §22.1, §22.2, §23, §24.3, §24.5, §25.4.
Deadlines on a day's own clock are not in this batch.

- **A day can carry its own clock and country.** The days table has two optional columns, `time_zone` and `country`. A
  day is lived where it says, else in its city's place, else the trip's, else Japan's. A Guide trip's days carry neither,
  so Japan reads as it did. The server's `dayCountry`, `dayZone`, `tripToday` and the new `livedDay`
  (services/dayCountry.ts) and the phone's lib/dayZone.ts follow that one rule. The plan tool writes each plan day's zone
  and country; only Dec 14 differs from its city (California, United States).
- **Dec 14 stays Dec 14 until midnight in California.** "Today" is the first day whose own clock reads its own date, so
  the server (Scout's "today", notices) no longer moves to Dec 15 at 9 AM California time. Before the trip it is the
  date on the first day's clock, after it the date on the last day's.
- **A day lived away from its town has nothing of the town's.** No forecast on the day page, on Home or from the server.
  Map searches and the airport directions end in the day's own country. "On this date" names no country. Home's "Right
  now in" line names the day's country ("the United States"). A receipt is read with "2026-12-14 United States" and no
  money. A payment dated that day opens Budget's amount on dollars. No evening question and no evening notification that
  day.
- **The evening question and notification are at 9 PM where the day is lived.** They used the trip's clock, Vietnam's on
  December, so on a Japan day the question came two hours late by Japan's clock. `askFor` in
  components/EveningQuestion.tsx, `nudgeNow` in services/eveningNudge.ts (which now keeps each trip's days, so the
  database is still asked only in the evening's window), and Home's nightly offer use `livedDay`.
- **Dec 15's change of planes reads on the right clocks.** Seoul's 5:40 PM landing was compared with Vietnam's clock and
  stood as ahead for two more hours. It is past by its own clock. In the air to Hanoi, Home's way to the hotel is asked
  from Hanoi's airport (it said Seoul's), until four hours past the last landing. The day page and Next say "You land at
  Hanoi's airport at 9:45 PM Vietnam time today.", then "Your flight was due to land … that's the schedule.", until
  three hours past the last landing. A phone on the landing's own clock no longer adds "(… your time)". Home's "Should be
  in the air" ends 30 minutes past the scheduled landing. `finalArrival` and `phoneOnClock` in lib/guideDisplay.ts. The
  Dec 14 flight from California stays "the flight from home" (`homeOnJapanDate`).
- **A day that crosses a border opens on the country left, until 6 PM.** Dec 30, Hoi An to Siem Reap (A6). `crossingFrom`
  (lib/phraseCountries.ts) finds it from the towns' own dates: the town reached today, the town before it left today,
  and their countries differ. Home's band reads "Hoi An → Siem Reap" all day. Phrases (`openingCountry`) and Convert
  (`openingMoney`) open on the country left until 6 PM on the phone's clock, then on the country reached; the other is
  one tap away. Budget's amount hint and the entry sheet's first row follow it (`moneyOnDay`, lib/convertPad.ts). The
  server's ledger days carry `morning` on that day only (`morningCountry`, services/dayCountry.ts), so a Dec 30 payment
  written on Dec 31 opens on dong. The night in the air from Jan 1 to Jan 2 is no crossing.
- **The plan's ideas for a town are on that town's Maybes list.** Each reads "From Larisa's notes" ("From your notes" to
  her), as its source names it. An idea of the plan's is never under "Earlier", never "New", never "Today", has no "seen
  by", and is not in Home's "what's new" (`/maybes/recent` leaves rows with a `planKey` out). Remove works as for any
  maybe. Tell the group sends it as from its source. The plan tool writes each idea once, with a `planKey`
  ("plan:idea:<town>:<slug>"), in the plan's order, and never changes or removes one: a removal or a rewording by a
  person stands, a second run writes nothing, and an idea no longer in the plan is named in the run and left. An idea
  nobody has read against its source makes no row. What Scout is told about the trip carries no maybes, so that is
  unchanged; its place lookups can return these four as they return any maybe.
- **A hotel's phone dials from abroad.** The plan tool's `planPhone` writes a phone as "+" and digits when it is sure of
  the country (Vietnam, Japan, Cambodia): bare digits that begin with the country's code, a leading 0 that takes the
  code, and "(0)" after a code dropped when the number then checks. A "+" number stays as written. A number it is not
  sure of stays exactly as written, with no link. Before, a number with a leading 0 was dialed as Japan's and a bare
  number had no link. The phone's own linker (`withPhoneLinks`) is unchanged.
- **Scout's directions tool refuses a trip the asker is not on.** With a trip given, a person who is not a member of it,
  and a trip that is no trip, get "That trip isn't one of yours." (`case "directions"`, routes/chat.ts). Scout's words
  about a day's town are unchanged; only its "today" follows the day's clock.
- **"The plan was last updated" names the plan's last change.** A day's foot on December read "Nov 18" after a dozen
  later changes, and past seven days it added "Larisa's notes may have changed since." The plan tool set that date only
  on its first run. A run that changes the plan now sets it; a run with 0 changes, and a find, leave it.
- Test: backend/tests/day-own-place.test.ts (36 cases: the one rule, today at the Dec 14 hours, no forecast and no
  receipt money for a day lived away, the evening hour, the change of planes, the border day on the phone and the
  server); backend/tests/plan-tool-rows.test.ts (phones, 4; ideas, 9; the plan's date, 1, failed first); backend/tests/maybes.test.ts (the recent list,
  1); backend/tests/scout-plan-trip.test.ts (directions, 1). The cases for the border day, the ideas, the phones, the
  recent list and the directions were written before the build and failed on the old code (19 in all). The first 21 of
  the day-place cases failed 13 on the old code. Three Japan-era files (apple-guides, scout-directions, place-notes) now
  sign in as a member of their trip; their assertions are unchanged. The whole backend suite after the build: 2,376
  pass, and the three failures known before it (chaos S33 and S39, plan-s1's evening nudge).

## 2026-12-01 (Tuesday, at home) — Batch 123: a hotel's photos are checked once, not each time the other day is opened

Found reading what batch 122's walks cost. Server only; nothing on screen changes. SPEC §3.4 ("Her stops' photos").

- **A stay's two ends are one set of words.** A day asks for a hotel's photos as "Check in · X" on the day you arrive
  and "Check out · X" on the day you leave, both searched as "X". The kept answer held one of the two lines, so each
  opening of the other day read as changed words: Google's listing, the place check and the photo check ran again,
  and the photos got new addresses (production, Dec 1: one hotel at 19:47 and again at 20:02 UTC). The label is
  Wander's own and is no longer part of the words compared (`sameWords`, services/placePhotoChecks.ts, now also used
  by the lookup in services/placePhotos.ts). On a finished trip the photo check had the same repeat, once a day.
- **A "no" keeps for a week**, like every other answer. It was a day (Oct 17, so a corrected search reached one
  restaurant the next day); a corrected rule now reaches every answer at once. Asked daily, each "no" line of each
  day anyone opened cost a search and a place check for the same answer (a plan trip's day asks for its lines' photos
  when it opens).
- Test: backend/tests/place-photo-stay-ends.test.ts (8; 4 fail on the old code).

## 2026-12-01 (Tuesday, at home) — Batch 122: the day's photos and "Play the day" as one thing; Home's map as a header

Ken (Nov 30): "play the day is a lovely thing, but it seems weirdly isolated from a purely text heavy user interface.
integrate these two concepts so, for example, when I see a photo, I'm likely to be able to swipe the photo to go
through the photos that would have then become part of play the day, and there are 1-2 more photos on each page".
And the map "stays and sized as 'live header'". SPEC §2.3, §4.6, §8, §16, §22.2, §25.5.

- **A photo on the row** (the day screen). A closed row whose stop has a checked photo shows it at the row's right
  end, 56 pt square: a meal, a stop, a tour, or a line the plan names a place for. Never a check-in or check-out. A
  place shows once, on its first line. A row with no photo is as it was.
- **The day's photos as one strip.** A tap on a row's photo, or on an opened row's large photo, opens the day's photos
  full screen at that stop. Swiping past a place's last photo goes on to the next stop's; the count runs over the day
  ("4 of 11"); the words under the photo are always the stop of the photo in view.
- **▶ Play the day, from the photos.** A white button under those words closes the photos and opens Play on that
  stop; closing Play lands on the day. (A fresh reviewer read the first version, underlined words at the top of the
  screen, as a link out of a thumb's reach.)
- **The plan can name the place a line's photo is of.** Three lines of the December plan have one, each from the
  tour's own itinerary headings: Hué's Royal Citadel, Ta Prohm and Angkor Wat. The same check still decides whether
  Google's place is the one the line means. Scout is not given these names.
- **A city's photo over its days** (the whole trip, on the phone): each city's run of days starts with the city's
  photo, the run's dates and the city's name. **And over its maybes**: the chosen city's photo under the city tabs.
- **Home's map is a header**: 27% of the screen's height, never under 200 pt (it was 40%). It still pans, zooms and
  opens a day from a marker. A view kept at the old height is set aside and the map fitted afresh.
- **Scout: what the plan says is offered is not a promise to the person asking** (a plan trip only; Japan's prompt is
  unchanged by its own test). A fresh reader of the exam's answers found "an e-bike… is available to you that day"
  from a fact that says only where e-bikes are offered. Scout now gives what is offered in the plan's words. The
  fact was reworded to match.
- Checked before shipping: nine tests written before the build, each failing on the old build and passing on this
  one; pictures at 393, 402, 440 and 820 pt read by three fresh reviewers against a rubric written first. Photos that
  arrive late move the page 0.021 at most (the bar is 0.1). Known and left: a row with a photo is taller than one
  without; when a photo arrives on a first visit the row's words re-wrap once; the iPad's whole trip keeps its table,
  with no photos.

## 2026-12-01 (Tuesday, at home) — Batch 121: the three phrases Scout's exam left

Ken (Dec 1): "the reason for tests is to figure out problems and then fix them." Batch 120 left three phrases in,
one answer each. They are fixed here. A plan trip only: Japan's prompt, tools and context are unchanged, by their own
tests. No screen changes. SPEC §25.5.

- **Nothing after "your leaders will know".** Scout had ended an answer "your leaders will know at tonight's
  briefing"; the plan holds no briefing. When, where or how someone would tell you is not in the plan either, so the
  sentence ends on who would know.
- **Another person's room stays out.** Asked the way to the hotel, Scout had added another traveler's room. In an
  answer about a route, a time or a day, someone else's room or stay is left out unless they ask about that person
  or about everyone.
- **"Line" is gone from what Scout reads on a plan trip.** Scout had said "no line brings you back to the hotel".
  The heading over the days, the people sentence, the check-out caution and the airport note now say "the plan" and
  "something in the plan". After the change it said "nothing in the plan brings you back to the hotel".
- **An empty day has one order**: nothing is set, tonight's stay, then the town's ideas.
- Checked: each of the three questions asked three more times on the local copy, and four others the change could
  touch; none of the three phrases came back. Still seen once each: a small conclusion drawn from the plan's own
  words ("the climbing is the same either way").

## 2026-11-30 (Monday, at home) — Batch 120: Scout keeps to the plan's own words (its 25-question exam)

Ken (Nov 30): "When ready to test scout, devise a set of questions, pre define a good answer, ask them in authentic
clean fresh way, and evaluate… five each what, where, when, why, and how questions designed around actual real time
traveling human use case requirements." The 25 were asked on a local copy of the December plan trip, as its people, on
the trip's own days. Each change below is here because Scout said the opposite. A plan trip only: Japan's prompt, tools
and context are unchanged, by their own tests.

- **Where you sleep tonight is worked out by Wander.** Asked by someone the plan has no night for, Scout had named
  another family's hotel and its address. With each question it now gets the asker's own days and countries, and
  tonight's stay by the plan, or that the plan has none for them and the next night it has. It answers: "Wander doesn't
  have where you're sleeping tonight. The first night the plan has for you is…", with that night's date and hotel.
  On a person's last day, with no stay that night, it is told it is their last day. A stay is a person's when it is
  for everyone or names them by their whole first name.
- **Your own days and countries.** A person on the tour's eight days was told their days "run through Vietnam, Cambodia
  and Japan". Scout is now given the countries of the person's own days; in the exam it then said "Your own days are in
  two countries".
- **The plan's ideas and facts reach Scout.** The four ideas for the free days in Hanoi, and the plan's facts (visas,
  e-bikes in Vietnam only, the ski hotel's gondola), are given as ideas with nothing booked, and each with whose it is.
- **A day with nothing in it**: "Nothing's in the plan for today yet. Tonight you're at…", with the hotel, then the
  town's ideas. It had said the day "has no lines".
- **Only what the plan says.** Scout had placed a hotel "just by the station's Nihonbashi side" and said "the front desk
  will usually hold your bags". Where a place sits, and what leaders, a van or a desk will do, now come only from the
  plan; otherwise "Whether they'd let you in before 3:00 PM isn't in the plan; the front desk can tell you". Asked why
  the plan is as it is: "The plan doesn't say why", and what it holds.
- **Times carry AM or PM**, and a count of nights comes with its dates ("five nights, Dec 15–20").
- **Directions on a plan trip** search with the country of the plan's own town or hotel. A hotel in Siem Reap was
  searched as "…, Siem Reap, Japan".
- **"Home and Next"**: Scout named a tab "Now" that a plan trip doesn't have.

The exam's own bar (all 25 good) was not met: 23 of 25 on each question's last asking. Left as they are after three
rounds of re-asking, one answer each, none a wrong time, place or booking: the word "line" for something in the plan; a
"briefing" the plan doesn't hold; another person's room named, as theirs, unasked.

Where: Scout, on a trip built from a plan (services/planTrip.ts, guide/scoutContext.ts, routes/chat.ts). The plan's
ideas and facts arrive with the plan import. SPEC: Part II §25.5 (new).

## 2026-11-30 (Monday, at home) — Batch 119: the city's photo on Home's Today card, and one mark per row

Ken (Nov 30): "always optimize between the needed content but not being busy, crowded, overwhelming in UI. The home
page is a good place to build that visual vocabulary… Images help and inspire and bring joy to most people."
Additive: the rows' words are unchanged. Japan's Home reads as it did (its trip is over, so its Today card isn't shown).

- **Home, the Today card: the city's photo across the top.** A band 104 pt tall with the city's kept photo (the day
  screen's own), the card's heading and the city's name on it, and the photographer's line at the top right on a small dark
  tab, so it reads over a pale sky or a sunlit roof. A sight's name longer than 34 characters keeps its part before the
  first comma ("North Observation Deck"). Its height never changes: with no photo it is the city's pastel with dark words, and nothing below moves. Only for a city in the
  trip's countries.
- **"On the way to Hanoi".** On the day you fly out, before your first night in the trip, the band says where you are
  going. A person whose flights aren't in Wander sees the city's name on their first day: they are there.
- **Home, before the trip:** the same band on "The trip starts in 14 days", with the city of your own first day.
- **One mark per row.** In Today's list a row with no time wears its kind's mark (🧭 🍽 🛎 🧳 🚐 ✈️ •) where the time
  would be. The plane is now in colour here and on the day screen, as the others are. A day with no time anywhere has a narrow mark column, so its words start further left. Rows have the same
  space above and below (10 pt).
- **Someone else's row reads quieter.** In Today's list a row marked "For …" is in the lighter brown, so your own day
  stands out.
- **The tour's last line wears the compass.** A plan line that starts "Backroads" has 🧭 on Home, Next and the day
  screen (it wore "•").
- **Next:** the "Tomorrow ·" line sits under a hairline with space above it, clear of the Walk and Taxi buttons.

SPEC: Part II §2.2 (two new bullets at the top).

## 2026-11-30 (Monday, at home) — Batch 118: a day with no clock, notes on the day, and each person's own days

Found in the Nov 29 night review of the December plan trip. Part 1 and part 3 apply to a plan trip only; part 2 applies
to every trip. Japan reads as it did, except that its day pages show "Notes for this day" when a day has notes.

**Part 1. A day with no clock** (a guided-tour day whose lines have almost no times)
- **Next lists the day's lines in the order they are lived.** On a plan trip, when lines with no time come before the day's
  next line with a time, Next shows "TODAY, IN ORDER" and those lines, with no countdown, and "Backroads sets the times."
  under them on a tour day. The next line with a time follows in a quieter card ("Then · in 11 hr 25 min"). A list that is
  only a check-in or a check-out is not shown. The rows are the day page's short cards, so a place's checked photos come
  with them. Where: Next (pages/DayPage.tsx; lib/guideDisplay.ts, todayInOrder). SPEC §2.4.
- **Wander knows what is behind you without a clock.** A line with a time is behind you once its time has passed. Tonight's
  check-in is behind you from 6 PM, when every ride before it has ended and no flight of yours or line that says evening,
  night or late comes before it. On a day with no check-in and a stay tonight, from 6 PM every line before dinner is
  behind you. Everything up to the last of these counts. Lines for other people and a to-do's last day are never behind
  you. Dec 26 at 7 AM and at 1 PM nothing is behind you. At 6 PM only the Citadel walk and dinner remain. Where: Next,
  Home and the day page (lib/guideDisplay.ts, doneThrough). SPEC §2.4.
- **Home's Today card lists the rest of the day in that order.** One style of row, in lived order, with no "In the plan for
  today:" quotes. When no row has a time, the empty time column is left out. "and N more ›" still opens the day at the
  first line Home left out. The separate Next box is not drawn while Next has its list. Where: Home (components/
  TripGlance.tsx). SPEC §2.2.
- **The day page folds what is behind you into one row.** "Earlier today: <title> and N more ›" (two or fewer: the titles
  joined by semicolons) opens in place. On a tour day "Backroads sets the times." is the first quiet line of the list and
  goes when nothing without a time is left. A tour day's short cards no longer repeat "From Backroads' itinerary" (the
  opened card keeps it). A list with no time on any row leaves out the time column. Where: a day's list (pages/DayPage.tsx,
  ItemCard). SPEC §3.4.
- **A plan trip's day is sorted in the order it is lived.** Check-outs first. When the day's first line with a time is a
  meeting, that tour's lines with no time follow it. A check-in goes after the last flight, train or travel line of the
  same people that day when that ride is later than its time or the check-in has none. The evening starts at the first
  dinner or non-lunch meal with no time. A to-do with a last day and no time goes last. Where: lib/guideDisplay.ts,
  sortDay and planTailIndex. SPEC §22.1.
- **A line with no time that reads "… airport" counts as the plan for getting to the airport.** Wander's own "leave for
  the airport" estimate is then not shown. Where: Home and the day page (herAirportPlan). SPEC §2.4.
- **Tonight's card on Next waits for the evening.** "Tomorrow" shows from 6 PM or when nothing remains today, and a Tonight
  card with nothing inside it is not drawn. Where: Next (pages/DayPage.tsx). SPEC §2.4.
- **Walk and Taxi are offered only for a place in the city you are in today.** On a plan trip a day that is not today
  offers Maps only. Today, the lines after your last ride before your check-in, and the hotel, offer Maps only until the
  check-in is behind you. Where: components/GetThere.tsx (GetThereFar) and pages/DayPage.tsx (notThere). SPEC §22.2.

**Part 2. Notes on the day**
- **A day page shows "NOTES FOR THIS DAY" near the photos.** Each note is shown whole, in the order written, with "Shared
  with the trip" or "Just you". Someone else's shared note names its author. The section is absent when the day has no
  notes. It is on day pages only (never on Next), on every trip, and uses the phone's saved notes with no signal. A note
  the author tidied shows its tidied words. Where: a day page above "Photos from the day" (components/DayNotes.tsx).
  SPEC §3.5.

**Part 3. A person's own days** (a trip's list of people holds each person's first and last day)
- **One rule gives each person's days.** The membership's first and last day, each end on its own, else the person's row on
  the trip's list. The row is the one with their whole name, else the one row with their first name. Two rows with that
  first name and none with the whole name: no row, nothing guessed. A date that is not YYYY-MM-DD counts as not set.
  Nothing is copied at joining; the days are read each time. No schema change. Where: backend/src/services/abroad.ts
  (resolveDays, ownDays). SPEC §22.3.
- **Home's before-trip card counts to the person's own first day.** For someone with no flight or check-in of their own, it
  reads "You join the trip in N days" or "You join the trip tomorrow", shows the lines that name them or everyone on that
  day, and adds "Your flights aren't in Wander." Someone with their own flight still reads "You leave in N days". Next says
  the same, then "Here's your first day. Your flights aren't in Wander." Where: Home and Next (components/TripGlance.tsx,
  pages/DayPage.tsx; lib/planScreens.ts, myDays and startWords). SPEC §2.1.
- **"Welcome home" comes after the person's own last day.** Home has no "Tonight" on that day and no "Tomorrow" past it. Next
  after it reads "Welcome home. Here's your last day." and shows that day. The day page's arrows and every other day stay
  open to everyone. Where: Home and Next. SPEC §2.2.
- **The evening nudge and the evening question follow the person's days.** No notice or question outside them, and none on
  their own last evening. Where: backend/src/services/eveningNudge.ts, backend/src/services/abroad.ts (pushAllowed) and
  components/EveningQuestion.tsx. SPEC §9.1, §22.3.
- **Samples end on the person's own first day.** Where: backend/src/services/samples.ts. SPEC §22.4.
- **The calendar shows which days are yours.** When a person's days differ from the trip's, squares before and after them
  are paler (still one tap) and the line "The paler days are before you join and after you leave." sits under the grid.
  Where: Home's calendar (pages/TripOverview.tsx, CalendarGrid). SPEC §2.1.
- **The invitation page says the person's days.** Under the trip's dates, "Your days: <dates>" when the list names the
  invited person and their days differ from the trip's. Where: the join page (pages/JoinPage.tsx; backend/src/routes/
  auth.ts, GET /join/:token). SPEC §14.2.
- **People offers the names on the trip's list that nobody has been added for.** A planner's add form shows "On this trip's
  list, not added yet:" with a button for each name. A tap puts the name in the box and sends nothing. Where: People
  (pages/PeoplePage.tsx; backend/src/routes/people.ts). SPEC §14.2.
- The server tells the phone the person's days: GET /guide/status/:tripId adds `mine` (null on Japan).
- Tests added: backend/tests/night-b-phone.test.ts, backend/tests/night-b1-days.test.ts and backend/tests/night-b1-phone.test.ts.

**Part 4. Found walking a person's own days** (Nov 30, before the deploy)
- **Home shows one "Scout asks" card in the evening, never two.** The evening question takes the visit's one ask as Home
  first draws, so the offer to ask each night waits for another visit. Since Oct 17 both could show together. Where:
  Home (components/EveningQuestion.tsx). SPEC §2.1, §9.1.
- **The offer to ask each night keeps to the person's own days and the trip's clock.** It showed to someone five days
  before they joined and after they were home, and it read the date on Tokyo's clock on a trip in Vietnam. A phone
  that has no copy of the trip yet offers on a later opening, as the evening question does. Where: Home
  (pages/TripOverview.tsx). SPEC §9.1.
- **"Haven't left home yet" is said only of people who haven't.** A landing counts as a party's arrival only when no
  hotel of theirs starts before it. On Dec 20 Home told someone joining on the 25th that three people five days into the
  trip "haven't left home yet — they're due to land at Tokyo Haneda", their Jan 2 flight on from Cambodia. And a party
  that lands and flies on, with no landing line for the second flight, stays "landed at … and are on their way to …"
  until their hotel's day. Where: Home's "Right now" line (components/TripGlance.tsx, othersArriving). SPEC §18.3.
- **"Welcome home" counts the trip's first city when the trip stays there.** The first day's city was always dropped as
  the city left from, so December read "3 places, from Hué to Siem Reap" without Hanoi. It is dropped only when no hotel
  of the trip is in it (Japan's San Francisco). Where: Home after the trip (components/TripGlance.tsx). SPEC §2.2.
- **The bar's Today keeps to the person's own days.** Before their first day it opens that day, and after their last day
  it opens that one. It had opened the organisers' day in Japan for a person home since Jan 1. Where: the bottom bar
  (components/BottomNav.tsx). SPEC §18.2.

## 2026-11-29 (Sunday, at home) — Batch 117: whose it is and what's true on a plan trip; the tour follows the bar; request limits count each person

Found in the Nov 29 night review of the December plan trip (a plan trip is a trip written from a plan file, as
December's is; Japan comes from Larisa's Guide). Each change below is gated on a plan trip unless it says otherwise,
and Japan reads as it did.
- **A stay marked "Everyone" in the plan is shown as Everyone's.** Home's "Tonight" and a day's sleeping section take the
  plan's own word for who sleeps where, for Ken and for a person from another family alike. On Japan the old narrowing
  to who is on the trip that night stays. Where: Home, Tonight; a day's "The night of …" (lib/guideDisplay.ts, nightOf).
  SPEC §22.1.
- **No "Larisa's words" on a plan trip.** A plan has no guide owner, so a line in the first person ("our", "we",
  "your") is printed as written, with no label saying whose voice it is. Japan keeps its labels. Where: day screens
  (lib/guideDisplay.ts, speaksAsHer). SPEC §22.1.
- **Sunset is said on the day's own clock.** Hué on Dec 26 reads about 5:24 PM; it was worked out on Japan's clock and
  read 7:24 PM. Play the day's cover says AM or PM as the time is (it always said PM). Tokyo's sunset is the same as
  before. The cover's range ends on a clock time when the day's last moment is a check-in "from 3:00 PM" (Jan 2 read
  "5:40 AM to from 3:00 PM"); this one applies to every trip. Where: Play the day's cover and the sunset moment (pages/DayPage.tsx, components/PlayTheDay.tsx). SPEC §3.7.
- **Someone else's flight row always says whose clock.** On a plan trip, a flight of another person on a different clock
  shows the same hours on that clock with its zone words ("10:05 PM Thailand time") when the two places are on the same
  offset from UTC. With another offset it shows the time converted to the day's clock, with a weekday and the day's zone
  words ("Tue 2:45 AM Vietnam time"). The time column is wider on such a row. Japan's rows are unchanged. Where: a day,
  the rows for someone else's lines (pages/DayPage.tsx, ItemCard). SPEC §22.2.
- **City matching ignores accents and works for short names.** "Flight to Hué" now counts as the line that gets you to
  Hué (a three-letter name and the é had made it miss). Where: the day's order and Next, wherever a line is matched to a
  city (lib/guideDisplay.ts, getsYouTo). SPEC §22.2.
- **Maybes, on a plan trip.** The empty line ("No maybes for Hanoi yet.") no longer shows when the city has a real maybe,
  now or earlier. A maybe said with no day gets the "Today" badge only when today is a day of the trip; before the trip
  it read as if the maybe were happening today. Where: Maybes (pages/IdeasPage.tsx). SPEC §8.
- **Notes, on a plan trip.** A note opened from a day has a "‹ Back" to that day at the left of the title (it opens
  from "+ Add a note for this day"). The place after saving keeps that day's city, as long as the note's day is that
  day; it read "The whole trip". The question about trip stories no longer lands under the first note a person saves in
  a visit: it waits for a visit that began with a note already saved. The Back and the story question apply on Japan
  too. Where: Notes (pages/NotesPage.tsx). SPEC §9.1, §9.5.
- **To-dos and deadlines has one header on a plan trip.** The line under the title that repeated it is gone. Japan still
  says "Deadlines and to-dos from Larisa". Where: To-dos and deadlines (components/ActionsPanel.tsx). SPEC §11.
- **Budget's example for Scout follows the day's money.** "Or tell Scout: “We paid 400,000 dong for lunch.”" says
  dong on a day in Vietnam (and before the trip), "$20" in Cambodia, "4,000 yen" in Japan. Where: Budget with nothing
  kept (pages/FamilyBudget.tsx). SPEC §24.3.
- **The bar's Budget initials take only the newest answer.** Two asks on the way can no longer land in the wrong order,
  which had left the badge on "DE" while Budget said Ken & Larisa. Applies to every trip. Where: the bottom bar
  (components/BottomNav.tsx). SPEC §24.8.
- **Whole trip lists a plan trip's flights and trains.** "Flights and trains" (Japan: "Flights and booked trains") now
  holds the plan's flights and its trains, which arrive as travel lines titled "Flight …" and as train lines.
  Where: Whole trip (pages/WholeTripPage.tsx). SPEC §4.6, §22.1.
- **"Scout asks" sits below Today's card on Home.** The offer to ask each night used to be above it and filled the
  top half of Home. It now follows the Today card and the Maybes line, just above the budget line. Applies to every
  trip, as before only during the trip and not on its last day. Where: Home (pages/TripOverview.tsx). SPEC §9.1.
- **Show me around follows the bar.** The tour's order is Home, Today, Next, Notes, Scout, Budget, then Convert and
  Phrases when those buttons are on the bar: six steps, eight with both. Convert has a step of its own (a price in
  dollars, the banknotes drawn in their colours). On a plan trip Next says "The buttons under it open Google Maps"
  (Train is offered in Japan only), Budget says families and that the button shows the initials of the family whose turn it
  is, and Phrases says the language of the country you're in. Japan keeps its words for those three; its order now
  matches the bar (Scout before Budget). Starting the tour puts Scout away completely, the panel and the slim bar, so
  nothing of Scout shows under the dim or after it. Where: Settings and How Wander works, "Show me around"
  (components/ShowMeAround.tsx, components/ChatBubble.tsx, components/ConvertCard.tsx). SPEC §17.1.
- **Request limits count each signed-in person.** Ten people on one hotel Wi-Fi share an address, and counting by
  address turned away the sixth. Everything under the API now counts 1,000 a minute for each signed-in person (a phone
  with no token, or a bad one, counts by its address). Scout's chat counts 20 a minute for each person and still
  answers "Give Scout a moment to catch up". Pictures (place, trip and city photos) have a count of their own, 6,000 a
  minute per address, and never spend the address's. Sign-in and joining by invite share 30 POSTs a minute per address
  (it was 10); opening an invite page has its own 60 a minute per address. A refusal answers in JSON with "That was a
  lot at once. Try again in a minute." Where: the server (backend/src/lib/rateLimits.ts, backend/src/index.ts). SPEC
  Part I §5 (Security posture).
- Tests added: backend/tests/rate-limits.test.ts and backend/tests/night-a-phone.test.ts.
- Not in this batch: a check-in's place after the last arrival that day, and "Rooms are ready" only after an arrival
  before 6 PM (moved to Deploy B, with the day's order).

## 2026-11-25 (Wednesday, at home) — Batch 116: the bar floats on glass

Ken (Nov 25 2026): "Ok. Build it to the standard for apple. do your best to specifically mitigate the risk."
The bar's items, their order and what each does are unchanged. What changed is how the bar is drawn.
- **The bottom bar is a glass capsule**, as iOS's own tab bar is: rounded at both ends, 6 pt in from the screen's
  sides (4 on a phone under 390 pt wide) and lifted off the bottom edge (20 pt on an iPhone, 6 on an iPad, 4 in a
  browser tab). It is 62 pt tall on an iPhone and iPad (52 in a browser tab) and its items are 54 pt tall (they were
  50). The page shows around it and softly through it; it was a white strip the screen's full width with a line above
  it. On an iPad the capsule is the bar's old width, centred, with the page showing either side. Every screen still
  ends clear of it. Where: the bottom bar on every screen (components/BottomNav.tsx, components/barSlot.ts,
  index.css's .wander-bar). SPEC §1.4.
- **Only the capsule takes a touch.** A tap on the page beside or just above the capsule reaches the page (the old
  strip swallowed it).
- **Reduce Transparency** (iOS's setting), or a browser that can't blur: the capsule is solid paper.
- **Scout's slim bar** still sits on the bar. While it shows, the strip behind the capsule is the slim bar's own paper,
  so the two read as one sheet.
- **"Show me around" lights each item in its own shape**, the same rounded slot the selected tab's pill fills. It was
  a box 4 pt bigger with a tighter corner, which stuck out past the capsule's round end at the first and last item.
  Where: Settings and How Wander works, "Show me around" (components/ShowMeAround.tsx). SPEC: "Show me around".
- **The risk, and what was done about it.** On Oct 9 a change to this bar's box broke Scout's panel on the iPhone. This
  time the box is unchanged to the point: same place, same height, same placement in the Home Screen app, on a 375,
  393, 402 and 440 pt phone and an iPad, measured on the old build and compared on the new one, along with Scout's
  panel, its slim bar and the Oct 9 keyboard simulations. Only what is painted inside the box changed, and Scout's code
  was not touched.

## 2026-11-25 (Wednesday, at home) — Batch 115: Convert's look; the bar in Ken's order with Scout standing out; yen and riel notes in their colours

Ken (Nov 25 2026): "1. convert is working. it still seems an amateurish look and feel. So now that it is working,
review best practices for look and feel 2. Last 3 buttons on right in menu should be budget >> convert >> phrases (so
from left, home, today, next, notes, Scout, budget, convert, phrases). Is there an apple UI standard to make this menu
more attractive? It's ok now, but as an example, I like scount being integrated in the menu, but it should pop out
more. 3. recheck monetary note colors: japan and cambodia use different colors also."
Nothing Convert or Budget does has changed: the same taps give the same sums. What changed is how they look.
- **The bar's order is Home, Today, Next, Notes, Scout, Budget, Convert, Phrases.** Convert moved from the left end to
  between Budget and Phrases. Every item is the same width and height with the same label size (Convert and Phrases
  were narrower with smaller words). The icons are one drawn family: Convert is a banknote's outline with the day's
  money sign in it, Phrases its letter in a small outlined tile. The screen you're on has a soft pill behind its item,
  a filled icon and a heavier, darker label (the two used to differ only by two browns). Scout is a white speech
  bubble on a dark capsule, the one filled item in the bar. Japan's finished trip has the same bar without Convert.
  Where: the bottom bar on every screen (components/BottomNav.tsx, the new components/barSlot.ts,
  components/ConvertCard.tsx, components/PhraseCard.tsx). SPEC §1.4, §10, §23.
- **Convert is a sheet the screen's full width**, rising from the bottom over the bar, with a grabber, a round ✕ and
  the page dimmed behind it (it was a 360 pt card with a chevron). The countries are one switch across the top. The
  two amounts share one white card with a line between them, each with its flag; the row typed in is white with the
  caret, the other a shade darker; the swap button sits on the line between the flags. "tap to type dollars" is no
  longer on screen (a screen reader still says it). The rate sits right under the amounts. The keys are soft, with no
  outlines, and are the last thing on the sheet, so they stay in one place whichever country is chosen. Note buttons
  are soft tiles with a stripe in the note's ink, three across (four for Cambodia's seven); the doubled bright
  borders are gone. Where: Convert on the bar (components/ConvertCard.tsx, components/MoneyPad.tsx). SPEC §23.
- **Yen and riel notes wear their own colours.** Yen from the Bank of Japan's own pictures: 1,000 blue, 5,000 purple,
  10,000 brown. Riel from the National Bank of Cambodia's own pictures of the notes in circulation: 500 pink-red,
  1,000 blue, 5,000 lilac with green, 10,000 teal, 20,000 plum. The 2,000 and the 50,000 are in use in two issues of
  different colours (the 50,000's newer one was issued in September 2026), so each of those buttons is the two notes
  side by side: one colour on each half, each with its own stripe at its edge (blended into one fill, a fresh review
  read both as beige). Each picture was opened and looked at before its colour went in. Where: Convert, Banknotes
  (lib/convertPad.ts, NOTE_TINT). SPEC §23.
- **Budget's entry sheet on a families' trip is the same sheet**: the screen's full width, from under the status bar
  to the bottom. Cancel, the sheet's name and Save are one row at its top that stays put, so Save is always in view
  (it sat at the foot, under the fold); what Save found wrong shows right under that row. "Photo of the receipt" is a
  button the sheet's width with a drawn camera. The countries' switch, the two rows and the keys are Convert's. The
  rate and Done share one line above the keys. Underlined links in the sheet ("Not everyone?", "Change", "Remove",
  "See the receipt") are plain dark words. Done no longer scrolls Save into view: Save never leaves it. Where:
  Budget, + Add entry or a tap on an entry (pages/FamilyBudget.tsx). SPEC §24.5, §24.6.
- **Two colours in Budget that were hard to read.** A family whose colour is orange had its name in that orange on
  white at 3.2 to 1, in the sheet's "Who paid" and in the list; both now use a darker ink of the same colour (4.8).
  The money pop-up's underlined Done is plain, as the sheet's.
- **From the fresh review of this batch.** On the smallest phone (375×667) Convert's last row of keys was cut by
  2 pt in Vietnam and Cambodia; all four rows are whole. On an iPad, Budget's entry sheet hung from the bottom, so it
  dropped 224 pt when the keys folded and Save moved under the finger; it now hangs from the top and Save stays put.
  Where: Convert (components/ConvertCard.tsx); Budget, + Add entry (pages/FamilyBudget.tsx). SPEC §23, §24.5.
- Not built, waiting on Ken: Apple's floating glass bar (a change of feel on every screen). Left as they are: the
  list's own underlined "Log", "Receipt" and "Put it back".

## 2026-11-24 (Tuesday, at home) — Batch 114: Convert shows both directions; Budget types on Convert's pad; "Save"

Ken (Nov 24 2026): "Conversion should easily go both directions and make sure it is still the most innovative design
for doing conversion and expenses should use the same input panel to breed familiarity. People seem to find the phrase
"keep it" weird, so just change it to save"
Ken (Nov 24 2026, later): "Please don't make the better money interface worse to look like the other one. Find the best
practices, including the ease of switching currencies and adding three zeros, color where appropriate to match the
currency of the country, etc." Convert keeps everything it had: its country chips, the 000 key, the banknotes, the split.
- **A dong note's button in Convert wears the note's own colour**, as the State Bank of Vietnam describes each note
  (10,000 greenish yellow, 20,000 dark blue, 50,000 red, 100,000 dark green, 200,000 brownish red, 500,000 blue with
  purple). Riel and yen buttons stay plain: no source read gives one colour per note. The fill is as deep as its two
  lines of dark text allow, the border the note's colour at full strength and two lines thick (fresh reviewers read
  the first, paler 50,000 as pink, twice, and the 200,000 as peach). A held note darkens and dips; a coloured one barely showed the press.
  Where: Convert, the Banknotes row (components/ConvertCard.tsx; lib/convertPad.ts, NOTE_TINT). SPEC §23.
- **Convert says which way it is typing.** The row being typed in has a blinking caret after its amount (without
  blinking on a phone set to reduce motion). The other row says "tap to type dollars" (or dong, riel, yen). A round swap button sits
  in its own 44 pt rail at the rows' right, centred on the gap, named "Type in dollars" (or dong, riel, yen) for a
  screen reader. With nothing typed, a tap on the other row makes it the row typed in, and the row not typed in reads
  "$0.00" when it is the dollars row. The bar's money sign is drawn in the app's own typeface; in the iPhone's serif
  face the ₫ was small and faint. Where: Convert on the bottom bar (components/ConvertCard.tsx, the new
  components/MoneyPad.tsx, lib/convertPad.ts). SPEC §23.
- **Budget's entry sheet on a families' trip types the amount on Convert's own rows and keys**, one shared component,
  never the iPhone's keyboard. The amount box, the money switch and its "Amount in dong" words are gone, and so is the
  "125.000" reading (dong has no point key on the pad). The money paid is the row the amount was typed in: "Paid in
  <money>", and once an amount is typed, "About, in <money>" on the other row. A chip for each country (Vietnam, Cambodia, Japan)
  always shows above the rows, as in Convert, so another country's money is one tap away. The keys are up on a new entry and folded on a kept one or after a receipt gives its total; Done, or a
  tap into "What for", folds them, and the pressed row then says "tap to change". Changing the day with nothing typed
  moves the first row to that day's money. The rate sits under the keys. Where: Budget, + Add entry or a tap on an
  entry (pages/FamilyBudget.tsx). SPEC §24.5, §24.11.
- **"Save" on every button that saves**: both Budgets' entry sheets ("Save", "Save — not shared", "Saving…") and a
  paper's photo editor. The lines after say the same: "✓ Saved: …", "✓ Already saved: …", "✓ Saved after all: …",
  "Tap Save again when you have signal. It won't be saved twice.", "typing it again won't save it twice.", a paper's
  "Saved “title” under …" and "… saved one like it on that day.", and "No signal right now. Save it again when
  there's signal…". A receipt added to an entry says "Saving the receipt…" and "Receipt saved with it". "Keep it" stays as the answer to "Remove this?", and "Keep it just for me", "Keep the photo as it
  is" and "Nothing kept yet" are unchanged. Where: Budget (pages/MoneyPage.tsx, pages/FamilyBudget.tsx,
  lib/expenses.ts), Notes' papers (components/PaperEdit.tsx, components/Papers.tsx, lib/papers.ts). SPEC §9.6, §9.9,
  §24.5.
- **An amount opened again is typed over, never added to.** In Budget's sheet, 90,000 typed, a tap into "What for",
  then "tap to change" and 120,000 read 90,000,120,000 ₫ (found by the fresh review before any deploy). Once the keys
  have folded, the first digit starts a new amount, as on a kept entry. ⌫ as the first key on an amount standing in
  its own row takes back one digit (a kept entry, a banknote in Convert, the keys opened again); on the other row,
  where the amount is only the converted one, ⌫ still empties it. Where: Budget's entry sheet and Convert
  (lib/convertPad.ts, padFold and padKey). SPEC §23, §24.5.
- **Done brings Save into view.** On a long sheet (a kept entry with its people listed) Save sat below the sheet's
  edge after Done and took a scroll to find. Where: Budget's entry sheet (pages/FamilyBudget.tsx, doneTyping).
  SPEC §24.5.
- **The bar's Phrases letter follows the trip on Home.** A phone that last showed Japan, opened after December was
  chosen on another device, opens on December; Japan chosen from the trip menu then left Japan's bar on December's
  "V", and its card in Vietnamese, until Wander was opened again. On a slow connection the letter also stayed on the
  old trip for over a second after Convert and the pay-next badge had changed; it now changes with them, from the
  countries the phone already remembers for that trip. Left as it is: the first change to a trip this phone has
  never opened, on a slow connection, keeps the old trip's bar under "Finding your trip…" until the server answers.
  Where: the bottom bar's Phrases button (components/PhraseCard.tsx). SPEC §22.
- **Three smaller things in Budget's entry sheet, from the fresh review.** On a short phone (375×667) the keys open
  with Done in view; it sat under the sheet's edge with the last row of keys cut in half. A kept entry for everyone
  on the trip opens with one blue "✓ Everyone on the trip (10)" and "Not everyone?", its ten names folded. The day
  line says "Today" only when the trip's day is also the phone's own date: on a California evening the trip's day
  is already tomorrow, and it read "Today, Wed Nov 25" on Tuesday. Where: Budget, + Add entry or a tap on an entry
  (pages/FamilyBudget.tsx). SPEC §24.5.
- `typedAmount` is removed from lib/rates.ts with its tests; the pad's rules have new tests in
  backend/tests/convert-phone.test.ts.

## 2026-11-24 (Tuesday, at home) — Budget for the families; Scout's money, weather and packing on a plan trip

Ken (Nov 16): "dollars as the common unit, the three families as payers, shared costs split per person", "plus a
currency pop-up on entering and viewing an expense, at recent rates." Japan's trip is unchanged by all of this: its
Budget (two couples, yen), its Home line and bar badge, Scout's prompt and tools, its packing list.
- **Budget on a trip of families.** A trip with a list of its people (each person's family and own days abroad,
  written from the plan by a private tool) counts in US dollars. A payment is kept as paid, in dong, riel, yen or
  dollars, with its dollars at the rate as printed on the day it was kept. It is shared per person among everyone on
  the trip that day unless someone says who it was for. Who pays next is the family furthest behind among those on the
  trip today; "To be even" gives the fewest payments. While only one family is traveling, the page says why no one is
  named yet and from which day someone will be. What a family has paid so far is not shown (Ken, Oct 16). Where:
  Budget (pages/FamilyBudget.tsx, chosen by pages/MoneyPage.tsx). SPEC §24.1–24.4.
- **The entry sheet**: who paid by family, in its colour; a switch for the day's money and dollars ("Paid in riel or yen?"
  for all four); "2,500,000 ₫ is about $96.98" as it's typed, with the rate; "125.000" from a menu in Vietnam reads
  as 125,000; who it's for, everyone that day or chosen family by family; the day. A deposit before the trip is shared
  by everyone on the trip. SPEC §24.5.
- **Receipts** read dong, riel, yen or dollars ("Tổng cộng", "1.250.000"), and say so when a receipt doesn't show
  which money. Where: services/familyReceipt.ts. SPEC §24.6.
- **A tap on any amount** shows its dollars at its own kept rate, about what it is in the trip's other moneys, and each
  family's part. SPEC §24.7.
- **Home's line and the bar**: who pays next and the whole of what that family would pay to be even; the Budget tab's
  badge in the family's colour, and a "$" coin with no one to pay next. Where: components/WhoPaysNextLine.tsx,
  BottomNav.tsx, PayNextBadge.tsx. SPEC §24.8.
- **The Log** says its clock ("Times are Vietnam time.") and prints a day as "Mon, Dec 28", never 2026-12-28. SPEC §24.9.
- **A plan trip whose families aren't in yet** says "Not set up yet", and nothing can be kept from the page.
- **Scout keeps, changes, removes and puts back a families' payment in words**, the same as the screen, in any of the
  four moneys, and asks which money when none was said outside Japan. convert_money answers "how much is 500,000
  dong?" with Convert's own sum. Where: services/scoutFamilyMoney.ts, routes/chat.ts. SPEC §24.10, §7.9.
- **Scout's weather on a plan trip**: Wander's forecast for every country of the trip, with no weather site's numbers
  unasked. A town on the way is placed only when Wander is sure of it, else said as not placed. A day 16 or more days
  ahead comes with what that week was like there in the last five years, said as past years, never a forecast. Where:
  services/planWeather.ts, typicalWeather.ts, townSearch.ts, planTrip.ts. SPEC §25.1, §7.8.
- **Scout's packing on a plan trip**: checked notes for each country of the asker's own days, each with who says so,
  and the forecast for their own nights only. Where: services/planPacking.ts, packingWeather.ts. SPEC §25.2, §6.7.
  A full packing answer may run to about 480 words: ten checked notes with who says so can't be said in 350.
- **Asking Scout about a visa, an entry paper, vaccines, malaria or medicines on a plan trip.** Before, Scout answered
  from an April list whose sources were never opened, and gave a price for the Cambodian visa. Now Scout answers only
  from the checked notes (packing_tips with notesOnly: the notes alone, no weather, no closing line), with who says so.
  Malaria is said as CDC's note has it, and pills are a question for their doctor or a travel clinic. What no note
  covers gets "Wander has no checked note on it", nothing from memory, and an offer to search. The April list is not
  offered on a plan trip, and called anyway it gives none of itself. Japan's trip keeps its rule 55 and the list.
  Where: services/planTrip.ts (rule 55 replaced whole), planPacking.ts, routes/chat.ts. SPEC §25.3.
- Scout's opener "I'll pull Wander's checked packing notes for your days." is taken out before the answer shows, as
  "Let me check" was (pull, pull up, fetch, grab). Where: routes/chat.ts. SPEC §25.2.
- **Days in Scout's money answers** on a families' trip are "today" or "Thu, Dec 31", never 2026-12-31, for a payment
  kept, the no-one-that-day note, the payments named when asked how things stand, and each listed payment. Before, Scout
  once said "on today, Thu, Dec 31". A change to a new amount or money that isn't dollars is said with its dollars
  now. Where: services/scoutFamilyMoney.ts. SPEC §24.10.
- **"Who is on this trip?" on a families' trip.** Before, Scout named only the people who had joined Wander and said
  Wander didn't hold the full list. Now it names each family and the people in it, from the list Budget shares by,
  then who has joined Wander so far. It gives no arrival or departure from that list. Where:
  services/scoutFamilyMoney.ts (the plan block's Money line gains a line). SPEC §24.10.
- **The day page before the trip**: the trip's first day, opened early (the Today tab lands there), says when the trip
  starts, as Home does, then "This is its first day." ("The trip starts in 21 days. This is its first day.") Where:
  pages/DayPage.tsx.
- Japan's Budget now refuses a money other than yen or dollars sent straight to the server ("This trip's Budget keeps
  yen and US dollars."); the screens never sent one, and it was once kept as yen unseen. Home's Budget line, after a
  trip switch, shows the new trip's saved copy at once and ignores a late answer about the old trip.
- Data (additive): table trip_people; columns family, paid_by_name, usd_cents, rate_date and for_people on
  trip_expenses. SPEC §20.1, §20.2, §22.6, §23 and §9.9 updated.

## 2026-11-22 (Sunday night, at home) — Convert: a currency calculator at the left end of the bar

Ken asked for "an interesting small place to hide a currency calculator that looks at the country you're in and
automatically gives you a relatively up-to-date calculator going either direction", "subtle, similar to the way I
used to think of the phrases icon".
- **Convert, at the bar's left end**, the mirror of Phrases at the right: the sign of the day's money (₫, ៛, ¥) over
  the word "Convert". It shows on a trip with a country whose money Wander converts (Vietnam, Cambodia, Japan) until
  the trip's last day is over, so Japan's finished October trip has no Convert and its bar is as it was. Where: the
  bottom bar (components/BottomNav.tsx, components/ConvertCard.tsx).
- **The sheet**: the country's money and US dollars, either one typed, the other following. The country comes from
  the trip's own dates and cities, never the phone's location; a chip for each country on the trip. Its own number
  pad (the phone's keyboard never opens) with the key each money needs beside 0: 000 for dong and riel, 00 for yen,
  a point for dollars. Banknotes with their dollars, one tap each. "Split between" for a shared bill: each share is
  the amount on its own row divided by the people, so "Each" always agrees with the two amounts above it.
- **A trip chosen on another device** (or a phone that has just signed in): Home already showed the right trip, but
  the bar and Scout kept the phone's old one until the next screen. Home now tells them at once, as its trip menu
  does, so Convert, Phrases, who pays next and Scout are on the trip on screen. On a weak signal the phone's
  questions about its old trip can come back last; those answers now change nothing, so the who-pays-next badge and
  Phrases stay with the trip on screen. Where: Home (pages/TripOverview.tsx), the bar (components/BottomNav.tsx,
  components/PhraseCard.tsx). SPEC §22.5.
- **The Today tab opens the right day.** It read the name the phone keeps in the wrong form, failed quietly, and
  always opened Japan's date: right in Japan, but from 10 PM in Vietnam and Cambodia that is tomorrow. It now opens
  the date where the plan has the person (SPEC §18.2). Before the trip's first day it opens that first day, where it
  had opened today's date on an empty page ("This date isn't part of the trip"). Where: the bottom bar
  (components/BottomNav.tsx). SPEC §18.2.
- **Rates** from open.er-api.com through a new GET /api/rates (routes/rates.ts), kept 12 hours on the server and on
  each phone (lib/rates.ts), so Convert works with no signal and says the rate's day. A phone that never had a rate
  uses a round figure and says so. The rate printed is the rate the sums use (yen to the hundredth, dong and riel
  whole), so a figure checked by hand from that line matches the screen.
- **One line about the country's money**, each from a source opened first: Vietnam's two blue notes; in Cambodia,
  dollars are taken and small change comes back in riel.
- It keeps nothing about a person and changes nothing in the trip. No location is read.
- Engineering: publishing goes only through deploy-merge.mjs, which from Nov 30 2026 2:00 AM PST refuses until
  Railway's own settings hold what the config file holds today (rules/engineering.md, deploy path step 3).
- SPEC §23 (new).

## 2026-11-21 (Saturday evening, at home) — A trip switch shows Home sooner; a postal code and a caption tidied

- **Switching trips shows Home sooner: about 3 seconds where it took 4 to 4.6.** Home asked the server for the trip
  twice on every switch, and waited on three side lines (recent changes, approvals, decisions), one after another,
  before showing anything. It now asks once, shows Home as soon as the trip and its days arrive, and fills the side
  lines in after. The switch itself no longer sends back the trip's cities, legs and days, which the phone never read.
  Where: Home's trip menu (pages/TripOverview.tsx), POST /trips/:id/activate (routes/trips.ts). SPEC unchanged. The
  rest of the wait is distance: the server runs in California and its database in Virginia, about 70 ms for every
  database question (HANDOFF has the measurements).
- **A hotel's postal code stays on one line.** Jan 2's address broke as "381-" / "0497" on a phone. Where: the Day
  screen's hotel address (pages/DayPage.tsx `KeepPostal`). SPEC unchanged.
- **The band caption never begins with "·".** When a long photographer's name left the sight's name no room, the
  caption read "· Photo: …". The "·" now goes with the sight's name. The small words also carry a soft shadow, for a
  bright photo (Hanoi's flowers). Where: the Day screen's band (pages/DayPage.tsx). SPEC §16 "Photos" updated.

## 2026-11-20 (Friday evening, at home) — Four small fixes: times, the trip menu, a Notes line, the sample tag

- **A time stays whole in the day's narrow time column.** On a phone, "by 11:00 AM" broke as "by 11:00 / AM", "arrive
  5:59 PM" as "arrive 5:59 / PM", and Larisa's "9:30–11:30 AM" as "9:30–11:30 / AM". A time is now held to its AM/PM,
  so the line breaks before it ("arrive / 5:59 PM", "9:30– / 11:30 AM"). Her words are unchanged. Where: the Day
  screen's time columns (pages/DayPage.tsx `keepClock`). SPEC unchanged.
- **The trip menu answers the tap at once.** Choosing a trip waits about a second on the server, and the menu sat
  still. The tapped trip now shows "Opening…" until the new trip opens, and a second tap meanwhile does nothing (it
  used to ask the server twice). Where: Home's trip menu (pages/TripOverview.tsx). SPEC unchanged.
- **Notes' last line keeps even spacing.** At iPad width, "Open Settings" sat on the paragraph's last line and its
  tap area made that line twice as tall. The tap area is unchanged. Where: Notes (pages/NotesPage.tsx).
- **A screen reader hears "Sample:" before a sample's words.** It read "SampleThe Temple of Literature…" as one word.
  Nothing on screen changes. Where: components/SampleTag.tsx.

## 2026-11-17 (Tuesday night, at home) — The day band's caption always shows the photographer

Found by a fresh judge on production: on a phone, Tokyo's band read "North Observation DeEck, Tokyo Metropolitan G…"
and the photographer was cut off entirely.
- **The photographer is always shown whole.** The caption is still one line in the band's lower right. A sight's name
  too long for the line now ends in "…" and the photographer follows it. A short caption ("Angkor Wat · Photo: Aaron")
  looks as it did. Where: the Day screen's city band (phone pages/DayPage.tsx). SPEC §16 (the city band).

## 2026-11-17 (Tuesday night, at home) — A plan trip's city photo is taken outdoors; eight sights are tried

Seen on production in the photos the new check chose for December's six cities.
- **Outdoors only, on a plan trip.** Hanoi's second pick was a prison museum's cell of chained figures: nothing in it
  told a season, so it passed. The question now asks for a view of the place taken outdoors, and names a show on a
  stage, a museum exhibit and a room as not fitting. Japan's October trip keeps its question word for word.
- **Eight sights before a city goes without a photo** (it was five). Tokyo on January 7 and 8 had none: its five
  best-known sights were all shown in leaf or blossom. With none of the eight fitting, there is still no photo.
  Where: backend routes/cityPhoto.ts (`OUTDOOR_VIEW`, `SIGHTS_TRIED`). SPEC §22.2.

## 2026-11-17 (Tuesday night, at home) — December on production: every city has its photo, judged by its own season

Found on production right after December's trip went live (the local test server has no paid keys, so it never looks
up a city photo or draws Google's map).
- **A city's photo is judged by its own country and dates.** The check asked about every city as "<city>, Japan, in
  mid-to-late October" and turned away snow, holiday lights and bare trees. On a plan trip it now names the city's
  country and the days the trip is there, and says what suits them (snow at a mountain resort in winter, green in the
  tropics). A show on a stage inside a hall is not a view of the place (Hanoi's first pick was the inside of its water
  puppet theatre), so the next sight is tried. Japan's October trip keeps its question word for word (a test holds it). Where: backend
  routes/cityPhoto.ts (`seasonQuestion`). SPEC §16, §22.2.
- **Every city of a plan trip is part of the trip.** Siem Reap, Shiga Kogen and Tokyo had no arrival photo, no band
  photo, no place on the Home map and no count in the story: the phone took "the trip's country" to be the one most of
  its cities are in, a rule made to leave out the city a sheet trip flies from. Where: phone lib/cityColors.ts
  (`cityInTrip`), used by the Day screen's band and arrival photo, Home's map and photo warm-up, and the story's count
  (which no longer names one country on a plan trip). A sheet trip is unchanged. SPEC §22.2.

## 2026-11-17 (Tuesday, at home) — December's trip: a trip built from a plan, with samples only Ken sees

- Ken (Nov 16), on December's Vietnam, Cambodia and Japan trip: "larisa sees what is real only and I see what is real
  plus clearly designated placeholder text or images". Japan's trip is unchanged: its screens' words, its Scout prompt
  and context (held by hash), its import and its last-day look were compared before and after.
- **A trip built from a plan.** A trip can now come from a plan Wander keeps itself, written from the organizers'
  sources by a private tool (checked whole, refused in plain words, the same plan twice changes nothing). A Guide copy
  never removes a plan's lines. Each fact names its source ("From Backroads' itinerary", "From Larisa's notes"). Every
  screen says "the plan" where a sheet trip says her Guide: Day, Next, Home, Maybes, Notes, Budget, History, Settings,
  the whole-trip page, Scout's panel and Sources, Help (a plan version), welcome, join and sign-in. No "Tell Larisa"
  button and no leaving card on a plan trip. Where: backend services/planTrip.ts; phone lib/planTrip.ts,
  lib/guideDisplay.ts (`voiceFor`), lib/helpSections.ts. SPEC §22.1.
- **A day's own country and clock.** A day's clock is its city's, else the trip's; its country is its city's. Landing
  times, "today", the evening question, opening hours, rain hours, map links and place searches follow the day. Six
  more airports are known. Japan's storm watch runs only on days in Japan. Where: phone lib/dayZone.ts, server
  services/zoneWords.ts (one table, a test fails if they differ), lib/linePlaces.ts. SPEC §22.2.
- **Each person's days.** A person's row on a trip can hold their days abroad; trip notices skip a person outside
  them. A message to Ken is not a trip notice. SPEC §22.3.
- **Scout on a plan trip.** Its context says "the plan", heads each day with its city, country and clock, and says a
  line's clock in words when it differs. A currency Wander can't keep is never kept as yen (every trip). On every trip:
  a weekday Scout writes beside a date is checked against the calendar; a tool step that ends with no answer is asked
  again, then says "I couldn't get an answer just now. Want me to try again?" instead of sending an empty answer.
- **Samples.** Ken sees marked placeholders in December's open slots: lines in a day, a day's summary, two maybes per
  city, notes, a photo of the day, and two "Not confirmed" legs. Each starts with a pill and is grey italic in a dashed
  outline; a sample picture carries a SAMPLE band; tapping one says what it is; none has an action. One route hands
  them to the one person whose row asks; a real entry in the slot removes the sample; none reach Scout, a summary, a
  total, History, a notice, a sent day, an export or the phone's saved copies. No sample expenses. Maybes doesn't say
  "No maybes for Hanoi yet." under a city's samples, and Notes doesn't say "Nothing here yet." above sample notes
  (pages/NotesPage.tsx; a fresh judge read it as a contradiction). Where: backend services/samples.ts and routes/samples.ts; phone
  lib/samples.ts, components/SampleTag.tsx. SPEC §22.4.
- **December's screens say only what is true** (a walk of every December day found twelve things; plan trips only).
  A change of planes: the landing card names the next flight from that airport, and the way to the hotel starts at the
  day's last airport. A night in the air shows the one flight that lands tomorrow, under "On the way to Hanoi". No
  "Takes off" line when the flight's clock and the day's agree. The first day is the day you leave; "still at home"
  only before the flight's date. A hotel's map search ends with its own city's country. Train is offered in Japan
  only; elsewhere Walk and Taxi. A day with a summary and no lines says "no times set". The phrase card opens on
  today's country, countries in visit order, and its button reads "Phrases". Maybes has a tab for every city ahead and
  no "Next 2 days" before the trip. Help's sentences match those screens. A check-in with no time sits where the day
  reaches the hotel. Where: phone lib/guideDisplay.ts, lib/planScreens.ts, lib/phraseCountries.ts, pages/DayPage.tsx,
  pages/IdeasPage.tsx, components/GetThere.tsx, PhraseCard.tsx, CityArrival.tsx, TripGlance.tsx. SPEC §22.1, §22.2.
- **Seven more, from reading every December screen after that walk** (plan trips only). Before the trip, Next shows the
  flight you leave on with "See the day ›" (it read "Here's the first day." over an empty screen). Jan 1 is headed
  "Siem Reap": "On the way to" is only for a night in the air before your first bed. A flight line wears the plane, not
  the van. On Jan 2 the ride from Haneda follows "You land at Tokyo Haneda" (the landing is yours whichever of the
  plan's groups names you). Dec 26 and Dec 30 list the Backroads flight once, in its place in the day, with the airline
  and note under it. Dec 25 reads check out, "10:30 AM Meet the Backroads leaders", the day's walks, the check-in,
  dinner: a guided day's lines follow the meeting that opens it. Where: pages/DayPage.tsx (`markOf`, `myLanding`,
  `onTheWay`, `planOpener`), the plan tool. SPEC §22.1, §22.2.
- **Whole trip on a plan trip**: the laptop table leaves out a column no day fills. A night's hotel is named once when
  two stays that night share a name (every trip). On a plan trip each hotel is named once a night; the phone says whose
  it is when it isn't yours that night (the last day's hotel is someone else's room: Ken and Larisa fly home), the
  laptop always. Where: pages/WholeTripPage.tsx (`planSleep`).
- **Schema (additive)**: City.planKey and timeZone, Accommodation.planKey, Experience.planKey,
  TripMember.abroadFrom/abroadTo/showSamples, the sample_entries table. Null or empty on every Japan row.
- Not yet on a plan trip, due before Dec 14: money in dong and riel, Scout's weather and packing tips outside Japan.
  SPEC §22.6.

## 2026-11-17 (Tuesday, at home) — A photo that fails once is drawn again; a photographer's name reads as a name

- A fresh reviewer walked Oct 17, Oct 27 and Oct 21's Play on production as Ken after the entry below. Two findings
  were fixed.
- **A photo whose first try drops.** One full-screen photo of 80 stayed black on a connection that was up; the slide
  would have ended as "This photo needs signal to show." When a photo fails, Wander already asks its server why. When
  the server answers with the photo, the photo is now drawn a second time by itself; "needs signal" shows only when the
  second try fails too. Where: the day's photo of a stop (DayPage MomentPhoto), the Next card's stops (NextStops), the
  full-screen photos (PlaceGallery); the reason is `whyNoPhoto` in lib/placePhotos.ts, which now answers "again" as
  well as "gone" and "signal". Checked in a browser with the first try of every photo dropped: before, Oct 27 showed 0
  of 5 day photos and 0 of 6 full-screen photos, all saying they need signal; after, 5 of 5 and 6 of 6, and 3 of 3 on
  the Next card. A photo that fails twice says it needs signal and is drawn twice at most. A photo Wander no longer has
  still leaves no space.
- **A photographer's name.** A name with an apostrophe read "D&#39;A…" under teamLab's second photo. Google sends names
  as web text. Wander keeps the name exactly as Google sent it, because a photo is matched to its verdict by
  that name, and now turns web codes into plain characters where the name leaves the server
  (backend services/photoCredit.ts, used by placePhotos.ts `hitOf` and the arrival photo's /info in cityPhoto.ts).
  Nothing stored changed, so no photo is judged again. A phone's own three-day copy is corrected the next time Wander
  opens, within 2 hours of use.
- Not changed, known: the small photo strips (a place's other photos on the day, Play the day, the trip at a glance)
  still drop a photo that fails once. SPEC §15.1 updated.

## 2026-11-16 (Monday night, at home) — A place with no photo to show has no photo space

- Ken: "Anytime a photo is not available, shouldn't you remove it?" On Oct 17 the 3D panda and 3D Akita billboard lines
  drew a grey box saying "Photo not available". Wander's server had already answered "no photo" for both. The box came
  from the phone's own three-day copy, made before the two places were checked again. That copy is kept under the stop's
  name with her list's description, and the list of known places Wander gives a phone when it opens only refreshed the
  copy kept under the name alone.
- **The source:** the list of known places now carries each place's id and the words its photos were judged against
  (backend routes/placePhotos.ts /known). The phone corrects every copy of a place by that id, and keeps her list's stops
  under her words too, so their photos draw in the day's first frame (lib/placePhotos.ts primePlacePhotos). Opening Oct 17
  from Home measured a layout shift of 0.000 at CPU 2×; production measures 0.623 with the old copy.
- **Wherever a photo is gone:** the day's photo of the stop draws nothing, after asking Wander for the place as it is now
  (its new first photo shows in the same space when it has one), and corrects the phone's copy (DayPage MomentPhoto).
  The Next card shows the stop's name alone (NextStops). Play the day hides a later photo that's gone. The full-screen
  photos leave gone ones out, "1 of N" counts the rest, and with none left they close (PlaceGallery). "Photo needs
  signal" stays when the phone can't reach Wander. "Photo not available" no longer appears anywhere. SPEC §15.1 updated.

## 2026-11-16 (Monday evening, at home) — The "doesn't fit her words" rule withdrawn before it deployed

- The rule in the entry below, "A place that doesn't fit her words shows no photo" (2.0 0f3204e), is withdrawn; it
  never reached production. Her map list's pin IS the place she means (an udon shop's building, Hachiko Square); her
  description says what she goes there for. Asking whether the place fits her description would hide photos of her
  own pins. The photo check's own rule stays: it keeps only photos of what her description names. The diagnostics that
  print a failing test's server answer (chaos createTrip, item-privacy) stay.

## 2026-11-16 (Monday, at home) — Keeping Japan safe before a second trip exists

- Ken (Nov 2, approving the plan "Yes to all"): "I don't want to lose the data from the trip we just completed in Japan"
  · "switch instantly back to Japan to Remember how I did a particular thing on that trip… then… switch back to the new
  instance".
- **Each person has their own current trip.** Choosing a trip in the trip menu (tap the trip's name on Home) moves only
  the person choosing; it used to archive every other trip for all of Wander, so Ken opening one trip moved everyone.
  Opening the app never switches a trip (its first load used to switch everyone to the trip with the newest Guide copy).
  Creating a trip, importing one, and an invitation make that trip current for that person only. Stored per membership
  (trip_members.opened_at, a new nullable column); a trip of theirs that has begun since their last choice, on its own
  clock, comes forward by itself (backend services/currentTrip.ts). No trip's status changes any more. SPEC §6.1, §14.3.
- **The role follows the trip.** Sign-in, /api/auth/me and the planner-only learnings list use the person's role on
  their own current trip (it was read from the one global "active" trip); the app asks again after a switch, so Home's
  planner lines change with the trip. SPEC §6.1.
- **The trip menu lists your trips** except set-aside ones (April's placeholders); it listed only trips read from
  Larisa's Guide. The one you're on first, then the ones you chose most recently. SPEC §14.3.
- **The trip menu says where each trip is in time** (second deploy, same day; Ken: "ensure the home page popup works
  well since I will regularly move between the instances for ideas and comparison"). The trip on screen is marked
  "Showing" (it said "Now", on Japan after it ended); each trip shows its dates with the year and "past trip", "under
  way" or "starts in N days", counted as Home counts. SPEC §14.3.
- **A place that doesn't fit her words shows no photo** (seventh deploy, same day). Before a place's photos are judged
  against new words, the check that matched the place asks again whether Google's place fits those words (her line
  with her list's description); when not, no photo shows for that line, kept so it isn't asked again. The place's match
  isn't changed (October's data). SPEC §15.1.
- **A photo shows what her words name, or none shows** (sixth deploy, same day; reviewer: "3D panda billboard" led with
  a plate of udon, "3D Akita billboard" with the Hachiko statue, Takashimaya Times Square with a pastry case). Cause:
  her "Tokyo Day 3" list pins the udon shop's building and Hachiko Square, with her own description of each stop ("3D
  panda billboard", "3D Akita billboard"); the photo check read only the pin's name, so it judged the shop and the
  square, and its "best first" let a close-up of food or a product lead. Now: a stop from her map list is sent with her
  description ("… (her list says: 3D panda billboard)"); the check keeps only photos of the very thing her description
  names (when none shows it: "Photo not available"), and the first photo must show the place as a visitor sees it, or
  what she names — a close-up of a dish or product never leads unless her words name it. The words each verdict was
  judged against are kept (place_photo_checks.words, new column); words that change, and verdicts judged before words
  were kept, are judged again once — the photos' addresses kept. Japan's 91 places were judged again by the corrected
  check (list: trip-data, private). Also: credits wrap in full instead of being cut off ("· Google" was lost on long
  names), with a shadow to read on bright photos; full-screen photos asked at 1,600 wide (was 1,200); daily ceilings
  for Google photos 2,500 (was 1,500) and photo checks 150 (was 80). SPEC §15.1.
- **A place's photographer is credited on its first open** (fifth deploy, same day). A place looked at only when its
  first photo opened showed that photo with no credit, because the phone's copy predated the check. The day card now
  asks once for the place after the photo shows (GET /api/place-photos/one/:id) and credits the photographer at once.
- **Place photos come back and stay current, for every trip** (fourth deploy, same day). Cause: Wander stored Google's
  photo references, which expire about a month after they're handed out and may not be stored; nothing renewed them,
  so 75 of Japan's 91 places had lost their photos by Nov 16, and a December place found in November would lose its
  photos by late December. Now (backend services/placePhotoChecks.ts, photoJudge.ts, usage.ts): Wander keeps its own
  verdict on each photo against a fingerprint (photographer + size; the image's hash where two share it) in a new
  table, place_photo_checks; the server asks Google for a place's current photos by its place id when a person opens
  it, shows only passed photos in order (up to eight), and holds what Google sends only as long as Google's answers say
  (list 5 minutes, image 1 day — the phone's saved photos now 1 day, were 7). No reference is written to the database
  or sent to a phone; place_photos.photos is no longer read or written (Japan's rows left as they were). Japan's 16
  places checked Oct 24–31: their October photos recorded before their references expired (78 of 94 still listed by
  Google; those show exactly as in October). The other 75: looked at by the same check when a person first opens
  them, once per photo. Phones' saved addresses ("…/0", "…/1") still open the place's photos in order. Every Google
  Places request and photo AI check is counted per day in service_usage, with daily ceilings for the photos' share
  (past one: "Photo not available"); trip-data/session-tools/read-usage.mts prints it. SPEC §15.1.
- **A missing place photo says so** (third deploy, same day). A photo that failed always said "Photo needs signal",
  even online. Japan's place photos saved Oct 17 now fail because Google no longer serves those saved references (it
  answers 400; those saved Oct 24 on still work). After a failure the phone asks once more: no photo there → "Photo
  not available" (the gallery: "This photo isn't available."); no connection → "Photo needs signal" as before. Day
  page photo cards and the full-screen gallery. SPEC §15.1.
- **A finished trip keeps its plan.** A Guide copy sent to a trip whose last day is past is refused before the file is
  read, and a copy whose dates don't overlap the trip's for at least half the shorter span is refused too ("…belongs to
  another trip. Nothing was changed."). Her copies moving a day or two still go in. SPEC §6.1.
- **An import keeps every stored trip setting it doesn't own** (it rebuilt them from a list of five, so anything new kept
  there vanished on her next copy). SPEC §6.1.
- **Background work leaves a finished trip alone:** its live sources (Ken's rail sheet) aren't read again, her Google
  map isn't re-read, Scout's keep-warm doesn't run for it, and Scout's opening forecast words skip it. SPEC §6.1, §18.2.
- Tests: backend/tests/current-trip.test.ts, guide-import-guards.test.ts (20 of their 24 failed on the old code); four
  older tests that asserted the global archive now assert the new rule (api, chaos S453/S454, dateless-trips).

## 2026-11-15 (Sunday, at home) — Old Japan opens looking like its last day

- Ken (Nov 15, his screenshot: Home with no map, every calendar square washed out): "I would like the old Japan to open,
  looking like it looked on the last day… they don't need to update. And missing the map that is a static image that is
  also navigation to locations just seems wrong."
- **Home's map is never drawn 0 tall.** The map keeps its settled view on the device (localStorage
  "wander:map-views"); a view kept at height 0 drew the map 0 tall on every later visit, saying nothing. A kept view
  under 180 pt is now ignored and the map fitted afresh; one under 180 is never kept; the first guess and each fitted
  height are at least 180; a map drawn under 180 anyway sends a phone report ("map", result "tiny"). Inside
  HomeTripMap.tsx only. SPEC §2.3.
- **A finished trip looks finished.** Once the trip's last day is past on the trip's own clock (lib/tripPhase.ts
  finishedLastDay): every city on Home's map in its own colour and every leg full strength (it greyed every city and
  faded every leg); each calendar square takes its city's colour at 60% over the small street map (25% before, which
  read grey). During the trip, nothing changes. SPEC §2.1, §2.3.
- **Today after the trip opens the last day** (Oct 29 for Japan); it opened the current date, "This date isn't part of
  the trip". Before and during the trip, unchanged. SPEC §18.2.
- **A finished trip isn't looked at again in the background** (backend services/tripOver.ts): GET
  /api/place-photos/known starts no hours refresh or photo re-check for someone whose trips (not archived) are all over;
  POST /api/place-photos/lookup for a finished trip returns each stop as kept, no week-old re-check by Google and
  Claude; a finished trip's city keeps its photo (no weekly re-pick; a re-pick only if the kept photo can't be fetched).
  A stop never looked at is still looked at once. Test: backend/tests/past-trip-quiet.test.ts. SPEC §18.2.

## 2026-10-27 (Tuesday in Japan) — "About this place" on the day's lines and on Next

### Afternoon — Walk · Train · Taxi on every line you'd go to
- Ken (1:04 PM screenshots): "some pictures have a quick button that gives me directions by car or walking or subway,
  and some only have a link to maps… the variation is just confusing." Next's card had the three; Now, a meal under
  way, every line of Today, tonight's hotel and the bookings had "Maps ↗", "Find in Maps ↗" or "Directions ↗". Now one
  component (components/GetThere.tsx) gives the same Walk ↗ Train ↗ Taxi ↗ everywhere, under About this place. Bookings
  and the hotel show the address in words above them. A past day, a flight's airport, an unpicked choice and a non-map
  link keep a plain "Maps ↗". Next's "Get there from where you are" label is gone (same buttons as everywhere).
  Her own map link on a booking ("Check in · Four Seasons … Map ↗") gives the three too. A booking nested under its own
  line (same thing, same time: Ristorante Dono, Enyu-an) shows no second map link; its Send › stays. (Fresh check.)
  A line with no map link of hers but a place Wander checked for photos (Shigaraki Traditional Industry Hall) gets the
  three by the words that place was found with. Every booking opens with Send › (Café ENSOU, with no link, had none).
  A past day's hotel says "Maps ↗" like its lines. (Fresh re-check.)
  SPEC §"Walk · Train · Taxi, everywhere you'd go" (Part II, Next) updated.

### Later the same morning
- Placement (Ken's 8:54 AM screenshot: the button flush against "Maps ↗"; a fresh design review): the button and
  Maps / Find in Maps share one row after the line's own words; on the day list it follows who it's for, the notes
  and the warnings. The page keeps the name tapped; sources one per site; times as "6:30 PM".
- Lines with no Google place (Ken: "Good. Go." to Wednesday's studios): a piece written from the web alone, by Wander's
  own tool (place-about-line.mts) and read before it shows, kept as "line:<her words>"; the button appears only where
  one exists (GET /api/place-photos/about-lines, /about-line). The page says "Google has no listing for it". Studio 2
  (Akira Okuda, TSUBO-BUN) and Studio 3 (Rakusai Takahashi) written; Studio 1 (the Sakos): the web had nothing about that
  exact studio, so nothing was written. A piece cut off mid-sentence now drops the unfinished paragraph.

Ken: "add another quick-access button that's colored and bold so it's evident but tasteful that provides a summary
description of the place, either reviews of its a restaurant or background if it's a historical site, the length should
probably be about 3 to 5 paragraphs. Ask questions if needed".
### Added
- An amber, bold "About this place" button under the photos of every line naming a place Wander checked (day list,
  Next, bookings/meals) — none on a taxi, a buffer or "freshen up". It opens full screen inside Wander: "What reviewers
  say" (with Google's rating and count) for a place to eat or drink, "Background" for anything else; one bold sentence,
  then 3–5 short paragraphs; "Written by Wander from Google's listing and reviews and pages on the web. It isn't from
  Larisa's Guide."; "Where this comes from ›" opens the sources. Done/Back close it. (components/PlaceAbout.tsx,
  lib/placeAbout.ts; services/placeAbout.ts; GET /api/place-photos/about/:id; table place_about.)
- Written once per Google place by Claude from Google's listing (rating, five reviews, summary) and a web search, then
  checked sentence by sentence against what it read (a fact-check of the first pieces found a misnamed measurement, a
  hidden statue described as visible, a reviewer's price given as the price, an invented inference and words no reviewer
  wrote). Honesty rules in the writer: reviewers' words only as written, no inferences, conflicts said, prices only from
  the place or a dated guide, closures "as of". The trip's remaining days written ahead (place-about-prewrite.mts).
SPEC §3 (day screen) and §7 (Scout's sources and honesty) — SPEC UPDATED.

## 2026-10-27 (Tuesday in Japan) — Notes: dictating no longer leaves the page at its bottom

Ken (Oct 26 ~9:15 PM): "I open notes and could not see a cursor, but then look to dictate and it seemed to work, but
when I went to reread my own copy, I was at the bottom of the page and could not see my copy anymore." His phone's own
reports (Railway logs, 12:11 UTC): two taps, then iOS threw the page 14,734 pt to its foot four times in three seconds,
each put back — then the six put-backs per tap were spent and the next throw stuck.
### Fixed
- NotesPage's hold: the six put-backs start again with new words in the box (a key, or a burst of dictation: keydown,
  beforeinput, input) and after 0.4 s with no throw; a throw every frame (a real tug-of-war) is still given up on; a
  scroll by hand is still never undone. The phone reports up to 16 times a tap (was 6). Replay (notes-dictation-throws):
  live code FAILS at the 7th throw; fixed 5/5. Only an iPhone can confirm.
- Next: a line's photos open full screen when tapped, at the one tapped (Ken, on Kiyomizu-dera's card: "Shouldn't I be
  able to tap on these pictures and expand them and look at the little pictures?"). Next's LinePhotos never had the tap
  the day's list has. next-photos-walk 8/8.

## 2026-10-27 (Tuesday morning in Japan) — Her Oct 27 copy; a plan given to Scout first is said once

Her Oct 27 copy rewrote Tuesday's plan (7:30 leave Shiraume … teamLab 2:00–2:30 … Ristorante Dono 6:30); imported on
production; her Itinerary tab still says teamLab 11:00–11:30, shown as "Tabs differ" on both lines. Larisa had given
Scout the same plan at 11:29 PM the night before (13 of Wander's own plans), so every stop showed twice, hers marked
"not in your Guide".
### Fixed
- A Wander plan at the same time as a line of her plan, naming the same place, is said once: her line, and under it
  what more the plan said ("Larisa added: Bill settled, luggage transferred to Four Seasons, no return to the ryokan").
  Nothing deleted. Day screen (DayPage foldedInto) and Home (TripGlance todayChoices). A plan about something else at the
  same time still shows on its own. SPEC §3 (day screen) — the rule is the day screen's "each fact once".

## 2026-10-26 (Monday in Japan) — Papers: fit the photo before keeping (corners, Crisper), and Edit

Ken: "I thought keep a paper was supposed to have crop? It should, and ideally would have full editing tools to change
parallax and contrast." He said yes to: four corners (crop + straighten) and Crisper, in the keep step and as Edit.
### Added
- "Fit it before keeping" (components/PaperEdit.tsx): after a photo is chosen in Notes — four corner circles with a
  magnifier, Crisper, Turn, Keep the photo as it is, Keep it, Cancel. The page is straightened on the phone (perspective
  from the four corners; its true width ÷ height worked out from them, Zhang & He's whiteboard method) and kept at most
  2000 px, like every paper.
- From the fresh check before shipping: the page came out ~30% too wide (now its true shape, A4 0.707 at 0–45°); each
  Save trimmed 4% (circles now start at the photo's corners); crossed corners kept a smear (corners now ordered); Crisper
  turned beige paper tan (now each colour to white, measured on the page); the magnifier was 1.25× and under the thumb
  (2.5×, beside the finger); a grabbed circle jumped to the fingertip (keeps its offset; 56 pt to grab).
- Edit in a kept paper's viewer (the keeper's, photos only): Save; Back to the original. trip_papers.original,
  original_thumb, edited_at; POST /api/papers/:id/edit and /:id/original; the words are read again after an edit.
- Scout has no matching tool on purpose: fitting corners is a hand gesture, not something said.
SPEC §9.6 updated.

## 2026-10-26 (Monday morning in Japan) — Her Oct 26 Guide copy; a day planned as a table

Ken: "Yes, please analyze that new Excel version for changes, based on the date, I'm not sure there are changes."
Her copy changed three tabs: a new Shigaraki plan for Wed Oct 28 beside the old one (Time | You & Julie | Ken & Andy),
one line on Mon Oct 26 (Gion Tsujiri), one on Flight info. Imported on production after the reader fix below; Ken's
Yazawa ruling re-applied; Oct 15, 26 and 28 summaries rewritten, read and published.
### Fixed
- Wander read both of her Oct 28 plans into the day (two departures, Maruni Toryo at two times, two dinners): the
  "two versions" rule knew only a plan written in one cell. planTableVersions (services/guide/importSnapshot.ts) treats
  two plan tables with the same date as versions and follows the newer; a column per couple becomes each couple's lines
  (Ken & Andy's MIHO Museum morning is theirs), "Together" rows are everyone's, her "you" in their column is Larisa.
- "Enyu-an Kobayashi" (her tab) and "Enyuan Kobayashi" (Dining Resos) were called two restaurants ("Tabs differ").
Backend only, used by the import scripts on the Mac; rides with the next deploy (the server's in-app upload uses it).
SPEC §5 (two versions, a column per couple) updated.

## 2026-10-25 (Sunday evening in Japan) — Papers: open inside Wander, zoom, who sees it, a card when shared

Ken, with a photo of the Baian ryokan's welcome sheet: "Interface messed up? At this screen should be able to zoom in or
change the distribution between self and group. Think through use case" · "If a note added for group alert each person
on next login that the doc is available with a small picture that can expand" · "the current expansion of the paper
image is a dead end with no way to even go back after viewing".
### Fixed
- Tapping a paper opened the bare photo in its own window: in the Home Screen app, no Done, no Back, no zoom. It now
  opens full screen inside Wander (Notes, a day's page, the card): pinch toward the fingers or double-tap to zoom, Done
  or Back closes it, what Wander read under it, **Save or send** (the share sheet). (components/Papers.tsx PaperViewer,
  PictureViewer title/footer/pdf.)
- A pinch in any full-screen picture (her pictures too) zoomed toward the middle; it now zooms toward the fingers.
- A paper with no day printed on it (a welcome sheet, a menu, a temple ticket) went under "No day"; it now goes under the
  day it was kept. Ken's seven such papers are filed that way on production (paper-text-fill.mts).
- Scout saw only Wander's summary of a paper ("the sheet lists the 1F and 2F Wi-Fi networks"), never what it says. The
  words printed on a paper are now kept (trip_papers.text; never a card, booking or passport number, a guest's name or a
  room number) and given to Scout; Ken's 17 papers were read again for them.
### Added
- **Who sees it**, on the paper's screen: Just me · Larisa and me (Ken and Larisa; how theirs are kept) · Everyone.
  Scout: share_paper, keep_paper share. (trip_papers.share; POST /api/papers/:id/share.)
- **Shared with everyone**: each other person's next opening shows a card, "Ken shared a paper", title and a small
  picture that opens full size; Got it / Remind me. Kept back or removed: the card is taken back. (trip_alerts.paper_id;
  services/tripAlerts.ts pendingFor.) "See it or share it" right after keeping one from Notes.
SPEC §9.6, §16 (photos), §19 (privacy), Scout's tools updated.

## 2026-10-24 (Saturday evening in Japan) — Budget: "That's right" takes a checked payment off the box

Ken: "There were only three items that were not shared in the budget, and they're all correct. I don't know how to
remove them from that page. make sure there's a way to remove them, but in the meantime you can remove them."
- Each line in the "not shared — check these" box has **That's right** (anyone on the trip): it leaves the box; its row
  stays, untinted, "Not shared: … owe it all back · checked by Ken". A change of who paid, the amount or who it's for
  puts it back. Logged. Scout: change_expense thatsRight. (trip_expenses.checked_at/checked_by; POST
  /api/expenses/trip/:tripId/:id/right.) SPEC §9 Budget updated. Ken's three marked checked by Ken on production.

## 2026-10-23 (Friday night in Japan) — Budget: shared is the clear default; anything not shared is flagged

Ken: "Folks are sometimes misaligning whether in expense is shared by both parties. Make a shared expense as a clear
default… highlight anything that doesn't shared because it's probably an error. Ask if the intent is unclear." · "Make the
payer color equal the color in the home page. And shared a blue color." The log showed why: today Andy kept four
payments as "for one couple alone" (three for his own couple — not shared at all) under a second row of the couples'
names; Ken changed all four to shared.

### Added
- Scout's one-time note to Andy, Ken's words, in the message card right after his next payment is kept (any path):
  "From Scout", Got it / Tell Scout; only Andy, only once (trip_alerts.to_id and .key; services/tripAlerts.ts
  ONE_TIME_NOTES, afterDoing from services/expenses.ts addExpense). SPEC §13.
- Ken hears how Scout's note went (Ken: "Tell me in an alert when you give andy the message and give me the seconds it
  is open"): a buzz when it's on Andy's screen (POST /api/alerts/:id/shown), and when he answers it, the seconds it was
  on his screen and the button tapped — a buzz and a card for Ken.
- Each phone reports once a day whether it can get the 9 PM question (from the Home Screen icon? allowed? a "No" kept?),
  yes/no only, to the server's log ("[phone] Andy nudge …") — Andy's phones have never allowed notifications.
- Tests and the test copy can never buzz a real phone (empty notification keys; the test copy's phone addresses cleared).
- Scout passes something someone doesn't like about Wander to Ken without asking, and says so (rule 59, tell_ken) — the
  note's promise made true. Each session reads new Tell Ken messages (session-tools/prod-tellken-new.mts).

### Changed
- Budget's add pop-up: who paid in the couple's Home color; "✓ Shared, half each" in blue, already chosen; "Not shared?
  Only <other couple>'s" one tap away, with what it means said and Keep reading "Keep it — not shared". Every row says
  shared in blue or not shared in red-brown on a tinted row; a red-brown box at the top lists anything not shared.
  (pages/MoneyPage.tsx, components/PayNextBadge.tsx partyColor). SPEC §9 (Budget) updated.
- The server refuses a couple paying for themselves alone, with a question (services/expenses.ts). Scout keeps shared
  unless the words plainly say the other couple's, asks when unclear, and names anything not shared in money_so_far.

## 2026-10-21 (Wednesday evening in Japan) — Backroads days summed up from Backroads' plan too

Ken, on Thu, Oct 22's summary ("Her Guide keeps the hours with Backroads and doesn't spell out what fills them"):
"Didn't the backroads pdf give more detail? The day summary odd based on all you know." The summary writer read only her
lines. Now it also reads that day in Backroads' planner (services/guide/daySummaries.ts dayInputs/summaryPrompt), and
says both where they differ. Oct 22 and Oct 24 rewritten by hand from the planner and published (data); days already
past left as they are. No SPEC change (SPEC: a few sentences atop each day).

## 2026-10-18 (Sunday, the Nikko day) — Ken's four asks: Return, Stop, pictures on Next, letting everyone know

Held until Ken and I agree to deploy (Ken: "All can be batched until we agree to deploy. This is to minimize testing and
cost.").

### Added
- Scout's Stop: while Scout answers, the arrow is a Stop; the question goes back into the box, and Wander is told so the
  answer is never saved (POST /api/chat/stop; the answer loop checks it each step). Scout's panel. SPEC §7.5.
- Letting everyone know: tell_everyone and my_alerts (Scout, rule 63); trip_alerts and trip_alert_seen tables; GET
  /api/alerts/pending, POST /api/alerts/:id/seen; the card above the bottom bar (TripAlerts) with Got it / Remind me.
  SPEC §7.7a.
- Pictures on Next: Backroads' stops with photos when nothing timed is left; tonight's hotel photo; a booking's photo on
  the Next card. SPEC §2.4.

### Changed
- Notes (Ken: "adjust notes so I can change after saving… a general note like the latest sake brewery note allowing me
  to add details during the visit… Edit is base requirement"): each of your notes has **Add to it** (your words go under
  the note with the time, "3:05 PM — …") and **Edit** (the whole note in the box, the cursor at its end), first and
  underlined. Scout's change_my_note takes `add` ("add to my sake note: …"). The first wording is always kept. SPEC §9.
- Scout's box on a phone: Return makes a new line; the arrow sends. At a Mac, Return still sends. SPEC §7.5.
- Letting everyone know, Ken's decisions: Scout confirms the words first ("Got it. Here's what I'll send: …"); Remind me
  returns the next day; gone after 3 days or when its moment passes (`until`, trip_alerts.until); looked for whenever
  Wander is on the screen again; Scout's answers carry what everyone was told. SPEC §7.7a.
- Backroads' itinerary is now their travel planner for this departure (data, recorded Oct 18 ~11 AM): Scout says its
  days by date, never "Day 4"; no page numbers for a web page. Oct 23's summary says Backroads' ride and her "hike" line.

## 2026-10-17 (Saturday, ~11:30 PM in Japan) — Scout gives the weather hour by hour, and checks another source when asked

Ken, the night before the Nikko ride, asked the temperature "where we start biking from 1pm to 6pm". Scout said the
forecast had only the day's low and high, guessed the ride's valley "milder", then refused another source: "for
weather in Japan I work only from Wander's forecast".

### Changed
- Scout's get_weather takes hours: each hour's temperature and chance of rain at each of the day's places (or a town),
  the place's height, and how far Europe's and the US forecasts run (services/dayWeather.ts hoursAt). Asked about a
  ride's town (Kanuma), Scout reads it instead of guessing.
- Asked for another source, or to check a weather app or screenshot, Scout searches online and gives both, Wander's
  first; differences worked pair by pair. Unasked, it still gives only Wander's forecast for Japan. Lives in Scout
  (rule 46g). SPEC §7.8 updated.

## 2026-10-17 (Saturday, ~10 PM in Japan) — Notes keeps the box in sight when opened from the evening question

### Fixed
- Notes, opened from Scout's evening question: the box is focused as it's drawn, so tapping it isn't a new focus and the
  hold that keeps the page with the box never started. Ken's first letter threw the page to its foot, the cursor out of
  sight (Oct 17, 9:15 PM). The hold now starts when the box already has the focus, and at a key pressed in it. A scroll
  by hand is still never undone. Lives in NotesPage (frontend). SPEC unchanged.

## 2026-10-17 (Saturday, late evening in Japan) — From the fresh photo check of every day; a note's day can move

A fresh agent looked at all 430 photos on 74 places, every day page: 2 wrong (Kinugawa River's lowland riverbed and
farmland), 1 wrong in spirit (a stranger eating at Shoraian), 2 doubtful (a snowy valley for Irohazaka, a farmhouse for
Café ENSOU). Those five were taken off on production after a look (trip-data/session-tools/photo-drop.mts).

### Fixed
- The photo check leaves out a stranger who is a photo's subject, another stretch of a river, road, trail or coast far
  from where the line goes, and a season that hides the place.
- A Backroads day doesn't show the hotel's photo twice (as their stop, and again as tonight's hotel).
- A to-do marked done isn't shown on the day ("Passed · Reconfirm the La Table… Done — you, Oct 14" sat on Oct 10–14).
- Google's opening hours aren't said on a day already lived ("closed on Wednesdays" under the visit they made).
- "Backroads: Fushimi Inari + Tofuku-ji" looks its photo up by the place, not by "Backroads".
- A saved note can move to another day: Day in its Change editor ("Now for Fri, Oct 16"), and Scout's change_my_note
  takes a day ("that note was about yesterday").

## 2026-10-17 (Saturday, 7:45 PM in Japan) — Notes: the fresh re-check's fixes

### Fixed
- Words typed right after opening Notes from a day page or the evening question, before the box is drawn (slow
  signal), come into the box — they went into the box that held the keyboard up, and were lost.
- A session that began on Notes and went offline found its notes again (it said this phone had none).
- Search finds a note by who wrote it; the chip that shows others' notes reads "From others".
- A note filed under another day says so: "Saved for Fri, Oct 16 — …".
- A citation written out as words in an answer kept earlier never shows.

## 2026-10-17 (Saturday, 7:30 PM in Japan) — Photos on every day

Ken, on Oct 18's page with none: "Why aren't there pictures on the day? Please tell me why then audit every day."
Why: photos went only on lines of her detailed day tab; Backroads' own stops were only in Play; a line naming a place
with no Maps link had nothing to look up by.

### Added
- A day without her detailed plan: each booking, meal, stay, tour and check-in/out line shows its place's checked
  photo, the one Play shows (tap: its photos full screen).
- A Backroads day: their stops are listed on the day's page, each with its photo and length, in place of the one-line
  outline ("Backroads' general itinerary for their Day 2 — Play the day shows each, in their words").
- Tonight's hotel shows its photo on a day without her detailed plan.
- Her plan's lines that name a place with no Maps link ("Confirmed visit with Yosuke Kimura at Bizen KIBIDO") look up
  a photo by the place her words name, in the day's town; Wander's same-place check decides; no Maps link is made from it.
Audit (test copy, every day, two passes): every day but Oct 5 now has photos on its page; Backroads days went from
none to 3–6 lines each.
SPEC updated: §3.5 her stops' photos (photos on every day).

## 2026-10-17 (Saturday, 7:30 PM in Japan) — Notes, from a fresh audit as the travelers

Ken: "If people are going to use notes, the experience has to be easy, fast, seamless, intuitive, delightful. Audit it
as a user… Use a fresh uninformed agent. Use your best judgement without asking me."

### Fixed
- Scout never says someone "hasn't written" or "wrote nothing" about something: it sees only what they've shared, and
  says "nothing they've shared mentions it" (it had told Ken "he hasn't written a note on it" of a private note of
  Andy's). Rule 46e.
- Scout can change one of the asker's own notes — its words, or who sees it — as the note's Change and Share buttons
  do (change_my_note; get_my_notes gives their own notes' ids). The first wording is kept; never someone else's note;
  taking one out stays on the Notes tab. CLAUDE.md §8 chat parity.
- A note kept with no signal stops saying "waiting for signal" as soon as Wander sends it (it said so for 20 s after).
- Writing a note: the day and place in one line, "For Sat, Oct 17, today · Tokyo · change", in place of two
  dropdowns above the box; "Place" for "About".
- Typing while the microphone listens stops the listening (the two ran together mid-word).
- An empty search offers "Ask Scout — it finds a note by what it's about ›".
- Today's page has "✎ A note about today" near its top (the one at the foot stays).
- Opening Notes from the evening question or a day page holds the iPhone's keyboard up from the tap.
- Scout's box says "Listening — tap the mic again when you're done" while the mic listens.
- No "Sources" under a short "In your Notes…" reply; a hand-written citation tag never reaches the screen.
- Home's evening question checks the notes Wander has, not only the phone's copy; "Shared" for "Others'"; no "your
  time" on a note card; a failed Send a copy says to press and hold the words.
SPEC updated: §9.1 Writing a note.

## 2026-10-17 (Saturday, 2:00 PM in Japan) — Scout asks each night, on the lock screen

Ken, on Home's evening question: "It's not even reaching me!"; to a 9 PM notification for everyone: "Yes, build the
request for others"; then: "Ask for notification permission when anyone opens next, e.g., tonight or tomorrow (for
today). At that point ask if you can ask each night. Options: yes, no, ask me again tomorrow."

### Added
- At 9 PM in Japan (10 PM when your plan has a line from 7:30 PM on), once a night, to each phone that allowed Wander's
  notifications: "Scout asks · Anything worth remembering from today? A line or a page, kept word for word." A tap
  opens Notes for that day. Not on the trip's last day or a day you fly; not when you've already written about the
  evening (a note about today after 6 PM, or one from the evening question). services/eveningNudge.ts.
- Home, on the next opening during the trip, on a phone that hasn't decided: "Can I ask you each night what's worth
  remembering from the day?" — Yes (the iPhone's own box), No (final), Ask me again tomorrow. One ask per visit. Its
  yes also lets Scout's answers buzz the phone, and it says so. components/EveningNudgeOffer.tsx.
- Scout: "Select" beside Copy under each answer (Ken: "I see the copy button for a scout message. Can you add a select to
  copy parts"). It opens the answer alone, full screen, in a box that can't be changed: press and hold, drag the handles,
  Copy; "Copy all"; Done or Back closes it. In the panel a long press had "tactile feedback but doesn't actually select
  anything" (Oct 4). components/SelectText.tsx.

### Fixed
- Home's evening question no longer goes away for the day because of a note written earlier in the day (Ken writes
  notes most days, so it never asked him); a note from the question itself, or one kept after 6 PM, still does.
SPEC updated: §9.1 Writing a note (Scout asks each night).

## 2026-10-17 (Saturday, 1:00 PM in Japan) — Second fresh check: her tab's old map off the swapped day

### Fixed
- A day that follows another list of hers no longer offers "See her map from this tab", her Apple Maps guide for the
  day, or her tab's map of the day at the top or in Play — they're the plan set aside (Oct 17's opened Spiral and Louis
  Vuitton at their old times). Days on her tab's own plan keep them.
- The photo check keeps a shop's goods only on its own shelves: every photo must be taken at the place (the On store's
  sixth photo was a pair of On shoes on someone's floor). The On store was checked again on production; I looked at all
  six.

## 2026-10-17 (Saturday, 12:15 PM in Japan) — Fixes from the fresh check of Oct 17

### Fixed
- A place's photos checked again stay on the Google place already found (by its id, never searched again): the re-check
  had moved Onitsuka Tiger's Shinjuku flagship to a small Onitsuka shop in a mall. The check also turns down another
  branch of the same brand nearby. Onitsuka was put back on the flagship on production (photo-repoint.mts) and its six
  photos looked at: the yellow front, the floors inside.
- A day that follows another list of hers no longer offers "Why this plan is on this day" (it explained her tab's plan,
  set aside).
- Her note for a stay no longer shows a part she marked done (Oct 17: "…ASK KENJI TO INTEGRATE THE 2 TOURS AND FINISH
  3:45-4p AT TRAIN — DONE"); Ken (Oct 14): "if it is done or out of date, you don't show it".
- Scout quotes only the few of Ken's words for the day that answer the question.

## 2026-10-17 (Saturday, midday in Japan) — Up to six checked photos for every place; La Table for Robuchon

Ken (Oct 17), on Play's Robuchon dinner with no photo: "I would expect four to six pictures of the restaurant and food";
then "Add to my documentation agreement with your plan that would then apply to the Robichon restaurant as well as the
rest of Wander. And yes, we're at la table."

### Changed
- Every place's photos: Google's up-to-10 are each looked at; only the ones that show the place (its room or food for a
  restaurant) are kept, best first, up to six. Phones are only ever given checked photos — before, the full-screen
  photos showed four of Google's six that were never checked. Places checked before are checked again once, one at a
  time, in the background (services/placePhotos.ts freshenPlaces).
- A line whose place is her booking's ("her booking for it: LeTable de Joel Robuchon - 1F") is checked as that booking:
  Sat Oct 17's dinner shows La Table's room and five of its dishes. "Her tabs differ" stays on the line.
- A "no" is searched once more by her line's own words, and asked again after a day, not a week.
- The check: a food hall inside a department store counts as the store (Mitsukoshi Ginza's depachika now has photos).
- Today's line that stands out: the best photo wide and the rest small beneath; each opens the full-screen photos at
  itself. Play: each moment shows all its checked photos, 2 s each (the pace its two had); the credit follows the photo;
  after a pause it goes on from the photo showing. "N photos" counts checked photos only.
- Phones drop their earlier photo lists once (wander:place-photos:4).
SPEC updated: §3.5 (what's now stands out; her stops' photos; a day that follows another list of hers — the entry
below), §3.7 Play (all its checked photos).

## 2026-10-17 (Saturday, 11:00 AM in Japan) — A day can follow another list of hers

Ken (Oct 17), sending Larisa's Google Maps list "Tokyo Day 3": "Adjust this day on wander to reflect these places.
Remove existing wander places not on the Google map. (Ie, treat as a replacement set). If order is not clear pick an
order that makes sense and we can use the day plan without trusting "next." Robichon is last".

### Added
- A day's plan can follow another list of hers (day_plan_swaps; services/guide/daySwaps.ts). Her tab's lines for that
  day are hidden in Wander, never deleted; her list's places stand in their place, in Wander's order, untimed; lines
  she named to keep follow them (the dinner). Her sheet and Wander's copy of it are untouched; a new Guide copy doesn't
  undo it. Applied wherever a day's lines are read: the day page, Home, Play, Next, Scout, the day's summary.
- Sat Oct 17 follows her "Tokyo Day 3" list: Onitsuka Tiger Shinjuku → Muji → Shinjuku Takashimaya → Takashimaya Times
  Square → mont-bell → Ginza Natsuno (Omotesando) → On Cat Street → Shibuya Crossing → the 6 PM Robuchon dinner. Each
  line shows only her list's word for the place (its kind); each Maps search was checked to land on her pin. Wander's
  straight-line distances between her pins go to Scout, said as Wander's.
- The day's plan heading says "From her Google Maps list "Tokyo Day 3"" (no link to her sheet, which doesn't hold it).
- Scout: the day's plan is her map list, Ken's choice; what was set aside, and that her list's places have no times.
SPEC UPDATE NEEDED: §day screen (a day following another list of hers).

## 2026-10-16 (Friday, 11:30 PM in Japan) — Home's Budget line: the next action only

Ken (Oct 16): "people do not want to be reminded how much they've paid. They simply want to understand the next action,
which is who pays next and what the difference is."

### Changed
- Home's Budget line: "Budget: ¥204,090 shared so far" is gone; it reads "Who pays next: KL Ken & Larisa · ¥23,475 to be
  even" ("Budget: nothing kept yet" before anything is kept). Replaces Ken's Oct 15 "shows the total". SPEC §2.1.
- Scout: "who pays next?", "where are we on money?", and its line after keeping a payment, say who pays next and what
  they'd pay to be even — never the totals unless asked. Rule 61.

## 2026-10-16 (Friday, 11 PM in Japan) — The Budget leads with who pays next

Ken, marking his Budget page: who pays next — "Yellow: top importance"; the "Plus … alone" line — "a result. Not a top
line topic"; the shared total — "not at top. A reminder of spending money which is not what to emphasize. Bottom of
page."

### Changed
- Budget page: at the top, "Who pays next", the couple in large type with its badge, then "To be even now, … would pay
  … ¥…". "¥… shared so far." and the "Plus … paid for … alone" line sit together, small and quiet, at the foot of the
  page under every entry, above Log. Home's Budget line is unchanged (Ken, Oct 15: "a button on the homepage that
  actually shows the total"). SPEC §Budget.

## 2026-10-16 (Friday night in Japan) — Receipts on the Budget

Ken (Oct 16, with his taxi receipt): "We need to be able to take pictures of receipts and add them and simply note who
paid for them and have the option of adding what the item is. This is a good example and it is real. It was paid for by
Ken and Larisa, so you can use it for both testing and functionality."

### Added
- Budget, "+ Add entry": "📷 Photo of the receipt" beside the heading (Take Photo, Photo Library or a file). Wander reads
  the grand total and what it was for ("From the receipt: ¥5,200, Taxi. Check it, then tap who paid."), and its day; who
  paid then waits for a tap (neither couple picked — the one already picked read as taken from the receipt; fresh
  tester), Keep. The photo is kept with the payment (Remove before keeping; "📷 Take another photo", which replaces what
  the last photo filled in — words typed by hand stay). No total found: "Wander couldn't find a total on it. If it's a
  receipt, type the amount; the photo is kept with it." No card number ever goes into words. Data: expense_receipts
  (the picture, beside its payment). SPEC §Budget.
- A payment with a receipt shows "Receipt" on its line, for all four; it opens the photo full screen ("Done"). In its
  Change pop-up: "See the receipt".
- One kept by typing gets its receipt later: its Change pop-up has "📷 Add the receipt's photo" (who kept it, or Ken) →
  "✓ Receipt kept with it: …", the amount untouched; the Log says "Added its receipt (¥…, couple): what · who". (Larisa
  kept tonight's ¥5,200 taxi by typing; Ken had the receipt.) With one kept, "📷 Replace the receipt's photo" sits
  beside "See the receipt" (a wrong picture couldn't be undone); the Log says "Replaced its receipt". A few bytes that
  aren't a photo are refused.
- Scout: a receipt photo with who paid ("Ken and Larisa paid this") is kept with add_expense receipt: true — the photo
  kept as its receipt; never a card number read out.

### Changed
- The add pop-up's hint is one line ("Or tell Scout: “We paid ¥8,000 for lunch.”") so Keep stays above the keyboard.

## 2026-10-16 (Friday evening in Japan) — What Wander costs to run and to change; the last small items

Ken (Oct 16): "Please do a complete audit on architectural changes to reduce the variable cost of running and editing
wander… No other change to functionality." And: "Do the small cleanup items you mentioned above so that you have no
outstanding items."

### Fixed
- Scout: a long answer could be cut off. Scout's model thinks by default, and its thinking counted toward a 4,096-token
  cap; the cap is now 16,000 (billed only as used).
- Budget: "Kept after all: …" when a Keep closed before Wander answered lands after all; "Already kept: …" when the same
  payment is typed again (the phone's own retry still says "Kept"); "Removed: …" without a tick; in the Log, someone who
  can't put a payment back sees who can ("Julie or Ken can put it back.").
- Maybes: no tab for a city with nothing left on its list, or whose days are over (Osaka, Nagoya); "added by you" on your
  own day chip; the filter rows fade at their right edge while more is off to the right.
- Maybes: the city you're in today always has a tab and opens first — in Nikko and Izu, with no ideas of hers, Maybes
  opened on Kyoto and a maybe went on Kyoto's list (fresh tester).
- Today: the "Now / Next · … ↓" line under the summary wraps to two lines — "DINNER RESERVATION: UN…" cut the name off.
- Budget: "✓ Kept / Changed / Already kept" stays 8 seconds (4 was easy to miss in a taxi); the Log's "Changed …" lines
  say what the payment was for, as the others do.

### Changed (nothing people see)
- Scout reads her Guide in a fixed order, so a maybe taken off and put back no longer rewrites Scout's cached Guide.
- Photos: a place's or a city's photo is taken from the phone's saved copy (its address names the photo); Google's
  static maps likewise. The 640-wide photos fetched to choose a place's photo are kept to show it. A city's chosen photo
  (or "none fits") is kept in the database for the week — a restart fetches that one photo, not a search and up to five
  judged by Claude (data: city_photo_picks). Failing background photo and hours checks retry at most daily / six-hourly.
- Database rest: Ken's rail sheet is checked from memory each minute and read only when due, resting while nobody has
  used Wander for half an hour (the first question after waits up to 3 s for a fresh read); her Google map is written
  only when it changed and read only while Wander is in use; the Maybes tab's dot (off) asks nothing; a hidden day page
  stops asking for the storm watch; your own photo's "not changed" no longer loads it; 15 s allowed to wake the database.
- One file for the libraries, unchanged between deploys, so a phone re-fetches only Wander's own code.
- Editing: test servers run without production's background jobs (--warm to keep them) and can stub Scout
  (--stub-scout); docs-only commits don't deploy (railway.toml); production walks skip Google's map; CHANGELOG entries
  before October moved word for word to CHANGELOG-before-2026-10.md.

## 2026-10-16 (Friday afternoon in Japan) — Budget you can trust; Put it back; Maybes; one way to the phrases

Ken (Oct 16): "Please confirm I can trust the financial tracking. There will not be errors. There will not be omissions.
Nothing will be forgotten, and the math will be correct." Then, on "Nothing is lost": "can I assume that means the data
can be brought back into the live flow". And: "fix the Maybes"; on Phrases, one way in.

### Fixed
- Budget: a payment kept twice when its reply was lost on a weak signal ("That didn't save", Keep again). Each Keep now
  carries a one-time tag; the same tag again is the same payment. Data: trip_expenses.client_key (unique). With no
  answer the phone asks once more by itself. If that fails too it says so truthfully ("Wander didn't hear back, so this
  may or may not have saved. Tap Keep it again when you have signal. It won't be kept twice."). From the moment Keep is
  tapped until Wander answers, the phone keeps the tag for those words (on the phone, so it lasts through closing
  Wander); the same payment typed again — after Cancel, or after reopening — is still one payment. A Keep that hangs
  says after six seconds "Still waiting for Wander to answer. You can keep waiting, or Cancel: if it got through, it
  shows in the list, and typing it again won't keep it twice."; if it lands after Cancel, the same words for ten more
  minutes are that payment, and the late answer no longer closes a pop-up opened since (fresh testers). SPEC §Budget.
- Budget: "✓ Kept: …" says what it was for, as Removed and Put back do.
- Maybes: on its own day, a maybe put on that day was folded under "Earlier"; it now stays in view, badged Today.
- Budget: the Log and "✓ Removed: …" now say what a payment was for ("Removed ¥2,000 (Ken & Larisa): coffee at the
  station · Larisa") — which ¥2,000 to put back wasn't clear (fresh tester).
- Maybes: a maybe put on a day showed "Today" beside "Sat, Oct 17 · added by Julie"; the day it's on now decides.
- Budget: payments matched to their couple by its people, not the spelling of its name — "Julie & Andy" and "Andy & Julie"
  are the same couple. Before, a new copy of her Guide naming them the other way round would have dropped every payment
  kept under the old spelling from the sums, unseen. The couples are also read from her Guide in a fixed order, and if a
  copy named fewer than two, the couples already in the Budget still count.
- Budget header: "Plus ¥6,790 paid for one couple alone" when it was ¥4,810 for Ken & Larisa and ¥1,980 for Julie & Andy;
  now each couple is named.
- Maybes: × asked "Remove this maybe? / Take this off…" at the foot of the card, often behind the tab bar ("nothing
  happens"). × now takes it off at once and "Put it back" stands in the card's place.
- Maybes: a maybe taken off the list stayed on the day it had been put on. It now leaves that day's page (and Scout's
  view of the day) while it's off, and comes back with Put it back. The line says so: "… is off Tokyo's list and off
  Sat, Oct 17 for everyone."

### Added
- Budget **Put it back**: beside "✓ Removed: …" right after a removal (12 seconds), and on the removal's line in the Log —
  for whoever kept it, or Ken. It counts again exactly as before; the Log says "Put back ¥… · who". Scout:
  put_back_expense (money_so_far now lists what's taken away). SPEC §Budget.

### Changed
- Maybes: a maybe or one of her ideas whose every day has passed isn't shown (Ken's rule: "if it is done or out of
  date, you don't show it").
- Phrases: one way in, the bar's 日, now with "Phrases" under it (a size smaller than the tabs' labels; it fits at 375,
  393, 402 and 440 pt). The labelled "日 Phrases" at the top of Next is gone (Ken: "Why are phrases now in the upper left
  and bottom right?"). How Wander works and Scout say where it is. SPEC §10.

## 2026-10-16 (Friday, 9:30 AM in Japan) — What's now stands out on today's page

Ken (Oct 16): "In any daily itinerary, be sensitive to current timing in particular way: imagine the full orientation being
visible but the 'now' gets more prominence, e.g., 1-2 point larger text, color change to deep maroon, picture evident,
other best practice. So that exact page changes as hours pass on what pops out. What pops is likely identical or closely
related to what the 'next' button does."

### Changed
- Today's day page: the line that's under way — or, until it starts, your next — stands out: a deep maroon edge and wash,
  its title two points larger in maroon, and above it "Now" or "Next · in 50 min". The rest of the day stays in view;
  lines already past stay quieter. It moves down the day as the hours pass, on the same line Next reckons, on a day of
  her plan and on any other (a Backroads day: the 8:30 meeting). A day that isn't today has none. SPEC §3.4.
- Under the day's summary, today: "Now · Kappabashi Dougu Street ↓" (or "Next · in 50 min …"), a tap down to that line —
  it was one or two screens below the summary, so on opening "now" couldn't be seen (stability walk). It reads the line
  marked on the page, so it never names another.
- The line that stands out shows its place's two checked photos side by side; every other line one (Ken: "one or two
  more visuals to that prominent now that then go back to only one picture when the next itinerary item becomes the
  prominent now").
- A meal under way counts as now, as Next reckons it (two hours from its booking's start): at 7:30 PM on Oct 16 Next said
  "Now · Une Immersion" while the day page marked nothing, her 7 PM line having no end time (stability walk).
- **Next is just next** (Ken: "Next should just be next. It shouldn't then scroll to the equivalent of what is on the
  today tab"): what's now and what's next — each with its place's photos (one or two) and Maps, Next with Walk / Train /
  Taxi — then "All of today ›". The day's list, photos and notes are Today's. Tapping "Now, in Larisa's plan · …" opens
  Today at that line. SPEC §2.

### Fixed (stability walk 2)
- Next at dinner: "Now · Une Immersion, booked for 7:00 PM" had no photo and no Maps; the only Maps on Next went to the
  hotel. It now shows the restaurant's photos and "Maps ↗" to its address, and tapping it opens Today at that line.
- "Now · … ↓" scrolled the line to the very top, with "NOW" and its time behind the sticky header; it now stops clear of it.
- Budget: "Plus ¥5,000 paid for one couple alone" now names the couple ("…for Ken & Larisa alone") when every such
  entry is for the same one. SPEC §Budget.

## 2026-10-16 (Friday morning in Japan) — Today in the bar, where Maybes was

Ken (Oct 16): "Replace 'maybes' with 'full itinerary for today.'"

### Changed
- The bottom bar's second tab is **Today** (a calendar): today's full day page — her plan by the clock with each place's
  photo, its map, and Play the day. It opens the traveler's own today (Japan's date once landed, from the Guide the phone
  keeps; Japan's date on a first open), and is lit there. "Today" fits the bar; "Full itinerary for today" doesn't.
- **Maybes** moved to a row on Home, "Maybes ›", under "To-dos and deadlines" — the group's maybes and her ideas stay one
  tap away; Home's line about something new on Maybes stays. The tour, "How Wander works", and Scout's and the ideas
  helper's picture of the app say so. SPEC §1 (the bar), §5 (Maybes).

## 2026-10-16 (Friday, 9 AM in Japan) — Budget: who it's for; Log

Ken (Oct 16): "Change 'history' to 'Log' and put at bottom (it's an admin log, only for me or moments of audit)". And:
"Julie pays 5000 yen for jacket to help Larisa but that jacket is not split, it is just Larisa's… Split should probably
be an option generally also with split as default and either as full owner of item."

### Added
- Budget: each entry says who it's for — "Shared, half each" (chosen unless changed), or one couple alone. Paid by one
  couple for the other alone, the other couple owes it back in full; paid for one's own couple alone, nothing is owed.
  Who pays next and "To be even now" count both. "¥… shared so far" counts only what's shared; "Plus ¥… paid for one
  couple alone." says the rest. The row says "For Ken & Larisa alone · Ken & Larisa owe it back in full". The Log says
  who it was for, and any change of it. Scout: "the jacket was just Larisa's" keeps or changes it that way. New column
  trip_expenses.for_party. SPEC §9.9.

### Changed
- Budget's "History" is "Log", a quiet link at the foot of the page.

## 2026-10-16 (Friday morning in Japan) — More of the trip in pictures; Play moves on by itself

Ken (Oct 16): "integrated photos are great but don't change the essence of a wall of text that much… 50-100% further";
"Play day should auto advance after a few seconds… Maybe even first change after only 2-3 seconds to teach users about
auto before they tap then slow to 5 seconds for rest. Try hard to have targeted accurate photos… Increase to two photos
in play day only (not on main page)."

### Added
- Home: each of today's lines of her plan shows its place's photo, small at the line's end — the same checked photo the
  day's screen shows (one reading of where a line is, now in lib/linePlaces.ts for both). Next's box shows its place's
  photo on its right side, fading into the box; the box keeps its size, so nothing below moves as photos come
  (measured: the photos add 0.003 to Home's layout shift).
- Play moves on by itself: the first time after 3 seconds, then every 4 (5 at first; Ken: "with more photos, auto
  advance can be 1-2 seconds faster"); the bar at the top fills for the moment showing.
  It waits while a finger rests on the screen, while a moment's full words or its photos are open, and while Wander isn't
  on screen; it stops at "That's the day." and never goes into the next day by itself.
- Play: a second photo of a place, where one shows it too, fades in halfway through its moment, with its own credit.
  Wander's photo check now looks at a place's first five photos and names the best and a second, clearly different
  view (never a menu, sign, receipt, car park or selfie); places checked before today are looked at once more, in the
  background, from the photos already found. A place whose first photo changes gets a new address, so no phone keeps
  the old one under the new credit. SPEC §3.7.

### Known, not this batch
- Home's own layout shift on a first open is over 0.1 on the test copy (0.12–0.17), with or without photos: the "Opening
  today…" card and what's below it moving as the card fills. To look at separately.

## 2026-10-16 (Friday, 8:30 AM in Japan) — Budget rows; one request where there were ten

### Changed
- Budget: each entry you may change is itself the button, with a "›" (no "Change" under every entry — Ken: "Changing
  every button wastes a lot of space"). The couples' totals line is gone; who pays next and "To be even now…" stay (Ken:
  "why do we need to repeat the information?"). SPEC §9.9.
- The same read asked for by several parts of a screen at once is one request, its answer shared for 3 seconds (each
  part gets its own copy); any save, and any change pushed from the server, forgets them. Home asked for the trip 10
  times; now once per screen. Measured on the test copy: 124 → 104 requests for the same walk (most of the rest are
  photos the phone keeps for a week).

## 2026-10-16 (Friday morning in Japan) — Budget: Change, History, and the add pop-up

Ken (Oct 16): "Ok to not require the reason to pay (stay optional). But then add edit button to budget page to go back
and add reason, change total, or change payer with a pop up, or remove item, or from that page add an entry including the
pop up and keyboard for money with tiny pop up for dollars yen (yen default). Add log history button adding date, person,
action only for checking details later." And: "Please add the individuals user who made change at end of record."

### Added
- Budget: "Change" on each entry (for whoever kept it, and Ken) opens a pop-up with the couple who paid, the amount, ¥ or
  $, and what it was for, plus "Remove this entry" (asked first; removing hides it, never deletes). "+ Add entry" opens
  the same pop-up with the cursor in the amount (the number keyboard) and ¥ chosen. The pop-up sits near the top of the
  screen, above where an iPhone's keyboard comes up.
- Budget: "History" lists every add, change and removal, newest first: the day and time, what was done ("Changed ¥2,150 →
  $15"), and who did it at the end of the line. Removals from before History began (Oct 16) say who wasn't recorded.
  New table trip_expense_logs. SPEC §9.9.
- Scout: "the taiyaki was actually ¥1,800" changes that entry (change_expense), with the same people allowed; it never
  adds a second one. Asked on the test copy: it changed the entry, History says Julie.

### Fixed
- Sign-out's question sat under the bottom bar (its buttons hidden when it also warned of an unsaved note; user-ken4): the
  page leaves room for the bar and the question scrolls clear of it. It also says when words waiting in Scout's box go.
- The bar's 日 lines up with the tabs' icons (centred, it was cut off when the bar slides down on scroll).
- Oct 18's check-out reasoning puts her line's name in quotes ("“Meet Backroads, Courtyard by Marriott Tokyo Station” is
  at 8:30 AM, so check out before then"); the comma in the name read as garbled grammar.

## 2026-10-16 (Friday morning in Japan) — Round Four of the Real-User Runs

### Added
- A Backroads day's page says what their itinerary holds, under "The day with Backroads": "Backroads' general itinerary
  for their Day 1: Shuttle to Kanuma (2 hours) · Lunch at a local café · Up the valley toward Nikko (13 or 26 miles by
  bike) · … Play the day shows each, in their words." The ride and the stops were only inside Play ("If I'd only
  scrolled the day page I'd think Sunday was a bus day" — user-andy4). Her own check-out, meeting and dinner stay in
  the list below. SPEC §3.7.

### Fixed
- Scout named Julie's oldest note of the day as "the most recent one" when she asked whether Andy could see the note
  she'd just dictated, and offered to share it (user-julie4) — a yes could have put the wrong private note before the
  trip. Scout's list of notes now says it's newest first and when each was kept, to the minute; it never offers to
  share or un-share a kept note (that's the note's own "Share with the trip" on the Notes tab, which it points to) and
  never keeps one again to share it. Asked again on the test copy: it names the tea-house note, says it's just hers,
  and on "share it with everyone" says where to do it; nothing was shared.
- Scout's Sources: "Ken and Larisa still pay next" is listed as from the trip's Budget (a sentence with no figure was
  "Scout's own words").
- A saved note says "Saved — 23 words, every one kept" (it called typed words "spoken" when the note began spoken).
- The Safety tips card waits for the person's own setting before showing (on a fresh phone it flashed up and went for
  someone who'd put it away on another phone).
- The server's limit on requests per address goes from 200 to 1,000 a minute. One person browsing makes about 250 a
  minute (photos count), and four phones on one hotel Wi-Fi share an address; past the limit, pages lose pieces with
  "Too Many Requests" (seen on the test copy, user-julie4). Scout's own limit is unchanged.
- Play: her dinner line says it's hers ("Your Guide: “Ritz Carlton - Japanese Dinner”", "Larisa's Guide: …" to the
  others), as the 8:30 meeting's does; its title was her words with only Backroads' quote under it (user-larisa4).

## 2026-10-16 (Friday, early morning in Japan) — Round Three of the Real-User Runs

### Fixed
- Play on Oct 18: the check-out moment said only "The hotel's own check-out time is 12:00 PM", which a skimmer read as his
  deadline on the morning they meet Backroads at 8:30 (user-andy3). It now says first "Check out in time for Meet
  Backroads… at 8:30 AM", as the day's card does, then the hotel's own time.
- The end of Play says "Play tomorrow" only when the day played is today; from another day, "Play the next day".
- A booking's looser dress code says so: "Her booking at … gives a looser dress code: “…”" (it said "asks less").
- Photos from the day, with none yet: the line under "Share the ones I add" follows the box ("The ones you add are
  shared with the trip" / "…are just yours"); it said "Just yours unless you share them" with the box ticked.
- Ideas for Wander: Scout's helper knows Next already shows Google's opening hours and the morning's check-out, so it
  doesn't suggest them.
- Talking into a note or Scout's box: words typed while Wander listens were wiped by the next spoken phrase (Julie typed
  " (Yanaka)" between two phrases; user-julie3). What's typed or corrected while listening now stays, and only what's
  said after joins it; after the iPhone's pause, one period between, never two.
- Budget: "+ Add entry" opened before the two couples had loaded showed no couples and said "Which couple paid?" with no
  way to answer. It says "Getting the two couples…" and Keep it waits; choosing a couple clears that line.
- The city's arrival photo no longer appears over a day someone has already scrolled down (it's drawn when the day's
  data comes, which can be seconds after the day opens).
- Oct 18's check-out, on the day's list, its card, Home and Play: "Meet Backroads, Courtyard by Marriott Tokyo Station
  is at 8:30 AM, so check out before then. The hotel's own time is 12:00 PM." Wander's reasoning reads as reasoning,
  and her screenshot's source line sits under her own 12:00 (user-larisa3: "Check out in time for…" over "From your
  Guide — a screenshot…" read as her sentence). Replaces this morning's "Check out in time for…" wording.
- Play: a Backroads moment whose title names two sentences' worth quotes both ("An art tour, the onsen or a massage"
  had only the onsen sentence; 4 of 39 moments change). Her 8:30 meeting and her dinner have their Maps link in Play,
  as on the day's page.
- Scout: says "your Dining Resos tab" to Larisa, never "her" (Wander's own notes say "her … tab"); offers to take a
  payment away only when the asker may (it offered Larisa to remove Andy's repeats, then couldn't).
- Signing out clears Home's kept copy (it named the last person as the trip's owner and planner until the next sign-in)
  and the phrase card's list (user-ken3). With an unsaved note on the phone, sign-out asks first: "Your unsaved note
  on this phone goes too. To keep it, save it in Notes first." The question comes into view (Ken's Settings grows a
  second after opening and had pushed it off-screen). The note about getting back in says which link: "the one you
  first opened Wander with".
- The photo viewer says "Keeping it just for you…" / "Sharing it with the trip…" while that's on its way (on a slow
  signal the tap showed nothing for seconds). Play's countdown says "in 1 hr 15 min", as Next does ("1 h" before).
  "How Wander works" says "AJ for Julie & Andy", as Budget names them.

## 2026-10-16 (Friday, before dawn in Japan) — Round Two of the Real-User Runs

### Fixed
- "Play tomorrow" into a Backroads day opened the day without playing (user-andy2, Oct 17 → 18 and 18 → 19). The day
  drew once with the day before's answer about Backroads' moments, opened a Play of her lines, and lost it when its own
  answer came. The answer now knows which day it's for.
- The photo viewer: a tap on a photo's right side goes on, its left goes back, as in Play (only a swipe worked); its
  words sit on a darker backing. The story shows a photo's caption under it. Play says a booking once (not "7:00 PM ·
  Une Immersion" again under her 7:00 dinner line). Ideas: "Cancel" (not "Not now", which is also a status), and no
  double space after "I wish Wander…".
- The phrase card opened without the trip's added phrases — Julie's allergy line came ~5 s later, with nothing to say it
  was coming, and never with no signal (user-julie2). The server asked who may remove each phrase one by one (18 round
  trips); it asks once now. The phone keeps a copy, so the card opens with them, with or without signal.
- A day's line opened from Home could still slip under the header as the day filled in above it: it's placed again for
  the first second and a half. Its card offers "Directions ↗" (Google Maps, from where you are) beside the map search
  for today and days ahead.
- The story marks your own private notes "You · just you" (Julie: "Did my private note just go into everyone's
  story?" — it shows only in yours). Asking whether someone is the trip's organizer no longer logs an error on every
  other phone. The city's arrival photo says "Tap to continue". Note day links 44 points.
- Scout's Sources: figures that come from Wander's own records — the trip's Budget, the trip's photos, your notes —
  are listed under "From Wander's own records" with which one, not as "Scout's own words — no source" (user-larisa2: a
  correct Budget answer looked unsupported).
- Day summaries for Oct 16–29 rewritten and read before publishing: no stock phrases ("anchors the evening" was on
  three days), "her Guide" not "her lines", Oct 17 names both Robuchon restaurants (her plan's Gastronomy, her booking's
  La Table on the first floor). The summary instructions now ask for the thing itself (user-larisa2).
- Play: a Backroads moment quotes the sentence its title names ("Lake Yumoto and Yudaki Falls" showed Backroads'
  opening line about Lake Chuzenji); a check-out moment says the hotel's own time. The to-dos page is titled "To-dos
  and deadlines", as Home names it; a free-cancellation window reads "Booked under" and the name on the booking, not
  "Ken's to do" over "Nothing to do unless plans change". "Got it" on the safety note is 44 points.
- Signing out left the phone's note of whether the last person was the trip's organizer, so Ken, signing in after Andy,
  was told by Scout to start a message "Tell Ken" (user-ken2). Sign-out clears it with the rest.
- The tour (Show me around) and the Guide page's help name Budget and Google Maps (they still said Actions and Apple
  Maps). Settings' rail sheet line gives the later of when Wander last read it and last looked; the sign-out note
  mentions Face ID only on a phone where it's set up. Profile links to Settings for signing out, and opens "What Scout
  knows about you." (no "to help make every trip better").
- Play on a Backroads day: the cover says "Backroads' general itinerary for their Day 1, with Larisa's Guide's own
  lines…" (no page number; to Andy and Julie it names whose Guide, "Your Guide" to Larisa). "Less" under Backroads'
  words is 44 points wide. Settings' switches are 44 points tall to the touch. "Check out in time for … at 8:30 AM"
  drops "(Wander's reading of the day)".

## 2026-10-16 (Friday, early morning in Japan) — What Four Real-User Runs Found

Ken (Oct 16): "create 4 serial fresh agents to emulate your real users… Fix bugs and confusion reports. Deploy. Rerun
tests until clean." Scenarios and measures written first: trip-data/users4-rubric-2026-10-16.md.

### Fixed
- Scout said "I can't see any photos from Andy for last night" while his shared, captioned photo was there (Julie's
  run). Scout now reads the photos the asker can see — who, when, the caption, shared or just theirs — never anyone's
  private one, and never says there are none when there are.
- Sharing one photo in the viewer turned "Share with the trip" on for everything added after (Andy's run). The box when
  adding is the only thing that sets it now; it reads "Share the ones I add" (beside someone's photo, "Share with the
  trip" read as if it might share what's already there).
- Nothing led to the trip's story during the trip (Julie and Larisa got stuck): Home has "The story so far ›".
- Backroads' words under her own lines ("Ritz Carlton - Japanese Dinner" over "This evening we meet…") read as hers:
  there they're introduced as "Backroads: “…”", and every Backroads moment has "Backroads' words" (one long sentence was
  cut at three lines with no way to read it). Play's cover note says it's about the moments that follow, not the summary
  above it. The Oct 18 meeting moment no longer shows the Courtyard's guest room (they meet in its lobby).
- "Check out before 8:30 AM" sat under her screenshot's source as if hers (it says 12:00): now "Check out in time for
  Meet Backroads at 8:30 AM (Wander's reading of the day)".
- Play's "tabs differ" for Robuchon only quoted the other name at the same time; it now says the plan line's note, which
  names the booking ("her Dining Resos tab's booking at this time is 'LeTable de Joel Robuchon - 1F'").
- Next now says Google's hours when her time runs past them ("…start at 10 AM" for a 9:00 Kappabashi), as the list does.
- Tapping a line on Home (tonight's dinner) no longer opens the day under the city's full-screen photo, and lands with
  the line's name and time below the header, not under it.
- The AJ/KL badge also sits beside "Who pays next" on Home and the budget page, so the bar's letters explain themselves.
- To-dos: "Nothing named for you right now", and a list under a heading of hers reads "Under “LT actions” in your Actions
  tab"; opened, its items no longer say where they're from three more times. Budget's confirm: "Remove it" / "Keep it".
- "Time from the Tokyo Day 2 Kappabashi & Akihab tab." → "The time is from her Tokyo Day 2 Kappabashi… tab."
- Scout's replies to ideas: a current picture of Wander (Budget, photos, Play every day), each source named right
  (Backroads' words aren't hers), and never suggesting what's already there. Phrase-card choices are told apart in plain
  words, not labels. Taps under 44 points made 44.

## 2026-10-16 (Friday, just after midnight in Japan) — Dictation Keeps Going, the Screen Stays On

### Fixed
- Ken (Oct 15): "When dictating a note or message to scout, wander seems to time out and iPhone sleeps while
  dictating." Two causes. An iPhone ends a recording on its own after a pause; Wander's mic then stopped, and let the
  screen sleep. Now it starts listening again for the same person, the words heard so far kept in front, until they tap
  stop (never when they've stopped, when Wander is in the background, or when the phone keeps ending it at once).
  "I'm not hearing any words yet" shows only before the first word. And the keyboard's own microphone is the iPhone's,
  so Wander wasn't told anyone was dictating: now the screen stays on while any box in Wander has the cursor and words
  are coming, and may sleep again when the box is left or after 3 minutes with no new words. Where: Scout's mic, Notes'
  Talk, and every text box.

## 2026-10-15 (Thursday, midnight in Japan) — Map Links Open Google Maps

### Changed
- Every map link Wander makes opens Google Maps: "Maps ↗" on a day's lines, Next's "Find in Maps" and its Walk / Train /
  Taxi, the airport-to-hotel route, Play's Maps, and Scout's directions (now one button, Google Maps). Larisa's own
  Apple Maps search links in her cells open the same search in Google Maps; her Apple Maps guides (maps she made in
  Apple Maps) stay Apple's. Ken (Oct 15): "Apple Maps sent us to the wrong place for dinner tonight. Putting address
  into Google Maps went to right place. Please have the map link go to Google Maps if you can." Wander's links for that
  dinner all held her booking's own address ("Yakiniku Yazawa Tokyo, Toin Yaesu Building 1F, 5-10 Yaesu 1-chome…");
  Apple Maps read it as somewhere else. (Her day plan called it "Yakiniku Yazawa Tokyo (Ginza)"; the booking is in Yaesu,
  by Tokyo Station. Every other booked meal ahead was checked: each address agrees with her plan's area.) Place photos
  are found by the same words as before. SPEC UPDATE NEEDED (maps, directions).

## 2026-10-15 (Thursday, near midnight in Japan) — Budget in the Bar, the Total on Home, Read Aloud on iPhone

### Changed
- Budget takes Actions' place in the bottom bar. Ken (Oct 15): "There seems to be no need for the [Actions] button in
  the main navigation menu, so you can replace that with budget". Larisa's to-dos and the Guide's deadlines (what
  Actions opened) open from a quiet "To-dos and deadlines ›" line on Home. Budget's icon says who pays next: "KL" in
  purple when Ken & Larisa do, "AJ" in orange when Andy & Julie do (Ken: "So it will toggle based on who is the next to
  pay, so it can be done in a glance or tapped to see the total. Make the KL version purple. And AJ version orange.");
  a coin when they're even or nothing is kept. A payment kept or taken away, on the page or through Scout, tells every
  open screen quietly, so the icon turns at once on all four phones.
- Home's money line shows the total. Ken: "a button on the homepage that actually shows the total and then has all the
  detail below it. It should show exactly what the item is if it is included in the entry, but can be blank if the topic
  is never added." It reads "Budget: ¥48,200 shared so far", with who pays next under it; a tap opens the budget page.
- The budget page leads with the total ("¥48,200 shared so far"), what each couple paid, who pays next and what would
  make them even; then "+ Add entry", always there (Ken: "should always be another button that says add entry for another
  one to be added then"), which opens the form; then every entry, with what it was for when someone said and nothing
  when no one did. Where: bottom bar → Budget (/money); Home. Scout's map of the app says so. SPEC UPDATE NEEDED (money,
  bottom bar).

### Fixed
- "Read aloud" under Scout's answers said nothing on Ken's iPhone (volume up, no headphones). Safari drops speech asked
  for in the same moment as a stop, and can let go of words still waiting; the voice now starts a moment after the stop
  and each part is held until it's said. On an iPhone the voice also follows silent mode, which Safari can't report, so
  while it reads a line says: "Hear nothing? Silent mode on your iPhone silences this voice too."

## 2026-10-15 (Thursday, late night in Japan) — Play the Day, Every Day

### Added
- Every day of the trip plays. Ken (Oct 15), on Oct 18: "Looking ahead I don't see it every day… I wanted to see Nikko
  and looked ahead at this backroads day. But nothing." Then: "Create play every day. Use what you have from the
  backroads content." Play had needed two or more of her timed plan lines, so Oct 18–24 and the travel days had none.
  The Backroads days now play Backroads' own itinerary (the PDF Ken gave Wander, dated May 7 2026), moment by moment in
  its order: their words exactly ("Backroads' words" opens the whole passage), a short title, the length they give
  ("13 or 26 miles by bike", "1 hour"), and a photo of each place they name (Nikko Toshogu, Cedar Avenue, the
  Kinugawa River, Senjogahara, Toi Beach, the Jogasaki Coast, Nanzen-ji…), each checked by AI to be that place. Her
  Guide's own lines are those moments where she has them: the 8:30 meeting, each dinner (her names for them), the
  check-outs, Saryo Tesshin at 7 PM. Times only where she gives one; Backroads gives lengths. The cover says it's
  Backroads' general itinerary and details can differ for our departure. Two photos stand in for places Backroads
  describes without naming (Ikadaba's wasabi fields; Mount Daimonji, whose lookout Backroads' website names) and say
  so beside the credit. Larisa's Guide agrees with this PDF on hotels and dinners; Backroads' current web page differs
  (another departure) and isn't used. Any other day without her timed plan plays her lines in the day list's order.
  "Play tomorrow" now goes straight into any next day's Play. Where: day pages ("The day with Backroads" / "The day in
  her Guide" ▶ Play the day). Data: the moments sit with Backroads' itinerary in the trip's documents (server:
  GET /api/guide/day-moments/:tripId/:date). SPEC UPDATE NEEDED (Play).

### Changed
- Play's cover says the day's span ("8:30 AM to 6:30 PM") only when its first and last moments have times.

### Fixed
- Your own photos: on a weak signal, the phone showed its saved copy of a photo its taker had just made private while
  it waited for the server (tourist77). It now waits; the saved copy is only for no signal at all. And a day, Play or
  the story left open now drops a photo within seconds when its taker makes it private or deletes it (a quiet live
  update to everyone's open screens, and a fresh look whenever Wander comes back to the front; tourist77). The story's
  whole-trip list is no longer kept on the phone (nothing read it, and it kept copies of taken-back photos); a photo
  still arriving at sign-out is cleared again once it lands; the story's lead photo shows whole over a soft blur of
  itself (a tall photo lost 40% of itself), and its VoiceOver label says whose it is and whether it's just yours.
  tourist78: on a weak signal, Play showed "Ken's photo · 9:00 PM" and its caption over black, from the phone's old
  list, after Ken had made it private. Someone else's photo now shows (in Play, the day's strip and the story) only once
  its picture has come; a list that didn't arrive is asked for again 15 seconds later. Play on a Backroads day waits for
  Backroads' moments before offering itself (it flashed her lines alone on a slow load); the Oct 18 check-out no longer
  says "This afternoon" (it took the hotel's noon deadline as its time); Backroads' words keep their "…" where a sentence
  runs on; two split moments are one each ("Lake Yumoto and Yudaki Falls"; "Nanzen-ji and Eikando, or a climb to a
  viewpoint", so the choice reads as a choice).

## 2026-10-15 (Thursday night in Japan) — Your Own Photos, on the Day You Took Them

### Added
- Each of the four keeps their own photos on the trip day they took them. Ken (Oct 15): "Yes. Value, delight. Not
  gimmicks. Go", to: "let each of you add your own photos to a day… private by default, with a choice to share with the
  trip". Every photo in Wander had come from Google or the city; Andy comes from Instagram. On a day page (today or
  earlier), "Photos from the day": "+ Add photos" (several at once), each filed under the day its own clock says it was
  taken (else the day you're on), shrunk on the phone; "Share with the trip" starts where you left it last time. A tap
  shows them full screen, a swipe for the next; on your own: share, "Keep it just for me", or delete (for real). Shared
  photos play in "Play the day" right after the moment they were taken in ("Next · 1:42 PM / Andy's photo"), whole and
  uncropped, and lead their day in the trip's story. To Scout: send a photo and say "keep this for today" (just yours) or
  "…share it" — a receipt or ticket stays a paper. Nobody else ever sees a photo its taker hasn't shared. Where: day
  pages, Play the day, /story, Scout (keep_photo, rule 62). Data: trip_photos (a new kind of personal data, Ken's yes).
  "Add a few words" in the viewer gives your own photo a caption, shown under it there and in Play.
- Kept private before it shipped (tourist75 found three gaps on the test copy): the lists the phone keeps are each
  person's own and go at sign-out, so on a shared phone Julie never sees Andy's "just you" photos; each picture link is
  made for one person, and the server checks every time that the photo is still theirs or still shared, so a photo
  made private again or deleted stops showing at once (the phone asks again before showing a saved copy, and the
  service worker drops its copy when the answer is "not there", and never saves the photo lists); the story's
  full-screen viewer follows the live photos, so Delete and "Keep it just for me" show at once. Photos without a clock
  sit after the timed ones everywhere (strip, story, Play); the story's lead photo keeps a portrait's shape; your own
  private ones say "just you" in the story; "one on Oct 14, when it was taken" names the day. tourist76 then found
  one more: Andy's slow list landing after Julie signed in was kept as hers. A list is now tied to the sign-in that
  asked for it, and dropped if someone else is signed in when it lands; the phone's copies of photos no longer in
  your lists go after each fresh list; a picture that's gone hides rather than show a broken tile.
  SPEC UPDATE NEEDED (day screen, Play, story, privacy).

### Fixed
- Signing out while Wander's opening sign-in check was still out brought the person back, half signed in, on "Wander
  can't reach the trip right now" with no way forward but a reload (tourist76). A late answer now counts only while
  the sign-in it asked about is still the phone's. Where: Settings → Sign out.

## 2026-10-15 (Thursday evening in Japan) — Who Pays Next

### Added
- Who pays next — Larisa's idea, through Ken: "one should be able to say to scout it any time that the unit that is Ken
  and Larisa has paid a certain amount of money for something… at the end of the trip… the difference [is] the amount
  that one owes to the other… there should always be a simple button that is something like who pays next and it just
  points to the couple that currently has the smaller total." Ken's answers (Oct 15): shared half and half; "In yen
  (or dollars and you should convert)"; all four see it; "It didn't need to be exact!" Any of the four tells Scout
  ("we paid ¥12,400 for dinner", "Andy just spent 12400", "Larisa got the taxi, $30") or keeps it on the Money page;
  Scout answers "who pays next?" and takes one away when asked. The couples are her Guide's ("Ken & Larisa", "Julie &
  Andy"). Each payment is shared half and half, so the couple that paid less owes the other half the difference. Yen as
  said; dollars kept with that day's yen (the European Central Bank's rate). Taken away only by who kept it or Ken, and
  then hidden, never deleted. Where: Home ("Who pays next: … ›"), /money, Scout (add_expense, remove_expense,
  money_so_far; rule 61). Data: trip_expenses. SPEC UPDATE NEEDED (new: money).

## 2026-10-15 (Thursday night in Japan) — The Story of the Trip

### Fixed
- The trip's story (/story) called every day "A free day" and the trip "0 things done" (a March page that counted
  "experiences", which this trip never had), and nothing in Wander led to it. It's now the days lived, city by city
  under each city's photo: each day in Wander's summary of Larisa's plan, her stops with their photos (or her plan's
  lines in her words, or her Itinerary's lines with their times), the four's own words from Notes exactly, and "Play
  the day" / "Open the day". "The story so far" during the trip, "The story of the trip" after it. No AI writing.
  Whose notes: your own; someone else's only when shared with the trip and its writer said yes to trip stories (the
  note's own choice, else their setting; unanswered is no); never Scout's answers kept in Notes (server: GET
  /api/trip-notes/trip/:tripId/story). Where: Home after the trip ("The story of the trip ›"), and Next after the trip.
- Play's cover gives Larisa Wander's summary in her voice ("your tab"), as the day page does.
- "Google lists … as temporarily closed" (was "closed for now", which read the evening before as "at this hour").
- No sunset line on a moment once the sun is down; "sunset about 5:07 PM" never splits across lines.
  SPEC UPDATE NEEDED (story, Play).

## 2026-10-15 (Thursday evening in Japan) — Play the Day: Rain and Sunset on the Moments They Touch

### Added
- Play the day has no weather band, so the band's own rain hours are said on the moments they touch: "The forecast has
  rain likely 2–6 PM" on the first moment of that span, "One forecast sees showers 9–10 AM" likewise (days up to three
  ahead, from the same forecast as the band); today, only what's still ahead, on the next moment ("… until 6 PM").
- Sunset, worked out on the phone for the day's city: on the cover ("sunset about 5:07 PM") and on the moment the sun
  goes down in ("Sunset about 5:07 PM"). Ken (Oct 15): "the feature or info or view the user would want before they
  realize they want it". Where: day pages → Play the day. SPEC UPDATE NEEDED (Play).

## 2026-10-15 (Thursday evening in Japan) — When a Stop Is Open, Before You Get There

### Added
- A stop whose hours, as Google lists them, don't fit her plan's time says so on its line and in Play the day: "Google
  lists Spiral as opening at 11 AM" (her plan has it at 10:00), "Google lists Espace Louis Vuitton as closed for now",
  "… as closed on Mondays", "… as closing at 4:30 PM" when her time runs a quarter hour or more past it; for a whole
  street or market, "Google's hours for Kappabashi Kitchen Supply Town start at 10 AM" (its listing isn't every shop's);
  only on the line that is the stop itself (not "Taxi to…" or "Finish…"). Also in Play: her map centred in its room, no
  "Getting there" once you're on the train, an open note no longer stops the words scrolling. Ken (Oct 15):
  "the feature or info or view the user would want before they realize they want it". Only for a place Wander has
  already checked is the one her line means (the place of its photo); her plan is never changed; nothing is said when
  her times fit or Google has no hours. Hours come from Google's listing (special days included for the coming week)
  and are looked at again every three days. Where: day pages (her plan's lines), Play the day. Data: place_photos.hours.
  SPEC UPDATE NEEDED (day screen, Play).

## 2026-10-15 (Thursday, late afternoon in Japan) — Play the Day: Her Map Above the Moments Without a Photo

### Changed
- In Play the day, a moment Wander has no sure photo for no longer leaves half the screen empty (fresh checks: 40–50%
  plain brown). Its drawing (a bowl, a gate, a train) sits just above its words. On a Kyoto day, Larisa's own map
  panel for that day fills the upper part, clear, captioned "Larisa's map of the day" ("Your map of the day" to her);
  on other days, a faint pattern of the drawing fades toward the words. Nothing suggests a photo of the stop.
- On board a booked train, its moment leads with the booked times ("1:30 PM → 2:50 PM") and says her plan's time
  beneath ("Larisa's plan: ~12:30–1:00").
- The end of the day has ‹ back to the last moment, as every other screen does.
  Where: day pages → Play the day. SPEC UPDATE NEEDED (Play the day).

## 2026-10-15 (Thursday afternoon in Japan) — Play the Day 2.0; Ideas for Wander, Inviting; Her Kyoto Map by Day; Dictation Kept

### Fixed
- Dictation lost when the screen goes off. Ken (Oct 15): "Larisa was dictating something that started with the phrase,
  ask Ken with a major new feature, and her phone just shut off and lost the dictation, and it was all wasted time.
  There is something about scout getting dictation that needs to keep the phone from turning off". The screen now stays
  on while Wander listens (Scout's mic, Notes' Talk) and may sleep again when listening stops; and Scout's unsent words,
  typed or dictated, are kept on the phone as they come, so a screen that goes off, a reload or an update never loses
  them. They're back in the box the next time Scout opens; sending clears them; each person's are their own. Where:
  Scout, Notes. SPEC UPDATE NEEDED (Scout's panel).

### Added
- Larisa's illustrated Kyoto map, one panel per day, at the top of each Kyoto day (Oct 25–29), under the city band: her
  own panel for that date, whole (a tall panel at most 340 pt, over a soft blur of itself, so the day's summary still
  starts on the first screen), "Larisa's map · tap to see all five days" (Larisa reads "Your map"); a tap opens her
  whole map to pinch and zoom. Each panel was cut once from her picture; her picture is never changed, and if a new
  Guide copy brings a new map, the old cuts stop showing. Those days no longer also offer "See her map from this tab".
  Where: day pages Oct 25–29 (not Next). SPEC UPDATE NEEDED (day screen).

### Changed
- Play the day, 2.0. Ken (Oct 15, at lunch, on the Mitsukoshi moment that had no photo): "Play the day goes here and
  nothing happens. Should something happen or have a button to activate?" and then "treat current as 1.0… make it
  fabulous". Now: a white Next button at the bottom of every moment names what comes next ("Next · 1:30 PM / Ginza
  Premium Retail Walk"), with ‹ for the one before; swipe left and right moves between moments (taps on the picture
  still work; swipe down still closes; nothing moves by itself). A day that isn't under way opens on a cover: the
  date and city over the city's photo, the day in a few sentences, "13 moments · 6:45 AM to 6:30 PM", and Start;
  today it opens on Now with the cover one step back. A moment Wander has no sure photo for is drawn for its kind of
  stop (a bowl for a meal, a gate for a temple, a train, a bed for the hotel…) on a warm colour, never passed off as
  the place. Today each moment says when it is: Now, "in 45 min", Under way (someone else's line), Earlier today.
  "Her full note" shows all her words for the line inside Play. The end of the day offers "Play tomorrow", straight
  into the next day's Play, when the next day has her plan. Photos drift slowly closer and fade into each other; none
  of that under Reduce Motion. After a fresh check: each moment carries the corrections the day's list shows on that
  line, in the list's words (the booked train's arrival, "the sources give two times for this", her tabs differ; never
  a line her Guide marks done), her booking under it (the flight's number), its dress code and the stop her tab names;
  a countdown never picks between two times; the cover uses the day's own first stop photo, her Itinerary line when
  Wander has no summary, and says when her tab has two versions; "Leave …" lines fold in like taxis and "Finish X"
  joins X as "Then:"; moments more than three hours ahead say This morning / This afternoon / This evening; "See
  tomorrow" opens the next day's page when it has no plan of hers; a keyboard stays inside Play; a sideways swipe never
  closes it. Where: day pages with her plan → Play the day. SPEC UPDATE NEEDED (day screen, Play).
- Ideas for Wander, made inviting for Andy (Ken, Oct 15: "make the 'improve wander' function attractive so andy will
  be drawn to offering ideas to improve"): on Home a small amber "Ideas" chip with a sparkle (the Maybes tab is a bulb);
  the page opens with a warm header saying what it's for, a large "Add a screenshot" tile, ways to begin ("I wish
  Wander…", "This confused me:", "More of this:", "This looks off:"), and how to take a screenshot on iPhone; ideas
  show their screenshots as the phone screens they are; Scout's and Claude's answers sit in reply bubbles; where every
  idea stands reads as New / Talking / Planned / Built counts that filter the list; a built idea says "✓ In Wander now".
  After a fresh check as Andy: once there are ideas, they lead the page and the box for a new one is one bar ("+ A new
  idea"); after Post the new idea scrolls into view, with "Scout is reading it…" and then Scout's answer; a status that
  moves is said on the idea ("Ken marked it Built"), counts as new for the other member (Home's dot, "new" on the
  card) and brings the idea to the top; "✓ In Wander now, from your idea" on the author's own; Scout answers in two or
  three sentences without markdown, and calls the same person's earlier idea "you posted this"; an example idea and
  answer on the empty page; "I loved this:" among the ways to begin; the Home chip reads "Wander ideas"; Back from
  Ideas opened on its own goes Home. Where: Home (Ken and Andy only), Ideas for Wander. SPEC UPDATE NEEDED (Ideas for
  Wander).

## 2026-10-15 (Thursday, afternoon in Japan) — The Day as Moments; Play the Day

### Added
- Her plan's stops are led by photos of each exact place: under the stop's name, a 16:9 photo from Google's listing
  of the very place its Maps button searches, kept only when a check reads her line (and the stop her tab names) and
  Google's place and says they're the same place; trains, walks and "refresh at the hotel" stay compact text rows. A
  tap opens that place's photos full screen (swipe across, the time, name and Maps pinned below). Ken (Oct 15): "simply
  adding a photo on each day page does not seem to fulfill Andy's social media vision of a visual flow… It might be an
  option when you see a picture to see more pictures". The time column stays on the left; nothing of her plan moves
  or is reordered. Where: day pages with her plan. Table place_photos; GET/POST /api/place-photos. SPEC UPDATE NEEDED.
- "Play the day": the same moments full screen, one per screen, in her order — the photo, the time, the name, a line
  of her note, a train's booking, Maps, "6 photos". Tap right for the next, left for the one before; it never moves
  on by itself; ✕, Back or a swipe down closes it. Today it opens on the moment you're in; it ends on "That's the day."
  Her travel lines (taxi, transfer, return) fold into the moment they lead to as "Getting there: 9:15 AM · Taxi back
  to Shiraume" (nothing dropped, her order kept); a small photo shows whole over a blur of itself.
  Ken: "'Play the day' feels right". Where: "▶ Play the day" beside "Larisa's plan for the day". SPEC UPDATE NEEDED.

## 2026-10-15 (Thursday, 10:25 AM in Japan) — The City's Photo on Every Day; "Wander idea:"

### Added
- Each day's city band (the city's name, the forecast, "Send this day") now sits on the city's photo, with the words
  in white and the photographer credited ("Meiji Jingu · Photo: …"). Andy loved the opening photo and wanted more of
  it; Ken: "Do it… the look was beautiful". The band keeps its height, so nothing below moves; until the photo is ready,
  or with no signal, the band is as before. Same photo as the arrival, already chosen for the season. Where: day pages
  (cities in Japan). "Wander in pictures", idea 1. SPEC UPDATE NEEDED.
- "Wander idea: …" to Scout posts to Ideas for Wander (Ken and Andy; Ken, Oct 15: think whether the entry is "as
  smooth as it can be") — two taps and your words from any screen, the screen and any pasted screenshot going along.
  "Any ideas for dinner?" stays a question. Where: Scout (rule 60).

## 2026-10-15 (Thursday, 10:10 AM in Japan) — Ideas for Wander, Polished

### Fixed
- On Ideas for Wander the bottom bar marked Maybes as the screen you're on ("/ideas-for-wander" began with Maybes'
  "/ideas") and hid the Maybes dot (verify62). Where: the bottom bar.
- What's new since you last looked is marked "new"; every button is at least 44 pt; choosing seven screenshots says
  six is the most; the header scrolls away; Claude's replies are signed "Claude, who builds Wander with Ken". Scout
  says where a repeated idea stands ("already planned") and asks one question about a bug report. Where: Ideas for
  Wander.

## 2026-10-15 (Thursday, 9:45 AM in Japan) — Ideas for Wander; Updates Wait for Unsent Words

### Added
- Ideas for Wander: Ken and Andy's place for screenshots and ideas to make Wander better, apart from the trip. Ken
  (Oct 15): "a place used most by andy and me to place screenshots and ideas to improve wander… Should not get in the
  way of travel flow. Product focused only. With all inputs durable and optimized to support planning. So ideally you
  or Scott are a participant" and "it should be easy and evident for Andy and me without conflicting with daily
  reference use". Each idea keeps its words exactly, up to six screenshots, the screen it came from, replies, and a
  status (New, Talking, Planned, Built, Not now) with filters. Scout answers each new idea in about ten seconds ("I
  get the goal… What about…?"), reading only Wander's features and the idea list (about 2 cents a reply); Claude,
  Wander's engineer, answers in its working sessions and moves statuses. Words being written are kept as a draft.
  Where: "Ideas" at the top of Home (members only, a dot when something's new) and a row in Settings; Scout ("For
  Ideas for Wander: …", rule 60, tool add_wander_idea). Tables wander_ideas, wander_idea_pictures,
  wander_idea_members. Tell Ken stays Ken's alone. SPEC UPDATE NEEDED.

### Fixed
- A new version of Wander reloaded the page the moment it arrived, even while someone was typing to Scout (whose box
  keeps no draft). It now waits until no box on the screen holds unsent words. Where: everywhere (UpdatePrompt).

## 2026-10-15 (Thursday, 10:00 AM in Japan) — Scout Stays Ready for Less; Scout's Weekdays

### Changed
- Scout's reading (its instructions, tools, her Guide and Ken's rail sheet, ~197,000 tokens) is kept in Anthropic's
  cache between questions: after any question, a one-token request every 55 minutes for the next four hours, between
  7 AM and 11 PM in Japan. A question after a quiet hour cost ~$2 (storing it all again); within those hours it's now
  ~$0.10–0.30. Answers are unchanged. Ken (Oct 15): "I want Scout to
  be brilliant, and I want Scout to be cheap… keep good model and better architecture please." Where: the server
  (services/scoutWarm.ts); the log's "Scout keep-warm" lines.

### Fixed
- Scout gave a wrong weekday ("through the night of Fri, Oct 17" — a Saturday): every date in Scout's Guide reading
  now carries its weekday, so Scout copies it instead of working it out. Where: Scout.
- Home's "Guide, tab by tab": under her Tokyo day tabs' map picture, "The dates in this picture are from an earlier
  plan. Her text in this tab is the plan Wander follows." (verify61). Where: Home.
- Home's calendar: with Google's maps unreachable, each day's small map hides instead of showing a broken-picture
  mark (verify61). Where: Home.

## 2026-10-15 (Thursday, 9:00 AM in Japan) — Her Old Tokyo Map Steps Aside; Morning Weather; Home Without Google's Map

### Changed
- Her Tokyo day tabs (Day 1 Ginza, Day 2 Kappabashi, Day 3 Omotesando) open with one illustrated map labelled with the
  old dates ("Day 1 – Tue, Oct 13"); the text under it is her plan. Ken (Oct 15): "The map is old and should not be the
  target. Text under is correct". When Wander's reading says a picture dates the day differently, the day page no longer
  offers "See her map from this tab" or "(a picture in her tab shows another)", and Scout isn't handed that note; asked
  about the picture, Scout says it's her earlier plan. Where: day pages Oct 15–17; Scout.

### Fixed
- No weather anywhere in Wander from midnight to 9 AM Japan time: the forecast service counts its 16 days from the
  date in UTC and refused the whole request. Wander now asks for 15 days. Where: Home, day pages, Scout, packing.
- Home's map when Google won't load it (Andy, Oct 15 morning: an error where the map goes): Home now opens at the
  trip's name without the map, and the phone tells Wander's server why. Where: Home.

## 2026-10-14 (Wednesday, 10:00 PM in Japan) — Tell Ken

### Added
- "Tell Ken": Larisa, Andy or Julie say or type "Tell Ken…" to Scout, and Scout passes their words to Ken exactly, with
  their name, the time, the screen they were on and any picture they attached. Ken (Oct 14): "if they would like a
  feature added to wander or anything about the way wander works is confusing, they can speak or type at that moment
  what they want and it will become a message to Ken to try to fix. It cannot be a nuisance, and it should be very
  easy". Scout sends only on a clear "Tell Ken" or a yes to its offer ("Want me to pass that to Ken, word for word?"),
  and never a personal message. Ken's phone buzzes ("Julie, about Wander") when it allows Scout's buzz. Where: Scout
  (tell_ken tool, rule 59); Settings (tell_ken table, /api/tell-ken). SPEC UPDATE NEEDED.
- A quiet line inside Scout for everyone but Ken, with "Start one": the first day they open Scout, two days later, and
  three days after that; never again once they've sent one; ✕ closes it for the day. On a day it shows, the paperclip
  tip waits.
- Settings: for Ken, "About Wander, from the others", newest first, pictures opened in place, "Mark as read"; for the
  others, a "Tell Ken about Wander" row that opens Scout ready to write.
- The offer when someone seems lost: "Not finding something? Tell Ken ›" just above the bottom bar, at most once a day,
  gone after 20 seconds. Ken (Oct 14): "perhaps even signals based on them seemingly clicking around and not getting
  value and treating that as a trigger to offer." The signs (quick screens, Scout opened and shut with nothing asked,
  taps on words that aren't buttons, opening How Wander works) are added up on the phone itself and never sent or kept.
  It needs two different kinds of sign, never in the first half minute, never for Ken, and waits while Scout is open.

## 2026-10-14 (Wednesday, 7:30 PM in Japan) — Ask Them What You Can Have

### Added
- Show large has "Ask them a question ›": the line's own next questions, each shown large in Japanese with its English
  at the top, "‹ Back to the card" and "Ask another ›"; and "Ask something else" — say or type any question in English,
  and it's shown large in Japanese, its English saying exactly what it says (not saved). Ken (Oct 14), after a ramen
  restaurant where every main had garlic and they ordered plain rice and noodles: "think thru Ux and make it a smart
  option for the user to ask what they want". Lines to show made by Add or Scout carry their own questions. Where: the
  日 card's Show large (trip_phrases.follow_ups, new; POST /api/phrases/one-off). SPEC UPDATE NEEDED.
- The allium card asks for what can be made: "Please tell me any dishes that don't have them, or that you can make
  without them." Its questions: which dishes have nothing from the onion family; can you make this without it; is it
  in the soup or sauce; plain rice or plain noodles would be fine.

### Changed
- A very long card is a size smaller in Show large, so all of it is in view.

## 2026-10-14 (Wednesday, 7:00 PM in Japan) — Japanese to Show, "Show Large", and Remove That Asks

### Added
- A phrase card line can carry its Japanese writing, to show a server or a driver, with "Show large": the Japanese
  across the whole screen until Close, the screen kept lit where the phone allows. Ken (Oct 14): "notes should include
  kanji when helpful… plus tappable "Show large" (button resulting in larger kanji version that stays until "close"
  button)". Add writes it when a line is more useful shown (an allergy, a diet, a medical need, an address); Scout's
  add_phrase can too. Its small English says what the Japanese says, sentence for sentence. Ken (Oct 14): "make sure
  the small type English always makes it clear to the user what they are giving to the Japanese reader". Never a fact
  they didn't give (no address from memory). Ken's "Allium allergy" line added to everyone's card: "I'm allergic to the
  onion family, like onions, green onions, garlic and garlic chives. I can't eat them in sauces, dipping sauces or
  soups, or as extracts or powders, either. Could you please not use them in my food? Thank you." and
  玉ねぎ・ねぎ・にんにく・ニラなどのネギ類にアレルギーがあります。ソース、たれ、スープに入っているものや、エキス・粉末も食べられません。
  料理に使わないでいただけますか。よろしくお願いします。 Where: the 日 card (trip_phrases.script, new). SPEC UPDATE NEEDED.

### Changed
- Remove on the phrase card takes a line off your own card. For a line you added (or any added line, for the
  organizer) it asks: "Just my card" (first), "Everyone's card", or "Keep it". Ken (Oct 14): "ensure just your card is
  default. I don't want Larisa or Julie to accidentally remove for andy!" SPEC UPDATE NEEDED.

## 2026-10-14 (Wednesday, 6:15 PM in Japan) — "Remember That", Then "Bring It Back"

### Changed
- Scout brings back what it kept. Ken (Oct 14): "1. Ask or tell 2. Scott responds with something useful for future 4.
  Remember that let's use say something later like "A that thing we discussed? Bring it back. 5. Scott brings it back
  by finding in notes what would have been gone." Asked for something from before ("that thing we discussed", "bring
  it back", "what was that list", even garbled by dictation), Scout looks in what it kept and the person's notes first,
  brings back the best fit word for word (the newest when nothing points elsewhere), says when it was kept, and names
  the others in a few words. "Bring it back" means a removed maybe or phrase only when they name one. Before, "A that
  thing we discussed? Bring it back." got a guess about removed maybes. Where: Scout (rule 41b).
- The Notes tab's empty Scout view says "Ask Scout anything, then say "remember that", and its answer is kept here.
  Later, ask Scout to bring it back." (was "Ask Scout for a list…"). How Wander works says the same, with an example.
- Scout's notes search (get_my_notes) works newest first, matches any of the asked words ("coffee list" finds "coffee
  places"), and says when each was kept; another person's shared kept answer is said as kept for them, never as theirs
  or yours (verify55). "Bring it back" never restores a deleted trip item unless one is named.
- Asked to take a phrase off the card, Scout takes it off the asker's own card; off everyone's only when they say so.
  Ken (Oct 14): "ensure just your card is default. I don't want Larisa or Julie to accidentally remove for andy!"

## 2026-10-14 (Wednesday, 5:00 PM in Japan) — The Phrase Card in English First, With Add; Fixes Before Andy and Julie See Wander

### Changed
- Every line on the phrase card leads with its English title, then the Japanese and how to say it: "Hello", then
  "Konnichiwa (Koh-nee-chee-wah)". Ken (Oct 14): "all phrases titles should be English to find what is needed". A
  line for characters to find on a device leads with what it's for: "Toilet flush", then "大 for full flush; 小 for
  light flush". Phrases added on the trip now keep how to say them (trip_phrases.pronunciation, new); the ones already
  on the card were filled in. Where: the 日 card. SPEC UPDATE NEEDED (phrase card).
- The card's buttons are "Add" and "Edit/Reorder" (was "Edit"). Ken: "'Add' allows add where person types or speaks
  English and scouts fill in the fine print Japanese and pronunciation. If the translation is questionable or
  problematic or can be done in two ways with different nuance, give an option with super brief context and tappable
  choice." Add takes English typed or said (Talk), finds the Japanese and how to say it, and offers two or three ways
  only when the Japanese really differs, each with a few words of context; tapping one adds it, first on your card.
  One already on the card, in any wording, says so ("The check" → already there as "Check please"); one you took off
  your own card offers "Put it back". A double tap adds it once. While typing on an iPhone the card sits above the
  keyboard and its ˄ ˅ ✓ bar. Lines for signs and machines are only the characters and their meanings.
  Where: the 日 card; POST /api/phrases/suggest (services/phraseSuggest.ts). SPEC UPDATE NEEDED.
- Scout's phrases: English title, romaji and its pronunciation; asked how to say something, it gives both.

### Fixed
- "Still open in her Guide: ASK KENJI TO INTEGRATE THE 2 TOURS AND FINISH 3:45-4p AT TRAIN" showed on Home and Oct 14's
  page though her own line ends "— DONE". Ken (Oct 14): "You don't change her sheet. You add value to it. So if it is
  done or out of date, you don't show it." A question her line marks done ("— DONE", "DONE —", "(done)", a tick) is
  no longer shown as open. Where: Home's Today card, the day's "Don't miss". lib/guideDisplay openQuestionsIn.
- Scout offered twice more to draft Larisa a note after Ken's "No", and told him Wander "can't hide a line". Once
  someone says no, it doesn't offer again; told something is done or out of date, it agrees Wander shouldn't show it.
- Scout told Julie the Imperial room is "booked under your name"; it's under Andy's. Only the person a booking is under
  hears "your name" (verify52).
- A maybe removed and added again within 10 minutes said "On Tokyo's maybes." and showed nothing (verify52).
- The landing card ("Your flight was due to land…", "Getting from Narita to…") stayed on top of the day's page all
  evening; three hours after the landing it goes, as on Next. The landing stays in the day (verify52).
- "45% chance of rain (0")" read as a contradiction: an amount that rounds to nothing beside a chance of 20% or more
  is "(under .01")" (day page, Home, Scout).
- History said "You Andy: maybe — …"; it says "You added a maybe — …".
- Scout's tips spoke of dragging a file in "on a Mac" to iPhone users; that's said only on a computer. Settings' tour
  line no longer counts "six buttons" (there are seven, with 日).

## 2026-10-14 (Wednesday, 3:30 PM in Japan) — The Weather Stays Current While Wander Is Open; Talk Keeps Sentences Apart

### Changed
- The phrase card holds characters to recognize, as well as phrases to say. Ken (Oct 14): "Language list should
  generally not use kanji. But in this case (and possibly future ones) the purpose is finding something on a Japanese
  device." Scout keeps a phrase to say in romaji, and keeps the characters themselves for something to spot on a sign,
  button or machine (a toilet's 大 / 小, a ticket machine's 大人), large, with the person's own words under it. One
  request is one line (Scout had made "Dai", "Shou" and "Dai / Shou" from one ask). Ken's "Toilets: 大 for full flush;
  小 for light flush" added to the card; "Dai / Shou" off it (Put back restores it). Where: the 日 card, Scout
  (add_phrase, rule 27). SPEC UPDATE NEEDED (phrase card section).

### Fixed
- Talking into Notes or Scout: an iPhone hears a long recording in pieces, one per pause, and Wander joined them with
  nothing between, so Ken's note read "we met todayThe wife…" and "her husbandMarried into…". Now a space always goes
  between pieces, and a period when the piece before ends on an ordinary word and the next starts with a capital (the
  iPhone's sign of a fresh start); after words a sentence seldom ends on ("to", "the", "and", "her"…) only a space, so a
  name keeps its capital. A pause mid-sentence can still get a period ("her husband. Married into…"). The words
  themselves are never changed. Where: Notes' Talk, Scout's microphone. lib/voice.ts joinSaid. No SPEC change.
- Home's weather line and the day page's forecast lines kept the numbers from when the screen first drew. An iPhone
  keeps Wander open for hours, so at 2:52 PM Home still showed 11 AM's forecast (Mashiko rain 94%) while Scout gave the
  current one (86%). Ken: "almost same?" Now both ask again whenever the phone shows Wander again (unlocked, switched
  back to), once more a minute later, when the signal comes back, and every 5 minutes while it's in view. A copy under 30 minutes old is reused, the same time Wander's server
  keeps one, so the phone is never a refresh behind Scout. An older forecast never replaces a newer one that Scout read.
  Where: Home (under the trip's dates), each day page (under the town name). lib/forecast.ts askAgainWhenSeen,
  TodayWeather.tsx, DayForecast.tsx. SPEC: §weather (no SPEC change in behaviour beyond "current").

## 2026-10-14 (Wednesday, 9:00 AM in Japan) — Storm, Warning and Train Watch

### Added
- A watch on Japan's weather agency (JMA) for each person's own places, today through 5 days ahead (Ken, Oct 13:
  "yes"; live before the Oct 21 Shinkansen). Silent unless the agency has a Level 3+ warning in force for the town
  they're in today (all of it, or "part of" it), a medium or high chance of warning-level weather there (by region
  for the next day or two, then by prefecture — said as the prefecture's — as far as the agency's outlook goes, about
  5 days), or a typhoon or tropical storm forecast within about 190 miles of them within 5 days (checked hour by hour
  along its track, the distance to its center). Its places are the day page's (where they sleep, a day trip, a travel
  day's start), the airports in her plan that day, and the areas a travel day's road route crosses. A day with a train
  in it (her Guide's lines, or Backroads' words for that day) adds JR's rule: planned stops are usually announced the
  day before, and a cancelled train is refunded in full. Where: the day page's "Don't miss", first, with
  a link to the agency's English warning or typhoon map (or the Shinkansen's status page, in Japanese — its English
  page sends people to the Japanese one; JR East's status pages refuse requests from outside Japan, so they aren't
  linked). Scout: get_weather returns the watch, and when it has a line it's in what Scout sees with every question,
  so a typhoon on a travel day is said even when asked only "anything I should know about the 21st?". When a part of
  the agency's data can't be read, Scout says so and never gives an all-clear; it never says whether a train will run.
- JMA's old warning file still answers but has been frozen since May 28, 2026 (the day before its overhaul); the watch
  reads the new one (warning/data/r8) and refuses a file that has stopped updating. Server: services/stormWatch,
  GET /api/weather/trip/:tripId/watch; dayWeather's places split out as dayPlaces (the day page's forecast unchanged).
- SPEC UPDATE NEEDED: weather (§ day screen "Don't miss", § Scout).

### Fixed
- Days with no forecast in Scout's answers. Asked about a week, Scout made about 21 calls to Open-Meteo at once, and
  Open-Meteo refused most ("Too many concurrent requests", "The service is overloaded"); those days read "no forecast
  just now", and a failed day was remembered for 30 minutes. Now each place's 16 days come in three calls (all days at
  once — the same numbers as day by day, checked), asked once however many people want it; every call waits its turn
  (three at a time) and is tried again when Open-Meteo is busy; a failure is remembered for 2 minutes; and the forecasts
  for each traveler are made ahead every few minutes. A cold burst of 60 person-days: 60/60 (was 0–4 of 15 per person).
  Server: services/meteo.ts, dayWeather.ts, packingWeather.ts.

### Changed
- On a day with a flight in her plan, Scout also has the airport's own forecast ("Narita's own forecast for today:
  63–76°F, 91% chance of rain"). Asked "what's the weather when we land?", it had stretched the hotel's rain hours
  over Narita, 60 km away. Not on the day page. Where: Scout (get_weather).

## 2026-10-14 (Wednesday, 8:20 AM in Japan) — Scout's Weather Is the Day Page's Weather

### Changed
- Scout answers the weather from Wander's own forecast, the one on the day pages and Home (Ken, Oct 13: "yes. One
  unified and correct source"). Before, it searched the web: asked "Is it going to rain in Mashiko today?" it gave a
  Norwegian site's "2.6 mm, 24°/17° C" while the day page said 94% (.13"), most likely 10 AM–7 PM. Now it gives the day
  page's numbers, hours and places for the person asking: both places on a day trip or a travel day, the day's place
  first; "early outlook" only for days more than a week out. No ranges of Scout's own ("high 40s"), the day's range
  never called tonight's, and a place's rain hours never tied to somewhere else (verify43: the Imperial's hours had
  been said to "overlap your landing at Narita"). A town in Japan that isn't on their plan ("Kanazawa on
  Friday?") gets Wander's forecast for it, said as not where their plan has them. Only weather outside Japan is
  searched online. Where: Scout (get_weather, prompt rule 46g); server: services/dayWeather (townWeather).
- The forecast Scout read for an answer becomes the phone's copy for that day, so the day page and Home show the numbers
  Scout just said, at once if they're on screen (an older forecast never replaces a newer one). Where: ChatBubble,
  lib/forecast keepDayForecast, DayForecast, TodayWeather.
- The forecast's words live in one file used by both the day page and Scout (forecastWords.ts, a copy on each side; a
  test fails if they differ). The day page's lines read exactly as before (checked against the live build, 11 views).
- SPEC UPDATE NEEDED: Scout's weather answers (§ Scout, § weather).

## 2026-10-13 (Tuesday, 11:15 PM in Japan) — Notes Keeps Your Words in View

### Fixed
- After the keyboard had been up elsewhere, iOS could leave its screen moved; in Notes the cursor then wasn't drawn and
  the first letter threw the page to its foot, the box out of sight (Ken, 10:56 PM; swiping Wander away cured it). Now,
  while the Notes box is being typed in on a phone, a move that throws the box out of sight with no finger on the screen
  is put straight back and the cursor drawn again (at most six times per tap). iOS's small moves to keep the cursor above
  the keyboard, and scrolling by hand, are untouched. The phone logs the numbers ("notes-caret") to see it act.
  Where: NotesPage; server: routes/phoneReports.

## 2026-10-13 (Tuesday, 10:30 PM in Japan) — Scout's Box Clear of the iPhone's Keyboard Bar

### Fixed
- Typing to Scout on an iPhone, the bar iOS floats over the page above the keyboard (˄ ˅ ✓) covered Scout's box, and
  Paste appeared up by the clock (Ken's screenshot, 10:06 PM). While typing on an iPhone, the box now sits 52 pt higher
  and the bar floats over empty space under it. Android, iPad and the keyboard down are unchanged. Where: Scout's panel
  (ChatBubble).

## 2026-10-13 (Tuesday, 8:15 PM in Japan) — Kept Forecasts From an Older Wander

### Fixed
- Ken's phone showed no rain hours on Oct 14 right after the update: the old app had kept that day's forecast a minute
  earlier, and the new one reused the copy for up to an hour. A kept copy is now reused only when it was kept by this
  Wander; an older one is fetched again (still drawn at once, and still used with no signal). Where: lib/forecast.ts.

## 2026-10-13 (Tuesday, 4:40 PM in Japan) — When the Rain Comes (weather plan item 3)

### Added
- On a day up to 3 days ahead with a 30%+ chance of rain, the day page says when it's most likely: "90% chance of rain
  (.09"), most likely 3–7 PM, with showers possible 8–10 AM". Also "until 10 AM", "from 6 PM", "likely through most of
  the day", "on and off 8 AM to 6 PM". On today, only the hours still to come ("likely for the rest of the day";
  nothing once it's past), worked out on the phone so a copy kept from the morning stays right with no signal. Each
  place on a two-place day has its own hours.
- How: an hour is "most likely" when the main forecast gives it a 50%+ chance, or two of Japan's, Europe's and the US
  models put measurable rain in it; "showers possible" when one model alone puts 0.02"+ in it at a 25%+ chance (Japan's
  own model had Mashiko's morning showers alone). Open-Meteo's hourly figures are for the hour before their time stamp
  (verify34 caught every hour an hour late before release). Between 7 AM and 10 PM Japan time.
- On a travel day, the town where the day starts gets its hours to 1 PM, and tonight's town from noon. Rain under way
  says when it ends ("until 10 PM", verify35). Rain running past the 1 PM cut says "from 10 AM" or "for the rest of the
  morning", never a made-up end (verify36).
- Where: day page forecast lines (DayForecast). Not on Home: Ken asked for one line there. services/dayWeather.ts
  (wetHours, showerHours), lib/forecast.ts (rainWhen). SPEC: weather section (SPEC UPDATE NEEDED).

### Fixed (verify33)
- A note could still be filed under a day it wasn't written for. After a day page's note, a reload (or Back then
  Forward) put the box back on that day; now saving clears the day from the address. The evening question's mark is
  cleared the same way, so the next note isn't filed as its answer.
- Notes left open overnight kept yesterday's date for the morning's note. A date Wander set itself now moves on with
  the trip's clock; a day picked by hand, a day page's day, or words already in the box keep theirs. Scout's evening
  question (or today's day-page button) opened at night and left empty moves on too (verify36). Changed: before 4 AM
  the night belongs to the evening — a new note, the next note after a save, and the overnight move all use the
  evening's date until then, so two notes about tonight's dinner written after midnight both stay with tonight
  (verify37, verify38). Where: NotesPage.
- Two-word headlines with a plan word ("Rest Day", "Free Day", "Fly Home") are never taken for a town.

## 2026-10-13 (Tuesday, 4:30 PM in Japan) — verify32's Fixes

### Fixed
- After a note from a day page, the next note on the same screen kept that day's town ("Oct 13 · Karatsu"); now it's
  today and where you are. Where: NotesPage.
- A future headline like "Kyoto day 2 - Rest" or "Departure" won't be taken for a town; a second place must also be in
  Japan. Where: services/dayWeather.ts.
- The rain amount stays beside its chance at 375 pt ("47% (1.91")" no longer wraps apart).

## 2026-10-13 (Tuesday, 4:10 PM in Japan) — Two-Place Weather, Fixed by verify31

### Fixed
- A long first weather line on Home grew upward over the trip's dates (Oct 23 "Izu Peninsula …" at 402 pt): the lines
  now grow downward; Go to today keeps 44 pt by reaching up over the dates.
- "Kyoto day 4 - Shigaraki" (her day-plan headline naming the place alone) now gives Shigaraki's weather too; a second
  place counts only when it's over ~15 miles from where you sleep, so a neighborhood never does.
- On a travel day, from noon in Japan, Home leads with tonight's town (it led with "Nagoya this morning" at 3:47 PM).
- Words: each line is the town's whole day, so Home just names the towns; the day page says "where the day starts" and
  "where you sleep". Screen readers hear "Today's weather." once, not the town twice.

## 2026-10-13 (Tuesday, 4:00 PM in Japan) — How Much Rain

### Added
- Every forecast says the day's expected rain in inches right after the chance: "rain 90% (.09")" on Home, "90% chance
  of rain (.09")" on the day page. Ken (Oct 13): "rain percentage is important, but especially in Japan, the quantity
  of rain matters, so can you in parentheses right after the percentage put the quantity of rain in inches? E.g.,
  (.0x")". Open-Meteo's precipitation_sum. Phones' saved copies without it are fetched again. Where: TodayWeather,
  DayForecast, lib/forecast rainInches, services/dayWeather.ts.

## 2026-10-13 (Tuesday, 4:10 PM in Japan) — A Note for Any Day

### Added
- Each day page has **+ Add a note for this day**: Notes opens on that day and its town, ready to write. Ken (Oct 13):
  "there also should be a button on each day page that says, add a note for this day" · "That would create another
  way to go back to a day and then add a note there in addition to a date picker on the notes page or asking Scout to
  assign something to a day based on a date or an activity on a date that it could look up".
- Notes' writing box has a **Day** choice (any trip day, or "No particular day"); About follows the day's town unless
  chosen. Scout already files a note on the day it's about ("the first ryokan"). Where: DayPage, NotesPage, help.
  SPEC UPDATE NEEDED.

## 2026-10-13 (Tuesday, 3:45 PM in Japan) — Both Places' Weather When the Day Goes Somewhere Else

### Added
- When her plan takes you somewhere other than where you sleep, both forecasts show, each named, in the order the day
  is lived. Ken (Oct 13): "staying at the Imperial Hotel, but the day plan is to go to Mashiko, so both weathers should
  be there, even if it means an additional line of small text with the same standard spacing between lines. That
  should always be true if you can identify a different location from the plan." A day trip in her plan for you ("Day
  trip from Tokyo to Mashiko"; her initials before it — "KL day trip" — say whose) → "Mashiko: …" then "Tokyo: …"; a
  travel day (last night in one town, tonight in another) → "Tokyo this morning: …" then "Nikko tonight: …". Where:
  Home's line under the dates (a second line, 4 pt below), the day page's forecast (two lines). services/dayWeather.ts
  (also, town), lib/forecast, TodayWeather, DayForecast. SPEC UPDATE NEEDED.

### Fixed
- Asking Scout to add a phrase you'd taken off your own card puts it back on yours (verify30).

## 2026-10-13 (Tuesday, 3:15 PM in Japan) — Scout in Notes' View; Export With or Without; Tighter Weather Line

### Added
- Notes: a fourth choice, **Scout**, beside Everyone's / Mine / Others' — only what Scout kept at your asking; Mine and
  Others' are people's own words. Ken (Oct 13): "Memory notes works. Add scout to this view".
- **Export mine** asks **Just my words** or **With Scout's notes too** when you have notes kept from Scout. Ken: notes
  are source material for a journal, "so exporting should allow with or without Scout's notes".
- Help: the phrase card's Edit; "remember that"; the Scout choice and the export choice (verify29).

### Changed
- Home's weather line sits as close under the trip's dates as the dates under "From Larisa's Guide". Ken: "reduce the
  space in the yellow to what is the standard between 'from Larisa's…' and dates". Go to today keeps 44 pt to tap,
  reaching up over the dates, never over History or ⚙.
- Scout no longer judges duplicate phrases by shared words ("Where is the toilet?" was refused for "Where is the
  station?", verify29): the server refuses only the same phrase (everyday ones included), and Scout sees the card's
  phrases to judge meaning. A list Scout keeps about another city goes under that city in Notes.

### Fixed
- Quick taps on ↑ could leave the old order on the server and bring it back on reopening (saves crossing): saved one at
  a time, newest last. The Edit note says what Remove does for the trip's organizer too.

## 2026-10-13 (Tuesday, 2:55 PM in Japan) — Your Own Phrase Card; Scout Keeps What You Ask It To

### Added
- The phrase card has **Edit**: ↑ and ↓ to move a phrase, **Remove**, and a Removed list with **Put back**. Ken (Oct 13):
  "Need to be able to remove phrases. And to rearrange the order. No need to designate original or not." · "Anything
  added by one adds to bottom for others no matter where placed by the person adding it. It goes to top for the one
  who adds it." Each person's order is their own. A phrase you added (any added one, for the trip's organizer) comes
  off everyone's card when you remove it; anything else comes off only yours (the Maybes rule). Nothing is deleted.
  One list: no "Added on this trip", no "added by". Where: the 日 card (PhraseCard), routes/phrases.ts,
  services/phrasePrefs.ts; trip_phrases.removed_at/removed_by. SPEC UPDATE NEEDED.
- Scout arranges the card in words (arrange_my_phrases): "put Sumimasen first", "take Konnichiwa off it", "bring it
  back", by the same rules. Ken: "Good job ensuring scout can reorder like a user."
- "Remember this" for Scout's own answer: kept in your Notes word for word, marked "kept from Scout" (keep_in_my_notes
  fromScout); Scout sees what it kept with every question and uses it when you ask for options. Ken, Oct 13: "Can you
  remember all that for when I ask for options each day?" Where: Notes ("· kept from Scout"), Scout.

### Fixed
- Scout reached for April's "learnings" tool when asked to remember, and it never saved anything; it's withdrawn.
- Scout promised to hold a list "as long as this conversation runs"; it sees only the last 10 messages of today's
  conversation, and now says what lasts is your Notes.
- Scout added "not feeling well" to the card four ways in one morning; a second way of saying what's already there is
  added only when asked for.
- The old phrase delete deleted for good, by anyone on the trip; it now hides by the same rule (nothing called it).

## 2026-10-13 (Tuesday, 2:25 PM in Japan) — Today's Weather Under the Dates; Help for People Already In

### Changed
- Home's weather moves out of the Today card to one line just under the trip's dates: "63‑73°F, rain 18%" with
  "Go to today ›" at its right. Ken (Oct 13): "Can it be one line of: 63‑74°F, rain 6%      Go to today ›", in the
  space between the dates and "? History ⚙ Ken". Shown only on the days the Today card is (your days in Japan), so it
  needs no place name; a screen reader hears where it's measured. Where: Home (TripOverview slot, TodayWeather from
  TripGlance). SPEC UPDATE NEEDED: Home carries today's weather under the trip's dates.
- How Wander works: "Getting In" moved to the bottom as "A New Phone, or Someone New" (Ken: "They are in now and can't
  read it unless they are in already!"); added today's weather and Go to today, the 日 phrases, the day's forecast,
  sending Scout photos and files, keeping papers (who sees them, said per person), Use my location, Copy and Read
  aloud. Where: How Wander works (GuidePage).

## 2026-10-13 (Tuesday, 12:30 PM in Japan) — Phrases From Every Screen; Today's Weather on Home

### Added
- A small 日 at the right end of the bottom bar, on every screen, opens the Japanese phrase card in one tap. Ken (Oct
  13): "a clear convenient but subtle way to have phrase button always available". Next keeps its labelled
  "日 Phrases", where people learn what the 日 means; both open the same one card (never two). The card closes on Back,
  Close, a tap on the page, or a change of screen, and sits at the screen's foot when iOS has left the screen moved.
  Where: bottom bar (BottomNav), PhraseCard (one card mounted beside the bar, App.tsx). The bar keeps the 日's room
  from its first drawing (the phone remembers the trip's languages), so the tabs never slide (verify27). How Wander
  works has a "Japanese Phrases" entry, Show me around a seventh step for the 日, and Scout says where the card is when
  asked (prompt rule 27). SPEC UPDATE NEEDED: the phrase card is reached from the bottom bar on every screen, not only
  Next.
- Home's Today card says the day's weather in small type with a "Go to today ›" button beside it: "Weather at the
  Imperial Hotel today: 63‑74°F, 6% chance of rain". Ken (Oct 13): "Home should have small type saying something like
  'Today's weather: xxxx     Go to today [active button]'". The same forecast as the day page (where you sleep that
  night), named so nobody reads another city's weather as theirs; with no forecast to be had, only the button. Where:
  Home, Today card (TodayWeather). SPEC UPDATE NEEDED: Home's Today card carries the day's weather.

## 2026-10-13 (Tuesday, 11:40 AM in Japan) — The Bars and Scout's Panel at the Screen's Foot After Typing

### Fixed
- After the keyboard had been up, the bottom bar, Scout's slim bar and Scout's panel sat high on the screen with the
  page bright below (Ken, 11:29 JST: "After refresh, still broken!" — the bar at 595 of 874 on Home). His phone's own
  numbers showed why: iOS leaves the screen moved down the page (288 pt at 10:56) after the keyboard goes, and
  everything pinned to the screen is drawn that much too high; the earlier fixes measured the screen's height, never
  this. On an upright iPhone Home Screen app, with nothing being typed in, the bar, the slim bar, Scout's panel and its
  dimmed backdrop are now placed for that move (0 normally: then nothing changes). The phone tells Wander's log when
  it acts ("placed-for-moved-screen"). Where: BottomNav, ChatBubble, lib/screenShift.ts. No SPEC change.
- Scout's panel made full size with the keyboard up put its top 8 pt from the screen's top, under the iPhone's clock,
  where its Close and "Make Scout small" buttons couldn't be reached (Ken, 11:51 JST: "expanded scout and couldn't
  shrink again"). Its top now stays below the clock's strip at every size. Where: Scout's panel (ChatBubble). No SPEC
  change.
- On a long page scrolled more than one screen down, the bar could still be lost off the screen after the keyboard
  (verify26); the allowance now covers the page's whole length. Where: lib/screenShift.ts.

### Changed
- Scout's slim bar (Scout made small) is the open panel's cream with dark words, no longer dark brown. Ken (Oct 13):
  "change to dark is confusing. So please keep scout color same at all three sizes." Where: Scout's slim bar.
  No SPEC change (SPEC doesn't describe the slim bar).

## 2026-10-13 (Tuesday, 11:10 AM in Japan) — Each Train Its Own Seats; Each Paper Its Own Photos; Scout's Bar Stays Down

### Fixed
- A ticket carrying two trains gave both the first train's seats: the YAMABIKO 146 home would have shown the 127's
  "Car 10, seats 3-A and 3-B". Each train now takes the car and seats written after its own name. Where: train cards.
- Two photos sent to Scout (a Yamabiko set and a Haruka set) were each kept with both photos. Scout now names which
  photos are each paper; one photo of tickets for two days is kept under each day, each paper saying only its own
  tickets. Ken's two mixed entries were put right (the wrong copies hidden, nothing deleted).
- Scout's slim bar floated mid-screen after typing (Ken, 10:53 JST): on an upright iPhone Home Screen app the bottom bar
  and the slim bar are now placed from the top by the phone's own screen height — normally the very same place.
  Where: BottomNav, Scout's slim bar.

## 2026-10-13 (Tuesday, 11:05 AM in Japan) — Your Seat, From the Ticket You Kept

### Added
- A train's card shows the car and seat from a ticket kept in Papers for that day that names the same train: "Car 9,
  seat 11-D, on the ticket you kept" (Larisa: "on the ticket Ken kept"). Ken, on the NOZOMI 6: "I know Scout knows my
  seat, and I can't read it, and it's not showing up." Where: Next's train card, the day's train. RailSheet KeptSeat,
  lib/papers seatOnTicket.

## 2026-10-13 (Tuesday, 10:50 AM in Japan) — The Page Under Scout Holds Still; Phrases Scout Adds Are Shown

### Fixed
- The page jumbled after typing in Scout on the iPhone (Ken, Oct 13: iOS's Paste menu under the Dynamic Island,
  Scout's panel left high with the day bright below, the bottom bar mid-screen — "The mixed page info is bad and
  confusing"). His phone's numbers showed iOS scrolling the page underneath Scout 380 pt when the box was tapped, and
  everything pinned to the screen was then placed from the scrolled page. While Scout's box is being typed in on a
  phone, the page is put straight back. Where: Scout's panel (ChatBubble only).
- The phrase card shows the phrases added on the trip ("Added on this trip", with who added them) under the
  essentials. Scout said "Both are on the shared phrase card now" and no screen showed them. Where: Next → Phrases.

## 2026-10-13 (Tuesday, 10:40 AM in Japan) — A Cursor You Can See; Measuring Scout's Box on the iPhone

### Fixed
- The text cursor in every box is iOS's own blue; it was too faint to find on the beige boxes (Ken, Oct 13: "Cursor
  there but faint!"). Where: every text box (index.css).

### Added
- Scout's panel tells the server's log, in numbers only, where the iPhone thinks its box and panel are — when the box
  is tapped, when the keyboard settles, and when the keyboard goes up or down (Ken, Oct 13: iOS's Paste menu under the
  Dynamic Island; Scout's panel stuck near the top with the day bright below). Nothing changes on screen; the fix is
  built from these numbers. Where: ChatBubble; phone reports "scout-caret".

## 2026-10-13 (Tuesday late morning in Japan) — A Paper's Send That Breaks Partway Is Sent Again

### Fixed
- Keeping a paper failed with "Wander couldn't keep it just now — the signal may have dropped" while Ken had full bars
  (Oct 13 10:01 JST; the server saw the send cut off partway through the photo; his second try worked). Wander now
  sends it again by itself, up to three tries, waiting while it's in the background; a send cut off partway keeps
  nothing, so it can't make two. If all three break: "The paper didn't finish sending. Try again in a moment." The
  signal is blamed only when the phone says it's offline. Each retry's outcome goes to the server's log (numbers
  only) so the cause shows next time. Where: Notes "Keep a paper"; lib/papers.ts, phone reports.

## 2026-10-13 (Tuesday in Japan) — The Day's Forecast Where You Sleep, and a Note About Japan's Warning App

### Changed
- Each day page's forecast line is for the hotel you sleep in that night, from Wander's server (Ken's weather plan,
  Oct 12–13): "Forecast at the Ritz-Carlton, Nikko: 48‑66°F, 68% chance of rain, but the forecasts disagree". The
  town's forecast only when there's no stay that night. Nikko's lake hotel runs 5–10°F colder than Nikko town, which
  the line used before. More than 7 days out the line says "Early outlook". When the main forecast gives a 30%+ chance
  of rain, Europe's, Japan's and the US models are compared: "though other forecasts show little rain" when none of
  them shows any to speak of, "but the forecasts disagree" when some do. Not before a person's own first night (Andy
  and Julie's Oct 13 is Tokyo's forecast, not the Imperial's: they're on the plane). The phone keeps a copy
  for no signal, and falls back to the town's forecast straight from Open-Meteo if Wander can't answer. Where: day
  pages (city band); new GET /api/weather/trip/:tripId/day/:date, services/dayWeather.ts. SPEC sections: day page.
  SPEC UPDATE NEEDED.

### Added
- A quiet note on Home for Larisa, Andy and Julie, under the day's own card (Ken, Oct 13: "Messages should be gentle"):
  Ken got an alert pointing him to Safety tips, the free warning app from Japan's Tourism Agency (earthquake, typhoon
  and heavy-rain warnings in English); he installed it, and you're with him; "Here's how" shows three steps and an App
  Store button; "Got it" puts it away for good on every phone. Until the trip ends. Where: Home; SafetyTipsNote.tsx.

### Fixed
- Scout's packing answer said the day pages show the town's forecast; they show the hotel's now, and it no longer says so.
- Scout's offer is taken the moment its question is asked: reopened mid-answer, it showed again and could be asked twice.

## 2026-10-13 (Tuesday morning in Japan) — Scout Offers Andy and Julie the Weather Packing Tips

### Added
- A one-time offer in Scout for Julie and Andy, until 8 AM Tuesday in California (Ken, Oct 12: "Yes… Don't just do the
  obvious… data is good"). Its words come from their own forecast when Scout opens: "The forecast for your hotels is
  in. At the Ritz-Carlton, Nikko (Sun, Oct 18 – Tue, Oct 20), the highs look like 57–66°F, against 73–75°F at the
  Imperial Hotel in Tokyo. Want the few things worth packing for that?" One tap asks "What should I pack for the
  weather?"; Later and No thanks as before. Offers now come one at a time, in order: Julie's earlier packing-list offer
  first, then this one. Where: Scout's panel; services/scoutHello.ts. SPEC sections: AI chat.

### Changed
- Weather packing items never say a stop is simply mild or warm, or to bring ordinary clothes for it.

## 2026-10-12 (late night) — Packing Rain Said Only As Sure As the Forecasts Are

### Fixed
- Packing tips called rain "likely" from one forecast model alone: Mon, Oct 19 at the Nikko lake hotel read "68%"
  from Europe's model while Japan's showed almost none and the US model none. Each rain day is now checked against
  Europe's, Japan's and the US forecasts; Scout says "likely" only when all three show rain, otherwise "may", and says
  the forecasts disagree. Where: Scout (packing_tips); services/packingWeather.ts. SPEC sections: AI chat.

## 2026-10-12 (night) — Papers: Receipts, Tickets and Bills, Kept by Day

### Added
- Papers. A receipt, a bill, a ticket or a booking can be kept in Wander instead of carried: "Keep a paper" in Notes
  (take a photo, choose one, or a PDF), or send it to Scout and say "keep this". Wander reads it and files it under the
  trip day it belongs to ("Kept 'Yōyōkaku bill, Karatsu' under Oct 9 · Karatsu" — a stay sits on its last night), with
  a one-line description and the total as printed; never a card, confirmation or passport number in the words. Seen by
  whoever kept it; Ken's and Larisa's are visible to each other (Ken, Oct 12). Shown in Notes (newest days first) and at
  the end of that day's page; tapping one opens it in the phone's own viewer (zoom, share, save). Remove: the person who
  kept it; nothing is deleted. Scout knows the papers a person may see ("what did the ryokan cost?"). Where: Notes,
  day pages, Scout; new /api/papers routes, trip_papers table, keep_paper / remove_paper tools.
- In Notes, "Keep a paper" sits in one row under the writing box ("3 kept ↓"); the list itself comes after the notes,
  so nothing moves as it loads. Keeping one like a paper already kept that day says so.
- Scout answers questions about a stay from her Guide and the papers together (Ken: "what was the name of the ryokan…
  When were we at the ryokan, what did we pay at the Ryokan per night"): asks which when more than one place fits, says
  what a bill's total was for, and never makes a price per night the paper doesn't show (a ryokan bill often lists only
  dinner and drinks, the room paid when booked).

### Changed
- Packing tips carry the weather where that person will actually sleep (Ken, Oct 12: "Adjust your packing tips for
  this. Don't say obvious things. Be helpful."). From the live forecast at each of their hotels, from their own first
  night: up to three items tied to their dates and to what her Guide and Backroads have them doing (Nikko's cold, wet
  biking and hiking days against Tokyo's warmth), then the checked list, seven in all. Nothing Backroads already tells
  them (rain gear, layers, gloves), no umbrella to pack (convenience stores sell them), anything past a week said as
  "may". Where: Scout (Julie's packing offer, and anyone asking what to pack); packing_tips tool, services/packingWeather.ts.

### Fixed
- The bottom bar floating mid-screen on the iPhone (Ken, Oct 12 8:50 PM): iOS had shortened the page without any of
  the events the bar's own repair waits for. Scrolling now makes the bar check again and sit at the phone's real bottom.
- SPEC sections: Notes, day page, AI chat. SPEC UPDATE NEEDED.

## 2026-10-12 (evening) — Places Near You, and a Buzz When Scout Answers

### Added
- "Is there somewhere to sit down for a coffee?", "a pharmacy I can walk to?": when Larisa's pins have nothing of that
  kind near them, Scout looks for the closest real ones near the phone (Google Places) and answers like "Doutor Coffee,
  about 20 m to the north-east, open now", said as found on Google, with a walking button to the closest open one
  (Google's exact point). Answers in about 7–15 seconds instead of ~25 (it was a web search, by town, a mile or two
  off, with no distances). The phone's position goes to Google only for these questions, rounded to about 100 m, never
  stored (Ken approved Oct 12). Where: Scout; new places_near_me tool.
- When the phone is moving fast (a train), Scout says so and that "near" is changing, and offers no walking button
  (the place is behind them). Scout no longer points to a Shinkansen food cart (the Tokaido line ended it in Oct 2023).
- "Scout answered" on the lock screen, with the phone's buzz, for any answer that takes 8 seconds or more. Each phone is
  asked once, ever, the first time an answer takes a while ("Want your phone to buzz when an answer is ready?" · Turn
  on / No thanks). Tapping the notification opens Scout on the answer. The lock screen shows the answer's first line,
  unless it holds a booking code or a long number ("Your answer is ready. Tap to read it."). iPhone: from the Home Screen icon only (Apple's
  rule for web apps). Where: Scout's panel; new /api/push routes, push_subscriptions table, service worker.
- SPEC sections: AI chat (Scout's tools, Scout's panel), notifications. SPEC UPDATE NEEDED.

## 2026-10-12 — "Use my location" Under Scout's Answer

### Added
- When Scout needs to know where someone is and can't see it, its answer carries a "📍 Use my location" button. One tap
  brings up the iPhone's location box when it's needed and asks the same question again with where the phone is; the
  question shows again with "📍 with my location" under it. This works for any wording, because Scout decides when an
  answer depends on where they are standing ("is there somewhere to sit down for a coffee?", "we got turned around and
  need the station"). iOS forgets a Home Screen app's location answer each time it's opened, so this is the usual way
  on a fresh open. If they say no, or the phone can't find itself (a station, underground), a short reply says so and
  the button stays for another try; a second "no" in the same opening says how to change it (swipe Wander away and open
  it again). Never offered once they've said no, when Scout already has their location, or for a question that doesn't
  need it. An answer that says "tap Use my location" always has the button. Scout keeps that answer to a sentence or
  two, and the panel shows the answer down to the button. A question typed while the iPhone's box is up doesn't lose
  the tap: the location question goes after it. Where: Scout's panel; Scout's new offer_location tool.

### Fixed
- A rough new location reading (a station's 1.8 km cell-tower guess) no longer replaces a sharp one from the last five
  minutes when the sharp one sits inside it.
- A "near me" question asked just under ten minutes after the last reading carries that reading instead of "unknown".
- Once location is allowed, a question waits at most 10 seconds for the phone (was 20 when the phone never answered).
- More ways of asking where they are get the phone's location at once: "near us", "the nearest train station",
  "closest thing on Larisa's map", "how far to the Marriott", "I'm lost", "where exactly are we", "within a short walk".
  "While we're here", "is Kyoto nearby Osaka" and "within walking distance of Tokyo Station" no longer bring up the
  location box. Wordings that also fit ordinary questions ("which way…", "where can I get…", "walk back to the hotel")
  are left to the "Use my location" button, so "Where can I get a Suica card?" never asks for their location.
- The note under a directions button that only searches Maps says just that ("Maps will search for … Check it's the
  right place before you go."). It said "Larisa's Guide has no address for this" even under a place found online.
- Scout says "you haven't shared your location since opening Wander" in place of "your phone didn't send it".
- An answer that says there's a button below it now always has one: when Scout writes "the button below routes you
  there" without making the button, Wander asks it once to make the button or take the words out (Ken's Tokoname
  station question, in a check).
- A question that merely ends in "here" ("Is tap water safe to drink here?", "When do Andy and Julie get here?") no
  longer brings up the location box; nor do "nearby our Kyoto hotel", "festivals in the area while we're in Kyoto" or
  "where do we go from here". "What's good to eat here?", "around here" and "from here" still do.
- Scout no longer measures "a walk" from the hotel when it can't see where someone is, and when a directions button
  goes with an answer it says the button gives the walking time.
- Directions to a place she pinned go to her pin when another of her pins has a longer name holding it ("Tokoname
  Station" beside "Tokoname Station Bicycle Parking" made the button only search Maps).
- SPEC sections: AI chat (Scout's panel, Scout's tools). SPEC UPDATE NEEDED.

## 2026-10-11 — Location Asked Only When It Matters; No Waiting for It; Scout's Panel Keeps Its Swipes

### Fixed
- The phone asks for location only for a question about where they are ("what's near me?", "anything good around
  here?", "is there an ATM around?", "how far is my hotel?") — no longer for any question with "close", "far" or "here"
  in it ("when does the pool close?", "how far is Nikko from Tokyo?", "here's a photo of the menu"), which brought up
  the iPhone's location box in the middle of an unrelated question. Where: Scout's panel.
- Once location is allowed, an ordinary Scout question never waits for a location reading: it carries what the phone
  knew in the last ten minutes and reads it again in the background. A "near me" question asked within a minute of
  another uses the position it has. (Before, every question could wait up to 2.5 s in a station or basement.)
- A swipe on Scout's panel moves only the panel, even with a short conversation — it moved the page behind (Ken,
  iPhone, Oct 11).
- Larisa's map link reads "Open the Google map" (she saw "her" map for her own); a web address inside bold text can be
  tapped.
- A pin of hers far from every town of the trip is no longer called misplaced outright: Scout is told how far it is from
  the nearest town and weighs it against her plan (a Kyoto street pinned outside Kyoto is misplaced; a day trip's pin
  may be right). Directions still never use such a pin; someone standing near one sees it among "nearby".
- "Toward your hotel" only for places within 30° of the hotel's direction (Ginza Itoya, due north with the hotel
  north-west, was "toward the hotel").
- (later the same morning, from a second check) Once location is allowed, Wander reads it when the app opens or comes
  back to the front, so the first question after opening has it too. A "near me" question in a station, where a fresh
  reading doesn't come, carries the last one from the past ten minutes with its age instead of "unknown". Fewer
  questions bring up the location box by mistake ("is it easy to get around?", "the area code") and more real ones get
  it ("what's good to eat here?", "anything close?", "how far is it to my hotel?"). The paperclip tip in Scout's panel
  no longer passes a swipe to the page behind.
- SPEC sections: AI chat (Scout's panel, Scout's context). SPEC UPDATE NEEDED.

## 2026-10-11 — "What's Near Me?" From Larisa's Pins; Her Misplaced Pin Is Never a Destination

### Added
- Scout answers "what's nearby?", "anything good around here?" and "how far is my hotel?" from where the phone is: the
  closest of Larisa's pinned places (her Google map and her Apple Maps guides), each with how far in the words people
  use ("about 400 m — roughly 4 blocks", "1.5 miles"), which way, and "toward your hotel" when it is (her own pin for
  the hotel). Straight lines, never a walking time. Far from all of her places (Nagoya tonight, California) Scout says
  so plainly and names the closest. Ken asked Oct 11. Where: Scout's panel.
- The phone sends its location with a Scout question only when the question is about what's near or around them, or
  when location is already allowed for Wander — no location prompt for other questions. Said no: Scout says it can't
  see where they are and asks what they're near. The location is used for that answer only and never saved.

### Fixed
- A pin of hers that sits far from every town and place of the trip (her "Sannenzaka-dori Street" pin is in Wakayama,
  100 km from Kyoto — Google matched a street of the same name) is never used for directions or "nearby", and Scout
  says the pin looks misplaced. Before, Scout's walking-directions button would have gone there.
- Citation markup Scout occasionally writes out as words (`<ricite index="…">`) never shows in an answer.
- Try again (or the same question typed again) on a bad line no longer loses the answer the first try got: the new try
  looks for the earlier tries' answers too (tries of the same words in the last half hour that never got an answer).
  Try again in a tunnel keeps the promise to show the answer once the signal is back. (Since this morning's deploy the
  first try's answer could end in "I couldn't get an answer".)
- Web addresses in Scout's answers can be tapped, shown by a short name — Larisa's map is "Open her Google map ↗"; a
  link Scout names ("JR Central") is that name, tapped to open. Before, her map's address was plain text.
- Home, for Julie and Andy: "Right now in Japan" says the others "are in Nagoya now" once the day's booked train has
  arrived, not only from 6 PM.
- Words no longer run together where Scout's sourced pieces meet ("in her order:6:45 AM", "about 8:30.9:15").
- "How far is my hotel?" gets the distance to tonight's hotel (last night's on a moving day) whenever they're within
  100 km of it — Ken, at the Marriott, was told "I can't measure the distance": the hotel line was only written when
  her places were near.
- SPEC sections: AI chat (Scout's context, directions, Scout's panel); Home. SPEC UPDATE NEEDED.

## 2026-10-11 — Scout Knows Larisa's Google Map; Every Question Carries Its Own Tag

### Added
- Larisa's Google map (her "My Maps" map with every location of the trip, in layers she named) is something Scout
  knows: anyone asking for "Larisa's map", "her detailed map" or "her Google map" gets the link (it opens in Google Maps),
  and Scout uses her pins for "where is…", what's close to what (straight-line, never minutes) and directions when her
  sheet gives no address. A layer's name is hers, never a date. Wander reads her map again every few hours, read-only
  (its public export — nothing can change her map), and keeps the last good reading. Ken asked Oct 11; Larisa had set
  it to "anyone with the link can view". Where: Scout; Sources says "Her Google map".

### Fixed
- Scout's recovery of an answer the line dropped now asks Wander for the answer to exactly that question — each
  question carries a tag from the phone, saved with it and its answer. Words and times couldn't tell menu page 1's
  "What does this say?" from page 2's (a second photo's answer was lost even with no dropped line) or survive a phone
  clock running fast.
- Try again on a photo only while the photo is still on the phone; otherwise "send the photo again and I'll read it".
- After Start fresh on another device, no waiting line or Try again is left with no question above it.
- An answer found after the line dropped refreshes the screens (a note Scout added shows at once).
- Home: Julie's and Andy's "Right now in Japan" says "the others are in Nagoya tonight, after the trip from Hakata"
  from 6 PM Japan time (it said they "travel today" at 11 PM); the "Last day" of a free cancellation says until when
  ("Until 11:59 PM Japan time").
- Next: a booked train that has arrived folds into "Earlier today" once you've reached tonight's place.
- Scout calls her "LT actions" list a heading, never a person.
- SPEC sections: AI chat (Scout's sources, Scout's panel); Home; Next. SPEC UPDATE NEEDED.

## 2026-10-11 — Scout's Recovery, Finished: Later Reopens, Two Photos, Typed With No Signal

A second fresh check (verify9) of the Scout work found what was still missing, and one problem the last deploy caused.

### Fixed
- (Caused by the last deploy) A long answer still arriving could be cut short by the check for a stalled line, losing
  "Show me", the screens' refresh and the action chips. Found saved, the real reply now gets 15 seconds more; only a
  truly stuck line gets the saved copy, and showing it also refreshes the screens.
- Reopened long after a dropped answer (iOS drops a pocketed app): Scout looks once and shows the answer, instead of
  "couldn't" under it.
- Two photos sent without words (both "What does this say?"): each keeps its own answer; a second photo is never taken
  for the first asked again.
- Typed with no signal at all: said plainly at once ("No signal right now, so I can't answer…"); when the signal goes
  mid-answer and comes back, "No signal" turns to "I'm still on it".
- "Want me to try again?" always comes with its Try again button; Try again leaves when its question isn't on screen
  (Start fresh on another device).
- Past Oct 8 no longer says Hakata → Karatsu three times: her stay's travel note is left out when the day's own line
  already names that trip and says how long or how.
- The phone-report route takes only the fields the app sends, in their own shapes, small bodies only, at most 30 per
  person in 10 minutes.
- Where: Scout's panel; the day screen. SPEC sections: AI chat (Scout's panel). SPEC UPDATE NEEDED.

## 2026-10-11 — Scout Keeps Looking for the Answer; "via Meitetsu" on the Tokoname Morning; Honest Weather Lines

A fresh check of the morning's deploy found Scout's recovery worked only in the simplest case, plus a few smaller gaps.

### Fixed
- Scout, when the phone loses the line mid-answer, now keeps looking for Wander's saved answer however the moment
  plays out: the app reopened (iOS often reloads a Home Screen app after another app is used), a line that stalls
  instead of breaking (the saved answer shows as soon as it's there, without waiting out the 150-second limit), a long
  answer (looked for past Scout's own limit), the same question asked again or "Try again" (that ask takes over —
  never "I couldn't get an answer" beside it), a different question asked meanwhile (the first answer still arrives),
  a photo whose file name has brackets. With no signal at all (a tunnel), it says "No signal right now. If your question
  got through before the signal went, I'll show the answer here once you're back" and looks once the signal returns.
  Wander now saves each question as of when it was asked, so answers stay under their own questions in order.
  Where: Scout's panel.
- Ken's Tokoname morning: Next said "Nagoya → Tokoname · Local train · no booking" and never "Meitetsu" — her
  "Nagoya -> Tokoname (~40 min) via Meitetsu" was hidden as if the rail sheet's unbooked leg already said it. Only a
  booked train now counts as saying her travel note. Where: Next and the day screen.
- The day's weather: a day that's over shows no forecast (Oct 7 said "Forecast for Okayama" on Oct 11); on a phone
  not on Japan time, when the forecast was fetched is said on the phone's own clock, "your time". Where: the day
  screen and Next, the city band.

### Added
- Wander's server is told, in one short line, when the tab bar finds iOS's screen keyboard-short and what it did, and
  when Scout finds (or doesn't find) an answer the line dropped — numbers and short words only, never anyone's words,
  nothing shown on screen. So a real phone's ordinary use shows whether these fixes act (POST /api/phone-reports).
- SPEC sections: AI chat (Scout's panel); Next/day screen (travel notes, weather). SPEC UPDATE NEEDED.

## 2026-10-11 — The Tab Bar Stays at the Bottom; Scout Finds an Answer the Line Dropped; No False "Tabs Differ"

### Fixed
- The tab bar floated mid-screen (Ken's iPhone on Next, 8:43 AM Japan, half an hour after typing a note). An iPhone
  Home Screen app keeps its screen keyboard-short after the keyboard has been up, until the app is closed — an iOS
  behavior, on iOS 27 too — and the bar sat on that false bottom. Now, only in that state (iPhone Home Screen app,
  upright, nothing being typed), Wander first asks the iPhone to measure the page again (where you were reading stays
  put); if the screen is still short, the bar places itself at the phone's real bottom. Everywhere else the bar is as
  it was; Scout's panel is untouched. Where: the tab bar, every screen. Only a real iPhone can confirm it.
- Scout said "I couldn't get an answer just now" for questions it had answered (Ken on the Shinkansen: three
  questions asked twice — every first one answered and saved; the phone had lost the line). Now, when the line drops
  mid-answer (or the wait runs out, or Railway's gateway gives up), Scout says "The connection dropped while I was
  answering — I'm still on it, and the answer will show up here", looks for the saved answer for up to a minute and a
  half, and shows it — once. "Try again" stays there meanwhile. An error Wander itself sends back is said at once, as
  before. Where: Scout's panel.
- Her new day tab for Oct 7 ("107 Bizen") made every line that day say "her tabs say two different things" — the
  Itinerary's "Okayama → Bizen" at 8:30 shared a town's name with breakfast at the Okayama hotel, the Bizen studio, and
  the rest, though both tabs have the 8:30 train. A day's own towns (its city, its travel legs' ends) no longer make two
  lines "the same thing"; a line that is the same trip (both towns, the same way) at another time still differs, and a
  distinctive name (the HARUKA, Cafe Ensou) still does. One cell holding two plans with two times ("9:30a Bizen Tour +
  2p Kibido…") is read as two. Where: the day screen, Next, Home, Scout (her Guide's lines).

### Changed
- Larisa's Guide: the "-7" copy (Oct 11) — Cafe Ensou on Oct 28 at 1 PM (her Shigaraki tab agrees now), the Shigaraki
  question gone, her "DONE" notes, the Oct 7 Bizen tab. Day summaries for Oct 7, 9, 17, 28 and 29 rewritten and read.
- SPEC sections: Navigation (tab bar); AI chat (Scout's panel); Guide reading (tabs differ). SPEC UPDATE NEEDED.

## 2026-10-10 — What's Behind You Folds Away; Dinner Keeps Its Name; Larisa Is "You"

Ken's question, and three fresh testers walking the whole trip as Ken, Larisa, Andy and Julie, each on a fixed rubric.

### Fixed
- Ken, in the evening at the Hakata hotel, tapped Next and was told about the local train to Hakata. Once you've reached
  tonight's place (the evening, tonight's check-in time, or the booked train here has arrived), the morning's check-out
  and the lines with no time that only got you here fold into one quiet "Earlier today: … ›" row on Next and the day,
  and leave Home. The check-out goes once your first booked train has left. (Next tab, day screen, Home's Today.)
- Larisa was "her" and "she" in her own view, in about 20 places: the day summaries ("her tabs", "Ken and Larisa have a
  Nagoya day"), "Her Dining Resos tab lists this…", "the one she added most recently". To her they now say "your" and
  "you". Every day summary says "you" to the person reading it when it names them ("You and Ken have…", "with you and
  Andy still at home"). (Day screen: the summary, line details, two-versions note.)
- The two-versions note no longer names her cells ("Wander follows A46… A44 has other times"): "Wander follows the one
  she added most recently; the other has different times".
- On Robuchon night the restaurant on top changed at 6:00 PM, lost its confirmation, and was gone by 6:30. A booked meal
  under way is now "Now · LeTable de Joel Robuchon - 1F, booked for 6:00 PM" with its confirmation, for two hours, ahead
  of her plan's line at that hour. (Home, Next.)
- At dinner on Oct 28, Next said "NOW — 8:00 PM · Cafe Ensou" (the Shigaraki lunch café her Dining Resos tab also lists at
  8 PM) under "Now · Enyuan Kobayashi". A line her other tab puts at another hour, while this hour's line agrees, is
  never Next or Now; it stays in the day with its difference said, listed after. (Home, Next.)
- Oct 29 at 2 PM, on the HARUKA, Ken was told "Now · Arrive KIX, until about 2:30". While you're on a booked train, her
  plan's "now" line waits. Her "Arrive KIX" line says "Timed for the train in her tab — the booked train arrives 2:50 PM"
  on the day screen too.
- Julie and Andy's "12:00 PM California time" flight sat in Ken's midday on Home; it's at 4:00 AM Wednesday for him and is
  now listed after the evening.
- The rebooked HARUKA's details said "collect at an e5489 machine" under "car and seats are on the paper tickets". Once
  tickets are in hand (rebooked paper tickets, or after the pickup day) the collection steps are left out.
- "Rebooked on the new card" → "on Ken's new card"; "its OLD — Rail Detail tab" → "its Rail Detail tab"; "REBOOK —
  ACTION" → "rebooking"; "OLD — Pickup Plan" → "Pickup Plan"; links to two of her tabs no longer show cell names
  ("A57:B57"); Actions says "Other to-dos in her sheet (marked “LT”)"; "(Japan's date)" → ", Japan time"; "On this Japan
  date you're still at home" → "You're still at home".
- On California mornings before their flight, Andy and Julie were asked "Anything worth remembering from today? / Not
  tonight" (Japan's evening) — the morning Julie flies, right under "You leave today". Scout's evening question is never
  asked on a Japan date you're still at home, nor on a visit something else has asked, nor during a booked dinner; when
  it asks, the tour offer waits for another visit.
- Julie's Oct 13 said "The others · Julie & Andy depart SFO, Ken & Larisa arrive in Tokyo": a line naming you is never
  "the others'".
- "Larisa's words: “You land at Narita”" — Wander's sentence quoted as hers. Only her own words are quoted as hers.
- Maybes opened on "Osaka" for Andy and Julie at home. It opens on the next city ahead of you that has ideas (Tokyo).
- Shigaraki's "that “you” is her map's, not you": now "a picture in her tab puts it under “You & Julie (morning)” — your
  name is in it" for Julie, "(her picture's words)" for others.
- "Wander placed this plan on this day; a picture in the tab dates it differently ›" read as a warning: "Why this plan is
  on this day (a picture in her tab shows another) ›".
- A note written at home was stamped with Japan's date and the phone's clock: it says "written Sat, Oct 10, 9:00 PM your
  time".
- Evenings: no "check in any time from 3:00 PM" at 8 PM, and Home drops tonight's check-in row once you're there.
- The whole trip page gave Hotel Granvia Okayama the Imperial Hotel's confirmation and cancel-by dates (it matched hotels
  on "Hotel"). Hotels are matched by the words that name them.
- "Send this day" left out the booked trains (Oct 11 was only "Sleeping at: Nagoya Marriott"); they're in it, in time
  order.
- Notes jumped 300 pt when the story question arrived after the list; it's in the first drawing or waits for another
  visit.
- With no signal, Home offered Ken the first-time welcome he'd seen three times. Wander keeps the answer on the phone and
  never offers it on a guess.
- The arrival photo for a new city played before you'd left the old one (Nagoya's at 8:30 AM in Hakata). On a travel
  day it waits until the booked train in has arrived, or you've reached tonight's place.
- Scout said the Robuchon cancellation charges "started yesterday" on the day they started. Its deadline status now says
  the day in words ("that's TODAY").
- (follow-up) Home's map marked the others' city as "today's stop" (a dark chip on Nagoya, then Tokyo) while Julie and
  Andy were at home; no city is today's for someone still at home on that Japan date. Two phone numbers side by side
  ("03-5424-1338 / 03-5424-1347") are each their own full-height row, so a tap on one never dials the other; the day's
  "Map ↗", Scout's "Copy" and a note's date link are finger-sized.
- (follow-up, from a fresh check of the above) Day summaries name the travellers as written again: turning "Ken and
  Larisa have…" into "you and Larisa have…" left the next sentence's "They check out…" pointing at Julie and Andy. To
  Larisa, Wander's words about her Guide still say "your" ("your tabs name two…", "which you note is likely kaiseki").
- (follow-up) On the morning Julie and Andy fly (Japan's evening), Home said "Now · Tapas Molecular Bar" — Ken and
  Larisa's table for two in Tokyo — and earlier "Next · 8:00 PM … Tapas". On a Japan date you're still at home, Home's
  now/next only take lines that name you. In the air, Home said "You hadn't left home yet": now "You were still at home
  for this day of their trip."
- (follow-up) "Send this day" lists a time on another clock with its clock ("12:00 PM California time") after the day's
  Japan times. On a day trip, the morning's train out folds into "Earlier today" with the evening's return; a transfer to
  tonight's hotel folds too. The arrival photo waits until you've landed on your landing day.
- (follow-up, from a second fresh check) The morning Julie and Andy fly, Japan's date is already their landing date, and
  Home's map marked Tokyo as their "today's stop" from 8 AM California time: no city is theirs until their plane is due
  to land. Larisa's Oct 5 summary said "Ken and your flight": the second of two names keeps its "Larisa's".
- (follow-up) "Ken & Larisa were to collect these at Pickup Plan" (a tab's name read as a place) → "at Shin-Osaka".
  A train's "Green" class says "Green Car (JR's first class)". On Home a free-cancellation date is "Last day … Nothing
  to do unless plans change", not a gold "Deadline". The whole-trip page says a flight's clock ("12:00 PM California
  time").
- (follow-up, from a third fresh check) No arrival photo before you've landed, whichever day is opened (in the air with
  the phone on Japan time, tapping Tokyo on the map opened Oct 13 and used up the photo). "Green" says "Green Car (JR's
  first class)" on the Next tab's train card and every train row too. Before you land, Notes doesn't call Tokyo "where
  you are" and Maybes doesn't call it "today". A line tapped on Home opens on its day and stays open (it closed by
  itself after 2.5 s and the day jumped 158 pt), opened before it's brought into view, so nothing moves.
- (Ken, Oct 10) The day's weather is the live forecast for where you are (Open-Meteo, °F, chance of rain, and when it
  was fetched — with its day when that wasn't today), kept on the phone for no signal. Her sheet's pre-trip line shows
  only when there's no live forecast, labelled "Her pre-trip estimate". (Next tab and day screens, the city band.)
- Actions quotes her Actions tab's heading as written: "Her “LT actions” list" (it isn't a person's list).
- Scout no longer has the train-status tool: it read an old, empty route list and told Scout "No train segments in your
  itinerary". For delays Scout looks up the railway's own status page and says it found it online.
- On landing day, "Getting from Narita to the hotel" leaves Next three hours after landing (was four).
- SPEC sections: Day screen (weather), Actions, Scout tools. SPEC UPDATE NEEDED.
- SPEC sections: Next, Home, Day screen, Notes, Maybes, Whole trip, Actions, Scout. SPEC UPDATE NEEDED.

## 2026-10-10 — The Second Audit's Fixes: a Still Day, No Freeze on Opening, One Ask at a Time

A second independent check, signed in as each real person, found what the first round hadn't fixed. All of it:

### Fixed
- **The day screen moved under the reader, and the 10:36 NOZOMI was briefly missing** (it drew, then the summary and
  the train arrived and pushed it down 200–400 pt — even on a day opened before). Everything the day draws (her Guide,
  the rail sheet, Wander's summaries, her other tabs, her maps and pictures, plans added in Wander) is asked for at once
  and drawn in one step; the phone keeps a copy of each. On a very slow first open the day waits up to 4 s, then says
  "Still getting the train times from the rail sheet…" rather than look trainless. The Next tab's Phrases button no
  longer arrives late and moves the header. Day screen, Next tab.
- **"Started · … charges start" over "Ended"** on Next and the day's short line: both now say "These charges apply now.
  Nothing to do — it stays booked." (A closed free-cancellation window: "Free cancellation has ended…")
- **Julie's and Andy's Home on their flight day** listed Larisa's Robuchon reminder, and "Nagoya to Tokyo" above their
  own flight. Home's Today card lists only your deadlines; on a Japan date you're still at home, her lines sit under
  "The rest is the others' plan."
- **Opening the app froze Home** (up to 1 s at a time, 2–9 s in all) while the map worked out where its names and lines
  go. That work now happens in the background (a worker), and the finished map is kept on the phone with the view it
  settled on: reopening draws it at once, nothing worked out. The map looks exactly as before. Home.
- **Hakata's arrival photo was a Christmas scene; Okayama's a winter garden.** The photo check now looks at the whole
  picture (Christmas or New Year decorations, snow, bare trees, brown lawns, cherry blossoms) and names what it sees;
  if no photo of the city's sights fits October, there's no photo. Hakata's is now Ohori Park.
- **The arrival photo landed over a day being read.** It shows only in the day's very first drawing (asked for ahead:
  Home readies today's city's photo); otherwise it waits for the next visit. Phones can't keep showing a replaced photo.
- **Actions led with "Free cancellation ends… Nothing to do"** for everyone. Deadlines that ask nothing sit below as a
  quiet line ("Nothing to do unless plans change"); "LT's to-dos" (initials no one on the trip has) reads "To-dos marked
  “LT” in her sheet"; a tick and its Undo no longer show in Recent activity; the tick confirmation sits above the tab
  bar, the screen's width (it covered the tab bar in a half-width box).
- **Julie's question read like spreadsheet cells.** Now: "Larisa is asking whether you're interested in Mashiko
  (ceramics town) — her Guide has it on Tue, Oct 13: “X, if Julie isn't interested”." "Tell Larisa your answer" says
  "Copied — paste it…" when the phone copies instead of sharing (it used to do so silently).
- **Two asks at once on a first visit** (Safari: the tour offer and "Set up Face ID"; the Home Screen app: the leaving
  card and "Set up Face ID"). One per visit, in order: the leaving card, then Face ID, then the tour.
- Small: in the air, Next says the take-off once (it said it in California and Japan time); Scout's packing answer names
  days by date (not Backroads' "Day 4") and each place once; a note told to Scout about a shop in Arita is filed under
  Arita (not the day's city); "The whole trip on one page" says "Yours (Julie & Andy)" for your own lines.
- SPEC sections: Home (Today card, map, asks), Day screen / Next, Actions, arrival photo, Scout (packing, notes).
  SPEC UPDATE NEEDED.

### Fixed (what the independent check found after that deploy)
- A passed "reconfirm" line on a day's short list said only "Ended." under "Started · … charges" — it now says Wander
  can't tell whether it was done, and to ask Larisa, as the opened card does.
- Charges that have started: Home lists them under "Now in effect" (not "Just passed"), described by whose name the
  booking is under (not "Larisa's to do"); the whole-trip page says "These charges apply now" too.
- "Done ✓" under a deadline read as already done: it says "Mark it done".
- The welcome ("Hi Andy… Show me around") arrived a moment late at the top of Home and pushed the page down a third of
  a screen: it now comes up as a card just above the tab bar, over Home, buttons on one row. Nothing moves.
- On a phone's first open the map settled late and shrank, moving the page: it never shrinks under someone reading;
  it keeps its height that visit and opens at the right height every time after.
- A tick in Actions shows on the line at the same moment as its message; "Recent activity" isn't a heading over
  nothing; Home doesn't scroll behind the "You leave in N days" card.
- Julie's Oct 13 day: her take-off said once (the Tonight box says she's on the plane and when she lands); Ken &
  Larisa's 8 PM dinner no longer opens by itself on a date she's still at home.
- A "from her … tab" line is a link from the day's first drawing (it became one a moment later and moved the list).
- A question in her Guide isn't put to someone on a Japan date they're still at home (Ken: "is Julie even in Japan when
  the event happens?" — Mashiko on Oct 13, "X, if Julie isn't interested", while she flies). The line stays listed;
  Shigaraki (Oct 28, when she's in Kyoto) is still asked.

### Fixed (a fresh tester walking Andy's, Julie's, Ken's and Larisa's next days, scored on a fixed rubric)
- Next said "Tomorrow · 6:30 PM · Yakiniku Yazawa" the evening before Andy's Ginza day, which starts at 8:30 AM at
  Tsukiji; Ken's evening said "Tomorrow · Check out" with the 10:36 NOZOMI unmentioned. Tomorrow's first thing is now the
  earliest of her Itinerary, her detailed day plan and your booked trains — on Next and Home; Home's "and N more" counts
  every stop.
- Just landed, Julie's Home first said "her Guide doesn't say" how to reach the hotel, then quoted her hotel notes. It
  never says that before her tabs are known, and keeps a copy of them on the phone.
- Cards that arrived late and pushed the page: "Set up Face ID" now comes up above the tab bar like the welcome; Scout's
  evening question is decided in the first drawing; Home draws the rail sheet's lines and plans added in Wander with the
  rest.
- On a date Julie is still at home, the others' unnamed lines (the 8 PM Tapas dinner) are said to be the others'.
- Larisa's own words ("our arrival… your arrival") are said to be hers; "In her Itinerary for this day" on days other than
  today; tapping your flight on Home opens the day at your flight; Actions says "In her list for Andy & Julie" (not
  "AB / JD Actions") and "your" list to Larisa.
- A Scout answer showed a link as "[JR Central](https://…)": it shows the name.
- SPEC sections: Next, Home, Actions, Scout. SPEC UPDATE NEEDED.
- SPEC sections: Home (welcome, deadlines, map), Day screen, Actions. SPEC UPDATE NEEDED.

## 2026-10-10 — The Leaving Card Never Pops Over What You're Doing

### Fixed
- Ken: "conflict in the UI since both are early and unexpected info… Overlap, race condition". On a slow signal the
  "You leave in N days" card came seconds late — over Scout's packing offer if Julie had tapped Scout, or over Home she'd
  started reading. Now it shows only if it's ready before she's touched anything, with nothing else open; otherwise on
  her next visit (not used up). It reads the phone's saved copy of the trip at once, so a slow signal doesn't delay it.
- Tapping Scout in the first second after opening Wander lost Julie's packing offer for that visit (opening Scout cut
  off the read bringing it, and the next read waited 15 s). A cut-off read is redone at once.
- SPEC sections: Home (leaving card), Scout. SPEC UPDATE NEEDED.

## 2026-10-10 — The Independent Audit's Fixes

An independent check, signed in as each real person, found what the day's work hadn't fixed or had missed. All of it:

### Fixed
- Julie was told she's in the air after landing (3:00–4:00 PM Japan time on Oct 14, phone still on California time):
  "today" for a person is Japan's date from their scheduled landing until their flight home (travelerToday) — Next and
  Home. Home also said "Should be in the air" then.
- Home froze 4–9 s after every return: the map worked its layout out ~9 times because Home handed it a fresh copy of the
  same lists on each redraw. The layout is kept per trip, contents and view; the map counts only a real change of view;
  Home keeps a fresh copy that changed nothing. Back on Home: map and calendar drawn at once, no freeze.
- Julie's first open stacked three asks: one ask per visit (20 minutes) — the "You leave in N days" card goes first,
  the "Show me around" offer waits for a later visit (not counted against its three offers).
- Notes: a note tidying left alone said "tidying would have changed more than a few words" (untrue) — now "Left exactly
  as you said it."; "Change" on a tidied note opened the lower-case words as said — it opens the tidied words read.
- Actions: yours first — your deadlines ("Yours (Julie & Andy)", as Home says it), the ones asking something on top;
  others' folded by whose they are ("Larisa's deadline · 1 ›"). Ticking a to-do says so, with Undo.
- Julie's Oct 13 "A question for you" now shows Larisa's words ("X, if Julie isn't interested").
- Another party's to-do (Larisa's Robuchon reminder) is off Julie's and Andy's day lists and Home; Ken still sees it.
- Oct 11 read out of time order (deadlines above the 10:36 NOZOMI): a deadline with no time waits for every train.
  "Free cancellation ends" is no longer under "Don't miss" (it asks nothing).
- A passed "cancellation charges start" said "Ended" (read as the dinner being over): "Started · … These charges apply
  now."
- The day's summary dropped in late and pushed the day down: shown at once from the phone's saved copy.
- The city photo landed over a day being read (2.6 s late): it shows by itself only if ready within ~1.2 s; a photo
  showing another season (Hakata's had Santas) or not a view of the place is passed over for the next sight's.
- Scout's packing answer: a rule for some trains isn't stretched to the HARUKA; each place named once.
- "Tap Sources to see where in Larisa's Guide…" only under answers that quote her Guide.
- Notes header solid; a waiting note's word count follows a change; the story question has "Not now" (a day).
- A phone signed in under an old name ("Andy B") takes the current one from Wander (the Maybes dot).
- Wording: "Loading..." → "Finding what needs doing…"; "Couldn't save/add" → "That didn't save/add — try again?"
- SPEC sections: Home, Next/day screen, Actions, Notes, Scout, arrival photo. SPEC UPDATE NEEDED.

## 2026-10-10 — Scout Keeps What You Tell It; Its Panel Stays Put While You Type; Julie's Packing Offer

### Fixed
- Scout's panel went off the screen while typing to it, and the tab bar floated mid-screen behind (Ken's screenshot at
  Okawachiyama). Typing, the panel was placed from the page's height, which an iPhone can misreport; it's now placed from
  the visible part of the screen itself, and the dimmed page behind covers all of what you see. iPad likewise.
- Andy's and Julie's own lines read as someone else's (since ~Oct 3): their accounts were "Andy B" and "Julie D.", and
  Wander looked for the whole name in her Guide's "Julie & Andy". Now the first name counts too (lib/guideDisplay.ts
  samePerson / hasName) — Home's "yours", the day screen's "Yours · Julie & Andy", their flights and landings, the
  "You leave in N days" card with its Japan fact (it never showed for them), Actions' "yours first", the rail sheet's
  "your next train", "Booked under your name", Notes and the evening question. The accounts are renamed "Andy" and
  "Julie" (as they know themselves); the server now takes a person's name from their account, not from the phone's
  sign-in, so a renamed person is known by the new name at once (middleware/auth.ts).
- Saving one personal setting no longer replaces the others (the server keeps what isn't sent). The unused new-member
  welcome screen sent only interests, which would have wiped the tour answer and notes settings.

### Added
- Scout keeps what you tell it about the trip — what happened, what you saw, why the day went as it did — in your Notes
  for that day, marked "told to Scout". Only your own words are kept: the server checks every word Scout passes is in
  what you said (a part of your message, or an earlier one in the conversation), exactly as you wrote it; Scout's
  rewording is refused. Private unless you ask to share. With "Tidy my dictation" on, it's tidied like a spoken note
  (misheard words, punctuation, "um"s — the original one tap away). Scout replies in one line ("In your Notes for today —
  just you."), adding one sentence only when a booking is touched. New Scout tool keep_in_my_notes.
- Julie's first visit to Scout (until Oct 13 ends, Japan time): "Ken mentioned your quip about packing…" with one question
  to tap, and Later / No thanks (Ken: "people are in a hurry … there should be a show me later option"). Later brings it
  back six hours on, at most three offers (the last without Later); asking Scout something else first counts as Later;
  No thanks ends it ("ask me what to pack" still works). With a conversation already under way it comes after it, shown
  from its first words. The answer comes from a checked list of what Americans most often say they wish they'd brought to Japan
  (services/packing.ts, official sources for the rules), tied to her own days where the Guide shows it. Andy (or anyone)
  can ask Scout for the same list; it's never put in front of him. New Scout tool packing_tips.

### Changed
- Scout no longer says "Larisa's Guide is unchanged" every time it adds a plan — only when asked.
- "Tidy my dictation" never adds feeling: no exclamation marks, emphasis or emoji the writer didn't give (Ken: an "!" he
  never said "could leak into an eventual trip story"); a tidy that adds one is thrown away, the original kept.
- The tour answer and the profile's interests are saved on their own, never the whole set of choices (a copy read a
  moment earlier could undo a newer choice).
- Settings → Tidy my dictation, Notes and How Wander works say that Scout can keep your words in Notes.
- SPEC sections: Trip notes; AI chat (Scout tools); Scout panel on iPhone. SPEC UPDATE NEEDED.

## 2026-10-09 — Actions: Yours First, Others' Lists Folded, Done Marked in Wander

### Changed
- Actions (Ken: "it seems to include old actions, non actions, and actions not for me"):
  - Your to-dos (and everyone's) come first; each other person's list is one quiet row ("Andy & Julie's to-dos · 4 ›",
    "LT's to-dos · 1 ›") that opens in place. With nothing of yours open: "Nothing for you right now."
  - A to-do from Larisa's Guide can now be marked done in Wander by the people it's for (and the trip's lead). Her lists
    with no status column ("AB / JD Actions") could never finish before. It's Wander's record — never written to her
    sheet — said with who and when ("done — Andy, Oct 14"), with "Not done after all".
  - A deadline that asks something (reconfirm, pay, book…) has "Done ✓" for whoever it's for, or the trip's lead.
    Marked done, it leaves Actions' deadlines, the day's "Today, don't miss" and Home's deadlines; its card on the day
    says "Done — Larisa, Oct 14 (marked in Wander)". "Free cancellation ends" asks nothing and has no Done.
- Scout: told which deadlines were marked done (never reminds anyone of them); its to-do list says who marked one done.
  Its "set_todo_done" on one of her to-dos now marks it in Wander instead of changing her list (which every re-read of
  her Guide rebuilt); new "set_deadline_done" ("I reconfirmed Robuchon").
- New table action_marks (key per her to-do's place in her list, or a deadline's words and date — stable across re-reads).
- SPEC sections: Actions; deadlines; AI chat parity. SPEC UPDATE NEEDED.

## 2026-10-09 — Scout's Panel Stays on the Screen; the Day's Tab Bar Changes Withdrawn

### Fixed
- Ken: "Wander is not stable. Tapped scout… Tried to expand scout panel and got second (scout gone)" — the expanded
  panel sat above the top of the screen. After typing (a note), an iPhone can go on reporting a keyboard-sized screen
  with no keyboard; Scout lifted its panel over that keyboard. Now Scout believes the keyboard is up only while a box in
  Scout is being typed in; otherwise it uses the page's full height. Rechecked when typing starts or stops.

### Removed
- Both of the day's tab bar changes (stepping away while typing; moving itself to the measured bottom) are withdrawn —
  they acted on the same misreported screen as Scout's panel. The bar is as it was before Oct 9. The floating bar Ken
  saw comes from the same iPhone misreport; to be solved without touching Scout.

## 2026-10-09 — The Tab Bar Comes Back to the Bottom (withdrawn — see above)

### Fixed
- The tab bar still floated mid-screen on Ken's iPhone after the first fix. It now finds where the screen really ends —
  from where it's actually drawn and the part of the page on screen — and moves itself there whenever iOS changes
  either (after the keyboard, a scroll, coming back to Wander). It still steps away while you type.

## 2026-10-09 — Home's Map Shows at Once When You Come Back

### Changed
- Home: the trip map was built from nothing on every visit to Home (Ken: "every time I go to home, there is a delay in
  showing the map"). Now the map built the first time is kept and used again while Wander is open, with the view it
  settled on — height, zoom and middle — so coming back to Home it's there at once, at the same size (it had also changed
  height a moment after showing). In a test browser: back to Home in about 60 ms instead of 0.7–3 s. The first Home
  after opening Wander still builds the map. The calendar was already shown from the phone's copy, its little maps kept.
- SPEC sections: Home map. No spec change in behavior beyond speed.

## 2026-10-09 — Notes Waiting for Signal Catch Up, and Can Be Changed; the Tab Bar Stays Put

### Fixed
- Notes: Ken's two notes said "waiting for signal" on full LTE though Wander already had them — the reply had been slow,
  the one quick retry was slow too, and nothing tried again until the phone went offline and back. Now, while Notes is
  open, waiting notes try again every 20 seconds and whenever Wander comes back to the front; a note Wander has leaves the
  waiting list.
- The tab bar floated mid-screen over his notes after typing (iOS leaves a bottom bar where the keyboard pushed it). It
  now steps away while you type in any box, and comes back at the bottom when the keyboard goes.
- Wander's sending of things kept on the phone runs one at a time, so nothing is sent twice when two tries overlap.

### Added
- Notes: a note still waiting for signal has "Change it" (Ken: "I wanted to edit the last note I added and could
  not"). The change goes with the note; if its first words already reached Wander, it arrives as an edit — the first
  words kept as the original — and a late resend never undoes an edit made since.
- SPEC sections: notes (offline queue). SPEC UPDATE NEEDED.

## 2026-10-09 — Rebooked Trains Said as Rebooked; the Line That's Now Opens Itself

### Fixed
- Ken's rail sheet gained a "REBOOK — ACTION" tab: five trains (Oct 11, Oct 13, both Oct 14, Oct 29) cancelled and
  rebooked on a new card, the old tabs renamed "OLD — …". Wander didn't read the new tab, so it kept showing the
  cancelled bookings' seats, and Scout could give their reservation numbers. Now a rebooking tab is recognized by its
  header (cancelled, rebooked, date, train — whatever else it has), and for each train it marks cancelled:
  - its old reservation #, seats, cost, notes and boarding note are kept only as "the cancelled booking's" — never on a
    screen or from Scout as current;
  - the train card, the Next tab's train card and Scout say "Rebooked on the new card — car and seats are on the paper
    tickets" (a paper-ticket booking; Ken: tickets picked up before cancelling, nothing outstanding); the new number and
    seats show once they're in the sheet;
  - a train cancelled but not rebooked says there's no booking for it; one not yet cancelled keeps its booking.
  - The old Shin-Osaka pickup's "not ticked" warning no longer applies to these trains.
- The sheet's "Reso #" column is read as the reservation number, like "Reservation #".
- Tapping the Next tab's train card or a "Don't miss" line brings a tall, opened line in at its top, clear of the
  header (centered, its name and time went above the screen).

### Changed
- Day screen (day design step 3): on today's screen the line that's now opens by itself — the train you're on, else the
  sooner of your next booked train and her next timed line for you, the same reckoning as the Next tab. Earlier timed
  lines turn a quieter color (still easy to read; never hidden); lines with no time never do. On a day ahead, its first
  timed line opens; a day looked back on stays short. Days with her plan keep their own "Now".
- SPEC sections: day view; Ken's rail sheet. SPEC UPDATE NEEDED.

## 2026-10-09 — Each Line of the Day Is Short Until Tapped

### Changed
- Day screen (Ken: "an absolute yes" to the layered day; designed with a UX-expert agent): each line of the day is a
  short row — its time and what it is — and a tap opens the rest in place ("Show less ‹" closes it). Only what you
  can't be without stays in sight on the short row:
  - a booked train: its times ("8:07 AM → 9:00 AM"), name and route, car, seats and reservation #, any check before
    boarding, and her Guide's other time for it;
  - a car, taxi or local leg with no booking: one thin row joined to the day ("After train · Utsunomiya station →
    Mashiko town · Car / taxi · no booking");
  - her lines: the title, a still-open question or her tabs disagreeing, a question for you (with what the rail sheet
    says about it), check-out timing, a flight's status, take-off on Japan's clock and confirmation;
  - a meal: its name, whether it's booked, and its Map; a to-do: its window and phone numbers.
  Class, "Booked · from your rail sheet", "Ken + Larisa only", addresses, sources and her notes open on a tap.
- A booking under a line of her plan (Oct 15's Yazawa) is short the same way, its disagreement still in sight.
- "Today, don't miss": tapping a line with ↓ now opens the line it points to, not just scrolls to it.
- Tapping someone else's one-line row opens it fully in one tap.
- SPEC sections: day view. SPEC UPDATE NEEDED.

## 2026-10-08 — The Day Reads in the Order It's Lived

### Changed
- Day screen, on days without Larisa's detailed day tab: everything now sits in one list in the order the day happens.
  - A car, taxi or local leg from Ken's rail sheet with no booking sits beside the booked train it connects to: right
    after the train before it, or just ahead of the next train when it goes to where that train leaves. On a day with
    no booked train, it sits by her line about the place it goes to or leaves from. (Oct 14's two Mashiko taxis were
    under "More trains"; Oct 12's Tokoname trains and Oct 23's train to Kyoto were in a separate Trains section.)
  - Her lines with no time sit right after the train or leg that goes where they name: her Mashiko day after the taxi
    to Mashiko, "Nagoya to Tokyo" after the NOZOMI 6, "Okayama → Hakata…" after the NOZOMI 9.
  - Her Itinerary's own heading for the day ("day 1 - JA Arrive (evening), KL day trip to Mashiko", "travel day") is
    one quiet line at the top, "In her Itinerary for today: …", as on days with her plan, not another card.
  - A long travel note of hers on a line folds behind "Larisa's travel note ›".
  - Her stay note's travel lines aren't repeated at the top when a train or leg in the day already makes that journey
    (Oct 8's "PT1/PT2"); they stay in the stay's note at the bottom.
  - A rail leg whose notes say only "Ken + Larisa only" says it once.
  - A line from two of her tabs names them quietly ("From Larisa's Guide — Itinerary ↗ · Activities Template ↗").
- "Today, don't miss" now includes a to-do ending today that belongs to someone in your own party, said as theirs
  ("Larisa's to-do, last day today: Reconfirm … Robuchon …"). Others on the trip don't get it. The to-do card itself
  says "Booked under Larisa Fong", not "Larisa's to do" a second time.
- The city's photo on the first visit to a city stays 1.5 seconds longer (3.1 s before it fades). Tapping the city's
  name at the top of any of its days brings the photo back; a faint picture mark beside the name hints at it.
- SPEC sections: day view / itinerary display; city arrival photo. SPEC UPDATE NEEDED.

### Fixed
- Oct 13 showed Julie & Andy's take-off as "12:00 PM" in Ken's Japan-time list, after his 8 PM dinner. That was
  California time; it now says "Wed 4:00 AM" (Japan). Any other person's one-line row on another clock is said on the
  trip's clock.

## 2026-10-08 — A Plan Added in Wander Sits at Its Time in the Day

### Changed
- On a day screen, a plan added with "+ Add a plan for this day" that has a time now sits at that time among Larisa's
  lines, marked "Added by you · not in Larisa's Guide" (or by whoever added it), with Tell Larisa and Take off this day
  on it. On a day with her detailed plan it is a row in "Larisa's plan for the day"; on other days it is a card between
  her lines and trains. A plan with no time stays under "Added in Wander" further down. Home, the Next tab and Scout
  already treated added plans as part of the day; the day screen now matches.
- Where: the day screen (tap a day from Home). Nothing is written to her sheet.
- SPEC sections: day view / itinerary display. SPEC UPDATE NEEDED (added plans interleave with Guide lines by time).

## 2026-10-05 — Scout Says "Larisa's Guide" to Everyone but Larisa

### Fixed
- Scout once told Ken "your Guide has dinner at Une Immersion". Its instructions said Larisa hears "your Guide" but not,
  outright, that everyone else hears "Larisa's Guide"; now they do. Re-asked as Ken: "Larisa's Guide has Une Immersion
  at 7:00 PM"; as Larisa: "your Dining Resos tab … your own transit note".

## 2026-10-05 — "Say This in Japanese" Gets Only the Japanese

### Changed
- Asked to put something into Japanese for someone ("ask the waiter if…", "tell the taxi driver…", "translate this into
  Japanese"), Scout replies with only the Japanese — no English, no lead-in, no pronunciation — so what's shown or read
  aloud is just the sentence for the other person (Ken: "if Scout is asked to translate something, it should assume it
  should only give the Japanese"). It uses the trip (the booking's time, the hotel and its address, an allergy). Asked
  how to pronounce it, it adds the pronunciation; asked what something means, it answers in English; Japanese into
  English (a menu, a sign) is unchanged. A request that also asks something for you gets the Japanese, a line, then the
  English.

Where: Scout's answers.

Tested: real Scout, six questions (test copy): the dinner reservation (only Japanese; 7 PM checked against her Oct 16
plan), pronunciation (Japanese + how to say it), a closed-for-a-private-event sign (English), the taxi to the Imperial
Hotel (only Japanese, with its address), Andy's allergy with "broth is fine" (only Japanese, the exception kept), a
mixed request (Japanese, then English for Ken); full backend suite.

## 2026-10-05 — Read a Scout Answer Aloud

### Added
- **"Read aloud" under each Scout answer**, beside Copy (Ken: "put a button into Scout's answer to make it read the
  answer"). The phone's own voice, nothing sent anywhere. It reads the whole answer — from that bubble to the next
  question, since an answer can come in two bubbles (one button per answer) — as words: no ** marks, a web address said as
  "a link". Japanese in an answer (a menu line, the words to show staff) is read in a Japanese voice. "Stop reading" stops
  it; closing Scout or reading another answer stops it too.

Where: Scout's panel, under an answer.

Tested: in the browser with the phone's voice stood in (7/7 — the words said, Japanese in a Japanese voice, Stop, end,
closing Scout); Scout's panel checks 32/32; Playwright 20/20. On a real iPhone: not yet heard.

## 2026-10-05 — Ask Scout From a Link (for a Siri Shortcut)

### Added
- **wander.up.railway.app/?ask=<question>** opens Wander with Scout asking that question (Ken: the fastest way to ask
  Scout with Siri — a Shortcut that dictates the question and opens this link). The question leaves the address at once,
  so a reload or Back never asks it twice. Signed out, the link opens the sign-in first and the question isn't asked.

Where: any page's address; Scout's panel opens with the answer.

Tested: in the browser, signed in — the question reaches Scout once, word for word; Scout open with the answer; the
address cleaned; a reload doesn't ask again (4/4); Playwright 20/20.

## 2026-10-04 — "Show me around", Offered Up to Three Times; Kyoto Mon and Tue Tabs Open Exactly

### Changed
- **"Show me around" is offered up to three times** (Ken: "I'd like it offered at least 3x with Yes, Next time, No
  Thanks"). The welcome card on Home offers it with "Show me around", "Next time" and "No thanks". "Next time" brings it
  back on a visit at least 12 hours later; an offer not yet answered stays on Home for the rest of that visit. The second
  and third offers are one line ("Want a quick look at the buttons along the bottom, Julie? Six short steps."); the third
  has no "Next time" and says it's the last, and that it's always in Settings. The answer is kept per person on Wander,
  so a new phone or the Home Screen app doesn't ask again (and an answer this phone kept but never sent goes the next
  time). Before, one tap of "Got it" retired it for good on that phone. Anyone who saw the old card counts it as the
  first offer.
- **Larisa's Kyoto Mon 10/26 and Tue 10/27 tabs** now open at the exact spot from Sources (Ken's links; 17 of her 28
  tabs have their address — the rest are reference tabs, opened with the tab and cell said in words).

Where: Home's welcome card; Sources links.

Tested: the three offers across visits in the browser (11/11 — Next time, the 12 hours, the last offer, No thanks kept on
Wander with her other preferences, a new device not asked again, the tour starting); Sources walk with the Kyoto tabs;
all walk-throughs; Playwright.

## 2026-10-04 — A Status Settled by Hand Reads as Done

### Fixed
- Ken finished designating the IC cards for the Oct 6 NOZOMI 77 and changed the rail sheet's status cell from
  "PENDING" to "Done (my suica and her pasmo are confirmed in the reservation) — SmartEX: verify …", keeping the rest of
  its words. Because the leftover words still said "verify", Wander would have kept the reminder under "Today, don't
  miss" in amber. A status that starts with Done, Complete, Confirmed, Verified or ✓ is now settled: it shows on the
  train in the color of a thing done, never under "Today, don't miss", and Scout is told it's done.

Where: the day's trains, "Today, don't miss", the Next tab's train card; Scout's view of the rail sheet.

Tested: his real cell, read into the test copy — the status shown as he wrote it, in green, no reminder; the day-page
risk check now follows the sheet either way (20/20); rail-sheet tests 18/18; Playwright 20/20.

## 2026-10-04 — Scout's Conversation on Every Device; Reading Larisa's Oct 4 Copy

### Added
- **Your Scout conversation is the same on every device** (Ken: "When I change devices or change between a webpage
  and web app … I seem to lose the history"). Each answer was always saved on Wander; the screens showed only the copy
  on that device — and an iPhone's Home Screen app keeps its own, apart from Safari. Scout's panel now reads the saved
  conversation when it opens and when the app comes back to the front: your own questions and answers on that trip,
  with each answer's sources, place cards, screens and directions. What only that device has stays in its place — a
  question that didn't get through, a just-arrived answer not saved yet. "Start fresh" now asks "Clear this
  conversation on all your devices?" and starts fresh on all of them (a marker; what was said stays saved). Reading the
  conversation back never counts against Scout's "a moment to catch up" limit.

### Fixed (her Oct 4 copy, kept as "Japan Oct 2026-6")
- **A sentence in her Hotel column is her note, not a hotel.** Itinerary T40 — "AI estimates our arrival to the hotel
  (6:15-6:45p) and your arrival (6-6:30p) and to aim for dinner between 7-7:30p" — was read as a second hotel for
  Oct 14–17 ("more than one place to sleep tonight"). Now it's a note on Oct 14, in her words; a hotel name with a
  bracketed note ("Hotel Granvia Okayama (chk in 3p, chk out 12p)") stays a hotel.
- **A pasted copy of Ken's rail sheet** (her new tab "COPY of Ken Rail sheet") is known by its column headings. Its rows
  had been read as her words — credited to her Guide, and pinned to the Four Seasons ("Four Seasons: 'HARUKA 31'"). The
  tab is kept, with one line saying what it is; Scout says it's a backup and answers trains from Ken's sheet itself.
- **Personal email addresses and US phone numbers in her tabs are left out** (the Four Seasons tab holds a forwarded
  confirmation email with Ken's and Larisa's addresses and Ken's phone, which Scout read as they were). A hotel's or
  restaurant's own address and Japanese numbers stay.
- **The rail sheet's answer under a question put to you** shows for any such question, not only one ending in "?"
  (Julie's Oct 13: the Mashiko question now lives only as "X, if Julie isn't interested" in her Activities tab).

Where: Scout's panel; every screen reading her Guide. Server: GET /api/chat/history, POST /api/chat/fresh;
guide/itinerary.ts (hotel note), guide/importSnapshot.ts (rail copy, personal contacts), sources/filter.ts.

Tested: conversation tests 7/7 (your own only, in order, with cards and files; others refused; Start fresh everywhere,
nothing deleted); three browsers as three devices 9/9; reader tests (hotel note, rail copy) 4/4; personal-contacts
tests 3/3; her copy imported into the test copy and read back line by line (no second hotel; one line for the rail
copy; no personal address left, hotel numbers kept); real Scout on Oct 14's note and on the rail copy (both right);
every walk-through; Playwright; full backend suite 1178/1178.

## 2026-10-04 — Scout Never Gives a Link or a Website Step It Hasn't Seen

Ken, collecting his JR West tickets with Scout's help: Scout told him "under 'Regular Ticket Online Reservations' the
third option is 'Reserve Lookup'" and gave a link it had never opened — the link was dead and the steps a guess. It
also sent him to Larisa's emails for a number he had set himself, and kept answering at length while he worked one
screen at a time.

### Fixed
- **Links:** a link in Scout's answer must be one Scout saw while answering — in her Guide, the rail sheet, a document,
  a file sent, a tool's result, a search result or a page it opened. Wander checks every answer: a link Scout never saw
  sends Scout back once to open it or take it out; one it keeps anyway is marked "(Wander couldn't check this link —
  Scout didn't open it)". Scout's own earlier words never count as having seen a link.
- **Website and app steps** come only from a page Scout opened, the rail sheet's steps or the person's screenshot; asked
  for a page, Scout searches the service's own site and opens it first. Otherwise it says it can't see that screen and
  asks for a screenshot.
- **Who did it:** who booked, paid, set a number or holds an email only when a source says so — a booking's contact or
  card owner isn't who made it.
- **Hedges are claims:** "it should be in the email" only with where it comes from; otherwise "I don't know".
- **Step by step:** while someone works through a screen ("next", "one step", screenshots), Scout gives only the next
  step asked for.

Where: Scout's answers (backend/src/routes/chat.ts rules; backend/src/services/links.ts check).

Tested: link-check tests 6/6; real Scout on Ken's three failed questions (test copy), asked again after each change —
final: every link opened and live (200), no invented screens or steps, no guessed booker, one step when asked. Measured
Scout thinking before answering (test server only, SCOUT_THINKING): the same honesty, the same time, about the same
cost — not turned on.

## 2026-10-04 — Scout's "Working" Words Say What It's Doing

### Fixed
- While Scout worked on an answer it always said "Looking in Larisa's Guide…" — a fixed line from when her Guide was
  its only source. Ken, asking about a paper-ticket screenshot, read it as Scout checking the wrong place. Every question
  goes with all of its sources at once (her Guide, Ken's rail sheet, Backroads' itinerary, anything sent, the web when
  Scout looks), so it now says "Reading your picture" (or "pictures"), "Reading what you sent" for a PDF or document, or
  "Going through the trip". After a while it still says "Still working — a long answer takes a minute or two".

Where: Scout's panel, while an answer is on its way.

Tested: the file-attachment browser check 32/32 (the words for a PDF, a picture and a plain question), Playwright 20/20.

## 2026-10-04 — The Day Screen, Second Pass: Trains in Place, "Today, Don't Miss", Quieter Links

The rest of the UI review, built rather than listed (Ken: "build what you know must be built unless you need me"), each
change checked for what could go wrong for someone using Wander on the trip.

### Changed
- **Each of your trains is drawn once, in the day itself:** under her line when it names the train (Oct 29: HARUKA 31
  under "Board reserved HARUKA"), else at its time; on your landing day the airport leg follows the landing. The line
  keeps what you need on the platform — car, seats, reservation number, anything still to check ("PENDING — SmartEX…")
  — and "Reservation, notes and steps ›" opens the rest in place (the sheet's notes, the ticket pickup's steps, its tab).
  The Trains section keeps only what isn't in the day (the others' trains, folded; a leg with no booking) and is called
  "More trains" then, or is gone. On another day, where her Guide has the train at another time is said with the train;
  her line doesn't repeat it in amber. The rail sheet's "as Wander last read it …" moved to the foot of the day ("The
  trains are from your rail sheet, as Wander last read it Sat, Oct 3, 5:02 AM Japan time."). The Next tab's train card
  and Home's links to a day's trains go to the train itself.
- **"Today, don't miss"** (or "Don't miss" on another day), right under the summary: the ticket pickup card on its day,
  then each thing to check once — today's disagreement between the sources, her open question for the day, a train
  still marked to verify, your own deadline ending that day, a line where her tabs name two places — each with ↓ to its
  line. Four show; more open in place. (On Oct 6 the SmartEX check had been on the third screen; on Oct 25 the two e-bike
  meeting points on the second.) The Next tab keeps its own order.
- **Quieter source links:** "From Larisa's Guide — the Itinerary tab ↗" in small gray, a faint underline, still a 44-pt
  tap; when it opens her sheet at the exact cells, the words no longer spell them ("F7:Q7"), and a screen reader still
  hears them. A tab Wander has no address for still names its cell, so it can be found by hand.
- **Someone else's line on a split day** is one quiet row at its time ("Ken & Larisa · Day trip from Tokyo to Mashiko ›"),
  opened in place; opened from Home, it shows whole.

Where: the day screen (trains, the cards and the folded rows on the Next tab too). SPEC sections: Day view.
SPEC UPDATE NEEDED: trains in the day, "Today, don't miss", others' lines folded on split days.

Tested: a risk check written from Ken's question "what bad thing can happen" (21/21: car, seats and reservation in sight
without a tap; NOZOMI 77 and HARUKA 31 each drawn once; every ↓, the Next tab's train card and Home's #trains link land
on the train; Julie's landing and hotel help still up top; Larisa's to-do not amber on Julie's page; "ASK KENJI…" still
on Ken's Oct 14 and the Bizen question on Oct 7; links 44 pt with their cells for a screen reader); every fact on the
seven reviewed days before the change is still on screen without a tap (only Ken & Larisa's Kenji note is one tap away on
Julie's and Andy's days, by design); every walk-through; Playwright; the file-attachment check.

## 2026-10-04 — The Day Screen, Reordered: The Day in Brief First, Each Booking Said Once

Ken asked for a fresh opinion on the order and layout of each day page (his six points on Oct 6: the landing line, her
note, the weather, the summary, the actions, the order). A UI reviewer with no part in building it read seven days as
Ken, Larisa, Andy and Julie and found the same booking said two to four times and the top of the page set by whatever
data the day had. Its rule, now the page's: first the day in a few sentences, then what you can't get wrong, then the
day by the clock; reference goes last.

### Changed
- **The city band carries the day's quiet facts:** her forecast as one line ("Larisa's forecast: lows 64, highs 80",
  with its small picture), "With Backroads · day N of 8" on a Backroads day, and "Send this day ›" beside the city's
  name. The separate weather row and the Backroads card are gone.
- **Wander's summary of the day comes first** under the band (on Oct 6 it began about 435 pt down).
- **The "You land at …" box** shows on the day screen only when it says something the day doesn't: that earlier lines
  are the others' (a split day), or how to get from the airport to the hotel. On Oct 6, with no one else in Japan, it
  only repeated the 2:50 PM line. The Next tab keeps it as what's next.
- **Her note for a whole stay** folds to one row at the bottom of each of its days ("Larisa's note for the Okayama stay,
  Oct 6–8 ›"), opened in place. On a stay's first day it used to lead the page (Oct 6 began with tomorrow's Bizen). Its
  open question still rises to the top on the day whose lines name it.
- **On your landing day, lines with no time come after you land**, in her sheet's order, and the airport leg with no
  booking sits right after the landing (Oct 6: land 2:50 → HARUKA to Shin-Osaka → her Osaka → Okayama line, Rikuro,
  Shinkansen → 6:17 PM NOZOMI 77). The airport train had been only under Trains, two screens down.
- **Each booking said once, under her line for it:** a booking at the same time naming the same thing (the 6:35 PM
  flight, Yazawa, Shiraume, "Backroads ends" with the $250 tip) and a check-out beside her line that says "check out"
  at that hotel are drawn under her line, smaller; "Also in her Guide for today" keeps only what has no line of hers.
- **A sources' disagreement said at the top today** is not repeated in amber on her line; the line points up ("The
  sources give two times for this — see the top of the day ↑"). Oct 29's HARUKA times had been said four times.
- **Someone else's to-do isn't amber:** a deadline booked under another traveller reads "Larisa's to-do · …" in plain
  colours; amber stays for the person who must act.
- **A check-out on a morning you leave earlier** says "Check out before 8:30 AM · Meet Backroads, Courtyard by Marriott
  Tokyo Station", with the hotel's own 12:00 PM below, smaller (only a leaving line counts: a train, a flight, a
  transfer, meeting Backroads). Day summaries are told the same: a hotel's check-out time is only the latest allowed.
- **The footer** ("Larisa's Guide, as Wander last read it …") is always gray; amber is kept for things to check.

Where: the day screen (and the Next tab where they share parts: the band, the stay note, deadlines, check-outs).
SPEC sections: Day view / execution screens.
SPEC UPDATE NEEDED: the day screen's order (band facts, summary first, stay note folded, bookings under her lines).

Tested: the reviewer's seven days photographed before and after; every walk-through; Playwright; type checks.

## 2026-10-04 — Give Scout Anything: Drag It In on a Mac, Paste It on an iPhone

Ken: "User should just drag (Mac) or paste (iOS) anything and Scout should parse and make sense of it: picture with
text, pdf, text, etc." Learned from Maria's attachments.

### Added
- **Drag a file anywhere onto Wander (Mac, iPad):** the screen says "Drop it here — Scout will read it"; dropping it
  opens Scout with the file waiting by name above the box, ready for a question.
- **Paste a file into Scout's box (iPhone, Mac):** a picture shows as a small copy of itself; a PDF or document by its
  name. Pasted words stay words. A picture copied from a web page, or a file copied in the Finder, comes in as the file
  (the clipboard's HTML or file name alone isn't taken as words).
- **The paperclip now takes files too**, not only photos: PDFs, Word documents (.docx), text, CSV, email (.eml) and web
  pages, several at once (up to 6 per question; 10 MB each).
- **What Scout does with them:** pictures are read (and translated); PDFs are read page by page; Word and text files by
  their words. Sent with no question, Scout says what it is and what in it matters for this trip — the day, place or
  booking in Larisa's Guide it touches, and whether they agree. Where a file and her Guide differ on a time, a place or a
  booking, Scout shows both and never picks one. A file Scout can't open (an iPhone HEIC photo, a zip) is named as unread,
  never guessed at; a very long text is read in part and Scout says so.
- **Sources show a sent file as that file:** "PICKUP-EMAIL.TXT — NOT LARISA'S GUIDE", with its page for a PDF and the
  words quoted, and "Sent with the question — Wander doesn't keep it." Nothing sent is stored; the saved conversation
  keeps only the file names.
- Scout's hello, the paperclip tip and the Show-me-around Scout step say how to give Scout a file.

### Fixed
- **Escape closes the Sources panel, and only it** (Mac or iPad keyboard). Before, Escape made Scout small behind the
  panel, or did nothing, depending on where the focus was.

### Removed
- The old document-wide paste/drop capture on the Trip Overview and Plan screens (it sent pasted text to the old import
  extractor). Dropping or pasting now always goes to Scout. The hook's code is kept, unused.

Where: Scout panel (box, paperclip, the row of waiting files), anywhere on screen for a drop, Sources panel.
Server: `backend/src/services/attachments.ts`; `/api/chat` takes `attachments` (25 MB request limit on that route only).
SPEC sections: Scout / AI assistant; capture ("Capture never blocks" — capture by paste/drop now goes through Scout).
SPEC UPDATE NEEDED: Scout reads files dragged in, pasted or attached; paste/drop capture on Overview and Plan removed.

Tested: attachments unit tests 16/16 (pictures, PDFs, a real Word document, broken and unknown files, limits, citations
to a sent file); a browser check 29/29 — a PDF dragged onto a Mac screen and sent byte for byte with Enter, two dropped
and one taken off, a picture sent with no words, a file too large, a pasted picture on iPhone (WebKit), the paste rules,
the paperclip with five files, Try again after a failure resending the files, Escape on Sources; real Scout, three
questions: Backroads' PDF (recognized, cited by page, nothing conflicting), an email whose meeting time and hotel
differ from her Guide (both shown with sources, nothing picked), and a Japanese menu photo for Andy (each dish
translated, allium dishes named, words to show staff).

## 2026-10-04 — Copy a Scout Answer; Selecting Its Words Works on iPhone

### Fixed
- **Selecting words in a Scout answer on iPhone.** Ken: "a long press gives tactile feedback but doesn't actually
  select anything." After asking, the typing box keeps focus; every small move of the iPhone's visible area (a long press
  makes several) put the cursor back in the box — which takes any selection away — and scrolled the conversation to its
  end. Now that happens only when the keyboard actually rises or falls, never while words are selected elsewhere, and the
  conversation never jumps while someone is selecting in it. (A WebKit check reproduces the old loss of the selection
  and passes now.)

### Added
- **Copy under every Scout answer**, beside Sources: the whole answer as plain words, for pasting anywhere ("✓ Copied the
  answer").

Tested: a WebKit check of selection with the box focused (fails on the previous build, passes now), Copy in the browser
(the whole answer, plain), Scout one-tap 3/3, iPad Scout 8/8, Sources panels, Playwright 20/20.

## 2026-10-04 — A Date When Charges Start Is Not a Last Day

### Fixed
- **Cancellation deadlines that say when charges start.** Her new copy's reading of the La Table de Joël Robuchon
  booking says "… (Oct 17): free cancellation ends — 60% charge from this date" on Sat, Oct 10 (the policy charges 60%
  from 7 days before). On Oct 10 the screens labelled it "Today is the last day", and Scout's status line said "OPEN NOW —
  last chance Oct 10" — Scout would have told Larisa she could still cancel free that day. A deadline whose own words say
  charges start that day now closes as the day begins: Scout's status says "free through the end of Oct 9; charges start
  Oct 10" (then "PASSED — charges apply"), and the screens show it as ended on Oct 10, never "Today is the last day".
  Oct 10's day summary on production says "from today, cancelling the October 17 Robuchon dinner costs 60%".

Tested: charges-from tests 3/3, a browser check of Larisa's Home and Actions on Oct 9 and 10, Playwright 20/20, all
walk-throughs, full backend suite.

## 2026-10-04 — Larisa's Oct 3 Copy: Her New Lists, Backroads Dinners, and a Renamed Stop

Her Oct 3 copy (kept as "Japan Oct 2026-5") added things in new shapes. Each was read cell by cell before production.

### Added
- **Her informal to-do lists in the Actions tab.** Under her Actions table, in the Notes column, she started
  "AB / JD Actions" (Train to Hotel · Cash at ATM · Using Suica cards for train · Let Chase know we will be in japan)
  and "LT actions" (Chase Sapphire). Rows with nothing in the Actions column were skipped, so they reached neither the
  Actions screen nor Scout. Now a cell ending "actions" or "to do" heads a list, and the cells under it are its
  to-dos, in her words, each noted "In her “AB / JD Actions” list". Her initials become names on the Actions screen and
  in Scout's to-do list — "AB / JD" is "For Andy & Julie" (JD is new); initials no one has, like "LT", stay as she
  wrote them.
- **Her Backroads dinners, by day.** Her Dining Resos tab now has a "Backroads" section of dinners labelled "Day 1" …
  "Day 7" instead of dates (Ritz Carlton, the Bar Lounge's ramen, Shirakabeso, "Dine on Your Own — we're eating soba…",
  Six Senses). Each is now on its day screen — Day 1 is the first Backroads night in her Itinerary (Sun, Oct 18) — and
  says so: "Her Dining Resos tab lists this under Backroads, Day 3 — Wander dated it from the first Backroads night in
  her Itinerary." The note beside one ("see below") is shown as her note, not as an address.

### Fixed
- **A renamed stop keeps its place on the map.** Her Itinerary now says "Nikko → Izu Peninsula" where it said
  "Shirakabeso". Wander matches stops by name, so "Izu Peninsula" was a new stop with no location, and the Home map
  would have lost stop 7. A stop with no location now takes it from Wander's note on its stay — Shirakabeso, placed at
  1594 Yugashima from Backroads' description. A stop is never given an old stop's pin by its dates alone.

Tested: actions-lists tests 6/6 (her layout, invented to-dos and dinners), a browser walk as Andy 11/11 (the four
to-dos "For you & Julie", Oct 20's ramen and Oct 23's soba with the dating line), the Home map at 402 pt (stop 7 "Izu
Peninsula", nothing overlapping), real Scout 2/2 on the new copy (read word for word), Playwright 20/20.

SPEC UPDATE NEEDED: reading her Guide — informal lists in her Actions tab; Backroads "Day N" dinners.

## 2026-10-04 — Backroads' Itinerary, a Source for Scout

### Added
- **Backroads' detailed itinerary is a source Scout reads and cites.** Ken gave Wander Backroads' 18-page itinerary
  (a PDF). Larisa's Guide gives the Backroads week a line a day ("day 7 - hike, lunch"); the itinerary gives each day in
  full — where to meet and what to bring on Oct 18, the rides and hikes with their distances, rafting and a sake
  brewery, which dinners are included, the bullet train to Izu, how the trip ends — plus meals and dietary rules,
  trains and airports, weather, documents and terrain.
  - Transcribed from the PDF in reading order, Backroads' words as written (kept privately in trip-data); its days
    dated from Day 1 = Sun, Oct 18, the day her Guide meets Backroads. Recorded on the trip with
    scripts/set-trip-document.ts; every new Guide copy keeps it (proved with a re-import).
  - Scout reads it as its own section, "Backroads' own words, given to Wander by Ken — NOT Larisa's Guide", and calls it
    Backroads' itinerary. It's their general itinerary (dated May 7, 2026), not one for the exact departure; Scout says
    so when it matters, and says both when it and her Guide differ.
  - "Where this came from" shows it as "Backroads' itinerary — not Larisa's Guide", with the day and page and their
    words, and "Backroads' general itinerary, dated May 7, 2026. Details can differ for your departure."
- **"Open at this spot in her sheet" opens 15 of her 26 tabs exactly** (Ken's links, Oct 4): the Itinerary, Flight info,
  Tokyo Hotel Info, Dining Resos, the Tokyo day tabs, three Kyoto day tabs, both Kyoto hotel tabs, Mark & Steve's email,
  Activities and Actions.

Tested: real Scout 5/5 on Backroads days (written from the PDF before running; every answer read word for word and its
facts checked — the rail-sheet quote it used is in Rail Detail T17), trip-documents tests 4/4, a re-import that keeps
it, the Sources panel in the browser 5/5.

SPEC UPDATE NEEDED: sources — documents given to Wander (Backroads' itinerary).

## 2026-10-04 — People's Own Travel Numbers Stay Out of Wander

### Changed
- **People's own travel numbers are left out of everything Wander shows or says.** Ken: "unless the info passes
  through the vault in a safe way, Wander should not surprise people by surfacing their personal info." Her Flight info
  tab holds a picture of United's confirmation for Julie and Andy; Wander reads every word of a picture, so their Known
  Traveler, eTicket and MileagePlus numbers, a phone number, an email and the total paid were on Home's "tab by tab",
  in Find, and in what Scout reads.
  - Known Traveler, Redress, eTicket, frequent-flyer, passport numbers and birth dates: the number goes, the label stays
    ("KTN [left out by Wander]"). In a record that carries one of those, its phone, email and total go too. A hotel's
    phone in an ordinary picture stays; so do flight times, confirmation codes and names.
  - A picture holding them isn't shown in Wander: "Wander keeps this one to Larisa's sheet — it has people's own travel
    numbers on it." (Home's tab by tab; Scout's "Where this came from"; the day screen doesn't offer it.) The server
    won't send it to a phone at all.
  - Every new Guide copy leaves them out; the words already saved were cleaned once on production
    (scripts/mask-personal-numbers.ts — one row, Flight info). Scout had never said any of them.
- **"Open at this spot in her sheet" opens her current sheet.** The address Wander recorded in April was her earlier
  spreadsheet. Ken's links (Oct 4) are from "Japan Oct 2026", the one she works in; Wander now uses it, with exact tabs
  for Dining Resos and the three Tokyo day tabs; other tabs open her sheet with the tab and cell named in words.

Tested: personal-numbers tests 9/9 (invented numbers: words, the three picture routes, Find), a browser walk as Andy
and as Larisa (one picture held back, the other three open, no number on screen) 10/10, Playwright 20/20.

SPEC UPDATE NEEDED: privacy — people's own travel numbers and the pictures holding them.

## 2026-10-04 — "Taken Off the List" Counts What You Just Removed

### Fixed
- **Maybes:** right after removing something, the bottom of the city's list didn't say so. Ken took TeamLab off Tokyo's
  list on his iPhone, scrolled down, and found no "Taken off the list"; the slim "Put it back" line where the card was
  was the only sign. The fold now counts everything off the list, the one just removed too. (The Maybes tab, bottom of
  each city's list.) Tested: Maybes walk 54/54, Playwright 20/20.

## 2026-10-03 (night, last) — Remove Anything From Maybes; One Warning, Not Two; a Quieter Home Feed

### Added
- **Remove on any item in Maybes, for the person who put it there and the trip's organizer.** Ken: "I know we're going
  to TeamLab in Kyoto, so I can remove it as a maybe for Tokyo" — and "It is for the person who added it and me."
  - Larisa can remove her Guide's ideas; anyone can remove their own maybe; Ken (the trip's first member) can remove
    anything. Nobody else sees the button.
  - Removing takes the item off that city's list for everyone. Nothing is deleted: notes, "I'm in"s and a day it was
    put on all stay. Larisa's Guide never changes, and a new copy of it keeps the item off (a renamed idea too).
  - Where the card was, a slim line: "“…” is off Tokyo's list for everyone. Put it back". At the bottom of the list,
    "Taken off the list · n ›" shows what's off and who took it off; Put it back is there for the same people.
  - The button is a quiet × at the end of the card's name line. As a word it took a row of its own on every card
    Larisa and Ken see. It asks first: "Remove this maybe?", "Take Andy's maybe off the list for everyone?", or "Take
    this off Tokyo's list for everyone? Larisa's Guide keeps it."
  - Scout: remove_from_maybes and put_back_on_maybes, same rules (take_back_maybe still works). Schema:
    experiences.removed_by, removed_at (pushed to production and the test copy before deploy).

### Fixed
- **A dinner's "Her tabs differ" said twice on the day screen** (Yazawa, Oct 15: on her plan's line and again on the
  booking below it). It's said once, on the booking beside its address; the plan line says "Her tabs differ on where
  this is — her booking, with its address, is below ↓" and scrolls there.
- **"…this address is her Dining Resos tab's" where no address shows** (Home, the Now and Next cards). There it says
  "her Dining Resos tab gives another address — on the day's screen" (or "— below").
- **Home's Recent activity**: "… is no longer in on …", an "I'm in" taken back, and taking a maybe off or putting it
  back are no longer posted there. An item taken off the list keeps none of its lines there until it's put back.
- **Actions' link to Maybes said "Ideas ›"** (the tab's old name). Scout's own descriptions of the Maybes screen
  ("in Ideas", "Take back") now match what's on screen.
- **"Ken's in too" flashed on Larisa's cards** for a moment while the list of who's on Wander loaded.
- A quick Put it back → Remove could reach the server in the wrong order and undo the removal; the two now go in the
  order they were tapped.

Where: the Maybes tab (every card; the bottom of each city's list), the day screen's plan, Home's Today card and
Recent activity, Actions.

Tested: Maybes tests 20/20 (who may remove, put back, a new Guide copy, Scout, Home feed), Maybes walk 53/53 (Andy,
Ken and Larisa in three browsers), real Scout 4/4 on the Maybes actions from plain speech (a maybe, "I'm in" on the
right one of two similar ideas, Ken removing Tokyo's TeamLab and not Kyoto's, Andy refused on Larisa's idea with who
can) — every reply read and its facts checked against her Guide, Playwright 20/20, all walk-throughs.

SPEC UPDATE NEEDED: Maybes — Remove and Put it back, who may; the day screen's single "tabs differ" note.

## 2026-10-03 (night, later) — Maybes: Shorter Cards, Today/Tomorrow, Filters by Day and Kind

### Changed
- **Shorter Maybes cards, with every word and button kept.** A plain card went from about 241 pt to 159 pt (34%), and
  Tokyo's list is 22% shorter overall. People's notes and Larisa's longer comments keep their full space.
  - A short place ("Ginza") sits on the name's line at the right.
  - "Interested" and the day it's on share one line, with the day as a small chip ("Her plan · Thu, Oct 15 ›") whose
    tap area is still 44 pt.
  - "Seen by" joins the Interested line.
  - The buttons sit closer, so they take two rows instead of three. "Remove" on your own note sits at its line's end.

### Added
- **Today / Tomorrow tags** beside an idea's name when it's on that day's plan, someone put it on that day, or it's a
  small maybe said today.
- **Filters**, in one sideways-scrolling row under "Show:":
  - **Next 2 days**.
  - **Themes**: Food & drink · Temples & history · Art & craft · Shopping · Nature · Other.
  - One theme at a time; tap again to clear. If nothing matches, the screen says so, with "Show everything".
- **Themes:** her restaurant section is Food & drink. Everything else is read once by a fast, inexpensive model:
  her ideas once (scripts/tag-themes.ts), a maybe when it's posted, in the background. A theme is only ever a filter,
  never stated as a fact. "Other" when unsure. A new Guide copy keeps themes it used to clear.
  New theme value "shopping" (schema).

### Fixed
- **Home map, the Karatsu/Hakata marker:** the line from Okayama now comes into Karatsu's "2" from above. The line to
  Nagoya leaves Hakata's "3" below. Before, the line from Okayama ran along the bottom of the marker under "3", and the
  trip seemed to go from Okayama into Hakata. Each line has one more shape to try: a long, straight lead into a shared
  marker's own half. Checked by eye at 393, 402 and 440 pt and on the iPad. A fresh review runs once helper agents
  are available again.

Tested: Maybes walk 40/40 (filters, Today tag, Tell the group, Remove), Playwright 20/20, all walk-throughs, map walk
72/72.

SPEC UPDATE NEEDED: Maybes card layout, filters by day and theme.

## 2026-10-03 (late night) — Tell the Group on Anything; Remove; Okayama's Name Off the Line

### Changed
- **Tell the group** is on every item on Maybes, including Larisa's ideas. Hers go out as "From Larisa's Guide: …" and
  a group maybe goes out under its writer's name (Ken, Oct 3: "any item, with the original source").
- **"Take back" is now "Remove"**, for your own maybe ("Remove this maybe?") and your own note ("Remove your note?").

### Fixed
- **Home map, iPhone 17 Pro width:** the line from Karatsu/Hakata to Nagoya no longer runs under "Okayama start".
  When a name has a line under it, that line and a neighbouring one may take other curves together, with no new
  crossing. Each candidate is screened quickly and named carefully, and if none comes out clear, the old layout stays.
  Fresh review: the Pro Max and iPad pass. On the 17 Pro and iPhone 16, the line into Karatsu still runs along the
  bottom of the 2|3 marker, which is next. On the plain iPhone 16 the Okayama line remains too.

Tested: Maybes walk 36/36, Playwright 20/20, all walk-throughs.

## 2026-10-03 (night) — Asking Scout in One Tap

### Fixed
- **Asking Scout starts in one tap.** The Scout tab, and any "Ask Scout" button, opens Scout with the cursor already
  in the box and the keyboard up, in the same tap. Ken: asking took two or three taps, one to open, one to raise the
  keyboard, sometimes another before the cursor showed. When the panel resizes around the keyboard, Wander sets the
  cursor again, because an iPhone can keep the box focused but stop drawing the cursor.
- **On an iPad, Scout's panel sits above the bottom bar**, held either way, and above the on-screen keyboard. It used
  to cover the bar's Scout button.
- **Scout no longer repeats Wander's own labels** such as "(no time given)". It says "Larisa's plan doesn't give a time
  for it". Scout's description of the screens says Maybes, not Ideas.
- **Home map:** a stop's name set on two lines ("Okayama" over "start") lines up on the left.

Tested: WebKit (Safari's engine), one tap to type (3/3); iPad sideways and upright (8/8); backend 1116/1116;
Playwright 20/20; Maybes walk 34/34. The real iPhone keyboard can't be simulated, so Ken checks that on his phone.

## 2026-10-03 (later) — Tell the Group, on Every Maybe

### Changed
- **Tell the group is on every maybe card**, anyone's, not only beside "On Tokyo's maybes." just after Send. Ken looked
  for it a minute later and it was gone, and someone else's maybe couldn't be passed on. It sends the writer's name, the
  words, the link and the city ("Andy: maybe kakigori… (on Wander's maybes for Tokyo)") to the iPhone's share sheet.
- A late reply to I'm in no longer wipes the line another tap just showed ("Copied — paste it into your group text.").

Tested: walk-through 34/34 (Ken forwards Andy's maybe under Andy's name), Playwright 20/20.

## 2026-10-03 — Maybes: the Group's Shared List of "Maybe We Should…"

### Added
- **Maybes** (the bottom-bar tab that was Ideas; Ken: "a shared list of maybes"). Each city's list starts with a box:
  "Maybe we should…". A few words, a link if there is one, Send, and it's on that city's list for everyone.
  - A link in the words is kept as its link ("Instagram post ↗").
  - With no signal it waits on the phone and goes out when signal is back.
  - Saying it means you're in on it.
  - **Tell the group** (after Send) opens the iPhone's share sheet with the words and link, for the group text.
- **The group's maybes**, newest first, above Larisa's ideas ("Things to do · from Larisa's Guide").
  - Each says who and when ("Andy · 12 min ago · New").
  - "Seen by" lists the others who have looked at that city's list since.
  - A small maybe from a day before today (no link, not on a day) folds into "Earlier · n ›".
- **I'm in** on any maybe or any of her ideas. Tap again to take it back.
  - "Interested:" is one line: her Activities tab's X marks and Wander's I'm in together, one name a person, "you"
    for yourself, in the order people said so.
  - "Julie's in too" appears for the person beside you in her Guide who isn't on Wander ("Julie (via Andy)").
  - Your own X in her Guide already counts, so it has no button.
- **Take back** your own maybe (with "Take this maybe back?"). A day it was put on keeps its plan.
- **Something new**: a dot on the Maybes tab, and one quiet line on Home ("Andy has a maybe for Tokyo: “…” · and
  1 more ›"). No phone alerts.
- **Scout**: "maybe we should…" → add_maybe. "I'm in", "count me in", "Julie's in too" → im_in. "Never mind the ice
  cream" → take_back_maybe. "Flag this for the group" is now I'm in.
- Server: routes/maybes.ts and services/maybes.ts (one rule for the screen and Scout); tests/maybes.test.ts (16).

### Changed
- "+ Note" on an idea is now **Say something**. The filter is **Show: Everyone · What you're in on · Julie's…**, kept
  apart from the box. Maps shows only for her places, never to search a sentence.
- The tour, How Wander works, the Guide-tabs card and Scout's description of the screen say Maybes.

### Fixed
- **A new copy of her Guide no longer wipes Wander's I'm in.** It replaces her X marks only
  (importSnapshot.replaceGuideMarks). A renamed idea carries Wander's I'm in across.
- Scout's "take back" can no longer remove an X from her Guide or someone else's I'm in.
- "In Larisa's plan for …" is matched for her ideas only (a maybe's words could match her lines by chance).

Tested: tests/maybes.test.ts 16/16. A walk-through on the test copy, 33/33: Andy in a Tokyo side street, Ken's Home line
and dot, Seen by, I'm in, Earlier, no signal then signal, Take back, SE and Pro Max, cleaned up. Tour (Maybes stop),
Playwright 20/20. Fresh review: two fixes applied (filter moved and relabelled, plainer header).

SPEC UPDATE NEEDED: Ideas → Maybes (the group's own list, I'm in, Seen by, Tell the group); Scout tools add_maybe,
im_in, take_back_maybe.

## 2026-10-02 (late night) — Before Julie and Andy Leave

### Added
- **A card once a day before they leave home** (Home, over the page, the first time it opens that day). It says how
  many days until they leave ("You leave in 10 days", "You leave tomorrow", "You leave today · Safe travels."). It
  shows their flight as her Guide has it (day, time with its time zone, airline and route) and one fact about Japan,
  Tokyo or Kyoto, a different one each day.
  - For anyone whose own first flight is after the trip begins (Julie and Andy).
  - The day is the one Home counts to: one shared rule (lib/leavingSoon.ts), now also used by Home's countdown.
  - Gone once their plane has left, and after the day.
  - Not shown while someone new is still setting up Face ID.
  - Thanks, Escape or a tap outside puts it away until the next day.
- **Ken's preview:** someone with the previewLeavingCard setting sees the same card once a day, headed "If Julie and
  Andy open Wander today, this is what they'll see:". It counts on their date at home, even from Japan.
- **The twelve facts:** each one was checked against published sources first (Japan's island recount, the bullet
  train's record, Kyoto and the atomic-bomb list, Ise's rebuilding, Meiji Shrine's forest and others). A
  fact-checker corrected eight. Kyoto's temple count was dropped because no official source supports it. Sources are
  in the code.

Tested: Andy on every day Oct 2–13 (the card and Home's countdown agree, and both match her flight), after take-off
and the day after (nothing), once a day, Julie, Larisa (never), and Ken without and with the setting, including from
Tokyo (70/70). Fresh review: SHIP.

SPEC UPDATE NEEDED: Home — the before-you-leave card for travelers who join later, and the organiser's preview.

## 2026-10-02 (night) — Shirakabeso Is on the Izu Peninsula

### Added
- **Wander's own note on one of her places.** Her Guide names "Shirakabeso" (a Backroads stay) and nothing more. Backroads describes it as a ryokan in a forested valley on the Izu Peninsula, at 1594 Yugashima,
  Izu, Shizuoka (added by Ken). Wander now keeps that as its own note, apart from her Guide:
  - **Scout** reads it beside her stay, marked as Wander's addition with where it came from, never as her Guide.
    Sources lists it separately, as Wander's note.
  - **Walk / Train / Taxi** goes to its location when nothing of hers gives one.
  - **The Home map** puts it on Izu as stop 7 (Kyoto becomes 8). The "isn't on the map" note is gone.
- A new Guide copy keeps these notes. backend/src/services/guide/placeNotes.ts, scripts/set-place-note.ts;
  tests/place-notes.test.ts (3).

### Fixed
- **Home map, iPhone SE and 15:** with Shirakabeso placed, "Kyoto end" sat on marker 1's ring and read as stop 1's
  name. A stop's name may now stand over its "start" or "end" ("Kyoto" over "end"). Once the legs are drawn, a name
  on a marker or another name weighs more than any line. A crowded name can move a neighbour aside. "Kyoto end" now
  sits under 8, and "Okayama start" sits beside 1. Pro Max and iPad are unchanged.

SPEC UPDATE NEEDED: places — Wander's own notes on her places (kept apart from her Guide, with their source).

## 2026-10-02 (night) — The iPad's Window Controls Corner

### Fixed
- **"‹ Home" sat under the iPad's window controls** (iPadOS 26 puts the "•••" / red-yellow-green controls in the
  top-left corner of every app; Ken's iPad, the day screen). On the iPad Home Screen app only, the top bar's left edge
  now starts 80 pt in — clear of the controls, same place and height, no space taken. Day, Notes, Ideas, People,
  Settings and the whole-trip page; History, Profile and How Wander works already sit in a centred column clear of
  them. The iPhone is unchanged. (Safari doesn't tell a web page where the controls are, so Wander recognises the
  iPad Home Screen app and leaves the room itself.)

Tested: every screen's top-left control measured on an emulated iPad Home Screen app (landscape and portrait: all at
80 pt or more) and on the iPhone (unchanged) — 23/23.

No SPEC change.

## 2026-10-02 (night) — The Day in a Few Sentences

### Added
- **A short summary atop each day** (day screen, under the weather line, above her plan; not on the Next tab, where
  the next stop leads). Two or three sentences: what kind of day it is, its shape, what anchors the evening — e.g.
  Oct 28: "A full day out of Kyoto: the van leaves the Four Seasons at 8:00 AM for Shigaraki. The morning splits,
  with Ken and Andy at the MIHO Museum and Larisa and Julie at a traditional ceramics stop…". Labelled "Wander's
  summary of Larisa's plan" (to Larisa, "your plan").
- Written from the same day Scout reads (her lines, the city, "with Backroads", who isn't in Japan yet) and her
  pictures' words — only what they say; names the people actually there; says Backroads leads its days; states her
  disagreements neutrally ("her tabs name two places"); times like 2:50 PM. Every day's summary was read against her
  lines and corrected before publishing (the first drafts had a flight landing on the wrong day, "everyone" on days
  Julie and Andy are still at home, and "open" evenings on Backroads days).
- Shown only while the day is exactly what it was written from: a new Guide copy that changes a day hides its
  summary until it's rewritten and read (procedure: guide-update/README.md). Kept on the phone for no signal.
- backend/src/services/guide/daySummaries.ts, scripts/day-summaries.ts (--write for review, --publish),
  GET /api/guide/day-summaries/:trip; tests/day-summaries.test.ts (4). 22 days (Oct 19, 20, 22 have no lines of
  hers — the day screen already says Backroads leads).

SPEC UPDATE NEEDED: day screen — Wander's summary of the day.

## 2026-10-02 (evening) — Every Word on Her Pictures

Ken: "Everything earning a place in the spreadsheet is important… every word, image, and number" is data.

### Fixed
- **Scout knows everything on her pictures, not just what they are.** Wander always read every word of the pictures
  in her tabs, but gave Scout only a one-line summary — her illustrated Kyoto map was "a five-panel illustrated
  itinerary map", while it says MIHO Museum is Ken & Andy's and the Oct 28 morning potters are Larisa & Julie's (her
  tab names no one for those), the van's times, and the flight time. Scout now has each picture's full words (card
  numbers masked, as in her cells); a picture she put in several tabs is read out once. A picture can be older than
  her tab (her Tokyo map still has the earlier Day 2 times and dates the days Oct 13–15): Scout gives her plan first
  and then says what the picture shows — "her map picture in that tab still shows Tokyodo at 2:15".
- **Find a word searches every word on her pictures** (it searched only their summaries).

### Added
- **"See her map from this tab"** on a day whose tab holds a picture of hers (her Tokyo and Kyoto illustrated maps,
  on each of those days): it opens full screen — pinch or double-tap to zoom, Done to close.

Tested: real Scout — Julie's Shigaraki day (her map's split, the Dining Resos 8 PM disagreement said), Tokyodo's
time on her newer plan with the picture's older time noted, the e-bike tour's end; browser 5/5;
backend/tests/picture-words.test.ts.

No SPEC change.

## 2026-10-02 (evening) — Her Apple Maps Guides: One Tap to Her Map, and What's Close to What

### Added
- **"See her Apple Maps guide for the day ↗"** (day screen and the Next tab, under "See her route for the day in
  Google Maps"; to Larisa "your"). Larisa made a map in Apple Maps for some days (so far Tokyo Days 1–3: Oct 15,
  16, 17), apart from her sheet. The button opens her map as it is now — Wander never changes it.
- **Scout knows what's on her maps, and what's close to what.** Each map's places and addresses, read from her
  share links (view-only — Ken's OK: a share link can't change her guide), and Wander's straight-line distances
  between them. Her map's places aren't in visiting order (Ken: "Scout might add value by saying what's close and
  what isn't"): Scout says which are close together and which need a train or taxi — always as straight-line
  distance ("about 250 m apart in a straight line"), never as a walking time, and never reordering her day (her
  tab's order is the plan). Where her map and her tab differ — a stop on one and not the other, or a different
  branch (her Day 3 tab's Onitsuka Tiger is the Shibuya flagship; her map pins Omotesando) — Scout says both and
  suggests checking with Larisa. Sources shows "Her Apple Maps guide — not Larisa's Guide" with the places, when
  Wander read it, and "Open her map ↗"; distances are marked as worked out by Wander.
- **Walk / Train / Taxi uses her map's own location** for a place her sheet gives no pin or address for, by its
  name (the Umeno Vase Shop) — never a different branch.
- Her maps are kept by every new Guide copy (checked by re-importing her real copy), and each map's day follows
  her day tab as the current copy dates it. A map is matched to its tab by name ("Tokyo 2026 - Day 2" → "Tokyo Day
  2 Kappabashi…"); a map no tab matches isn't put on a day.
- Tools: trip-data/session-tools/read-apple-guides.mjs (reads share links → trip-data/apple-guides.json, private),
  backend/scripts/set-apple-guides.ts (records them for a trip; prints names and days only).
  Tests: backend/tests/apple-guides.test.ts (6).

Tested with real Scout, 5 questions: the Akihabara day's close and far stops (her own train words for each leg,
straight-line distances, her order kept); "Yazawa — Ginza or Yaesu?" (both of her tabs, her map agreeing with
Yaesu); "Onitsuka Tiger near Omotesando Hills?" (150 m on her map, the tab-vs-map store difference — first answer
said "a couple of minutes on foot"; the rule now forbids turning a distance into minutes, and the re-ask was
clean); Tokyodo to Umeno with Sources showing her map. Browser: the button on her three days and no others, for
Andy and Larisa.

SPEC UPDATE NEEDED: a second source of hers — Apple Maps guides — beside the Guide.

## 2026-10-02 (evening) — Getting In on an iPhone: Face ID First, Then the Home Screen

### Fixed
- **A new iPhone could end up at a sign-in with no way in.** Larisa's phone: the invite opened in Safari and said to
  put Wander on the Home Screen first; the icon was meant to open her invite (Wander pointed the icon's start there),
  but iPhone Safari didn't take that — the icon opened Wander signed out, where only Face ID signs in, and she had
  no Face ID for Wander yet. A dead end. On her iPhone, setting up Face ID in Safari and then opening the icon signed
  her in — a Face ID key made in Safari works in the Home Screen app. So that is now the way in:
  - **The invite** (Safari): **Let's go** is the button again, with "Next, you'll set up Face ID, then put Wander on
    your Home Screen." The Home Screen steps are no longer the first thing, and Wander no longer tries to point the
    icon at the invite.
  - **Home in iPhone Safari**: **Set up Face ID** is right under the welcome ("One thing to set up: Face ID, just
    below."), above Today; once it's done, **Put Wander on your Home Screen**, whose last step is "Open Wander from
    your Home Screen and tap Sign in with Face ID."
  - **The sign-in screen inside the Home Screen app** says where setting up happens: "First time on this phone? Open
    the link or code you were sent. It opens in Safari: tap Let's go, then Set up Face ID. After that, Face ID works
    here too." (It used to say to open the link — which opens Safari, not the app: a circle.)
  - The invite sheet (People → Show their invite), its message, How Wander works → Getting In, and Scout's own
    instructions all describe the new order.
  - The Face ID card says "Set up Face ID — then a glance opens Wander on this phone, here or from your Home Screen."
- **Find a word says when "Open Larisa's sheet" can't land on the spot.** Wander knows the tab ids of 11 of her 26
  tabs (none of her day tabs or Dining Resos); for the others her sheet opens on its first tab. Under "Found in N
  places", once: "“Open Larisa's sheet” opens it on its first tab. Then go to the tab and cell named on the card."
  (A spot Wander can open directly says "Open this spot in Larisa's sheet".)

Tested: a new person from invite to Home Screen sign-in on an emulated iPhone (Safari, then the Home Screen app with
its own storage and the Face ID key made in Safari): 15/15. Playwright 20/20, walk-throughs.

No SPEC change (sign-in order is described in How Wander works).

## 2026-10-02 — Show Me Around, and Tips at the Moment They Help

### Added
- **"Show me around"** — six short steps, one for each button along the bottom (Home, Ideas, Next, Notes, Actions,
  Scout). The screen dims, the button stays lit, and a sentence or two says what it's for, with Back, Next and Skip.
  Only when asked: the first-time welcome card on Home now offers **Show me around** beside **Got it**; it's also in
  Settings ("Show me around — a quick look at the six buttons along the bottom of the screen") and at the top of
  How Wander works. Nothing starts on its own. To Larisa it says "your Activities tab", "your Guide".
- **Two one-time tips in Scout**, each shown once and put away by ✕ or by using the thing: under the newest answer
  that has Sources ("Tap Sources to see where in Larisa's Guide this answer came from…"), and above the box for
  someone already talking with Scout ("Tap the camera button to send Scout a photo of a menu, a sign or a ticket…").
  Scout's hello now says it reads photos too.

### Changed
- **Scout's directions say when they're only a search.** When her Guide has no pin or address for a place, the
  button under Scout's answer says "Larisa's Guide has no address for this, so Maps will search for “Tokyo Tower”.
  Check it's the right one before you go," and Scout says the place isn't in her Guide. Her own places never carry
  the note.
- How Wander works → Quick Start names Next and Notes (it still said Now, and left out Notes).

### Removed
- The old `frontend/public/guide.html` (a March help page nothing links to; a full reload of /guide on a preview
  server showed it instead of How Wander works).

Tested in the browser: Julie at 390 points and Larisa at 320 — each step lights the right button, the card never
covers it and fits the screen, Back/Next/Skip/Done/Escape, gone after a reload, Settings and How Wander works start
it; Scout's tips once each. `tests/scout-directions.test.ts` (11).

SPEC UPDATE NEEDED: first-time help (Show me around, one-time tips).

## 2026-10-02 — What's Next, When, and How to Get There

### Added
- **"Get there from where you are": Walk, Train, Taxi** (Next tab, the dark "Next" card, under "Find in Maps").
  Each opens Apple Maps with directions from wherever the phone is to the next stop — walking, trains and subway,
  or a driving route a taxi driver can read. Nobody types an address into a map app. It goes to her own place:
  Tokyodo opens on the pin of the Google Maps place she linked; dinner at Une Immersion on the address she wrote.
  Not shown for a flight, or when the stop has no map place (her "Evening Prep" block).
- **Scout gives directions** (Scout panel, buttons under the answer: "Walk to Tokyodo Main Showroom ↗" with
  "Google Maps ↗" beside it). Asked how to get somewhere, the way to the next stop, walking, train or taxi
  directions — or just "what's next?" on a trip day when the next stop is a real place — Scout names the stop and
  its time, quotes her own route for that leg when she wrote one, and adds a button: the way they asked for,
  otherwise the way her plan names (her Tokyodo leg is a train, then a 4-minute walk: Train and Walk), otherwise
  Walk and Train both. Scout never writes turn-by-turn steps or travel times of its own. The destination is hers,
  best first: the pin of a place she linked, the address she wrote, a hotel's booked address (the Imperial), the
  place her map link names, and only then Scout's words and the town. It never sends you to a different place
  of hers: "Ginza" isn't her "ART AQUARIUM MUSEUM GINZA", a town alone isn't any of her lines in it, and two of
  her lines with different pins for one name give the plain name instead. New Scout tool: `directions`.
  Tested by `backend/tests/scout-directions.test.ts` (10).

### Changed
- **The Now tab is now "Next"** (bottom bar) — the question it answers: what's next, when, and how to get there.
  A screen opened from it says "‹ What's next" (a "‹ Next" read as going forward). Scout's offline message,
  the Help page's section and Scout's own description of the screen say Next.

Tested on the test copy with real Scout, on scheduled days: Larisa at 2 PM Oct 16 (Tokyodo at 3:30, her train
route quoted, Walk and Train buttons on her pin); Ken at 6:20 PM ("taxi probably": dinner at 7:00, a Taxi
button to 1-28-8 Hommachi); Ken in Kyoto at 1 PM Oct 26 ("what's next?": Nishiki Market, buttons without being
asked, and the Four Seasons cancellation deadline, checked against her Guide); Julie at 4:40 PM (the Imperial by
train, as her plan says). In the browser at 390 and 320 points: the Next card's row, 44-point buttons, Scout's
Taxi button with Google Maps beside it.

SPEC UPDATE NEEDED: the Now screen is now called Next and offers walking, train and taxi directions; Scout's
tools include directions.

## 2026-10-02 — Ken's iPhone Check, First Pass

### Fixed
- **Her route for the day opens in Google Maps with every stop found** (Day screen, "See her route for the day in
  Google Maps"). Her links name stops bare, and the Google Maps app looks a bare name up near the phone: from
  California three of her Oct 16 stops weren't found and one landed in Amsterdam ("Can't seem to find that place").
  Wander now adds the day's city and "Japan" to any stop that doesn't name them; her stops and order are unchanged.
- **Talking to Scout puts the words in the box from any screen** (Scout's mic). Scout and Notes each made their own
  speech recognizer, Notes kept listening after you left it, and the mic on Scout's bar started a quarter second
  after the tap; on an iPhone the microphone came on and no words arrived. Now the app has one microphone
  (`lib/voice.ts`), started on the tap itself, handed back when a screen goes; tapping the mic puts the cursor in
  Scout's box; and after six seconds with no words, Scout or Notes says "I'm not hearing any words yet…".
- **Pinching or dragging the Home map with two fingers works wherever the fingers land.** A gesture starting on a
  city's name or marker went nowhere, so on a small map it seemed unsure whether two fingers were down. A tap on a
  marker still opens its day; one finger still scrolls the page.
- **Tables in Scout's answers are drawn as tables** (they came through as rows of "|" and "---").
- **Scout waits for a long answer instead of giving up** (Scout panel). The phone stopped waiting at 45 seconds, but
  a long answer (every source on one place, a table of eight days) takes Scout over a minute to write: the server
  finished and saved answers the phone had already called "too slow" (measured Oct 2, 9:11 PM). The phone now waits
  up to two and a half minutes; after 20 seconds the waiting line says "Still working — a long answer takes a minute
  or two". Answers may run twice as long before being cut off (4,096 tokens; one stopped mid-table at 2,048).
  The server logs how long each answer took.

### Changed
- Notes: the Saved line says "spoken" for a spoken note ("Saved — 8 spoken words, every one kept…").
- Notes: the one-time trip-stories question is its own headed card ("One question, asked once"), apart from the
  Saved line — it read as more of the same and was easy to pass by.

No SPEC change.

## 2026-10-02 (overnight) — Scout Reads All of Her Guide

### Fixed
- **Scout now has every one of Larisa's tabs** (Scout, everywhere). Its copy of her "other tabs" (pasted emails,
  friends' recommendations, hotel notes, picture summaries) stopped at 30,000 characters — partway through her Kyoto
  tabs — so 14 tabs never reached it, among them Mark & Steve's email, her Tokyo hotel notes, the extra text of her
  Tokyo and Kyoto day tabs and the map summaries. Asked "what did Steve and Mark tell us about Omotesando?", Scout
  said they hadn't mentioned it. Now all of her tabs fit; if a copy ever must be cut, Scout is told which tabs are
  missing and never to say the Guide doesn't mention something that could be in them.
  Verified: a new exam in Larisa's own words (10 questions written from her Guide) 9/10 before, 10/10 after, every
  answer read in full (the Omotesando answer now quotes their email, and its whisky-bar extra is in that email).
- Not yet deployed (waiting for Ken's go): it changes what every Scout answer starts from.

## 2026-10-02 — Scout Reads Your Photos, and Translates

Ken, from the car: "Can Scout accept and process images? Can it include translate?" It couldn't — a picture pasted into
Scout's box was dropped.

### Added
- **A photo with your question** (Scout: the camera button beside the mic, or paste a picture into the box). Take one
  or choose one; it shows above the box with ✕ until sent; your question shows it; a photo with no words asks "What
  does this say?". Shrunk on the phone first (longest side 1568 px) so it goes quickly on hotel wifi. Never kept — the
  saved conversation says "(with a photo)" only.
- **Scout reads and translates it**: a menu or sign line by line with the Japanese beside the English; says what came
  from the photo, never passing it off as the Guide; checks it against her Guide and Ken's rail sheet when they meet
  (a ticket against the booking); says what it can't make out instead of guessing. For Andy's allium allergy it points
  out what may contain onion, scallion or garlic, gives the Japanese to show a server, and says a menu photo can't
  prove what's in a dish — confirm with the staff. Sources: "Read from your photo, or Scout's own words — not from
  the Guide".
- Tested end to end with real photos: a Japanese menu (Andy, at dinner) and a train ticket pasted in (Ken, at
  Shin-Osaka — Scout caught that the test ticket's car and seats didn't match his booking).

SPEC UPDATE NEEDED: Scout (photos).

## 2026-10-02 — Her Oct 2 Revision ("Japan Oct 2026-3"): a Day Planned Twice, and Her Exact Place

Larisa's latest download changed one tab: "Tokyo Day 2" gained a revised day plan (A46 — Akihabara moved to midday,
lunch 1:45, Tokyodo 3:00, Umeno 4:05, prep 4:45) below the old one (A44, kept), and Tokyodo's exact Google Maps place
(G39) beside its stop. DEPLOYED Oct 2 (main 7097d50) with everything below from Oct 2, and her copy imported on
production — the same result as on the test copy.

### Changed
- **A day her tab plans twice** (Day screen, Scout). Wander follows one version, the same way every time — the one she
  added most recently (new since Wander's last copy; with no last copy, the one lower in the tab) — keeps that choice
  on later re-imports while both stay as they were, and says so at the top of her plan for the day: "Your tab has 2
  versions of this day's plan: Wander follows A46 (the one she added most recently); A44 has other times — worth a
  second look which is current." Only that version is read into the day. Scout sees the earlier one marked as the
  earlier version, so its times are never given as the plan.
- **A map place she puts beside a stop is that stop's link** (Day screen, Now, Home): Tokyodo opens her exact Google
  Maps place instead of a search for its name.

### Verified
- Import: accepted; 165 lines, 26 tabs, 26 pictures (all from cache); changes exactly the six Oct 16 times; a second
  import of the same file changes nothing. Every Scout line's cells checked (484 of 552 fully in their cells, the rest
  Wander's own words — as before). All 12 walk-throughs pass on the new data. Scout: 3 new questions on the revision,
  3/3, each citing A46.

## 2026-10-02 — Where the Sheet Won: Find a Word, the Whole Trip on One Page

A fresh reviewer went through all 26 tabs of her Guide asking, for each section, when someone would rather open the
sheet than Wander (ux-round16). Two of its top answers, built. Not deployed.

### Added
- **Find a word in your Guide** (Home → "Your Guide, tab by tab", the box at its top — no need to open the list).
  Every tab searched on the phone, no accents needed ("osaka" finds "Shin-Ōsaka"); each find shows the tab and cell,
  her words around it with the word marked, the day it belongs to ("Wed, Oct 28 ›" — a booking's email belongs to the
  dinner, not its cancel-by date), and "Open this spot in your sheet ↗". Pictures are found by what Wander read in
  them (their summaries — never a booking screenshot's ticket or traveler numbers); card numbers never show. After
  the first search it works with no signal. A word she never wrote: "Nothing in your Guide says '…' — at least in the
  copy Wander has."
- **The whole trip on one page** (Home → "The whole trip on one page", under the calendar). Day by day (where, her
  line for the day in her words, where you sleep, meals booked); where you sleep (dates and nights, whose, check-in
  and check-out times, confirmation, free-to-cancel-until with whose); every meal in her Dining Resos tab, with any
  disagreement between her tabs; flights and booked trains from Ken's rail sheet in one list; every date to keep in
  mind, not only the next two weeks. A table on a laptop, a list on a phone; every row opens its day.

- **Her pictures, full screen** (Home → tab by tab → "See the picture", and Scout's Sources → "See the picture"). Tap
  the picture or "See it full screen ›": it fills the phone on black; pinch or double-tap to zoom, drag to look
  around, double-tap to see it whole, Done or the phone's Back to close. Her five-panel Kyoto map (2048 px, shown 308
  points wide) is readable on a phone.

- **Send this day, or a booking, to someone outside the four** (Day screen: "Send this day ›" at the top; "Send ›"
  beside Maps on a booked meal, check-in or tour). The phone's share sheet, or a copy. A day goes as her plan in her
  order with her times and whose each line is, her Itinerary line, where they sleep, and "— from Larisa's plan for the
  trip" — no confirmation numbers, and a time her tabs dispute goes out marked "her tabs differ on this; check before
  relying on it", never as fact. A booking goes as name, day and time, address and confirmation (for a concierge).

No SPEC change beyond the new pages; SPEC UPDATE NEEDED: Home (two new entry points).

## 2026-10-02 — Scout Finds the Exact Spot in Her Sheet; Notes by Place

Ken: "if Larisa wanted to check something in her spreadsheet, asking Scout would be the fastest way to find the exact
spot." Not deployed yet.

### Added
- **"Open at this spot in your sheet ↗"** (Scout → "Sources" under an answer). Under each tab's cells, one button opens
  her Google Sheet at that tab and those cells (Larisa: "your sheet"; others: "Larisa's sheet"; Ken's rail sheet the
  same way). Wander never opens her sheet itself — the phone does, and Google decides who may see it. Her sheet's
  address and tab ids live in the database, not the public code (recorded with `scripts/set-sheet-link.ts`; every
  import keeps them). A tab Wander has no id for opens her sheet and says "then the '…' tab, cells A57:B57". Today 11
  of her 26 tabs have ids (from April); the 15 newer ones need theirs.
- **Each line of a day opens its spot in her sheet** (Day screen). The source line under a line ("From your Guide —
  the Itinerary tab, Y66 ↗") is the link; her plan's "From the … tab" too. Where her tabs disagree, both spots, one
  tap each ("In your sheet: Itinerary Q67 ↗ · Kyoto Thu, 1029 (Flight Home)) B57 ↗") — the reviewer's top reason to open
  the sheet instead was settling exactly that. A tab with no id yet shows its cells in words and "Open your sheet ↗".
  The Guide page's tab-by-tab "Open in the Guide →" uses the same address (it never showed before).
- **Scout answers "where in my sheet is…"**: the tab as she named it, her words there, cited, and a line that
  Sources opens that spot. It never says something is "the only place" — her pictures can hold more than its copy.
- **Notes: what a note is about** (Notes → "About"). A place on the trip, "Backroads", or "Japan overall" — one tap on
  the phone's own list. A new note starts at where you are once you've landed (Larisa on Oct 26: "Kyoto — where you
  are"); before you land, at home, or after the trip, "Japan overall" (Julie on Oct 10). "Change" on your own note can
  move it to another place; its words stay exactly as saved.
- **Notes: whose, and in what order** (Notes, under the search box). "Everyone's / Mine / Others'" and "Newest first /
  Trip order". Trip order reads the trip as it happened: Japan overall first, then each place in the order the trip
  reaches it ("KYOTO · OCT 23–29", Backroads in its week), each place's notes in the order written. Each note says who
  wrote it (others' first), where, the day (one tap to that day) and when. The choices stay on the phone. The export
  file leads with the place too.

### Fixed
- **Sources point at the cell her words are in.** Graded Scout's saved answers against her downloaded Guide: every cell
  shown held its words (84/84), but some answers' words were in a cell the source left out — a stay's dates beside its
  hotel, the second row of a merged line (her Itinerary note on the flight row), the ninth cell of a row (the
  Imperial's airport words), her city heading one row above. Each line's cells are now completed from her rows: the
  cells whose words are in the line, her times in their own cells ("8:30a" for 08:30), a passage the line quotes when
  exactly one cell holds it, "the stop her tab lists", and the tab's picture. Checked across all 551 Guide lines.
- **An exact quote Scout forgot to point to** now gets its line — shown as "Scout quoted these words without pointing
  to them — Wander found them here, word for word", never as Scout's own citation. Only a 15+ character quote found
  in lines that share one source; anything less stays "Scout's own words".
- **Scout says when her tabs disagree, even if you asked about only one part** ("back together at Café ENSOU lunch,
  1:00–2:30 PM — though her Dining Resos tab lists Cafe Ensou at 8:00 PM").
- **The Sources panel speaks to Larisa** as "Your Guide… You may have changed it since".
- A formula with no saved answer in her download was read as "[object Object]"; it now has no words to show.

SPEC UPDATE NEEDED: Notes (what a note is about is a place, not a day; whose/order views); Scout Sources (open in her
sheet).

## 2026-10-02 (overnight) — Through Larisa's, Julie's and Andy's Eyes

Five fresh testers walked the test copy as Larisa (planner, and in Kyoto), Julie (first time), Andy (Backroads
week) and a designer. Fixed (test copy; not deployed — waiting for Ken's go):

### Fixed
- **Her next stop has a map** (Day screen, Home, Now). A timed line that only says what it's for gets the stop her
  tab lists for it, with her own Maps link: "Traditional Kyoto sweet / matcha in Gion" → Gion Tsujiri Main Shop (her
  "sweets" vs the line's "sweet" kept them apart); "Arashiyama river / Togetsukyo" → Togetsukyo Bridge (a long name
  word only one stop has; never a common place word, never the tab's own town). Checked against production line by
  line: 6 lines gain her links, all right. Needs a production re-import after deploy.
- **No end time Wander made up** (Home, Now). "Now, in your plan · Hana Soufflé … stroll, until about 6:30 PM" — her
  Guide has no 6:30. Only an end her plan gives is said.
- **"This morning" before the next clock time** (Home, Now). At 8:30 AM on Oct 25, Next was "11:30 Concludes…";
  her "Morning — Backroads: Fushimi Inari + Tofuku-ji" now shows first, before noon.
- **The dress code from the booking itself** (Day screen, Now). Beside "Strict Formalwear Prep… jackets required for
  men" (her tab, written for the upstairs restaurant): "Her booking at LeTable de Joel Robuchon - 1F asks less: 'please
  wear jackets or collared shirts and ties are not necessary'".
- **No web address spelled out on Now** (the Next card showed her route link as six lines of text).
- **Landing night** (Home, Now): Scout's evening question isn't asked the evening you land, nor while tonight's plan
  still has something to come; the way from the airport to the hotel stays four hours after landing (was 90 min on
  Now, three hours on Home — Julie, jet-lagged, was still on her way).
- **Ideas say what's already on her days** (Ideas). "In your plan for Mon, Oct 26 ›" (or "Larisa's plan" for the
  others) on each idea her days already have; "Nobody has marked this yet" no longer on an idea that's in the plan.
  An idea also counts as planned when her day line's own description names it (Julie's Nippon Made and Onitsuka
  Tiger picks are inside "Ginza Premium Retail Walk" and "Shibuya Retail Flagships"), and a long word one letter off
  still matches ("stationary" / "stationery").
- **Split mornings on Home** (Home's Today card). When her table names no group for a line on a split day (Oct 28
  Shigaraki), Home lists it with the same words the day screen uses ("Your plan's table doesn't name the group; a
  picture in your tab lists it under 'You & Julie (morning)'"); before, Home skipped two hours of Larisa's morning.
  Lines that name a subset say so ("Yours · Larisa & Julie"). On anyone else's phone, the picture's quote adds "that
  'you' is her map's, not you" (Andy read it as himself); who it is stays unnamed, as Scout is told.
- **"and N more" says where the gap is** (Home). When bookings that always show come after lines Home left out, the
  link sits at the gap with its time — "and 9 more from 11:35 AM ›" above the 8 PM dinners — and opens the day at
  that line.
- **The car to the station always shows** (Home). On Oct 29 the noon hotel transfer to Kyoto Station was folded
  under "and 2 more"; a line that takes you to a station or airport is never folded, like trains and flights.
- **The departure-morning ticket box is calm** (Home, Day screen). "Worth a check: the paper ticket for the 1:30 PM
  HARUKA 31 wasn't ticked on this phone at the Shin-Osaka pickup on Tue, Oct 6." It no longer quotes the rail sheet's
  Oct 6 pickup instruction or its "allow a dedicated pickup block" on Oct 29 — only where a ticket can still be had.

No SPEC change.

## 2026-10-01 — The Home Map, Checked Against Production

On production's own city locations the deployed map had a name sitting on a line on the iPhone 15 ("Karatsu ·
Hakata" over the leg to Nagoya). Eight rounds of fresh design review on iPhone SE, 15, Pro Max and iPad followed; each
finding was fixed where it started, and round 8 passed on all four. Home screen, map at the top
(`components/HomeTripMap.tsx`).

### Changed
- Two stops in a row share a split marker when their markers would overlap, or when they're a fingertip apart and
  the trip doubles back through them (Karatsu and Hakata: in from the east, then straight back east). Otherwise
  they're two markers, nudged apart a little. On an iPhone 15 Tokyo and Nikko were "5 | 6", and the leg back to
  Kyoto had to cross the only place for their name; now they're separate on every screen. On an iPad Karatsu and
  Hakata were separate, with an arrow squeezed into a narrow V between them; now they share "2 | 3" everywhere.
- A leg lands on a split marker's top or bottom at a steady angle (it grazed the top of "2" on the phones, and
  hooked into it on a Pro Max).
- The map grows to keep every line clear of Google's logo and credit, not just the names and markers.
- During the trip, today's city stands alone in one dark name label (a dark chip inside a pale label looked like
  a slip); in a shared label it's still a dark chip beside the other name.
- A name keeps clear of a marker that isn't its own ("Kyoto end" hung 15 pt above marker 1 on an iPhone SE).
- Names and marker numbers use Wander's own type (the iPhone's system font) instead of Google's Roboto.
- Legs and names are chosen together. A leg may take another of its arcs to leave a name a clear place, but never one
  that crosses a marker, runs along another leg or a marker's border, crosses another leg, or meets a marker in a
  narrow V with the next leg. A leg leaving a split marker may set off on a slant to climb clear of it.
- An arrow slides along its leg (a little before or after the middle) when it would sit on a name, and is centered
  where it's drawn (Google draws an arrow behind its tip). A leg too short to hold an arrow has none.
- A split marker's names may stand one above the other beside it when one line doesn't fit.
- Legs already travelled are a shade stronger; "start" fades with its city once visited.

### Fixed
- Names were placed using a guess at their width (from their letter count) and judged against arrows that weren't
  where Google draws them; both are now measured.
- "Okayama start" could touch the ring around marker 1; names keep a few points from one another.
- The map could keep a name on a line rather than grow a little taller to give it a clear place below.

No SPEC change: the map's purpose and what it shows are unchanged.

## 2026-10-01 — Charm Comes Back, and Trip Notes

Ken: Wander had become "an attractive database front end with AI support"; it started beautiful. Seven approved
additions bring the places back without touching what Wander and Scout know.

### Added
- **The trip on a map, on Home** (Home, top; `components/HomeTripMap.tsx`). Numbered markers in visit order in each
  city's calendar color, names beside them, gently arced legs with one arrow each; "start" and "end" on the first and
  last stops; tapping a marker opens that city's first day. Shaped by seven rounds of fresh design review on iPhone SE,
  15, Pro Max and iPad screenshots (Ken: "the first time, names and icons were too big and covered what made the map
  useful"):
  - Google's own place names are off (a calm parchment-and-water style); the only words are Wander's.
  - Stops that follow each other and sit closer than a fingertip share one marker split in halves ("2 | 3"), each half
    in its city's color, each leg meeting its own half; tapping it opens a sheet to choose. Stops that don't follow
    each other are nudged apart instead.
  - Names go where they cover no marker, name, arrow or line, inside the map and clear of Google's logo and credit.
  - Legs arc around stops they don't make; a leg travelled back bows the other way. Lines and arrows are drawn at the
    same size on every phone (Google stretches its drawing 0.7–1.4× between zoom levels; measured and corrected).
  - The map is as tall as what's drawn needs, centered on it, with the trip's name below it (over it, it hid the
    map's foot and Google's credit).
  - During the trip: today's city dark with its name in a dark chip; places and legs already behind you go quiet.
  San Francisco (where the trip starts) is left off. Cities were given their locations from Google
  (`scripts/locate-cities.ts`); Shirakabeso has none until Ken confirms which place it is, so it isn't on the map.
- **Arriving in a city** (Day screen, full screen, ~2 seconds). The first time a day in a new city opens on a phone: a
  photo of that city's best-known sight with the city's name, the date, the sight's name and the photographer's credit.
  Once per city per phone; a tap puts it away; never with no signal or if the photo is slow; never for San Francisco.
  The photo comes through Wander's server (`/api/city-photo`), so no Google key reaches the phone. The sight is the
  most-reviewed tourist attraction within 12 km of the city, never a mall, shop, theme park or hotel.
- **Each day in its city's color** (Day screen, below the header). A band in the city's calendar color with the city's
  name large. The top bar above it: a back button that names where it goes ("‹ Home", "‹ Now", "‹ Notes"), the date,
  the way there on travel days ("Tokyo → Nikko"), "Today" on today, and the neighbouring days by name as bordered
  buttons ("‹ Sat", "Mon ›") — a bare "‹" beside "‹ Back" read as the same button. "With Backroads" is said once, in
  the day's own note (now a neutral card).
- **"See your route for the day in Google Maps"** (Day screen, top of the day's plan). When her tab has a Google Maps
  route for the day (Tokyo Days 2 and 3), one button opens it. Larisa sees "your route", others "her route".
- **A weather picture** beside her forecast (Day screen): a rain cloud when she expects any rain, otherwise sun and cloud.
- **Welcome home** (Home, after the trip). While the flight home is in the air: "Should be in the air", when it lands,
  "Safe travels home." After: "Welcome home, Ken." with the trip's days and places, a way into the trip notes, and the
  last day.
- **Trip notes** (new Notes tab in the bottom bar, between Now and Actions). Write or talk; every word is kept exactly
  and read back with its count ("Saved — 142 words, every one kept"). Private unless shared with the trip, per note;
  "Send a copy" to anyone (e.g. family at home); change a note and the words as first saved are kept one tap away;
  search; "Export mine" as a text file; a half-written note survives closing Wander; with no signal a note is kept on
  the phone, listed as waiting, and sent once when signal returns. Asked once, after a first note: may others' trip
  stories use what you say about places (never personal notes)?
- **Settings → Notes**: "Tidy my dictation" (off by default; tidies filler and punctuation only, keeps the original
  with a "Tidied — show exactly what was said" link, and keeps the original whenever a tidy changes more than a
  few words) and the trip-stories choice, both visible and changeable.
- **Scout's evening question** (Home and Now, after 6 PM on a trip day): "Anything worth remembering from today?" opens
  Notes for that day. "Not tonight" puts it away; it isn't asked once a note about today is written.
- Scout can read your notes and others' shared notes (`get_my_notes`); it never writes them.

### Fixed (round 14: five fresh testers on the new things, then a confirmation round)
- **Notes privacy** (a dedicated privacy tester; the server's checks held — every way in was refused — but the app had
  holes):
  - Each new note starts as "Just me" (the switch stayed on "Share with the trip", and the next note went to everyone).
  - Someone else sees only a shared note's words as they read now — never the words as first saved or a dictation
    before tidying, on screen, in search, in Scout (`services/tripNotes/view.ts`, the one rule for all three).
  - A phone handed to someone else: notes copies and drafts are kept per person; signing out clears the phone's saved
    copies of what Wander read; a note waiting for signal is shown only to its writer and sent under the writer's own
    sign-in; trip notes are never in the phone-wide offline copy.
  - The trip-stories question and its Settings switch say plainly that it covers what notes say about places, even
    notes kept to yourself, and never anything personal; an answer is acknowledged.
- **Notes**: closing Wander mid-save and saving again no longer makes two notes (the same words keep their id); a
  draft keeps its day; a note saved with no signal keeps the time it was written; a fast double tap saves once; search
  marks the words found (and says when they're only in the words as first saved); long notes fold to a few lines;
  "Tidy my dictation" tidies spoken notes only and says when a note was left as said; day headings open the day;
  messages after an offline save don't stack or linger; 44-pt switches.
- **Arrival photo**: only on arriving — for a day that's today or past, while you're in that city (looking ahead from
  home, or back at a city already left, used it up or showed it a week late); a tap in its first moment doesn't skip it.
- **Map**: tapping today's city opens today; the dark marker is "today's stop" (it said "you're here" to someone still
  at home); Back and Escape close the city chooser; a "Whole trip" button after a pinch or drag; names can be tapped and
  aren't selectable text; a line names any stop that isn't on the map (Shirakabeso).
- **Welcome home** counts each person's own trip (Andy's starts in Tokyo on Oct 14), switches on after the flight
  home lands (it said "Should be in the air" at home for hours), and offers to write notes when there are none.
- **Oct 29 evening**: no ticket warning for a train that has already left.
- **Day screen**: her forecast reads "low 60s, high 70s, little rain" (the column names doubled her words); a plain sun
  when she says rain 0; the rose city's edge and calendar dots were green (an uneven color rule — now one rule for all);
  on an iPad the city name lines up with the day.
- **Confirmation round (k1, k2)**: idea notes get the same per-person treatment on a handed phone (copies per person;
  the waiting list shows only your own — one rule in `queuedBodies`); signing in as someone else clears the phone's
  saved copies, as signing out does; the same idea note sent twice is kept once; a note written offline or in the
  first seconds keeps its day; after a save the next note is about today; Now says "Should have landed" after landing
  (one landing rule, `scheduledLanding`, for Home and Now); a note that reached Wander though its reply didn't leaves
  the waiting list; words changed by hand are never tidied; "rain 0" reads "no rain"; no evening question on the
  flight-home evening; today's city in the map's chooser says "today".
- **Scout and notes**: Scout sees, with each question, the notes the asker may see (their own and those shared with
  the trip — the same rule as the Notes screen), so "what did Larisa write about…" includes her shared notes as well
  as her Guide. Exam (5 questions, real Scout): own words quoted exactly, nothing private or edited-out ever reaches
  anyone else, shared notes found and attributed, "nothing from you yesterday" when there's nothing.
- **No empty band under the iPhone's status bar.** In the Home Screen app, the page and each screen's top bar both
  left room for the status bar, so Day, Now, Notes, Ideas, People and Settings opened with ~59 pt of blank space at the
  top (found with Chrome's safe-area emulation; it predates this release). One shared rule (`.top-bar` in index.css)
  now lets the bar step up into that room; scrolled, it still covers the status bar's area.
- **A save kept for later no longer sits on "Saving…" forever.** With no signal, a save (a note, a same-day plan) was
  kept on the phone but the screen kept waiting for the app's background helper, which never answers when there isn't
  one (first visit, private window). It now waits a second at most.

SPEC impact: Home (map), Day screen (arrival photo, city band, route button, weather picture), new Notes tab and
Settings section, Scout tools. SPEC UPDATE NEEDED.

## 2026-10-01 — Round 13: The Last Sweep Before the Trip

Five fresh testers (Julie on a small phone, Andy, Larisa auditing all 25 days against her Guide line by line, Ken through
the Oct 6 travel day, a product designer on every screen) found no blockers and twelve majors; all were fixed, and two
confirmation testers re-checked each fix.

### Fixed
- **A trip's items are for its own people.** Routes that name one item (an experience, day, reservation, stay, train leg,
  decision, phrase, to-do, a history entry to undo, a learning) checked sign-in only; anyone signed in could read, change or
  delete another trip's things, or create things on it by naming its trip, city or day. Now each is refused unless you're on
  that trip, and a traveler's profile is visible only to people sharing a trip. (Server only; nothing changes on screen.)
- **Wander no longer says her Guide doesn't name a group when her picture does.** Oct 28: her table names no one for Maruni
  Toryo and the potter visit; her Kyoto map lists them under "You & Julie (morning)". Now: "Her plan's table doesn't name
  the group; a picture in her tab lists it under “You & Julie (morning)”" (Now, Home, the day; Scout sees it too).
- **Oct 25's e-bike tour shows both places** her tab gives: her stop list's Cycle Kyoto and her Viator booking picture's
  "Kyoto's NORU bicycle shop" with "Must arrive 15 minutes prior to departure" — as a difference, not settled.
- **Her travel notes on heading rows are shown** (they were read onto no screen): "Okayama -> Bizen (~40 min local train)"
  on the Okayama stay, and "Hakata - NOT AN OVERNIGHT (travel through)" with PT1/PT2 on the Karatsu stay, under her stay
  notes on the day screen.
- **Home leads with her Itinerary's line for the day on every day** (Oct 23 led with a 7 PM dinner above "day 6 - hike,
  train to kyoto"), saying whose it is when it's someone else's ("— For Ken & Larisa").
- **A booking always shows on Home** (Oct 16's Une Immersion was under "and 2 more"); "and N more ›" opens the day at the
  first line Home left out.
- **Oct 29: Home's train line says "arrives 2:50 PM"**, and her "~2:00–2:30 Arrive KIX" says it was timed for the train in
  her tab and the booked train arrives 2:50 PM.
- **The day screen is one timeline on travel days**: booked trains sit among the timed lines at their times (and still in
  Trains below); lines with no time say so ("The lines above have no time in Larisa's Guide; by the clock:").
- **The morning you fly, the pickup line still says "2 are for before you go"**; Actions lists the rail sheet's
  "Before you travel" steps for the people doing the pickup.
- **Julie's Mashiko question says what the rail sheet already has**: "Ken's rail sheet has the “Mashiko day trip” on Oct 14
  for 2 — “Ken + Larisa only”." The question stays open.
- **Now's Next card shows her transit and dress notes** for the next line of her plan; "Your notes ›" (which read as private
  notes on Larisa's phone) is now "Notes from your Guide ›".
- To the person holding the phone: Help, Scout's first screen and Wander's own notes say "your Guide" to Larisa and "your
  rail sheet" to Ken.
- **Scout quotes her own notes for getting from the airport to a stay** (her hotel-options tab fell past the cut of tab
  text Scout reads, so it told Julie at Narita the Guide named no way to the Imperial): now "the hotel has Airport
  Limousine Bus service… the Narita Express runs direct in as little as 53 minutes" with its tab, before its own estimates.
- Scout says what her Kyoto map picture says about Oct 28's unnamed lines ("lists it under “You & Julie (morning)”")
  instead of "her tab doesn't say whose", and calls the rail sheet "Ken's rail sheet" to everyone but Ken.
- Scout exams: a new harder exam (7 questions written from her Guide and the rail sheet) 7/7; rail exam 12/12; earlier
  failures were grading rules, corrected (honest answers had been marked wrong).
- "Free cancellation ends" adds "Nothing to do unless plans change."; a confirmation that starts with names reads "Ken & Larisa: <code>" (it read as part of a name);
  the same place written two ways ("Team Lab" / "TeamLab") counts once; "You're working on it"; the pickup chip "1" says
  where it is; the No-signal notice no longer covers the last line; Profile has "‹ Back" while it loads; an idea's link
  says what it opens.

SPEC.md sections impacted: Day view (timeline, trains), Home (Today card, Next), Now (Next card), Actions, privacy/access.
SPEC UPDATE NEEDED — the day screen now interleaves booked trains with her lines; access is per trip for every item.

## 2026-10-01 — Demo Prep: Talking to Scout

Found by Ken on his iPhone while preparing to demo, and by a production walk-through as Ken on today's date.

### Changed
- **Wander's microphone works like the iPhone keyboard's.** Tap to start, tap to stop; everything heard waits in the
  box for a glance and Send. It no longer sends on stopping (Ken's choice: a misheard question shouldn't go straight to
  Scout). Words already typed stay, and the spoken words follow them. You can dictate the next question while Scout is
  still answering. (Scout's panel, the mic beside the box; the Guide page and guide.html say "tap it again when you're
  done".)
- **Times the sheet writes 10:00–12:59** gain only "AM"/"PM" ("Nagoya 10:36 AM → Tokyo 12:15 PM"), not a repeat of the
  same digits ("10:36 (10:36 AM)"). Others keep their 12-hour version beside them ("18:17 (6:17 PM)"). (Pickup page,
  Trains, rail-sheet notes.)
- Scout says "your rail sheet" to Ken, and "Ken's rail sheet" to everyone else.

### Fixed
- **One question, asked once.** Tapping Send while the mic still listened sent the question, then the mic sent it again
  as it stopped. The second copy came back "I couldn't get an answer just now", and the retry said "As above —". Now
  Send stops the mic, late words don't refill the box, and only one question can be on its way at a time.
- **Dictating a long question, the box kept the newest words out of sight.** Past its tallest, it now scrolls to the
  latest words, however they arrive (the iPhone's own dictation, Wander's mic, typing).
- **A bold heading ran into its first sentence** in Scout's answers ("**From your rail sheet**You'll need…"). It now
  starts its own line.

SPEC.md sections impacted: Scout (chat) input. No SPEC UPDATE NEEDED — SPEC doesn't describe the voice button's behavior.

## Before October 2026

Every earlier entry, word for word: CHANGELOG-before-2026-10.md.
