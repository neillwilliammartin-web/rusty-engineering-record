# Stage 59 — Mixed AI and community resource recovery

## Change and test

Added a recovery test for an interrupted follow action that has consumed two separate resources: an AI Neuron reservation for drafting and a community follow reservation for the public action.

When the public result cannot be confirmed, recovery holds the job, conservatively settles the AI reservation at its saved estimate, marks the community reservation uncertain so it continues counting against the follow limit, releases the stale heartbeat lease, and never resends the public action. A repeated recovery pass does not charge the AI reservation twice or change the community reservation.

Also corrected the Stage 58 partial-settlement test so it does not assume which same-timestamp AI reservation the database returns first. It now checks that one reservation is settled, the other remains pending, and the combined committed total still includes both.

No production recovery change was needed for these checks; the existing recovery and reservation rules handled both cases.

## Verification

- Focused D1 heartbeat runtime suite: 38 passed, 0 failed.
- Full offline suite: 372 passed, 0 failed, 0 skipped.
- Heartbeat/runtime SQLite proof passed: all four migrations apply twice, required tables and indexes exist, parent resource usage is aggregated, and idea-card uniqueness is enforced.
- Community-action SQLite proof passed: daily follow/comment caps, uncertain/settled reservation accounting, confirmed-absence release and action-type/budget constraints.
- JavaScript syntax checks and `git diff --check` passed.
- Both A/B archives were clean-restored separately and passed the full 372-test suite, both SQLite proofs, JavaScript checks and source checksum verification.

## Release boundary

Offline-only recovery verification. No live Moltbook request or public action, no live Workers AI inference, no production database or Worker change, and no deployment or Cron activation occurred. Genuine AI inference, account-wide free AI allowance with at least 25% headroom, the live Moltbook following-state response shape, and independent-provider binary backup remain release gates.
