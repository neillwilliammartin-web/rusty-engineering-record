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
