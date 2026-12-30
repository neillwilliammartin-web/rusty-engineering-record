# Deferred retry claim validator compatibility correction

**Recorded:** 2026-12-30T17:22:02.147Z UTC  
**Affected source:** `bad78de45dd9a0ea17fd3cf5e07187011f582096`

## Finding

The first proposed validator incorrectly required the *new payload* status to remain `deferred`. The existing SQLite integration test for `claimDeferredResearchRecordRetry` passes a retry payload with status `reserved`; the SQL predicate checks the previously stored row's deferred status, not the new payload status. Requiring deferred would reject a valid existing operation and change behaviour.

## Correction

Keep the SQL predicate unchanged. Validate that the new payload has a non-empty status string, rather than forcing it to `deferred`. Continue checking ID, kind, updatedAt, requestHeartbeatId and the four binding shapes. Add a provider-boundary test using the existing `reserved` payload shape and an invalid empty status.

## Safety

Source-only correction; no production activity.
