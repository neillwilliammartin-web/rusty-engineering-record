# Generic runtime-record insert/update admission — pre-change audit

**Recorded:** 2026-12-30T18:55:39.674Z UTC  
**PR:** #1611  
**Reviewed branch head:** `f9d03b172072095a8cc9b457e040ba19ef150038`

## Scope

This is a narrow follow-up to the repository-wide D1 admission audit. It covers the shared `insert(type,id,payload,columns)` and `replace(type,id,payload,columns)` helpers in `src/persistence/d1-heartbeat-repository.js`.

## Current behaviour

Both helpers assemble fixed SQL templates with bound values, but call the generic `run(sql,...values)` helper, which directly invokes `db.prepare(sql)`. The SQL text is fixed, yet neither the record type/ID nor the optional indexed columns, timestamps, or serialized payload are validated by the shared query catalogue before provider prepare.

These helpers serve job, action-intent, action-outcome, action-submission, post-slot, notification, cursor, idea-use/performance, post-draft, heartbeat-state/event/report, AI quota-lock and operation-mode records.

## Planned narrow correction

- Add stable catalogue entries for the fixed runtime-record insert and update SQL templates.
- Validate exact binding count, allowed runtime record type, safe record ID, nullable indexed metadata, UTC day shape, timestamp values and JSON object payload before provider prepare.
- Route the shared helpers through `runAdmitted`.
- Preserve SQL conflict behaviour, all existing column semantics, change-count return values and callers.
- Add provider-boundary tests proving invalid record type/ID/payload/metadata are rejected before `db.prepare()`, and valid insert/update forms prepare and run exactly once.

This only closes the shared insert/update helper path. It does not close the remaining generic reads or the other generic writes identified in the parent audit. No universal admission claim is intended.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
