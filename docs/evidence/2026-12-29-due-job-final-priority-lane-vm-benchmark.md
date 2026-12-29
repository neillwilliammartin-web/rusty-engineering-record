# Final priority-aware due-job lanes: offline VM-work benchmark

**Recorded:** 2026-12-29T23:00:10Z UTC  
**Source implementation:** `d87fab052250348a6452cac398b9fbc02861aa33`  
**Method:** Local Python SQLite 3.46.1 only. Exact current `listDueJobs` eligibility SQL, recovery classification, parameter order, and the migration 0007 due index were copied from source. This is a local VM-instruction proxy, not Cloudflare D1 rows_read, billing, latency or CPU evidence.

## Implementations compared

- **Baseline:** original one-query priority/time/ID SQL LIMIT followed by JavaScript fresh-before-recovery sorting. This is correctness-invalid when older same-priority recoveries fill the SQL limit before fresh jobs are returned.
- **A — SQL recovery-aware order:** one query with priority, then the recovery classification, then schedule time and ID, followed by LIMIT. This uses a temporary sort in the tested fixtures.
- **Final candidate:** fresh lane first, bounded by the requested limit. If fresh rows are fewer than the limit, read only the remaining recovery capacity. If fresh rows fill the limit, read only recovery rows with priority strictly higher than the last fresh row's priority. Merge with the existing priority / fresh-before-recovery / schedule-time / stable-ID comparator and cap at the requested limit.

## Fixture

Each run used:
- 100,000 historical completed ordinary-comment jobs (ineligible for due work);
- the stated fresh queued jobs and held public-readback recovery jobs;
- due timestamps and the existing `idx_rusty_runtime_jobs_priority_due` composite index;
- result limit 500.

The full current eligibility SQL and recovery predicates were retained, including running/submission, saved-intent, stale held identity/outcome, completed uncertain thread-participation, notification expiry, discussion freshness and follow freshness branches. The VM fixtures populated the queued, held-readback and historical-completed populations; saved-intent/submission/outcome branches were present in the SQL but not populated in these VM populations. Those mixed states are covered separately by the 360-row repository test.

A Python SQLite progress handler counted approximate VM instructions in intervals of 1,000. Results are therefore rounded to the nearest 1,000. Wall-clock timings were deliberately not used for decisions because they are environment-sensitive.

## Results

| Fresh population | Recovery population | Priorities (fresh / recovery) | Baseline VM proxy | A VM proxy | Final candidate VM proxy | Final queries | Final equals A? |
|---:|---:|---|---:|---:|---:|---:|---|
| 500 | 0 | 2 / — | 22,000 | 3,139,000 | 35,000 | 2 | Yes |
| 0 | 4,000 | — / 2 | 30,000 | 3,473,000 | 3,437,000 | 2 | Yes |
| 500 | 4,000 | 2 / 2 | 30,000 | 3,512,000 | 331,000 | 2 | Yes |
| 50 | 4,000 | 2 / 2 | 30,000 | 3,477,000 | 3,436,000 | 2 | Yes |
| 2,000 | 500 | 1 / 1 | 30,000 | 3,301,000 | 72,000 | 1 | Yes |
| 2,000 | 500 | 2 / 1 | 30,000 | 48,000 | 113,000 | 2 | Yes |

In every fixture, the final candidate returned the same ordered IDs as SQL strategy A. The baseline returned an incorrect result where same-priority older recoveries filled the limit ahead of fresh work; it happened to match when priority-1 recovery correctly outranked priority-2 fresh work.

Both final candidate lane plans used `idx_rusty_runtime_jobs_priority_due` and showed no temporary ORDER BY B-tree. Strategy A used a temporary sort in every fixture.

## Interpretation

- The final conditional lanes avoid the broad temporary sort and are substantially cheaper in the fresh-heavy same-priority fixtures.
- When there are no fresh rows or very few fresh rows behind a large recovery backlog, the fresh-first query must walk much of the job index before it can fill the fresh lane. Its VM work is close to strategy A in those recovery-heavy fixtures.
- When higher-priority recovery exists ahead of a full lower-priority fresh lane (2,000 priority-2 fresh / 500 priority-1 recovery), the final candidate does two bounded lane queries and uses about 2.35 times the VM proxy of strategy A in this fixture (113k vs 48k). This is a real trade-off, not a universal win.
- When same-priority fresh work fills the limit, the final candidate avoids the recovery query for same-priority recoveries; it only checks strictly higher priorities. When the last fresh priority is 1, it does not need the second query at all.
- The very low baseline figures are not comparable savings because the baseline omits fresh work in the starvation fixtures.

## Decision

Keep the final candidate for now because it fixes the proven starvation defect, preserves primary priority ordering, uses the existing due index without a temporary sort, and is much cheaper in fresh-heavy same-priority fixtures. Record the higher-priority-recovery trade-off as a known performance risk. Do not claim D1 rows_read savings or a production CPU improvement from these VM proxies. After deployment is separately authorised, use the existing per-statement metadata and account-wide reconciliation source to compare actual rows_read/rows_written; do not use live Cloudflare calls for this engineering benchmark.

No Cloudflare/D1/KV, Worker/Workflow, production or public Moltbook operation occurred.
