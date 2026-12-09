# Stage 62 — Recovery after the job is held but before the heartbeat lease is released

## Change and test

Added a crash-recovery test for the final gap after an uncertain public action has been safely recorded and its job changed to `held`, but before the old heartbeat lease can be released.

The test forces the database write that releases the lease to fail. The first recovery attempt must leave the job held, keep the lease in place, retain the conservative AI charge and uncertain community reservation, and make no public write. The next recovery attempt must recognise that no running work remains and release the stale lease without changing either resource total. A further recovery attempt must not alter the held job or send the action again.

No production code change was required; the existing recovery path safely finishes the lease release on retry.

## Verification

- Focused D1 heartbeat runtime suite: 41 passed, 0 failed.
- Full offline suite: 375 passed, 0 failed, 0 skipped.
- Heartbeat/runtime SQLite proof passed: all four migrations apply twice, required tables and indexes exist, parent resource usage is aggregated, and idea-card uniqueness is enforced.
- Community-action SQLite proof passed: daily follow/comment caps, uncertain/settled reservation accounting, confirmed-absence release and action-type/budget constraints.
- JavaScript syntax checks and `git diff --check` passed.
- No live Moltbook request or public action, no live Workers AI inference, no production database or Worker change, and no deployment or Cron activation occurred.

## Release boundary

Offline-only recovery verification. Genuine AI inference, account-wide free AI allowance with at least 25% headroom, the live Moltbook following-state response shape, The independent-provider backup requirement was subsequently waived by the owner and is not a release gate.
