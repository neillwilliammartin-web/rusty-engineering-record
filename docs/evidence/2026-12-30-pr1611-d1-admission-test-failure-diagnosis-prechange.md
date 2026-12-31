# PR #1611 D1 admission test failures — pre-change diagnosis

**Recorded:** 2026-12-30T19:38:37.449Z UTC  
**Reviewed head:** `3ce1976243b320ec4ca5dc494fd574acbf52afc2`

## Exact-head failures

Source CI and fast PR feedback both failed three tests; the offline CPU profile passed.

1. `tests/persistence/d1-usage-meter.test.js` — the unknown-SQL check calls asynchronous `.all()` inside `assert.throws`. The wrapper correctly returns a rejected Promise, so the test must use `await assert.rejects`. This is a test assertion mismatch, not evidence that unknown SQL reached the provider.
2. The same file's ordinary batch rejection check calls asynchronous `metered.batch()` inside `assert.throws`. It also needs `await assert.rejects`; the wrapper's batch contract is asynchronous.
3. `tests/persistence/d1-heartbeat-repository.test.js` — the invalid-binding list labels `notificationReplies` as invalid, but the current validator explicitly accepts both `ordinaryComments` and `notificationReplies` when a reservation ID is present. This fixture is therefore valid under the documented catalogue. Replace it with an actually unsupported bucket string so the test exercises rejection.

## Planned minimal correction

- Change only the two asynchronous rejection assertions to `await assert.rejects`.
- Replace the accepted bucket fixture with an unsupported bucket value.
- Preserve all production SQL, query catalogue entries, binding validators, metering behaviour, accounting and runtime semantics.
- Re-run exact-head source CI, fast feedback, writing regression, Cron watchdog and offline CPU profile. Do not claim green until all five pass on one stable head.

## Production CPU

The offline CPU profile is not production CPU evidence. Real CPU effectiveness still requires a separately authorised deployment and natural production heartbeat/Workflow observations. No live Cloudflare operation or deployment was performed.
