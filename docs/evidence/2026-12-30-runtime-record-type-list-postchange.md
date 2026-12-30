# Runtime-record type-list query — post-change evidence

**Recorded:** 2026-12-30T18:24:27.604Z UTC
**PR:** #1611
**Code-bearing head validated:** `7c2de756fe0bdaae7cbd676e6fec670b0e730b0e`

## Change

- Replaced the dynamic `rows(type, order, limit)` SQL builder with one exact admitted query.
- Fixed ordering to `created_at DESC, record_id DESC` and forced the reviewed `idx_rusty_runtime_type_created_id` index.
- Restricted record types to `idea_use`, `post_draft` and `heartbeat_report`.
- Restricted the SQL limit to integer values from 1 through 2,000.
- Routed all three callers through the shared `prepareAdmitted` catalogue path, with identical local validation for raw repository fixtures.
- Added coverage for all three record types, the 2,000-row clamp, the required index, invalid catalogue limit and over-limit public input.

## Exact-head validation

All five candidate checks passed:
- Source CI: PASS — run `52812196656`; 2,731 tests passed, 0 failed, and all five isolated Wrangler dry-run builds completed.
- Fast PR feedback: PASS — run `52812196800`; 2,731 tests passed, 0 failed.
- First-pass writing regression: PASS — run `52812196768`.
- Independent Cron wake watchdog: PASS — run `52812196843`.
- Offline CPU profile: PASS — run `52812196683`.

The offline CPU profile is isolated Node-test profiling only; it is not Cloudflare production CPU p95/max evidence.

## Remaining D1 admission gap

The point lookup and three bounded type-list reads are now catalogue-admitted. Generic `prepare(sql)`, `all`, `run` and `batch` paths elsewhere in the heartbeat repository remain to be inventoried and migrated before universal default-deny can be enabled. This change does not close that release blocker.

No live D1 query/migration, Worker deployment, Workflow dispatch, Cron change or public Moltbook action.
