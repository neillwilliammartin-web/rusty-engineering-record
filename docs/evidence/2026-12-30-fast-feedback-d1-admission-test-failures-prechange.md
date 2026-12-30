# Latest fast-feedback test failures — pre-change diagnosis

**Recorded:** 2026-12-30T19:37:28.547Z UTC  
**PR:** #1611  
**Reviewed code/test head:** `3ce1976243b320ec4ca5dc494fd574acbf52afc2`

## Failures observed

Fast PR feedback run `52824818365` completed with three test failures:

1. `tests/persistence/d1-heartbeat-repository.test.js`: the public-action start-claim test labels `notificationReplies` as an invalid bucket. The current validator explicitly allows both `ordinaryComments` and `notificationReplies`; this is a stale negative fixture, not a production admission failure.
2. `tests/persistence/d1-usage-meter.test.js`: the ordinary-prepare test uses synchronous `assert.throws()` around the asynchronous `.all()` method. The rejection is a Promise rejection and must be checked with `await assert.rejects()`.
3. The ordinary-batch test similarly uses `assert.throws()` around asynchronous `metered.batch()`; use `await assert.rejects()`.

The full Source CI run for the same head is still in progress at the time of this diagnosis, so its outcome must be checked independently.

## Planned test-only corrections

- Replace the invalid bucket fixture with a value outside the two allowed bucket names.
- Change the two async rejection assertions to `await assert.rejects()`.
- Preserve all provider-call-count assertions and verify no provider prepare/batch occurs on rejection.

No production SQL, binding validator, runtime behaviour or public action logic is intended to change. No live Cloudflare call, production D1 query/migration, Worker deployment, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
