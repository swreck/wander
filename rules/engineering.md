# Wander engineering (loaded with CLAUDE.md)

## Production
Ken (Sep 28 2026): "You're authorized to deploy Wander to production whenever ready." It covers schema pushes, merges
to main, imports from trip-data snapshots and invite links. It never covers anything touching Larisa's sheet or a
destructive delete of production data. [Overrides global: commits and pushes inside this authorization are mine.]
Ken (Oct 10): "I'm going to sleep. But andy and Julie will wake soon and are going close to leaving. You are head of
engineering. You are responsible for delivering the product's vision with free or no bugs and a product users can use
fully with no training. You can deploy when ready. Test all features and every hot spot with fresh agents, predefined
rubrics and realistic scenarios. Don't stop. Go."
Ken (Oct 3): "'the goal' hasn't changed. The only change is Wander is in the hands of a user, so it can never be left
unstable." Ken (Oct 4): "be double careful, ask yourself what bad thing can happen with each change since someone else
is in the product."
- (Claude) Changes are additive; one careful deploy per batch; no deploy while travelers are waking or mid-use;
  cosmetic fixes ride with a needed deploy. Docs-only commits don't deploy (Railway's settings).
- Deploy path: rules/deploy-and-tests.md, every step. Backup first (Ken, Oct 10: "even 10 backups is more than I would
  expect"); merge only with deploy-merge.mjs; never `railway up` here [Overrides global: Railway procedure].
- Never run delete-trip.ts, reimport.ts, clean-*, fix-* or final-cleanup scripts. Never commit trip-data/, *.xlsx,
  *.tmp.ts, or the April leftovers in backend/scripts/reimport.ts and package.json.
- A new Guide copy during a trip: rules/guide-copy.md.

## Tests
Before any test run, walk, review or deploy read rules/deploy-and-tests.md, every word. Always: backend/.env is
PRODUCTION; never two vitest runs at once; never edit backend src during a run; never `npx playwright install`.

## iPhone
- (Claude) Oct 9, mid-trip: a page-wide tab-bar change for the iPhone keyboard broke Scout's panel. Ken: "Wander is
  not stable." A change touching the keyboard, visualViewport, fixed or bottom elements or scrolling stays inside one
  component; simulate the misreport (session-tools/scout-panel-check.mjs) on every fixed element; tell Ken only his
  phone can confirm it, with the reset (swipe Wander away and reopen).

## React hooks
Before committing, read the component: every hook sits ABOVE every early return. One below crashes
the app.
