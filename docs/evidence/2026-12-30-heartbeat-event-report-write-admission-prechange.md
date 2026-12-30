# Single heartbeat event and report writes — pre-change audit

**Recorded:** 2026-12-30T19:12:25.218Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed candidate head:** `8069de12eec65917b81755cd27ff34b00e8652ea`

## Finding

Two single-record persistence paths still use the generic `firstBounded(sql,...values)` helper in `src/persistence/d1-heartbeat-repository.js`:

- `recordHeartbeatEvent(event)`: fixed insert-if-absent with `RETURNING payload_json`, followed by idempotent duplicate/readback handling.
- `saveHeartbeatReport(report)`: fixed upsert with `RETURNING payload_json`, followed by exact saved-payload comparison.

Both use fixed SQL and five bindings. They can be admitted with stable IDs and validators while preserving insert conflict behaviour, upsert semantics, RETURNING readback and caller results.

The separate multi-event batch path remains dynamic (1–18 tuples per statement) and is not included in this narrow change.

## Planned correction

- Add one catalogue entry per fixed single-record write.
- Validate IDs, matching heartbeat parent identity, timestamps and JSON-object payloads before provider prepare.
- Convert both paths to `firstAdmitted()`.
- Add provider-boundary tests proving invalid bindings fail before provider prepare and valid forms prepare once.

This closes only these two single-record writes. Other generic reads/writes and ordinary metered `prepare(sql)` remain under review; universal D1 pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
