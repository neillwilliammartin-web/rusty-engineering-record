# Open-job recovery query — latest-intent cost audit (pre-change)

**Recorded:** 2026-12-31T02:50:00Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed head:** `1da7be9279cbd5d589d2925a56bc8131820899f6`

## Source and prior evidence read

- `src/persistence/d1-heartbeat-repository.js`: `HEARTBEAT_OPEN_JOBS_READ_SQL` and `savePublicActionIntent()`.
- `src/persistence/d1-query-cost-policy.js`: `heartbeat-open-jobs-read` is declared at 30,006 rows read, based on a 5,001-job candidate window plus a small number of per-job intent/outcome lookups.
- `migrations/0003_persistent_heartbeat_runtime.sql`: `idx_rusty_runtime_parent(record_type,parent_id,attempt_number)`.
- `migrations/0007_daily_read_efficiency.sql`: `idx_rusty_runtime_jobs_priority_due` bounds the outer candidate window.
- `migrations/0008_remaining_heartbeat_read_paths.sql`: `idx_rusty_runtime_action_parent_created(parent_id,created_at,record_id)`.
- `docs/evidence/2026-12-30-stale-action-intent-latest-per-owner-cost-bound.md`: valid retry history is capped at 1,000 attempts; a new attempt is admitted only after every earlier attempt is confirmed not-visible and retryable, so only the latest attempt can remain unresolved.
- `docs/evidence/2026-12-30-open-job-candidate-read-admission-postchange.md` and `docs/evidence/2026-12-30-open-job-admission-audit-correction.md`: fixed SQL admission and 5,001 candidate window, including the corrected 17 recovery-reason bindings.

## Finding

The open-job query bounds the outer job candidate set at 5,001 and uses the expected job priority/due index. Its held-job EXISTS paths use parent-indexed intent lookups and can stop as soon as a qualifying intent is found.

However, the completed thread-participation branch joins every intent for a job to its outcome and searches for any uncertain outcome. The held-job predicate also examines each intent/outcome pair until it finds a qualifying row. For a valid owner with up to 1,000 historical attempts and no qualifying outcome, these correlated paths can examine the full attempt history.

The query plan confirms indexed parent lookups, but the index seek does not itself cap how many matching attempts are visited. A 5,001-row outer LIMIT therefore does not prove the 30,006-row total bound. In the worst valid history shape, the repeated inner scans can be much larger than the declared allowance.

## Planned repair

- Materialize one latest intent ID per candidate job using the existing parent/attempt index and descending attempt number.
- Join at most that one intent to its outcome by the runtime-record primary key.
- Reuse that latest intent for held recovery, completed thread-participation recovery and the priority CASE.
- Enforce strictly increasing, unique attempt numbers per owner in `savePublicActionIntent()`, while retaining the existing 1,000-row overflow sentinel and the rule that prior attempts must be confirmed not-visible and retryable.
- Add exact offline EXPLAIN-plan coverage proving one indexed latest-intent seek per candidate and no all-history intent scan. Retain the 5,001 outer candidate sentinel and current public-action safety semantics.

## Safety

Candidate-only source/test work. No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was performed.
