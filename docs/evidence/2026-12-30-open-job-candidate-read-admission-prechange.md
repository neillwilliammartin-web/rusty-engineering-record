# Open-job candidate selection — pre-change D1 admission audit

**Recorded:** 2026-12-30T19:16:13.857Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

`listOpenJobs(limit)` still sends its main candidate-selection query through the generic `all(sql,...values)` helper. The query shape is fixed: it uses the existing indexed 5,001-row candidate window, selects queued/deferred jobs plus narrowly recoverable held/completed public-action jobs, orders fresh work before recovery within priority, and applies a caller limit capped at 2,000. Five recovery-reason bindings and the result limit are the only variable inputs.

This is a high-frequency repository read and bypasses catalogue admission even though its SQL structure and bounds are known.

## Planned correction

- Move the exact query into one fixed SQL constant, retaining the existing 5,001-row indexed candidate window and all predicates/order clauses.
- Add catalogue ID `heartbeat-open-jobs-read`.
- Validate the exact five known recovery-reason bindings and a safe integer result limit from 1 through 2,000.
- Route the method through `allAdmitted()`.
- Add provider-boundary tests for invalid reason/limit bindings and a valid query that prepares once.
- Preserve the separate `assertBoundedJobCandidateSet()` sentinel and existing repository ordering/recovery tests.

This closes one query path only. Other generic D1 reads/writes and ordinary metered `prepare(sql)` remain release blockers for universal admission.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
