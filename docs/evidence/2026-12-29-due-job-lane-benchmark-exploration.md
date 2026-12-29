# Due-job recovery-aware bounded selection benchmark exploration

**Recorded:** 2026-12-29T22:52:00Z UTC  
**Branch:** fix/rusty-d1-daily-pacing-20261229  
**Scope:** Offline SQLite 3.46.1 exploration only. No source/runtime patch or migration adopted.

## Question

Can the due-job selector preserve fresh-before-recovery ordering before applying its result limit without paying the full temporary-sort cost of adding recovery classification to SQL ORDER BY?

## Compared approaches

- **Baseline:** current priority / scheduled-time / record-ID SQL ordering with LIMIT, followed by the existing in-memory fresh-before-recovery sort. It retains the current index plan but can starve fresh work when the recovery prefix is longer than the limit.
- **A — recovery-aware SQL ordering:** put the exact JS recovery classification before schedule time in SQL ORDER BY, then LIMIT. It fixes the prefix ordering in one query but requires a temporary sort in these fixtures.
- **C — adaptive two-lane selection:** query fresh work first using the current indexed priority/time order and a finite LIMIT. If that returns the full requested limit, return it without a recovery query. Otherwise query only the remaining number of recovery rows, then merge and sort both bounded result sets with the existing comparator. Recovery classification is unchanged: any saved action intent, the retrying-readback-only reason, or any RECOVERABLE_HELD_JOB_REASONS value.

## Fixture and method

- Used SQLite 3.46.1, the existing composite due index from migration 0007, and the full current listDueJobs eligibility WHERE predicate copied from the candidate source.
- Each fixture included 15,000 historical completed jobs, plus due held readback-recovery jobs and fresh queued ordinary-comment jobs.
- Requested result limit: 500.
- Populations: sparse fresh (50 fresh / 4,000 recoveries), dense fresh (2,000 / 500), and recovery-heavy (100 / 8,000).
- Compared final candidate A and adaptive C selected IDs in order; all three fixture outputs matched.
- Counted SQLite virtual-machine work with a progress handler at 1,000-op intervals. These are approximate local VM-step proxies, not D1 rows_read, D1 CPU, latency or billing measurements.

## Results

| Fixture | Baseline VM proxy | A VM proxy | C VM proxy | C query count | A temporary sort | C temporary sort |
|---|---:|---:|---:|---:|---|---|
| Sparse fresh: 50 / 4,000 | 30,000 | 842,000 | 697,000 | 2 | Yes | No |
| Dense fresh: 2,000 / 500 | 30,000 | 666,000 | 60,000 | 1 | Yes | No |
| Recovery-heavy: 100 / 8,000 | 30,000 | 1,218,000 | 888,000 | 2 | Yes | No |

Baseline's lower work is not an equivalent result: its limit is filled by older recoveries and it omits fresh work. Candidate A and C returned the same ordered IDs in these fixtures. Candidate C's fresh-first lane used the existing due index without a temporary ORDER BY B-tree; its recovery lane did likewise.

## Interpretation and limits

- Adaptive C is the stronger candidate for further testing: it avoids the recovery query when fresh work fills the requested limit, and in these fixtures its VM proxy was below candidate A.
- In sparse and recovery-heavy cases it still performs two scans/queries and uses materially more local VM work than the incorrect baseline. It is not yet proven safe or economical for D1.
- The fixture population did not include saved action-intent, submission, outcome or completed uncertain-thread rows, despite retaining the corresponding eligibility SQL branches. It therefore does not validate all mixed-state recovery branches or exact identity/freshness behaviour.
- The source regression for recovery-prefix starvation must first pass with a corrected timestamp fixture. Then expand the differential population to include all recovery branches, randomized identities, NULL/tied schedules, freshness and ineligible lookalikes. Compare exact ordered payloads and has_action_intent values, plus per-lane plans and work.
- Do not adopt candidate C or A, add an index, or claim D1 savings from this exploratory result. Preserve all GET-only recovery predicates and public-action safeguards.

No Cloudflare/D1/KV, Worker/Workflow, production or public Moltbook operation occurred.
