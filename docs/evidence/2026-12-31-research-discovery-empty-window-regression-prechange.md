# Research discovery empty-window regression assertion — pre-change audit

**Recorded:** 2026-12-31T03:07:30Z UTC  
**PR:** #1611  
**Inspected head:** `87abcab8e0616d9fb6fcd9d302d3cdc56d713aa2`

## Finding

The source had been changed to use a zero-row constant projection for the no-candidate CTE, and the query plan no longer contained the unwanted research-history index scan. The exact-head offline CPU-profile run 52891343369 nevertheless failed the regression at `tests/research/d1-repository.test.js:765` because the test still asserted the old SQL text `kind = 'discussion-candidate' AND 0` and expected one scan from that disabled table-backed CTE.

This was a stale regression expectation, not evidence that the source repair failed. The test needed to validate the new constant CTE and require zero research-table scans for both query variants.

## Planned correction

For the no-candidate variant, assert the SQL contains the zero-row constant projection with `NULL` aliases and `WHERE 0`; assert zero plan steps scan `rusty_research_records`. Keep the existing requirement for exactly three active composite-index searches, and preserve the candidate-included variant's four indexed searches and zero scans.

## Safety

Test-only correction. No source runtime behaviour or schema change was intended. No live Cloudflare/D1 call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action was part of this change.
