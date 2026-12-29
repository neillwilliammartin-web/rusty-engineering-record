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

## Additional edge and write-cost checks (22:22 UTC)

- **NULL schedules and ordering ties:** a separate 1,000-job fixture mixed NULL and non-NULL `scheduled_at`, repeated coalesced due times, repeated priorities, stable ID tie-breaks, all five states, all relevant kinds/reasons, and intent/outcome variants. Original and branch-split outputs matched for limits 1, 2, 3, 10, 100, 500 and 2,000.
- **Three partial-index footprint:** in a 100,000-job fixture containing 500 queued, 10,100 held (including 100 eligible), and 89,400 completed (including 100 thread-participation), the three partial indexes added 53,248 bytes (29,868,032 → 29,921,280 bytes).
- **Three partial-index insert overhead:** four local bulk-insert trials of the same 100,000-job fixture had median insertion time 1.314 s with the indexes vs 1.027 s without them (+27.9%). Individual timings varied; this is a local Python/SQLite microbenchmark, not D1 write billing or production CPU.
- **One full composite index alternative:** a single full index on record type, state, JSON kind/reason, priority and due order also allowed the branch-split query to reduce sparse-fixture work to 30,355 VM steps (vs 1,512,392 original) with identical results. However, it added 10,510,336 bytes (29,868,032 → 40,378,368 bytes) and had roughly 2.1× median local insert time. Rejected on storage/write overhead.
- **Simpler held-state index:** using a held-state-only index rather than the reason/kind partial index increased sparse-fixture work from 29,100 to 139,845 steps and increased index footprint to 532,480 bytes in the same storage fixture. This is a possible write-cost/scan-cost trade-off, but not yet justified.

These findings strengthen the trade-off: the three narrow partial indexes deliver the best tested sparse-read result and small storage footprint, but they add measurable local insert overhead. No candidate has been accepted for source code. A live D1 read/write cost cannot be inferred from these SQLite measurements.


## 2026-12-29T22:23:38Z UTC — parameterized partial-index correction

A follow-up validation against the actual repository query's parameter-binding shape found an important limitation in the held-branch index described above.

The repository binds the three held-recovery reason values as SQL parameters. SQLite cannot prove that this parameterized predicate implies a partial-index predicate containing those same reason values as SQL literals. Consequently, an index restricted by the JSON reason/kind literal list cannot be forced for the actual parameterized branch query: SQLite returns `no query solution`. The earlier branch-split figures must therefore be treated as **provisional and not evidence for the parameterized production query** until remeasured with a compatible index.

A revised local experiment used a broader held-state partial index (`record_type='job' AND state='held'`) while retaining the exact reason, kind, saved-intent and outcome predicates in the held branch. With that index, the forced branch query prepared successfully. A randomized 120-job edge fixture including NULL `scheduled_at`, tied timestamps, mixed states/reasons/kinds, and absent/uncertain/resolved outcomes returned the same 59 selected payloads in the same order as the original query. The query plan showed all three partial indexes in use and one final temporary B-tree for global ordering.

This corrects the earlier index assumption but does not yet establish a scan-cost win: the broader held index still includes ineligible held rows. The 98.1%, 28.6% and 11.4% savings above are **not to be used as validated savings for the parameterized query**. They must be withdrawn from decision-making until the revised index/query is benchmarked with the exact bound-parameter shape and sparse/high-held populations. The dense-case result is also provisional for the same reason.

The revised held-state index is compatible with the current bound-parameter predicate, but its benefit depends on the size of the held population. An alternative would be to split fixed SQL-literal predicates from dynamic values only if this is safe, maintainable, and supported by the D1 SQLite version; do not interpolate untrusted values. No source or migration change was made.

**Safety:** offline SQLite only. No Cloudflare/D1/KV, Worker/Workflow, production or Moltbook activity. No migration was applied.


## 2026-12-29T22:25:50Z UTC — exact bound-parameter rebenchmark with compatible indexes

The earlier results above are superseded by this section. The query was rebuilt with the repository's actual bound-parameter shape (three held reasons and 17 global recovery reasons), and the held partial index was broadened to `record_type='job' AND state='held'` so SQLite can use it without embedding parameter values in the index predicate. The queued/deferred and completed-thread partial indexes were retained. Explicit `INDEXED BY` hints were used in the candidate branches.

### Read work

SQLite progress callbacks counted approximate VM instructions in 100-instruction intervals. The figures below are therefore rounded estimates, not exact opcode counts.

| Fixture | Rows returned | Original approx. VM instructions | Branch split approx. VM instructions | Change |
|---|---:|---:|---:|---:|
| Dense: 500 queued jobs | 500 | 21,000 | 22,600 | 7.6% more |
| Sparse: 10,000 jobs, 500 queued and 9,500 completed ordinary jobs | 500 | 144,600 | 22,700 | 84.3% fewer |
| High held recovery: 3,000 held jobs, each with saved uncertain action | 500 | 54,301,100 | 27,260,400 | 49.8% fewer |
| High completed-thread recovery: 3,000 completed thread-participation jobs, each with saved uncertain accepted action | 500 | 126,184,000 | 99,128,500 | 21.4% fewer |

Both queries returned identical ordered results in all four fixtures. The branch split still loses in the dense small-table case, and the broad held index still scans held jobs that fail the JSON reason/kind or saved-action checks. The reduction in the high-held fixture therefore does not mean the held branch has a bounded scan.

### Index write/storage cost

A separate local write benchmark used three runs per design and 20,000 job inserts, followed by an update matching the `j1%` IDs (11,111 records). Median results:

| Design | Insert 20,000 | Update 11,111 | SQLite pages | Database size |
|---|---:|---:|---:|---:|
| Existing broad index only | 144.6 ms | 9.4 ms | 805 | 3,297,280 bytes |
| Broad + three candidate partial indexes | 222.7 ms | 38.2 ms | 963 | 3,944,448 bytes |

In this synthetic fixture, the three indexes increased insert time by about 54%, update time by about 306%, and database size by about 19.6%. These timings are local SQLite measurements and are sensitive to environment and data distribution; they are not D1 write-latency or billing forecasts. They nevertheless show a material write/storage trade-off that must be justified by live read savings before adoption.

### Revised decision

The corrected, parameter-compatible branch split has measurable read-work reductions in these synthetic larger fixtures, but is slower for dense small queues and adds material write/storage overhead. The held branch remains unbounded by eligible-row count because the compatible index is state-only. No runtime source or migration change is justified yet. Before any source patch, test representative job-state distributions and write rates, confirm D1's exact SQLite planner behavior, and compare the full heartbeat's read/write balance. Do not deploy `INDEXED BY` code before the required indexes are present; no live migration or deployment is authorised or performed.

No Cloudflare/D1/KV, Worker/Workflow, production or Moltbook activity occurred.


## Scope clarification

This branch-split benchmark is specifically for `listOpenJobs` (the research-cycle/fallback selector). It is **not** a benchmark of the primary heartbeat `listDueJobs` query. Do not apply its VM-step results to `listDueJobs`; that query has a different held-recovery predicate with bound reason parameters and requires its own exact-query evidence. The branch-split candidate described here remains unadopted because of its local index write-cost trade-off.


## Partial-index predicate clarification

The held partial index in this benchmark was defined against the **three literal reason values and four literal kinds in the `listOpenJobs` WHERE clause**. The separate 17-value `RECOVERABLE_HELD_JOB_REASONS` list remains bound only in the global `ORDER BY CASE` classification. The benchmark's forced plan succeeded with that exact source shape. A different partial-index predicate based on the 17 bound ordering values is not implied by the WHERE clause and must not be treated as equivalent. The query still has to be rechecked against the exact branch head before any future source/migration use.
