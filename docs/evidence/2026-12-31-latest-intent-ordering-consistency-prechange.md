# Latest-intent ordering consistency — pre-change audit

**Recorded:** 2026-12-31T03:02:26.568Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed source head:** `8687da6663a6e358cda9e872cb60db8442685f76`

## Source and evidence read

- `src/persistence/d1-heartbeat-repository.js`: `HEARTBEAT_PUBLIC_ACTION_STATES_FOR_JOBS_READ_SQL`, `HEARTBEAT_STALE_ACTION_INTENT_OWNERS_READ_SQL`, and `savePublicActionIntent()`.
- `migrations/0003_persistent_heartbeat_runtime.sql`: `attempt_number` is stored on runtime records and `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)` supports latest-attempt lookup.
- `migrations/0008_remaining_heartbeat_read_paths.sql`: `idx_rusty_runtime_action_parent_created(parent_id,created_at,record_id)` supports chronological history lookup.
- `docs/evidence/2026-12-30-stale-action-intent-latest-per-owner-cost-bound.md`: retries are strictly increasing by attempt number and only the latest attempt can remain unresolved.
- `docs/evidence/2026-12-31-open-jobs-latest-intent-cost-audit-postchange.md` and the due-job latest-intent repair: both now select the latest unresolved intent by descending `attempt_number`.
- Existing tests for stale recovery and bulk public-action state lookup currently order latest intents by `created_at DESC,record_id DESC`.

## Finding

The repository now enforces a strictly increasing attempt number for each job's retry history, but two other latest-intent readers still choose the latest row by creation timestamp and record ID:

1. Bulk public-action state lookup uses `idx_rusty_runtime_action_parent_created` and orders by `created_at DESC,record_id DESC`.
2. Stale-run recovery uses the same timestamp/record-ID order in its queued/deferred owner lookup, terminal uncertain-owner lookup and final action-row expansion.

The stored creation timestamp comes from the repository clock. It can tie or move backwards, while the attempt number is the explicit monotonic sequence. Therefore these readers can select an older attempt if timestamps tie or do not follow the attempt sequence. That could misattribute the saved outcome used by recovery/state reconciliation. The existing tests use increasing timestamps and lexically increasing IDs, so they do not expose this mismatch.

This is a source-level correctness risk, not a confirmed production incident.

## Planned repair

- Make latest-intent readers use `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)` and `ORDER BY attempt_number DESC LIMIT 1`.
- In stale recovery, resolve the latest intent ID with the parent/attempt index, then fetch that exact intent row by its primary key. Preserve the existing bounded owner windows, freshness check on the selected latest intent, outcome primary-key lookup, stale-readback exclusion and lease-protection rules.
- Update exact offline query-plan assertions to require the parent/attempt lookup and primary-key intent/outcome reads; reject full history scans.
- Add regressions where the highest attempt number has an earlier or tied creation timestamp and a lexically smaller record ID than its predecessor. Both bulk state lookup and stale recovery must still select the highest attempt.
- Retain existing read-cost ceilings unless the complete query plan justifies a reviewed change.

## Safety

Candidate-only source/test work. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
