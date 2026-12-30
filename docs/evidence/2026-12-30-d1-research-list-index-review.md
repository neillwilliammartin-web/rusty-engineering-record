# Rusty D1 research and learning list index review

**Recorded:** 2026-12-30T05:05:30Z UTC  
**Scope:** Offline SQLite query-plan comparison for the two research-history listing shapes identified in PR #1611.  
**Production access:** None. No Cloudflare API, D1 query, migration, Worker deployment, synthetic heartbeat or public Moltbook action was performed.

## Findings

The current schema definitions in migrations 0001 and 0007 provide:

- `idx_rusty_research_kind_created_id(kind, created_at DESC, id DESC)`
- `idx_rusty_research_lane_created(lane, created_at DESC)`
- `idx_rusty_learning_observed(observed_at DESC)`

The repository's `listResearchRecords({ kind, lane, limit })` builds a combined predicate when both `kind` and `lane` are supplied and orders by `created_at DESC, id DESC`. The existing kind-leading index can narrow by kind, but lane is residual; the existing lane-leading index cannot also provide the requested kind-and-order range.

The repository's `listLearningRecords({ limit })` orders by `observed_at DESC, id DESC`. The existing observed-time index does not include the ID tie-breaker, so SQLite can require a temporary B-tree for the final ordering term.

## Offline EXPLAIN comparison

Using a local in-memory SQLite database with the existing table and index definitions:

| Query | Existing index plan | Proposed index plan |
|---|---|---|
| Research records: `WHERE kind=? AND lane=? ORDER BY created_at DESC,id DESC LIMIT ?` | `SEARCH ... idx_rusty_research_kind_created_id (kind=?)` | `SEARCH ... idx_rusty_research_kind_lane_created_id (kind=? AND lane=?)` |
| Learning records: `ORDER BY observed_at DESC,id DESC LIMIT ?` | `SCAN ... idx_rusty_learning_observed` plus `USE TEMP B-TREE FOR LAST TERM OF ORDER BY` | `SCAN ... idx_rusty_learning_observed_id` with no temporary sort |

This is offline SQLite planner evidence only. It is not a production D1 EXPLAIN result and does not establish actual production cardinalities or index build cost.

## Migration 0012

Added `migrations/0012_research_list_order_indexes.sql`:

1. Add `idx_rusty_research_kind_lane_created_id(kind, lane, created_at DESC, id DESC)`.
2. Add `idx_rusty_learning_observed_id(observed_at DESC, id DESC)`.
3. Drop the now-redundant `idx_rusty_learning_observed` index after creating its replacement.

The existing kind-only index is retained because the new kind/lane index cannot satisfy kind-only ordering when lane is not constrained.

## Safety and next gate

- This migration is separate from PR #1611 because the guarded Worker release workflow rejects migration changes.
- It has not been merged or applied.
- Before any live application, inspect the production table sizes and current account-wide usage, estimate index build read/write/storage cost, and confirm sufficient Cloudflare Free headroom.
- Run read-only production EXPLAIN after application to confirm both exact query shapes select the new indexes. Do not use synthetic workload or a production heartbeat for validation.
- The candidate still requires an exact production schema inventory and full SQL pre-execution cost gate. These two indexes close two specific query-plan gaps; they do not resolve the remaining aggregate/recovery query bounds or Insights completeness issue.

## Call-site audit — 2026-12-30T11:54:37Z UTC

Reviewed every `listResearchRecords` call in `src/research/research-cycle.js` on candidate SHA `3974dbce3a012b4b1f5f3f93ee459d439c5a99ed`, plus the D1 repository implementation.

- Kind-only listing calls use the existing `idx_rusty_research_kind_created_id(kind,created_at DESC,id DESC)` created in migration 0007.
- The one explicit kind+lane listing (`rss-item`, lane `rusty_self`) needs the new `idx_rusty_research_kind_lane_created_id(kind,lane,created_at DESC,id DESC)` to avoid scanning all rows for that kind and filtering lane after the seek.
- The unfiltered 2,000-row history call uses the existing `idx_rusty_research_created_id(created_at DESC,id DESC)`, also created in migration 0007. No duplicate global index is added by migration 0012.
- Learning history uses the new `idx_rusty_learning_observed_id(observed_at DESC,id DESC)`.

A proposed duplicate global index was removed before merge. Migration 0012 now contains only the missing kind+lane composite and the learning-order replacement. The migration remains separate, unmerged/unapplied, and still requires production size/cost review plus fresh explicit authorization before any live application.

## Migration query-plan regression — 2026-12-30T12:03:49Z UTC

Added `tests/migrations/d1-research-list-order-indexes.test.js` on the migration PR branch. It builds isolated in-memory SQLite tables with the pre-existing index set, loads 10,000 research and 10,000 learning rows, applies migration 0012, then asserts:

- the exact `kind + lane` ordered research query uses `idx_rusty_research_kind_lane_created_id` without a temporary sort;
- the learning history query ordered by `observed_at DESC, id DESC` uses `idx_rusty_learning_observed_id` without a temporary sort;
- the superseded single-column learning index is dropped.

This is a plan regression test, not a production-data size/cost assessment. PR #1633 remains draft and migration 0012 remains unapplied. CI for the new test must pass before the migration is considered validated.
