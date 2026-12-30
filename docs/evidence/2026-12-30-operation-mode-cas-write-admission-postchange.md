# Operation-mode compare-and-set write admission — post-change evidence

**Recorded:** 2026-12-30T19:15:28.192Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Exact source-and-test head:** `ed278fd90f4d2cfb6aa04d9e0449fbedc24296ad`

## Change made

Both `saveOperationModeStateAfterReadLimit()` and `saveOperationModeState()` now use the fixed catalogue query `heartbeat-operation-mode-versioned-update-write` through `runAdmitted()`.

The validator checks exactly three bindings: a JSON-object payload, a valid timestamp and a non-negative safe-integer expected version. The SQL compare-and-set predicate on the singleton row's stored version is unchanged. The exhausted-read path still performs no readback, and its version-zero insert fallback is unchanged.

## Regression added

A provider-boundary test rejects an array payload, malformed timestamp, negative version and fractional version before provider `prepare()`. The valid fixed update is confirmed to prepare exactly once.

## Validation status

The change is present on the exact source-and-test head above. Required GitHub Actions must complete against the current PR head before this change is marked test-passed.

Other generic D1 reads/writes remain, and ordinary metered `prepare(sql)` remains exposed. Universal D1 pre-execution admission is not complete.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed. Offline CPU profiling is not Cloudflare production CPU evidence. The CPU fix still requires authorised deployment and observation of natural production heartbeats.
