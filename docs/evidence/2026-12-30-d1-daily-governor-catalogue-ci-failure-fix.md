# Daily governor catalogue — test failure and correction

**Recorded:** 2026-12-30T13:51:22.275Z UTC  
**PR:** #1611  
**Failed exact head:** `89bd6ca9df308d474cac10d7625b9c0e559787fd`  
**Correction commit:** `3afb92fdb2dd5c36ed7b45f626c493c59da8126e`

Source CI found that the four daily-governor callsites had been changed to call `prepareAdmitted`, but the intended helper was not inserted into `createD1DailyGovernor`. The failing reference also caused preflight to return its generic unavailable result and broke the existing concurrency assertions. The helper is now defined within the governor factory. It uses the supplied combined metered catalogue in production; direct repository tests run the same catalogue admission validation before calling their mock provider's `prepare`.

The failed run reported 2,701 passing and 7 failing tests. This is a confirmed test failure, not a pass. The corrected head requires a fresh full CI run before the change can be accepted. No production resources were touched.

## Follow-up verification note

**Recorded:** 2026-12-30T13:51:58.093Z UTC

The corrected source head `1f3f60bc066025d0c2e4451e03dd9b4b6bf7c7f5` has a fresh five-workflow PR run in progress. The Cron watchdog and first-pass writing workflows have passed; source CI, fast feedback and offline CPU profiling are still running. An attempt to retrieve the source-CI job log before completion returned GitHub's `BlobNotFound` response, so no claim is made from that unavailable log. Job status is being polled through the workflow API instead.
