# Stale-run recovery read admission — post-change checkpoint

**Recorded:** 2026-12-30T18:43:24.948Z UTC  
**PR:** #1611  
**Reviewed source/test head:** `2111003450e8156620f8240d3518b5e024f503c3`

## Change made

- Added exact catalogue entries for the running-job candidate read, pending/unknown usage-reservation candidate read, pending/uncertain community-reservation candidate read, and stale action-intent owner join.
- The three fixed-window reads require exactly zero bindings and retain their existing 2,000/2,001 row caps and indexes.
- The action-intent owner join validates exactly five bindings: three JSON arrays of safe runtime IDs, each capped at 2,000 entries, and two matching valid timestamps.
- Replaced all four generic `all(sql)` calls in `inspectStaleRun()` with `allAdmitted(queryId,...values)`.
- Added provider-boundary tests for unexpected bindings, malformed JSON, over-limit arrays, embedded NUL IDs and malformed timestamps; the test asserts no provider `prepare()` call occurs.

## Source readback

Exact source readback confirms all four stale-recovery reads use named catalogue entries and none of their callsites still uses generic `all(sql)`.

The earlier overflow sentinels, candidate limits, owner-first join, recovery ordering and lease-release safety are unchanged. This patch only adds pre-execution admission.

## Validation status

Exact-head GitHub Actions lookup for this head returned no workflow runs at the time of this record. This slice is **not yet CI-verified**. Do not treat it as passed until source CI and the other required workflows complete on the exact head.

## Production boundary

No production D1 read/write/migration, Cloudflare API call, Worker deployment, Workflow dispatch, schedule change, synthetic heartbeat, challenge replay or public Moltbook action was performed. Production CPU acceptance still requires separately authorised deployment and natural Cron/Workflow observations.
