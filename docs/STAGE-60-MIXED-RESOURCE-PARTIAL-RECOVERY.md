# Stage 60 — Mixed-resource recovery after a crash between settlements

## Change and test

Added a crash-recovery test for an interrupted follow action with both an AI Neuron reservation and a separate community follow reservation. The test forces a database failure after the AI reservation has been settled but before the community reservation can be marked uncertain.

The first recovery attempt must leave the job and heartbeat lease open for recovery, with the AI charge saved and the community reservation still pending. The next recovery attempt must settle the community reservation as uncertain, hold the public action, and safely release the stale heartbeat lease. A further recovery attempt must not change either resource total or send the public action again.

No production code change was required; the existing durable reservation states allowed recovery to resume at the unfinished step.

## Verification

- Focused D1 heartbeat runtime suite: 39 passed, 0 failed.
- Full offline suite: 373 passed, 0 failed, 0 skipped.
- Heartbeat/runtime SQLite proof passed: all four migrations apply twice, required tables and indexes exist, parent resource usage is aggregated, and idea-card uniqueness is enforced.
- Community-action SQLite proof passed: daily follow/comment caps, uncertain/settled reservation accounting, confirmed-absence release and action-type/budget constraints.
- JavaScript syntax checks and `git diff --check` passed.
- No live Moltbook request or public action, no live Workers AI inference, no production database or Worker change, and no deployment or Cron activation occurred.

## Release boundary

Offline-only recovery verification. Genuine AI inference, account-wide free AI allowance with at least 25% headroom, the live Moltbook following-state response shape, and independent-provider binary backup remain release gates.
