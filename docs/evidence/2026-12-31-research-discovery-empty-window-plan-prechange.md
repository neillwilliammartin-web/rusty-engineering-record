# Research discovery empty-window query-plan failure — pre-change audit

**Recorded:** 2026-12-31T03:04:00Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Inspected source head:** `9e160b2f5b5dd451e29075280fe2d89111ef79f2`

## Finding

The no-candidate research discovery SQL uses an empty `discussion_candidate_window` CTE shaped as a SELECT from `rusty_research_records` with `WHERE kind = 'discussion-candidate' AND 0`. Although the predicate is always false, SQLite's query plan still reports:

`SCAN rusty_research_records USING INDEX idx_rusty_research_created_id`

The new regression `discussion discovery query windows use the indexed kind/created history path` therefore fails. It expects three active source windows to use `idx_rusty_research_kind_created_id` and rejects any scan of the research-history table. The failure is from the offline CPU-profile workflow's full offline heartbeat path test suite (run 52890798593, job 163742031273); this CPU workflow is diagnostic, but the failed query-plan regression is a source correctness issue and must also be resolved in source CI.

## Planned correction

Replace the no-candidate CTE's table-backed false predicate with a zero-row constant projection:

`SELECT NULL AS id, NULL AS created_at, NULL AS subject_id, NULL AS payload_json WHERE 0`

This preserves the empty candidate result shape without referencing or scanning the research-history table. Keep the regression strict: all three active windows must use the existing kind/created index, and no plan step may scan `rusty_research_records`.

## Safety

This is an offline SQL-shape correction only. Do not add a migration or change production D1 schema. No live Cloudflare/D1 call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action is part of this fix.
