# Claimed task update regression assertion correction

**Recorded:** 2026-12-30T17:39:47.757Z UTC  
**Prior test-bearing head:** `85fa61da57c2128b31074303ea84457c1db3065c`

## Finding

The dedicated provider-boundary test correctly supplies a `completed` payload, but its return-value assertion still expected `in_progress`. The repository returns the updated payload, so the assertion itself was stale and would fail after the validator correction.

## Change

Updated the assertion to expect `completed`. No source SQL, validator, claim fencing, cache or runtime behaviour was changed by this test-only correction. The preceding full offline run had 2,724 passes and three failures, all in the claimed-task update path.

## Safety

Test-only source change. No production or public activity.
