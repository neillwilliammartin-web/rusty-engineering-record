# Submitted-post count duplicate read admission — post-change checkpoint

**Recorded:** 2026-12-30T18:51:00.239Z UTC  
**PR:** #1611  
**Source commit:** `50c8f3fcdbaed74c98b7e3a7d0aff6e4f00dff32`

## Change made

- Replaced the duplicate inline submitted-post count query inside `getHeartbeatState()` with `firstAdmitted('heartbeat-submitted-post-attempt-count-read', ...)`.
- Reused the same six canonical UTC-day bindings as `getSubmittedPostAttemptCountForUtcDate()`.
- Preserved the exact aggregate SQL, the post-kind predicate, invalid timestamp handling, both-day count checks, cache behaviour and unavailable-on-read-failure semantics.
- This removes the second generic `firstBounded()` path for the same safety-critical count query.

## Validation status

Source readback confirms the duplicate method now uses the named admitted query. No exact-head workflow result has been recorded yet; the patch remains unverified until CI passes on the current branch head.

## Production boundary

No production D1 access, migration, Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU remains a post-deployment measurement, not a pre-deployment test gate.
