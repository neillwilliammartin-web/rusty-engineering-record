# Notification NUL fixture diagnostic — pre-change correction

**Recorded:** 2026-12-30T19:14:33.535Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed candidate head:** `b544c6a9baebc2f04062ae3f48e54ec8cb16ae73`

## Finding

The labelled provider-boundary tests still contain two invalid-ID fixtures with **two actual backslash characters** before `u0000` in the JavaScript source:
- notification ID JSON-array read;
- notification comment-page cursor delete.

Those source literals evaluate to printable backslash-u text, not an actual NUL. The other notification lifecycle and single heartbeat-event fixtures have one JavaScript Unicode escape and are already correct.

This is the specific case missed by the earlier diagnostic note. The validators are not to be weakened.

## Planned correction

Change only the two remaining double-escaped fixture literals to one JavaScript Unicode escape. Keep the labelled assertions, all other invalid cases and zero-provider-prepare assertions unchanged. Re-run exact-head Source CI.
