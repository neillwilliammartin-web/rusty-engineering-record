# Discussion discovery history overflow guard

**Recorded:** 2026-12-30T22:30:24.298Z UTC  
**PR:** #1611  
**Candidate head at latest validation:** `6b1b82954e414e8706acb01cf038ed2ca8c1fd92`

## Before

The D1 discovery context query read up to 2,000 rows from each of four histories: joined discussions, joined conversations, muted discussions and discussion candidates. The arrays were returned as if complete. There was no 2,001st-row sentinel. A truncated joined/muted history could omit a blocker and allow a thread to reach a new public-action path. No duplicate publication was confirmed; this was a potential safety defect.

The candidate window is filtered by status after its 2,000-row source window, so output-array length alone cannot detect truncation. A separate count of the bounded candidate source window is required.

## Change

- Every required history source window now reads at most 2,001 rows. The repository returns at most the requested 2,000 rows plus `historyComplete` and exact `historyOverflowKinds` metadata.
- The candidate source CTE exposes its source-window count before status filtering.
- The research cycle still persists discovered candidate records, but it does not perform fresh thread reads, drafts or create public-action jobs while required history is incomplete.
- A selected candidate is saved as `read-deferred` with `discussion-history-window-overflow`; it can be reconsidered after complete history is available.
- The fallback repository path treats exactly 2,000 returned rows as potentially truncated and holds new thread actions.
- The guard is deliberately conservative until fixed-boundary keyset cursors and mutation-generation checks are implemented. It restores safety but may reduce discovery throughput if history remains above 2,000.

## Validation

High-volume repository test now checks the sentinel and overflow flags. Research-cycle regression verifies no fresh thread read, draft or job is created with incomplete history. Exact-head CI pending.

No production D1 query/migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Barry Onions was not touched.


## First validation result and correction — 2026-12-30T22:32:11.819Z UTC

- Full source CI initially reported 2,785/2,787 passing. The new high-volume repository sentinel test and new research-cycle deferral regression passed.
- Two older fake-D1 tests still expected 2,000 as the discovery-context query binding and treated 2,001 as invalid. The new contract deliberately admits 2,001 (2,000 data rows plus one overflow sentinel) and rejects 2,002.
- Updated only those stale test expectations. Re-run full exact-head CI before acceptance.


## 72-hour eligibility scope refinement — 2026-12-30T22:37:38.388Z UTC

The first refinement incorrectly applied the 72-hour cutoff to lifetime joined/muted blockers. That could allow a thread Rusty had already joined or muted to re-enter discovery merely because the record was old. The corrected query keeps joined-discussion, joined-conversation and muted-discussion as lifetime blockers with 2,001-row sentinels. Only unjoined discussion candidates are filtered by the existing 72-hour freshness window. A regression inserts old joined/muted records and a stale candidate, and confirms the blockers remain while the stale candidate is excluded.


## Final exact-head validation — 2026-12-30T22:42:38.752Z UTC

- At candidate head `fd2ff69c43da4639f93a4501fdc7cceae842fac5`, full offline CI passed: 2,788 tests, zero failures; all six workflows green.
- Tests prove the 2,001st-row sentinel reports overflow for more than 2,000 relevant 72-hour records, while 2,100 expired records per kind plus one recent record return complete context.
- Research-cycle regression proves incomplete context causes no thread read, draft or public-action job; selected candidates are durably deferred with `discussion-history-window-overflow`.
- This guard is fail-safe until cursor paging is implemented. It does not claim the separate due-conversation candidate window is starvation-free.


## Lifetime blocker correction and test repair — 2026-12-30T22:54:08.410Z UTC

Joined-discussion, joined-conversation and muted-discussion records remain lifetime blockers because their original creation date does not remove their relevance to duplicate/mute prevention. Only unjoined discussion candidates are restricted to the 72-hour eligibility window. The first-pass regression confirms old joined/muted records are retained while stale candidates are excluded. A no-candidate fake-D1 test was updated to expect the three lifetime blocker sentinel bindings (2,001 each), matching the corrected SQL.


## Final exact-head validation — 2026-12-30T22:56:39.469Z UTC

- Exact head `6b1b82954e414e8706acb01cf038ed2ca8c1fd92`: all six workflows passed; full offline suite 2,789/2,789.
- The 2,001st-row sentinel remains for all three lifetime blocker histories. The candidate history alone is restricted to 72 hours.
- Five production/isolated Worker dry-runs completed. No production deployment, D1 write/migration, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action occurred.
- Separate known throughput gap remains: due joined-conversation selection reads the newest 2,000 records before due filtering. Durable keyset cursor paging with mutation detection is the next engineering target.
