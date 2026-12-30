# Runtime-record point lookup — pre-change audit

**Recorded:** 2026-12-30T18:18:51.372Z UTC
**PR:** #1611
**Reviewed candidate head:** 800f118c87d7aed5af1485dac7e7f53f16989575

## Operation

The repository helper `get(type, id)` currently executes this fixed, parameter-bound query through the generic `firstBounded` helper:

`SELECT payload_json FROM rusty_runtime_records WHERE record_type=? AND record_id=? LIMIT 1`

It is used for runtime record lookups including jobs, action intents/outcomes/submissions, notifications and cursors, post slots/drafts, heartbeat state/events/reports, idea-use/performance records, AI quota locks and operation mode.

## Planned admission

- Add a named catalogue entry for this exact SQL.
- Restrict `record_type` to the finite runtime record types used by repository call sites.
- Require a non-empty record ID of at most 512 characters with no control characters.
- Route `get(type,id)` through `prepareAdmitted` in the production metered wrapper and through the same local catalogue validation in raw repository test fixtures.
- Add a provider-boundary test proving an invalid ID is rejected before provider `prepare`, and a valid missing-record lookup prepares exactly once.

This is one incremental admission step only. The generic `prepare` and `batch` paths remain open until every production SQL operation has been inventoried and admitted. No production D1 query or schema change.
