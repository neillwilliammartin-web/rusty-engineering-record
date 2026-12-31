# Research lane-query test-adapter correction — pre-change record

**Recorded:** 2026-12-30T13:04:03Z UTC  
**PR:** #1611  
**Failed offline profile commit:** `ae6a00a99a040a5336c4553d529236c9e935f3bc`

## Failure evidence

The offline CPU-profile job reached the research repository tests and reported one failure:
- `tests/research/d1-repository.test.js`
- Test: `D1 adapter saves and filters research with bound values`
- Assertion: expected one matching record, received zero.

The production D1 query and the new SQLite-backed query-plan/overflow tests are not the failing path. The legacy in-memory `fakeD1()` adapter parses SQL text by looking for the old spaced `kind = ?` / `lane = ?` fragments and assumes the old three-value query shape. It does not interpret the new materialized CTE or its `candidate_count` projection, so it consumes the wrong bound parameter as its result limit and returns no rows.

## Planned correction

Teach only this test fake to recognise the new `candidate_window AS MATERIALIZED` query, apply the same 2,001-row source cap, lane filter, order and result limit, and include the source candidate count on each returned row (or a null-payload sentinel when there are no lane matches). Do not weaken the production guard or alter the SQL merely to satisfy the old fake.

## Safety

Test-only adapter correction. No production code, D1 schema, Cloudflare resource, Worker, Workflow instance, or Moltbook public activity is changed by this correction.
