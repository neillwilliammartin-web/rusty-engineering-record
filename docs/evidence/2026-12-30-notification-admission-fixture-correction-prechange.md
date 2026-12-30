# Notification D1 admission test-fixture correction — pre-change audit

**Recorded:** 2026-12-30T19:10:37.609Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

The latest full Source CI run on the candidate completed 2,763 tests: 2,761 passed and two failed. Both failures are in provider-boundary regression tests for notification ID reads and notification cursor deletion.

Inspection shows the invalid-ID fixture uses a double-escaped JavaScript Unicode sequence, which produces a literal backslash-u string rather than an actual NUL character. The production validators correctly reject actual control characters; the test is not supplying one. The same malformed fixture occurs in a third notification write test that had not yet surfaced as a failure.

Planned correction: reduce each fixture to a single JavaScript Unicode escape so runtime values contain an actual NUL. No production SQL or validation logic will change. Re-run exact-head Source CI and related tests.
