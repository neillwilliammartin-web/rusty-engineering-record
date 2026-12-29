# Offline adversarial benchmark: open-job selector sparse eligibility

**Recorded:** 2026-12-29T22:15:00Z UTC  
**Source head audited:** `8ba1f9d47538c6837b5cbdf55c6832208bfab573`  
**Method:** Local SQLite 3.46.1, in-memory synthetic records, exact current `listOpenJobs(500)` SQL and current `RECOVERABLE_HELD_JOB_REASONS` ordering parameters. No production records or Cloudflare services.

## Question

Does the current `LIMIT 500` bound the number of job records examined when most indexed jobs are not eligible for open-work recovery?

## Fixture

Two deterministic fixtures used the exact `rusty_runtime_records` table shape from migration 0003 and the exact `idx_rusty_runtime_jobs_priority_due` definition from migration 0007:

- **Sparse-eligibility fixture:** 100,000 job records, all at the same priority and in ascending scheduled-time order. The first 99,500 were completed ordinary-comment jobs with no saved action intent; the final 500 were queued ordinary-comment jobs.
- **Dense baseline:** 500 queued ordinary-comment jobs and no other job records.
- Both returned the same 500 queued jobs in the same order.
- The SQL used the source's exact held-recovery predicates and all 17 current recoverable-reason ordering values. No held or uncertain public action was manufactured.

## Results

| Fixture | Rows returned | SQLite VM instructions |
|---|---:|---:|
| 100,000 jobs, 500 eligible at the end | 500 | 1,314,629 |
| 500 jobs, all eligible | 500 | 21,129 |

The sparse fixture required approximately **62.2×** as many SQLite VM instructions. This is local synthetic evidence only; it is not a D1 `rows_read` measurement or a production cost forecast.

The query plan used `idx_rusty_runtime_jobs_priority_due` with `record_type=?`, then evaluated eligibility and correlated saved-intent/outcome checks. It also reported a temporary B-tree for the final three ordering terms. The existing index supplies the leading priority/due ordering but contains all job states, including completed ordinary jobs that cannot be returned.

## Index experiment and decision

A local partial-index experiment restricted index membership to queued/deferred jobs and the held/completed states and kinds that can enter the selector. SQLite did not choose that index for the unchanged OR query. Forcing it with `INDEXED BY` failed with `no query solution`. No migration or source change was made.

**Decision:** Do not add the partial index or alter the selector based on this experiment. The query's result limit is not a scan ceiling when eligible jobs are sparse. A branch-split query or persisted, indexable eligibility signal may help, but either must be tested against the full saved-intent/readback semantics, stable global ordering and adversarial distributions before any source or schema change.

This is a second demonstrated scan-bound gap alongside discussion-candidate selection's 72-hour range. It strengthens the case for a separate eligibility-projection design, but does not justify a rushed migration in Phase 1.

## Safety and limitations

Offline SQLite only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operation. No public actions, migrations, schema changes or runtime code changes. VM instructions are an SQLite work proxy, not provider rows-read. The fixture deliberately stresses sparse eligibility and is not claimed to represent the live job-state distribution.
