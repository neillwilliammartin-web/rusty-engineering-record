# Profile B completed-candidate source-window correction

**Observed and fixed:** 2026-12-30T23:37:28.694Z UTC
**Exact candidate revision:** `dc9c0f5683092227643312c36ab5cb9527f45017`
**PR:** #1611 (draft; not merged)

## Before

- The Profile B candidate query built a source CTE ordered by `created_at DESC, id DESC` and limited it to 24 rows.
- Completed Workflow unit IDs were excluded only after that CTE. If the newest 24 records had already completed during the same heartbeat, the query returned no candidate even when an older eligible candidate existed immediately beyond them.

## Change

- Moved the validated completed-work-unit ID exclusion into the source CTE before the unchanged `LIMIT 24`.
- The query still returns at most 24 source records and uses the existing kind/created index. It can now step past completed IDs to fill the bounded page.
- Completed-key arrays remain capped at 50. Conservatively allow up to 50 extra indexed candidate entries to be examined when all keys match the scanned range. This is a planning allowance, not measured Cloudflare billing.
- Eligibility filters for queued/terminal/cooldown/future-retry records remain after the CTE. Those records can still occupy the 24-row source page; a separate resumable candidate cursor is still needed. The limit must not be increased.

## Regression and validation

- Added a test with 24 completed records at the head of the source history and one older eligible candidate. The older candidate must be returned.
- Existing high-volume query-plan test still verifies the composite index, and the Profile B limit assertion remains 24.
- All six workflows passed at `dc9c0f5683092227643312c36ab5cb9527f45017`. Full offline suite: 2,799 passed, zero failed. Targeted research/coordinator regressions: 196 passed, zero failed.
- No production D1 reads/writes/migrations, Worker deployment, Workflow dispatch or public Moltbook actions were performed.


## Resumable Profile B candidate scan — 2026-12-30T23:59:04.687Z UTC

- Completed-key exclusion before the 24-row source limit remains in the one-shot fallback query.
- Added a dedicated Profile B cursor for the cases where other ineligible records fill a 24-row page. It reads raw source pages of at most 24 using the existing kind/created index, applies the shared candidate eligibility and community-ranking policy, and advances only when the current page has no eligible candidate.
- A single invocation scans at most four pages (96 returned source rows). It yields and resumes on the next natural Workflow wake if older pages remain. Completed keys, recent community history, freshness and prompt version are part of the scan definition. Candidate generation changes invalidate the scan; future retry times reopen a completed scan.
- Pending candidate scans outrank due conversations and RSS for Profile B, while leaving the three external fresh-thread-read cap and seven protected discovery requests unchanged.
- Exact-head validation at `bf0a69da0499ca3d0c952e7e7900c9760bf39c50`: all six workflows passed; full suite 2,807/2,807. No production migration/deployment or public action.
