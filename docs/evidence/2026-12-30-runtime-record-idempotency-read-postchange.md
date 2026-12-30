# Runtime-record idempotency lookup — post-change evidence

**Recorded:** 2026-12-30T18:27:31.134Z UTC
**PR:** #1611
**Code-bearing head validated:** `fa2d0cfc638f617912096d8a0b7cd3ec49a76c83`

## Change

- Added the exact `heartbeat-runtime-record-by-type-idempotency-read` catalogue operation for job and action-intent duplicate checks.
- Added `INDEXED BY idx_rusty_runtime_idempotency` and an explicit non-null predicate to match the reviewed unique partial index from migration 0003.
- Restricted record types to `job` and `action_intent`; reused the bounded, control-character-safe 512-character key validator.
- Routed both duplicate checks through `firstAdmitted`.
- Added a provider-boundary regression: a NUL-containing job idempotency key is rejected before the second provider prepare; the initial point lookup remains admitted.
- Existing job and public-action idempotency conflict tests continue to cover valid duplicate behavior.

## Exact-head validation

All five candidate checks passed:
- Source CI: PASS — run `52812748580`; 2,732 tests passed, 0 failed; all five isolated Wrangler dry-run builds completed.
- Fast PR feedback: PASS — run `52812748556`; 2,732 tests passed, 0 failed.
- First-pass writing regression: PASS — run `52812748483`.
- Independent Cron wake watchdog: PASS — run `52812748949`.
- Offline CPU profile: PASS — run `52812748729`.

The offline CPU profile is isolated Node-test profiling only; it is not Cloudflare production CPU p95/max evidence.

## Remaining D1 admission gap

The runtime-record point lookup, type-list reads and idempotency-key reads are now catalogue-admitted. Generic `prepare(sql)`, `all`, `run` and `batch` paths elsewhere in the heartbeat repository remain to be inventoried and migrated before universal default-deny can be enabled. This change does not close that release blocker.

No production D1 query/migration, Worker deployment, Workflow dispatch, Cron change or public Moltbook action.
