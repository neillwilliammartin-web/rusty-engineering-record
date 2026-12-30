# Generic runtime-record insert and replace admission — pre-change audit

**Recorded:** 2026-12-30T18:56:03.510Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Reviewed head:** `8a0b574565b6d151f858831e3b7e8b9744c0dc18`

## Finding

The heartbeat repository's common `insert(type, id, payload, columns)` and `replace(type, id, payload, columns)` helpers still call generic `run(sql, ...values)`. That helper calls `db.prepare(sql)` directly. These two fixed SQL shapes cover many record types and are the most efficient safe conversion target: the SQL can be made constant, while record type, IDs, metadata columns, timestamps and payload are validated as bindings before provider prepare.

The query catalogue already has a bounded runtime-record type set and strict ID/timestamp helpers. It does not yet contain admitted generic insert/replace entries.

## Planned change

- Add one fixed SQL catalogue entry for runtime-record insert and one for runtime-record replace.
- Validate exact binding count, approved record type, safe ID, nullable metadata, integer numeric columns, timestamp fields and bounded JSON payload before provider prepare.
- Convert the shared helpers to `runAdmitted`, preserving conflict behaviour, nullable columns, timestamps, row-change interpretation and all callers.
- Add provider-boundary tests proving invalid types, IDs, timestamps, oversized payloads and malformed metadata do not reach `db.prepare()`; verify valid insert/replace shapes prepare and execute once.
- Do not change remaining dynamic read/write query families in this patch; they require separate fixed query shapes and tests.

## Safety

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. CPU acceptance remains a post-deployment operational measurement from natural production heartbeats; old-version CPU is observe-only during release preflight. No automatic rollback.
