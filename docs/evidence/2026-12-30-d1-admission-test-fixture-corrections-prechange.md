# D1 admission regression fixture corrections — pre-change audit

**Recorded:** 2026-12-30T19:37:38.227Z UTC  
**PR:** #1611  
**Reviewed code/test head:** `3ce1976243b320ec4ca5dc494fd574acbf52afc2`

## Findings from exact-head Source CI

Source CI ran 2,784 tests: 2,781 passed and three failed. The failures are test expectation defects, not evidence that invalid SQL reached the provider:

1. The public-action submission-start validator explicitly allows the two real buckets `ordinaryComments` and `notificationReplies`; the negative fixture used `notificationReplies`, so it was valid. Change the fixture to a genuinely unsupported bucket.
2. The ordinary-prepare unknown-SQL assertion calls async `.all()` with synchronous `assert.throws`. The rejection must be checked with `await assert.rejects`.
3. The ordinary-batch rejection assertion checks an async `batch()` call with synchronous `assert.throws`. It must also use `await assert.rejects`.

The wrapper's pre-provider admission remains the intended behaviour. The tests need to express the correct allowed bucket set and async rejection semantics.

## Planned correction

Change only these three test assertions/fixtures. Do not alter production SQL, catalogue rules, reservation semantics or public-action behaviour. Re-run exact-head Source CI, fast feedback, watchdog and offline CPU profile.
