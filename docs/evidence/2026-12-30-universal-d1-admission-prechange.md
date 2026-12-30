# Universal D1 admission — pre-change audit

**Recorded:** 2026-12-30T18:17:09.030Z UTC
**PR:** #1611
**Reviewed candidate head:** b68c95353bee4648c0221422b8b84569f95cfad6
**Status:** open safety gap; no change made in this audit.

## Confirmed current boundary

- `createMeteredD1Database` wraps `prepare(sql)` and `batch(statements)` for usage metering, but does not require a catalogue admission for every prepared statement or batch member.
- `src/persistence/d1-heartbeat-repository.js` contains an admitted-query path for selected heartbeat reservation operations, but also retains generic `all(sql, ...values)`, `run(sql, ...values)` and `firstBounded(sql, ...values)` helpers that prepare SQL without the same universal catalogue gate.
- `src/research/d1-research-repository.js` has explicit catalogue entries for its named operations, but retains fallback generic prepare paths for raw test/provider compatibility.
- Denying `raw`, `exec` and `withSession` does not make the public `prepare` and `batch` paths default-deny.

## Required next work

1. Inventory every production D1 SQL template and its caller, including CTE reads, dynamic list operations, writes, and batches.
2. For each operation, define an exact SQL identity, expected binding count/types, string/control-character limits, bounded numeric/limit ranges, and an operation-specific provider-boundary test.
3. Migrate one operation at a time to catalogue admission and verify that denial occurs before provider `prepare` or `batch`.
4. Only after every live caller is admitted, make generic `prepare` and `batch` fail closed by default. Preserve an explicitly separate test-only adapter if required; do not leave a production bypass.
5. Re-run the full exact-head suite and inspect all D1 paths for raw/unbounded escape hatches.

## Safety boundary

Do not change production D1 schema, query live production data, run migrations, deploy Workers, dispatch Workflows or alter Cron. Do not weaken the catalogue or binding checks to preserve an unreviewed generic call.
