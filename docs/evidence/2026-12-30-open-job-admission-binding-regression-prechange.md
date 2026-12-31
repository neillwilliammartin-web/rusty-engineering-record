# Open-job candidate admission regression — corrective pre-change audit

**Recorded:** 2026-12-30T19:20:33.276Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Failing candidate head:** `3106d67bd48db98f48f0aa7b164c5c3e6dc813fc`

## Finding

The offline CPU-profile workflow failed because heartbeat runtime tests reject `heartbeat-open-jobs-read` bindings before provider prepare. The new catalogue validator expects six values and compares five reason entries, but `RECOVERABLE_HELD_JOB_REASONS` contains 17 entries. The repository passes all 17 reasons plus the limit. The new SQL also has only five reason placeholders, so merely relaxing the validator would expose a SQL binding-count mismatch.

Review against the PR base showed the original `listOpenJobs()` query uses all 17 recovery reasons in its ordering clause, while retaining the three explicit held-job reason filters and completed uncertain thread-participation recovery. The candidate rewrite must preserve those predicates and ordering.

## Planned correction

- Restore the original query semantics in a fixed SQL template.
- Keep the 5,001-row indexed candidate CTE and the existing candidate-set sentinel, so the query is bounded and rejects an overflow rather than silently ignoring eligible work.
- Generate exactly 17 placeholders for the recovery-reason ordering clause.
- Validate exactly 18 bindings: the 17 fixed reason values in order plus a safe result limit from 1 through 2,000.
- Add regression coverage for the actual 17-value binding shape and invalid limit/reason rejection before provider prepare.
- Re-run targeted repository and runtime tests, then rerun all required checks against the exact new PR head.

No live Cloudflare API call, production D1 query/migration, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action is authorised or performed by this correction.
