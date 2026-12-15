# Stage 56 — Mixed stale recovery keeps completed and uncertain work separate

## Change and test

Added a mixed-batch recovery test with two public actions in the same expired heartbeat: one action already confirmed and completed, and one action still running with an uncertain public outcome.

Recovery leaves the confirmed job completed, holds only the uncertain job, records its outcome as uncertain, performs no new public write, and releases the expired heartbeat lease so unrelated safe work can resume. This checks that one uncertain action does not undo completed work or keep the whole heartbeat stuck.

## Verification

- Focused D1 heartbeat runtime suite: 36 passed, 0 failed.
- Full offline suite: 370 passed, 0 failed, 0 skipped.
- Both SQLite proofs passed all four migrations and the database constraints.
- JavaScript syntax checks and `git diff --check` passed.
- No live Moltbook requests, public posts, comments, follows or votes; no live AI inference; no production changes or deployment.

## Release boundary

Offline-only recovery verification. Rusty remains offline. The live Moltbook following-state response shape, account-wide AI allowance check and independent-provider binary backup remain outstanding release gates.
