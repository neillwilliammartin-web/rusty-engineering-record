# Exploratory primary due-job index scan test

**Recorded:** 2026-12-29T22:33:30Z UTC  
**Source context:** `src/persistence/d1-heartbeat-repository.js:listDueJobs`; existing index `idx_rusty_runtime_jobs_priority_due`.  
**Method:** Local SQLite 3.46.1, synthetic runtime records. This is a simplified access-path projection, not a full execution of the production due-job SQL.

## Question

Does the existing priority/due-time index have to walk past many ineligible historical jobs before it can return a small due queue?

## Fixture and query scope

The fixture contained 10,000 `record_type='job'` rows:
- 9,500 completed jobs with older scheduled times;
- 500 queued jobs with later but still due scheduled times;
- all rows used the same priority, so scheduled time determined traversal order.

The measured query retained the primary selector's core shape:
- `record_type='job'`;
- `state IN ('queued','deferred')`;
- due-time predicates on `scheduled_at` and `next_attempt_at`;
- `ORDER BY priority, COALESCE(scheduled_at,created_at), record_id`;
- `LIMIT 100`.

It did not reproduce the full production OR branches for running/held/completed recovery, correlated action-intent/submission/outcome checks, notification expiry, or comment/follow freshness filters. The result is therefore a scan-risk signal only, not exact `listDueJobs` cost or result-equivalence evidence.

## Results

Progress-handler VM instruction estimates were rounded to 100 instructions.

| Access path | Approx. VM instructions | Rows returned | Query plan |
|---|---:|---:|---|
| Existing `idx_rusty_runtime_jobs_priority_due` | ~58,400 | 100 | Search by `record_type=?` |
| Forced queued/deferred partial index | ~1,100 | 100 | Scan partial index in required order |

The exploratory partial index was:

`(priority, COALESCE(scheduled_at,created_at), record_id) WHERE record_type='job' AND state IN ('queued','deferred')`

SQLite did not select it automatically for the simplified query; the lower-work result required `INDEXED BY`. Both paths returned the same 100 queued jobs in the same order.

## Decision

**Do not add this partial index or alter `listDueJobs` from this projection alone.** The full production selector deliberately includes several recovery states and correlated evidence checks. A queued/deferred-only index cannot serve that complete OR predicate by itself, and forcing it against the full query would be invalid unless the query were safely split into mutually exclusive state branches with differential result tests.

A next experiment should benchmark the exact captured production SQL with representative mixes of queued, deferred, running, held and completed records, including saved intents, submissions and uncertain outcomes. Any branch split must preserve the global priority/time order and return the same jobs for adversarial distributions. Index write/storage costs must be measured alongside read work.

## Safety

Local synthetic SQLite only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operation. No runtime source or migration change.
