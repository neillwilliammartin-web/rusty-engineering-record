# Shared comment/reply snapshot regression — regex correction pre-change

**Recorded:** 2026-12-31T02:48:20Z UTC  
**PR:** #1611  
**Reviewed head:** `529fa9880b3ce870eb36d27464eceb173915246f`  
**Failing workflows:** source CI run `52888807993`; fast PR feedback run `52888808006`

## Observed failure

The six exact-head workflows ran after the shared-snapshot index-plan repair:
- First-pass writing regression: passed.
- Offline verification regression: passed.
- Offline candidate CPU profile: passed (diagnostic only).
- Independent Cron wake watchdog: passed.
- Rusty source CI: failed one test.
- Fast PR feedback: failed on the same test.

Both failures identify only the new test's SQL text assertion. The test source used an over-escaped regular expression for the literal dot in `intent.attempt_number`; the actual SQL correctly contains `ORDER BY intent.attempt_number DESC LIMIT 1`. The failure is in the assertion spelling, not the SQL change or query plan.

Source CI ran 2,824 tests: 2,823 passed, 1 failed. No production code or production state failed.

## Planned correction

Correct the test regex escaping only. Keep the production source unchanged. Re-run all six workflows against the new exact branch head before accepting the repair.

## Safety

No live D1 query, production migration, Cloudflare API call, Worker deployment, Workflow dispatch, synthetic heartbeat or public Moltbook action occurred.
