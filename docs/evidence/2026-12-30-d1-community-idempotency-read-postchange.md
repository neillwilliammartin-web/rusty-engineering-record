# Community idempotency lookup admission — post-change record

**Recorded:** 2026-12-30T14:09:02.809Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes made

- Added the exact `community-reservation-by-key-read` catalogue entry using an equality predicate and explicit `LIMIT 1`.
- The validator admits exactly one non-empty string key of at most 256 characters.
- Replaced the generic `firstBounded` lookup with `prepareAdmitted(...).all()`, retaining the first-row/null decode result and failing closed if D1 does not return an array of results.
- Added regressions for empty and overlong keys; both must be rejected before provider `prepare`. A valid key is admitted.

## Remaining gaps

The conditional reservation INSERT and the shared usage aggregate inside it are still generic/unadmitted. The generic helper remains for other paths; this slice does not establish universal D1 admission.

## Validation and safety

CI for the exact new head has not yet been polled; no pass is claimed. No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook operation was performed. PR #1611 remains draft and unmerged.
