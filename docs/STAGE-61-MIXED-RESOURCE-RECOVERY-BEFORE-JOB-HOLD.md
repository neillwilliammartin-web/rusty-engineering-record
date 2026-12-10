# Stage 61 — Mixed-resource recovery after settlement but before the job is held

## Change and test

Added a crash-recovery test for the next interruption point in an uncertain follow action. The test forces a database failure after both resource records have been safely settled (AI usage charged conservatively and the community reservation marked uncertain) but before the job can be changed to `held`.

The first attempt must leave the job running and heartbeat lease in place, while both resource records remain saved in their correct states. The next recovery attempt must finish the job hold and release the lease without changing either resource total. A further recovery attempt must do nothing and must not resend the public follow.

No production code change was needed; recovery correctly recognises already-settled resources and continues with the unfinished job transition.

## Verification

- Focused D1 heartbeat runtime suite: 40 passed, 0 failed.
- Full offline suite: 374 passed, 0 failed, 0 skipped.
- Heartbeat/runtime SQLite proof passed: all four migrations apply twice, required tables and indexes exist, parent resource usage is aggregated, and idea-card uniqueness is enforced.
- Community-action SQLite proof passed: daily follow/comment caps, uncertain/settled reservation accounting, confirmed-absence release and action-type/budget constraints.
- JavaScript syntax checks and `git diff --check` passed.
- No live Moltbook request or public action, no live Workers AI inference, no production database or Worker change, and no deployment or Cron activation occurred.

## Release boundary

Offline-only recovery verification. Genuine AI inference, account-wide free AI allowance with at least 25% headroom, the live Moltbook following-state response shape, and independent-provider binary backup remain release gates.
