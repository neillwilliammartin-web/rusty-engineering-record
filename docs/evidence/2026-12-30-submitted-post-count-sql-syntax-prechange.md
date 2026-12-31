# Submitted-post count SQL syntax and duplicate read path — pre-change audit

**Recorded:** 2026-12-30T18:50:19.343Z UTC  
**PR:** #1611  
**Reviewed code-bearing head:** `a0f290da62e6d5864a4398edf8c69ee47d26c60e`

## Finding

The latest Source CI run (run `52816862012`, job `163492402239`) failed during module loading. Node reported a syntax error at `src/persistence/d1-heartbeat-repository.js:116`: the new `HEARTBEAT_SUBMITTED_POST_ATTEMPT_COUNT_READ_SQL` constant ended with a dangling string-concatenation operator (`+`).

The constant also omitted the final `WHERE json_extract(intent.payload_json,'$.intent.kind')='post'` predicate that is present in the existing inline query.

A second copy of the same submitted-post count SQL remains inline in `getHeartbeatState()` and still runs through generic `firstBounded()`, bypassing the newly added admission entry. The public `getSubmittedPostAttemptCountForUtcDate()` path already uses `firstAdmitted()`.

## Planned correction

- Complete the constant with the exact final post-kind predicate and terminate the JavaScript expression correctly.
- Replace the duplicate inline query in `getHeartbeatState()` with the same admitted catalogue entry and the same six UTC boundary bindings.
- Preserve the existing SQL aggregation, union windows, invalid timestamp detection, daily count interpretation, cache semantics and unavailable-on-read-failure behaviour.
- Re-run exact-head Source CI and all required checks. Do not claim validation from earlier runs.

No production D1 access, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
