# Heartbeat-event batch insert admission — pre-change audit

**Recorded:** 2026-12-30T19:22:35.272Z UTC  
**PR:** #1611  
**Reviewed branch head:** `fbd979561df3d13d99f67b7d4f171ddf28cea4ce`

## Finding

`recordHeartbeatEvents()` validates event IDs, heartbeat IDs, timestamps and payload identity, rejects duplicate IDs, then creates a multi-row INSERT with one to 18 event tuples. Each tuple has five bound values. The statement uses `ON CONFLICT(record_type,record_id) DO NOTHING` so retries remain idempotent.

The SQL is generated only from the chunk length, but the generic `run(sql,...values)` call is now rejected by the production metered D1 wrapper unless the complete SQL and bindings match a catalogue entry. The readback half of this method has already been converted to a fixed `json_each(?)` admitted query.

## Planned correction

- Register the exact SQL shape for each supported tuple count from 1 through 18.
- Validate every five-value event group using the existing event identity/timestamp/payload validator.
- Keep the existing 18-event chunks, 100-event method ceiling, conflict behaviour and readback verification.
- Add provider-boundary coverage for malformed batch values and valid 1-row/18-row statement shapes.

This is a catalogue registration for existing SQL, not a change to the write operation or transaction behaviour.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
