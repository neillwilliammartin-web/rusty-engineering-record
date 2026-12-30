# Claimed task update payload claim-field mismatch — pre-fix audit

**Recorded:** 2026-12-30T17:41:03.473Z UTC  
**Affected head:** `9a6421be8bc4d59f1f6dbe2b0d79b8004e2840ae`  
**Failing test:** `tests/persistence/d1-heartbeat-runtime.test.js:2100`, reproduced in Source CI, fast feedback and CPU profile.

## Diagnosis

The SQL update correctly uses the old claim token as a compare-and-swap binding, while the replacement payload intentionally clears `claimToken`, `claimedBy` and `claimExpiresAt` when transitioning a task to a terminal status. The new validator incorrectly required the replacement payload's claim token and expiry to equal/contain the old claim values. This rejects both a stale-worker update (which should return null and be translated to `research-task-claim-lost`) and valid terminal completion.

## Planned correction

Keep the SQL CAS predicate and binding token unchanged. Validate the replacement payload's identity, kind, non-empty status and updatedAt, and require terminal payload claim fields to be cleared (null). Keep the supplied old claim token as a separate non-empty bounded binding. Update the provider-boundary test to model the real terminal payload with null claim fields. Run the full five-workflow set on the exact corrected head.

## Safety

Source/test-only change; no live production D1, Cloudflare, Worker, Moltbook or synthetic heartbeat activity.
