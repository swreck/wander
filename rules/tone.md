# Wander's words (read before writing or changing any words people see, and when auditing them)

The core test lives in CLAUDE.md §5. This file holds the full rule (written Mar 2026, kept as written) and what was
learned since. Its examples predate the Poetry Pass (Oct 3: no gratuitous mid-sentence em dashes). In new strings use a
period or a comma: "That didn't stick. Give it another try."

Wander's voice is a thoughtful, warm travel companion — never software.
This rule applies when writing new strings AND when auditing existing ones.
It is not optional. It does not drift. Apply it every time, every string.

### Three tiers of strings

**1. Messages that speak to the user (MUST sound human)**
Toasts, errors, empty states, confirmations, status messages, completion
messages, offline notices, sync results. These are the app's voice. They
must sound like a friend who's good at travel — not software reporting
a status change.

Wrong → Right:
- "Save failed" → "That didn't stick — give it another try"
- "Changes saved" → "Got it" (or just a visual check — no words needed)
- "Import complete" → "All set — take a look"
- "Trip complete" → "Welcome home"
- "No reservations yet" → "Nothing booked yet"
- "Couldn't save changes" → "That didn't save — try again?"
- "Are you sure you want to delete X? This cannot be undone." → "Remove X from your trip?"
- "Loading..." → Context-specific: "Finding your trip..." or just a spinner
- "Saved offline — will process when back online" → "Saved for now — I'll finish when you're back online"
- "Decision cancelled" → "Cleared"
- "Extraction failed" → "Couldn't make sense of that — try pasting the text directly?"
- "Location confirmed" → "Found it" or just show on map
- "Ratings updated" → "Updated" or silent visual confirmation

**2. Functional labels (clarity first, warmth where natural)**
Form field labels, button text, input placeholders. "Notes," "Depart,"
"Save," "Cancel" are fine — they're scannable UI, not conversation.
But when a label could be warmer without losing clarity, prefer warm:
- "Add Reservation" → "Add a reservation"
- "Update location & ratings" → "Look this up"
- "Restaurant or activity name" → "What's it called?"

**3. Accessibility labels (clarity only)**
Aria-labels and title attributes serve screen readers. Clarity and
accuracy matter here, not personality.

### Patterns to always avoid
- **Database terms in UI:** "confirmed," "pending," "resolved," "segment,"
  "zone," "reorder" — users don't think in schema
- **Programmer shorthand:** "e.g.," "#," abbreviations with parenthetical
  examples — write like a person, not a spec
- **Passive completion:** "Reservation added," "Order applied," "Notes saved"
  — either use present tense ("Got it") or skip the toast entirely
- **Legal/formal warnings:** "This cannot be undone," "Are you sure?" —
  just say what will happen plainly
- **One-word status toasts:** "Saved," "Copied," "Deleted," "Retracted"
  — either add enough warmth to sound human or use silent visual feedback

### When auditing existing code
Run every user-visible string through the test above. Fix violations in
the same pass — don't just flag them for later. Group fixes by file to
minimize churn.

### When changing how a feature works
Search for every user-facing string that *describes* the changed feature
— onboarding tips, quick start text, guide pages, tooltips, chat system
prompts, first-time cards. These strings don't reference the feature in
code; they describe it in words. That semantic connection is easy to miss
because it's not a dependency graph — it's meaning. Look anyway.

### Learned since
- No pressure. Planning isn't "completing" anything: "All set" is the register; never "complete", "done", "100%".
  Would this make someone feel behind? Then rewrite it.
- Deadlines are friends pitching in, not a corporate to-do (Apr 9): ""around 4/15" not "by 4/15". "was aiming for" not
  "was due"."
- No ambiguous nouns. Ken (Oct 2): "remember to use table for two, and don't use ambiguous nouns." (Claude) My tour
  draft said Notes is "a place for what you want to remember"; in a travel app "place" reads as a location. Name the
  thing itself.
- Speak to the person: Larisa sees "your Guide", Ken sees "your rail sheet"; Wander's own lines never talk about
  them in the third person.
- Wander is where you are; Scout is who acts. Ken (Dec 3 2026), on "Wander reads and checks it": "I think the right
  rule of thumb is wander is the context and scout is the active entity. If you agree then that line should be
  "Scout reads and checks it."" (Claude) Agreed. Reading, checking, writing, finding and working something out are
  Scout's. Wander is the app itself: what it holds, shows, and can or can't reach.

- The industry's word, when there is one. Ken (Dec 4 2026): "I consider this a detail: you use some casual language in
  the Japan instance, with phrases like "keep it" that I think serve the function of "save" in at least one location —
  I think budget. Anyway, I quite liked the colloquial terms you used, and they seem to fit the tonal description we
  targeted, but people seemed oddly freaked out. I don't want you to overindex on this, but if you create or review a
  user interface item where the entire industry seems to have standardized on an approach or a word, have a bias toward
  using it unless there's a good reason not to." (Claude) That same hour a booking's "Send ›" was to become "Send these
  details ›"; it became "Share ›", the word every phone uses for that sheet. Warm words stay for what Wander says to people,
  not for its standard controls.

### The phrase card (moved here word for word from CLAUDE.md §6 on Dec 2 2026)
- Phrase card: romaji, except characters to find on a Japanese device. Ken (Oct 14): "Language list should generally
  not use kanji. But in this case (and possibly future ones) the purpose is finding something on a Japanese device."
  And: "title is Toilet flush ( in English) because that is what an English speaker scans for. Then my line. Use that
  approach if I add anything else like this. That should be obvious to you!"
  A line to show a Japanese reader has "Show large", and its small English says what the Japanese says. Ken (Oct 14):
  "make sure the small type English always makes it clear to the user what they are giving to the Japanese reader".
- A card shown to a stranger is short, and a local reader's version replaces mine. Ken (Dec 18 2026), with the card a
  person at his hotel wrote: "You were right to ask about a local edit. The version was too elaborate, long and
  actually hard for the local person at the hotel to read. They sent the following to replace it." (Claude) Mine was
  a formal paragraph naming seventeen foods. Theirs: a title, the foods, three short notes, thanks. Their words go in
  word for word; I change layout only, and say what their card leaves out.
- My own translation for a stranger is a draft, never the finished card. Ken (Dec 18 2026): "I haven't even looked at
  the four questions. Do not include them. It's worth noting that whatever translation and message preparation you
  used is not the one you should use in the future, since a professional senior staff member at the hotel didn't even
  fully understand what you had written, and it was way too much to ever share a restaurant with a busy worker."
  (Claude) I had translated a long, formal English paragraph sentence by sentence. From now on I write what a busy
  worker reads in a glance, in the short everyday words a local would use: a title and a few lines. It is called a
  draft on screen until a local reader has read it. The ready-made questions I wrote under an allergy card in
  Vietnamese or Khmer are not shown, and none are written for a new card.

### WanderMints are WanderMints
Ken (Dec 10 2026): "What is a story "19 stories"? Are these WanderMints? Story is not a Wander word." (Claude) My Batch
170 report said "Huế now has 19 stories", the code's private name for them. In anything Ken or a traveler reads they
are WanderMints, one WanderMint, never "stories" or "eggs".
  Removing a phrase asks "Just your card, or everyone's?" Ken (Oct 14): "yes, good suggestion. But ensure just your
  card is default. I don't want Larisa or Julie to accidentally remove for andy!"
