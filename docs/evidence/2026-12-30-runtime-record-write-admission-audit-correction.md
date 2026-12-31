# Runtime-record write admission audit correction

**Recorded:** 2026-12-30T19:00:44.295Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Timeline correction

The pre-change audit `2026-12-30-runtime-record-insert-replace-admission-prechange.md` accurately described the source at the time it was written: the shared runtime-record `insert()` and `replace()` helpers still used the generic raw `run(sql, ...values)` helper.

The subsequent source change converted both helpers to the existing admitted catalogue entries:
- `heartbeat-runtime-record-insert`
- `heartbeat-runtime-record-replace`

Both entries already had fixed SQL and binding validators. The attempted addition of duplicate catalogue entries and duplicate SQL constants was unnecessary and was removed. The current helpers use the original catalogue IDs; no additional runtime-record SQL catalogue entries remain.

## Regression test and correction

A new provider-boundary regression test exercises both existing catalogue entries. It checks that malformed binding counts, unsafe IDs, invalid timestamps, malformed JSON and an unknown record type are rejected before provider `prepare()`, while valid insert and replace bindings prepare exactly once.

The first test run exposed a fixture mistake: the NUL-containing ID was represented as a literal backslash-u sequence, not an actual JavaScript NUL escape. A follow-up commit corrected the fixture to contain one JavaScript Unicode escape. The exact-head CI run below must confirm this correction; no pass is claimed until then.

## Remaining genuine gap

The heartbeat repository still has generic `all(sql,...values)`, `run(sql,...values)` and `firstBounded(sql,...values)` helpers that call `db.prepare(sql)` directly. Remaining read/write call sites include dynamic job-history reads, notification persistence, usage aggregation, operation-mode updates, and heartbeat event/report persistence.

Those paths need a separate inventory and fixed-query admission work. Do not claim universal D1 pre-execution admission until every production path is either catalogue-admitted or explicitly proven to be an approved non-D1 operation.

## Safety and validation

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. CPU acceptance remains observe-only before deployment and must be assessed from natural production heartbeats after an authorised deployment. No automatic rollback.
