# Research discovery query cost audit — post-change

**Recorded:** 2026-12-31T03:00:00Z UTC  
**PR:** #1611  
**Source base:** `b572ab492461430330ee02cbde79b1ef6c4f9638`

## Correction

The no-candidate discovery query materializes three source windows, each with a maximum of 2,001 rows (2,000 requested records plus one overflow sentinel). Its pre-prepare reservation is now 6,003 rows rather than 6,000. The candidate-included variant retains its conservative 10,000-row reservation for four bounded 2,001-row windows and associated result work.

## Regression evidence added

- The cost-policy test requires the exact 6,003-row bound and its sentinel-aware basis.
- A local SQLite test captures both discovery SQL variants and runs `EXPLAIN QUERY PLAN` against the exact SQL and bindings.
- The candidate-included variant must use the existing `idx_rusty_research_kind_created_id` index for all four active source windows; the no-candidate variant must use it for all three active source windows.
- Both plans reject a full scan of `rusty_research_records`.
- The test asserts that each source window receives the 2,001-row sentinel limit.

No production schema or runtime behavior changed. This is a pre-prepare accounting correction and offline plan-test addition only.

## Safety

No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.
