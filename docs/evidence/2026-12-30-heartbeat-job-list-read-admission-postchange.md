# Heartbeat job-list read admission — post-change checkpoint

**Recorded:** 2026-12-30T18:47:29.673Z UTC  
**PR:** #1611  
**Reviewed source/test head:** `4ce8012a41e554f42bef137bf99e9debba3de738`

## Change made

Three remaining bounded job-list reads now pass through named D1 query-catalogue entries:

- `listJobsByIds()`: the existing chunks of at most 90 unique IDs now bind one JSON array to a fixed `json_each(?)` query. The public method still accepts at most 100 IDs and returns the same matching job records.
- `listOutstandingJobs()`: exact SQL admitted with a single integer limit from 1 through 2,000.
- `listHeldJobs()`: exact SQL admitted with a single integer limit from 1 through 2,000.

The ID-array validator checks valid JSON, a maximum of 90 IDs per statement, safe non-empty IDs, and rejects control characters. The two limit validators reject strings, zero, negative and over-limit values before provider `prepare()`.

Added provider-boundary regressions for malformed JSON, 91 IDs, an embedded NUL, invalid limits and successful preparation with valid bindings.

## Source readback

The three methods call their named `allAdmitted()` entries. The old dynamic placeholder construction for ID lists has been replaced by the bounded JSON-array binding; existing chunk size and caller limit remain unchanged.

## Validation status

The exact PR head was read back successfully. The exact-head workflow lookup had not yet returned runs at the time of this checkpoint, so these changes are **not yet CI-verified**. The earlier first-pass writing regression and independent Cron watchdog passed on the preceding source head; they do not substitute for source CI on this head.

## Production boundary

No production D1 access, migration, Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU acceptance remains unknown until a separately authorised deployment is followed by natural Cron/Workflow CPU observations.
