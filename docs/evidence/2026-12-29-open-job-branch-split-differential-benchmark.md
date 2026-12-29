# Offline differential benchmark: branch-split open-job selection

**Recorded:** 2026-12-29T22:19:36Z UTC  
**Source audited:** current `src/persistence/d1-heartbeat-repository.js:listOpenJobs` at branch source blob `66376be7a2c8b0b0551b2f5df0bec0ae38425aa4`.  
**Schema:** migrations 0003 and 0007.  
**Method:** Local SQLite 3.46.1, in-memory synthetic databases. No production records or Cloudflare services.

## Question

Can the current open-job OR selector be split into mutually exclusive state branches and use partial indexes to avoid scanning completed and held jobs that cannot be returned?

## Candidate shape

The original predicate is divided into three disjoint branches:

1. `state IN ('queued','deferred')`;
2. `state='held'` plus the exact current held-recovery reason/kind predicates and the original saved-intent / absent-or-uncertain-outcome check;
3. `state='completed'`, `kind='thread-participation'`, plus the original uncertain accepted/timeout/unknown-before-recovery outcome check.

The three branches are combined with `UNION ALL`. The original global ordering is applied once after the union, unchanged: priority, then fresh-versus-readback-recovery classification, then `COALESCE(scheduled_at,created_at)`, then record ID. The final LIMIT is unchanged. The states are disjoint, so no branch can duplicate a job.

Three candidate partial indexes were tested:

- queued/deferred jobs ordered by priority, coalesced due time and record ID;
- held jobs matching the exact current recovery reason/kind sets, ordered by the same keys;
- completed thread-participation jobs ordered by the same keys.

The branch query needed explicit SQLite `INDEXED BY` hints to select these partial indexes. Without the hints, SQLite preferred the existing broad priority/due index. A branch split without the partial indexes was slower than the original in the sparse fixture.

## Results

| Fixture | Original SQL VM steps | Branch split + partial indexes | Difference |
|---|---:|---:|---:|
| Dense: 500 queued/eligible jobs | 23,647 | 24,619 | 4.1% more |
| Sparse/mixed: 99,500 completed ordinary jobs, 500 queued jobs, 10,000 ineligible held jobs, 40 eligible held recoveries and 30 uncertain completed-thread recoveries | 1,512,389 | 29,100 | 98.1% fewer |
| High held-recovery population: 100,000 eligible held jobs with saved intents | 7,603,210 | 5,427,619 | 28.6% fewer |
| High completed-thread recovery population: 30,000 completed thread-participation jobs with uncertain accepted outcomes | 2,163,196 | 1,917,630 | 11.4% fewer |

Both variants returned the same 500 jobs in the same order in all four fixtures. The sparse/mixed fixture included saved-intent and uncertain-outcome records for the held and completed recovery branches. The high-population fixtures separately stress the two recovery branches, so the result is not solely a gain from skipping completed ordinary jobs.

The candidate indexes added 9 SQLite pages (36,864 bytes) to a 100,000-job synthetic database in a separate storage-size fixture: 29,876,224 bytes without them and 29,913,088 bytes with them. This is fixture-specific and does not measure D1 storage billing or write overhead.

## Differential equivalence

A deterministic randomized differential test ran **100 independent fixtures**, each with 1,500 jobs across queued, deferred, held, completed and running states; all relevant kinds/reasons; varied priorities and due times; and saved intents with absent, uncertain and resolved outcomes. For each fixture, result sets/order matched for limits **1, 10, 100, 500 and 2,000** (500 comparisons total).

The current selector's held-recovery and completed-thread uncertainty conditions were preserved. No public action was performed; all intents/outcomes were synthetic local records.

## Interpretation and decision

This is promising evidence for the branch-split design when the table contains many completed ordinary jobs and relatively few eligible jobs. It is not a universal speedup: in the dense 500-row fixture, the branch version used 4.1% more VM instructions. The large sparse improvement depends on the three partial indexes and explicit `INDEXED BY` hints; the unindexed split did not improve the sparse case.

**No runtime SQL, source code or migration has been changed.** Before adopting this design, the remaining checks are:

- measure the additional index maintenance cost under representative insert/update patterns;
- test large populations of eligible held recoveries and completed uncertain thread actions, not only sparse examples;
- test NULL scheduled times, duplicate timestamps/IDs, and all supported query limits;
- verify the exact partial-index DDL and forced-index query against the repository's D1-compatible SQLite test harness;
- confirm release/migration sequencing. The indexes must exist before a Worker using `INDEXED BY` is deployed; no live D1 migration is authorised or performed here.

VM instructions are a local SQLite work proxy, not Cloudflare D1 `rows_read`. These fixtures do not establish production savings. No claim is made about live job-state distribution.

## Safety

Offline SQLite only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operation. No migration was applied and no public action was attempted.
