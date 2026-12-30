# Runtime-record idempotency lookup — pre-change audit

**Recorded:** 2026-12-30T18:25:06.935Z UTC
**PR:** #1611
**Reviewed code-bearing head:** `7c2de756fe0bdaae7cbd676e6fec670b0e730b0e`

## Operation and callers

Two write paths currently perform the same generic first-row lookup:
- `saveJob` checks for an existing `job` with the same idempotency key.
- `savePublicActionIntent` checks for an existing `action_intent` with the same idempotency key.

SQL:
`SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND idempotency_key=? LIMIT 1`

Migration 0003 defines the unique partial index `idx_rusty_runtime_idempotency(record_type, idempotency_key)` for non-null idempotency keys. Both callers already supply bounded text keys; the catalogue validator will enforce a non-empty key of at most 512 characters with no control characters and allow only the two record types.

## Planned admission

- Add one exact query-catalogue entry using the existing unique partial index.
- Add an explicit `idempotency_key IS NOT NULL` predicate and `INDEXED BY idx_rusty_runtime_idempotency` to make the intended access path explicit.
- Route both duplicate checks through `firstAdmitted`.
- Add invalid-key catalogue/provider-boundary coverage while retaining the existing duplicate/conflict behavior tests.

No production D1 query, migration or live action.
