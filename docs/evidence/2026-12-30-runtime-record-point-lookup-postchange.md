# Runtime-record point lookup — post-change evidence

**Recorded:** 2026-12-30T18:20:44.242Z UTC
**PR:** #1611
**Code-bearing head validated:** `10e617c448956d6cb81b3a080a91a1c0343c621f`

## Change

- Added `heartbeat-runtime-record-by-type-id-read` for the exact point lookup:
  `SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1`.
- Restricted `record_type` to the finite set used by the heartbeat repository.
- Restricted IDs to non-empty strings of at most 512 characters with no ASCII control characters.
- Routed the repository `get(type,id)` helper through the shared production `prepareAdmitted` catalogue path, with the same local catalogue validation in raw repository fixtures.
- Added a provider-boundary test: a NUL-containing job ID is rejected before provider prepare; a valid missing-job lookup prepares exactly once.

## Validation

All five candidate checks passed on the code-bearing head:
- Source CI: PASS — run `52811591377`.
- Fast PR feedback: PASS — run `52811591244`.
- First-pass writing regression: PASS — run `52811591208`.
- Independent Cron watchdog: PASS — run `52811591195`.
- Offline CPU profile: PASS — run `52811591219`.

The offline CPU profile remains isolated Node-test profiling only; it is not Cloudflare CPU p95/max evidence.

## Remaining boundary

This admits one additional fixed query operation. The generic `prepare(sql)`, `all`, `run` and `batch` paths are not yet universally default-deny. Continue the repository SQL inventory and migrate each remaining operation before closing that release blocker. No production D1 access, migration, deployment, Cron change, Workflow dispatch or public Moltbook action.
