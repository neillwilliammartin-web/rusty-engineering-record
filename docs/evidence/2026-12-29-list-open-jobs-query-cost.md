# Offline query-cost evidence: listOpenJobs(500)

**Recorded:** 2026-12-29 UTC  
**Repository:** neillwilliammartin-web/rusty-engineering-record  
**Candidate branch:** fix/rusty-d1-daily-pacing-20261229  
**Source head audited:** e7b1c2fd15d8e71e8a857f5850f728ce04a9b60a

## Scope and safety

This is an offline SQLite experiment against synthetic data. It is not live D1 telemetry, not a Cloudflare rows_read measurement, and not a production performance claim. No Cloudflare, D1, KV, Worker, Workflow or Moltbook operation was performed. No production data was copied.

## Source query

The audited query is listOpenJobs(limit=500) in src/persistence/d1-heartbeat-repository.js. It admits:

1. Queued/deferred jobs.
2. Held public-action jobs only when their reason and kind are eligible and a matching saved action intent has no outcome or has an accepted/timeout/unknown transport outcome still marked uncertain.
3. Completed thread-participation jobs only when a matching saved action outcome remains uncertain.

It orders by priority, then fresh-versus-readback recovery rank, then COALESCE(scheduled_at, created_at), then stable record ID. The readback-only semantics and exact order are safety-critical and must not be weakened.

## Synthetic fixture

- 79,724 total rusty_runtime_records rows.
- 17,330 job rows.
- 1,330 action-intent rows.
- 1,064 action-outcome rows.
- 60,000 additional mixed runtime records.
- Existing runtime indexes from migrations 0003, 0007 and 0008, including idx_rusty_runtime_jobs_priority_due and idx_rusty_runtime_parent.
- Deterministic seeded synthetic population; no user or production records.

## Baseline query plan

SQLite EXPLAIN QUERY PLAN showed:

- Job traversal via idx_rusty_runtime_jobs_priority_due.
- Correlated intent lookup via idx_rusty_runtime_parent.
- Outcome lookup via the composite primary key (record_type, record_id).
- A temporary B-tree for the final three ORDER BY terms. The recovery rank includes a correlated action-intent existence test and JSON reason checks, so the existing priority/due index cannot supply the complete sort.

For a limit of 500, repeated runs in this fixture were approximately 66,900 SQLite VM instructions, measured with a progress handler sampled every 100 VM instructions. A prior seven-run timing sample had a median around 7.2 ms; elapsed time is environment-sensitive and not a D1 forecast.

## Differential rewrite experiments

All candidate results were compared byte-for-byte in returned order with the original query for limits 1, 10, 100, 500 and 2,000. All five limits matched in this fixture.

| Candidate | Approx. VM instructions at limit 500 | Relative to original | Decision |
|---|---:|---:|---|
| Original query | 66,900 | 1.00x | Retain |
| Three branch-local top-500 CTEs (queued/deferred, held, completed) | 120,100 | 1.79x | Reject |
| Fresh rank-0 plus three recovery rank-1 CTE branches | 340,600 | 5.09x | Reject |
| Same four-branch design with three synthetic partial indexes forced | 124,600 | 1.86x | Reject |

The split-query alternatives repeated priority-index traversal, correlated recovery lookups and final merge/sort work. The extra partial indexes also introduce write/storage cost, so their read result does not justify adding them.

## Decision

Keep the current listOpenJobs SQL and existing composite priority/due index. Do not merge any of the tested rewrites or add the tested partial indexes.

The temporary sort is caused by the dynamic recovery-rank condition. Removing it safely would likely require a persisted, indexable recovery-rank signal maintained transactionally across job state/reason changes and action-intent creation. That is a wider data-model change with stale-rank and atomicity risks; current evidence does not justify it.

## Remaining limitation

This completes a local synthetic query-plan and differential-cost investigation for listOpenJobs(500) only. It does not establish exact production D1 rows-read, account-wide D1 usage, or the daily governor. PR #1587's metering code is not deployed, so production per-query rows_read remains unknown. Other high-frequency research and heartbeat queries still require their own scoped scan-bound evidence before Task 4 can be considered complete.

## Reproduction notes

The original SQL was copied from the source at the exact audited head. Candidate rewrites preserved the three eligibility branches and global ordering; candidate rank-1 branches were compared against the original. The VM-opcode estimate uses SQLite's progress callback every 100 instructions, so reported values are approximate in increments of 100. Query timings are illustrative only.
