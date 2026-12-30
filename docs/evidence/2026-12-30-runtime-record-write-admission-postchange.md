# Shared runtime-record write admission — post-change validation

**Recorded:** 2026-12-30T19:02:47.841Z UTC  
**PR:** #1611  
**Validated code/evidence head:** `78dfba25f9cd1d165c826431138273cdbd15aa76`

## Change

- Added fixed SQL templates and catalogue entries for runtime-record insert and replace operations.
- The insert entry validates all 17 bindings; the replace entry validates all 16 bindings.
- Validation covers allowed runtime-record types, safe record IDs, nullable indexed metadata, integer attempt numbers, numeric metadata, UTC day values, timestamps and JSON-object payloads.
- Converted the shared `insert()` and `replace()` helpers to `runAdmitted()`, so these shared write paths validate the exact query ID and bindings before provider prepare.
- Preserved the original SQL column order, conflict behaviour, update predicate and change-count return semantics.
- Added a repository-path test confirming job save/update issue the admitted fixed insert and replace statements.
- Added provider-boundary cases for incorrect parameter count, a NUL-containing record ID, invalid timestamp, invalid JSON payload and invalid record type. The NUL fixture uses a JavaScript Unicode escape that constructs an actual NUL at runtime; the replace record type is binding index 14.

## Exact-head validation

The following results were observed for head `78dfba25f9cd1d165c826431138273cdbd15aa76`:

- Rusty source CI — **PASS**: 2,756 tests passed, 0 failed; five isolated Wrangler dry-run builds completed.
- First-pass writing regression — **PASS**.
- Independent Cron wake watchdog — **PASS**.
- Offline CPU profile — **PASS**; isolated Node evidence only, not Cloudflare production CPU.
- Fast PR feedback — pending at the time of this record. No all-five-checks-green claim is made.

An earlier Source CI run on the preceding head failed because the test changed the replace record ID rather than the record-type binding. The test now mutates binding index 14, matching the UPDATE template and validator. The earlier failure is not counted as a production CPU result.

## Remaining scope and production status

This closes only the shared runtime-record insert/update helper bypass. The heartbeat repository still has generic `all(sql,...values)`, `run(sql,...values)` and `firstBounded(sql,...values)` calls for other reads and writes. The metered wrapper's ordinary `prepare(sql)` path also remains open. Universal D1 pre-execution admission is therefore still a hard release blocker.

PR #1611 remains draft, open, unmerged and undeployed. No production D1 query/migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.

CPU remains observe-only during pre-deployment release preflight. The strict below-10-ms Cron and direct Workflow-step CPU acceptance must be assessed after an authorised deployment using natural production heartbeats. Automatic rollback remains disabled.
