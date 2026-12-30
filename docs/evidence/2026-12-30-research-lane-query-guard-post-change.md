# Research lane-query guard — post-change audit

**Recorded:** 2026-12-30T13:03:30Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Code/test commit:** `ae6a00a99a040a5336c4553d529236c9e935f3bc`

## Change made

`listResearchRecords({ kind, lane })` now materializes a maximum 2,001-row source window from the existing `idx_rusty_research_kind_created_id` index. The query returns the source-window count alongside lane-filtered rows. A count of 2,001 throws `research-record-kind-history-overflow`, including when no rows in that window match the requested lane. The lane filter and result ordering run only within the bounded source window.

Other query shapes and record-cache behavior are unchanged. No schema migration was added, and no production D1 operation was performed.

## Offline SQL validation

A local SQLite reproduction using the deployed research schema and existing kind/created index confirmed:
- 1,000 source records: the query returned the newest 100 matching lane records in the expected order.
- The query plan used `idx_rusty_research_kind_created_id`; the base table was not scanned without an index. SQLite materialized the candidate window and sorted only that finite window.
- 2,001 source records with zero matching lane records: the left-join sentinel still returned `candidate_count=2001`, allowing the code to fail closed rather than silently return an incomplete empty result.

Two regression tests were added to `tests/research/d1-research-repository.test.js` for the indexed query plan, correct ordering/filtering and over-limit rejection.

## Exact-head CI status at record time

On code/test commit `ae6a00a99a040a5336c4553d529236c9e935f3bc`:
- First-pass writing regression: success.
- Rusty fast PR feedback: in progress.
- Rusty candidate offline CPU profile: in progress.
- Rusty source CI: queued/pending.
- Independent Cron wake watchdog: queued/pending.

No test pass is claimed for the new regression tests until the exact-head CI reports completion.

## Release and production gate

PR #1611 remains draft and unmerged. The D1 pre-execution SQL policy remains a separate release gate; this change closes one identified unbounded research scan, not every possible D1 operation. Production Worker deployment, D1 migration, Cloudflare live calls, manual heartbeat/Workflow actions, and Moltbook public activity were not performed.
