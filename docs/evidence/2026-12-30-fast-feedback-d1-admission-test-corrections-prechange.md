# Fast-feedback D1 admission test corrections — pre-change audit

**Recorded:** 2026-12-30T19:37:41.487Z UTC  
**PR:** #1611  
**Branch:** `fix/rusty-d1-governor-20261230`  
**Failing exact test head:** `3ce1976243b320ec4ca5dc494fd574acbf52afc2`

## Observed failures

Fast PR feedback run `52824818365` failed three assertions, all in test expectations rather than production query execution:

1. `tests/persistence/d1-usage-meter.test.js`: the unknown-SQL case calls async `.all()` inside `assert.throws()`. The correct rejection is asynchronous, so the test must use `await assert.rejects()`.
2. The ordinary-batch case similarly calls async `metered.batch()` inside `assert.throws()`; it must use `await assert.rejects()`.
3. `tests/persistence/d1-heartbeat-repository.test.js`: the public-action start validator intentionally accepts both supported reservation buckets (`ordinaryComments` and `notificationReplies`). The test incorrectly labels `notificationReplies` invalid. Use an unsupported bucket string instead; do not narrow production behaviour.

The exact-SQL gate still validates before provider prepare. The failures are test misuse and an invalid test assumption, not a provider-preparation bypass.

## Planned correction

- Change only the two asynchronous assertions to `await assert.rejects()`.
- Change the unsupported-bucket fixture to a value outside the allow-list.
- Keep all production SQL, catalogue validators, action/reservation semantics and provider-boundary behaviour unchanged.
- Re-run exact-head Source CI, fast feedback, watchdog, writing regression and offline CPU profile.

No production D1 query, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat, challenge replay or public Moltbook action was performed.
