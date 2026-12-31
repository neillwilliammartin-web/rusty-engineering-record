# Runtime-record type-list query — pre-change audit

**Recorded:** 2026-12-30T18:21:28.331Z UTC
**PR:** #1611
**Reviewed code-bearing head:** `10e617c448956d6cb81b3a080a91a1c0343c621f`

## Operation and callers

The heartbeat repository helper `rows(type, order, limit)` builds a dynamic `ORDER BY` fragment and executes:

`SELECT payload_json FROM rusty_runtime_records WHERE record_type=? ORDER BY ${order} LIMIT ?`

Reviewed call sites:
- `listIdeaHistory` — `idea_use`.
- `listPostDraftHistory` — `post_draft`.
- `listHeartbeatReports` — `heartbeat_report`.

All three call sites use the same order, `created_at DESC,record_id DESC`. The helper clamps the requested limit to 2,000, while public methods validate their incoming limit. Migration 0007 creates `idx_rusty_runtime_type_created_id(record_type, created_at DESC, record_id DESC)`, which supports this ordered bounded read.

## Planned admission

- Remove the interpolated order argument and use one exact SQL template.
- Force the reviewed index with `INDEXED BY idx_rusty_runtime_type_created_id`.
- Allow only the three record types above and an integer limit from 1 to 2,000.
- Route the list helper through the shared `prepareAdmitted` query catalogue, with identical local validation for raw repository fixtures.
- Add tests for the fixed query, maximum limit, and invalid catalogue bindings.

No production D1 query, migration, schema change or live action.
