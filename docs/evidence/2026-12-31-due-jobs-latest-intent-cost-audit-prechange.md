# Due-job recovery query — latest-intent cost audit (pre-change)

**Recorded:** 2026-12-31T02:55:21.912Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed source head:** `0de8397717d7df623f23a3405750d1918e68cff4`

## Source and evidence read

- `src/persistence/d1-heartbeat-repository.js`: `createHeartbeatDueJobQuerySqls()`, its shared eligibility predicate, recovery predicate and `listDueJobs()`.
- `src/persistence/d1-query-cost-policy.js`: all three due-job query variants declare 30,006 rows read, based on a 5,001-job candidate window plus bounded per-owner intent/outcome lookups.
- `migrations/0003_persistent_heartbeat_runtime.sql`: `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)` and runtime-record primary key.
- `migrations/0007_daily_read_efficiency.sql`: `idx_rusty_runtime_jobs_priority_due` bounds the outer candidate window.
- `docs/evidence/2026-12-31-open-jobs-latest-intent-cost-audit-postchange.md`: the equivalent `listOpenJobs()` all-history recovery problem is repaired by a materialized latest-intent CTE, with a 1,000-attempt regression and exact offline plan assertions.
- `tests/persistence/d1-heartbeat-repository.test.js`: due-job semantics and outer candidate-index plan are covered, but the due-job plan test does not yet assert latest-intent/outcome lookup shape or absence of all-history intent scans.

## Finding

The due-job SQL has a shared 5,001-row candidate window and uses the expected job priority/due index. Several `EXISTS` checks only need to know whether an intent or submission exists and can stop at the first indexed match.

Two recovery branches are different:

1. Held `public-action-intent-conflict` jobs search action intents and their outcomes for any missing or uncertain outcome.
2. Completed `thread-participation` jobs join all matching intents to outcomes and search for an uncertain outcome.

The repository permits up to 1,000 strictly increasing attempts per job. A retry is admitted only after the preceding attempt is confirmed not-visible and retryable, so only the latest attempt can remain unresolved. The current due-job branches do not use that invariant to select one row: they can walk the owner's full indexed history and perform repeated primary-key outcome lookups before returning the bounded outer result.

The 5,001-row candidate window and parent index do not by themselves prove the declared 30,006-row ceiling when an owner can have 1,000 attempts. This is an evidence/cost defect in the candidate SQL, not a confirmed production incident.

## Planned repair

- Materialize one latest intent ID per candidate job using `idx_rusty_runtime_parent` in descending attempt order, with `LIMIT 1`.
- Join only that intent to its outcome by the runtime-record primary key.
- Reuse the latest-intent result for held intent-conflict recovery, completed thread-participation recovery, `has_action_intent`, and the recovery-lane predicate where semantics are equivalent.
- Preserve the stale-action branch's exact job-ID intent/submission/outcome identity checks; do not broaden it to arbitrary historical intents.
- Preserve the running-job submission-marker checks, notification and discussion freshness windows, all reason allow-lists, parameter order, priority displacement, fresh-before-recovery ordering and the 5,001 overflow sentinel.
- Add a 1,000-attempt fixture and exact offline query-plan assertions for the shared eligibility SQL and each executed lane variant. Confirm one indexed latest-intent lookup per candidate, primary-key outcome lookup, and no all-history intent/outcome scan.
- Keep the 30,006 declaration unless the full plan and maximum join fan-out justify a safe tighter bound.

## Safety

This is a source-only candidate review. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
