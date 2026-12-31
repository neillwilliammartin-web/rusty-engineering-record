# Public-action history test fixture index correction

**Recorded:** 2026-12-30T04:14:00Z

## Finding

Exact-head CI failed one test (2,659 passed, one failed) while reading public-action history. SQLite reported `no such index: idx_rusty_runtime_type_created_id`. The production D1 database was checked read-only and confirmed to contain that exact index on `rusty_runtime_records`. Migration 0007 also defines the index, but the isolated test fixture did not expose it at the failing test.

## Correction

The runtime-factory test database now explicitly ensures the production history index exists after applying the historical migrations. This is test-only setup; no production schema or Worker change is included. The failure is not suppressed and the public-history query remains unchanged.

## Validation

The full source CI and offline CPU profile must both pass on the new exact commit before this candidate can be promoted.
