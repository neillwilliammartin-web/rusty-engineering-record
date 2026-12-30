# Community reservation admission INSERT — post-change record

**Recorded:** 2026-12-30T14:06:46.841Z UTC  
**Branch:** `fix/rusty-d1-governor-20261230`  
**PR:** #1611

## Changes made

- Added exact catalogue entries for the conditional community reservation INSERT and shared-comment usage aggregate read.
- The INSERT validator checks all 20 bindings: reservation identity, canonical UTC day, configured bucket, non-empty action type, canonical timestamp equality, repeated day/bucket identities, and exact configured daily limit.
- Both statements now use `prepareAdmitted`; production D1 validates the query ID and binds before provider prepare. Direct test adapters locally admit the exact SQL before preparing.
- Extended the provider-call-counter regression to reject a mismatched daily limit and invalid UTC day before provider prepare.

## Preserved behaviour

The conditional INSERT SQL and its 20 binding positions are preserved. The INSERT still returns the first inserted row and keeps the same result shape. The shared usage aggregate retains its original SQL and is read only on the existing limit-reached fallback path. Existing concurrency, idempotency, overflow and public-action budget semantics are intended unchanged.

## Validation

Changes and regression assertions are committed. CI for the exact current head has not yet been polled; no test or CI pass is claimed.

## Remaining community repository gaps

Generic `firstBounded` and any remaining unconverted query paths are still not universally admitted. This work is partial hardening, not proof of a closed D1 boundary.

## Safety

No live Cloudflare, production D1, migration, Worker deployment, synthetic heartbeat, challenge replay or public Moltbook operation was performed. PR #1611 remains draft and unmerged.
