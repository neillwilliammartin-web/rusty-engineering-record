# Heartbeat lease state writes — pre-change admission audit

**Recorded:** 2026-12-30T19:13:06.241Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

The heartbeat repository's `acquireHeartbeatLease()` and `completeHeartbeat()` methods still issue fixed SQL UPDATE statements through the generic `run(sql,...values)` helper. That helper calls the D1 provider's ordinary `prepare(sql)` path, bypassing pre-execution query-catalogue admission.

These two writes mutate the singleton `heartbeat_state` record and are concurrency-critical:
- Lease acquisition updates the state only while `activeRun` is SQL NULL.
- Lease completion updates the state only when the stored active run ID matches the completing run ID.

## Planned correction

- Add two fixed SQL constants and stable catalogue IDs.
- Validate exact binding counts, JSON object payloads, timestamps, run IDs, and the expected embedded state ownership fields before provider prepare.
- Convert both UPDATE calls to `runAdmitted()`.
- Add provider-boundary rejection tests and retain the existing durable lease, overlap, stale-run inspection and parallel-acquisition repository tests.

The SQL predicates, update columns, returned change-count handling and lease behaviour must remain unchanged. This closes only these two heartbeat-state write paths; the wider generic D1 bypass audit remains open.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
