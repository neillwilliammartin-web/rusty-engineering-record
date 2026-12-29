# Exact primary due-job selector review

**Recorded:** 2026-12-29T22:39:54.372Z UTC  
**Source:** `src/persistence/d1-heartbeat-repository.js:listDueJobs` (candidate branch `fix/rusty-d1-daily-pacing-20261229`)  
**Purpose:** establish the exact selector's safety and performance requirements before considering any index or query rewrite.

## Exact selector shape

The production repository query selects `job.payload_json` and a correlated `has_action_intent` flag from `rusty_runtime_records AS job`, restricted to `record_type='job'`.

Eligibility is an OR across:

1. queued or deferred jobs;
2. running jobs with a prepared/started/receipt-saved action submission;
3. running public post/comment/notification jobs with a saved action intent but no submission marker, so interrupted preparation can resume as GET-only reconciliation;
4. held jobs with the configured public-readback recovery reasons;
5. stale-action held public jobs only when the matching saved intent, submission and uncertain accepted/timeout/unknown transport outcome agree on identity, kind and idempotency key;
6. completed thread-participation jobs with a saved uncertain public-action outcome, for GET-only recovery.

The query also applies due-time checks, notification 72-hour expiry, 24-hour discussion freshness and six-hour follow freshness. Exact stale accepted/uncertain action recovery is exempted from freshness expiry only for observational readback. Scheduled-post London-day carry-over remains the heartbeat engine's responsibility.

SQL ordering is priority, coalesced scheduled/created time, then record ID, using the existing composite due index. The returned bounded rows are then reordered in memory so fresh work precedes recovery within each priority band. The `has_action_intent` flag and recovery reasons are part of this second ordering stage.

## Existing regression coverage inspected

The D1-compatible repository test file already covers:
- the existing composite index and no temporary SQL ORDER BY B-tree, but its 2,500-row performance fixture is queued-only;
- fresh work before same-priority saved-intent recovery;
- held public-readback recovery inclusion and unrelated/exhausted hold exclusion;
- exact stale accepted/uncertain public-action identity and GET-only recovery after expiry;
- completed thread uncertain-outcome recovery;
- intent-conflict holds;
- London-day post carry-over and notification/discussion/follow freshness expiry;
- interrupted running jobs with started/receipt-saved submissions and saved intent without submission marker.

These are useful correctness regressions. They do not constitute a representative full-selector scan-cost benchmark.

## Performance evidence still missing

The earlier 10,000-row projection with 9,500 completed and 500 queued jobs measured only the queued/deferred core. It omitted the OR recovery branches, correlated action-intent/submission/outcome predicates, freshness filters and second-stage in-memory recovery ordering. Its VM-step figures must not be used as exact production-selector savings.

The next offline experiment must execute the exact parameterized production SQL and compare baseline and candidate access paths across mixed populations, including:
- dense and sparse queued/deferred jobs;
- running jobs with submission markers and interrupted intent-only jobs;
- held jobs with eligible and ineligible recovery reasons;
- stale-action held jobs with valid, mismatched, missing and resolved intent/submission/outcome evidence;
- completed thread jobs with uncertain and resolved outcomes;
- equal priority/time ties and NULL scheduled times;
- notification, discussion and follow freshness boundaries.

For every fixture, compare the complete selected payload IDs and final in-memory order, not just row counts. Record EXPLAIN plans and approximate local SQLite VM work. Measure index storage and insert/update maintenance costs. Use the exact bound parameter shape; do not force an index whose partial predicate is incompatible with bound parameters.

## Decision

**No source or migration change is justified by the current evidence.** Preserve the existing selector and its safety predicates until a full-query differential benchmark demonstrates a reliable scan reduction without result/order changes or material unacceptable write cost.

Local source/test inspection only. No Cloudflare, D1, KV, Worker, Workflow, production or Moltbook operation.
