# Batched heartbeat event insert admission — pre-change audit

**Recorded:** 2026-12-30T19:24:59.529Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed candidate head:** `62215699cb46dad3be94162322b71dc96f632515`

## Finding

`recordHeartbeatEvents(events)` already uses the admitted `heartbeat-events-by-ids-read` query for readback, but its insert path still builds SQL dynamically with 1–18 value tuples per statement and sends it through the generic `run(sql,...values)` helper. Each event contributes five bindings, and the method chunks the input to respect D1's parameter ceiling.

The current implementation is idempotent through `ON CONFLICT(record_type,record_id) DO NOTHING`, and verifies every saved row by exact readback before updating the cache.

## Planned correction

- Replace the variable tuple SQL with one fixed `INSERT ... SELECT FROM json_each(?)` statement.
- Bind a JSON array of at most 18 validated event descriptors per statement, preserving the existing 18-event chunk size and conflict behaviour.
- Validate each descriptor's event ID, heartbeat ID, timestamp and serialized payload identity before provider prepare.
- Route the insert through `runAdmitted()`.
- Preserve the existing admitted ID readback, exact saved-event comparison, chunk order and cache update.
- Add provider-boundary tests for malformed JSON, invalid IDs/timestamps, payload identity mismatch and valid batch shapes.

This closes only the dynamic batch insert. Other generic direct D1 paths must still be checked, and ordinary `prepare(sql)` remains subject to the shared exact-SQL admission gate.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
