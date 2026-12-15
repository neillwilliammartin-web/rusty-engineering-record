# Stage 59 — Recovery after partial AI usage settlement

## Change and test

Strengthened the Stage 58 interrupted-settlement regression test. It now explicitly confirms that both AI reservations were successfully created, then simulates a crash after one reservation has settled and before the other is settled.

The test does not assume which reservation the database returns first when both have the same creation timestamp. It verifies that exactly one reservation is settled, the other remains pending, and the combined committed amount still includes both estimates. A second recovery pass settles the remaining reservation, holds the uncertain public action, and releases the stale heartbeat lease without charging either reservation twice.

No production code change was needed. The earlier failure was a test-order assumption, not a lost usage charge.

## Verification

- Focused D1 heartbeat runtime suite: 38 passed, 0 failed.
- Full offline suite: 372 passed, 0 failed, 0 skipped.
- Heartbeat/runtime SQLite proof passed: all four migrations apply twice, required tables and indexes exist, parent resource usage is aggregated, and idea-card uniqueness is enforced.
- Community-action SQLite proof passed: daily follow/comment caps, uncertain/settled reservation accounting, confirmed-absence release and action-type/budget constraints.
- JavaScript syntax checks and `git diff --check` passed.
- Both A/B archives were clean-restored separately and passed the full 372-test suite, both SQLite proofs, JavaScript checks and source checksum verification.

## Release boundary

Offline-only recovery verification. No live Moltbook request or public action, no live Workers AI inference, no production database or Worker change, and no deployment or Cron activation occurred. Genuine AI inference, account-wide free AI allowance with at least 25% headroom, the live Moltbook following-state response shape, and independent-provider binary backup remain release gates.
