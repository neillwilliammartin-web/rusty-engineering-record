# Public-action state lookup per-parent bound — pre-change audit

**Recorded:** 2026-12-30T18:54:01Z UTC  
**PR:** #1611  
**Reviewed branch head:** `c5f63f537d289bec82c466a64c4a07bec68f096d`

## Finding

`listPublicActionStatesForJobs(jobIds)` now sends at most 90 validated job IDs per fixed JSON-array statement. However, the current SQL returns every `action_intent` row for those parents, orders the combined result by `created_at DESC, record_id DESC`, and only then deduplicates to the latest row per job in JavaScript.

The existing per-parent history guard permits up to 1,000 intent rows. Therefore one 90-ID statement can return up to 90,000 rows. The result set is not bounded by the 90-ID input cap alone.

Migration `0008_remaining_heartbeat_read_paths.sql` defines the partial index `idx_rusty_runtime_action_parent_created(parent_id, created_at ASC, record_id ASC) WHERE record_type='action_intent'`, which can support a reverse index lookup for the latest row per parent.

## Planned correction

- Replace the all-history join with a fixed correlated latest-intent lookup for each requested parent, using `idx_rusty_runtime_action_parent_created` and `ORDER BY created_at DESC, record_id DESC LIMIT 1`.
- Join the selected intent to its optional outcome by exact record ID.
- Preserve the existing 1–90 ID binding validation, 500-ID public method cap, 90-ID chunking, latest-by-created_at/record_id semantics and returned object shape.
- Add a regression with multiple intent rows for one parent proving only the latest intent/outcome is returned.
- Add an EXPLAIN QUERY PLAN assertion that the per-parent lookup uses the existing parent/created/record index.

No schema change, new index, public action, retry, submission state transition, production D1 call, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or Moltbook write.
