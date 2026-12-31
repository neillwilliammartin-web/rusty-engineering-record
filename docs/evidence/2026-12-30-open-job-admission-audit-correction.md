# Open-job admission audit — correction to the earlier binding diagnosis

**Recorded:** 2026-12-30T19:22:15.462Z UTC  
**PR:** #1611  
**Current reviewed source commit:** `9fe388bb68830b8bedeed02c1ccbae1a1a64ee7e`

## Correction

The earlier `2026-12-30-open-job-admission-binding-mismatch-prechange.md` incorrectly stated that `HEARTBEAT_OPEN_JOBS_READ_SQL` had no placeholders. That inspection captured the first part of the SQL but missed the final priority-ordering CASE, which contains 17 placeholders for the complete `RECOVERABLE_HELD_JOB_REASONS` list, followed by the result-limit placeholder.

The actual defect was a mismatch between:
- the five placeholders in the initial admitted SQL/catalogue version;
- the repository's 17 fixed recovery-reason bindings; and
- the final SQL requirement of 17 reason bindings plus one result limit.

The current correction at `9fe388bb68830b8bedeed02c1ccbae1a1a64ee7e` restores 17 placeholders, validates all 17 exact reason values plus a 1–2,000 result limit, and passes the full reason list from `listOpenJobs()`.

The earlier one-binding correction was superseded. It must not be treated as current source behaviour. The exact-head CI and offline profile for the corrected source must still complete before acceptance.

This is a documentation correction only. No additional source or production change was made.
