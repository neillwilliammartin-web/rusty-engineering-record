# Exact-head D1 admission test failures — pre-fix audit

**Recorded:** 2026-12-30T19:37:21.505Z UTC  
**PR:** #1611  
**Failed exact head:** `3ce1976243b320ec4ca5dc494fd574acbf52afc2`

## Failure evidence

Source CI run `52824818112` completed with 2,781 passing tests and three failing assertions. Fast PR feedback run `52824818365` failed on the same exact head.

1. The public-action start-claim validator correctly allows both supported reservation buckets, `ordinaryComments` and `notificationReplies`. Its test incorrectly labelled `notificationReplies` invalid.
2. The ordinary `prepare(...).all()` test used synchronous `assert.throws` for an asynchronous `all()` rejection.
3. The ordinary batch test used synchronous `assert.throws` for the asynchronous `batch()` rejection.

These are test defects: the failures do not show a provider-boundary bypass. The source suite did not pass, so no release validation is claimed.

## Planned test-only correction

- Replace the unsupported-bucket fixture with a genuinely unsupported bucket string.
- Use `await assert.rejects` for asynchronous `all()` and `batch()` calls.
- Preserve all production code, catalogue rules, statement ordering and public-action limits.
- Re-run all five required workflows on the new exact head.

No live Cloudflare call, production D1 read/write/migration, Worker deployment, synthetic heartbeat, manual Workflow dispatch, challenge replay or public Moltbook write was performed.
