# Notification ID NUL fixtures — pre-change audit

**Recorded:** 2026-12-30T19:10:41Z UTC  
**PR:** #1611  
**Reviewed head:** `685757f62e3744506564e00bd020aa138d95df1c`  
**Workflow run:** `52820312112`

## Finding

The full suite ran 2,763 tests: 2,761 passed and two provider-boundary tests failed because their invalid-ID fixtures use the JavaScript literal `'bad\\u0000id'`. That produces printable backslash-u characters rather than an actual NUL. The ID validators correctly accept the printable value, so the expected pre-provider rejection does not occur.

Affected tests:
- `notification ID and heartbeat-event reads reject invalid bindings before provider prepare`
- `notification cursor delete writes reject invalid bindings before provider prepare`

## Planned correction

Change both fixture strings to `'bad\u0000id'` so JavaScript constructs a real NUL-containing ID. Preserve all other invalid binding cases and the assertion that provider `prepare()` is never reached.

No production code or live data is changed.
