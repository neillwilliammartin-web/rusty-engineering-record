# Stale recovery exact-intent join plan — pre-change audit

**Recorded:** 2026-12-31T03:10:03.349Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact head:** `297e370d73fdb76739d180ac161996b5bc160d93`

## Evidence read

- `src/persistence/d1-heartbeat-repository.js`: stale recovery now selects latest intent IDs by `attempt_number DESC` using `idx_rusty_runtime_parent`.
- `tests/persistence/d1-heartbeat-repository.test.js`: stale recovery plan test requires three exact primary-key intent lookups and three latest-attempt parent-index seeks.
- Exact-head Rusty source CI run `52891500871`, job `163744350947`, completed with 2,828 tests passing and one failing plan assertion.

## Finding

The latest-intent scalar subqueries use the correct parent/attempt index. However, SQLite chooses a broad index for two of the three outer intent-row joins:

- The recent queued/deferred path reports `SEARCH intent USING INDEX idx_rusty_runtime_type_created_id (record_type=? AND created_at>?)`.
- The final bounded action-row expansion reports `SEARCH intent USING INDEX idx_rusty_runtime_type_created_id (record_type=?)`.

Those paths do not prove an exact intent-row lookup; they can walk a wider action-intent history even though the latest ID is already known. The terminal uncertain-owner branch already uses the runtime-record primary key. The regression correctly fails because fewer than three exact intent primary-key lookups are present.

## Planned correction

- Force the three outer intent-row joins in the stale recovery query through `sqlite_autoindex_rusty_runtime_records_1`, the composite runtime-record primary key `(record_type,record_id)`.
- Keep each correlated latest-ID lookup on `idx_rusty_runtime_parent` ordered by descending `attempt_number`.
- Keep the existing owner/source windows, created-at freshness predicate, uncertain-outcome test, stale-readback exclusion and lease-protection behavior.
- Retain the strict plan assertion: three parent/attempt seeks, three exact intent primary-key lookups, no full intent/candidate scan.

## Safety

This is a source-only query-plan correction. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
