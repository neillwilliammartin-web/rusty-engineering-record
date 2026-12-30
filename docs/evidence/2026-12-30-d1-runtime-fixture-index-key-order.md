# Runtime fixture recovery-index key order correction

**Recorded:** 2026-12-30T04:23:00Z

The runtime-factory fixture briefly created a test-only pending-submission index with the proposed PR #1626 key order. PR #1626 remains open and its migration has not been applied to production. The consolidated Worker candidate must mirror the current production migration 0010 definition, not a future proposed schema.

The fixture now creates one copy of each currently applied production index, with the 0010 pending-submission key order `(record_type, state, created_at, record_id)`. The Worker source forces the current production index by its stable name. No migration file or production schema change is included in PR #1611.