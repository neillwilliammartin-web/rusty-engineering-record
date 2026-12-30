# Exact-head D1 test fixture corrections — pre-change audit

**Recorded:** 2026-12-30T19:37:23.803Z UTC  
**PR:** #1611  
**Failed code/test head:** `3ce1976243b320ec4ca5dc494fd574acbf52afc2`

## Failure evidence

The exact-head Source CI full offline suite completed with 2,781 passed and 3 failed. The fast PR feedback selector also failed. Log inspection found three test defects, not a production-code failure:

1. `tests/persistence/d1-heartbeat-repository.test.js`: one negative public-action claim fixture used `notificationReplies`, which is an allowed reservation bucket. It was incorrectly labelled invalid; use an actually invalid bucket string.
2. `tests/persistence/d1-usage-meter.test.js`: the catalogue ordinary-prepare test uses synchronous `assert.throws()` around async `.all()`. The wrapper correctly returns a rejected Promise, so the assertion must use `await assert.rejects()`.
3. The catalogue ordinary-batch test similarly uses synchronous `assert.throws()` around async `metered.batch()`; use `await assert.rejects()`.

The new Workflow governor wrapper regression itself passed in the same full suite.

## Planned correction

- Change only the invalid public-action bucket fixture.
- Change the two async rejection assertions to `await assert.rejects()`.
- Keep production source unchanged.
- Re-run all five workflows on the new exact head; do not count this failed head as passing.

No production D1 query/migration, live Cloudflare call, Worker deployment, Workflow dispatch, synthetic heartbeat, manual wake, challenge replay or public Moltbook action was performed.
