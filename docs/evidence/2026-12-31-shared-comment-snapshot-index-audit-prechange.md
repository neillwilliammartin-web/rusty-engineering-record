# Shared comment/reply snapshot — index-plan audit (pre-change)

**Recorded:** 2026-12-31T02:41:00Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed source head:** `23f50e7737325acf43a99c22976a50c9d33ae104`

## Source and prior evidence read

- `src/persistence/d1-heartbeat-repository.js`: `HEARTBEAT_SHARED_COMMENT_REPLY_BUDGET_SNAPSHOT_READ_SQL` and `savePublicActionIntent()`.
- `src/persistence/d1-query-cost-policy.js`: bound for `heartbeat-shared-comment-reply-budget-snapshot-read` is 6,000 rows read.
- `migrations/0003_persistent_heartbeat_runtime.sql`: `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)` and `idx_rusty_runtime_idempotency(record_type,idempotency_key)`.
- `migrations/0008_remaining_heartbeat_read_paths.sql`: `idx_rusty_runtime_action_parent_created(parent_id,created_at,record_id)`.
- `migrations/0003_persistent_heartbeat_runtime.sql` also defines day/status indexes for usage reservations; the later migration set defines the community day/bucket/status index.
- Existing test `shared comment snapshot uses the existing day/bucket/status index` proves three indexed community-ledger seeks, but does not assert the correlated job/intent lookups or the absence of a temporary sort.

## Finding

The shared snapshot has two correlated profile lookups:

1. For each bounded daily usage-reservation row, find its latest action intent by `parent_id`.
2. For each bounded joined-community reservation, find the job by its unique idempotency key, then find that job's latest action intent.

Both use `ORDER BY intent.attempt_number DESC,intent.record_id DESC LIMIT 1`. The available parent index is ordered by `record_type,parent_id,attempt_number`; the extra record-id tie-break causes SQLite's local plan to use a temporary B-tree for the final ordering term. The lookup is indexed by owner, but it does not have a proven one-row early-stop plan.

A local SQLite plan reproduction using the candidate index definitions showed:
- usage rows seek the day/bucket/status index;
- community rows seek the day/bucket/status index;
- joined job lookup seeks the unique idempotency index;
- each latest-intent lookup seeks the parent index but sorts the matching owner's attempts using a temporary B-tree.

The query-cost contract currently declares 6,000 rows for this aggregate, based on the daily reservation and community-ledger caps. The current plan does not fully support that bound because it may inspect/sort up to the owner's 1,000 permitted attempt history for each correlated lookup.

## Planned repair

- Verify the repository's existing per-owner attempt-history limit and retry/profile ownership rules.
- Make profile ownership immutable across a job's intent history, failing closed if a retry attempts to switch or introduce a conflicting profile.
- Remove the unnecessary record-id tie-break from the profile lookup once that invariant is enforced. The existing `(record_type,parent_id,attempt_number)` index can then satisfy descending attempt order and stop at the first row.
- Extend the offline query-plan regression to require the existing parent/attempt index for both correlated paths and reject temporary ORDER BY B-trees.
- Retain the existing daily usage and community candidate caps; do not add a production migration.

## Safety

This is a candidate-only source/test correction. No live D1 query, migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed. The local query-plan reproduction is not a production D1 measurement.
