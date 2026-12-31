# Recoverable held-job read admission — pre-change audit

**Recorded:** 2026-12-30T18:43:56.288Z UTC  
**PR:** #1611  
**Reviewed head:** `f42b7fbd2ea2fbec891eeaa7a67f9920e38b1647`

## Finding

The heartbeat repository's `listRecoverableHeldJobs()` read still uses the generic `all(sql)` helper. Its query is a fixed SQL shape with placeholder counts derived from the immutable `RECOVERABLE_HELD_JOB_KINDS` and `RECOVERABLE_HELD_JOB_REASONS` lists. It already limits the indexed held-job candidate window to 2,000 rows and returns at most the bounded requested number.

The remaining issue is pre-execution admission: the exact query and the ordered kind/reason bindings are not checked by the query catalogue before provider `prepare()`.

## Planned correction

- Register the exact query shape, preserving its fixed placeholder counts and 2,000-row candidate window.
- Validate exact binding count and ordered equality with the two approved constant lists, two matching timestamps, and output limit 1–2,000.
- Replace the generic read with `allAdmitted()`.
- Add provider-boundary tests for missing/extra bindings, changed kind/reason values, malformed timestamps and invalid output limit.

No change to recovery policy, candidate window, SQL indexes, result ordering or lease-release behaviour. No live D1, Cloudflare, Worker, Workflow or Moltbook action.
