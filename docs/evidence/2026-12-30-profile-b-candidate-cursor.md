# Profile B resumable discussion-candidate scan

**Implemented at:** 2026-12-30T23:59:04.687Z UTC
**Exact candidate revision:** `bf0a69da0499ca3d0c952e7e7900c9760bf39c50`
**PR:** #1611 (draft; not merged)

## Why a second scan algorithm is needed

The one-shot Profile B candidate selector is capped at 24 source rows. Completed work-unit IDs are now excluded before that limit, but queued, terminally skipped, cooldown and future-retry records can still fill a 24-row page and hide older eligible candidates. Raising the limit is not allowed.

## Algorithm

- Separate cursor ID: `research-scan-cursor:discussion-candidate:profile-b`; it shares cursor storage and the `discussion-candidate` generation trigger with the conversation scan, but has its own state and selection algorithm.
- Fixed 72-hour freshness boundary, upper `(created_at,id)` boundary and keyset position; each raw source query returns at most 24 rows using `idx_rusty_research_kind_created_id`.
- Completed candidate work-unit keys are excluded inside the page query before `LIMIT 24`. The completed-key list and recent community history are part of the scan definition; a change restarts the scan rather than mixing two definitions.
- The existing shared candidate policy applies eligibility, score ordering and community rotation within each page. The newest page containing an eligible candidate is selected first, preserving the prior newest-24 behaviour. Older pages are read only when the current page contains no eligible candidate.
- At most four pages (96 returned source rows) are scanned per invocation. If no candidate is found and more rows remain, the cursor checkpoints the keyset and yields the heartbeat. The next natural wake resumes; no synthetic wake is created.
- Candidate mutation generation is checked before returning a candidate and when completing a scan. Candidate changes invalidate the saved scan. Claims use compare-and-swap versions, unique tokens and an expiring lease.
- The scan tracks future `skipUntil`, `nextAttemptAt` and 24-hour AI-deferred retry boundaries; when the earliest one becomes due, the scan restarts at a fresh evaluation time.
- Profile B pending/busy candidate scans block lower-priority joined-conversation and RSS selection. They do not use a Moltbook thread read; the three-read ceiling and seven protected discovery requests are unchanged.

## Conservative cost allowance

Plan for up to 96 returned candidate rows plus up to 50 completed candidate IDs stepped past during a scan (146 candidate index entries), plus cursor/generation metadata reads and writes. This is a conservative planning allowance, not a measured Cloudflare billing value. The per-query 24-row cap is unchanged.

## Validation

All six workflows passed at `bf0a69da0499ca3d0c952e7e7900c9760bf39c50`. Full offline suite: 2,807 passed, zero failed. Regressions cover 24-row page cap, four-page resume, completed-key changes, future retry eligibility, candidate mutation invalidation, lease takeover and coordinator priority. No production D1 migration, Worker deployment, Workflow dispatch or public Moltbook action was performed.

## Production activation boundary

Migration 0010 is not applied in production. If its tables are missing, the code caches that fact per Worker isolate and uses the existing bounded one-shot candidate selector. The cursor becomes active only after separate owner authorisation to apply migration 0010 and a Worker deployment/restart afterwards.


## Restart-budget and defer-recovery regression — 2026-12-31T00:09:49.317Z UTC

Initial cursor creation/definition changes are not mutation restarts. Only real candidate-generation changes consume the two-restart allowance. After repeated changes, the cursor defers for 60 seconds; on retry it resets the restart budget and continues from the latest generation, avoiding a permanent defer loop. Regression covers two rapid generation changes, a third change that triggers the bounded defer, and successful selection after 61 seconds.

Exact head `3d3ea29470c24b2af2778cd078b9470ebe865fd2`: all six workflows passed; full suite 2,808/2,808.
