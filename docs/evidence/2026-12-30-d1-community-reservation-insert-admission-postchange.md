# Community reservation INSERT and shared-usage aggregate admission — post-change record

**Recorded:** 2026-12-30T14:51:22.397Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes made

- Added exact catalogue entries `community-reservation-insert` and `community-shared-usage-aggregate-read`.
- The conditional INSERT validates all 20 bindings before provider preparation: canonical UTC day, configured bucket/action pairing, canonical matching timestamps, repeated day/bucket/key identities, and the exact configured daily limit in both limit positions.
- The INSERT now uses `prepareAdmitted(...).all()` and preserves its first returned row/null semantics.
- The shared-usage fallback aggregate now uses its exact catalogue SQL and validates its single canonical UTC-day binding before provider preparation.
- Removed the remaining generic `firstBounded` helper from this community repository.
- Added provider-call-counter regressions for binding count, action/bucket mismatch, repeated idempotency key, repeated day, wrong daily limit and invalid aggregate day. Valid statements are admitted.

## Preserved behaviour

The SQL predicates, pending/uncertain/settled accounting, conditional one-shot insert, `RETURNING *` mapping, daily caps, and fallback response are unchanged. The pre-existing indexed 1,001-row usage-history sentinel still runs before either ordinary-comment aggregate path.

## Validation

This is a source/test candidate change. No test or CI pass is claimed until workflows complete on the resulting exact commit SHA.

## Safety

No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook operation was performed. PR #1611 remains draft and unmerged. Universal D1 admission remains a hard release blocker.
