# Wander: deploy and test detail (read every word before any test run, walk or deploy)

Moved here word for word from rules/engineering.md on Dec 2 2026, which keeps the rules that hold at all times.

## Deploy path
- Deploy path: (1) `npx tsx trip-data/session-tools/backup-prod.ts <label>` (Neon branch + JSON in
  ~/Documents/WanderBackups; keeps the 2 newest; Ken, Oct 10: "even 10 backups is more than I would expect");
  (2) schema change → `prisma db push` to production FIRST (preview: schema-diff-prod.mjs); (3) merge 2.0 → main only with
  trip-data/session-tools/deploy-merge.mjs, never a hand push (it holds the Jan 1 2027 Railway check): Railway
  auto-deploys main, so never `railway up` here [Overrides global: Railway procedure]; (4) wait-for-deploy.mjs <bundle>; (5) `npx tsx test-functional.ts` against production;
  (6) prod-walk.mjs; (7) update HANDOFF CURRENT and the LIVE line in memory.
- After any plan change reaches production (a plan push, or a new reading of her sheet), and the new places' photos are
  checked: write "About this place" for every place that has none, without asking. Ken (Dec 19 2026), to "may I write
  those seven now… and new places after every import without asking?": "Yes on your request "about this place" and new
  places." Ken (Dec 23 2026), waiting at "Reading about it…" on a place new to the plan: "Didn't I ask about this
  multiple times? Not sure I care now but don't understand why this keeps being ignored." (Claude) The writer only
  sees a place someone has already opened. So FIRST december/prod-open-days.mjs through run-prod-look.mjs, as Ken:
  it opens every remaining day so each place is looked up. Then `place-about-ahead.mts <date> --dry` (free), then `--ceiling <dollars> --max 3` per foreground call;
  read each piece back from production word for word, check its times and prices against its own sources, and correct
  with about-correct.mts after a backup. A run priced over $5 waits for his yes.

## Docs, every batch (moved here word for word from CLAUDE.md §8 on Dec 2 2026)
- SPEC.md is the canonical product spec; where Ken's later decisions differ, his decisions win. Ken (Oct 13): "Product spec should be up to date!" and,
  when I listed it as a choice: "yes. Always! Should not need my approval!" (Claude) Kept current every batch.
- After any behaviour change, a dated entry at the TOP of CHANGELOG.md: what changed, where in the UI, which SPEC
  sections. Never rewrite old entries.
- Chat parity (moved here word for word from CLAUDE.md §8 on Dec 9 2026): "anything that can be done by the visual UI
  should be able to be done by the agent" (Apr), now for Wander's own data only: each UI change has a Scout tool
  (definition, executeTool case, prompt rule), and the reverse. Ken (Oct 13), on Scout arranging the phrase card in
  words: "Good job ensuring scout can reorder like a user. that is big picture thinking. Keep it." Ken (Oct 16), on
  receipts kept by Scout: "Good disciple ensuring scout can do any function".

## Fresh-agent walks
Ken (Oct 10 2026; moved here word for word from rules/engineering.md on Dec 19 2026): "I'm going to sleep. But andy
and Julie will wake soon and are going close to leaving. You are head of engineering. You are responsible for
delivering the product's vision with free or no bugs and a product users can use fully with no training. You can
deploy when ready. Test all features and every hot spot with fresh agents, predefined rubrics and realistic
scenarios. Don't stop. Go."
Ken (Dec 9 2026): "You are authorized for a fresh agent to walk all your recent progress. In future, you should
estimate whether this is a $2, $20, or $200 decision. During the test with preplanned rubrics: Focus on a material
number of real-world scenarios for the fresh agent to walk and remember your users are not tech focused as you review
the user experience." (Claude) The rubric is written first, as real people's scenarios in number, and each line is
judged as a person who is not technical would meet it. The ask to Ken names the walk's size (CLAUDE.md §9).
Ken (Dec 10 2026): "Yes on all questions, but I need to make sure you understand my reference. I think you have
over-indexed on the numbers. My assertion is that you should always be trying to estimate the cost of a technique like
a fresh agent. Often you do this, and the Maria project has gotten very good at it, but in the wander project I'm
asking you to give me an approximate sense of the cost of something before I say yes.  The two, 20, was simply
indicative that I'm not trying for 1% accuracy. I'm trying for more approximate accuracy. On those lines, the
implication in your previous message that a single agent could cost $20 seems high". (Claude) He was right: the two
Opus agents of Dec 9 and 10 each read about $4 at API list prices in this Mac's records, and $0 billed inside his plan.
An agent's size comes from the last like agent: `node trip-data/session-tools/agent-cost.mjs <its record>`, for my own
sizing only (Dec 17, below). No tiers: every agent still waits for his yes.
Ken (Dec 17 2026): "$14 sounds like a lot. Is that much really needed?" Then, when my answer still priced the agent:
"And STOP QUOTING DOLLARS THAT ARE PART OF SUBSCRIPTION. isn't it obvious that is stupid and deceptive?" (Claude) My
"about $14" was about $2 of his Console bill and an agent his plan covers, added together at list prices. A dollar
figure in a message to him is money he will be billed, and nothing else. An agent is named as he asked on Dec 2: how
many, which model, why, and roughly what share of his week. List prices never reach him.

## Which model does what
Ken (Dec 18 2026): "You are at 81% of my fable allocation that doesn't reset until Monday and it is Friday. So you
should start being model aware and have fable do complete and thoughtful planning with the intent of handing the
execution to opus." (Claude) Fable plans and judges. A plan is a batch's notes file, whole enough that a session on Opus
builds from it with no question left for me: what each person sees, the files, the tests written first, the checks, the
deploy. The paste after a clear names the model Ken switches to (`/model opus`) before he pastes. A build that meets a
question its plan doesn't answer stops and writes the question down; it never guesses. Design, wording Ken will judge
and anything touching Scout's honesty stay with Fable.
Ken (Dec 18 2026), after I turned his words on starting simple into a rule and nothing more: "But actually so something
with the notes you "recorded!" If you understand the vision and dream I'm requesting do it. Do it well. Do it
completely. Optimize and test the user experience. Document it all as a plan for action… Otherwise "recording" only
seems lazy and useless, and maybe worse than useless because you imply understanding yet do nothing." (Claude) "so":
"do". A request of his is answered the same day by a plan Opus can build: a design for each screen from what the
product shows today, the tests, the order. A rule on its own is no answer.
Ken (Dec 22 2026): "Remember that you are fable and you are in charge. So your goal is to deliver quality for the
audience we have discussed while intelligently and effectively using other models when you can" (Claude) The quality
the ten travelers get is mine to answer for; another model does a piece of work wherever it does that piece well.
Ken (Jan 2 2027): "Remember, you are using your strength as Fable for all planning and evaluation and using Opus or
other models under your management when appropriate to save on the allocation and deliver the same high quality"
(Claude) Said as Batch 267's Opus helper began from my plan. The plan, the rubric written first and the read of every
sample and picture are mine. What a helper builds meets the same bar before it ships.
Ken (Dec 18 2026): "Why don't you select opus for selected work and run the process instead of me manually doing it?"
I offered about eight Opus helpers, one a batch, one at a time. Ken: "Yes on helpers." (Claude) I stay on Fable and
keep it light: I read the handoff, never a plan whole. For each batch in the handoff's NEXT as it stood that day: one
helper on Opus, briefed with the batch's plan file, rules/never.md, this file and the build tools note's top. It
builds, tests, walks and commits to 2.0, then stops and reports the paths of its pictures and test output. I look at
the pictures and the diff. On a pass the same helper deploys by the path and does the docs, and I read production
once. Its questions come to me. A batch not on that list needs a new yes.
Ken (Dec 18 2026), the same hour: "I don't understand 70-90% of what said was the plan. And you've worn me down. I'm
tired of asking. I'm tired of you the using opaque descriptions that mean nothing to me. I'm tired of telling you your
communication is poor. So just review your new plan, fix handoff, tell me to clear and do what you think is right,
then report with before and after comparisons." (Claude) Screen work reaches him as the same screen before and after:
one person, one moment, a caption that says where to look. I describe no screen he cannot see, and I put no choice
between designs to him. It goes live on his one tap.

## Tests
- Testing Scout. Ken (Nov 30 2026; moved here word for word from CLAUDE.md §4 on Dec 19 2026): "Don't rack up api
  charges without asking, personally when you test scout. When ready to test scout, devise a set of questions, pre
  define a good answer, ask them in authentic clean fresh way, snd evaluate. My first recommendation is a set of 25
  questions arranged as five each what, where, when, why, and how questions designed around actual real time traveling
  human use case requirements. Improve on this plan to have confidence in scout and frugal use of models and api."
- Type-check: `frontend/node_modules/.bin/tsc --noEmit -p frontend/tsconfig.app.json` has 80 errors (counted Dec 29 2026); never add one. Backend: `cd backend && npx tsc --noEmit`. (`cd frontend && npx tsc --noEmit` checks nothing.)
- Backend suite (backend/src or prisma changed): `cd backend && npx vitest run 2>&1 | tail -30`, ~2 min, on this
  Mac's Postgres 17 (tests/local-db.ts copies production every 12 h). Never two runs at once, never edit backend src during a run. The `pg`
  SELECT 1 warmup in tests/vitest-setup.ts stays. Vitest binds :3001, so local walks use :3004 / :5182.
  (Claude) Dec 13 2026: started in backend/ it had loaded the production model key and called Sonnet about 12
  times a run. vitest-setup.ts now withholds the model and Maps keys; those 12 tests skip. Green is 0 failed,
  12 skipped. `WANDER_PAID_TESTS=1` runs them, only on Ken's yes (CLAUDE.md §9).
- Browser: Playwright on its own headless shell (trip-data/session-tools/playwright.prod.config.ts). Never
  `npx playwright install`. Every suite reads BASE; stop old preview servers first. Production walks skip Google's map
  (MAPS=1 to include).
- backend/.env is PRODUCTION. Local walks use the test copy (e2e-backend.mjs: background jobs off unless --warm;
  --stub-scout unless testing Scout's words). Stop servers and previews when idle.
- Data-changing behaviour gets chaos tests: normal, repeated, invalid or deleted ids, empty input, interaction with
  existing features. Scout tools above all.
- Screens and plumbing: synthetic data, Scout stubbed. A real Scout call only checks Scout's own answers (CLAUDE.md §4
  Spending). Maps also need production data (read-only).
- Timing bars: layout shift under 0.1, no freeze over 0.3 s at CPU 2×; time pages through gzip-serve.mjs.

## Reviews on the iPhone's sizes
- Review sizes: 393, 402 and 440 pt wide plus iPad. The 375 SE must work, without polish.
- Every map added or changed: a fresh agent reviews it against a rubric written first, at those sizes, on production
  data. (Claude) Oct 1: a test-copy review passed a map that production's real places covered.

## Scout's exams (moved from CLAUDE.md section 4, Dec 20 2026)
Exams are written from her text before building, never from Wander's output; a change to the reader, Scout's context
or its prompt reruns those it can affect. Read every answer word for word. When Scout passes one, write a harder one.
An honesty failure is a blocker.
