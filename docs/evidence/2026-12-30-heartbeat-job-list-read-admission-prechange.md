# Heartbeat job-list read admission — pre-change audit

**Recorded:** 2026-12-30T18:46:48.143Z UTC  
**PR:** #1611  
**Reviewed head:** `d20acca9cbe2ab0fec60555197797c17a160b095`

## Finding

Three public repository methods still use generic SQL reads:

- `listJobsByIds(ids)`: chunks up to 100 unique safe job IDs into batches of at most 90 placeholders.
- `listOutstandingJobs(limit)`: returns queued, deferred, running and held jobs, ordered by priority and due time, with a validated output limit of 1–2,000.
- `listHeldJobs(limit)`: returns held jobs with the same validated output limit.

These are read-only selection paths. Their current SQL and limits are stable, but the exact SQL/binding shape is not admitted before provider `prepare()`.

## Planned correction

- Add a catalogue query for the bounded ID-list read, validating 1–90 safe IDs and exact placeholder count.
- Add exact fixed SQL catalogue entries for outstanding and held jobs, validating one integer limit from 1–2,000.
- Route the three methods through `allAdmitted()`.
- Add provider-boundary tests proving malformed IDs and limits are rejected before provider `prepare()`.

Preserve the current query predicates, order, chunking and limits. No writes, recovery-policy changes, schema changes or public behaviour changes. No production D1, Cloudflare, Worker, Workflow or Moltbook action.
