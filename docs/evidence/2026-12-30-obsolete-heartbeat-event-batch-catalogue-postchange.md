# Obsolete heartbeat-event batch catalogue entries — post-change record

**Recorded:** 2026-12-30T19:27:39.118Z UTC  
**PR:** #1611  
**Source cleanup commit:** `2c37c9b08460f38e786f20ee596825479733821b`  
**Test cleanup commit:** `7aa37c91e3c7d570836f788368c66e68ac141e2c`

## Change

- Removed the unused generated 1–18 tuple INSERT catalogue family.
- Removed its now-unused multi-row binding validator.
- Removed the test that exercised only those unreachable SQL shapes.
- Preserved the live fixed `heartbeat-events-bulk-insert` SQL using `json_each(?)`, its JSON payload validator, 18-event chunks, 100-event method bound, idempotent conflict handling, admitted readback and exact saved-row comparison.

The cleanup removes unreachable catalogue/test code only. It does not alter the live heartbeat-event SQL or its execution path.

## Validation

The exact final branch head must be checked after both commits. The previous exact-head source CI run was cancelled and could not be retried; the prior offline CPU profile success does not validate these subsequent cleanup commits. No test pass is claimed for this cleanup until fresh exact-head CI completes.

## Production CPU and safety

This cleanup is unrelated to Cloudflare CPU performance. Actual CPU acceptance remains dependent on authorised deployment and natural production Cron plus direct Workflow-step measurements. No live Cloudflare call, production D1 query/migration, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
