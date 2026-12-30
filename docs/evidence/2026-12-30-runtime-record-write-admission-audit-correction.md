# Runtime-record write admission audit correction

**Recorded:** 2026-12-30T18:59:59.558Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Correction to the prior pre-change audit

The earlier document `2026-12-30-runtime-record-insert-replace-admission-prechange.md` incorrectly stated that the shared runtime-record `insert()` and `replace()` helpers still used the generic raw `run(sql, ...values)` helper.

A fresh read of the current branch shows both helpers already use the admitted catalogue entries:
- `heartbeat-runtime-record-insert`
- `heartbeat-runtime-record-replace`

Both entries have fixed SQL and binding validators. The prior proposed change to add new catalogue entries was therefore unnecessary and is withdrawn. No new runtime-record SQL catalogue entries should be added for these two helpers.

The new regression test is still useful: it exercises the existing catalogue entries at the provider boundary and proves malformed bindings are rejected before provider `prepare()`. The first run exposed a test-fixture issue: the NUL-containing ID was represented as a literal backslash-u sequence, not an actual JavaScript NUL escape. A follow-up commit corrects that fixture. The current exact-head CI run must confirm the correction; do not treat it as passed yet.

## Remaining genuine gap

The heartbeat repository still has generic `all(sql,...values)`, `run(sql,...values)` and `firstBounded(sql,...values)` helpers that call `db.prepare(sql)` directly. Several remaining read/write call sites use these helpers, including public-history reads, notification persistence, usage aggregation, operation-mode updates, and heartbeat event/report persistence.

Those paths need a separate inventory and fixed-query admission work. Do not claim universal D1 pre-execution admission until every production path is either catalogue-admitted or explicitly proven to be an approved non-D1 operation.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. CPU acceptance remains observe-only before deployment and must be assessed from natural production heartbeats after an authorised deployment. No automatic rollback.
