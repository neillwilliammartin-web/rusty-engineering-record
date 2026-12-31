# Operation-mode compare-and-set updates — pre-change admission audit

**Recorded:** 2026-12-30T19:14:51.007Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

Two operation-mode persistence methods use the generic `run(sql,...values)` helper for the same fixed compare-and-set UPDATE:

- `saveOperationModeStateAfterReadLimit()`, the no-readback path used after D1 confirms its daily row-read allowance is exhausted.
- `saveOperationModeState()`, the normal versioned state saver.

The SQL updates the singleton `operation_mode` row only when its stored JSON version equals the expected version. Both calls bypass the query catalogue before provider `prepare()`.

## Planned correction

- Add one fixed SQL constant and stable catalogue ID for this UPDATE.
- Validate exactly three bindings: a JSON-object payload, a valid timestamp and a non-negative safe-integer expected version.
- Route both calls through `runAdmitted()`.
- Add provider-boundary tests for invalid payload, timestamp and version, plus one valid statement.
- Preserve the compare-and-set predicate, affected-row handling, no-readback guarantee on the exhausted-allowance path and version-zero insert fallback.

This closes two write call sites sharing one query shape. Remaining generic D1 reads/writes and ordinary metered `prepare(sql)` still block any claim of universal pre-execution admission.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
