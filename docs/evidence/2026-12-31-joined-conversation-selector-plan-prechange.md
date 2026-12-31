# Joined-conversation research selector plan audit (pre-change)

**Recorded:** 2026-12-31T03:21:11.956Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed exact head:** `a6de89a324a1260d016acbec19de1b807e1736ae`

## Source reviewed

- `src/research/d1-research-repository.js`: `RESEARCH_DUE_JOINED_CONVERSATIONS_SQL` and `RESEARCH_NEXT_JOINED_CONVERSATION_WORK_UNIT_SQL`.
- `tests/helpers/d1.js`: the local SQLite fixture applies `migrations/0007_daily_read_efficiency.sql`.
- `migrations/0007_daily_read_efficiency.sql` as referenced by the fixture: supplies `idx_rusty_research_kind_created_id(kind,created_at DESC,id DESC)`.
- `src/research/d1-research-repository.js` query catalogue: reservations remain 2,200 rows for due conversations and 2,000 rows for next conversation work-unit selection.

## Finding

Both selectors filter `rusty_research_records` by `kind='joined-conversation'`, order the source window by `created_at DESC,id DESC`, and cap the source window at 2,000 rows. The deployed composite kind/created index matches this access pattern, but neither SQL statement currently forces that index and there is no exact local `EXPLAIN QUERY PLAN` regression for either selector.

A result `LIMIT` does not by itself prove the source scan is bounded if SQLite chooses the general created-at index and walks records of unrelated kinds. This is an evidence gap, not a confirmed production defect.

## Planned verification

- Capture the exact SQL and bindings for both repository methods using the local in-memory SQLite fixture.
- Run `EXPLAIN QUERY PLAN` for each exact statement.
- Require `SEARCH rusty_research_records USING INDEX idx_rusty_research_kind_created_id` for the `joined-conversation` source window and reject any base-table scan.
- Preserve the 2,000-row source windows, follow-up limits, freshness ordering, completed-work-unit exclusions, output ordering and existing 2,200/2,000 reservations.
- If either plan does not choose the composite index, add an explicit `INDEXED BY idx_rusty_research_kind_created_id` hint and re-run exact-head CI. No migration is needed because the index is already in the deployed schema.

## Safety

Offline query-plan verification only. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
