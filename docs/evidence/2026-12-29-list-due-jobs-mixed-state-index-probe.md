# Primary due-job mixed-state index probe

**Recorded:** 2026-12-29T22:40:58.404Z UTC  
**Scope:** offline SQLite 3.46.1 reproduction based on the current `listDueJobs` selector and migration 0007 index definition. This is an exploratory local probe, not D1 production evidence.

## Fixture

A local in-memory `rusty_runtime_records` schema was created with the current composite due index and parent-record index. The fixture contained:
- 12,000 older completed ordinary-comment jobs (historical, ineligible);
- 450 due queued/deferred jobs;
- 250 due running public jobs, split between saved submission markers and saved intent-only recovery;
- 500 held jobs, mixing configured readback recovery reasons with unrelated ineligible holds;
- 100 completed thread-participation jobs with uncertain outcomes;
- associated intent, submission and outcome rows for the recovery cases.

The selector applied the due-time and freshness filters and returned the bounded 100-row result. The current composite due index was used, and the query plan showed indexed parent lookups for intent/submission/outcome evidence. No temporary B-tree was reported for the SQL ordering.

## Candidate index probe

A candidate partial index on `(priority, COALESCE(scheduled_at,created_at), record_id)` for job rows in queued/deferred/running/held/completed states was added locally.

- Baseline approximate VM instructions: 4,800.
- Candidate-index approximate VM instructions: 4,900.
- The query planner continued to use the existing `idx_rusty_runtime_jobs_priority_due`; it did not use the candidate partial index.
- Both runs returned the same 100 rows in the same SQL order.

These are local VM-instruction estimates, not D1 `rows_read`, CPU or latency measurements. The fixture is one deterministic population and does not prove a general cost bound.

## Decision

**Do not add the candidate index or change source.** It was not selected by SQLite and did not reduce measured work. This confirms that merely adding a state-filtered index is not a useful optimisation for the current OR-heavy selector.

The next valid experiment is to capture the repository-issued SQL and bound parameters directly from the existing D1-compatible test harness, then run the exact captured query against a larger randomized mixed-state fixture. Any branch split must be differential-tested against the unmodified repository method, including the final in-memory fresh-before-recovery ordering, and must measure index write/storage costs.

## Safety

Local SQLite only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operation. No source or migration change.
