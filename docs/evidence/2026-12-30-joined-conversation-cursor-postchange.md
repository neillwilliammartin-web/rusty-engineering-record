# Joined-conversation selection — implementation evidence

**Implemented at:** 2026-12-30T23:27:38.427Z UTC
**Candidate revision:** `d673fd08e8756d593c7781c65de1ed1b6b8f0324`
**PR:** #1611 (draft; not merged)

## Implementation

- Candidate migration `0010_research_scan_cursors_and_generations.sql` creates `rusty_research_scan_cursors` and `rusty_research_history_generations`.
- Database triggers increment the relevant generation on tracked inserts, updates, kind transitions and deletes. The conversation cursor compares only the joined-conversation generation; other history counters are retained for the separate discovery-history algorithm and do not unnecessarily restart conversation scans.
- Each invocation reads at most 2,000 joined-conversation rows using keyset pagination over the existing `idx_rusty_research_kind_created_id` index. The scan fixes an upper boundary and evaluation time, persists the page position and maintains the globally best 51 due conversations.
- The cursor uses versioned compare-and-swap claims, a unique token and an expiry. A stale worker cannot checkpoint after takeover. Completion checks the generation in the same SQL update that marks the cursor complete.
- The earliest future `nextCheckAt` is persisted. When that time arrives, the cursor restarts at a fresh evaluation time rather than remaining complete with an out-of-date candidate set.
- Profile B candidate selection runs before conversation paging. A pending page scan yields the current Workflow wake and blocks lower-priority RSS; it does not consume a Moltbook thread read.
- The offline D1 helper includes trigger writes using SQLite `total_changes()`.

## Deployment boundary

Migration 0010 is not applied to production. The code detects a missing cursor schema, caches that fact per Worker isolate and uses the old bounded selector as a compatibility fallback. The new paging behaviour is therefore inactive until the owner separately authorises and applies migration 0010 and the Worker is deployed/restarted afterwards. This PR merge would trigger the controlled Worker deployment workflow, so no merge or deployment is included in this work.

## Validation status

The prior exact-head source run at `337eaa772299f40861f7852fb347951560b0643f` passed all workflows. The additional due-time regression and current exact-head CI for `d673fd08e8756d593c7781c65de1ed1b6b8f0324` are still pending at the time of this note. Offline tests only; no production D1 or Moltbook activity.


## Exact-head validation — 2026-12-30T23:31:46.311Z UTC

At candidate head `cd4c8428d1b424cfaed23368fb93970490248c74`, all six workflows passed. Full offline suite: 2,798/2,798; targeted research/coordinator regressions: 196/196. The due-time, unrelated-history, mutation-restart and claim-fencing cursor tests all passed. Production build dry-run and reproducibility checks passed. This is offline candidate validation only; migration 0010 remains unapplied in production, and no production CPU or public-action acceptance is claimed.


## Profile B completed-candidate source-window correction — 2026-12-30T23:37:28.694Z UTC

At candidate head `dc9c0f5683092227643312c36ab5cb9527f45017`, completed discussion-candidate work-unit IDs are excluded inside the CTE before its unchanged 24-row limit. Regression inserts 24 completed candidates followed by one older eligible candidate and confirms the eligible candidate is selected. The completed-key array is capped at 50; conservative D1 planning allows for up to 50 additional indexed entries examined. Other ineligible rows can still occupy the window and require a separate resumable candidate scan.

All six exact-head workflows passed; full offline suite 2,799/2,799, targeted research/coordinator tests 196/196. No production D1 operation or public Moltbook action was performed.


## Profile B candidate cursor extension — 2026-12-30T23:59:04.687Z UTC

Migration 0010's cursor table is now used by two separate algorithms: joined-conversation paging (2,000 rows/page) and Profile B discussion-candidate paging (24 rows/page). Both use mutation generations and fenced claims; the candidate cursor also tracks completed candidate keys, recent community history, freshness/prompt definition and future retry eligibility. Candidate scan pending yields before conversations/RSS. The migration remains unapplied in production.

Exact candidate head `bf0a69da0499ca3d0c952e7e7900c9760bf39c50`: six workflows passed; full offline suite 2,807 passed, zero failed.


## Same-wake scheduled follow-up restart — 2026-12-31T00:09:49.317Z UTC

A completed conversation cursor whose earliest future follow-up has just become due now restarts and scans its first page in the same natural Workflow wake. It no longer checkpoints a fresh scan as pending and waits for another :15/:45 slot before selecting the due conversation. The regression now requires same-wake selection.

Exact head `3d3ea29470c24b2af2778cd078b9470ebe865fd2`: all six workflows passed; full suite 2,808/2,808. Offline CPU profile remains diagnostic only.
