# Notification binding rejection diagnostics — pre-change audit

**Recorded:** 2026-12-30T19:13:15Z UTC  
**PR:** #1611  
**Reviewed head:** `685757f62e3744506564e00bd020aa138d95df1c`  
**Workflow run:** `52820312112`

## Finding

The full suite ran 2,763 tests: 2,761 passed and two new provider-boundary tests failed with “Missing expected exception” inside their invalid-binding loops:

- notification ID and heartbeat-event reads;
- notification cursor delete writes.

The source catalogue validators and the NUL fixture were re-inspected. The fixtures contain one JavaScript `\u0000` escape, which creates a real NUL; the validators appear to reject that value. The previous fixture-only diagnosis is therefore not established as the cause.

## Planned diagnostic correction

Give each invalid attempt an explicit label and assert it independently, so the next exact-head run identifies which binding case is being accepted. Do not weaken the validation or change production SQL until the failing case is known. Preserve the zero-provider-`prepare()` assertion.

No production code or live data is changed by this diagnostic test update.
