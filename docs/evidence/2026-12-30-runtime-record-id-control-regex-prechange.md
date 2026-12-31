# Runtime-record ID control-character validation — pre-change audit

**Recorded:** 2026-12-30T19:12:07Z UTC  
**PR:** #1611  
**Reviewed head:** `685757f62e3744506564e00bd020aa138d95df1c`  
**Workflow run:** `52820312112`

## Corrected diagnosis

The full suite ran 2,763 tests: 2,761 passed and two provider-boundary tests failed. Re-inspection of the source and fixture character codes shows the earlier diagnosis in `2026-12-30-notification-id-nul-fixtures-prechange.md` was incorrect: the test fixtures contain a single JavaScript `\u0000` escape and therefore do construct an actual NUL.

The production validator is the defect. `validRuntimeRecordId` currently uses the over-escaped regex `/[\\u0000-\\u001f]/u` (two backslashes in source), which matches printable backslash/u sequences rather than the control-character range. As a result, NUL-containing IDs are accepted by all catalogue validators that rely on this helper.

## Planned correction

Change the regex to the JavaScript control-character range `/[\u0000-\u001f]/u` (one backslash per Unicode escape). Do not alter the valid test fixtures. Rerun the exact-head full suite and provider-boundary tests; confirm invalid IDs fail before provider `prepare()`.

This is a source validation bug, not a production D1 or CPU failure. No live Cloudflare, D1, Worker, Workflow or Moltbook operation was performed.
