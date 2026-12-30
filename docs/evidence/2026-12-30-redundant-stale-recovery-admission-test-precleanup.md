# Redundant stale-recovery admission test — pre-cleanup audit

**Recorded:** 2026-12-30T18:45:33Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`

## Finding

The current test file contains two provider-boundary tests for the same four stale-run recovery query IDs:

- `stale recovery query catalogue rejects malformed owner arrays before provider prepare` already covers unexpected bindings on all three zero-binding queries, malformed JSON, arrays above 2,000 IDs, embedded NUL IDs, malformed timestamps, and asserts provider `prepare()` is never called.
- A second test, `stale-run recovery read queries reject malformed bindings before provider prepare`, repeats a subset of those assertions.

The first test fully covers the admission boundary and is the stronger regression. The second test was added redundantly during continuation and adds no distinct coverage.

## Planned cleanup

Remove only the redundant second test block. Preserve the comprehensive existing test, all production source, and the recoverable held-job admission test. Read back the resulting test section and verify that the comprehensive coverage remains.

No production D1, Cloudflare API, Worker deployment, Workflow dispatch, or public Moltbook action.
