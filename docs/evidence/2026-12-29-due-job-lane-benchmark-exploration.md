# Due-job recovery-aware bounded selection benchmark exploration

**Recorded:** 2026-12-29T22:52:00Z UTC; correction 22:55:00Z UTC  
**Branch:** fix/rusty-d1-daily-pacing-20261229  
**Scope:** Offline SQLite 3.46.1 exploration only. No source/runtime patch or migration adopted.

## Question

Can the due-job selector preserve fresh-before-recovery ordering before applying its result limit without paying the full temporary-sort cost of adding recovery classification to SQL ORDER BY?

## Compared approaches

- **Baseline:** current priority / scheduled-time / record-ID SQL ordering with LIMIT, followed by the existing in-memory fresh-before-recovery sort. It retains the current index plan but can starve fresh work when the recovery prefix is longer than the limit.
- **A — recovery-aware SQL ordering:** put the exact JS recovery classification before schedule time in SQL ORDER BY, then LIMIT. It fixes the prefix ordering in one query but requires a temporary sort in these fixtures.
- **B — two bounded lanes:** execute the exact same eligibility selector twice. The fresh lane excludes rows with saved action intents and all recovery reasons; the recovery lane selects those rows. Each lane returns at most the requested limit using the existing priority/time/ID index order. Merge both bounded sets and apply the existing comparator in memory. This is always two queries in the current candidate design.

## Fixture and method

- Used SQLite 3.46.1, the existing composite due index from migration 0007, and the full current listDueJobs eligibility WHERE predicate copied from the candidate source.
- Each fixture included 15,000 historical completed jobs, plus due held readback-recovery jobs and fresh queued ordinary-comment jobs.
- Requested result limit: 500.
- Populations: sparse fresh (50 fresh / 4,000 recoveries), dense fresh (2,000 / 500), and recovery-heavy (100 / 8,000).
- Compared final candidate A and B selected IDs in order; all three fixture outputs matched.
- Counted SQLite virtual-machine work with a progress handler at 1,000-op intervals. These are approximate local VM-step proxies, not D1 rows_read, D1 CPU, latency or billing measurements.

## Results

| Fixture | Baseline VM proxy | A VM proxy | B VM proxy | B query count | A temporary sort | B temporary sort |
|---|---:|---:|---:|---:|---|---|
| Sparse fresh: 50 / 4,000 | 30,000 | 842,000 | 701,000 | 2 | Yes | No |
| Dense fresh: 2,000 / 500 | 30,000 | 666,000 | 101,000 | 2 | Yes | No |
| Recovery-heavy: 100 / 8,000 | 30,000 | 1,218,000 | 897,000 | 2 | Yes | No |

Baseline's lower work is not an equivalent result: its limit is filled by older recoveries and it omits fresh work. Candidate A and B returned the same ordered IDs in these fixtures. Both B lane queries used the existing due index without a temporary ORDER BY B-tree in these fixtures.

## Interpretation and limits

- B is the stronger candidate for further testing: it preserves the priority-first comparator across both lanes, avoids temporary ORDER BY trees in these fixtures, and its VM proxy was below candidate A in all three populations.
- B still performs two full eligibility selections and uses materially more local VM work than the incorrect baseline. It is not yet proven safe or economical for D1.
- The fixture population did not include saved action-intent, submission, outcome or completed uncertain-thread rows, despite retaining the corresponding eligibility SQL branches. It therefore does not validate all mixed-state recovery branches or exact identity/freshness behaviour.
- Do not adopt candidate B or A, add an index, or claim D1 savings from this exploratory result. Expand the differential population to include all recovery branches, randomized identities, NULL/tied schedules, freshness and ineligible lookalikes. Compare exact ordered payloads and has_action_intent values, plus per-lane plans and work.

## Rejected adaptive early-exit variant — 22:55 UTC

A proposed optimisation to skip the recovery query whenever the fresh lane returns the full limit is **not correct**. Priority is compared before fresh/recovery classification. Counterexample: if the fresh lane returns four priority-2 jobs but a priority-1 recovery exists, the early-exit variant returns four priority-2 fresh jobs and omits the higher-priority recovery. The correct merged output starts with the priority-1 recovery.

Therefore the only two-lane candidate retained for further work queries both lanes (each bounded by limit) before merging. The earlier exploratory adaptive-only figures of 697k / 60k / 888k are withdrawn from consideration as correctness-invalid.

No Cloudflare/D1/KV, Worker/Workflow, production or public Moltbook operation occurred.


## Final priority-aware implementation refinement — 22:58 UTC

The final source implementation is slightly more selective than the always-two-query B benchmark variant above. It always reads the bounded fresh lane first. If fewer than `limit` fresh rows exist, it reads only the remaining recovery capacity. If the fresh lane fills the limit, it reads a bounded recovery lane restricted to `priority < lastFreshPriority`; this is necessary because priority precedes fresh/recovery status. It skips the recovery query only when the last fresh priority is 1, where no recovery can outrank the full fresh result. Same-priority recovery cannot displace fresh work, and lower-priority recovery cannot outrank it. A dedicated regression proves priority-1 recovery still precedes priority-2 fresh work.

The VM figures above describe the conservative two-query variant on same-priority synthetic populations. They are directional upper-bound exploration, not a direct measurement of the final priority-filtered branch, and remain SQLite VM proxies rather than D1 rows_read. The full mixed-state repository test now separately covers action intents, running submission markers, held readback recovery and completed uncertain thread outcomes, with exact ordered output and both lane query plans. Do not conflate that correctness coverage with the narrower performance fixture.


## Final priority-aware lane implementation — 2026-12-29T22:58:10Z UTC

The source candidate now uses a **priority-aware conditional second lane**, not the unconditional two-query B variant described in the original exploration:

1. Query the fresh lane first, bounded by the requested result limit.
2. If fewer than the limit are returned, query only the remaining capacity from the recovery lane.
3. If the fresh lane fills the limit, query the recovery lane only for priorities strictly higher than the last fresh row's priority. Same-priority fresh work remains ahead of recovery, but a higher-priority recovery must still win.
4. Merge using the existing priority / fresh-before-recovery / schedule-time / stable-ID comparator, then cap to the requested limit.

This corrects the invalid early-exit variant while avoiding an unnecessary recovery query when the fresh lane fills at priority 1 (where no higher priority can exist). The exact existing eligibility predicate and GET-only identity/submission/outcome safeguards remain unchanged.

The strengthened SQLite test uses 2,500 historical completed jobs plus 360 eligible mixed-state jobs (queued, deferred, held readback, running saved-intent, running submission, completed uncertain thread participation). It asserts the complete expected ordered payload IDs, verifies that both lanes are selected for the mixed fixture, and checks each lane's query plan uses `idx_rusty_runtime_jobs_priority_due` without a temporary ORDER BY B-tree. The separate limit-1 higher-priority regression proves the conditional recovery query runs when a higher-priority recovery could displace lower-priority fresh work.

Exact source commit `d87fab052250348a6452cac398b9fbc02861aa33` passed Source CI with 2,609 tests / 0 failures and all four companion workflows. The test proves ordering and index-plan shape, **not VM-step totals, D1 rows_read savings, or live CPU savings**. The earlier unconditional-B VM-step figures above are directional exploration only and must not be applied to this final conditional implementation. A separate exact-SQL dense/sparse/recovery-heavy VM benchmark remains outstanding.

No Cloudflare/D1/KV, Worker/Workflow, production or public Moltbook operation occurred.


## Final implementation VM benchmark supersedes the earlier open question — 2026-12-29T23:00:10Z UTC

The separate final-implementation benchmark is now recorded in `docs/evidence/2026-12-29-due-job-final-priority-lane-vm-benchmark.md`. It copied the exact final eligibility/recovery SQL and used 100,000 historical completed rows with six dense/sparse/recovery/priority distributions. The final conditional lanes matched the one-query SQL recovery-aware strategy's ordered IDs in every fixture and used the due index without a temporary ORDER BY B-tree. VM proxies ranged from 35k to 3.436m; strategy A ranged from 48k to 3.512m. The final lanes were much cheaper for fresh-heavy same-priority cases, close to A for recovery-heavy cases, but 2.35× A for one priority-skew case with 2,000 priority-2 fresh and 500 priority-1 recovery rows. These are local SQLite VM instructions, not D1 rows_read or CPU.

A further four-stage priority-probe alternative was also explored privately and rejected: it matched the same output but added extra scans/queries and was worse than the final candidate in sparse and high-priority-recovery fixtures. No additional source change is justified by this exploration. Keep the final implementation, retain the priority-skew trade-off as a known risk, and do not claim universal query-cost savings.
