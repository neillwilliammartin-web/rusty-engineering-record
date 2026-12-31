# Terminal stale-owner sentinel — pre-change audit

**Recorded:** 2026-12-31T03:22:41Z UTC  
**PR:** #1611  
**Source head:** `9286ee74500c2df00a73a1a0b8182c4e2e0496f5`

## Finding

The terminal uncertain-owner branch reads from `idx_rusty_runtime_terminal_jobs_updated`, ordered by `updated_at DESC, record_id DESC`, but its inner source limit was 2,000. The outer owner CTE counts only rows produced by that inner source. Therefore the owner-count overflow guard could not distinguish exactly 2,000 eligible terminal owners from more than 2,000: the 2,001st row had already been discarded.

This is a real fail-open completeness defect. The existing downstream `LIMIT 2001` does not repair it because the earlier terminal source already truncates the set.

## Planned correction

Raise only the indexed terminal source window to 2,001 rows, preserving the partial-index predicate and ordering. Add a regression that seeds 2,001 terminal job owners with a latest uncertain intent and matching outcome, verifies inspection returns the `action-intent-owners` overflow status, and confirms stale lease release is refused.

The existing 30,000-row pre-prepare read ceiling must be rechecked against the complete query path. The one-row increase is small, but no revised total is claimed until exact-head tests and accounting confirm it.

## Safety

Repository-only source, test and evidence change. The test fixture mirrors the separate supporting migration's index locally; it does not apply migration 0013 to production. Migration 0013 remains in draft PR #1635 and requires separate approval. No production D1 query, migration, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action.
