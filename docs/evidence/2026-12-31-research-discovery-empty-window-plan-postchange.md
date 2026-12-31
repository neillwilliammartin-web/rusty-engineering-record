# Research discovery empty-window query-plan repair — post-change

**Recorded:** 2026-12-31T03:05:20Z UTC  
**PR:** #1611  
**Pre-change head:** `cd3ebcac9f11d54df65847c6e1849db3dbcefe7e`

## Change

Replaced the no-candidate `discussion_candidate_window` CTE's impossible table-backed query (`FROM rusty_research_records ... AND 0`) with a zero-row constant projection (`SELECT NULL AS id, NULL AS created_at, NULL AS subject_id, NULL AS payload_json WHERE 0`). The empty candidate output shape is unchanged, but the query planner no longer needs to reference or scan the research-history table for that CTE.

The candidate-included variant already forces its discussion-candidate source window through `idx_rusty_research_kind_created_id`. The existing regression requires three indexed active source windows for the no-candidate variant, four for the candidate-included variant, and rejects any plan step scanning `rusty_research_records`. It also checks the three 2,001-row source-window bindings. The separate cost-policy test confirms the 6,003-row reservation.

## Validation

Fresh source CI and offline regression runs are required against the resulting exact commit. The earlier offline run 52890798593 showed 21/22 research repository tests passing; its single failure was this plan assertion, with the no-candidate placeholder CTE scanning `idx_rusty_research_created_id`.

## Safety

Source SQL only; no schema or production D1 data change. No live Cloudflare/D1 query, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed for this repair.
