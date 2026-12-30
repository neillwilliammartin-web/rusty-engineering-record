# Operation-mode versioned writes — pre-change admission audit

**Recorded:** 2026-12-30T19:14:29.662Z UTC  
**PR:** #1611  
**Reviewed head:** `97dc48334631c7f24787bd52125e33c8f9684547`

## Finding

Two methods in `src/persistence/d1-heartbeat-repository.js` still route the version-checked singleton `operation_mode` UPDATE through the generic `run(sql,...values)` helper:

- `saveOperationModeStateAfterReadLimit()`: write-only fallback used when D1 has already exhausted its daily row-read allowance; it deliberately avoids readback.
- `saveOperationModeState()`: normal version-checked update followed by confirmation readback.

Both use the same fixed three-binding UPDATE: JSON payload, UTC timestamp and expected version. The SQL predicate must remain unchanged because the version check prevents overwriting a newer mode state.

## Planned correction

- Add one exact fixed SQL catalogue entry shared by both call sites.
- Validate exactly three bindings, a JSON-object payload with a string mode and version equal to expectedVersion + 1, a valid timestamp, and a non-negative safe integer expected version.
- Convert both UPDATE calls to `runAdmitted()`.
- Add provider-boundary tests proving invalid payload, timestamp, version and payload/version mismatch are rejected before provider prepare; confirm valid bindings prepare once.
- Preserve the existing affected-row handling, insert-on-first-state behaviour, readback/no-readback distinction and conflict semantics.

This closes only the two operation-mode UPDATE paths. The generic due-job selectors, action-submission writes, dynamic usage reservation and aggregate queries, multi-event batch insert/readback, and other generic calls remain under the universal D1 admission audit.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
