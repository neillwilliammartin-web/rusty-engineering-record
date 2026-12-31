# Public-action recovery read admission — post-change checkpoint

**Recorded:** 2026-12-30T18:48:20.810Z UTC  
**PR:** #1611  
**Reviewed source/test head:** `193ac7a7fc44e1122723aaf11a52f5751062e855`

## Change made

- `listPendingPublicActionSubmissions()` now uses the fixed catalogue query `heartbeat-pending-public-action-submissions-read`. Its validator requires exactly one valid timestamp and one integer output limit from 1 through 50. The existing 2,000-row indexed candidate window, predicates and ordering are unchanged.
- `listPublicActionStatesForJobs()` now uses `heartbeat-public-action-states-for-jobs-read`, a fixed JSON-array `json_each(?)` query. The existing 500-ID public method cap and 90-ID statement chunking remain unchanged; each statement validates 1–90 safe IDs.

Added provider-boundary tests for invalid timestamps, zero/over-limit outputs, malformed JSON, 91 IDs and embedded NUL IDs, plus positive preparation tests for valid bindings.

## Source readback

Both methods now call their named `allAdmitted()` entries. No public action, retry, submission state transition or recovery decision was changed.

## Validation status

The exact source and test changes were read back. Exact-head workflow results are not yet available, so this patch is **not yet CI-verified**.

## Production boundary

No production D1 access, migration, Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU acceptance remains unknown pending a separately authorised deployment and natural Cron/Workflow observations.
